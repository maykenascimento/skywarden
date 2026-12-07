/* objective check: is the touch caption actually drawn, on one line, in two clusters? */
const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
(async()=>{
  const b=await chromium.launch({args:ARGS,executablePath:EXE});
  const ctx=await b.newContext({viewport:{width:740,height:360},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await ctx.newPage();
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load'});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.evaluate(()=>window.__DR.UI.startGame('classic'));
  await page.waitForTimeout(2000);
  const buf=await page.screenshot();
  const r=await page.evaluate(async(b64)=>{
    const img=new Image(); img.src='data:image/png;base64,'+b64; await img.decode();
    const c=document.createElement('canvas'); c.width=img.width;c.height=img.height;
    const g=c.getContext('2d'); g.drawImage(img,0,0);
    const wr=document.getElementById('radarWrap').getBoundingClientRect();
    const lb=document.getElementById('radarLbl').getBoundingClientRect();
    const x0=Math.floor((lb.left+3)*2),x1=Math.ceil((lb.right-3)*2),y0=Math.ceil((lb.top+2)*2),y1=Math.ceil(lb.bottom*2);
    const d=g.getImageData(x0,y0,x1-x0,y1-y0).data, w=x1-x0,h=y1-y0;
    const cols=[]; for(let x=0;x<w;x++){let ink=0;for(let y=0;y<h;y++){const i=(y*w+x)*4;
      if(d[i]+d[i+1]+d[i+2]>330) ink++;} cols.push(ink);}
    // clusters of non-empty columns
    const runs=[]; let s=-1;
    for(let x=0;x<w;x++){ if(cols[x]>0){ if(s<0)s=x; } else if(s>=0){ runs.push([s,x-1]); s=-1; } }
    if(s>=0) runs.push([s,w-1]);
    const merged=[]; for(const r2 of runs){ if(merged.length&&r2[0]-merged[merged.length-1][1]<=6) merged[merged.length-1][1]=r2[1]; else merged.push(r2); }
    const rowInk=[]; for(let y=0;y<h;y++){let n=0;for(let x=0;x<w;x++){const i=(y*w+x)*4; if(d[i]+d[i+1]+d[i+2]>330)n++;} rowInk.push(n);}
    return {dsf:2, rowInk, lblCss:[lb.left,lb.top,lb.width,lb.height], wrapCss:[wr.left,wr.width],
      inkRows:h, clusters:merged.map(m=>({x0:(x0+m[0])/2,x1:(x0+m[1])/2,w:+((m[1]-m[0]+1)/2).toFixed(1)})),
      gap:+((merged.length>1? merged[1][0]-merged[0][1]-1 : 0)/2).toFixed(1),
      firstInkX:(x0+merged[0][0])/2, lastInkX:(x0+merged[merged.length-1][1])/2};
  },buf.toString('base64'));
  console.log(JSON.stringify(r,null,1));
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
