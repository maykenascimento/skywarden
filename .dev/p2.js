const { chromium } = require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio'];
const URL='http://localhost:8099/index.html';
const log=(...a)=>console.log(...a);
const EXE=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';

async function boot(browser,route,vp){
  const ctx=await browser.newContext({viewport:vp||{width:1280,height:720}});
  const page=await ctx.newPage();
  const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
  page.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text().slice(0,160)); });
  if(route) await route(page);
  await page.goto(URL,{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded || window.__DR.Sprites.err',null,{timeout:30000});
  return {ctx,page,errs};
}
const wait=(page,ms)=>page.waitForTimeout(ms);

/* everything part 2 touches, in one probe */
const PROBE = ()=>{
  const D=window.__DR,S=D.Sprites,cam=o=>D.camera.layers.test(o.layers);
  const q=e=>e&&e._spr?{key:e._spr.key,vis:!!(e._spr.mesh.visible),frame:e._spr.frame,
    t:+e._spr.t.toFixed(2),w:+e._spr.mesh.scale.x.toFixed(1),h:+e._spr.mesh.scale.y.toFixed(1),
    x:Math.round(e._spr.mesh.position.x),y:Math.round(e._spr.mesh.position.y),onCam:cam(e._spr.mesh)}:null;
  const mines=D.Mines.list.filter(m=>m.alive).map(m=>({arm:+m.arm.toFixed(2),life:+m.life.toFixed(1),spr:q(m)}));
  const picks=D.Pickups.list.filter(p=>p.alive).map(p=>({kind:p.kind,spr:q(p),
    instanced:D.Pickups.mesh.count}));
  const rootKids=S.root.children.length;
  const desc=(()=>{let n=0;S.root.traverse(()=>n++);return n;})();
  return { on:S.on, rootVis:S.root.visible, rootKids, rootDesc:desc, sceneKids:D.scene.children.length,
    mineMeshOnCamera:cam(D.Mines.mesh), pickupMeshCount:D.Pickups.mesh.count,
    hudSkin:document.getElementById('hud').classList.contains('sprskin'),
    livesHTML:document.getElementById('livesRow').innerHTML,
    bombHTML:document.getElementById('bombRow').innerHTML,
    hudIcons:S.hudIcons.length, hudT:+S.hudT.toFixed(2),
    bursts:S.burstPool.map(b=>({key:b.key,on:b.on,frame:b.frame,parent:!!b.mesh.parent})),
    mines, picks };
};

(async()=>{
const browser=await chromium.launch({args:ARGS, executablePath:EXE});

/* ============ A: the six new sheets load from the same manifest ============ */
{
  const {ctx,page,errs}=await boot(browser);
  const a=await page.evaluate(()=>{ const S=window.__DR.Sprites;
    return { err:S.err, loaded:S.loaded, on:S.on,
      tex:Object.keys(S.tex), missing:Object.keys(S.defs).filter(k=>!S.tex[k]),
      info:['life-icon','smart-bomb','mine','violet-orb','pod-burst','swarm-burst'].map(k=>{
        const i=S.info[k], d=S.defs[k];
        return {k, file:d.file, cw:i.cw, ch:i.ch, cols:i.cols, srows:i.srows, fps:i.fps,
          rows:i.rows, origin:[i.ox,i.oy], loop:i.loop,
          ink:i.boxes.map(b=>b.w+'x'+b.h).join(' '), type:d.type}; }) }; });
  log('A sheets:',JSON.stringify(a.tex));
  log('A missing:',a.missing,'err:',JSON.stringify(a.err));
  for(const i of a.info) log('  ',JSON.stringify(i));
  log('A errs:',errs.length?errs:'none');
  await ctx.close();
}

/* ============ B: live run -- every part-2 hook fires ============ */
{
  const {ctx,page,errs}=await boot(browser);
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
  await wait(page,1000);
  /* force the four hooks */
  await page.evaluate(()=>{ const D=window.__DR,P=D.Player;
    D.Mines.spawn(P.x-260,P.y+40,0,0,0);            // mine (arming, then armed)
    D.Pickups.spawn(P.x-140,P.y+30,1);             // smart-bomb pickup
    D.Pickups.spawn(P.x-40,P.y+30,3);              // violet orb
    D.Pickups.spawn(P.x+60,P.y+30,0);              // control: shield pickup keeps its mesh
  });
  await wait(page,900);
  const b1=await page.evaluate(PROBE);
  log('B1 props:',JSON.stringify({mines:b1.mines,picks:b1.picks,meshCount:b1.pickupMeshCount,
    mineMeshOnCamera:b1.mineMeshOnCamera,rootKids:b1.rootKids,rootDesc:b1.rootDesc}));
  log('B1 hud:',JSON.stringify({skin:b1.hudSkin,icons:b1.hudIcons,lives:b1.livesHTML,bombs:b1.bombHTML}));
  fs.writeFileSync('/tmp/sprtest2/b1-props.png',Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));

  /* HUD icon frames actually step with the small timer */
  const h1=await page.evaluate(()=>({pos:document.querySelector('#livesRow .spr').style.backgroundPosition,
    bomb:document.querySelector('#bombRow .spr').style.backgroundPosition, t:window.__DR.Sprites.hudT}));
  await wait(page,500);
  const h2=await page.evaluate(()=>({pos:document.querySelector('#livesRow .spr').style.backgroundPosition,
    bomb:document.querySelector('#bombRow .spr').style.backgroundPosition, t:window.__DR.Sprites.hudT}));
  log('B2 hud step:',JSON.stringify({h1,h2,lifeMoved:h1.pos!==h2.pos,bombMoved:h1.bomb!==h2.bomb}));

  /* mine pulse: slow while arming, fast once armed */
  const pulse=await page.evaluate(async()=>{ const D=window.__DR,S=D.Sprites;
    const m=D.Mines.list.find(x=>x.alive); m.arm=0.9; m.life=13; m._spr.t=0;
    const adv=(n,dt)=>{ for(let i=0;i<n;i++) S.tickMines(dt); };
    m.arm=0.5; m._spr.t=0; adv(20,1/60); const slowFrames=m._spr.frame, slowT=m._spr.t;
    m.arm=0; m.life=13; m._spr.t=0; adv(20,1/60); const fastFrames=m._spr.frame, fastT=m._spr.t;
    m.life=1.2; m._spr.t=0; adv(20,1/60); const fuseFrames=m._spr.frame, fuseT=m._spr.t;
    return {slowT:+slowT.toFixed(3),slowFrames,armedT:+fastT.toFixed(3),fastFrames,fuseT:+fuseT.toFixed(3),fuseFrames}; });
  log('B3 mine pulse:',JSON.stringify(pulse),'slow<armed:',pulse.slowT<pulse.armedT,'armed<fuse:',pulse.armedT<pulse.fuseT);

  /* one-shot bursts: pod, swarm and spawn deaths, then removal.
     Fresh context -- the mine used above detonates during the pulse probe and
     its blast would kill the test enemies early. */
  log('B errs:',errs.length?errs:'none');
  await ctx.close();
}

/* ====== B2: one-shot bursts -- played once, then the quad is removed ====== */
{
  const {ctx,page,errs}=await boot(browser);
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
  await wait(page,1200);
  const res=await page.evaluate(async()=>{ const D=window.__DR,S=D.Sprites;
    const wait=n=>new Promise(r=>{let i=0;const f=()=>{if(++i>=n)return r();requestAnimationFrame(f)};requestAnimationFrame(f);});
    const out={};
    const kids=()=>({root:S.root.children.length,scene:D.scene.children.length,
      desc:(()=>{let n=0;S.root.traverse(()=>n++);return n;})()});
    out.before=kids();
    const kill=async(type)=>{
      const e=D.EnemySys.spawn(type,D.Player.x-300,D.Player.y+60,{});
      if(!e||!e.alive) return out[type]='no spawn';
      const r0=kids();
      D.EnemySys.damage(e,99999,0,0);
      const r1=kids();
      const b=S.burstPool.find(x=>x.on);
      out[type]={enemyDead:!e.alive, spawned:!!b, key:b?b.key:null, frame:b?b.frame:null,
        t:b?+b.t.toFixed(3):null, size:b?+b.size.toFixed(1):null,
        quadW:b?+b.mesh.scale.x.toFixed(1):null, parent:!!(b&&b.mesh.parent), vis:!!(b&&b.mesh.visible),
        x:b?Math.round(b.mesh.position.x):null, y:b?Math.round(b.mesh.position.y):null,
        rootDelta:r1.root-r0.root, onCamera:b?D.camera.layers.test(b.mesh.layers):null};
      await new Promise(r=>setTimeout(r,900));       // 8 frames at 22-24 fps is 0.36 s
      const b2=S.burstPool.find(x=>x.on);
      out[type].ended=!b2;
      out[type].parentAfter=b?!!b.mesh.parent:null;
      out[type].kidsAfter=kids();
      out[type].poolSize=S.burstPool.length;
    };
    await kill('pod'); await kill('swarm'); await kill('spawn');
    out.after=kids();
    return out; });
  for(const t of ['pod','swarm','spawn']) log('B2 burst '+t+':',JSON.stringify(res[t]));
  log('B2 kids before:',JSON.stringify(res.before),' after:',JSON.stringify(res.after));
  /* and a frame of it on screen: the sim is frozen so the frame does not run
     out while the screenshot is being taken */
  const shot=await page.evaluate(()=>{ const D=window.__DR,S=D.Sprites;
    D.UI.pause(true);
    const ov=document.getElementById('ovPause'); if(ov) ov.style.display='none';   // frozen sim, no menu over the shot
    const e=D.EnemySys.spawn('pod',D.Player.x-160,D.Player.y+50,{});
    if(e) D.EnemySys.damage(e,99999,0,0);
    const b=S.burstPool.find(x=>x.on);
    if(b) for(let i=0;i<4;i++) S.tickBursts(1/S.info[b.key].fps);   // frame 4 of 8
    return b?{key:b.key,frame:b.frame,on:b.on,w:+b.mesh.scale.x.toFixed(1)}:null; });
  await page.evaluate(()=>new Promise(r=>{let i=0;const f=()=>{if(++i>=3)return r();requestAnimationFrame(f)};requestAnimationFrame(f);}));
  fs.writeFileSync('/tmp/sprtest2/b2-burst.png',Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  log('B2 mid-burst on screen:',JSON.stringify(shot));
  await page.evaluate(()=>{ const D=window.__DR,ov=document.getElementById('ovPause'); if(ov) ov.style.display=''; D.UI.pause(false); });
  log('B2 errs:',errs.length?errs:'none');
  await ctx.close();
}

/* ============ C: mid-run toggle, both ways, state untouched ============ */
{
  const {ctx,page,errs}=await boot(browser);
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
  await wait(page,1000);
  await page.evaluate(()=>{ const D=window.__DR,P=D.Player;
    D.G.score=4321; D.G.wave=7; D.G.lives=3; D.G.bombs=4;
    D.Mines.spawn(P.x-260,P.y+40,0,0,0);
    D.Pickups.spawn(P.x-140,P.y+30,1);
    D.Pickups.spawn(P.x-40,P.y+30,3);
    for(const n of ['lander','mutant','bomber','pod','swarm','baiter'])
      D.EnemySys.spawn(n,P.x-700+['lander','mutant','bomber','pod','swarm','baiter'].indexOf(n)*180,P.y+90,{});
    for(let i=0;i<3;i++) D.Humanoid.spawn(P.x-300+i*150,{});
  });
  await wait(page,900);
  const snap=()=>page.evaluate(()=>{ const D=window.__DR,S=D.Sprites,st=D.stats();
    const icon=document.querySelector('#livesRow .life');
    return Object.assign({},st,{ on:S.on, rootVis:S.root.visible, hudSkin:document.getElementById('hud').classList.contains('sprskin'),
      lifeIcon:icon?{cls:icon.className,bg:icon.style.backgroundImage?'sheet':'css',w:icon.style.width||null}:null,
      mineSpr:D.Mines.list.filter(m=>m.alive).map(m=>!!(m._spr&&m._spr.mesh.visible)),
      mineMeshOnCamera:D.camera.layers.test(D.Mines.mesh.layers),
      pickupKinds:D.Pickups.list.filter(p=>p.alive).map(p=>p.kind),
      pickupsOnCamera:D.camera.layers.test(D.Pickups.mesh.layers),
      pickupMeshCount:D.Pickups.mesh.count,
      actorSpr:['player','lander'].map(()=>0).length,
      playerSpr:D.Player._spr?{key:D.Player._spr.key,vis:D.Player._spr.mesh.visible}:null,
      enemySpr:D.EnemySys.pools.lander.find(e=>e.alive)?{key:D.EnemySys.pools.lander.find(e=>e.alive)._spr.key,vis:D.EnemySys.pools.lander.find(e=>e.alive)._spr.mesh.visible}:null,
      hudIcons:S.hudIcons.length, bursts:S.burstPool.filter(b=>b.on).length }); });
  const before=await snap();
  /* real UI path: pause -> SETTINGS -> VISUALS */
  await page.evaluate(()=>window.__DR.UI.pause(true));
  await page.locator('[data-act="settings"]:visible').first().click();
  await wait(page,250);
  await page.locator('#visSeg button[data-v="mesh"]:visible').first().click();
  await wait(page,350);
  const mesh=await snap();
  fs.writeFileSync('/tmp/sprtest2/c-mesh.png',Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  await page.locator('#visSeg button[data-v="sprites"]:visible').first().click();
  await wait(page,350);
  const spr=await snap();
  fs.writeFileSync('/tmp/sprtest2/c-sprites.png',Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  log('C before:',JSON.stringify(before));
  log('C mesh  :',JSON.stringify(mesh));
  log('C spr   :',JSON.stringify(spr));
  const keys=['score','wave','lives','bombs','enemies','hums','mines','pickups','kills','rescued','lost','px','py'];
  const drift=keys.filter(k=>JSON.stringify(before[k])!==JSON.stringify(mesh[k])||JSON.stringify(before[k])!==JSON.stringify(spr[k]));
  log('C state keys:',keys.join(','));
  log('C drift across toggle:',drift.length?drift:'none');
  await page.locator('[data-act="back"]:visible').first().click();
  await wait(page,200);
  await page.evaluate(()=>window.__DR.UI.pause(false));
  await wait(page,700);
  const after=await snap();
  log('C resumed:',JSON.stringify({state:after.state,score:after.score,wave:after.wave,lives:after.lives,bombs:after.bombs,
    enemies:after.enemies,mines:after.mines,pickups:after.pickups,hudSkin:after.hudSkin,hudIcons:after.hudIcons}));
  log('C errs:',errs.length?errs:'none');
  await ctx.close();
}

/* ============ D: missing PNG -> today's look, zero page errors ============ */
{
  const {ctx,page,errs}=await boot(browser, async(p)=>{
    await p.route('**/assets/skywarden/sprites/animations/life-icon.png',r=>r.fulfill({status:404,body:'gone'}));
    await p.route('**/assets/skywarden/sprites/animations/mine.png',r=>r.fulfill({status:404,body:'gone'}));
  });
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
  await wait(page,1000);
  await page.evaluate(()=>{ const D=window.__DR,P=D.Player;
    D.Mines.spawn(P.x-260,P.y+40,0,0,0);
    D.Pickups.spawn(P.x-140,P.y+30,1);
    const e=D.EnemySys.spawn('pod',P.x-300,P.y+60,{}); if(e) D.EnemySys.damage(e,99999,{}); });
  await wait(page,600);
  const d=await page.evaluate(()=>{ const D=window.__DR,S=D.Sprites;
    const m=D.Mines.list.find(x=>x.alive);
    const life=document.querySelector('#livesRow .life');
    return { err:S.err, tex:{life:!!S.tex['life-icon'],mine:!!S.tex.mine,smart:!!S.tex['smart-bomb']},
      mine:{alive:!!m, spr:!!(m&&m._spr&&m._spr.mesh.visible), meshOnCamera:D.camera.layers.test(D.Mines.mesh.layers)},
      hudSkin:document.getElementById('hud').classList.contains('sprskin'),
      lifeCls:life.className, lifeBg:life.style.backgroundImage||'css-art',
      livesHTML:document.getElementById('livesRow').innerHTML.slice(0,120),
      pickupKind1:{spr:!!(D.Pickups.list.find(p=>p.alive&&p.kind===1)||{})._spr, onCam:D.camera.layers.test(D.Pickups.mesh.layers)},
      state:D.stats().state }; });
  log('D fallback:',JSON.stringify(d));
  fs.writeFileSync('/tmp/sprtest2/d-fallback.png',Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  const real=errs.filter(e=>!/Failed to load resource|life-icon\.png|mine\.png|404|net::ERR/.test(e));
  log('D errs (real):',real.length?real:'none','  (filtered 404 noise:',errs.length-real.length,')');
  await ctx.close();
}

/* ============ E: part-1 regression -- all 8 actor sheets still show ======== */
{
  const {ctx,page,errs}=await boot(browser);
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; });
  await wait(page,1000);
  const e=await page.evaluate(()=>{ const D=window.__DR,S=D.Sprites;
    const types=['lander','mutant','bomber','pod','swarm','baiter'];
    for(const n of types) D.EnemySys.spawn(n,D.Player.x-900+types.indexOf(n)*220,D.Player.y+80,{});
    for(let i=0;i<3;i++) D.Humanoid.spawn(D.Player.x-400+i*150,{});
    return null; });
  await wait(page,900);
  const r=await page.evaluate(()=>{ const D=window.__DR,S=D.Sprites;
    const out={sheets:Object.keys(S.tex),player:null,types:{},hums:0,humSpr:0};
    out.player=D.Player._spr?{key:D.Player._spr.key,vis:D.Player._spr.mesh.visible}:null;
    for(const k in D.EnemySys.pools) for(const en of D.EnemySys.pools[k]) if(en.alive)
      out.types[en.type]={key:en._spr?en._spr.key:null,vis:!!(en._spr&&en._spr.mesh.visible),meshVis:en.mesh.visible};
    for(const h of D.Humanoid.pool) if(h.alive){ out.hums++; if(h._spr&&h._spr.mesh.visible) out.humSpr++; }
    out.rootVis=S.root.visible; out.on=S.on;
    return out; });
  log('E regression:',JSON.stringify(r,null,0));
  log('E errs:',errs.length?errs:'none');
  fs.writeFileSync('/tmp/sprtest2/e-regression.png',Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  await ctx.close();
}

/* ============ F: compact (phone) layout -- icons stay inside the HUD ====== */
{
  const {ctx,page,errs}=await boot(browser,null,{width:740,height:360});
  const touch=await page.evaluate(()=>({touch:window.__DR.IS_TOUCH,vis:window.__DR.Sprites.on}));
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; D.G.bombs=6; D.G.lives=4; });
  await wait(page,1400);
  const m=await page.evaluate(()=>{ const g=id=>{ const r=document.getElementById(id).getBoundingClientRect();
      return {id,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}; };
    const rows=[g('livesRow'),g('bombRow'),g('gauges'),g('hudCenter'),g('comboVal'),g('alerts'),g('radarWrap'),g('humanWrap')];
    return {rows, vis:window.__DR.Sprites.on,
      icon:document.querySelector('#livesRow .life').getBoundingClientRect().width+'x'+
          document.querySelector('#livesRow .life').getBoundingClientRect().height,
      bombIcon:document.querySelector('#bombRow .bomb').getBoundingClientRect().width+'x'+
          document.querySelector('#bombRow .bomb').getBoundingClientRect().height}; });
  log('F touch:',JSON.stringify(touch),'icon:',m.icon,'bombIcon:',m.bombIcon);
  for(const r of m.rows) log('   ',JSON.stringify(r));
  fs.writeFileSync('/tmp/sprtest2/f-mobile.png',Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  log('F errs:',errs.length?errs:'none');
  await ctx.close();
}
await browser.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
