const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs'),zlib=require('zlib');
const W=+(process.argv[2]||1280), H=+(process.argv[3]||720);
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function readPNG(f){const b=fs.readFileSync(f);let o=8,w=0,h=0,ct=0;const idat=[];
 while(o<b.length){const len=b.readUInt32BE(o);const t=b.toString('ascii',o+4,o+8);const d=b.subarray(o+8,o+8+len);
  if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ct=d[9];}else if(t==='IDAT')idat.push(d);else if(t==='IEND')break;o+=12+len;}
 const raw=zlib.inflateSync(Buffer.concat(idat));const ch=ct===6?4:ct===2?3:1;const stride=w*ch;const out=Buffer.alloc(h*stride);let p=0;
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
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded===true',null,{timeout:60000});
  await sleep(400);
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(1500);
  // clear the field: no enemies, no bullets, no shards
  await page.evaluate(()=>{const D=window.__DR;
    for(const e of (D.G.enemies||[]).slice()) { e.dead=true; }
    D.G.enemies.length=0; D.Bullets.list&&(D.Bullets.list.length=0);
    if(D.Pix.shards) D.Pix.shards.length=0;
    D.G.waveState='break'; D.G.waveTime=999;});
  await sleep(400);
  await page.evaluate(()=>{document.querySelectorAll('#hud,#popups,#flash,#banner,#alerts,#gauges,#radarWrap,#touchUI,#rotate,.ov,#crt,#vig,#bossWrap,#fps').forEach(e=>e.style.display='none');});
  await sleep(300);
  const meta=await page.evaluate(()=>{const D=window.__DR;const P=D.Player;
    const v=new D.THREE.Vector3(P.x,P.y,0).project(D.Pix.cam);
    return {pw:+D.Pix.pw.toFixed(3),art:D.Pix.ART_W+'x'+D.Pix.ART_H,
      sx:Math.round((v.x*0.5+0.5)*innerWidth), sy:Math.round((0.5-v.y*0.5)*innerHeight),
      enemies:(D.G.enemies||[]).length};});
  const buf=Buffer.from(await page.screenshot({encoding:'base64'}),'base64');
  fs.writeFileSync('/workspace/.dev/pix/shots/ship'+W+'.png',buf);
  console.log('META',JSON.stringify(meta),'ERRS',JSON.stringify(errs.slice(0,3)));
  await browser.close();
  const im=readPNG('/workspace/.dev/pix/shots/ship'+W+'.png');
  const px=(x,y)=>{const o=(y*im.w+x)*im.ch;return [im.data[o],im.data[o+1],im.data[o+2]];};
  const S=im.w/parseInt(meta.art);
  const R=Math.round(120);
  let x0=1e9,y0=1e9,x1=-1,y1=-1;
  for(let y=Math.max(0,meta.sy-R);y<Math.min(im.h,meta.sy+R);y++)for(let x=Math.max(0,meta.sx-R);x<Math.min(im.w,meta.sx+R);x++){
    const p=px(x,y); if(p[0]===5&&p[1]===6&&p[2]===26) continue; // sky
    if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
  if(x1>=0){ console.log('ship box screen '+(x1-x0+1)+'x'+(y1-y0+1)+' px  = art '+((x1-x0+1)/S).toFixed(1)+'x'+((y1-y0+1)/S).toFixed(1)+'  at art '+(x0/S|0)+','+(y0/S|0));
    // ASCII of the ship
    const ax0=Math.max(0,Math.floor(x0/S)-2), ax1=Math.min(parseInt(meta.art)-1,Math.ceil(x1/S)+2);
    const ay0=Math.max(0,Math.floor(y0/S)-2), ay1=Math.min(parseInt(meta.art.split('x')[1])-1,Math.ceil(y1/S)+2);
    let out='';
    for(let ay=ay0;ay<=ay1;ay++){let line='';
      for(let ax=ax0;ax<=ax1;ax++){const p=px(Math.floor((ax+0.5)*S),Math.floor((ay+0.5)*S));
        const k=p.join(',');
        line += (k==='5,6,26')?' ':(k==='14,26,43'||k==='26,45,68'||k==='42,19,82'||k==='9,17,30')?'.':(k==='92,255,200')?'M':'X';}
      out+=line+'\n';}
    console.log(out);
  } else console.log('ship box: none found');
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
