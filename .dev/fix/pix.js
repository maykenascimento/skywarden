const {chromium,boot,play,shot,ARGS}=require('./lib.js');
const fs=require('fs');
(async()=>{
  const b=await chromium.launch({args:ARGS});
  const which=process.argv[2]||'phone';
  const vp = which==='desk'?{w:1280,h:720}:{w:740,h:360,touch:true,dsf:2};
  const {page}=await boot(b,vp);
  await play(page,'classic');
  const f='/workspace/.dev/fixshots/probe.png';
  await shot(page,f);
  const out=await page.evaluate(async(url)=>{
    const img=new Image(); img.src=url; await img.decode();
    const c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
    const g=c.getContext('2d'); g.drawImage(img,0,0);
    const d=g.getImageData(0,0,c.width,c.height).data;
    const res=[];
    for(const fx of [0.3,0.55,0.8]){
      const x=Math.round(c.width*fx);
      const rows=[];
      for(let y=0;y<c.height;y+=Math.max(1,Math.round(c.height/24))){
        const i=(y*c.width+x)*4;
        rows.push(y+':'+d[i]+','+d[i+1]+','+d[i+2]);
      }
      res.push('x'+x+' '+rows.join(' '));
    }
    return res;
  },'http://localhost:8099/.dev/fixshots/probe.png');
  console.log(which); out.forEach(l=>console.log(l));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
