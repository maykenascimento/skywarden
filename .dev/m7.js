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
  await p.waitForTimeout(1500);
  const out = await p.evaluate(()=>{
    const D=window.__DR, S=D.Sprites;
    const o={ keys:S.info?Object.keys(S.info):[], AS:{ship:+D.ArtScale.ship.toFixed(3),enemy:+D.ArtScale.enemy.toFixed(3),hum:+D.ArtScale.hum.toFixed(3)} };
    o.ext={}; for(const k of ['ship','human','lander','mutant','bomber','pod','swarmer','baiter','mine']){ const e=S.extent(k); o.ext[k]=[+e.w.toFixed(1),+e.h.toFixed(1)]; }
    o.ink={}; for(const k of ['lander','swarmer','humanoid','player-ship']){ const i=S.info[k]; if(!i)continue; const b=S.inkOf(i,i.rows[0]); o.ink[k]={cw:i.cw,ch:i.ch,row:i.rows[0],iw:+b.w.toFixed(1),ih:+b.h.toFixed(1)}; }
    o.k={}; try{ o.k.lander=+S.scaleFor({type:'lander'},'enemy',S.info.lander,S.info.lander.rows[0]).toFixed(4);
      o.k.player=+S.scaleFor({},'player',S.info['player-ship'],S.info['player-ship'].rows[0]).toFixed(4);
      o.k.hum=+S.scaleFor({},'hum',S.info.humanoid,S.info.humanoid.rows[0]).toFixed(4);}catch(e){o.k='ERR'+e.message;}
    const e=D.EnemySys.pools.lander.find(x=>x.alive);
    o.live=e?{oscale:e.oscale,ms:+e.mesh.scale.x.toFixed(3),base:+e.baseScale.toFixed(3)}:null;
    o.playerMs=+D.Player.mesh.scale.x.toFixed(3);
    o.humMs=(()=>{const h=D.Humanoid.pool.find(x=>x.alive); return h?+h.mesh.scale.x.toFixed(3):null;})();
    return o;
  });
  console.log(JSON.stringify(out));
  console.log('ERRS',JSON.stringify(errs.slice(0,3)));
  await b.close();
})().catch(e=>{ console.log('FAIL',e.message); process.exit(1); });
