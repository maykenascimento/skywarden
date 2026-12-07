const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const W=+(process.argv[2]||1280), H=+(process.argv[3]||720);
(async()=>{
const b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:W,height:H}});
const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+String(e).split('\n')[0]));
p.on('console',m=>{ if(m.type()==='error') errs.push('CERR '+m.text().slice(0,160)); });
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:150000});
await p.evaluate(()=>{ const D=window.__DR; if(D.Audio&&D.Audio.master!==undefined) D.Audio.master=0; });
await p.click('#titleBtns .btn[data-act="classic"]'); await sleep(400);
await p.click('.card[data-act="pickmode"][data-mode="classic"]'); await sleep(400);
await p.click('#launchBtn'); await sleep(2000);
await p.evaluate(()=>{ window.__DR.G.state='paused'; });
await sleep(300);
await p.screenshot({path:'shots/m3_pix.png'});
const out=await p.evaluate(()=>{
  const D=window.__DR, T=D.THREE, G=D.G, S=D.Sprites;
  const v=new T.Vector3();
  function meshBox(o){ const a=new T.Box3(); (function rec(n){ if(n.visible===false) return;
    if(n.isMesh&&n.geometry&&!n.isSprite){ if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
      a.expandByObject(n); } for(const c of n.children) rec(c); })(o); return a; }
  function scr(x,y){ const c=D.Pix.on?D.Pix.cam:D.camera; v.set(x,y,0);
    v.applyMatrix4(c.matrixWorldInverse); v.applyMatrix4(c.projectionMatrix);
    return [ +(((v.x*0.5+0.5)*innerWidth).toFixed(1)), +(((-v.y*0.5+0.5)*innerHeight).toFixed(1)) ]; }
  const R={tb:D.World.terrainGroup.position.x, camX:+G.camX.toFixed(1)};
  const pm=D.Player.mesh.position;
  R.ridge=[-400,0,400].map(d=>{ const X=pm.x+d;
    return {d, X:+X.toFixed(0), h0:+D.Terrain.height(X).toFixed(1), hh:+D.Terrain.height(X+3600).toFixed(1), s0:scr(X,D.Terrain.height(X)), shh:scr(X,D.Terrain.height(X+3600))}; });
  function actor(ent,key){
    const info=S.info[key]; const row=ent._spr?ent._spr.row:0;
    const ink=info?S.inkOf(info,row):null;
    const bb=meshBox(ent.mesh);
    return {key,row,cell:info?[info.cw,info.ch]:null,ink:ink?[+ink.w.toFixed(2),+ink.h.toFixed(2),ink.ox,ink.oy]:null,
      meshW:+(bb.max.x-bb.min.x).toFixed(2),meshH:+(bb.max.y-bb.min.y).toFixed(2),
      spr:(ent._spr&&ent._spr.mesh)?[+ent._spr.mesh.scale.x.toFixed(2),+ent._spr.mesh.scale.y.toFixed(2)]:null,
      mscale:+ent.mesh.scale.x.toFixed(3)};
  }
  const all=[]; for(const k in D.EnemySys.pools) for(const e of D.EnemySys.pools[k]) if(e&&e.alive) all.push(e);
  const hum=(D.Humanoid.pool||[]).filter(x=>x&&x.alive)[0]||null;
  R.pix={ship:actor(D.Player,'ship'), enemy:all.length?actor(all[0],S.meshKey(all[0].type)):null,
         hum:hum?actor(hum,'human'):null, n:all.length, etype:all.length?all[0].type:'-'};
  document.querySelector('#visSeg button[data-v="mesh"]').click();
  R.mesh={ship:actor(D.Player,'ship'), enemy:all.length?actor(all[0],S.meshKey(all[0].type)):null,
          hum:hum?actor(hum,'human'):null};
  document.querySelector('#visSeg button[data-v="sprites"]').click();
  return R;
});
console.log('ERRS',JSON.stringify(errs));
console.log(JSON.stringify(out));
await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
