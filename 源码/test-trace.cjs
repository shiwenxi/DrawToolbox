const fs=require('fs'),assert=require('node:assert/strict'),test=require('node:test');
const plan=Function('fail',fs.readFileSync('modules/trace.js','utf8')+';return tracePlan')(m=>{throw Error(m)})
function line(a,b){return {line:true,at:t=>t?b:a}}
const parts=[line([0,0],[0,90]),{at:t=>[10-10*Math.cos(t*Math.PI/2),90+10*Math.sin(t*Math.PI/2)]},line([10,100],[100,100]),line([100,100],[100,0]),line([100,0],[0,0])]
const run=(parts,op='path',start=0,dir=0,closed=true)=>plan([{parts,closed}],[op,start,dir,8,3,12])
test('R10',()=>{let p=run(parts);assert.equal(p.name,'395.708 mm');assert.deepEqual(p.ordered.map(x=>+x.len.toFixed(3)),[90,15.708,90,100,100]);assert.ok(Math.abs(p.ordered[1].r-10)<1e-8)})
test('reverse and start',()=>{assert.equal(run(parts,'path',0,1).ordered[0].len,100);assert.equal(run(parts,'path',2).ordered[0].len,100)})
test('open',()=>assert.equal(run(parts.slice(0,2),'path',0,0,false).name,'105.708 mm'))
test('angle',()=>{assert.equal(run([parts[3],parts[4]],'angle').name,'90.000°');assert.throws(()=>run([parts[0],parts[3]],'angle'));assert.equal(run([line([0,0],[1,0]),line([0,0],[1,1])],'angle',2).name,'135.000°')})
test('CDR engine',()=>{let labels=[],shape={Type:3,Curve:{SubPaths:{Count:1,Item:()=>({Closed:true,Segments:{Count:5,Item:i=>({Type:i===2?1:0,GetPointAt(t){let [x,y]=parts[i-1].at(t);return{x,y}}})}})}},CreateSelection(){}},item=()=>({CreateSelection(){},AddToSelection(){},Outline:{Color:{CopyAssign(){}}},Fill:{ApplyUniformFill(){}}}),host={Documents:{Count:1},ActiveSelectionRange:{Count:1,Item:()=>shape},ActiveDocument:{BeginCommandGroup(){},EndCommandGroup(){},ActiveLayer:{CreateLineSegment:item,CreateArtisticText(x,y,s){labels.push(s);return item()}}},CreateCMYKColor:()=>({})}
host.ActiveLayer=host.ActiveDocument.ActiveLayer;for(let native of [false,true]){if(native)Object.assign(shape,{Type:1,LeftX:0,RightX:100,TopY:100,BottomY:0,Rectangle:{CornerType:0,RadiusUpperLeft:10,RadiusUpperRight:0,RadiusLowerLeft:0,RadiusLowerRight:0}});Function('host','alert',fs.readFileSync('EngineTrace.js','utf8').replace('__TOOL_REQUEST__','CDRBOX1:trace:path:0:0:8:3:12:C0M0Y0K100'))(host,assert.fail);assert.equal(labels.pop(),'L = 395.708 mm')}})
test('total only, no extra lines',()=>{const v=run(parts,'total');assert.equal(v.lines.length,0);assert.deepEqual(v.labels.map(x=>x[0]),['L = 395.708 mm'])})
test('one corner and adjacent straights',()=>{assert.deepEqual(run(parts,'arcs').labels.map(x=>x[0]),['90.000','S = 15.708','90.000'])})
test('shared straight marked only once',()=>{
 const two=[parts[0],parts[1],line([10,100],[90,100]),{at:t=>[90+10*Math.sin(t*Math.PI/2),90+10*Math.cos(t*Math.PI/2)]},line([100,90],[100,0]),parts[4]]
 const v=run(two,'arcs');assert.deepEqual(v.labels.map(x=>x[0]),['90.000','S = 15.708','80.000','S = 15.708','90.000'])
})
test('no corner or partial open path',()=>{assert.throws(()=>run([parts[3]],'arcs'));assert.equal(run(parts.slice(0,2),'arcs',0,0,false).labels.length,2)})
test('angle sides with a common endpoint',()=>{
 const v=21.037*Math.PI/180,p=[line([0,0],[0,-60]),line([0,0],[60*Math.sin(v),60*Math.cos(v)])]
 for(const pair of [p,p.slice().reverse()]){
 const small=run(pair,'angle',0),large=run(pair,'angle',3),supp=run(pair,'angle',4)
 assert.equal(small.name,'158.963°');assert.equal(large.name,'201.037°');assert.equal(supp.name,'21.037°')
 assert.ok(small.labels[0][1]>0&&large.labels[0][1]<0)
 }
})
const theta=68.963*Math.PI/180,tip=[50*Math.cos(theta),50*Math.sin(theta)],o=[0,0],base=line([-80,0],[80,0]),branch=line(o,tip)
function choose(p,k,key){return plan([{parts:p,closed:false}],['angle',k,0,5,3,12,'C0M0Y0K100',key])}
test('T excludes straight and reflex sectors',()=>{
 let p=[base,branch];assert.equal(choose(p,6).name,'68.963°');assert.equal(choose(p,7).name,'111.037°')
 let key=choose(p,5).preview.split(':')[1];assert.ok(choose(p,11,key).labels[0][1]<0)
 assert.throws(()=>choose([base,line(o,[5,8])],11,key))
})
test('X allows all four sectors',()=>{
 let p=[base,line([-tip[0],-tip[1]],tip)],key=choose(p,5).preview.split(':')[1]
 assert.deepEqual([10,11,12,13].map(i=>choose(p,i,key).name),['68.963°','111.037°','68.963°','111.037°'])
})
test('V allows reflex angle',()=>{
 let p=[line(o,[0,-50]),branch];assert.equal(choose(p,6).name,'158.963°');assert.equal(choose(p,7).name,'201.037°')
})
