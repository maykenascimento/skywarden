const {execSync}=require('child_process');
const fs=require('fs'),zlib=require('zlib');
function readPNG(f){const b=fs.readFileSync(f);let o=8,w=0,h=0,ct=0;const idat=[];
 while(o<b.length){const len=b.readUInt32BE(o);const t=b.toString('ascii',o+4,o+8);const d=b.subarray(o+8,o+8+len);
  if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ct=d[9];}else if(t==='IDAT')idat.push(d);else if(t==='IEND')break;o+=12+len;}
 const raw=zlib.inflateSync(Buffer.concat(idat));const ch=ct===6?4:3;const stride=w*ch;const out=Buffer.alloc(h*stride);let p=0;
 for(let y=0;y<h;y++){const ft=raw[p++];const line=raw.subarray(p,p+stride);p+=stride;
  const cur=out.subarray(y*stride,(y+1)*stride);const prev=y?out.subarray((y-1)*stride,y*stride):Buffer.alloc(stride);
  for(let i=0;i<stride;i++){const a=i>=ch?cur[i-ch]:0,bb=prev[i],c=i>=ch?prev[i-ch]:0;let v=line[i];
   if(ft===1)v+=a;else if(ft===2)v+=bb;else if(ft===3)v+=(a+bb)>>1;else if(ft===4){const pa=Math.abs(bb-c),pb=Math.abs(a-c),pc=Math.abs(a+bb-2*c);v+=(pa<=pb&&pa<=pc)?a:(pb<=pc?bb:c);}
   cur[i]=v&255;}}
 return{w,h,ch,data:out};}
const im=readPNG(process.argv[2]);
const px=(x,y)=>{const o=(y*im.w+x)*im.ch;return[im.data[o],im.data[o+1],im.data[o+2]];};
const COLS=118,ROWS=44;
const chars=' .:-=+*#%@';
let out='';
for(let r=0;r<ROWS;r++){ let line='';
 for(let c=0;c<COLS;c++){ const x=Math.floor(c*im.w/COLS), y=Math.floor(r*im.h/ROWS); const [R,G,B]=px(x,y);
  const l=(R*0.3+G*0.6+B*0.1)/255;
  let ch=chars[Math.min(9,Math.floor(l*10))];
  if(G>R+40&&G>B+20) ch='M';           // mint / green
  else if(B>R+40&&B>G+30) ch= l>0.25?'b':'.';  // blue
  else if(R>B+40&&R>G+20) ch='r';      // red/orange
  else if(R>G+30&&B>G+10) ch='v';      // violet
  else if(R>200&&G>200) ch='W';        // white
  line+=ch; }
 out+=line+'\n'; }
console.log(out);
