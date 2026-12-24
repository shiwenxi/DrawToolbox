const fs=require('node:fs'), assert=require('node:assert/strict'),test=require('node:test')
const read=p=>fs.readFileSync(__dirname+'/'+p,'utf8')
const plan=new Function(read('PressPlan.js')+';return pressPlan')()
const mark={action:'mark',pt:12,pad:2,stroke:.3,lead:10,dir:'自动',dash:'实线',group:'合并标注',tip:'箭头',label:'烫金',color:'#cc3344',id:'tmp'}
const box=[[20,10,60,25],[62,30,80,41]]
for(let dir of ['左侧','右侧','上方','下方','自动'])test('工艺引线 · '+dir,()=>{
 for(let group of ['合并标注','分别标注']){
  const p=plan({...mark,dir,group},100,120,box);assert.equal(p.filter(a=>a[0]==='T').length,group==='合并标注'?1:2)
  assert.equal(p.filter(a=>a[0]==='L').length,14)
  assert.ok(p.every(a=>a.slice(1,4).every(Number.isFinite)))
 }
})
test('信息栏以整张画板为基准，四个方向均保留间距',()=>{
 for(let [side,x,y] of [['上方',0,-35],['下方',0,85],['左侧',-45,0],['右侧',105,0]]){
 let p=plan({action:'create',ops:[['L',0,0,40,30,.5]],side,W:40,H:30,gap:5},100,80,[])
 assert.deepEqual(p,[['L',x,y,x+40,y+30,.5]])
 }
})
test('CDR 模拟对象 · 选区标注、无选区确认单及清除独立层',()=>{
 let layers=[],texts=[],errors=[],commands=0
 let picked=[]
 const origin={LeftX:10,RightX:22,BottomY:50,TopY:80,CreateSelection(){picked=[origin];range.Count=1}}
 const range={Count:1,Item:i=>picked[i-1]||origin,Group(){
  const members=picked.slice(),group=members[0].makeGroup()
  members.forEach(m=>m.Delete());group.members=members;group.Type=7;group.Shapes={Count:members.length,Item:i=>members[i-1]};return group
 }}
 const page={SizeWidth:100,SizeHeight:100,CenterX:50,CenterY:50,Layers:{get Count(){return layers.length},Item:i=>layers[i-1]},CreateLayer(Name){let objects=[]
 function item(x,y,r,b){
  let obj={LeftX:x,TopY:y,RightX:r,BottomY:b,Fill:{ApplyUniformFill(){},ApplyNoFill(){}},Outline:{SetNoOutline(){},Color:{CopyAssign(){}}},SetSize(w,h){this.w=w;this.h=h},OrderToBack(){this.back=true},Delete(){objects.splice(objects.indexOf(this),1)}}
  obj.CreateSelection=()=>{picked=[obj];range.Count=1}
  obj.AddToSelection=()=>{picked.push(obj);range.Count=picked.length}
  obj.makeGroup=()=>item(0,0,0,0)
  objects.push(obj);return obj
 }
 let layer={Name,objects,Activate(){},Paste(){item(0,0,1,1).Type=5},Shapes:{get Count(){return objects.length},Item:i=>objects[i-1]},CreateRectangle:item,CreateLineSegment:item,CreateArtisticText(x,y,msg){texts.push(msg);return item(x,y+3,x+5,y)},Delete(){layers.splice(layers.indexOf(this),1)}};layers.push(layer);return layer}}
 const doc={ActiveLayer:{Activate(){}},ActiveSelectionRange:range,Unit:2,ActivePage:page,BeginCommandGroup(){commands++},EndCommandGroup(){commands--}}
 function send(o){let hex=JSON.stringify(o).split('').map(c=>c.charCodeAt(0).toString(16).padStart(4,'0')).join('').toUpperCase()
 new Function('host','alert',read('EnginePress.js').replace('__TOOL_REQUEST__','CDRBOX1:press:'+hex))({Documents:{Count:1},ActiveDocument:doc,ActiveSelectionRange:range,CreateCMYKColor:()=>({})},msg=>errors.push(msg))
 assert.deepEqual(errors,[]);assert.equal(commands,0);assert.equal(doc.Unit,2)}
 send(mark)
 assert.equal(layers[0].objects.filter(z=>z.Name.startsWith('DB463.frame')).length,1)
 const wire=()=>layers[0].objects.find(z=>z.Name.startsWith('DB463.line.'))
 assert.equal(layers[0].objects.length,3);assert.equal(wire().members.length,3)
 let caption=layers[0].objects.find(z=>z.Name.startsWith('DB463.title'));caption.LeftX=90;caption.RightX=96
 send({...mark,action:'relink'});assert.equal(layers[0].objects.filter(z=>z.Name.startsWith('DB463.line')).length,1)
 assert.equal(wire().members.length,3)
 wire().Delete();send({...mark,action:'relink'})
 assert.equal(layers[0].objects.length,2);assert.equal(wire(),undefined)
 range.Count=0
 const data={...mark,side:'下方',W:100,H:40,gap:4,ops:[['I',1,2,13,17],['T',5,6,4,'客户签字：',0]]}
 send({...data,action:'create'})
 const art=()=>{
  assert.equal(layers[1].objects.length,1)
  const g=layers[1].objects[0]
  assert.equal(g.Name,'印前确认单');assert.equal(g.members.length,3)
  return g.members
 }
 const paper=()=>art().find(o=>o.Name==='DB463.paper')
 assert.ok(paper().back);assert.equal(art()[0].w,13)
 paper().LeftX=45;paper().TopY=66
 send({...data,action:'update',side:'左侧'})
 assert.equal(paper().LeftX,45);assert.equal(paper().TopY,66)
 for(let action of ['remove','clearMarks'])send({...data,action})
 assert.equal(layers.length,0);assert.deepEqual(texts,['烫金','客户签字：','客户签字：'])
})

test('选中对象四向定位和多对象外框',()=>{
 for(let [side,x,y] of [['上方',20,-25],['下方',20,46],['左侧',-25,10],['右侧',85,10]]){
 const o={action:'create',ops:[['L',0,0,40,30,.4]],side,W:40,H:30,gap:5}
 assert.deepEqual(plan(o,1000,800,box)[0].slice(1,3),[x,y])
 }
})
test('文字跨边移动后重算引线两端',()=>{
 const link=new Function(read('PressPlan.js')+';return pressLink')()
 for(let [x,y] of [[-40,0],[40,0],[0,50],[0,-50],[50,50],[-50,-50]]){
 let [[a,b]]=link([-10,-10,10,10],[x-4,y-4,x+4,y+4],1,3)
 assert.equal(Math.max(...a.map(Math.abs)),10)
 assert.equal(Math.max(Math.abs(b[0]-x),Math.abs(b[1]-y)),4)
 }
})
