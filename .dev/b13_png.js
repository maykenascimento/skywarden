const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--no-sandbox'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
(async()=>{
  const b=await chromium.launch({args:ARGS,executablePath:EXE});
  const p=await (await b.newContext()).newPage();
  await p.goto('about:blank');
  for(const f of process.argv.slice(2)){
    const b64=fs.readFileSync(f).toString('base64');
    const r=await p.evaluate(async(b64)=>{
      const img=new Image(); img.src='data:image/png;base64,'+b64; await img.decode();
      const c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
      const x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(img,0,0);
      const d=x.getImageData(0,0,c.width,c.height).data;
      const A=[159,232,255],B=[92,255,200];
      let na=0,nb=0,dark=0,mid=0,bright=0,tot=0,cols={};
      const bx=[[1e9,-1,1e9,-1],[1e9,-1,1e9,-1]];
      for(let i=0;i<d.length;i+=4){const R=d[i],G=d[i+1],Bc=d[i+2];tot++;
        const L=R*0.30+G*0.59+Bc*0.11;
        if(L<20)dark++; else if(L<70)mid++; else if(L>150)bright++;
        const px=(i/4)%c.width,py=(i/4/c.width)|0;
        if(Math.abs(R-A[0])<10&&Math.abs(G-A[1])<10&&Math.abs(Bc-A[2])<10){na++;const t=bx[0];if(px<t[0])t[0]=px;if(px>t[1])t[1]=px;if(py<t[2])t[2]=py;if(py>t[3])t[3]=py;}
        else if(Math.abs(R-B[0])<10&&Math.abs(G-B[1])<10&&Math.abs(Bc-B[2])<10){nb++;const t=bx[1];if(px<t[0])t[0]=px;if(px>t[1])t[1]=px;if(py<t[2])t[2]=py;if(py>t[3])t[3]=py;}
        const k=((R>>4)<<8)|((G>>4)<<4)|(Bc>>4); cols[k]=(cols[k]||0)+1;}
      const top=Object.entries(cols).sort((a,b)=>b[1]-a[1]).slice(0,5).map(e=>[e[0].toString(16),e[1]]);
      // column profile inside the play area only (HUD bands excluded)
      const prof={};
      for(let py=130;py<590;py++) for(let px=60;px<1220;px++){
        const i=(py*c.width+px)*4,R=d[i],G=d[i+1],Bc=d[i+2];
        const hit=(Math.abs(R-A[0])<8&&Math.abs(G-A[1])<8&&Math.abs(Bc-A[2])<8)?'A'
               :(Math.abs(R-B[0])<8&&Math.abs(G-B[1])<8&&Math.abs(Bc-B[2])<8)?'B':null;
        if(hit){ const t=prof[px]||(prof[px]={A:0,B:0,y0:1e9,y1:-1}); t[hit]++; if(py<t.y0)t.y0=py; if(py>t.y1)t.y1=py; }
      }
      const profTop=Object.entries(prof).sort((a,b)=>(b[1].A+b[1].B)-(a[1].A+a[1].B)).slice(0,6)
        .map(e=>e[0]+':'+JSON.stringify(e[1]));
      const fmt=t=>t[1]<0?null:t;
      return {w:c.width,h:c.height,beamA:na,boxA:fmt(bx[0]),beamB:nb,boxB:fmt(bx[1]),dark,mid,bright,prof:profTop};
    },b64);
    console.log(f.split('/').pop(),JSON.stringify(r));
  }
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
