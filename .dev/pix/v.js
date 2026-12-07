const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs'),zlib=require('zlib');
const W=+(process.argv[2]||1280), H=+(process.argv[3]||720), TAG=process.argv[4]||'a';
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function readPNG(f){const b=fs.readFileSync(f);let o=8,w=0,h=0,ct=0;const idat=[];
 while(o<b.length){const len=b.readUInt32BE(o);const t=b.toString('ascii',o+4,o+8);const d=b.subarray(o+8,o+8+len);
  if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ct=d[9];}else if(t==='IDAT')idat.push(d);else if(t==='IEND')break;o+=12+len;}
 const raw=zlib.inflateSync(Buffer.concat(idat));const ch=ct===6?4:ct===2?3:ct===0?1:4;const stride=w*ch;const out=Buffer.alloc(h*stride);let p=0;
 for(let y=0;y<h;y++){const ft=raw[p++];const line=raw.subarray(p,p+stride);p+=stride;
  const cur=out.subarray(y*stride,(y+1)*stride);const prev=y?out.subarray((y-1)*stride,y*stride):Buffer.alloc(stride);
  for(let i=0;i<stride;i++){const a=i>=ch?cur[i-ch]:0,bb=prev[i],c=i>=ch?prev[i-ch]:0;let v=line[i];
   if(ft===1)v+=a;else if(ft===2)v+=bb;else if(ft===3)v+=(a+bb)>>1;else if(ft===4){const pa=Math.abs(bb-c),pb=Math.abs(a-c),pc=Math.abs(a+bb-2*c);v+=(pa<=pb&&pa<=pc)?a:(pb<=pc?bb:c);}
   cur[i]=v&255;}}
 return{w,h,ch,data:out};}
(async()=>{
  const browser=await chromium.launch({args:ARGS,executablePath:EXE});
  const ctx=await browser.newContext({viewport:{width:W,height:H}});
  const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,120));});
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded===true',null,{timeout:60000});
  await sleep(400);
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(1400);
  const meta=await page.evaluate(()=>{const D=window.__DR;
    const names=['lander','swarm','mutant','bomber','pod','baiter','turret'];
    for(let i=0;i<7;i++) D.EnemySys.spawn(names[i%names.length], D.Player.x-260+i*95, D.Player.y+40+((i*57)%150), {});
    const P=D.Player;
    const box=(o)=>{ if(!o) return null; const b=new D.THREE.Box3().setFromObject(o);
      return {w:+(b.max.x-b.min.x).toFixed(1), h:+(b.max.y-b.min.y).toFixed(1)}; };
    return {pw:+D.Pix.pw.toFixed(3), art:D.Pix.ART_W+'x'+D.Pix.ART_H, on:D.PIX_ON,
      shipBox:box(P.mesh), shipSprBox:box(P._sprSkin&&P._sprSkin().mesh),
      playerScreen:(()=>{const v=new D.THREE.Vector3(P.x,P.y,0).project(D.Pix.cam);
        return [Math.round((v.x*0.5+0.5)*innerWidth), Math.round((0.5-v.y*0.5)*innerHeight)];})()};});
  console.log('META',JSON.stringify(meta));
  await sleep(250);
  await page.evaluate(()=>{const D=window.__DR;
    for(let i=0;i<5;i++) D.Bullets.fire(D.Player.x+30, D.Player.y+20+i*11, 1500, 0, D.WEAPONS[0], 'player');
    D.FX.explode(D.Player.x+260, D.Player.y+120, 0, 1.8, 0xffc447, {});});
  await sleep(60);
  await page.evaluate(()=>{document.querySelectorAll('#hud,#popups,#flash,#banner,#alerts,#gauges,#radarWrap,#touchUI,#rotate,.ov,#crt,#vig,#bossWrap,#fps').forEach(e=>e.style.display='none');});
  await sleep(260);
  const buf=Buffer.from(await page.screenshot({encoding:'base64'}),'base64');
  const file='/workspace/.dev/pix/shots/v'+TAG+W+'.png';
  fs.writeFileSync(file,buf);
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await browser.close();
  // ---------- analysis ----------
  const im=readPNG(file);
  const px=(x,y)=>{const o=(y*im.w+x)*im.ch;return [im.data[o],im.data[o+1],im.data[o+2]];};
  const st=im.w/meta.pw/ (meta.pw?1:1); // unused
  const aw=parseInt(meta.art), ah=parseInt(meta.art.split('x')[1]);
  const S=im.w/aw;
  console.log('img',im.w+'x'+im.h,'art',meta.art,'screen px per art px',(im.w/aw).toFixed(4),(im.h/ah).toFixed(4));
  // row bands
  const KEY={'5,6,26':'sky','26,45,68':'BODY2','14,26,43':'BODY','42,19,82':'HZ','9,17,30':'FAR','22,38,58':'FART','92,255,200':'MINT','17,56,50':'SHADE'};
  const prof=[];
  for(let r=0;r<ah;r+=10){const cnt={};
    for(let y=r*S;y<Math.min(im.h,(r+10)*S);y+=2)for(let x=0;x<im.w;x+=5){const c=px(x,y).join(',');cnt[c]=(cnt[c]||0)+1;}
    const t=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
    prof.push('r'+String(r).padStart(3)+' '+(KEY[t[0]]||t[0])+' '+(100*t[1]/Object.values(cnt).reduce((a,b)=>a+b,0)).toFixed(0)+'%');}
  console.log(prof.join(' | '));
  // ship bounding box of bright pixels near the player
  const [sx,sy]=meta.playerScreen; const R=Math.round(90);
  let x0=1e9,y0=1e9,x1=-1,y1=-1;
  for(let y=Math.max(0,sy-R);y<Math.min(im.h,sy+R);y++)for(let x=Math.max(0,sx-R);x<Math.min(im.w,sx+R);x++){
    const p=px(x,y); const L=p[0]*0.3+p[1]*0.6+p[2]*0.1;
    if(L>150){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } }
  if(x1>=0) console.log('ship-ish bright box screen',(x1-x0+1)+'x'+(y1-y0+1),'= art',((x1-x0+1)/S).toFixed(1)+'x'+((y1-y0+1)/S).toFixed(1),'at art',((x0/S)|0)+','+((y0/S)|0));
  else console.log('ship-ish bright box: none');
  // grid uniformity (whole image, DOM hidden)
  for(const s of [2,3,4]){let ok=0,tot=0;
    for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){const ax=Math.floor(x/s)*s, ay=Math.floor(y/s)*s;tot++;if(px(x,y).join()===px(ax,ay).join())ok++;}
    console.log('  block-uniform scale',s,(100*ok/tot).toFixed(2)+'%');}
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
