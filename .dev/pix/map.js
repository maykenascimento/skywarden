const fs=require('fs'),zlib=require('zlib');
function readPNG(f){const b=fs.readFileSync(f);let o=8,w=0,h=0,ct=0;const idat=[];
 while(o<b.length){const len=b.readUInt32BE(o);const t=b.toString('ascii',o+4,o+8);const d=b.subarray(o+8,o+8+len);
  if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ct=d[9];}else if(t==='IDAT')idat.push(d);else if(t==='IEND')break;o+=12+len;}
 const raw=zlib.inflateSync(Buffer.concat(idat));const ch=ct===6?4:ct===2?3:ct===0?1:4;const stride=w*ch;const out=Buffer.alloc(h*stride);let p=0;
 for(let y=0;y<h;y++){const ft=raw[p++];const line=raw.subarray(p,p+stride);p+=stride;
  const cur=out.subarray(y*stride,(y+1)*stride);const prev=y?out.subarray((y-1)*stride,y*stride):Buffer.alloc(stride);
  for(let i=0;i<stride;i++){const a=i>=ch?cur[i-ch]:0,bb=prev[i],c=i>=ch?prev[i-ch]:0;let v=line[i];
   if(ft===1)v+=a;else if(ft===2)v+=bb;else if(ft===3)v+=(a+bb)>>1;else if(ft===4){const pa=Math.abs(bb-c),pb=Math.abs(a-c),pc=Math.abs(a+bb-2*c);v+=(pa<=pb&&pa<=pc)?a:(pb<=pc?bb:c);}
   cur[i]=v&255;}}
 return{w,h,ch,data:out};}
const im=readPNG(process.argv[2]);
const COLS=+(process.argv[3]||120), ROWS=+(process.argv[4]||56);
const px=(x,y)=>{const o=(y*im.w+x)*im.ch;return [im.data[o],im.data[o+1],im.data[o+2]];};
// palette key by nearest of a few known colours
const KEY=[['5,6,26',' '],['26,45,68','#'],['14,26,43','%'],['42,19,82',','],['9,17,30',';'],['22,38,58',':'],['92,255,200','M'],['17,56,50','m'],['4,10,20','.']];
let out='';
for(let r=0;r<ROWS;r++){let line='';
  for(let c=0;c<COLS;c++){
    const sx=Math.floor((c+0.5)*im.w/COLS), sy=Math.floor((r+0.5)*im.h/ROWS);
    const p=px(sx,sy), k=p.join(',');
    let ch2='?';
    for(const [kk,cc] of KEY) if(kk===k){ch2=cc;break;}
    if(ch2==='?'){ const [R,G,B]=p; const L=(R*0.3+G*0.6+B*0.1);
      ch2 = L>200?'@': L>120?'O': L>60?'o': L>30?'-':'x'; }
    line+=ch2; }
  out+=line.replace(/\s+$/,'')+'\n';}
console.log(out);
// vertical profile: for each art row band, the dominant colour
console.log('--- row bands (art rows) ---');
for(let r=0;r<240;r+=20){
  const cnt={};
  for(let y=r*3;y<Math.min(im.h,(r+20)*3);y+=3)for(let x=0;x<im.w;x+=7){const c=px(x,y).join(',');cnt[c]=(cnt[c]||0)+1;}
  const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
  console.log('  art rows',r+'-'+(r+20),JSON.stringify(top));
}
