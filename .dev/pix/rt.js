const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs'),zlib=require('zlib');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
function crc32(b){ if(!TBL){TBL=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;TBL[n]=c>>>0;}}
  let c=0xffffffff; for(const x of b) c=TBL[(c^x)&255]^(c>>>8); return (c^0xffffffff)>>>0; }
function chunk(type,data){ const len=Buffer.alloc(4); len.writeUInt32BE(data.length,0);
  const t=Buffer.from(type,'ascii'); const body=Buffer.concat([t,data]);
  const crc=Buffer.alloc(4); crc.writeUInt32BE(crc32(body),0);
  return Buffer.concat([len,body,crc]); }
function png(w,h,rgb){ // rgb: Buffer w*h*3 (8-bit RGB)
  const stride=w*3; const raw=Buffer.alloc(h*(stride+1));
  for(let y=0;y<h;y++){ raw[y*(stride+1)]=0; rgb.copy(raw, y*(stride+1)+1, y*stride, (y+1)*stride); }
  const ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(w,0); ihdr.writeUInt32BE(h,4); ihdr[8]=8; ihdr[9]=2; ihdr[10]=0; ihdr[11]=0; ihdr[12]=0;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR',ihdr),
    chunk('IDAT',zlib.deflateSync(raw,{level:9})), chunk('IEND',Buffer.alloc(0))]); }
let TBL=null;
(async()=>{
  const browser=await chromium.launch({args:ARGS,executablePath:'/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell'});
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});
  const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded===true',null,{timeout:60000}).catch(()=>{});
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await new Promise(r=>setTimeout(r,1200));
  await page.evaluate(()=>{const D=window.__DR;
    const names=['lander','swarm','mutant','bomber','pod','baiter','turret'];
    for(let i=0;i<7;i++) D.EnemySys.spawn(names[i%names.length], D.Player.x-500+i*180, D.Player.y+60+((i*53)%180), {});
    D.G.score=12450;D.G.combo=3;D.G.bombs=4;});
  await new Promise(r=>setTimeout(r,900));
  await page.evaluate(()=>{const D=window.__DR;
    for(let i=0;i<5;i++) D.Bullets.fire(D.Player.x+30, D.Player.y+30+i*10, 1200, 0, D.WEAPONS[0], 'player');
    D.FX.explode(D.Player.x+320, D.Player.y+130, 0, 1.6, 0xffc447, {});});
  await new Promise(r=>setTimeout(r,150));
  const out=await page.evaluate(()=>{const D=window.__DR, P=D.Pix, r=D.renderer;
    // draw the pixel scene once more and read the target back (linear values)
    r.setRenderTarget(P.rt); r.setClearColor(0x05061a,1); r.clear(true,true,false); r.render(D.scene,P.cam);
    const w=P.ART_W,h=P.ART_H, buf=new Uint8Array(w*h*4);
    r.readRenderTargetPixels(P.rt,0,0,w,h,buf);
    r.setRenderTarget(null);
    // also report what the composite blit produced on screen
    return {w,h,b64:btoa(String.fromCharCode.apply(null,Array.from(buf.slice(0,4096)))) , head:Array.from(buf.slice(0,16)),
      calls:(()=>{r.setRenderTarget(P.rt);r.clear(true,true,false);r.render(D.scene,P.cam);const i={calls:r.info.render.calls,tris:r.info.render.triangles};r.setRenderTarget(null);return i;})()};});
  console.log('scene draws in pixel mode:',JSON.stringify(out.calls),'ART',out.w+'x'+out.h);
  // full readback as PNG (gamma encoded, since the blit owns that step)
  const data=await page.evaluate(()=>{const D=window.__DR,P=D.Pix,r=D.renderer;
    r.setRenderTarget(P.rt); r.setClearColor(0x05061a,1); r.clear(true,true,false); r.render(D.scene,P.cam);
    const w=P.ART_W,h=P.ART_H,buf=new Uint8Array(w*h*4); r.readRenderTargetPixels(P.rt,0,0,w,h,buf); r.setRenderTarget(null);
    let s=''; for(let i=0;i<buf.length;i++) s+=String.fromCharCode(buf[i]);
    return {w,h,s:btoa(s)};});
  const buf=Buffer.from(data.s,'base64');
  const rgb=Buffer.alloc(data.w*data.h*3);
  const LUT=new Float32Array(256); for(let i=0;i<256;i++) LUT[i]=Math.round(255*Math.pow(i/255,1/2.2));
  for(let i=0;i<data.w*data.h;i++){ rgb[i*3]=LUT[buf[i*4]]; rgb[i*3+1]=LUT[buf[i*4+1]]; rgb[i*3+2]=LUT[buf[i*4+2]]; }
  fs.writeFileSync('/workspace/.dev/pix/shots/rt1280.png',png(data.w,data.h,rgb));
  console.log('wrote rt1280.png',data.w+'x'+data.h,'errs',JSON.stringify(errs.slice(0,4)));
  await browser.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
