const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs'),zlib=require('zlib');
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
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});
  const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded===true',null,{timeout:60000}).catch(()=>{});
  await sleep(500);
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(1200);
  await page.evaluate(()=>{const D=window.__DR;
    const names=['lander','swarm','mutant','bomber','pod','baiter','turret'];
    for(let i=0;i<7;i++) D.EnemySys.spawn(names[i%names.length], D.Player.x-420+i*150, D.Player.y+40+((i*67)%200), {});
    document.querySelectorAll('#hud,#popups,#flash,#banner,#alerts,#gauges,#radarWrap,#touchUI,#rotate,.ov,#crt,#vig,#bossWrap,#fps').forEach(e=>e.style.display='none');});
  await sleep(400);
  await page.evaluate(()=>{const D=window.__DR;
    for(let i=0;i<4;i++) D.Bullets.fire(D.Player.x+34, D.Player.y+26+i*9, 1500, 0, D.WEAPONS[0], 'player');
    D.FX.explode(D.Player.x+300, D.Player.y+150, 0, 1.7, 0xffc447, {});});
  await sleep(70);
  const buf=Buffer.from(await page.screenshot({encoding:'base64'}),'base64');
  fs.writeFileSync('/workspace/.dev/pix/shots/nodom1280.png',buf);
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await browser.close();
  // ---- grid analysis ----
  const im=readPNG('/workspace/.dev/pix/shots/nodom1280.png');
  const px=(x,y)=>{const o=(y*im.w+x)*im.ch;return im.data[o]+','+im.data[o+1]+','+im.data[o+2];};
  console.log('size',im.w+'x'+im.h);
  for(const s of [2,3,4]){let ok=0,tot=0;
    for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){
      const ax=Math.floor(x/s)*s, ay=Math.floor(y/s)*s; tot++; if(px(x,y)===px(ax,ay)) ok++; }
    console.log('  scale',s,'block-uniform',(100*ok/tot).toFixed(3)+'%');}
  // exact test: is screen == 3x nearest upscale of a 427x240 downsample?
  const AW=427,AH=240; let mism=0,tot=0;
  for(let y=0;y<AH;y++)for(let x=0;x<AW;x++){
    const sx=Math.min(im.w-1,x*3), sy=Math.min(im.h-1,y*3); tot++;
    if(px(sx,sy)!==px(Math.min(im.w-1,sx+1),sy)) mism++; }
  console.log('  3x-upscale-consistency (within-texel):',((100*(1-mism/tot)).toFixed(3))+'%');
  const runsH={},runsV={};
  for(let y=0;y<im.h;y++){let i=0;while(i<im.w){let j=i;const c=px(i,y);while(j<im.w&&px(j,y)===c)j++;runsH[j-i]=(runsH[j-i]||0)+1;i=j;}}
  for(let x=0;x<im.w;x+=7){let j=0;while(j<im.h){let k=j;const c=px(x,j);while(k<im.h&&px(x,k)===c)k++;runsV[k-j]=(runsV[k-j]||0)+1;j=k;}}
  const top=o=>JSON.stringify(Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,10));
  console.log('runH',top(runsH));console.log('runV',top(runsV));
  const cnt={};for(let y=0;y<im.h;y+=2)for(let x=0;x<im.w;x+=2){const c=px(x,y);cnt[c]=(cnt[c]||0)+1;}
  console.log('distinct',Object.keys(cnt).length,'top',JSON.stringify(Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,12)));
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
