// FEEL harness - drives the sim with a fixed dt (no wall clock).
//   LD_LIBRARY_PATH=/workspace/.dev/libs node .dev/feel.js [scenario]
const { chromium } = require('/tmp/pw/node_modules/playwright-core');
const SHELL='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const SCEN = process.argv[2] || 'all';

const PAGE_HELPERS = `
window.__sim = {
  hook(){
    const D=window.__DR;
    if(D.__hooked) return;
    D.__hooked=true;
    const B=D.Bullets;
    const of=B.fire.bind(B);
    window.__cnt={eShots:0,pShots:0,abduct:0,hits:0,deaths:0,mutants:0};
    B.fire=function(x,y,vx,vy,w,o){ const r=of(x,y,vx,vy,w,o); if(o==='e') window.__cnt.eShots++; else window.__cnt.pShots++; return r; };
    const dmg=D.Player.damage.bind(D.Player);
    D.Player.damage=function(n){ const before=D.Player.invuln>0; const r=dmg(n); if(!before && !r) window.__cnt.hits++; return r; };
    const die=D.Player.die.bind(D.Player);
    D.Player.die=function(){ window.__cnt.deaths++; return die(); };
    const mut=D.EnemySys.mutate.bind(D.EnemySys);
    D.EnemySys.mutate=function(e){ window.__cnt.mutants++; return mut(e); };
  },
  // run N seconds of fixed-dt sim; opts:{perSample:fn}
  run(seconds, opts){
    const D=window.__DR, dt=1/120, steps=Math.round(seconds/dt);
    const opts2=opts||{};
    const rec=[];
    for(let s=0;s<steps;s++){
      if(opts2.beforeStep) opts2.beforeStep(s*dt, dt);
      D.updateCamera(dt); D.step(dt);
      if(opts2.afterStep) opts2.afterStep(s*dt, dt);
    }
    return rec;
  },
  // per-second sampling of enemy activity
  sample(){
    const D=window.__DR;
    const out=[];
    let prev=new Map();
    return {
      begin(){ prev=new Map(); for(const e of D.Game.enemies) if(e.alive) prev.set(e,{x:e.x,y:e.y}); this.buckets=[]; },
      tick(t){
        const b={t:+t.toFixed(1), alive:0, moving:0, types:{}, ebul:0};
        for(const e of D.Game.enemies){ if(!e.alive) continue;
          b.alive++; b.types[e.type]=(b.types[e.type]||0)+1;
          const p=prev.get(e);
          let d=999;
          if(p){ let dx=Math.abs(e.x-p.x); if(dx>3600) dx=7200-dx; d=Math.hypot(dx, e.y-p.y); }
          if(d>15) b.moving++;
          prev.set(e,{x:e.x,y:e.y});
        }
        b.ebul=D.alive(D.Bullets.epool);
        this.buckets.push(b);
        return b;
      },
      summary(){
        const B=this.buckets; if(!B.length) return null;
        const avg=B.reduce((a,b)=>a+b.alive,0)/B.length;
        const mv=B.reduce((a,b)=>a+(b.alive?b.moving/b.alive:0),0)/B.length;
        const typeTally={}; for(const b of B) for(const k in b.types) typeTally[k]=(typeTally[k]||0)+b.types[k];
        return { avgAlive:+avg.toFixed(2), pctMoving:+(mv*100).toFixed(1),
          maxAlive:Math.max(...B.map(b=>b.alive)), minAlive:Math.min(...B.map(b=>b.alive)),
          ebulAvg:+(B.reduce((a,b)=>a+b.ebul,0)/B.length).toFixed(1), typeTally,
          buckets:B.map(b=>[b.t,b.alive,b.moving,b.ebul]) };
      }
    };
  }
};
`;

