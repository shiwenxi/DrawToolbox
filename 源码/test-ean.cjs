const fs=require('fs'),assert=require('node:assert/strict'),test=require('node:test')
const engine=fs.readFileSync(__dirname+'/Engine.js','utf8')
const font=s=>Array.from(s,c=>c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')).join('')
const demo='6901234567892',args=(code=demo,d='24.5:22.85:3.63:2.31:1.5:2.5',f='Arial')=>[code,d,font(f)].join(':')
function draw(action,targets=[],broken=false){
 const shapes=[],alerts=[],groups=[];let selected=[],closed=0,opened=0,clip=''
 function shape(props){
  const item={...props,Outline:{SetNoOutline(){}},Fill:{ApplyUniformFill(c){item.color=c}},
   CreateSelection(){selected=[item]},AddToSelection(){selected.push(item)},Delete(){item.deleted=true},SetSize(w,h){item.SizeWidth=w;item.SizeHeight=h}}
  shapes.push(item);return item
 }
 const layer={CreateRectangle(l,t,r,b){return shape({l,t,r,b})},CreateArtisticText(x,y,str,a,b,face,size){
  if(broken)throw Error('模拟字体异常')
  const story={Text:str,Size:size,CharSpacing:20,Copy(){clip=str}}
  const t=shape({str,face,Text:{Story:story}})
  Object.defineProperties(t,{
    SizeHeight:{get(){return story.Size*3/11}},
    SizeWidth:{get(){return story.Size/11*(str.length*2+(str.length-1)*story.CharSpacing*.01)}}
  })
  t.SetSize=()=>{throw Error('禁止拉伸文字')}
  return t
 }}
 const doc={Unit:9,ActiveLayer:layer,ActivePage:{CenterX:50,CenterY:30},BeginCommandGroup(){opened++},EndCommandGroup(){closed++}}
 const host={ActiveLayer:layer,Documents:{Count:1},ActiveDocument:doc,CreateCMYKColor(...v){return v},get ActiveSelectionRange(){
  const list=selected.length?selected:targets
  return {Count:list.length,Item(i){return list[i-1]},Group(){
   let rect=list[0],g={Shapes:{Count:list.length,Item(i){return list[i-1]}},LeftX:rect.l,RightX:rect.r,TopY:rect.t,BottomY:rect.b,CreateSelection(){selected=[g]},Delete(){g.deleted=true}}
   groups.push(g);return g
  }}
 }}
 new Function('host','alert',engine.replace('__TOOL_REQUEST__','CDRBOX1:'+action))(host,s=>alerts.push(s))
 assert.equal(doc.Unit,9);assert.equal(opened,closed)
 return {groups,shapes,alerts,clip}
}
const near=(v,n)=>assert.ok(Math.abs(v-n)<.00001)
test('EAN13 空白页生成，30 条黑线、6 护栏、三段可编辑数字及 K100',()=>{
 let {groups,shapes,alerts}=draw('ean:new:'+args())
 assert.deepEqual(alerts,[]);assert.equal(groups[0].Shapes.Count,34)
 const [p,...items]=shapes
 near(p.r-p.l,37.29);near(p.t-p.b,28.5);near((p.l+p.r)/2,50)
 const bars=items.slice(0,30);assert.equal(bars.filter(b=>b.t-b.b>23).length,6)
 assert.ok(bars.every(b=>b.color.join()==='0,0,0,100'))
 assert.deepEqual(items.slice(30).map(t=>t.str),["6","901234","567892"])
 assert.deepEqual(p.color,[0,0,0,0])
})
test('EAN13 位数或校验错误不生成，外框太小不截字',()=>{
 for(const c of [args('6901234567893'),args('690123456789'),args('690123456789x'),args(demo,'20:21:4:3:2:5'),args(demo,'24:23:3:4:2:1')]){
  const r=draw('ean:new:'+c);assert.ok(r.alerts.length);assert.equal(r.shapes.length,0)
 }
})
test('EAN13 自定字体、长短、四边距及读取',()=>{
 const data=args(demo,'31:24:7:8:5:6','苹方 简')
 let r=draw('ean:new:'+data,[{LeftX:2,TopY:12,BottomY:7,RightX:9}])
 assert.deepEqual(r.alerts,[])
 let p=r.shapes[0],bars=r.shapes.slice(1,31)
 near(p.l,2);near(p.t,2);near(bars[0].l-p.l,7);near(p.r-bars.at(-1).r,8)
 near(p.t-bars[0].t,5);near(bars[0].b-p.b,6);near(bars[2].t-bars[2].b,24)
 assert.ok(r.shapes.slice(31).every(t=>t.face==='苹方 简'))
 assert.equal(draw('eanread',r.groups).clip,'EAN13:'+data)
})
test('EAN13 原位换码，拒绝普通对象，失败保留原件',()=>{
 const old=draw('ean:new:'+args()).groups[0]
 assert.ok(draw('ean:edit:'+args(),[{}]).alerts.length)
 const bad=draw('ean:edit:'+args(),[old],true);assert.ok(bad.alerts.length);assert.ok(bad.shapes.every(s=>s.deleted));assert.ok(!old.deleted)
 const edit=draw('ean:edit:'+args('4006381333931','32:25:6:4:3:2'),[old])
 assert.deepEqual(edit.alerts,[]);assert.ok(old.deleted)
 near(edit.groups[0].LeftX+edit.groups[0].RightX,100);near(edit.groups[0].TopY+edit.groups[0].BottomY,60)
})
module.exports={draw,args}
test('短组名与分段参数，避免长名被 CDR 清空',()=>{
 const values=args(demo,'20:18:4:2:2:2','OCR-B 10 BT');
 const r=draw('ean:new:'+values)
 assert.equal(r.groups[0].Name,'EAN13_'+demo)
 assert.ok(r.shapes.every(s=>(s.Name||'').length<=24))
 r.shapes.reverse()
 assert.equal(draw('eanread',r.groups).clip,'EAN13:'+values)
 r.groups[0].Name=''
 assert.equal(draw('eanread',r.groups).clip,'EAN13:'+values)
 r.shapes.at(-1).Name=''
 assert.ok(draw('ean:edit:'+values,r.groups).alerts.length)
 assert.ok(!r.groups[0].deleted)
})
test('保留旧版参数读取',()=>{
 const g=draw('ean:new:'+args()).groups[0]
 g.Name='EAN13:'+args()
 assert.equal(draw('eanread',[g]).clip,g.Name)
})
test('识别文字、分散数字、组、全角数字和多码冲突',()=>{
 function text(s,x=0){return {Type:6,Text:{Story:{Text:s}},LeftX:x,CreateSelection(){},AddToSelection(){}}}
 assert.equal(draw('eanscan',[text('６ ９０１２３４ ５６７８９２')]).clip,'DBSCAN:'+demo)
 assert.equal(draw('eanscan',[text('567892',9),text('6',1),text('901234',3)]).clip,'DBSCAN:'+demo)
 let group=draw('ean:new:'+args()).groups[0]
 assert.equal(draw('eanscan',[group]).clip,'DBSCAN:'+demo)
 assert.equal(draw('eanscan',[text(demo),text('4006381333931')]).clip,'DBSCAN:MULTI')
 let copied=false
 assert.equal(draw('eanscan',[{Type:5,Copy(){copied=true},CreateSelection(){}}]).clip,'')
 assert.ok(copied)
})
test('外部矢量按条纹解码，顺序打乱仍保留原件和实际模块宽',()=>{
 for(const code of [demo,'4006381333931']){
  const source=draw('ean:new:'+args(code)+':0.400000')
  const shapes=source.shapes.slice(0,31).reverse().map(v=>({Type:1,LeftX:v.l,RightX:v.r,TopY:v.t,BottomY:v.b,CreateSelection(){},AddToSelection(){}}))
  const read=draw('eanread',shapes)
  assert.equal(read.clip,'DBEXT:'+code+':24.500:22.850:3.630:2.310:1.500:2.500:NONE:0.400000:BOX')
  assert.ok(!shapes.some(s=>s.deleted))
  assert.ok(draw('ean:edit:'+args(),shapes).alerts.length)
 }
})
test('数字尺寸和字体可恢复，首位偏移及短条间距按毫米计算',()=>{
 const cfg=args(demo,'24.5:22.85:5.985:4.665:1.5:6')+':0.330000:3.200:1.600:0.600:2.800'
 const r=draw('ean:new:'+cfg),n=r.shapes[31]
 near(n.SizeWidth,3.2*2/3);near(n.SizeHeight,3.2)
 near(r.shapes[1].l-n.CenterX,2.8);near(r.shapes[3].b-n.CenterY-n.SizeHeight/2,.6)
 assert.equal(draw('eanread',r.groups).clip,'EAN13:'+cfg)
 assert.ok(draw('ean:new:'+cfg.replace('2.800','9.800')).alerts.length)
 assert.ok(draw('ean:new:'+cfg.replace('1.600','5.600')).alerts.length)
})
test('缩放 150% 后读取并换号，三段文字保留实测尺寸位置',()=>{
 const cfg=args(demo,'20:18:4:2:2:2')+':0.33:2.75:1.6:0.33:2'
 const original=draw('ean:new:'+cfg),g=original.groups[0]
 function resize(v,l,t,r,b){
  Object.assign(v,{LeftX:l*1.5,TopY:t*1.5,RightX:r*1.5,BottomY:b*1.5})
 }
 g.Type=7;resize(g,g.LeftX,g.TopY,g.RightX,g.BottomY)
 for(let v of original.shapes){
  if(v.str){v.Type=6;v.Text.Story.Font=v.face;
   resize(v,v.CenterX-v.SizeWidth/2,v.CenterY+v.SizeHeight/2,v.CenterX+v.SizeWidth/2,v.CenterY-v.SizeHeight/2)
  }else{v.Type=1;resize(v,v.l,v.t,v.r,v.b)}
 }
 const data=draw('eanread',[g]).clip.split(':')
 assert.deepEqual(data.slice(2,8),['30.000','27.000','6.000','3.000','3.000','3.000'])
 // The second numeric field is the centre pitch, not the width of the first digit.
 const pitch=((original.shapes[32].SizeWidth-original.shapes[31].SizeWidth)*1.5/5).toFixed(3)
 assert.deepEqual(data.slice(9,14),['0.495000','4.125',pitch,'0.495','3.000'])
 assert.match(data[14],/^B[A-F0-9]{90}$/)
 const updated=draw('ean:edit:4006381333931:'+data.slice(2).join(':'),[g])
 assert.deepEqual(updated.alerts,[])
 assert.deepEqual(updated.shapes.slice(31).map(t=>t.str),['4','006381','333931'])
 for(const [i,t] of updated.shapes.slice(31).entries()){
   near(t.SizeHeight,4.125);near(t.SizeWidth,original.shapes[i+31].SizeWidth*1.5)
   if(i)assert.equal(t.Text.Story.CharSpacing,original.shapes[i+31].Text.Story.CharSpacing)
 }
})

test('单独调字距只改变两组文字的 tracking，首位及字号不变',()=>{
 const make=p=>draw('ean:new:'+args()+':0.33:2.75:'+p+':0.33:0:A')
 const a=make(2.1),b=make(2.4)
 assert.deepEqual([a.alerts,b.alerts],[[],[]])
 near(a.shapes[31].SizeWidth,b.shapes[31].SizeWidth)
 for(const i of [32,33]){
   near(a.shapes[i].Text.Story.Size,b.shapes[i].Text.Story.Size)
   assert.ok(a.shapes[i].Text.Story.CharSpacing<b.shapes[i].Text.Story.CharSpacing)
   assert.ok(Math.abs(b.shapes[i].SizeWidth-a.shapes[i].SizeWidth-1.5)<.05)
 }
})
test('转曲数字合并内孔，读取字高和两组中心间距',()=>{
 const src=draw('ean:new:'+args(demo,'20:18:4:2:2:2')+':0.330000:1.800:1.920:0.330:2:A')
 const raw=src.shapes.slice(0,31).map(v=>({Type:1,LeftX:v.l,RightX:v.r,TopY:v.t,BottomY:v.b,CreateSelection(){},AddToSelection(){}}))
 const paths=[],first=raw[1].LeftX,baseline=raw[1].TopY-18-.33
 for(let i=0;i<13;i++){
  const mid=first+(i?(i<=6?24:71)*.33+((i-1)%6-2.5)*1.92:-2)
  for(const margin of [0,.2])paths.push({Closed:true,BoundingBox:{x:mid-.55+margin,y:baseline-1.8+margin,Width:1.1-2*margin,Height:1.8-2*margin}})
 }
 raw.push({Type:3,Curve:{SubPaths:{Count:paths.length,Item(i){return paths[i-1]}}},LeftX:first-3,RightX:first+30,TopY:baseline,BottomY:baseline-1.8,CreateSelection(){},AddToSelection(){}})
 const s=draw('eanread',raw).clip.split(':')
 assert.deepEqual(s.slice(11,15),['1.800','1.920','0.330','2.000'])
 assert.match(s[15],/^B[A-F0-9]{90}$/)
})
