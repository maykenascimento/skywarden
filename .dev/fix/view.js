const {chromium,boot,play,shot,resizeUrl,ARGS}=require('./lib.js');
const fs=require('fs');
(async()=>{
  const b=await chromium.launch({args:ARGS});
  const which=process.argv[2]||'phone';
  const vp = which==='desk'?{w:1280,h:720}:{w:740,h:360,touch:true,dsf:2};
  const {page}=await boot(b,vp);
  const shotJpg=async(name)=>{
    const f='/workspace/.dev/fixshots/'+name+'.png';
    await shot(page,f);
    const j=await resizeUrl(page,'http://localhost:8099/.dev/fixshots/'+name+'.png',760);
    fs.writeFileSync('/workspace/.dev/fixshots/'+name+'.jpg',Buffer.from(j.split(',')[1],'base64'));
  };
  await shotJpg(which+'_title');
  await play(page,'classic');
  await shotJpg(which+'_play');
  await page.evaluate(()=>window.__DR.UI.openMode('classic'));
  await page.waitForTimeout(500);
  await shotJpg(which+'_mode');
  console.log('ok');
  await b.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
