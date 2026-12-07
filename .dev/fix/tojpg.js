const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
(async()=>{
  const b=await chromium.launch({executablePath:EXE});
  const page=await b.newPage();
  for(const f of process.argv.slice(2)){
    const b64=fs.readFileSync(f).toString('base64');
    const out=await page.evaluate(async(a)=>{
      const {b64,crop}=a;
      const img=new Image(); img.src='data:image/png;base64,'+b64; await img.decode();
      let [sx,sy,sw,sh]= crop? crop.split(',').map(Number) : [0,0,img.width,img.height];
      const c=document.createElement('canvas'); c.width=sw;c.height=sh;
      c.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,sw,sh);
      return c.toDataURL('image/jpeg',0.7);
    }, {b64, crop:process.env.CROP||null});
    const dest=f.replace(/\.png$/,'.jpg');
    fs.writeFileSync(dest, Buffer.from(out.split(',')[1],'base64'));
    console.log(dest, fs.statSync(dest).size);
  }
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
