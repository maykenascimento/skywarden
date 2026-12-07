/* Smoke: boot, check ready, sprites loaded, no errors, and measure the frame. */
const {boot,play,measure}=require('/workspace/.dev/fix/lib.js');
(async()=>{
  const {chromium}=require('/workspace/.dev/fix/lib.js');
  const b=await chromium.launch();
  const {ctx,page,errs}=await boot(b,{w:1280,h:720});
  const ok=await page.evaluate(()=>({sprites:window.__DR.Sprites.on, loaded:window.__DR.Sprites.loaded, err:window.__DR.Sprites.err,
     state:window.__DR.G.state, visuals:JSON.parse(JSON.stringify(window.__DR.Sprites.defs?Object.keys(window.__DR.Sprites.defs):[]))}));
  console.log('boot', JSON.stringify(ok));
  console.log('measure', JSON.stringify(await measure(page)));
  console.log('errs', errs);
  await ctx.close(); await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