async function main(){
  const browser = await chromium.launch({ executablePath:SHELL, headless:true,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
          '--autoplay-policy=no-user-gesture-required','--mute-audio'] });
  const ctx = await browser.newContext({ viewport:{width:1280,height:720}, deviceScaleFactor:1 });
  const page = await ctx.newPage();
  const errs=[];
  page.on('pageerror', e=>errs.push('PAGEERROR: '+e.message));
  page.on('console', m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text().slice(0,200)); });
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=> window.__DR && window.__DR.ready,{timeout:30000});
  await page.evaluate(()=>{ window.requestAnimationFrame=()=>0; });
  await page.waitForTimeout(600);
  await page.evaluate(PAGE_HELPERS);
  const ev=(f,a)=>page.evaluate(f,a);

  const out={};
  out.boot = await ev(()=>({ loadMsg:(document.getElementById('loadMsg')||{}).textContent,
    errbox:(document.getElementById('errbox')||{}).textContent||'' }));

  if(SCEN==='all'||SCEN==='handling'){
    out.handling = await ev(()=>{
      const D=window.__DR,{Game,Player,G,Input}=D;
      const dt=1/120;
      const clear=()=>{ for(const k in Input.keys) Input.keys[k]=false; Input.tx=0;Input.ty=0; Input.pressed=Object.create(null); };
      const reset=()=>{ clear(); Player.vx=0;Player.vy=0;Player.x=2000;Player.y=520;Player.invuln=1e9; };
      Game.start('arcade','normal'); G.state='playing';
      const res={};
      // --- horizontal: time to top speed
      reset(); Input.keys.right=true;
      let log=[], t=0;
      for(let i=0;i<120*3;i++){ D.updateCamera(dt); D.step(dt); t+=dt; log.push(Player.vx); }
      const top=Math.max(...log);
      let t90=null,tTop=null;
      for(let i=0;i<log.length;i++){ if(t90===null&&log[i]>=top*0.9) t90=(i+1)*dt; if(tTop===null&&Math.abs(log[i]-top)<1){ tTop=(i+1)*dt; break; } }
      res.hTopSpeed=Math.round(top);
      res.hTimeTo90=t90===null?null:+t90.toFixed(3);
      res.hTimeToTop=tTop===null?null:+tTop.toFixed(3);
      res.hDistToTop=Math.round(log.slice(0,Math.ceil((tTop||1)/dt)).reduce((a,b)=>a+b*dt,0));
      // --- coast
      reset(); Input.keys.right=true; for(let i=0;i<180;i++){ D.updateCamera(dt); D.step(dt); }
      const x0=Player.x; clear();
      let ct=0, coast=0;
      for(let i=0;i<120*5;i++){ D.updateCamera(dt); D.step(dt); ct+=dt; coast+=Player.vx*dt; if(Math.abs(Player.vx)<2) break; }
      res.hCoastTime=+ct.toFixed(2); res.hCoastDist=Math.round(Math.abs(coast));
      // --- reverse
      reset(); Input.keys.right=true; for(let i=0;i<180;i++){ D.updateCamera(dt); D.step(dt); }
      clear(); Input.keys.left=true;
      let rt=0, rz=null, rf=null;
      for(let i=0;i<120*4;i++){ D.updateCamera(dt); D.step(dt); rt+=dt;
        if(rz===null&&Player.vx<=0) rz=rt;
        if(rf===null&&Player.vx<=-top*0.9) rf=rt; }
      res.hReverseToZero=rz===null?null:+rz.toFixed(3);
      res.hReverseToFull=rf===null?null:+rf.toFixed(3);
      // --- diagonal clamp
      reset(); Input.keys.right=true;Input.keys.up=true;
      let dmax=0; for(let i=0;i<240;i++){ D.updateCamera(dt); D.step(dt); dmax=Math.max(dmax,Math.hypot(Player.vx,Player.vy)); }
      res.hDiagMax=Math.round(dmax);
      // --- vertical
      reset(); Input.keys.up=true;
      let vl=[]; for(let i=0;i<180;i++){ D.updateCamera(dt); D.step(dt); vl.push(Player.vy); }
      const vt=Math.max(...vl);
      res.vSpeed=Math.round(vt);
      let vr=null; for(let i=0;i<vl.length;i++){ if(vl[i]>=vt*0.95){ vr=(i+1)*dt; break; } }
      res.vRamp=vr===null?null:+vr.toFixed(3);
      // vertical hold: does it stay flat?
      res.vLast10=Math.round(vl.slice(-20).reduce((a,b)=>a+b,0)/20);
      reset(); Input.keys.up=true; for(let i=0;i<60;i++) D.updateCamera(dt); D.step(dt); clear();
      let st=0,vst=null; for(let i=0;i<240;i++){ D.updateCamera(dt); D.step(dt); st+=dt; if(Math.abs(Player.vy)<8){ vst=st;break; } }
      res.vStopTime=vst===null?null:+vst.toFixed(3);
      reset(); Input.keys.down=true;
      let dl=[]; for(let i=0;i<180;i++){ D.updateCamera(dt); D.step(dt); dl.push(Player.vy); }
      res.vDiveSpeed=Math.round(Math.min(...dl));
      clear();
      // --- camera lead / screen position (ship should sit ~30% from the trailing edge)
      reset(); G.camX=Player.x;
      Input.keys.right=true;
      for(let i=0;i<300;i++){ D.updateCamera(dt); D.step(dt); }
      res.camLeadUnits=Math.round(Player.x-G.camX);
      res.camShipFrac=+(((Player.x-G.camX)/D.Game.visibleHalf())).toFixed(3);
      res.camLeadEaseG=+(D.G.camLead||0).toFixed(1);
      res.visHalf=+(D.Game.visibleHalf()).toFixed(1);
      // ground-truth screen position via the real camera projection
      { const cam=D.camera; const V=D.THREE.Vector3;
        const v=new V(Player.x,Player.y,0); v.project(cam);
        res.shipNdcX=+v.x.toFixed(3);            // -1 = left edge, +1 = right edge
        res.shipScreenPct=+(((v.x+1)/2)*100).toFixed(1); }
      Input.keys.right=false; Input.keys.left=true;
      let slide=null; for(let i=0;i<240;i++){ D.updateCamera(dt); D.step(dt); if(slide===null && Math.abs((Player.x-G.camX)/D.Game.visibleHalf())<0.15) slide=(i+1)*dt; }
      res.camSlideToCentre=slide===null?null:+slide.toFixed(2);
      for(let i=0;i<240;i++){ D.updateCamera(dt); D.step(dt); }
      res.camShipFracRev=+(((Player.x-G.camX)/D.Game.visibleHalf())).toFixed(3);
      clear();
      return res;      clear();
      return res;
    });
  }

  if(SCEN==='all'||SCEN==='pressure'){
    const mk=(mode,diff,secs,invuln)=>ev(([mode,diff,secs,invuln])=>{
      const D=window.__DR,{Game,Player,G,Input}=D;
      window.__sim.hook();
      window.__cnt={eShots:0,pShots:0,abduct:0,hits:0,deaths:0,mutants:0};
      Game.start(mode,diff); G.state='playing';
      for(const k in Input.keys) Input.keys[k]=false;
      G.waveMinTime=1e9;              // never auto-complete the wave while measuring
      const samp=window.__sim.sample(); samp.begin();
      const dt=1/120;
      let lastHum=new Map();
      const before=(t)=>{ if(invuln) Player.invuln=1e9; };
      const after=(t)=>{
        const i=Math.floor(t*120);
        if(i%120===0) samp.tick(t);
        // count abductions
        for(const h of Game.humans){ if(!h.alive) continue;
          if(h.state==='abducted' && !lastHum.get(h)) window.__cnt.abduct++;
          lastHum.set(h,h.state);
        }
      };
      window.__sim.run(secs,{beforeStep:before, afterStep:after});
      const s=samp.summary();
      s.enemyShotsPerMin = +(window.__cnt.eShots/(secs/60)).toFixed(1);
      s.abductions=window.__cnt.abduct; s.mutants=window.__cnt.mutants;
      s.lives=G.lives; s.wave=G.wave; s.score=G.score;
      s.humansLeft=Game.humans.filter(h=>h.alive).length;
      return s;
    },[mode,diff,secs,invuln]);
    out.w1_pilot = await mk('arcade','normal',90,true);
    out.w2_pilot = await ev(()=>{ // continue wave 2 by bumping the wave counter
      const D=window.__DR; D.Game.beginWave(2); return true; })
      .then(()=>ev(()=>{
        const D=window.__DR,{Game,Player,G}=D;
        const samp=window.__sim.sample(); samp.begin();
        window.__cnt.eShots=0;
        const dt=1/120; let lastHum=new Map();
        const after=(t)=>{ const i=Math.floor(t*120); if(i%120===0) samp.tick(t);
          for(const h of Game.humans){ if(!h.alive) continue; if(h.state==='abducted'&&!lastHum.get(h)) window.__cnt.abduct++; lastHum.set(h,h.state); } };
        window.__sim.run(60,{beforeStep:()=>{Player.invuln=1e9;}, afterStep:after});
        const s=samp.summary();
        s.enemyShotsPerMin=+(window.__cnt.eShots/(60/60)).toFixed(1);
        s.abductions=window.__cnt.abduct; s.mutants=window.__cnt.mutants; s.wave=G.wave;
        return s;
      }));
  }

  if(SCEN==='all'||SCEN==='lethal'){
    out.lethal = await ev(()=>{
      const D=window.__DR,{Game,Player,G}=D;
      window.__sim.hook(); window.__cnt={eShots:0,pShots:0,abduct:0,hits:0,deaths:0,mutants:0};
      Game.start('arcade','normal'); G.state='playing';
      G.waveMinTime=1e9;
      const dt=1/120; const deaths=[]; let prevLives=G.lives;
      for(let i=0;i<120*90;i++){ D.updateCamera(dt); D.step(dt); if(G.lives<prevLives){ deaths.push(+(i/120).toFixed(1)); prevLives=G.lives; } }
      return { firstDeathAt: deaths.length?deaths[0]:null, deathTimes:deaths.slice(0,8),
        lives:G.lives, eShots:window.__cnt.eShots, hits:window.__cnt.hits, over:G.gameOver };
    });
  }

  console.log(JSON.stringify(out,null,1));
  console.log('ERRS('+errs.length+'):\n'+errs.slice(0,10).join('\n'));
  await browser.close();
}
main().catch(e=>{ console.error('FAIL',e); process.exit(1); });
