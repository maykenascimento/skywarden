const fs=require('fs'),zlib=require('zlib');
// minimal PNG decoder (8-bit RGBA/RGB, no interlace)
function readPNG(f){
  const b=fs.readFileSync(f); let o=8,w=0,h=0,bd=0,ct=0; const idat=[];
  while(o<b.length){ const len=b.readUInt32BE(o); const type=b.toString('ascii',o+4,o+8);
    const d=b.subarray(o+8,o+8+len);
    if(type==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);bd=d[8];ct=d[9];}
    else if(type==='IDAT') idat.push(d); else if(type==='IEND') break;
    o+=12+len; }
  const raw=zlib.inflateSync(Buffer.concat(idat));
  const ch=ct===6?4:ct===2?3:ct===0?1:4; const stride=w*ch;
  const out=Buffer.alloc(h*stride); let p=0;
  for(let y=0;y<h;y++){ const ft=raw[p++]; const line=raw.subarray(p,p+stride); p+=stride;
    const cur=out.subarray(y*stride,(y+1)*stride); const prev=y?out.subarray((y-1)*stride,y*stride):Buffer.alloc(stride);
    for(let i=0;i<stride;i++){ const a=i>=ch?cur[i-ch]:0, bb=prev[i], c=i>=ch?prev[i-ch]:0; let v=line[i];
      if(ft===1)v+=a; else if(ft===2)v+=bb; else if(ft===3)v+=(a+bb)>>1; else if(ft===4){const pa=Math.abs(bb-c),pb=Math.abs(a-c),pc=Math.abs(a+bb-2*c); v+= (pa<=pb&&pa<=pc)?a:(pb<=pc?bb:c);}
      cur[i]=v&255; } }
  return {w,h,ch,data:out};
}
const f=process.argv[2]; const im=readPNG(f);
const px=(x,y)=>{const o=(y*im.w+x)*im.ch; return [im.data[o],im.data[o+1],im.data[o+2]];};
console.log('size',im.w+'x'+im.h,'ch',im.ch);
// horizontal run-length distribution (nearest upscale -> runs of ~scale)
const runs={}; let same=0,tot=0;
for(let y=0;y<im.h;y+=7){ let i=0; while(i<im.w){ let j=i; const c=px(i,y);
    while(j<im.w){ const d=px(j,y); if(d[0]===c[0]&&d[1]===c[1]&&d[2]===c[2]) j++; else break; }
    const L=j-i; runs[L]=(runs[L]||0)+1; tot++; if(L>1) same++; i=j; } }
const top=Object.entries(runs).sort((a,b)=>b[1]-a[1]).slice(0,8);
console.log('run lengths (top):',JSON.stringify(top));
console.log('frac of sampled pixels inside a run>1:',(same/tot).toFixed(3));
// vertical run distribution
const vruns={};
for(let x=0;x<im.w;x+=11){ let i=0; while(i<im.h){ let j=i; const c=px(x,i);
    while(j<im.h){ const d=px(x,j); if(d[0]===c[0]&&d[1]===c[1]&&d[2]===c[2]) j++; else break; }
    const L=j-i; vruns[L]=(vruns[L]||0)+1; i=j; } }
console.log('vrun lengths (top):',JSON.stringify(Object.entries(vruns).sort((a,b)=>b[1]-a[1]).slice(0,6)));
// palette: most common colours
const cnt={};
for(let y=0;y<im.h;y+=3) for(let x=0;x<im.w;x+=3){ const c=px(x,y); const k=c.join(','); cnt[k]=(cnt[k]||0)+1; }
console.log('top colours:',JSON.stringify(Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,10)));
// distinct colours overall (blur detector: a blurred image has thousands)
const set=new Set(); for(let y=0;y<im.h;y++) for(let x=0;x<im.w;x++){ const c=px(x,y); set.add(c.join(',')); }
console.log('distinct colours:',set.size);
// region samples
const S=(x,y)=>px(x,y).join(',');
console.log('sky@top',S(im.w>>1,6),'sky@mid',S(im.w>>1,Math.round(im.h*0.35)));
console.log('bottom rows',[0.93,0.96,0.99].map(k=>S(20,Math.round(im.h*k))).join(' | '));
