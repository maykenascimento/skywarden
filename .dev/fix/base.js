const {chromium,boot,play,shot,measure}=require('./lib.js');
(async()=>{
  const b=await chromium.launch({args:require('./lib.js').ARGS});
  for(const vp of [{w:1280,h:720,name:'desk'},{w:740,h:360,name:'phone',touch:true,dsf:2}]){
    const {page,errs}=await boot(b,vp);
    console.log('\n=== '+vp.name+' '+vp.w+'x'+vp.h+' touch='+(!!vp.touch)+' ===');
    console.log('title screen errs:',errs.length?errs.slice(0,3):'none');
    await shot(page,'/workspace/.dev/fixshots/'+vp.name+'_title.png');
    await play(page,'classic');
    const m=await measure(page);
    console.log(JSON.stringify(m,null,1));
    await shot(page,'/workspace/.dev/fixshots/'+vp.name+'_play.png');
    console.log('errs:',errs.length?errs.slice(0,5):'none');
    await page.context().close();
  }
  await b.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
