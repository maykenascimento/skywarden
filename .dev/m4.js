const {chromium}=require('/tmp/pw/node_modules/playwright');
(async()=>{
const W=+process.argv[2]||1280,H=+process.argv[3]||720;
const br=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await br.newPage({viewport:{width:W,height:H}});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text())});
await p.goto('http://localhost:8099/index.html');
await p.waitForFunction('window.__DR&&window.__DR.ready',null,{timeout:150000});
await p.evaluate(()=>{__DR.Audio.master=0});
await p.click('#titleBtns .btn[data-act="classic"]');
await p.click('.card[data-act="pickmode"][data-mode="classic"]');
await p.click('#launchBtn');
await p.waitForTimeout(2500);
await p.evaluate(()=>document.querySelector('#visSeg button[data-v="mesh"]').click());
await p.waitForTimeout(600);
const out=await p.evaluate(async(o)=>{
  const W=o.W,H=o.H;
  const D=window.__DR,TH=D.THREE;
  D.G.lives=9; D.Player.die(false);
  await new Promise(r=>setTimeout(r,260));
  D.G.state='paused';
  const cam=D.camera, k=D.CamFrame.k;
  const toS=(x,y,z)=>{const v=new TH.Vector3(x,y,z);v.project(cam);return[(v.x*0.5+0.5)*W,(-v.y*0.5+0.5)*H];};
  const rings=D.FX.rings.filter(r=>r.mesh.visible).map(r=>({w:+r.mesh.scale.x.toFixed(1),px:+(r.mesh.scale.x*k).toFixed(1),op:+r.mesh.material.opacity.toFixed(2),y:+r.mesh.position.y.toFixed(0)}));
  const flashes=D.FX.flashes.filter(f=>f.spr.visible).map(f=>({w:+f.spr.scale.x.toFixed(1),px:+(f.spr.scale.x*k).toFixed(1),op:+f.spr.material.opacity.toFixed(2),y:+f.spr.position.y.toFixed(0)}));
  // scan every visible mesh for a big screen footprint
  const big=[];
  D.scene.traverse(o=>{
    if(!o.visible||!o.isMesh||!o.geometry) return;
    let par=o.parent,vis=o.visible,path=[o.name||o.type];
    while(par){ if(!par.visible) return; path.unshift(par.name||par.type); par=par.parent; }
    const bb=new TH.Box3().setFromObject(o); if(bb.isEmpty()) return;
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(let i=0;i<8;i++){const[x,y]=toS(i&1?bb.max.x:bb.min.x,i&2?bb.max.y:bb.min.y,i&4?bb.max.z:bb.min.z);
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    const sw=x1-x0,sh=y1-y0,area=sw*sh/(W*H);
    if(area>0.10&&sw>40&&sh>20){
      const m=o.material;
      big.push({p:path.join('/'),g:o.geometry.type,col:m&&m.color?'#'+m.color.getHexString():null,op:m?+m.opacity.toFixed(2):null,
        blend:m?m.blending:null,sw:+sw.toFixed(0),sh:+sh.toFixed(0),area:+area.toFixed(2),
        wr:+(bb.max.x-bb.min.x).toFixed(0),hr:+(bb.max.y-bb.min.y).toFixed(0),
        cy:+((bb.max.y+bb.min.y)/2).toFixed(0),sx:+toS((bb.max.x+bb.min.x)/2,0,0)[0].toFixed(0)});
    }
  });
  big.sort((a,b)=>b.area-a.area);
  return {W,H,k:+k.toFixed(3),camY:+D.G.camY.toFixed(0),rings,flashes,big:big.slice(0,10),
    pts:D.FX.points?{vis:D.FX.points.visible,n:D.FX.n}:null};
},{W,H});
console.log(JSON.stringify(out));
await p.screenshot({path:'shots/m4_death.png'});
console.log('ERRS',JSON.stringify(errs));
await br.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
