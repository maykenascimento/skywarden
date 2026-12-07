const { chromium } = require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio'];
const URL='http://localhost:8099/index.html';
const log=(...a)=>console.log(...a);

async function boot(browser,route){
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});
  const page=await ctx.newPage();
  const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
  page.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text().slice(0,200)); });
  if(route) await route(page);
  await page.goto(URL,{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded || window.__DR.Sprites.err',null,{timeout:30000});
  return {ctx,page,errs};
}
const frame=(page,n=3)=>page.evaluate(n=>new Promise(r=>{let i=0;const f=()=>{if(++i>=n)return r();requestAnimationFrame(f)};requestAnimationFrame(f);}),n);

(async()=>{
const browser=await chromium.launch({args:ARGS, executablePath:process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell'});
/* ---------------- A: attract demo (title) ---------------- */
{
  const {ctx,page,errs}=await boot(browser);
  const st=await page.evaluate(()=>{
    const S=window.__DR.Sprites, P=window.__DR.Player;
    return { state:window.__DR.G.state, err:S.err, loaded:S.loaded, on:S.on,
      sheets:window.__DR.Sprites.tex? Object.keys(S.tex).map(k=>k+':'+(S.tex[k]?'ok':'MISSING')) : [],
      info:Object.keys(S.info).map(k=>{const i=S.info[k];return k+' '+i.cw+'x'+i.ch+' cols'+i.cols+' rows'+JSON.stringify(i.rows)+' fps'+i.fps+' origin '+i.ox+','+i.oy+' ink['+i.boxes.map(b=>b.w+'x'+b.h).join(',')+']';}),
      player:{ hasSpr:!!P._spr, meshVis:P.mesh.visible, sprVis:P._spr?P._spr.mesh.visible:null,
        frame:P._spr?P._spr.frame:null, row:P._spr?P._spr.row:null, dir:P.dir,
        scale:P._spr?[+P._spr.mesh.scale.x.toFixed(2),+P._spr.mesh.scale.y.toFixed(2)]:null,
        pos:P._spr?[+P._spr.mesh.position.x.toFixed(1),+P._spr.mesh.position.y.toFixed(1)]:null,
        meshPos:[+P.mesh.position.x.toFixed(1),+P.mesh.position.y.toFixed(1)] } };
  });
  log('A1 title/attract:', JSON.stringify(st,null,1));
  await frame(page,20);
  const f1=await page.evaluate(()=>({f:window.__DR.Player._spr.frame, t:window.__DR.Player._spr.t}));
  await new Promise(r=>setTimeout(r,600));
  const f2=await page.evaluate(()=>({f:window.__DR.Player._spr.frame, t:window.__DR.Player._spr.t}));
  log('A2 player anim advances on title:', JSON.stringify({f1,f2,animating:f2.f!==f1.f||f2.t!==f1.t}));
  fs.writeFileSync('/tmp/sprtest/a-title.png', Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  log('A errs:', errs.length?errs:'none');
  await ctx.close();
}
/* ---------------- B: live run, all actor sheets ---------------- */
{
  const {ctx,page,errs}=await boot(browser);
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
  await page.waitForTimeout(1200);
  await page.evaluate(()=>{
    const D=window.__DR;
    for(const n of ['lander','mutant','bomber','pod','swarm','baiter','spawn','turret'])
      D.EnemySys.spawn(n, D.Player.x-900+ (['lander','mutant','bomber','pod','swarm','baiter','spawn','turret'].indexOf(n))*230, D.Player.y+80, {});
    for(let i=0;i<5;i++) D.Humanoid.spawn(D.Player.x-400+i*160,{});
  });
  await page.waitForTimeout(1500);
  const rep=await page.evaluate(()=>{
    const D=window.__DR, S=D.Sprites;
    const list=[];
    const P=D.Player;
    if(P._spr) list.push({who:'player', key:P._spr.key, meshVis:P.mesh.visible, sprVis:P._spr.mesh.visible,
      frame:P._spr.frame, row:P._spr.row, dir:P.dir, w:+P._spr.mesh.scale.x.toFixed(2), h:+P._spr.mesh.scale.y.toFixed(2)});
    for(const k in D.EnemySys.pools) for(const e of D.EnemySys.pools[k]) if(e.alive) list.push({who:e.type, key:e._spr?e._spr.key:null,
      meshVis:e.mesh.visible, sprVis:e._spr?e._spr.mesh.visible:null, frame:e._spr?e._spr.frame:null, row:e._spr?e._spr.row:null,
      vx:Math.round(e.vx), dir:e.dir, state:e.state, w:e._spr?+e._spr.mesh.scale.x.toFixed(2):0, h:e._spr?+e._spr.mesh.scale.y.toFixed(2):0});
    for(const h of D.Humanoid.pool) if(h.alive) list.push({who:'human', key:h._spr?h._spr.key:null, meshVis:h.mesh.visible,
      sprVis:h._spr?h._spr.mesh.visible:null, frame:h._spr?h._spr.frame:null, row:h._spr?h._spr.row:null,
      vx:Math.round(h.vx), dir:h.dir, state:h.state, w:h._spr?+h._spr.mesh.scale.x.toFixed(2):0, h:h._spr?+h._spr.mesh.scale.y.toFixed(2):0});
    // size comparison against the generated meshes
    const sizes={};
    const cmp=(ent,cat)=>{ if(!ent._spr) return null; const i=S.info[ent._spr.key], k=ent._spr.mesh.scale.x/i.cw;
      const ink=i.boxes[0];
      if(cat==='hum'){ const m=S.extent('human'); return {meshW:+(m.w*D.ArtScale.hum).toFixed(1), sprW:+(ink.w*k).toFixed(1), meshH:+(m.h*D.ArtScale.hum).toFixed(1), sprH:+(ink.h*k).toFixed(1)}; }
      if(cat==='player'){ const m=S.extent('ship'); return {meshW:+(m.w*D.ArtScale.ship).toFixed(1), sprW:+(ink.w*k).toFixed(1), meshH:+(m.h*D.ArtScale.ship).toFixed(1), sprH:+(ink.h*k).toFixed(1)}; }
      const m=S.extent(S.meshKey(ent.type)); return {meshW:+(m.w*D.ArtScale.enemy).toFixed(1), sprW:+(ink.w*k).toFixed(1), meshH:+(m.h*D.ArtScale.enemy).toFixed(1), sprH:+(ink.h*k).toFixed(1)}; };
    sizes.player=cmp(P,'player');
    for(const k in D.EnemySys.pools) for(const e of D.EnemySys.pools[k]) if(e.alive&&!sizes[e.type]) sizes[e.type]=cmp(e,'enemy');
    for(const h of D.Humanoid.pool) if(h.alive&&!sizes.human){ sizes.human=cmp(h,'hum'); break; }
    return { list, sizes, rootVis:S.root.visible, on:S.on };
  });
  log('B live run entities:'); for(const e of rep.list) log('  ',JSON.stringify(e));
  log('B sizes (world units, mesh vs sprite):', JSON.stringify(rep.sizes));
  log('B root visible:',rep.rootVis,'on:',rep.on);
  fs.writeFileSync('/tmp/sprtest/b-sprites.png', Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  /* row / frame behaviour with the sim paused (AI frozen, skin still synced) */
  await page.evaluate(()=>window.__DR.UI.pause(true));
  await frame(page,2);
  const probe=await page.evaluate(async()=>{
    const D=window.__DR, S=D.Sprites, out={missing:[]};
    const wait=n=>new Promise(r=>{let i=0;const f=()=>{if(++i>=n)return r();requestAnimationFrame(f)};requestAnimationFrame(f);});
    const P=D.Player;
    const one=(t)=>{ const arr=D.EnemySys.pools[t]; if(!arr) { out.missing.push(t); return null; }
      let e=arr.find(x=>x.alive); if(!e){ e=D.EnemySys.spawn(t,D.Player.x-500,D.Player.y+80,{}); }
      return (e&&e.alive)?e:null; };
    const hum=()=>{ let h=D.Humanoid.pool.find(x=>x.alive); if(!h) h=D.Humanoid.spawn(D.Player.x-200,{}); return h; };
    // player rows follow dir
    P.dir=-1; await wait(2); out.playerLeft={row:P._spr.row, dir:P.dir, expect:S.info['player-ship'].rows.indexOf('left')};
    P.dir=1;  await wait(2); out.playerRight={row:P._spr.row, expect:S.info['player-ship'].rows.indexOf('right')};
    // colonist: walk row from vx, one held frame when not walking
    const h1=hum(); h1.state='walk'; h1.vx=-120; await wait(2);
    out.humWalkLeft={row:h1._spr.row, frame:h1._spr.frame, expect:S.info.humanoid.rows.indexOf('left')};
    h1.vx=120; await wait(2); out.humWalkRight={row:h1._spr.row, expect:S.info.humanoid.rows.indexOf('right')};
    h1.state='abducted'; const fa=h1._spr.frame; await wait(6);
    out.humHold={state:h1.state, frameSame:h1._spr.frame===fa, frame:h1._spr.frame};
    h1.state='walk'; h1.vx=0; await wait(4); const f0=h1._spr.frame; await wait(6);
    out.humIdleHold={frameSame:h1._spr.frame===f0, frame:h1._spr.frame};
    h1.state='falling'; const ff=h1._spr.frame; await wait(6);
    out.humFallHold={frameSame:h1._spr.frame===ff, frame:h1._spr.frame};
    // lander: hover frames vs extended claw while grabbing / carrying
    const land=one('lander');
    if(land){ land.state='fly'; land.carry=null; await wait(2); const lf=land._spr.frame; await wait(8);
      out.landerHover={f1:lf,f2:land._spr.frame, half:land._spr.frame<4};
      land.state='grab'; await wait(3); out.landerGrab={frame:land._spr.frame, secondHalf:land._spr.frame>=4};
      land.state='fly'; land.carry={}; await wait(3); out.landerCarry={frame:land._spr.frame, secondHalf:land._spr.frame>=4}; }
    // direction rows
    for(const t of ['bomber','swarm','spawn','baiter']){ const e=one(t); if(!e) continue;
      e.vx=-200; await wait(2); const L=e._spr.row;
      e.vx=200; await wait(2); const R=e._spr.row;
      out['dir_'+t]={left:L, right:R, rows:S.info[e._spr.key].rows}; }
    for(const t of ['mutant','pod']){ const e=one(t); if(!e) continue;
      out['row_'+t]={rows:S.info[e._spr.key].rows, row:e._spr.row}; }
    // baiter dash speed
    const b=one('baiter');
    if(b){ const rate=async(set)=>{ b._dashPrev=set; b._dashT=set>0?0.55:0;
        const t0=b._spr.t; await wait(12); return b._spr.t-t0; };
      const slow=await rate(0), fast=await rate(0.55);
      out.baiterSpeed={slow:+slow.toFixed(3), fast:+fast.toFixed(3), ratio:+(fast/slow).toFixed(2)}; }
    return out;
  });
  log('B row/frame probes:'); log(JSON.stringify(probe,null,1));
  await page.evaluate(()=>window.__DR.UI.pause(false));
  log('B errs:', errs.length?errs:'none');
  /* ---- deterministic skin checks -------------------------------------
     Driving the AI makes frame/row state move on its own, so the mapping is
     verified by calling Sprites.tick() directly with a fixed dt while the
     simulation is frozen, then re-checked live for the player. */
  await page.evaluate(()=>window.__DR.UI.pause(true));
  const det=await page.evaluate(()=>{
    const D=window.__DR,S=D.Sprites,out={};
    const run=(e,cat,n,dt)=>{for(let i=0;i<n;i++)S.tick(e,cat,dt);};
    // the quad is 4 vertices, each carrying its own corner of the cell
    const uvOK=e=>{const s=e._spr,i=S.info[s.key],a=s.mesh.geometry.attributes.uv.array,eps=1e-6;
      const u0=s.frame/i.cols,u1=(s.frame+1)/i.cols,vT=1-s.row/i.srows,vB=1-(s.row+1)/i.srows;
      const E=[u0,vB,u1,vB,u1,vT,u0,vT];
      for(let k=0;k<8;k++) if(Math.abs(a[k]-E[k])>eps) return false;
      return true;};
    const P=D.Player; const f0=P._spr.frame; run(P,'player',7,0.1);
    out.playerTick={f0,f1:P._spr.frame,advanced:P._spr.frame!==f0,uv:uvOK(P)};
    // on-screen size: the painted art should read ~3.75% of the viewport width
    const ppu=window.__DR.CamFrame.k||1;
    const inf=S.info[P._spr.key], artW=P._spr.mesh.scale.x*(inf.boxes[0].w/inf.cw);
    out.shipPx={ artWorld:+artW.toFixed(1), artPx:+(artW*ppu).toFixed(1),
      pctOfWidth:+(100*artW*ppu/window.innerWidth).toFixed(2) };
    // humanoid: walks -> animates, idle/falling -> holds frame 0
    const h=D.Humanoid.pool.find(x=>x.alive);
    h.state='walk'; h.vx=140; const h0=h._spr.frame; run(h,'hum',9,0.1);
    out.humWalk={f0:h0,f1:h._spr.frame,advanced:h._spr.frame!==h0,uv:uvOK(h),row:h._spr.row};
    h.state='idle'; h.vx=0; run(h,'hum',3,0.1);
    const i0=h._spr.frame; run(h,'hum',9,0.1);
    out.humIdle={held:h._spr.frame===i0,frame:h._spr.frame};
    h.state='falling'; run(h,'hum',6,0.1);
    out.humFalling={frame:h._spr.frame,held:h._spr.frame===0};
    h.state='walk'; h.vx=0;
    // lander: hover frames in the first half, claw frames in the second
    const L=D.EnemySys.pools.lander.find(e=>e.alive);
    L.state='fly'; L.carry=null; L._spr.t=0; run(L,'enemy',3,0.1);
    out.landerHover={frame:L._spr.frame,half:L._spr.frame<4};
    L.state='grab'; L._spr.t=0; run(L,'enemy',3,0.1);
    out.landerGrab={frame:L._spr.frame,half:L._spr.frame>=4};
    L.state='fly'; L.carry={}; L._spr.t=0; run(L,'enemy',3,0.1);
    out.landerCarry={frame:L._spr.frame,half:L._spr.frame>=4};
    L.state='fly'; L.carry=null;
    // every enemy family: geometry UVs match the cell it claims to draw
    out.uvAll={};
    for(const t of ['lander','mutant','bomber','pod','swarm','spawn','baiter']){
      const e=(D.EnemySys.pools[t]||[]).find(x=>x.alive);
      if(!e){ out.uvAll[t]='absent'; continue; }
      const key=S.planFor(e,'enemy').key;
      e._spr.t=0; run(e,'enemy',Math.ceil(1/S.info[key].fps)+0.01,0.1);
      out.uvAll[t]={key:e._spr.key,row:e._spr.row,frame:e._spr.frame,uv:uvOK(e)};
    }
    // baiter: 1.5x cycle while it charges a dash (timer held, AI frozen)
    const b=(D.EnemySys.pools.baiter||[]).find(e=>e.alive);
    if(b){ const meas=dash=>{ b._dashPrev=b.dashT; b._dashT=dash; const t0=b._spr.t;
        run(b,'enemy',10,0.05); return b._spr.t-t0; };
      const slow=meas(0), fast=meas(0.55);
      out.baiter={slow:+slow.toFixed(4),fast:+fast.toFixed(4),ratio:+(fast/slow).toFixed(3)}; }
    // the generated mesh stands down, its FX children do not
    // with the ship drawn (not mid-blink) the generated mesh must be off the
    // camera layer while its shield bubble stays on it
    P.invuln=0; P.mesh.visible=true; run(P,'player',1,0);
    const Lb=D.EnemySys.pools.lander.find(e=>e.alive);
    Lb.state='grab'; Lb.carry=null; Lb.mesh.visible=true; run(Lb,'enemy',1,0);
    const beam=Lb.mesh.userData.beam;
    out.layers={ playerMeshOnCamera:D.camera.layers.test(P.mesh.layers),
                 shieldOnCamera:D.camera.layers.test(D.Player.shieldMesh.layers),
                 shieldChildOfMesh:D.Player.shieldMesh.parent===P.mesh,
                 humMeshOnCamera:D.camera.layers.test(h.mesh.layers),
                 landerMeshOnCamera:D.camera.layers.test(Lb.mesh.layers),
                 beam: beam? {onCamera:D.camera.layers.test(beam.layers), visible:beam.visible,
                              childOfMesh:beam.parent===Lb.mesh} : 'no beam node' };
    return out; });
  log('B skin checks:',JSON.stringify(det,null,1));
  // and the player cycle really advances with the live clock
  await page.evaluate(()=>window.__DR.UI.pause(false));
  await page.waitForTimeout(150);
  const live=await page.evaluate(async()=>{ const D=window.__DR;
    const f1=D.Player._spr.frame; await new Promise(r=>setTimeout(r,500));
    return {f1,f2:D.Player._spr.frame,advancing:f1!==D.Player._spr.frame}; });
  log('B live player cycle:',JSON.stringify(live));
  await ctx.close();
}
/* ---------------- C: mid-run toggle from the settings panel ---------------- */
{
  const {ctx,page,errs}=await boot(browser);
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
  await page.waitForTimeout(1200);
  await page.evaluate(()=>{ const D=window.__DR;
    for(const n of ['lander','mutant','bomber','pod','swarm','baiter']) D.EnemySys.spawn(n,D.Player.x-700+['lander','mutant','bomber','pod','swarm','baiter'].indexOf(n)*200,D.Player.y+90,{});
    for(let i=0;i<4;i++) D.Humanoid.spawn(D.Player.x-300+i*150,{}); });
  await page.waitForTimeout(900);
  const snap=()=>page.evaluate(()=>{ const D=window.__DR;
    return { state:D.G.state, score:D.G.score, wave:D.G.wave, lives:D.G.lives,
      enemies:D.EnemySys.pools? Object.values(D.EnemySys.pools).flat().filter(e=>e.alive).length : 0,
      hums:D.Humanoid.pool.filter(h=>h.alive).length,
      px:+D.Player.x.toFixed(4), py:+D.Player.y.toFixed(4), camX:+D.G.camX.toFixed(4),
      ex:D.EnemySys.pools.lander&&D.EnemySys.pools.lander[0]? +D.EnemySys.pools.lander[0].x.toFixed(4):null,
      on:D.Sprites.on, root:D.Sprites.root.visible,
      vis:{ playerMesh:D.Player.mesh.visible, playerSpr:!!(D.Player._spr&&D.Player._spr.mesh.visible),
            enemyMesh:D.EnemySys.pools.lander[0].mesh.visible, enemySpr:!!(D.EnemySys.pools.lander[0]._spr&&D.EnemySys.pools.lander[0]._spr.mesh.visible),
            humMesh:D.Humanoid.pool[0].mesh.visible, humSpr:!!(D.Humanoid.pool[0]._spr&&D.Humanoid.pool[0]._spr.mesh.visible) } }; });
  // pause -> SETTINGS (the real UI path)
  await page.evaluate(()=>window.__DR.UI.pause(true));
  await page.locator('[data-act="settings"]:visible').first().click();
  await page.waitForTimeout(200);
  const seg=await page.evaluate(()=>({visOn:document.querySelector('#visSeg button.on').dataset.v,
    rowLabel:[...document.querySelectorAll('#ovSettings .setRow .k')].map(e=>e.childNodes[0].textContent.trim())}));
  log('C settings rows:',JSON.stringify(seg));
  const before=await snap();
  await page.locator('#visSeg button[data-v="mesh"]:visible').first().click();
  await page.waitForTimeout(400);
  const afterMesh=await snap();
  fs.writeFileSync('/tmp/sprtest/c-mesh.png', Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  await page.locator('#visSeg button[data-v="sprites"]:visible').first().click();
  await page.waitForTimeout(400);
  const afterSpr=await snap();
  fs.writeFileSync('/tmp/sprtest/c-sprites.png', Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  log('C before :',JSON.stringify(before));
  log('C mesh   :',JSON.stringify(afterMesh));
  log('C spr    :',JSON.stringify(afterSpr));
  /* the two looks really differ on screen, measured from the frozen frame */
  const shot=()=>page.evaluate(()=>{ const D=window.__DR,r=D.renderer;
    r.setRenderTarget(null); r.render(D.scene,D.camera);
    const c=document.createElement('canvas'); c.width=200;c.height=112; const g=c.getContext('2d');
    g.drawImage(r.domElement,0,0,200,112);
    const d=g.getImageData(0,0,200,112).data; let lit=0,sum=0;
    for(let i=0;i<d.length;i+=4){ const v=d[i]+d[i+1]+d[i+2]; sum+=v; if(v>24) lit++; }
    return {px:Array.from(d), lit, sum, on:D.Sprites.on, root:D.Sprites.root.visible}; });
  const diffPix=(A,B)=>{let n=0;for(let i=0;i<A.px.length;i+=4){
    if(Math.abs(A.px[i]-B.px[i])+Math.abs(A.px[i+1]-B.px[i+1])+Math.abs(A.px[i+2]-B.px[i+2])>36) n++; } return n;};
  const fp=o=>`on=${o.on} root=${o.root} lit=${o.lit} sum=${o.sum}`;
  const s1=await shot(), s2=await shot();
  log('C shot sprites  #1:',fp(s1),' #2:',fp(s2),' diff:',diffPix(s1,s2));
  await page.locator('#visSeg button[data-v="mesh"]:visible').first().click();
  await page.waitForTimeout(300);
  const m1=await shot(), m2=await shot();
  log('C shot mesh     #1:',fp(m1),' #2:',fp(m2),' diff:',diffPix(m1,m2));
  await page.locator('#visSeg button[data-v="sprites"]:visible').first().click();
  await page.waitForTimeout(300);
  const k1=await shot(), k2=await shot();
  log('C shot sprites2 #1:',fp(k1),' #2:',fp(k2),' diff:',diffPix(k1,k2));
  log('C pixel diff  sprites#1 vs mesh#1 :', diffPix(s1,m1));
  log('C pixel diff  mesh#1   vs sprites2#1:', diffPix(m1,k1));
  log('C pixel diff  sprites#1 vs sprites2#1:', diffPix(s1,k1));
  // leave the panel, resume, and prove the run carries on with the same state
  await page.locator('[data-act="back"]:visible').first().click();
  await page.waitForTimeout(200);
  await page.evaluate(()=>window.__DR.UI.pause(false));
  await page.waitForTimeout(600);
  const res=await snap();
  const same=before.score===res.score&&before.wave===res.wave&&before.lives===res.lives;
  log('C resumed:',JSON.stringify(res),' stateWasPlaying:',res.state==='playing',' score/wave/lives identical to before:',same);
  await page.waitForTimeout(400);
  // persistence across reload
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('skywarden.save.v1')).settings.visuals);
  log('C saved visuals:',saved);
  log('C errs:', errs.length?errs:'none');
  await ctx.close();
}
/* ---------------- D: one sheet missing -> that entity keeps its mesh ---------------- */
{
  const {ctx,page,errs}=await boot(browser, async(page)=>{
    // the file on disk is never touched: the request is answered as missing
    await page.route('**/assets/skywarden/sprites/animations/lander.png', r=>r.fulfill({status:404,body:'gone'}));
  });
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
  await page.waitForTimeout(1200);
  await page.evaluate(()=>{ const D=window.__DR;
    D.EnemySys.spawn('lander',D.Player.x-300,D.Player.y+80,{});
    D.EnemySys.spawn('mutant',D.Player.x-100,D.Player.y+80,{}); });
  await page.waitForTimeout(900);
  const out=await page.evaluate(()=>{ const D=window.__DR,S=D.Sprites;
    const land=D.EnemySys.pools.lander.find(e=>e.alive), mut=D.EnemySys.pools.mutant.find(e=>e.alive);
    const cam=o=>D.camera.layers.test(o.layers);
    const g=e=>e?{sprite:!!(e._spr&&e._spr.mesh.visible), meshVis:!!e.mesh.visible, meshOnCamera:cam(e.mesh)}:'absent';
    return { err:S.err, loaded:S.loaded,
      tex:{lander:!!S.tex.lander, mutant:!!S.tex.mutant, player:!!S.tex['player-ship']},
      lander:g(land), mutant:g(mut), player:g(D.Player) }; });
  log('D fallback:',JSON.stringify(out));
  const real=errs.filter(e=>!/Failed to load resource|lander\.png|404/.test(e));
  log('D errs:', real.length?real:'none');
  await ctx.close();
}
/* ---------------- E: the whole sheet pack missing -> plain generated art ---------------- */
{
  const {ctx,page,errs}=await boot(browser, async(page)=>{
    await page.route('**/assets/skywarden/sprites/animations/**', r=>r.fulfill({status:404,body:'gone'}));
  });
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
  await page.waitForTimeout(1500);
  const out=await page.evaluate(()=>{ const D=window.__DR,S=D.Sprites,cam=o=>D.camera.layers.test(o.layers);
    const e=D.EnemySys.pools.lander.find(x=>x.alive);
    return { err:S.err, loaded:S.loaded, on:S.on, rootVis:S.root.visible,
      player:{meshOnCamera:cam(D.Player.mesh), sprite:!!(D.Player._spr&&D.Player._spr.mesh.visible)},
      lander: e?{meshOnCamera:cam(e.mesh), sprite:!!(e._spr&&e._spr.mesh.visible)}:'absent',
      playing:D.G.state, score:D.G.score, wave:D.G.wave, lives:D.G.lives }; });
  log('E no sheets:',JSON.stringify(out));
  const real=errs.filter(x=>!/Failed to load resource|animations\/|404/.test(x));
  log('E errs:', real.length?real:'none');
  await ctx.close();
}
/* ---------------- F: persistence across reload + frame cost of the skin ---------------- */
{
  const meas=async(preset)=>{
    const ctx=await browser.newContext({viewport:{width:1280,height:720}});
    const page=await ctx.newPage(); const errs=[];
    page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
    page.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
    if(preset) await page.addInitScript(()=>{ try{ const k='skywarden.save.v1';
      const d=JSON.parse(localStorage.getItem(k)||'{}');
      d.settings=Object.assign({},d.settings,{visuals:'mesh'});
      localStorage.setItem(k,JSON.stringify(d)); }catch(e){} });
    await page.goto('http://localhost:8099/index.html',{waitUntil:'load'});
    await page.waitForFunction('window.__DR && window.__DR.ready');
    await page.waitForFunction('window.__DR.Sprites.loaded || window.__DR.Sprites.err');
    await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
    await page.waitForTimeout(2500);
    const vis=await page.evaluate(()=>({on:window.__DR.Sprites.on, root:window.__DR.Sprites.root.visible,
      meshLayer:window.__DR.camera.layers.test(window.__DR.Player.mesh.layers)}));
    const fps=await page.evaluate(t=>new Promise(res=>{ let n=0; const t0=performance.now();
      const step=()=>{ n++; if(performance.now()-t0<t) requestAnimationFrame(step);
        else res(+(n/((performance.now()-t0)/1000)).toFixed(1)); }; requestAnimationFrame(step); }),6000);
    const st=await page.evaluate(()=>window.__DR.stats());
    await ctx.close();
    return { vis, fps, state:st.state, score:st.score, enemies:st.enemies,
             hums:st.humans!==undefined?st.humans:null, errs:errs.length?errs:'none' };
  };
  log('F sprites mode:',JSON.stringify(await meas(null)));
  log('F mesh mode   :',JSON.stringify(await meas('mesh')));
}
await browser.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
