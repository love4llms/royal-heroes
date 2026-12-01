const cropIds=['pumpkin','tomato','wheat','grape','eggplant','carrot'];
const animalIds=['chicken','duck','rabbit','pig','sheep','cow'];
const shopPrices=[0,0,5000,8000,12000,18000,25000,35000];
const gates=[0,0,3,5,7,10,15,20];
function starter(){return {team:[0,1],owned:[0,1],clear:0,growth:shopPrices.map(()=>Array(6).fill(0)),tiers:Array(8).fill(0)}}
async function economy(request,env){
 const db=env.DB;
 const token=request.headers.get('authorization')||'';
 const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
 if(!token.startsWith('Bearer '))return json({error:'請先登入農場'},401);
 const me=await db.prepare('SELECT p.id,p.name FROM sessions s JOIN players p ON p.id=s.player_id WHERE s.token=?').bind(token.slice(7)).first();
 if(!me)return json({error:'請重新登入農場'},401);
 const stmt=(s,...args)=>db.prepare(s).bind(...args);
 await stmt('INSERT OR IGNORE INTO rh_profile(player_id,data) VALUES(?,?)',me.id,JSON.stringify(starter())).run();
 async function state(){
 const [p,w,items]=await db.batch([stmt('SELECT data,version FROM rh_profile WHERE player_id=?',me.id),stmt('SELECT coins FROM wallets WHERE player_id=?',me.id),stmt('SELECT item,qty FROM farm_items WHERE owner_id=? AND qty>0',me.id)]);
 const inv=Object.fromEntries(items.results.map(r=>[r.item,r.qty]));
 return {...JSON.parse(p.results[0].data),version:p.results[0].version,name:me.name,gold:w.results[0]?.coins||0,bag:cropIds.map(k=>inv['crop:'+k]||0),animals:animalIds.map(k=>inv['product:'+k]||0)}
 }
 if(request.method==='GET')return json(await state());
 if(request.method!=='POST')return json({error:'不支援的操作'},405);
 const b=await request.json();if(!/^[a-zA-Z0-9-]{16,64}$/.test(b.op||''))return json({error:'操作編號錯誤'},400);
 const seen=()=>stmt('SELECT 1 FROM rh_tx WHERE player_id=? AND op=?',me.id,b.op).first();
 if(await seen())return json(await state());
 const p=await stmt('SELECT data,version FROM rh_profile WHERE player_id=?',me.id).first(),d=JSON.parse(p.data),id=b.id;
 const delta={},change=(k,n)=>delta[k]=(delta[k]||0)+n;
 let coins=0;
 if(b.type==='team'&&Array.isArray(b.team)&&b.team.length>=1&&b.team.length<=4&&new Set(b.team).size===b.team.length&&b.team.every(x=>d.owned.includes(x)))d.team=b.team;
 else if(b.type==='feed'&&d.owned.includes(id)&&Number.isInteger(b.k)&&cropIds[b.k]){change('crop:'+cropIds[b.k],-1);d.growth[id][b.k]++}
 else if(b.type==='buy'&&Number.isInteger(id)&&shopPrices[id]>0&&!d.owned.includes(id)&&d.clear>=gates[id]){coins=-shopPrices[id];d.owned.push(id)}
 else if(b.type==='sale'){cropIds.forEach(k=>change('crop:'+k,-1));coins=307}
 else if(b.type==='win'&&Number.isInteger(b.stage)&&b.stage>=1&&b.stage<=Math.min(20,d.clear+1)){
 const qty=1+[3,7,12,16,20].findIndex(n=>b.stage<=n);cropIds.forEach(k=>change('crop:'+k,qty));d.clear=Math.max(d.clear,b.stage)}
 else if(b.type==='tier'&&d.owned.includes(id)){const n=d.tiers[id]+1,base=Math.floor((10*n-1)/6);animalIds.forEach((k,i)=>change('product:'+k,-base-(i===(n-1)%6?10*n-6*base:0)));d.tiers[id]=n;[40,8,5,2,2,2].forEach((v,i)=>d.growth[id][i]+=v)}
 else return json({error:'條件尚未達成，請重新整理府邸'},409);
 const checks=['(SELECT version FROM rh_profile WHERE player_id=?)=?'],args=[me.id,p.version],updates=[];
 for(const [item,n] of Object.entries(delta)){
 if(n<0){checks.push('COALESCE((SELECT qty FROM farm_items WHERE owner_id=? AND item=?),0)>=?');args.push(me.id,item,-n);updates.push(stmt('UPDATE farm_items SET qty=qty+? WHERE owner_id=? AND item=?',n,me.id,item))}
 else updates.push(stmt('INSERT INTO farm_items(owner_id,item,qty) VALUES(?,?,?) ON CONFLICT(owner_id,item) DO UPDATE SET qty=qty+excluded.qty',me.id,item,n))
 }
 if(coins){checks.push('COALESCE((SELECT coins FROM wallets WHERE player_id=?),-1)>=?');args.push(me.id,Math.max(0,-coins));updates.push(stmt('UPDATE wallets SET coins=coins+? WHERE player_id=?',coins,me.id),stmt('INSERT INTO wallet_ledger(player_id,delta,reason,created_at) VALUES(?,?,?,?)',me.id,coins,'royal:'+b.type,Date.now()))}
 try{await db.batch([stmt('INSERT INTO rh_tx(player_id,op,ok) VALUES(?,?,CASE WHEN '+checks.join(' AND ')+' THEN 1 ELSE 0 END)',me.id,b.op,...args),...updates,stmt('UPDATE rh_profile SET data=?,version=version+1 WHERE player_id=?',JSON.stringify(d),me.id)])}
 catch(e){if(!await seen()){if(!/constraint/i.test(String(e)))throw e;return json({error:'庫存、金匙或進度已變動，請再確認'},409)}}
 return json(await state())
}
