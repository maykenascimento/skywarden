const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.launch({args:ARGS,executablePath:EXE});
  const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'load'});
  await p.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await sleep(600);
  await p.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(2200);
  const r=await p.evaluate(()=>{const D=window.__DR,P=D.Player;
    let h=null,best=1e9; for(const x of D.Humanoid.pool) if(x.alive&&x.state==='walk'){const d=Math.abs(x.x-P.x);if(d<best){best=d;h=x;}}
    h.x=P.x+90; const e=D.EnemySys.spawn('lander',h.x+4,h.y+70,{}); e.vx=0;e.vy=0;e.state='grab';e.carry=h;h.abducted(e);e.grabT=0.05;
    window.__cap=[]; const o=D.Pix.rect.bind(D.Pix);
    D.Pix.rect=function(x,y,w,hh,a,rr,gg,bb){ if(window.__cap.length<400) window.__cap.push([Math.round(x),Math.round(y),w,hh,+rr.toFixed(2),+gg.toFixed(2),+bb.toFixed(2)]); return o(x,y,w,hh,a,rr,gg,bb); };
    window.__land=e; window.__hum=h;
    return {pw:+D.Pix.pw.toFixed(3),art:D.Pix.ART_W+'x'+D.Pix.ART_H,vh:Math.round(D.Game.visibleHalf()),
      px:Math.round(P.x),py:Math.round(P.y),camX:Math.round(D.G.camX),hx:Math.round(h.x),hy:Math.round(h.y),ex:Math.round(e.x),ey:Math.round(e.y),playH:D.PLAY_H||null};});
  console.log('SETUP',JSON.stringify(r));
  await sleep(250);
  console.log('CAP',JSON.stringify(await p.evaluate(()=>{const D=window.__DR;
    const cap=window.__cap, st={}; for(const c of cap){const k=c[4]+','+c[5]+','+c[6]; st[k]=(st[k]||0)+1;}
    return {n:cap.length,sample:cap.slice(0,8),colors:st,landState:window.__land.state,ly:Math.round(window.__land.y),hy:Math.round(window.__hum.y),
      camX:Math.round(D.G.camX),px:Math.round(D.Player.x)};})));
  console.log('ERRS',JSON.stringify(errs.slice(0,3)));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
