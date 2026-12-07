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
await p.click('#titleBtns .btn[data-act="classic"]'); await sleep(500);
await p.click('.card[data-act="pickmode"][data-mode="classic"]'); await sleep(500);
await p.click('#launchBtn'); await sleep(2200);
const out=await p.evaluate(()=>{
  const D=window.__DR, T=D.THREE, G=D.G;
  const box=new T.Box3(), v=new T.Vector3();
  // visible-only bbox
  function vb(o,acc){ if(o.visible===false) return;
    if(o.geometry){ if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      acc.expandByObject(o); }
    for(const c of o.children) vb(c,acc); }
  function visBox(o){ const a=new T.Box3(); vb(o,a); return a; }
  function cam(){ return D.Pix.on? D.Pix.cam : D.camera; }
  function scr(x,y){ const c=cam(); v.set(x,y,0); v.applyMatrix4(c.matrixWorldInverse); v.applyMatrix4(c.projectionMatrix);
    return [ +(((v.x*0.5+0.5)*window.innerWidth).toFixed(1)), +(((-v.y*0.5+0.5)*window.innerHeight).toFixed(1)) ]; }
  function kids(o){ return o.children.map(c=>({t:c.type,g:c.geometry?c.geometry.type:'-',vis:c.visible,s:[+c.scale.x.toFixed(2),+c.scale.y.toFixed(2),+c.scale.z.toFixed(2)],p:[+c.position.x.toFixed(1),+c.position.y.toFixed(1),+c.position.z.toFixed(1)]})); }
  const res={};
  const tb=D.World.terrainGroup.position.x;
  res.tb=tb; res.WW=7200;
  const pm=D.Player.mesh.position, px=pm.x;
  res.ridge=[-250,0,250].map(d=>{ const X=px+d;
    return {d, h0:+D.Terrain.height(X).toFixed(1), h_tb:+D.Terrain.height(X-tb).toFixed(1), h_half:+D.Terrain.height(X-tb+3600).toFixed(1), scr:scr(X,D.Terrain.height(X-tb))}; });
  function meas(tag){
    const P=D.Player, box=visBox(P.mesh);
    const all=[]; for(const k in D.EnemySys.pools) for(const e of D.EnemySys.pools[k]) if(e&&e.alive) all.push({e,k});
    const en=all.length?all[0].e:null, enk=all.length?all[0].k:'?';
    const hum=(D.Humanoid.pool||[]).filter(x=>x&&x.alive)[0]||null;
    const eb=en?visBox(en.mesh):null, hb=hum?visBox(hum.mesh):null;
    res[tag]={
      pix:D.Pix.on, shipScreen:scr(pm.x,pm.y),
      shipVis:[+(box.max.x-box.min.x).toFixed(2),+(box.max.y-box.min.y).toFixed(2)],
      shipFull:(()=>{const a=new T.Box3().setFromObject(P.mesh);return [+(a.max.x-a.min.x).toFixed(2),+(a.max.y-a.min.y).toFixed(2)];})(),
      shipKids:kids(P.mesh),
      shipSpr: P._spr&&P._spr.mesh? [+P._spr.mesh.scale.x.toFixed(2),+P._spr.mesh.scale.y.toFixed(2)]:null,
      enemy: en?{k:enk,type:en.type,vis:[+(eb.max.x-eb.min.x).toFixed(2),+(eb.max.y-eb.min.y).toFixed(2)],spr:en._spr&&en._spr.mesh?[+en._spr.mesh.scale.x.toFixed(2),+en._spr.mesh.scale.y.toFixed(2)]:null,kids:kids(en.mesh).slice(0,8)}:null,
      hum: hum?{vis:[+(hb.max.x-hb.min.x).toFixed(2),+(hb.max.y-hb.min.y).toFixed(2)],spr:hum._spr&&hum._spr.mesh?[+hum._spr.mesh.scale.x.toFixed(2),+hum._spr.mesh.scale.y.toFixed(2)]:null,kids:kids(hum.mesh).slice(0,6),bs:hum.bscale,ms:+hum.mesh.scale.x.toFixed(3)}:null,
      artScale:{ship:+D.ArtScale.ship.toFixed(3),enemy:+D.ArtScale.enemy.toFixed(3),hum:+D.ArtScale.hum.toFixed(3)},
      k:+D.CamFrame.k.toFixed(4), visH:+D.CamFrame.visH.toFixed(1), camY:+G.camY.toFixed(1), camX:+G.camX.toFixed(1),
    };
  }
  D.G.state='paused'; meas('PIX');
  document.querySelector('#visSeg button[data-v="mesh"]').click();
  meas('MESH');
  document.querySelector('#visSeg button[data-v="sprites"]').click();
  meas('BACK');
  return res;
});
console.log('ERRS',JSON.stringify(errs));
console.log(JSON.stringify(out,null,1).slice(0,6000));
await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
