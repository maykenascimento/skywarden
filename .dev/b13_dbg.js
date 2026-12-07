const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.launch({args:ARGS,executablePath:EXE});
  const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
  await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'load'});
  await p.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await sleep(600);
  await p.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;});
  await sleep(2000);
  console.log(JSON.stringify(await p.evaluate(()=>{const D=window.__DR;
    const has=typeof D.Pix.tickBeams;
    let h=null; for(const x of D.Humanoid.pool) if(x.alive&&x.state==='walk'){h=x;break;}
    const e=D.EnemySys.spawn('lander',h.x+24,h.y+200,{}); e.vx=0;e.vy=0;e.state='grab';e.carry=h;h.abducted(e);e.grabT=0.1;
    let n=0; const o=D.Pix.rect.bind(D.Pix); D.Pix.rect=function(...a){n++;return o(...a);};
    let threw=null; try{ D.Pix.tickBeams(); }catch(err){ threw=String(err).slice(0,120); }
    const st=[]; for(const q of D.Game.enemies) if(q.alive&&q.type==='lander') st.push(q.state+(q.carry?'+c':''));
    return {has,rectCalls:n,threw,st,state:h.state,hy:Math.round(h.y),alive:D.PIX_ON};})));
  console.log('ERRS',JSON.stringify(errs.slice(0,3)));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
