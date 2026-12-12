// Run against localhost:8099 from the project root. CHROME optionally selects a cached shell.
// Use fresh profiles. All sound entry points are stubbed before the first start.
const {chromium}=require('playwright');
const fs=require('node:fs');
const out=__dirname+'/shots/r30';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 const errors=[];
 try{
 for(const [width,height] of [[1280,720],[740,360],[375,812]]){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>{let seed=123;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)});
 await p.goto('http://localhost:8099/');
 if(!await p.waitForFunction(()=>!!window.__DR,null,{timeout:15000}).catch(()=>false)){throw Error(errors.join('\n')+await p.locator('#loadMsg').textContent())}
 await p.evaluate(()=>{__DR.Audio.muted=true;__DR.Audio.unlock=()=>{};__DR.Audio.prompt=()=>{};__DR.UI.startGame('enhanced')});
 await p.waitForLoadState('networkidle');
 const snap=async name=>{await p.waitForTimeout(300);await p.screenshot({path:out+'/'+width+'-'+name+'.png'})};
 // Check the production camera projection and all visible controls on each skin.
 const layout=()=>p.evaluate(()=>{
   const {G,Game,CamFrame:f,Player:P,Touch,PIX_ON,Pix,GCam}=__DR;
   const box=q=>document.querySelector(q).getBoundingClientRect();
   const top=box('.hudtop').bottom, bottom=box('#deck').top;
   const cam=PIX_ON?Pix.cam:GCam;
   const y=v=>Math.round(innerHeight*(.5+(cam.position.y-v)/(cam.top-cam.bottom)));
   const band=[y(900),y(30)];
   if(G.state!=='playing'||band[0]<=top||band[1]>=bottom||y(P.y)<=top||y(P.y)>=bottom)throw Error('flight band');
   for(const el of document.querySelectorAll('.hudtop > *,#signals,.tbtn,#tZone')){
     const r=el.getBoundingClientRect();
     if(!r.width)continue;
     if(r.left<-.1||r.right>innerWidth+.1||(r.bottom>top+.1&&r.top<bottom-.1))throw Error('overlap '+el.id+' '+JSON.stringify(r));
   }
   if(Touch.on && !Touch.shown)throw Error('missing touch controls');
   if(document.querySelector('#errbox').textContent)throw Error('in-page error');
   return {skin:PIX_ON?'Classic':'Modern',top,bottom,band,ship:y(P.y),count:Game.activeCount()};
 });
 await p.waitForFunction(()=>__DR.PIX_ON);
 await p.evaluate(()=>{
   const {G,step,updateCamera,UI}=__DR;
   const rand=Math.random;Math.random=()=>.242;
   UI.startGame('enhanced');Math.random=rand;
   for(let i=0;i<60;i++){ updateCamera(1/60);step(1/60) }
 });
 await p.waitForFunction(()=>__DR.Game.incoming && document.querySelector('#arrival').style.display==='block');
 await snap('arrival');
 const flip=skin=>p.evaluate(skin=>{
   const d=__DR,{Game,Player,G}=d;
   const state=()=>JSON.stringify([d.stats(),G.time,G.waveTime,G.waveBreak,Game.order,Game.cursor,Game.incoming,
     Player.x,Player.y,Player.vx,Player.vy,Player.heat,Player.fireCd,Game.enemies.filter(e=>e.alive).map(e=>[e.type,e.hp,e.x,e.y,e.state,e.fireCd]),
     Game.humans.map(h=>[h.x,h.y,h.state]),d.Bullets.pool.filter(b=>b.alive).map(b=>[b.x,b.y,b.vx,b.vy])]);
   const before=state();
   document.querySelector('#visSeg [data-v='+skin+']').click();
   if(before!==state()||d.PIX_ON!==(skin==='sprites'))throw Error('skin state changed');
 },skin);
 await p.evaluate(()=>{
   const {Game,G,step,Input,updateCamera}=__DR;
   while(G.waveTime<4.4 && G.state==='playing'){ updateCamera(1/60);step(1/60) }
   Input.keys.fire=true;
 });
 await p.waitForFunction(()=>__DR.Game.incoming && __DR.G.shots,null,{timeout:5000});
 await flip('mesh'); await snap('mesh'); console.log(width,await layout());
 await flip('sprites'); await snap('sprites'); console.log(width,await layout());
 await snap('game');
 await p.evaluate(()=>{__DR.Input.clear();__DR.UI.toTitle()});
 await snap('title');
 const pick=async q=>p.locator(q).click();
 const fit=async()=>p.evaluate(()=>{
   const panel=document.querySelector('.ov.on .panel');
   if(panel.scrollWidth>panel.clientWidth+1)throw Error('panel overflow '+panel.parentElement.id);
 });
 if(width===1280){
   const tree=await p.locator('#ovTitle').ariaSnapshot();
   if(!tree.includes('button')||!tree.includes('SKYWARDEN'))throw Error('title names');
   await p.keyboard.press('ArrowDown');await p.waitForFunction(()=>document.activeElement.dataset.act==='enhanced');
   await p.keyboard.press('Enter');await p.waitForSelector('#ovMode.on');
 }else await pick('#titleBtns [data-act=enhanced]');
 await snap('mode');await fit();
 await pick('#diffSeg [data-d=easy]');
 await p.waitForSelector('#ovMode.on');
 await pick('#launchBtn');
 await p.waitForFunction(()=>__DR.G.state==='playing' && __DR.G.diff==='easy' && __DR.G.mode==='enhanced');
 if(width<1000){
   await p.waitForSelector('#touchUI.on');
   const cd=await p.context().newCDPSession(p);
   const point=async(q,id)=>{const b=await p.locator(q).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2,id}};
   const [stick,fire]=await Promise.all([point('#tZone',1),point('#tFire',2)]);
   const send=(type,touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
   await send('touchStart',[stick,fire]);
   await send('touchMove',[{...stick,x:stick.x+38,y:stick.y-28},fire]);
   await p.waitForFunction(()=>__DR.Player.vx>0 && __DR.Player.vy>0 && __DR.G.shots>0,null,{timeout:3500});
   await snap('touch');await layout();
   await send('touchCancel',[]);
   await p.waitForFunction(()=>!__DR.Input.tx && !__DR.Input.ty && !__DR.Input.down('fire'));
   await p.locator('#tPause').tap();
 }else await p.keyboard.press('Escape');
 await p.waitForSelector('#ovPause.on');
 await pick('#ovPause [data-act=settings]');await fit();await snap('settings');
 await pick('#ovSettings [data-act=back]');await pick('#ovPause [data-act=controls]');await fit();
 await pick('#ovControls [data-act=back]');await pick('#ovPause [data-act=resume]');
 await p.waitForFunction(()=>__DR.G.state==='playing');
 if(width===1280)console.log(JSON.stringify(await p.evaluate(()=>{
 const D=__DR,{G,UI,Game,step,Player:P,updateCamera,Input,EnemySys,Bullets,Terrain}=D;
 const rows=[],rand=Math.random,spawn=EnemySys.spawn,fire=Bullets.fire;
 const sec=n=>+(n/60).toFixed(2);
 function run(diff,idle,seed,pressure=false){
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   G.diff=diff;G.camX=G.camXU=G.time=0;G.camY=D.CamFrame.cy;
   UI.startGame(pressure?'enhanced':'classic');
   let frame=0,last=0,rest=0,r;
   const next=()=>{r={diff,idle,pressure,wave:G.wave,count:0,types:{},peak:0,cap:Game.cap};rows.push(r)};
   next();
   EnemySys.spawn=function(type,...args){
     const e=spawn.call(this,type,...args);
     if(e){ r.count++;r.types[type]=(r.types[type]||0)+1;r.peak=Math.max(r.peak,Game.activeCount()) }
     return e;
   };
   Bullets.fire=function(...args){
     if(args[5]==='e' && !r.shot)r.shot=sec(frame-last);
     return fire.apply(this,args);
   };
   const dx=x=>((x-P.x+10800)%7200)-3600;
   for(frame=1;frame<18000;frame++){
     if(G.state!=='playing')break;
     if(!idle && (!pressure || r.peak===Game.cap || (frame-last)>600)){
       const live=Game.enemies.filter(e=>e.alive).sort((a,b)=>Math.abs(dx(a.x))-Math.abs(dx(b.x)));
       const e=live[0],x=e?dx(e.x):0;
       const goal=e?e.y+e.vy*Math.min(.35,Math.abs(x)/2500):390;
       const y=Math.max(goal,Terrain.height(P.x+P.vx*.12)+70)-P.y;
       const k=Input.keys;
       k.left=x<0 && (P.dir>0 || x< -450); k.right=x>0 && (P.dir<0 || x>450);
       k.up=y>10;k.down=y< -10;
       k.fire=e&&Math.sign(x)===P.dir&&Math.abs(y)<80&&Math.abs(x)<1050;
       if(G.bombs&&live.length>=Game.cap&&G.wave>=3&&live.filter(o=>Math.abs(dx(o.x))<Game.visibleHalf()).length>=3)D.smartBomb();
     }
     updateCamera(1/60);step(1/60);
     if(G.wave!==r.wave){r.break=sec(frame-rest);last=frame;Input.clear();if(G.wave>(diff==='easy'?1:4))break;next()}
     if(Game.activeCount()>Game.cap || Game.enemies.some(e=>e.alive&&!Number.isFinite(e.x+e.y)))throw Error('cap/coordinate');
     if(Game.enemies.some(e=>e.alive&&e.state==='descend')&&!r.descend)r.descend=sec(frame-last);
     if(Game.enemies.some(e=>e.alive&&e.type==='lander'&&e.target)&&!r.target)r.target=sec(frame-last);
     if(Game.abductOpen&&!r.grab)r.grab=sec(frame-last);
     if(G.waveState==='break'){
       if(!r.duration){r.duration=sec(frame-last);r.lives=G.lives;rest=frame}
       if(Game.activeCount()||D.alive(Bullets.epool)||D.alive(D.Mines.list)||Game.incoming)throw Error('unsafe rest');
     }
     if(idle&&frame>=2400)break;
   }
   if(idle&&(!r.grab||!r.shot||r.shot<D.TUNING.firstFire[diff]||r.grab<D.TUNING.abductFirstMin*D.TUNING.abductDiff[diff]))throw Error('opening grace');
   if(!idle && (!r.duration || r.break!==3 || G.wave!==(diff==='easy'?2:5)))throw Error('failed flight '+JSON.stringify(rows));
   G.state='paused';Math.random=rand;EnemySys.spawn=spawn;Bullets.fire=fire;
 }
 for(const diff of ['normal','easy']){run(diff,true,73);run(diff,false,73)}
 run('normal',false,73,true);
 return rows;
 })));
 // Compare two replays of the same inputs and random seed, one per renderer.
 if(width===1280)console.log(await p.evaluate(()=>{
   const D=__DR,{UI,G,Game,step,updateCamera,Input,Player:P}=D;
   const rand=Math.random;
   function replay(v){
     document.querySelector('#visSeg [data-v='+v+']').click();
     G.diff='normal';G.time=0;G.camX=G.camXU=0;
     Math.random=()=>.242;
     UI.startGame('classic');Math.random=rand;
     const frames=[];
     for(let i=0;i<720;i++){
       Input.keys.right=i<50;Input.keys.left=i>=130&&i<167;Input.keys.up=i<32;
       Input.keys.fire=i%95<30;
       updateCamera(1/60);step(1/60);
       frames.push(JSON.stringify([G.wave,G.lives,G.score,G.shots,P.x,P.y,P.vx,P.vy,Game.incoming,
         Game.enemies.filter(e=>e.alive).map(e=>[e.x,e.y,e.type,e.hp,e.state]),
         [...D.Bullets.pool,...D.Bullets.epool].filter(b=>b.alive).map(b=>[b.x,b.y,b.vx,b.vy])]));
     }
     G.state='paused';return frames;
   }
   const a=replay('mesh'),b=replay('sprites');
   const diff=a.findIndex((v,i)=>v!==b[i]);
   if(diff!==-1)throw Error('replay diverged '+diff+' '+a[diff]+' '+b[diff]);
   UI.startGame('classic');Input.keys.right=true;
   let thrust=0,reverse=0;
   while(P.vx<D.TUNING.shipMaxSpeed&&thrust<60){step(1/60);thrust++}
   Input.keys.right=false;Input.keys.left=true;
   while(P.dir>0&&reverse<60){step(1/60);reverse++}
   Input.clear();P.fireCd=.08;Input.pressed.fire=true;step(1/60);Input.pressed={};
   for(let i=0;i<16;i++)step(1/60);
   if(G.shots!==1)throw Error('buffer');
   G.state='paused';
   return {matched:a.length,thrust,reverse,bufferShots:G.shots};
 }));
 // Force the orbital branch on an empty final slot, separately from measured play.
 console.log(width,await p.evaluate(()=>{
   const D=__DR,{G,UI,Game,step}=D;
   G.diff='hard';UI.startGame('enhanced');
   Game.beginWave(5);
   for(let i=0;i<900;i++){
     step(1/60);
     if(Game.activeCount()>Game.cap)throw Error('boss cap');
   }
   const bossActive=Game.activeCount();
   UI.startGame('classic'); Game.cursor=Game.order.length;
   for(const h of Game.humans)h.lost();
   for(let i=0;i<300;i++)step(1/60);
   if(!G.space||G.waveState!=='break')throw Error('orbital clear');
   G.state='paused';
   return {bossActive,orbital:G.waveState};
 }));
 await p.waitForTimeout(950);
 if(await p.locator('.ov.on').count())throw Error('stale end screen');
 await snap('break');
 await p.evaluate(()=>{
   const {G,step,World}=__DR;
   G.state='playing';
   for(let i=0;i<180;i++)step(1/60);
   if(G.wave!==2||G.space||!World.terrainGroup.visible)throw Error('orbital return');
   G.state='paused';
 });
 await p.close();
 }
 console.log(errors); if(errors.length)process.exitCode=1;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
