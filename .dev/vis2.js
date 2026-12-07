const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>document.querySelector('#titleBtns .btn[data-act="classic"]').click()); await sleep(2500);
console.log(JSON.stringify(await p.evaluate(()=>{const D=window.__DR,T=D.THREE;
 const cam=D.camera; const out={cam:[cam.position.x|0,cam.position.y|0,cam.position.z|0],near:cam.near,far:cam.far,fov:cam.fov,children:D.scene.children.length,items:[]};
 let vis=0; D.scene.traverse(o=>{ if(o.isMesh&&o.visible) vis++; });
 out.meshesVisible=vis;
 D.scene.children.forEach(o=>{ if(o.isMesh||o.isGroup){ let n=0; o.traverse(c=>{if(c.isMesh)n++;});
   out.items.push({t:o.type,n:o.name||'',vis:o.visible,pos:[o.position.x|0,o.position.y|0,o.position.z|0],sc:[+(o.scale.x||1).toFixed(2),+(o.scale.y||1).toFixed(2),+(o.scale.z||1).toFixed(2)],sub:n}); }});
 out.player={vis:D.Player.mesh.visible,alive:D.Player.alive,pos:[D.Player.mesh.position.x|0,D.Player.mesh.position.y|0,D.Player.mesh.position.z|0]};
 return out;}),null,0));
await p.screenshot({path:'/workspace/.dev/shots/31_vis2.png'});
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
