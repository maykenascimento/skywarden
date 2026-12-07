const {chromium}=require('/tmp/pw/node_modules/playwright');
const W=+(process.argv[2]||1280), H=+(process.argv[3]||720);
const MEAS=()=>{
  const D=window.__DR,T=D.THREE,G=D.G;
  const cam=D.Pix.on?D.Pix.cam:D.GCam, w=window.innerWidth,h=window.innerHeight;
  const px=w/(cam.right-cam.left), py=h/(cam.top-cam.bottom);
  const sx=x=>(x-cam.position.x)*px+w/2, sy=y=>h/2-(y-cam.position.y)*py;
  const bw=(o)=>{ if(!o)return null; o.updateWorldMatrix(true,false);
    const b=new T.Box3(); let any=false;
    o.traverse(m=>{ if(!m.isMesh||!m.visible)return; let q=m.parent,vis=true;
      while(q){if(!q.visible){vis=false;break;}q=q.parent;} if(!vis)return;
      m.updateWorldMatrix(true,false); const g=m.geometry; if(!g)return;
      if(!g.boundingBox)g.computeBoundingBox();
      b.union(g.boundingBox.clone().applyMatrix4(m.matrixWorld)); any=true; });
    if(!any)return null;
    return {w:+((b.max.x-b.min.x)*px).toFixed(2), h:+((b.max.y-b.min.y)*py).toFixed(2),
            x:+sx((b.min.x+b.max.x)/2).toFixed(1), y:+sy((b.max.y+b.min.y)/2).toFixed(1)}; };
  const quad=(e)=>{ const sp=e&&e._spr&&e._spr.mesh; if(!sp)return null; const b=bw(sp);
    let ink=null; try{ const info=D.Sprites.info[e._spr.key];
      if(info){const k=D.Sprites.inkOf(info,e._spr.row);
        ink={w:+(k.w*sp.scale.x/info.cw*px).toFixed(2), h:+(k.h*sp.scale.y/info.ch*py).toFixed(2)};} }catch(err){ink='ERR'+err.message;}
    return {cell:b, ink}; };
  const o={mode:D.Pix.on?'pix':'mesh', cam:[+cam.position.x.toFixed(1),+cam.position.y.toFixed(1)],
    px:+px.toFixed(4), py:+py.toFixed(4), k:+D.CamFrame.k.toFixed(4), visH:+D.CamFrame.visH.toFixed(1)};
  o.ship={mesh:bw(D.Player.mesh), spr:quad(D.Player)};
  o.en=[]; for(const t in D.EnemySys.pools){ for(const e of D.EnemySys.pools[t]){ if(!e.alive)continue;
    const X=sx(e.x); if(X<40||X>w-40)continue; if(o.en.length>=3)break;
    o.en.push({t:t,sx:+X.toFixed(1),sy:+sy(e.y).toFixed(1),mesh:bw(e.mesh),spr:quad(e)}); } if(o.en.length>=3)break; }
  const hh=D.Humanoid.pool.find(x=>x.alive&&sx(x.x)>40&&sx(x.x)<w-40);
  o.hum=hh?{sx:+sx(hh.x).toFixed(1),sy:+sy(hh.y).toFixed(1),mesh:bw(hh.mesh),spr:quad(hh)}:null;
  o.tgVis=D.World.terrainGroup.children.filter(c=>c.visible).length;
  o.glVis=D.World.terrainGroup.children.filter(c=>c.visible&&c.material&&c.material.vertexColors).length;
  o.follow=D.CamFrame.follow; o.k=+D.CamFrame.k.toFixed(4); o.visH=+D.CamFrame.visH.toFixed(1);
  o.ringCap=(()=>{const R=D.FX.rings.find(r=>r.mesh.visible); return R?+(R.mesh.scale.x*D.CamFrame.k).toFixed(1):null;})();
  o.ground=[-300,0,300].map(dx=>{const x=G.camX+dx; return [+sx(x).toFixed(1),+sy(D.Terrain.height(x)).toFixed(1)];});
  o.st=D.stats(); return o;
};
(async()=>{
const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--hide-scrollbars']});
const p=await b.newPage({viewport:{width:W,height:H}});
const errs=[]; p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200));});
p.on('pageerror',e=>errs.push('PE '+e.message.slice(0,200)));
await p.goto('http://localhost:8099/index.html');
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,null,{timeout:150000});
await p.evaluate(()=>{window.__DR.Audio.master=0;});
const tap=(sel)=>p.evaluate(s=>{const e=document.querySelector(s); if(!e)throw new Error('no '+s); e.click();},sel);
await tap('#titleBtns .btn[data-act="classic"]'); await p.waitForTimeout(300);
await tap('.card[data-act="pickmode"][data-mode="classic"]'); await p.waitForTimeout(300);
await tap('#launchBtn');
await p.waitForFunction(()=>window.__DR.G.state==='playing',null,{timeout:40000});
await p.waitForFunction(()=>window.__DR.CamFrame.visH!==2100,null,{timeout:10000});
if(errs.length){console.log('BOOTERR '+JSON.stringify(errs.slice(0,3)));await b.close();process.exit(1);}
await p.waitForTimeout(2500);
await p.evaluate(()=>{window.__DR.G.state='paused';});
await p.waitForTimeout(300);
const A=await p.evaluate(MEAS); await p.screenshot({path:'shots/m5_pix.png'});
await p.evaluate(()=>document.querySelector('#visSeg button[data-v="mesh"]').click());
await p.waitForTimeout(500);
const B=await p.evaluate(MEAS); await p.screenshot({path:'shots/m5_mesh.png'});
await p.evaluate(()=>document.querySelector('#visSeg button[data-v="sprites"]').click());
await p.waitForTimeout(500);
const C=await p.evaluate(MEAS); await p.screenshot({path:'shots/m5_back.png'});
console.log('PIX '+JSON.stringify(A));
console.log('MESH '+JSON.stringify(B));
console.log('BACK '+JSON.stringify(C));
// death in mesh mode
await p.evaluate(()=>document.querySelector('#visSeg button[data-v="mesh"]').click());
await p.waitForTimeout(300);
await p.evaluate(()=>{const D=window.__DR; D.G.lives=9; D.G.state='playing'; D.Player.die(false);});
await p.waitForTimeout(230);
await p.screenshot({path:'shots/m5_death1.png'});
const R=await p.evaluate(()=>{const D=window.__DR,T=D.THREE,h=window.innerHeight,w=window.innerWidth;
  const cam=D.Pix.on?D.Pix.cam:D.GCam; const px=w/(cam.right-cam.left);
  const rings=D.FX.rings.filter(r=>r.life>0).map(r=>({r:+r.r.toFixed(1),px:+(r.r*2*px).toFixed(1),frac:+(r.r*2*px/h).toFixed(3),op:+r.mesh.material.opacity.toFixed(2)}));
  const fl=D.FX.flashes.filter(f=>f.life>0).map(f=>({px:+(f.spr.scale.x*px).toFixed(1),frac:+(f.spr.scale.x*px/h).toFixed(3),op:+f.spr.material.opacity.toFixed(2)}));
  const big=[]; D.scene.traverse(o=>{ if(!o.isMesh||!o.visible)return; let pa=o.parent,vis=true; while(pa){if(!pa.visible){vis=false;break;}pa=pa.parent;} if(!vis)return;
    o.updateWorldMatrix(true,false); const g=o.geometry; if(!g.boundingBox)g.computeBoundingBox(); const bb=g.boundingBox;
    const s=new T.Vector3(); o.matrixWorld.decompose(new T.Vector3(),new T.Quaternion(),s);
    const ww=(bb.max.x-bb.min.x)*s.x*px, hh=(bb.max.y-bb.min.y)*s.y*(h/(cam.top-cam.bottom));
    const a=ww*hh/(w*h); if(a>0.08) big.push({n:o.name||o.type,g:g.type,ww:+ww.toFixed(0),hh:+hh.toFixed(0),a:+a.toFixed(2),
      col:'#'+(o.material.color?o.material.color.getHexString():'??'),op:o.material.opacity,bl:o.material.blending,
      cx:+(o.matrixWorld.elements[12]-cam.position.x).toFixed(0),cy:+(o.matrixWorld.elements[13]-cam.position.y).toFixed(0)});});
  return {rings:rings,flashes:fl,big:big.sort((a,b)=>b.a-a.a).slice(0,6)};});
console.log('DEATH '+JSON.stringify(R));
await p.waitForTimeout(420); await p.screenshot({path:'shots/m5_death2.png'});
await p.evaluate(()=>{window.__DR.G.state='paused';});
console.log('ERRS '+JSON.stringify(errs.slice(0,6)));
await b.close();
})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
