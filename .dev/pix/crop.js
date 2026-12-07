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
  await sleep(400);
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(1000);
  const info=await page.evaluate(()=>{const D=window.__DR;
    const names=['lander','swarm','mutant','bomber','pod','baiter','turret'];
    for(let i=0;i<7;i++) D.EnemySys.spawn(names[i%names.length], D.Player.x-300+i*110, D.Player.y+60+((i*53)%160), {});
    const P=D.Player, spr=P._sprSkin?P._sprSkin():null;
    const m=(o)=>o&&o.scale?+(o.scale.x).toFixed(2):null;
    const out={pw:+D.Pix.pw.toFixed(3),art:D.Pix.ART_W+'x'+D.Pix.ART_H,
      shipWorld:m(P.mesh), shipArt:+(m(P.mesh)/D.Pix.pw).toFixed(2),
      sprWorld:m(spr&&spr.mesh), sprArt:+((m(spr&&spr.mesh)||0)/D.Pix.pw).toFixed(2)};
    // a couple of enemies
    const list=(D.G.enemies||[]);
    if(list.length){out.enemyWorld=m(list[0].mesh);out.enemyArt=+(m(list[0].mesh)/D.Pix.pw).toFixed(2);}
    return out;});
  console.log('SIZES',JSON.stringify(info));
  // project player to screen and crop
  const scr=await page.evaluate(()=>{const D=window.__DR;const T=D.THREE;
    const v=new T.Vector3(D.Player.x,D.Player.y,0).project(D.Pix.cam);
    return {x:Math.round((v.x*0.5+0.5)*window.innerWidth), y:Math.round((0.5-v.y*0.5)*window.innerHeight)};});
  console.log('player screen',JSON.stringify(scr));
  await sleep(60);
  const buf=Buffer.from(await page.screenshot({encoding:'base64'}),'base64');
  fs.writeFileSync('/workspace/.dev/pix/shots/crop1280.png',buf);
  await browser.close();
  const im=readPNG('/workspace/.dev/pix/shots/crop1280.png');
  const px=(x,y)=>{const o=(y*im.w+x)*im.ch;return [im.data[o],im.data[o+1],im.data[o+2]];};
  const CL={'5,6,26':'.','26,45,68':'#','14,26,43':'%','42,19,82':',','9,17,30':';','22,38,58':':','92,255,200':'M','17,56,50':'m','4,10,20':' '};
  const S=3, CW=96, CH=54;
  const x0=Math.max(0,Math.min(im.w-CW*S, scr.x-CW*S/2)), y0=Math.max(0,Math.min(im.h-CH*S, scr.y-CH*S/2));
  console.log('crop at',x0,y0,'(each char = 1 art px = '+S+' screen px)');
  let out='';
  for(let cy=0;cy<CH;cy++){let line='';
    for(let cx=0;cx<CW;cx++){
      const sx=x0+cx*S+1, sy=y0+cy*S+1;
      const c=px(Math.min(im.w-1,sx),Math.min(im.h-1,sy)).join(',');
      line += (CL[c]!==undefined?CL[c]:( (px(Math.min(im.w-1,sx),Math.min(im.h-1,sy))[0]>140||(px(Math.min(im.w-1,sx),Math.min(im.h-1,sy))[1]>140))?'O':'o'));
    }
    out+=line.replace(/\s+$/,'')+'\n';}
  console.log(out);
  console.log('ERRS',JSON.stringify(errs.slice(0,3)));
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
