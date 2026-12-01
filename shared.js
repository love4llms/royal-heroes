const animals=['雞','鴨','兔','豬','羊','牛'];
const farmToken=()=>localStorage.getItem('lvb_token')||'';
async function farmRequest(action){
 const options={headers:{Authorization:'Bearer '+farmToken()},cache:'no-store'};
 if(action){options.method='POST';options.headers['Content-Type']='application/json';options.body=JSON.stringify(action)}
 const r=await fetch('/heroes/economy',options),data=await r.json();
 if(!r.ok)throw new Error(data.error||'農場連線失敗');save=data
}
let busy=false;
async function applyAction(scene,action,message){
 if(busy)return;busy=true;
 const panel=$('menu');panel.inert=true;
 const pupil=$('pupil')?.value;
 try{await transact(action);scene.setup();scene.hall();if(pupil&&save.owned.includes(Number(pupil))){$('pupil').value=pupil;$('pupil').onchange()}$('receipt').textContent=message}
 catch(e){$('receipt').textContent=e.message}
 finally{busy=false;panel.inert=false}
}
function pendingKey(){return 'rh-pending-'+farmToken().slice(-16)}
async function transact(action){
 const key=pendingKey(),previous=localStorage.getItem(key);
 if(previous){await retryPending();throw new Error('前次操作已完成，請重新確認數量')}
 const payload={...action,op:crypto.randomUUID()};localStorage.setItem(key,JSON.stringify(payload));await retryPending()
}
async function retryPending(){
 const key=pendingKey(),raw=localStorage.getItem(key);if(!raw)return;
 try{await farmRequest(JSON.parse(raw));localStorage.removeItem(key)}
 catch(e){if(/庫存|條件|操作編號/.test(e.message)){localStorage.removeItem(key);await farmRequest()}throw e}
}
function showTier(scene,id){
 const n=save.tiers[id]+1,base=Math.floor((10*n-1)/6);
 const needs=animals.map((_,i)=>base+(i===(n-1)%6?10*n-6*base:0));
 const line=document.createElement('p');line.textContent='突破 +'+n+' · 持有／需要：'+animals.map((a,i)=>a+' '+save.animals[i]+'/'+needs[i]).join('　');
 const button=document.createElement('button');button.textContent='突破 · 氣血+40 攻擊+8 防禦+5 會心、韌性、敏捷各+2';
 button.disabled=needs.some((v,i)=>save.animals[i]<v);button.onclick=()=>applyAction(scene,{type:'tier',id},roster[id].name+' 已突破 +'+n);
 $('food').append(line,button)
}
