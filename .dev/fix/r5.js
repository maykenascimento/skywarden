const {chromium,boot,ARGS}=require('./lib.js');
(async()=>{
  const b=await chromium.launch({args:ARGS});
  const {page,errs}=await boot(b,{w:740,h:360,touch:true,dsf:2});
  // open the mode panel from the title
  await page.click('[data-act="classic"]'); await page.waitForTimeout(400);
  const fit=await page.evaluate(()=>{const p=document.querySelector('#ovMode .panel');
    const seg=document.querySelector('#diffSeg').getBoundingClientRect();
    const lb=document.querySelector('#launchBtn').getBoundingClientRect();
    return {scroll:p.scrollHeight, client:p.clientHeight, over:p.scrollHeight-p.clientHeight,
      segBottom:Math.round(seg.bottom), launchBottom:Math.round(lb.bottom), vh:innerHeight};});
  console.log('fit',JSON.stringify(fit));
  // 1: LAUNCH button starts the run with the highlighted difficulty
  await page.click('#launchBtn'); await page.waitForTimeout(900);
  console.log('launchBtn ->',await page.evaluate(()=>window.__DR.G.state+' diff='+window.__DR.G.diff+' mode='+window.__DR.G.mode));
  // 2: back to the mode panel, tap a difficulty -> still launches
  await page.evaluate(()=>{window.__DR.UI.toTitle();});
  await page.click('[data-act="enhanced"]'); await page.waitForTimeout(400);
  await page.click('#diffSeg button[data-d="hard"]'); await page.waitForTimeout(900);
  console.log('diffTap  ->',await page.evaluate(()=>window.__DR.G.state+' diff='+window.__DR.G.diff+' mode='+window.__DR.G.mode+' label='+document.querySelector('#launchDiff').textContent));
  console.log('errs',errs.length,errs.slice(0,3).join(' | '));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
