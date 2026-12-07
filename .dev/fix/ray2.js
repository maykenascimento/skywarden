const {chromium,boot,play,ARGS}=require('./lib.js');
(async()=>{
  const b=await chromium.launch({args:ARGS});
  const vp = process.argv[2]==='desk'?{w:1280,h:720}:{w:740,h:360,touch:true,dsf:2};
  const {page}=await boot(b,vp);
  await play(page,'classic');
  const out=await page.evaluate(()=>{
    const D=window.__DR,T=D.THREE,cam=D.camera,scene=D.scene;
    const info=new Map(); D.World.terrainMeshes.forEach(m=>info.set(m,Math.round(m.position.z)));
    const ray=new T.Raycaster(); ray.far=20000;
    const W=innerWidth,H=innerHeight; const res=[];
    for(const sx of [Math.round(W*0.3),Math.round(W*0.5),Math.round(W*0.7)]){
      const rows=[];
      for(let y=0;y<H;y+=4){
        ray.setFromCamera(new T.Vector2(sx/W*2-1,-(y/H*2-1)),cam);
        const hits=ray.intersectObjects(scene.children,true).filter(h=>h.object.visible&&h.object.isMesh);
        rows.push({y, first: hits.length? (info.has(hits[0].object)?'ridge'+info.get(hits[0].object):hits[0].object.type+'/'+(hits[0].object.name||'?')) : 'SKY',
                   d: hits.length?Math.round(hits[0].distance):0,
                   all: hits.slice(0,3).map(h=>(info.has(h.object)?'r'+info.get(h.object):h.object.type)).join(',')});
      }
      res.push({sx,rows});
    }
    return {W,H,camY:Math.round(cam.position.y),camZ:Math.round(cam.position.z),res};
  });
  console.log('camY',out.camY,'camZ',out.camZ,'W',out.W,'H',out.H);
  for(const c of out.res){ console.log('--- x='+c.sx);
    for(const r of c.rows) console.log(String(r.y).padStart(4), r.first.padEnd(16), 'd='+String(r.d).padStart(5), r.all);
  }
  await b.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
