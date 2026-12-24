const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
const bits=read('modules/barcode.js').split('function eanSettings')[0]
const curves=read('modules/curves.js').replace(/var anchors=parts.map.*\s+if\(anchors.every.*radius=anchor;/,"var anchors=[],ok=true;for(var ai=0;ai<parts.length;ai++){var ap=parts[ai].ps[0];anchors[ai]=norm(ap[0]-cx,ap[1]-cy);if(Math.abs(anchors[ai]-anchor)>=.0002)ok=false;}if(ok)radius=anchor;")
// ExtendScript miscompiles nested ternaries with unary minus in a loop.
const trace=read('modules/trace.js')
 .replace('var dist=distance(ref,closed?edges[i].a:i?edges[n-1].z:edges[0].a);', `var candidate=edges[0].a;
  if(closed)candidate=edges[i].a;
  else if(i)candidate=edges[n-1].z;
  var dist=distance(ref,candidate);`)
 .replace(/var rev=closed[^;]+;/, `var rev=dir===3;
 if(closed){
  if(dir===0)rev=area>0;
  if(dir===1)rev=area<0;
 }else{
  if(dir===3)rev=!start;
  else if(dir===2)rev=false;
  else rev=start!==0;
 }`)
 .replace(/var index=closed\?[^;]+;/, `var index=i;
  if(closed){
   index=start+i;
   if(rev)index=start-i-1;
   if(index<0)index+=n;
   if(index>=n)index-=n;
  }else if(rev)index=n-1-i;`)
if(!trace.includes('index=start-i-1'))throw Error('Missing Adobe traversal')
let output=read('adobe.in').replace('/*COMMON*/',()=>trace+'\n'+read('modules/trace-adobe.js')+'\n'+bits+'\n'+curves+'\n'+read('modules/external.js').slice(read('modules/external.js').indexOf('function unpackText')))
new Function(output);fs.writeFileSync('Adobe.js',output)
