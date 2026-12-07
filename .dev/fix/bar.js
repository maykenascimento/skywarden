const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
(async()=>{
  const b=await chromium.launch({args:ARGS,executablePath:EXE,ignoreDefaultArgs:['--hide-scrollbars']});
  const ctx=await b.newContext({viewport:{width:740,height:360},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await ctx.newPage();
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load'});
  await page.waitForFunction('window.__DR && window.__DR.ready');
  await page.waitForTimeout(1000);
  await page.click('[data-act="classic"]'); await page.waitForTimeout(1600);
  const m=await page.evaluate(()=>{const p=document.querySelector('#ovMode .panel');
    return {offsetH:p.offsetHeight, clientH:p.clientHeight, offsetW:p.offsetWidth, clientW:p.clientWidth,
      scrollW:p.scrollWidth, sh:p.scrollHeight,
      barH:p.offsetHeight-p.clientHeight, barW:p.offsetWidth-p.clientWidth};});
  console.log('metrics',JSON.stringify(m));
  const buf=await page.screenshot();
  fs.writeFileSync(process.env.SHOT||'.dev/fixshots/bar_740.png',buf);
  const b64=buf.toString('base64');
  const rows=await page.evaluate(async(b64)=>{
    const img=new Image(); img.src='data:image/png;base64,'+b64; await img.decode();
    const c=document.createElement('canvas'); c.width=img.width;c.height=img.height;
    const g=c.getContext('2d'); g.drawImage(img,0,0);
    const d=g.getImageData(0,0,c.width,c.height).data;
    const out=[];
    for(let y=0;y<c.height;y++){
      let teal=0, n=0;
      for(let x=Math.floor(c.width*0.05);x<c.width*0.95;x+=2){
        const i=(y*c.width+x)*4, r=d[i],gg=d[i+1],bb=d[i+2]; n++;
        if(bb>90 && gg>70 && gg<bb && r<gg*0.8) teal++;   // bluish/teal-ish
      }
      if(teal/n>0.5) out.push({y, frac:+(teal/n).toFixed(2)});
    }
    return {h:c.height,w:c.width,rows:out.slice(0,40),count:out.length};
  },b64);
  console.log('tealRows',JSON.stringify(rows));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
