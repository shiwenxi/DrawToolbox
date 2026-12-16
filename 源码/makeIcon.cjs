// Generate a self-contained icon without web assets.
const z=require('zlib'),fs=require('fs');
function num(n){const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
function chunk(s,b){let h=Buffer.concat([Buffer.from(s),b]);return Buffer.concat([num(b.length),h,num(z.crc32(h))])}
function img(n){
 const buf=Buffer.alloc((n*4+1)*n);
 function rect(x,y,w,h,r){return Math.hypot(Math.max(0,Math.abs(x)-w/2+r),Math.max(0,Math.abs(y)-h/2+r))<=r}
 function pix(x,y){
 if(!rect(x-50,y-50,83,83,18))return [0,0,0,0];
 let c=[51-y*.32,63-y*.33,70-y*.32,255],u=(x-y)*.7071+4,v=(x+y-93)*.7071;
 if(rect(u,v,64,19,4)){c=[128-v*2,224-v,191-v*2,255];for(let i=-24;i<=24;i+=6){if(Math.abs(u-i)<.85&&v<((i%12)?-4.7:-1.3))c=[21,52,50,255]}}
 if(Math.hypot(x-68,y-66)<11)c=[255,183,103,255];
 if(Math.hypot(x-54,y-71)<8)c=[118,153,247,255];return c
 }
 let k=n<256?4:2;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){let out=[0,0,0,0];for(let y=0;y<k;y++)for(let x=0;x<k;x++){let p=pix((i+(x+.5)/k)*100/n,(j+(y+.5)/k)*100/n);for(let q=0;q<4;q++)out[q]+=p[q]}let off=(4*n+1)*j+1+4*i;for(let q=0;q<4;q++)buf[off+q]=Math.round(out[q]/(q===3?k*k:out[3]/255||1))}
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([num(n),num(n),Buffer.from([8,6,0,0,0])])),chunk('IDAT',z.deflateSync(buf)),chunk('IEND',Buffer.alloc(0))])
}
const ic=Buffer.concat(['icp4','icp5','icp6','ic07','ic08','ic09','ic10'].map((t,i)=>{const png=img(16<<i);return Buffer.concat([Buffer.from(t),num(png.length+8),png])}));
fs.writeFileSync('Toolbox.icns',Buffer.concat([Buffer.from('icns'),num(ic.length+8),ic]));
