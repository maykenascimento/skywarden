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
let TBL=null;
function crc32(b){ if(!TBL){TBL=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;TBL[n]=c>>>0;}}
  let c=0xffffffff; for(const x of b) c=TBL[(c^x)&255]^(c>>>8); return (c^0xffffffff)>>>0; }
function chunk(type,data){ const len=Buffer.alloc(4); len.writeUInt32BE(data.length,0);
  const t=Buffer.from(type,'ascii'); const body=Buffer.concat([t,data]);
  const crc=Buffer.alloc(4); crc.writeUInt32BE(crc32(body),0);
  return Buffer.concat([len,body,crc]); }
function png(w,h,rgb){ const stride=w*3; const raw=Buffer.alloc(h*(stride+1));
  for(let y=0;y<h;y++){ raw[y*(stride+1)]=0; rgb.copy(raw,y*(stride+1)+1,y*stride,(y+1)*stride); }
  const ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(w,0); ihdr.writeUInt32BE(h,4); ihdr[8]=8; ihdr[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),
    chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]); }
const src=readPNG(process.argv[2]), dst=process.argv[3], N=+(process.argv[4]||1);
const w=Math.floor(src.w/N), h=Math.floor(src.h/N), out=Buffer.alloc(w*h*3);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const so=((y*N)*src.w+(x*N))*src.ch, dof=(y*w+x)*3;
 out[dof]=src.data[so];out[dof+1]=src.data[so+1];out[dof+2]=src.data[so+2];}
fs.writeFileSync(dst,png(w,h,out));console.log('wrote',dst,w+'x'+h,fs.statSync(dst).size,'bytes');
