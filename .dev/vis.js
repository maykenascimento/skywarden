const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
const dump=async(tag)=>console.log(tag+' '+JSON.stringify(await p.evaluate(()=>{
  const D=window.__DR, sc=D.THREE?null:null; let cam=null,terr=null,vis=0,tot=0;
  // find camera + terrain via scene graph exposed through renderer
  const r=D.__renderer||null;
  const out={};
  out.camPos=D.__cam?[D.__cam.position.x|0,D.__cam.position.y|0,D.__cam.position.z|0]:null;
  out.player=[D.Player.x|0,D.Player.y|0,D.Player.mesh?D.Player.mesh.visible:null,D.Player.mesh?[D.Player.mesh.position.x|0,D.Player.mesh.position.y|0,D.Player.mesh.position.z|0]:null];
  out.terr=D.Terrain&&D.Terrain.mesh?[D.Terrain.mesh.visible,D.Terrain.mesh.position.y|0,(D.Terrain.mesh.scale.y||1)]:null;
  out.terrKeys=D.Terrain?Object.keys(D.Terrain).join(','):null;
  out.gstate=D.G.state; out.camY=D.G.camY|0; out.camX=D.G.camX|0; out.space=D.G.space;
  return out;})));
await dump('title');
await p.evaluate(()=>document.querySelector('#titleBtns .btn[data-act="classic"]').click()); await sleep(2500);
await dump('play ');
await p.screenshot({path:'/workspace/.dev/shots/30_vis.png'});
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
