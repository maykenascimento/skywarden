const { chromium } = require('playwright-core');
const EXE = '/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';

const SOUNDS = [
  ['laser pulse',   "Audio.laser(0,'pulse')"],
  ['laser scatter', "Audio.laser(0,'scatter')"],
  ['laser rail',    "Audio.laser(0,'rail')"],
  ['laser seeker',  "Audio.laser(0,'seeker')"],
  ['enemyShot',     "Audio.enemyShot(0)"],
  ['explode s=1',   "Audio.explode(0,1)"],
  ['explode s=3',   "Audio.explode(0,3)"],
  ['hit',           "Audio.hit(0)"],
  ['shieldHit',     "Audio.shieldHit(0)"],
  ['abduction',     "Audio.abduction(0)"],
  ['rescue',        "Audio.rescue(0)"],
  ['land',          "Audio.land(0)"],
  ['bomb',          "Audio.bomb(0)"],
  ['hyperspace',    "Audio.hyperspace()"],
  ['mutate',        "Audio.mutate(0)"],
  ['wave',          "Audio.wave()"],
  ['upgrade',       "Audio.upgrade()"],
  ['bossAlert',     "Audio.bossAlert()"],
  ['bossHit',       "Audio.bossHit(0)"],
  ['planetDeath',   "Audio.planetDeath()"],
  ['death',         "Audio.death()"],
  ['overheat',      "Audio.overheat()"],
  ['ui up',         "Audio.ui(true)"],
  ['ui down',       "Audio.ui(false)"],
  ['pickup',        "Audio.pickup(0)"],
  ['music i=1',     "Audio.musicSet(1,4); Audio._sched.intensity=1; (function(){var spb=60/Audio._sched.bpm/4; for(var i=0;i<Math.floor(4/spb);i++) Audio._step(i*spb,i,Audio._sched);})()"],
  ['music i=2',     "Audio._sched.intensity=2; (function(){var spb=60/Audio._sched.bpm/4; for(var i=0;i<Math.floor(3/spb);i++) Audio._step(2+i*spb,i,Audio._sched);})()"],
  ['engine',        "Audio.engineStart(); Audio.engineUpdate(0.9,600,0,true)"]
];

(async () => {
  const browser = await chromium.launch({ headless:true, executablePath:EXE,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'] });
  const page = await browser.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  // install the offline-context override before ANY page script runs
  await page.addInitScript(()=>{
    const OAC = window.OfflineAudioContext;
    function FakeAC(){ const oc = new OAC(2, 44100*6, 44100); window.__OC = oc; return oc; }
    window.AudioContext = FakeAC; window.webkitAudioContext = FakeAC;
  });
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=> window.__DR && window.__DR.ready, {timeout:30000});

  const rows = await page.evaluate(async (src)=>{
    const out=[];
    const A = window.__DR.Audio;
    for(const [name, body] of src){
      // fresh page state per sound: reload-free approach -> new Audio instance is
      // not possible, so we silence previous tails by rendering each sound alone
      // using a brand new AudioContext per sound.
      const res = await new Promise(async (resolve)=>{
        try{
          const AC = window.AudioContext;
          // swap in a pristine Audio object clone with a fresh offline ctx
          const fresh = Object.assign(Object.create(Object.getPrototypeOf(A)), A);
          fresh.ctx=null; fresh.ready=false; fresh.engine=null; fresh._V=[]; fresh._grp=Object.create(null); fresh._gate=Object.create(null);
          fresh.noiseBuf=null; fresh.crushBuf=null; fresh.curve=null;
          window.Audio = fresh; window.__DR.Audio = fresh;
          fresh.unlock();
          const oc = window.__OC;
          // run the sound body
          new Function('Audio', body)(fresh);
          const buf = await oc.startRendering();
          const L=buf.getChannelData(0), R=buf.getChannelData(1);
          let peak=0, sum=0, n=0, above=0;
          for(let i=0;i<L.length;i++){
            const v=(L[i]+R[i])*0.5; const a=Math.abs(v);
            if(a>peak) peak=a; sum+=v*v; n++;
            if(a>0.02) above++;
          }
          const sr=buf.sampleRate;
          resolve({ name, peak:+peak.toFixed(4), rms:+Math.sqrt(sum/n).toFixed(5),
                    dur:+(above/sr).toFixed(3), chans:buf.numberOfChannels });
        }catch(e){ resolve({ name, err:String(e && e.message || e) }); }
      });
      out.push(res);
    }
    return out;
  }, SOUNDS);

  console.log('sound            peak     rms      loud-dur');
  for(const r of rows){
    if(r.err) console.log(r.name.padEnd(16)+' ERROR '+r.err);
    else console.log(r.name.padEnd(16)+String(r.peak).padEnd(9)+String(r.rms).padEnd(9)+r.dur+'s');
  }
  console.log('pageerrors:', errs.length, errs.slice(0,5).join(' | '));
  await browser.close();
})().catch(e=>{ console.error('FAIL',e); process.exit(2); });
