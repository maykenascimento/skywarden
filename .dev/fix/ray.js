const {chromium,boot,play,ARGS}=require('./lib.js');
(async()=>{
  const b=await chromium.launch({args:ARGS});
  const vp = process.argv[2]==='desk'?{w:1280,h:720}:{w:740,h:360,touch:true,dsf:2};
  const {page}=await boot(b,vp);
  await play(page,'classic');
  const out=await page.evaluate(()=>{
    const D=window.__DR,T=D.THREE,cam=D.camera,scene=D.scene;
    // map mesh -> ridge z
    const info=new Map();
    D.World.terrainMeshes.forEach(m=>{ info.set(m, Math.round(m.position.z)); });
    const others=new Set();
    scene.traverse(o=>{ if(o.isMesh&&!info.has(o)) others.add(o); });
    const ray=new T.Raycaster(); ray.far=20000;
    const W=innerWidth,H=innerHeight;
    const cols=[]; const NC=24;
    for(let ci=0;ci<NC;ci++){
      const sx=Math.round((ci+0.5)*W/NC);
      let mainCrest=null, skyBelow=[], midCrest=null, skyUnderMid=[];
      for(let y=0;y<H;y+=2){
        const ndc=new T.Vector2(sx/W*2-1, -(y/H*2-1));
        ray.setFromCamera(ndc,cam);
        const hits=ray.intersectObjects(scene.children,true).filter(h=>h.object.visible&&h.object.isMesh);
        let z=null;
        if(hits.length){ const o=hits[0].object; z=info.has(o)?info.get(o):'other'; }
        if(z===0&&mainCrest===null) mainCrest=y;
        if(z===-780&&midCrest===null) midCrest=y;
        if(mainCrest!==null&&z===null) skyBelow.push(y);
        if(midCrest!==null&&z===null&&mainCrest===null) skyUnderMid.push(y);
      }
      cols.push({x:sx,mainCrest,midCrest,skyBelow:skyBelow.length,skyBelowMax:skyBelow.length?Math.max(...skyBelow):-1,skyUnderMid:skyUnderMid.length});
    }
    return {W,H,camY:Math.round(cam.position.y),camZ:Math.round(cam.position.z),cols};
  });
  console.log(vp.w+'x'+vp.h,'camY',out.camY,'camZ',out.camZ);
  for(const c of out.cols) console.log('x='+String(c.x).padStart(4),'mainCrest='+String(c.mainCrest).padStart(4),'midCrest='+String(c.midCrest).padStart(4),'skyBelowGround='+c.skyBelow,'maxSkyY='+c.skyBelowMax,'skyUnderMid='+c.skyUnderMid);
  await b.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
