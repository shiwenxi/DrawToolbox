const test=require('node:test'),assert=require('node:assert/strict')
const engine=require('fs').readFileSync(__dirname+'/Engine.js','utf8')
const collection=a=>({Count:a.length,Item:i=>a[i-1]})
function ink(c=12,m=20,y=1,k=0){
 return {Type:2,CMYKCyan:c,CMYKMagenta:m,CMYKYellow:y,CMYKBlack:k,
 CopyAssign(b){Object.assign(this,b)},GetCopy(){return {...this,ConvertToCMYK(){this.Type=2}}}}
}
let id=0
function obj(color=ink()){
 return {StaticID:++id,Type:1,Layer:{Editable:true},Fill:{Type:1,UniformColor:color,ApplyUniformFill(c){this.UniformColor=c}},
 Outline:{Type:1,Color:ink()},CreateSelection(){this.selected=true},AddToSelection(){this.selected=true}}
}
function run(action,selection=[],pages=[selection]){
 let data,begin=0,end=0
 const list=pages.map((p,i)=>({Index:i+1,Shapes:collection(p)}))
 const doc={Name:'test',Unit:1,ActivePage:list[0],Pages:collection(list),BeginCommandGroup(){begin++},EndCommandGroup(){end++}}
 const host={Documents:{Count:1},ActiveDocument:doc,ActiveSelectionRange:collection(selection),CreateCMYKColor:ink,
 ActiveLayer:{CreateArtisticText(x,y,text){return {Text:{Story:{Copy(){data=text}}},Delete(){}}}}}
 new Function('host','alert',engine.replace('__TOOL_REQUEST__','CDRBOX1:audit:'+action))(host,e=>{throw Error(e)})
 assert.equal(begin,1);assert.equal(end,1);assert.equal(doc.Unit,1)
 return data.split(';')
}
test('未选中时按页统计，组递归，区分填充、轮廓和跳过项',()=>{
 const group={...obj(),Type:7,Shapes:collection([obj(),obj(),{Type:5}])}
 assert.deepEqual(run('1:scan:Q2',[],[[group]]).slice(3),['3','1','0','1','C12.20.1.0,12/20/1/0,2,2'])
 assert.equal(run('0:scan:Q1')[1],'empty')
})
test('操作匹配不依赖选择顺序，改色后阻止重复执行',()=>{
 const a=obj(),b=obj(),h=run('0:scan:Q1',[a,b])[2]
 const action='0:replace:Q2:'+h+':C12.20.1.0:1:C7M0Y0K0'
 assert.equal(run(action,[b,a])[2],'2');assert.equal(a.Outline.Color.CMYKCyan,12)
 assert.equal(run(action,[a,b])[1],'stale')
})
test('跨页只替换可编辑轮廓，保留锁定对象',()=>{
 const a=obj(),b=obj(),c=obj();c.Locked=true
 const pages=[[a],[b,c]],h=run('2:scan:Q3',[],pages)[2]
 assert.equal(run('2:replace:Q4:'+h+':C12.20.1.0:2:C81M0Y0K0',[],pages)[2],'2')
 assert.deepEqual([a,b,c].map(s=>s.Outline.Color.CMYKCyan),[81,81,12])
 assert.equal(b.Fill.UniformColor.CMYKCyan,12)
})
test('专色和 RGB 保持原色身份，禁止替换专色',()=>{
 const r=obj({...ink(),Type:5,RGBRed:23,RGBGreen:35,RGBBlue:49}),s=obj({...ink(),Type:25,IsSpot:true,PaletteID:1,SpotColorID:320,Tint:70})
 const d=run('0:scan:Q5',[r,s]);assert.equal(d[6],'3')
 assert.throws(()=>run('0:replace:Q6:'+d[2]+':S1.320.70:0:C0M0Y0K0',[r,s]),/只支持/)
 assert.equal(r.Fill.UniformColor.Type,5)
})
test('全部页面同色选择只选当前页的外层组',()=>{
 const a={...obj(),Type:7,Shapes:collection([obj(),obj()])},b=obj(),pages=[[a],[b]]
 const h=run('2:scan:Q10',[],pages)[2]
 assert.equal(run('2:select:Q11:'+h+':C12.20.1.0:0',[],pages)[2],'1')
 assert.ok(a.selected&&!b.selected)
})
function groundFixture(w,h){
 const objects=[],base={Name:'base',Printable:true,Activate(){this.active=true},CreateArtisticText(x,y,value){return {Delete(){},Text:{Story:{Copy(){data=value}}}}}}
 const layers=[base];let data
 const page={SizeWidth:w,SizeHeight:h,CenterX:150,CenterY:180,CreateLayer(name){
   const bg={Name:name,Editable:true,Printable:true,Visible:true,
   MoveBelow(l){assert.equal(l,base);this.placed=true},
   get Shapes(){return collection(objects)},
   CreateRectangle(...bounds){const r={Type:1,bounds,Outline:{SetNoOutline(){r.clear=true}},Fill:{ApplyUniformFill(c){r.ink=c}},Delete(){objects.splice(objects.indexOf(r),1)}};objects.push(r);return r}}
   layers.unshift(bg);return bg
 },get Layers(){return collection(layers)}}
 const doc={ActivePage:page,BeginCommandGroup(){},EndCommandGroup(){},Unit:1}
 const host={ActiveDocument:doc,ActiveSelectionRange:collection([]),Documents:{Count:1},ActiveLayer:base,CreateCMYKColor:ink}
 function render(color,lock=1){
  new Function('host','alert',require('fs').readFileSync(__dirname+'/EngineGround.js','utf8').replace('__TOOL_REQUEST__','CDRBOX1:audit:0:ground:Q7:'+color+':'+lock))(host,e=>{throw Error(e)})
  assert.equal(data,'DBSQ7;ground;'+w+';'+h+';'+lock);assert.ok(base.active&&layers[0].placed)
 }
 return {render,objects,layers}
}
test('空白画板底色按页中心和尺寸定位，无轮廓且自动锁定',()=>{
 const {render,objects}=groundFixture(2000,2000);render('C0M40Y20K0')
 const r=objects[0];assert.deepEqual(r.bounds,[-850,1180,1150,-820]);assert.ok(r.Locked&&r.clear);assert.equal(r.ink.CMYKMagenta,40)
})
test('长方形画板换色不重复创建，保留非工具箱对象',()=>{
 const {render,objects}=groundFixture(400,100);render('C0M40Y20K0');render('C52M8Y0K0')
 assert.equal(objects.length,1);assert.equal(objects[0].ink.CMYKCyan,52);assert.deepEqual(objects[0].bounds,[-50,230,350,130])
 objects[0].Name='art';assert.throws(()=>render('C0M0Y0K0'),/其他对象/);assert.equal(objects.length,1)
})
test('底色切换锁定状态时保持单个底色对象',()=>{
 const {render,objects}=groundFixture(320,240)
 for(const flag of [1,0,0,1]){
  render('C10M20Y30K0',flag)
  assert.equal(objects.length,1);assert.equal(objects[0].Locked,!!flag)
 }
})
