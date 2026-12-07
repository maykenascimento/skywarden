const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const W=+(process.argv[2]||1280), H=+(process.argv[3]||720), TAG=process.argv[4]||'';
(async()=>{
const b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:W,height:H}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERR '+String(e).split('\n')[0]));
p.on('console',m=>{ if(m.type()==='error') errs.push('CERR '+m.text().slice(0,140)); });
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:150000});
console.log('ready');
await p.evaluate(()=>{ const D=window.__DR; if(D.Audio&&D.Audio.master!==undefined) D.Audio.master=0; });
await p.click('#titleBtns .btn[data-act="classic"]'); await sleep(600);
await p.click('.card[data-act="pickmode"][data-mode="classic"]'); await sleep(600);
await p.click('#launchBtn'); await sleep(2500);
await p.evaluate(()=>{
  const D=window.__DR, T=D.THREE;
  window.P={
    cam(){ return D.Pix.on? D.Pix.cam : D.camera; },
    proj(cam,x,y,z,w,h){ const v=new T.Vector3(x,y,z); v.applyMatrix4(cam.matrixWorldInverse); v.applyMatrix4(cam.projectionMatrix);
      return [Math.round((v.x*0.5+0.5)*w*10)/10, Math.round((-v.y*0.5+0.5)*h*10)/10]; },
    eff(o){ let q=o; while(q){ if(!q.visible) return false; q=q.parent; } return true; },
    sz(ent,pix){
      if(pix&&ent._spr&&ent._spr.mesh){ const s=ent._spr.mesh.scale; return {w:+s.x.toFixed(2),h:+s.y.toFixed(2)}; }
      if(ent.mesh&&ent.mesh.visible!==false){ const box=new T.Box3().setFromObject(ent.mesh);
        return {w:+(box.max.x-box.min.x).toFixed(2),h:+(box.max.y-box.min.y).toFixed(2)}; }
      return null;
    },
    big(cam,w,h){
      const out=[], box=new T.Box3(), v=new T.Vector3();
      D.scene.traverse(o=>{
        if(!(o.isMesh||o.isSprite||o.isPoints||o.isInstancedMesh)) return;
        if(!window.P.eff(o)) return;
        if(o.isInstancedMesh){ out.push({t:'inst',n:o.name||o.type,count:o.count}); return; }
        if(!o.geometry) return;
        if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        if(!isFinite(box.min.x)) return;
        let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
        for(let i=0;i<8;i++){
          v.set(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z);
          v.applyMatrix4(cam.matrixWorldInverse); v.applyMatrix4(cam.projectionMatrix);
          const sx=(v.x*0.5+0.5)*w, sy=(-v.y*0.5+0.5)*h;
          x0=Math.min(x0,sx);x1=Math.max(x1,sx);y0=Math.min(y0,sy);y1=Math.max(y1,sy);
        }
        const sw=x1-x0, sh=y1-y0;
        if(sh>h*0.12||sw>w*0.30) out.push({t:o.type,n:o.name||'-',par:o.parent?(o.parent.name||o.parent.type):'-',x:Math.round(x0),y:Math.round(y0),w:Math.round(sw),h:Math.round(sh),vis:o.visible});
      });
      return out;
    }
  };
});
const meas=async(tag)=>{
  const r=await p.evaluate(([W,H])=>{
    const D=window.__DR, cam=window.P.cam(), pix=D.Pix.on;
    const out={pix, camZ:Math.round(D.CAM_Z), camY:Math.round(D.G.camY), visH:Math.round(D.CamFrame.visH), k:+D.CamFrame.k.toFixed(3),
      art:[D.Pix.ART_W,D.Pix.ART_H,D.Pix.st], pw:+D.Pix.pw.toFixed(2)};
    const pm=D.Player.mesh.position;
    out.ship={s:window.P.proj(cam,pm.x,pm.y,0,W,H), sz:window.P.sz(D.Player,pix)};
    out.shipR=+(D.SHIP_R).toFixed(1);
    const es=[]; for(const kk in D.EnemySys.pools) for(const e of D.EnemySys.pools[kk]) if(e.alive&&e.mesh){ es.push(e); if(es.length>=3) break; }
    out.enemies=es.map(e=>({k:e.type,s:window.P.proj(cam,e.mesh.position.x,e.mesh.position.y,0,W,H),sz:window.P.sz(e,pix)}));
    const hm=D.Humanoid.pool.find(h=>h.alive&&h.mesh);
    out.hum=hm?{s:window.P.proj(cam,hm.mesh.position.x,hm.mesh.position.y,0,W,H),sz:window.P.sz(hm,pix)}:null;
    const tb=D.World.terrainGroup.position.x;
    out.ridge=[-250,0,250].map(d=>{ const X=pm.x+d, y=D.Terrain.height(X-tb);
      return {dx:Math.round(D.Terrain.height(X)-D.Terrain.height(X-tb)), y:Math.round(y), s:window.P.proj(cam,X,y,0,W,H)}; });
    out.state=D.G.state; out.stats=D.stats();
    return out;
  },[W,H]);
  console.log(tag+' '+JSON.stringify(r));
};
await p.evaluate(()=>{ window.__DR.G.state='paused'; }); await sleep(500);
await meas('PIX');
await p.screenshot({path:'/workspace/.dev/shots/m1_pix'+TAG+'.png'});
await p.evaluate(()=>{ const b=[...document.querySelectorAll('#visSeg button')].find(x=>x.dataset.v==='mesh'); if(b)b.click(); });
await sleep(1200);
await p.evaluate(()=>{ window.__DR.G.state='paused'; }); await sleep(400);
await meas('MESH');
await p.screenshot({path:'/workspace/.dev/shots/m1_mesh'+TAG+'.png'});
// death test in mesh mode
await p.evaluate(()=>{ const D=window.__DR; D.G.state='playing'; D.Player.shield=0; D.Player.invuln=0; D.Player.die(false); });
await sleep(250);
await p.evaluate(()=>{ for(let i=0;i<20;i++) window.__DR.step(1/60); });
await sleep(300);
const death=await p.evaluate(([W,H])=>{ const D=window.__DR, cam=window.P.cam();
  return {rings:D.FX.rings.filter(r=>r.life>0).map(r=>({life:+r.life.toFixed(2),s:+r.mesh.scale.x.toFixed(0),v:r.mesh.visible})),
    flashes:D.FX.flashes.filter(f=>f.life>0).map(f=>({life:+f.life.toFixed(2),s:+f.spr.scale.x.toFixed(0),v:f.spr.visible})),
    big:window.P.big(cam,W,H), screenFlash:[D.G.flashT,D.G.flashAmt]}; },[W,H]);
console.log('DEATH '+JSON.stringify(death));
await p.screenshot({path:'/workspace/.dev/shots/m1_death'+TAG+'.png'});
// back to pixel
await p.evaluate(()=>{ const b=[...document.querySelectorAll('#visSeg button')].find(x=>x.dataset.v==='sprites'); if(b)b.click(); });
await sleep(1200);
console.log('BACK '+JSON.stringify(await p.evaluate(()=>({pix:window.__DR.PIX_ON,state:window.__DR.G.state,
  bg:window.__DR.World.bgGroup.visible, stars:window.__DR.World.starGroups.map(g=>g.visible), ast:window.__DR.World.asteroids?window.__DR.World.asteroids.visible:null,
  terr:window.__DR.World.terrainGroup.children.filter(c=>c.visible).length}))));
console.log('ERRS '+JSON.stringify(errs.slice(0,8)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
