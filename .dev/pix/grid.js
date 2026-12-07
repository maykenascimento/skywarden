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
const px=(x,y)=>{const o=(y*im.w+x)*im.ch;return im.data[o]+','+im.data[o+1]+','+im.data[o+2];};
const X0=+(process.argv[3]||120), Y0=+(process.argv[4]||140), X1=+(process.argv[5]||1120), Y1=+(process.argv[6]||560);
console.log('region',X0,Y0,X1,Y1,'of',im.w+'x'+im.h);
// block-uniformity for candidate scales: fraction of pixels equal to their block anchor
for(const s of [2,3,4,5,6]){
  let ok=0,tot=0;
  for(let y=Y0;y<Y1;y++)for(let x=X0;x<X1;x++){
    const ax=X0+Math.floor((x-X0)/s)*s, ay=Y0+Math.floor((y-Y0)/s)*s;
    tot++; if(px(x,y)===px(ax,ay)) ok++; }
  console.log('  scale',s,'block-uniform', (100*ok/tot).toFixed(2)+'%');
}
// also: does the image equal a 3x nearest upscale of a downsampled copy (phase scan)?
for(const ph of [0,1,2]){
  let ok=0,tot=0;
  for(let y=Y0;y<Y1;y++)for(let x=X0;x<X1;x++){
    const ax=X0+ph+Math.floor((x-X0-ph)/3)*3, ay=Y0+ph+Math.floor((y-Y0-ph)/3)*3;
    if(ax<X0||ay<Y0) continue; tot++; if(px(x,y)===px(ax,ay)) ok++; }
  console.log('  phase',ph,'uniform3',(100*ok/tot).toFixed(2)+'%');
}
// run lengths inside the region
const runsH={},runsV={};
for(let y=Y0;y<Y1;y++){let i=X0;while(i<X1){let j=i;const c=px(i,y);while(j<X1&&px(j,y)===c)j++;const L=j-i;runsH[L]=(runsH[L]||0)+1;i=j;}}
for(let x=X0;x<X1;x+=3){let j=Y0;while(j<Y1){let k=j;const c=px(x,j);while(k<Y1&&px(x,k)===c)k++;const L=k-j;runsV[L]=(runsV[L]||0)+1;j=k;}}
const top=o=>JSON.stringify(Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,8));
console.log('runH',top(runsH));console.log('runV',top(runsV));
// distinct colours inside region + palette hit rate
const pal=new Set(['5,6,26','26,45,68','14,26,43','42,19,82','9,17,30','22,38,58','92,255,200','17,56,50','4,10,20','255,255,255','255,196,71','255,47,109','79,240,255','92,255,157','160,107,255']);
const cnt={};let inpal=0,tot=0;
for(let y=Y0;y<Y1;y+=2)for(let x=X0;x<X1;x+=2){const c=px(x,y);cnt[c]=(cnt[c]||0)+1;tot++;if(pal.has(c))inpal++;}
console.log('distinct',Object.keys(cnt).length,'inPalette',(100*inpal/tot).toFixed(1)+'%');
console.log('top',JSON.stringify(Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,10)));
