for(let attempt=0;attempt<2;attempt++){
 try{
// Render the public preview variant in WebKit. Do not export the web font.
if(location.hostname!=='www.maoken.com'||!/^\d+$/.test(article))return null;
const base='https://img.maoken.com/webfont/'+article+'/';
const registry=globalThis.mkStyles??=new Map();
let name=registry.get(article);
if(!name){
 const response=await fetch(base+'info.json',{credentials:'omit'});
 if(!response.ok)throw Error('info '+response.status);
 const info=await response.json();
 const variant=info.default_variant||info.variants?.[0];
 if(!variant)throw Error('no variant');
 name=article+'-'+variant;
 const link=document.createElement('link');
 link.rel='stylesheet';link.href=base+'index.css';
 await new Promise((ok,no)=>{link.onload=()=>ok();link.onerror=()=>no(Error('style'));document.head.append(link)});
 if(registry.size>=24){
  const first=registry.keys().next().value;
  document.getElementById('mk-'+first)?.remove();registry.delete(first);
 }
 link.id='mk-'+article;registry.set(article,name);
}
const font='96px '+JSON.stringify(name);
const el=document.createElement('span');
el.style.font=font;
el.style.position='absolute';
el.textContent=words;
document.body.append(el);
try {
 let ok=false;
 for(const delay of [120,300,700,1400]){
  void el.offsetWidth;
  await new Promise(done=>setTimeout(done,delay));
  const faces=await document.fonts.load(font,words);
  if(faces.some(f=>f.status==='loaded')){ok=true;break}
 }
 if(!ok)throw Error('no glyphs');
}finally{el.remove()}
const canvas=document.createElement('canvas');
const ctx=canvas.getContext('2d');
ctx.font=font;
const m=ctx.measureText(words);
const left=Math.max(0,m.actualBoundingBoxLeft),right=Math.max(m.width,m.actualBoundingBoxRight);
const top=Math.max(80,m.actualBoundingBoxAscent),bottom=Math.max(15,m.actualBoundingBoxDescent);
canvas.width=Math.min(8192,Math.ceil(left+right)+12);canvas.height=Math.ceil(top+bottom)+12;
ctx.font=font;ctx.fillStyle=ink;ctx.fillText(words,left+6,top+6);
return canvas.toDataURL().split(',')[1];

 }catch(err){
  if(attempt)throw err;
  document.getElementById('mk-'+article)?.remove();
  globalThis.mkStyles?.delete(article);
  await new Promise(done=>setTimeout(done,450));
 }
}