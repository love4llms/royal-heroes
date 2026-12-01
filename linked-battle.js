const $=id=>document.getElementById(id);
class Duel extends Phaser.Scene{
 preload(){this.load.image('court','art/court.webp');roster.forEach(h=>this.load.image('h'+h.id,'art/h'+h.id+'.png'))}
 async create(){
 try{await retryPending();await farmRequest()}catch(e){$('state').textContent=e.message;$('hall').textContent='返回農場登入';$('hall').onclick=()=>location.assign('/');return}
 this.add.image(600,337.5,'court').setDisplaySize(1200,675);
 this.units=[];this.factor=1;this.stage=Math.min(20,save.clear+1);this.demo=false;this.auto=false;
 this.setup();this.hall();$('start').disabled=false;$('start').onclick=()=>this.begin();
 $('hall').onclick=async()=>{try{await retryPending();await farmRequest();this.hall()}catch(e){$('state').textContent=e.message}};$('speed').onclick=()=>{this.factor=3-this.factor;this.tweens.timeScale=this.factor;$('speed').textContent=this.factor+'倍速'};
 $('mode').onclick=()=>{this.auto=!this.auto;$('mode').textContent=this.auto?'自動':'手動';if(this.auto)this.choose?.(null)};
 $('skip').onclick=()=>{this.fast=true;this.tweens.timeScale=12;this.choose?.(null)};
 }
 setup(){
 for(const u of this.units){this.tweens.killTweensOf(u.pic);u.root.destroy()}
 const tier=Math.min(5,Math.floor((this.stage-1)*6/20));
 this.enemyName=patrols[tier];
 const enemyLine=[[0,2],[3,4,0],[2,0,1],[5,3,1,4],[0,2,6,5],[7,5,6,4]][tier];
 const teams=this.demo?[[0,1,2,3],[5,4,6,7]]:[save.team,enemyLine];
 const positions=[[[735,422],[715,577],[910,490],[1070,392]],[[450,369],[140,369],[280,277],[470,203]]];
 this.units=teams.flatMap((ids,side)=>ids.map((id,slot)=>{
 const hero=roster[id],[x,y]=positions[side][slot],height=106+y*.067;
 const pic=this.add.sprite(0,0,'h'+id).setOrigin(.5,1).setFlipX(!side);pic.setScale(height/pic.height);
 const role=side?'':slot===0?'我 · ':slot===1?'搭檔 · ':'';
 const label=this.add.text(0,-height-23,role+hero.name,{fontSize:'19px',fontFamily:'serif',color:'#fff4cd',stroke:'#241617',strokeThickness:4}).setOrigin(.5,1);
 const bars=this.add.graphics(),shadow=this.add.ellipse(0,-3,75,15,0x381f20,.25);
 const root=this.add.container(x,y,[shadow,pic,label,bars]).setDepth(y);
 this.tweens.add({targets:pic,y:-3,duration:760+id*28,yoyo:true,repeat:-1});
 const stats=hero.stats.map((v,k)=>this.demo?v:side?Math.round(v*(.52+.035*this.stage)):v+save.growth[id][k]);
 return {...hero,i:id,side,slot,x,y,height,root,bars,pic,stats,max:stats[0],hp:stats[0],rage:50,poison:0,armor:0,guard:null}
 }));
 this.units.forEach(u=>this.draw(u));$('skip').disabled=true;$('state').textContent=this.demo?'四對四演武':'第 '+this.stage+' 關 · '+this.enemyName;
 }
 hall(){
 const panel=$('menu');panel.hidden=false;
 const options=(ids,selected)=>ids.map(i=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+roster[i].name+'</option>').join('');
 panel.innerHTML='<a href="/farm" style="color:wheat;float:right">回農場</a><h3>英雄府邸</h3><p>第一位是自己，第二位是手動搭檔。</p><div id="slots"></div><label>關卡 <select id="level"></select></label><button id="duel">四對四演武</button><hr><label>培養 <select id="pupil">'+options(save.owned,save.team[0])+'</select></label><div id="food"></div><div id="shop"></div><p id="receipt"></p><button id="close">返回比武台</button>';
 panel.querySelector('h3').textContent=save.name+'的府邸';for(let n=0;n<4;n++){const select=document.createElement('select');select.setAttribute('aria-label',['自己','搭檔','第三位','第四位'][n]);select.innerHTML=(n?'<option value="">空位</option>':'')+options(save.owned,save.team[n]);select.value=save.team[n]??'';select.onchange=()=>{let next=save.team.slice(),v=select.value;if(v==='')next.splice(n,1);else{let id=Number(v),old=next.indexOf(id);if(old>=0)next[old]=next[n];next[n]=id}this.demo=false;applyAction(this,{type:'team',team:next.filter(Number.isInteger)},'陣容已保存')};$('slots').append(select)}
 for(let n=1;n<=Math.min(20,save.clear+1);n++)$('level').add(new Option('第 '+n+' 關',n,false,n===this.stage));
 $('level').onchange=()=>{this.stage=Number($('level').value);this.demo=false;this.setup()};
 $('duel').onclick=()=>{this.demo=true;this.setup();panel.hidden=true};
 const render=()=>{let id=Number($('pupil').value);$('food').replaceChildren();crops.forEach((crop,k)=>{let btn=document.createElement('button');btn.textContent=crop+' ×'+save.bag[k]+' · '+attrs[k]+' '+(roster[id].stats[k]+save.growth[id][k])+' → +1';btn.disabled=!save.bag[k];btn.onclick=()=>applyAction(this,{type:'feed',id,k},roster[id].name+' · '+attrs[k]+' +1');$('food').append(btn)});showTier(this,id)};$('pupil').onchange=render;render();
 const sell=document.createElement('button');sell.textContent='出售一組六種作物 · 307 金匙';sell.disabled=save.bag.some(n=>n<1);sell.onclick=()=>applyAction(this,{type:'sale'},'已存入農場錢包 307 金匙');$('shop').before(sell);
 $('shop').innerHTML='<p>農場共用錢包 · 金匙 '+save.gold+'</p>';
 roster.filter(h=>!save.owned.includes(h.id)).forEach(h=>{let btn=document.createElement('button');btn.textContent=h.name+' · 第'+h.gate+'關 · '+h.price+'金匙';btn.disabled=save.clear<h.gate||save.gold<h.price;btn.onclick=()=>applyAction(this,{type:'buy',id:h.id},h.name+' 已入府');$('shop').append(btn)});
 $('close').onclick=()=>{this.demo=false;this.setup();panel.hidden=true};
 }
 draw(u){let g=u.bars;g.clear();let y=-u.height-21;g.fillStyle(0x26151e).fillRoundedRect(-47,y,94,16,4);g.fillStyle(u.side?0xef5b64:0x62df90).fillRect(-44,y+3,88*u.hp/u.max,6);g.fillStyle(0xf5bd51).fillRect(-44,y+11,88*u.rage/100,3)}
 move(obj,props,ms){return new Promise(resolve=>this.tweens.add({targets:obj,...props,duration:ms,ease:'Sine.InOut',onComplete:resolve}))}
 tone(heal,ult){if(!this.audio)return;let a=this.audio,o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.type=heal?'sine':'triangle';o.frequency.setValueAtTime(heal?540:ult?270:170,a.currentTime);o.frequency.exponentialRampToValueAtTime(heal?900:68,a.currentTime+.16);g.gain.setValueAtTime(.05,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.2);o.start();o.stop(a.currentTime+.21)}
 burst(t,color,heal,ult){let x=t.x,y=t.y-70,count=ult?25:12;
 for(let j=0;j<count;j++){let a=j/count*Math.PI*2,r=ult?110:64;let petal=this.add.ellipse(x,y,heal?10:5,ult?24:15,color,.95).setRotation(a).setDepth(1000);this.move(petal,{x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,alpha:0,rotation:a+1},400).then(()=>petal.destroy())}
 const ring=this.add.ellipse(x,y,36,heal?14:32).setStrokeStyle(4,color).setDepth(999);this.move(ring,{scale:3.5,alpha:0},380).then(()=>ring.destroy())}
 allies(u){return this.units.filter(t=>t.hp&&t.side===u.side)}
 enemies(u){return this.units.filter(t=>t.hp&&t.side!==u.side)}
 weakest(list){return list.slice().sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]}
 async command(u){
 const wounded=this.weakest(this.allies(u)).hp/this.weakest(this.allies(u)).max<.85;
 const healer=[1,6].includes(u.id);
 const automatic=()=>u.rage>=100&&(!healer||wounded)?2:healer&&wounded?1:0;
 if(this.fast||this.auto||u.side||u.slot>1)return automatic();
 const panel=$('moves');panel.replaceChildren();panel.hidden=false;
 $('state').textContent='第 '+this.round+' 回合 · '+u.name+' 選招';
 return new Promise(resolve=>{
 this.choose=choice=>{this.choose=null;panel.hidden=true;resolve(choice??automatic())};
 ['普攻 · 怒+25',u.small+' · 怒+15',u.ultimate+' · '+u.rage+'/100'].forEach((name,i)=>{
 const btn=document.createElement('button');btn.textContent=name;btn.disabled=i===2&&u.rage<100;btn.onclick=()=>this.choose?.(i);panel.append(btn)})})
 }
 async hit(u,target,mult,heal=false,pure=false){
 if(!target?.hp)return;
 let blocked=false;
 if(!heal&&!pure&&target.guard?.hp){const guard=target.guard;target.guard=null;target=guard;blocked=true}
 const crit=!heal&&!pure&&Math.random()<Math.max(.03,Math.min(.7,(u.stats[3]-target.stats[4]*.2)/100));
 let amount=Math.max(1,Math.round((u.stats[1]*mult-(heal||pure?0:target.stats[2]*(target.armor?.18:.42)))*(crit?1.6:1)*(blocked?.6:1)));
 if(!heal&&!pure&&target.armor)target.armor--;
 const old=target.hp;target.hp=Phaser.Math.Clamp(target.hp+(heal?amount:-amount),0,target.max);this.draw(target);
 if(!this.fast){this.burst(target,heal?0x88ffb2:u.color,heal,this.special);this.tone(heal,this.special);
 const num=this.add.text(target.x,target.y-90,(blocked?'護衛 ':crit?'暴擊 ':'')+(heal?'+':'−')+Math.abs(target.hp-old),{fontFamily:'sans-serif',fontStyle:'bold',fontSize:crit?'48px':'36px',color:heal?'#78ff98':'#ff5252',stroke:'#34141e',strokeThickness:5}).setDepth(2000).setOrigin(.5);
 await this.move(num,{y:num.y-65,alpha:0},380);num.destroy()}
 if(!target.hp)target.root.setVisible(false)
 }
 async cast(u,t){
 if(this.fast)return;
 const size=this.special?32+u.id*6:18;
 if(this.special){const name=this.add.text(600,150,u.ultimate,{fontFamily:'serif',fontSize:(30+u.id*2)+'px',color:'#fff1bc',stroke:'#361c39',strokeThickness:6}).setDepth(1500).setOrigin(.5);
 this.move(name,{y:118,alpha:0},950).then(()=>name.destroy());
 if(u.id>=5)this.cameras.main.shake(180,.003)}
 const bolt=this.add.ellipse(u.x,u.y-60,size,size*.32,u.color).setDepth(999);
 bolt.rotation=Phaser.Math.Angle.Between(u.x,u.y,t.x,t.y);
 await this.move(bolt,{x:t.x,y:t.y-65},190);bolt.destroy()
 }
 async act(u){
 const kind=await this.command(u),allies=this.allies(u),weak=this.weakest(allies),enemy=this.enemies(u)[0];
 this.special=kind===2;u.rage=this.special?0:Math.min(100,u.rage+(kind?15:25));this.draw(u);
 $('state').textContent='第 '+this.round+' 回合 · '+u.name+'　'+['普攻',u.small,u.ultimate][kind];
 if(!this.fast)await this.move(u.root,{x:u.x+(u.side?42:-42),y:u.y-8},130);
 const healing=kind>0&&(u.id===1||u.id===6);
 await this.cast(u,healing?weak:enemy);
 if(kind!==2)await this.hit(u,healing?weak:enemy,kind?1.38:1,healing);
 else switch(u.id){
 case 0:{const ward=this.weakest(allies.filter(t=>t!==u))||u;ward.guard=u;if(!this.fast)this.burst(ward,u.color,false,true);await this.hit(u,enemy,1.35);break}
 case 1:await this.hit(u,weak,3.5,true);break;
 case 2:for(const t of this.enemies(u))await this.hit(u,t,1.75);break;
 case 3:enemy.poison=2;enemy.poisoner=u;await this.hit(u,enemy,2.2);break;
 case 4:for(let j=0;j<3&&this.enemies(u).length;j++)await this.hit(u,this.weakest(this.enemies(u)),1.18);break;
 case 5:await this.hit(u,enemy,2.8);enemy.armor=2;for(const t of this.enemies(u).filter(t=>t!==enemy))await this.hit(u,t,.85);break;
 case 6:for(const t of allies){if(t.poison)t.poison=0;else t.armor=0;await this.hit(u,t,2,true)}break;
 case 7:{const fastest=this.enemies(u).sort((a,b)=>b.stats[5]-a.stats[5])[0];for(const t of this.enemies(u)){t.rage=Math.max(0,t.rage-(t===fastest?30:15));await this.hit(u,t,t===fastest?2.75:1.45);this.draw(t)}break}
 }
 if(u.poison&&u.hp){u.poison--;await this.hit(u.poisoner,u,.8,false,true)}
 if(!this.fast)await this.move(u.root,{x:u.x,y:u.y},150);else u.root.setPosition(u.x,u.y)
 }
 async begin(){if(this.playing)return;this.playing=true;this.fast=false;this.tweens.timeScale=this.factor;this.setup();this.round=0;$('menu').hidden=true;$('start').disabled=true;$('hall').disabled=true;$('skip').disabled=false;
 try{this.audio??=new AudioContext();this.audio.resume().catch(()=>{})}catch{}
 const alive=side=>this.units.some(u=>u.side===side&&u.hp);
 while(alive(0)&&alive(1)&&this.round<80){this.round++;for(const u of this.units.slice().sort((a,b)=>b.stats[5]-a.stats[5]))if(u.hp&&this.enemies(u).length)await this.act(u)}
 let message=alive(1)?alive(0)?'平局':'惜敗':'勝利';
 if(!alive(1)&&!this.demo){const qty=[1,2,3,4,5][[3,7,12,16,20].findIndex(n=>this.stage<=n)];
 try{await transact({type:'win',stage:this.stage});message+=' · 農場背包六種各 +'+qty}catch(e){message+=' · '+e.message}}
 $('state').textContent=message+' · '+this.round+' 回合';this.playing=false;$('start').disabled=false;$('hall').disabled=false;$('skip').disabled=true;$('start').textContent='再戰'
 }
}
new Phaser.Game({type:Phaser.AUTO,parent:'stage',width:1200,height:675,backgroundColor:'#281819',scene:Duel,scale:{mode:Phaser.Scale.NONE},render:{antialias:true}});
