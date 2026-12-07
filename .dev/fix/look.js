const {chromium,boot,play,shot,measure,ARGS}=require('./lib.js');
(async()=>{
  const b=await chromium.launch({args:ARGS});
  for(const which of ['desk','phone']){
    const vp = which==='desk'?{w:1280,h:720}:{w:740,h:360,touch:true,dsf:2};
    const {page,errs}=await boot(b,vp);
    await play(page,'classic');
    await page.waitForTimeout(900);
    const m=await measure(page);
    console.log(which, JSON.stringify(m));
    await shot(page,'/workspace/.dev/fixshots/'+which+'_play.png');
    if(errs&&errs.length) console.log('ERRS',errs.slice(0,5));
  }
  await b.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
