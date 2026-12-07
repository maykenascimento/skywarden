const { chromium } = require('/tmp/pw/node_modules/playwright');
(async () => {
  const W = +(process.argv[2]||1280), H = +(process.argv[3]||720);
  const b = await chromium.launch({ headless:true, args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'] });
  const p = await b.newPage({ viewport:{width:W,height:H} });
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,140)));
  await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
  await p.waitForFunction(()=>window.__DR&&window.__DR.ready,null,{timeout:150000});
  await p.evaluate(()=>{ window.__DR.Audio.master=0; });
  const tap=s=>p.evaluate(s=>{const e=document.querySelector(s); if(e)e.click();},s);
  await tap('#titleBtns .btn[data-act="classic"]');
  await tap('.card[data-act="pickmode"][data-mode="classic"]');
  await tap('#launchBtn');
  await p.waitForFunction(()=>window.__DR.G.state==='playing',null,{timeout:40000});
  await p.waitForFunction(()=>window.__DR.CamFrame.visH!==2100,null,{timeout:10000});
  await p.evaluate(()=>{ document.querySelector('#visSeg button[data-v="mesh"]').click(); });
  await p.waitForTimeout(1200);
  await p.evaluate(async()=>{ const D=window.__DR; D.G.state='playing'; D.Player.invuln=99;
    for(let i=0;i<6;i++){ D.Player.fireCd=0; D.Player.fire(); await new Promise(r=>setTimeout(r,80)); }
    D.G.state='paused'; });
  await p.waitForTimeout(900);
  const cap=()=>p.evaluate(()=>{
    const D=window.__DR, CF=D.CamFrame, on=D.Pix.on, cam=(on?D.Pix.cam:D.GCam);
    const w=innerWidth,h=innerHeight;
    const sx=x=>(x-cam.position.x)*(w/(2*cam.right))+w/2;
    const sy=y=>h/2-(y-cam.position.y)*(h/(2*cam.top));
    const mz=D.Player.muzzle();
    return { on, n:D.Bullets.pool.filter(b=>b.alive).length,
      nose:[+sx(mz.x).toFixed(1),+sy(mz.y).toFixed(1)],
      ship:[+sx(D.Player.x).toFixed(1),+sy(D.Player.y).toFixed(1)],
      b:D.Bullets.pool.filter(b=>b.alive).slice(0,3).map(b=>({x:+b.x.toFixed(1),y:+b.y.toFixed(1),len:+b.len.toFixed(1),flown:+b.flown.toFixed(1),
        th:+b.thickPx.toFixed(2),core:+b.corePx.toFixed(2),minPx:b.minPx,maxPx:b.maxPx,
        s:[+sx(b.x).toFixed(1),+sy(b.y).toFixed(1)], e:[+sx(b.x+b.len).toFixed(1),+sy(b.y).toFixed(1)]})) };
  });
  const a=await cap(); await p.screenshot({path:'shots/laser_mesh.png'});
  await p.evaluate(()=>{ document.querySelector('#visSeg button[data-v="sprites"]').click(); });
  await p.waitForTimeout(600);
  const c=await cap(); await p.screenshot({path:'shots/laser_pix.png'});
  console.log('MESH',JSON.stringify(a));
  console.log('PIX ',JSON.stringify(c));
  console.log('ERRS',JSON.stringify(errs.slice(0,3)));
  await b.close();
})().catch(e=>{ console.log('FAIL',e.message); process.exit(1); });
