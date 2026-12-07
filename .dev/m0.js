const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const W=+(process.argv[2]||1280), H=+(process.argv[3]||720);
(async()=>{
const b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:W,height:H}});
p.on('pageerror',e=>console.log('PAGEERR',String(e).split('\n')[0]));
p.on('console',m=>{ if(m.type()==='error') console.log('CERR',m.text().slice(0,160)); });
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:120000});
await p.evaluate(()=>{ const D=window.__DR; if(D.Audio&&D.Audio.master!==undefined) D.Audio.master=0; });
await p.evaluate(()=>{ const el=document.querySelector('#titleBtns .btn[data-act="classic"]'); if(el) el.click(); });
await sleep(2500);
// install probe helpers
await p.evaluate(()=>{
  const D=window.__DR, T=D.THREE;
  window.P={
    cam(){ return D.Pix.on? D.Pix.cam : D.camera; },
    proj(cam,x,y,z,w,h){ const v=new T.Vector3(x,y,z); v.applyMatrix4(cam.matrixWorldInverse); v.applyMatrix4(cam.projectionMatrix);
      return [Math.round((v.x*0.5+0.5)*w*10)/10, Math.round((-v.y*0.5+0.5)*h*10)/10]; },
    eff(o){ let q=o; while(q){ if(!q.visible) return false; q=q.parent; } return true; },
    screenRect(cam,w,h){
      const out=[], box=new T.Box3(), v=new T.Vector3();
      D.scene.traverse(o=>{
        if(!o.isMesh && !o.isSprite && !o.isPoints && !o.isInstancedMesh) return;
        if(!window.P.eff(o)) return;
        if(o.isInstancedMesh){ out.push({t:'inst',n:o.name||o.type,c:o.count,vis:o.visible}); return; }
        if(!o.geometry) return;
        if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        if(!isFinite(box.min.x)) return;
        let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
        for(let i=0;i<8;i++){
          v.set(i&1?box.max.x:box.min.x, i&2?box.max.y:box.min.y, i&4?box.max.z:box.min.z);
          v.applyMatrix4(cam.matrixWorldInverse); v.applyMatrix4(cam.projectionMatrix);
          const sx=(v.x*0.5+0.5)*w, sy=(-v.y*0.5+0.5)*h;
          x0=Math.min(x0,sx);x1=Math.max(x1,sx);y0=Math.min(y0,sy);y1=Math.max(y1,sy);
        }
        out.push({t:o.type,n:o.name||'',x:Math.round(x0),y:Math.round(y0),w:Math.round(x1-x0),h:Math.round(y1-y0)});
      });
      return out;
    }
  };
});
const info = await p.evaluate(()=>{
  const D=window.__DR;
  const e=D.Art? D.Art.extent('player'):null;
  return { pix:D.PIX_ON, visuals:window.SET?0:0, camZ:D.CAM_Z, camY:D.G.camY|0, camX:D.G.camX|0,
    visH:D.CamFrame.visH|0, k:+D.CamFrame.k.toFixed(4), artW:D.Pix.ART_W, artH:D.Pix.ART_H, st:D.Pix.st, pw:+D.Pix.pw.toFixed(3),
    artScale:{ship:+D.ArtScale.ship.toFixed(3),enemy:+D.ArtScale.enemy.toFixed(3),hum:+D.ArtScale.hum.toFixed(3)},
    extPlayer:D.Art? D.Art.extent('player'):null, extHuman:D.Art?D.Art.extent('human'):null,
    shipMeshScale:D.Player.mesh.scale.x, state:D.G.state, enemies:D.stats().enemies, hums:D.stats().hums };
});
console.log('INFO', JSON.stringify(info));
// pause + measure both modes
const meas = async(tag)=>{
  const r = await p.evaluate(([W,H])=>{
    const D=window.__DR, cam=window.P.cam();
    const out={pix:D.PIX_ON, camZ:D.CAM_Z|0, camY:D.G.camY|0, camX:D.G.camX|0};
    const pm=D.Player.mesh.position;
    out.ship=window.P.proj(cam,pm.x,pm.y,0,W,H);
    out.shipW_world=+D.Art.extent('player').w.toFixed(2);
    const es=[]; for(const k in D.EnemySys.pools) for(const e of D.EnemySys.pools[k]) if(e.alive&&e.mesh){ es.push([k,e.mesh.position.x|0,e.mesh.position.y|0]); if(es.length>=3) break; }
    out.enemies=es.map(e=>({k:e[0],s:window.P.proj(cam,e[1],e[2],0,W,H)}));
    const hm=D.Humanoid.pool.find(h=>h.alive&&h.mesh);
    out.hum=hm?window.P.proj(cam,hm.mesh.position.x,hm.mesh.position.y,0,W,H):null;
    const tb=D.World.terrainGroup.position.x;
    out.ridge=[-250,0,250].map(d=>{ const X=(D.Player.mesh.position.x+d); const y=D.Terrain.height(X-tb);
      return {X:Math.round(X), y:Math.round(y), s:window.P.proj(cam,X,y,0,W,H)}; });
    out.ridgePer=[0,1,2].map(i=>{ const X=D.Player.mesh.position.x+i*777; return [Math.round(D.Terrain.height(X)), Math.round(D.Terrain.height(X-tb))]; });
    return out;
  },[W,H]);
  console.log(tag, JSON.stringify(r));
};
await p.evaluate(()=>{ window.__DR.G.state='paused'; });
await sleep(400); await meas('PIX  ');
await p.screenshot({path:'/workspace/.dev/shots/m0_pix.png'});
// switch to mesh mode via the settings UI path
await p.evaluate(()=>{ const D=window.__DR; window.SETX=D.SET||null; });
await p.evaluate(()=>{ const b=[...document.querySelectorAll('#visSeg button')].find(x=>x.dataset.v==='mesh'); if(b) b.click(); else { console.log('no visSeg'); } });
await sleep(600);
await p.evaluate(()=>{ window.__DR.G.state='paused'; });
await sleep(300); await meas('MESH ');
await p.screenshot({path:'/workspace/.dev/shots/m0_mesh.png'});
// back to pixel
await p.evaluate(()=>{ const b=[...document.querySelectorAll('#visSeg button')].find(x=>x.dataset.v==='sprites'); if(b) b.click(); });
await sleep(600);
console.log('BACK', JSON.stringify(await p.evaluate(()=>({pix:window.__DR.PIX_ON, state:window.__DR.G.state}))));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
