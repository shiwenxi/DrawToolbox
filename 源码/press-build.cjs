const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
const plan=read('QRPaths.js')+'\n'+read('PressPlan.js'),color=read('modules/color.js').split('function processInk')[1].split("tool('fill'")[0]
// Reuse the selection scanners from 配色 → 统计, without starting another host action.
const ai=read('adobe.in'),cdr=read('modules/audit.js')
function section(src,start,end){
 const i=src.indexOf(start),j=src.indexOf(end,i+1)
 if(i<0||j<i)throw Error('Missing audit section '+start)
 return src.slice(i,j)
}
const corelColors=`function selectionColors(){
 var a=[],scope=0,active=doc.ActivePage;
 ${section(cdr,'var byKey=', '  if(scope===0)shapes')}
 shapes.forEach(function(s){walk(s,s,true,true)});
 if(rows.length>1000)fail('颜色超过 1000 种，请缩小选择范围');
 return rows.map(function(r){return [r.key,r.v,r.counts[0],r.counts[1]].join(',')}).join(';')
}`
const adobeColors=`function selectionColors(sel){
 var ps=o.ps,d=doc,page=[],a=['','',0,'scan','0'];
 function fail(msg){error(msg)}
 ${section(ai,'function list(', 'function box(')}
 ${section(ai,'function solid(', 'function cards(')}
 ${section(ai,'function audit()', 'function paperBounds(')}
 return audit().split(';').slice(7).join(';')
}`
let engine=read('Engine.in').replace('2.16 · macOS · Digit measurement','2.40 · macOS · Production').replace('/*MODULES*/',()=>plan+'\nfunction processInk'+color+'\n'+corelColors+'\n'+read('PressCorel.js')).replace('if(!auditing&&!range.Count','if(!auditing&&action.indexOf("CDRBOX1:press:")!==0&&!range.Count').replace('action.length>700','action.length>240000')
// When the mouse is released outside an annotation, skip the CDR command before changing document units.
engine=engine.replace("var action='__TOOL_REQUEST__';","").replace("if (!host.Documents.Count)", `var action='__TOOL_REQUEST__';
    if(action==='CDRBOX1:press:idle')return;
    if(action.indexOf('CDRBOX1:press:auto:')===0){
      if(!host.Documents.Count)return;
      range=host.ActiveSelectionRange;
      if(range.Count!==1||String(getShape(1).Name).indexOf('DB463.title.')!==0)return;
      action=action.replace(':press:auto:',':press:')
    }
    if (!host.Documents.Count)`)
const adobe=read('PressAdobe.in').replace('/*PLAN*/',()=>plan+'\n'+adobeColors+'\n'+read('LinkAdobe.inc.js'))
new Function('host','alert',engine);new Function(adobe)
new Function(read('Studio.html').split('<script>')[1].split('</script>')[0])
fs.writeFileSync('EnginePress.js',engine);fs.writeFileSync('PressAdobe.js',adobe)
