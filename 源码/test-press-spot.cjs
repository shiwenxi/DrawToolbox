// Runs the actual distributable ExtendScript entry with an isolated mock of
// Photoshop. No Photoshop process, real document, channel, or file is touched.
const fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict')
const src=fs.readFileSync(process.env.PRESS_JS||__dirname+'/PressAdobe.js','utf8')
const PAYLOAD={ps:true,action:'channel',path:'mock-mask.png',channel:'W1',sourceID:'42',sourceW:1200,sourceH:800,pw:1200,ph:800}
function mock(opts={}){
 const stat={opens:0,duplicates:0,docCopies:0,pngSaves:0,closes:0,histories:0,rollbacks:0,confirms:0}
 const component='component',spot='spot',alpha='alpha'
 let doc,app,historySnapshot
 function values(w,h){return {width:{as:u=>w},height:{as:u=>h}}}
 function makeChannel(owner,name,kind=alpha,newlyImported=false){
  let n=name,k=kind
  return {
   get name(){return n},set name(v){n=v},
   get kind(){return k},set kind(v){if(newlyImported&&opts.failKind&&v===spot)throw Error('mock channel color mode failure');k=v},
   remove(){const i=owner.channels.indexOf(this);if(i>=0)owner.channels.splice(i,1)},
   duplicate(target){
    stat.duplicates++
    const imported=makeChannel(target,'Grey',alpha,true);target.channels.push(imported)
    if(opts.failDuplicate)throw Error('mock duplicate failure')
    return opts.noReturn?undefined:imported
   }
  }
 }
 function channels(owner,defs){
  const a=defs.map(d=>makeChannel(owner,d[0],d[1]))
  a.getByName=n=>{const ch=a.find(x=>x.name===n);if(!ch)throw Error('not found');return ch}
  a.add=()=>{const ch=makeChannel(owner,'Selection backup');a.push(ch);return ch}
  return a
 }
 function temp(w,h,kind){
  const o={id:999,...values(w,h),mode:'rgb',bitsPerChannel:8,close(){stat.closes++;app.activeDocument=doc},saveAs(){stat.pngSaves++}}
  o.channels=channels(o,[[kind,component]]);o.componentChannels=o.channels.slice()
  return o
 }
 const $={global:{}}
 doc={
  id:opts.missingID?undefined:opts.id??42,
  ...values(opts.width??1200,opts.height??800),
  activeChannels:[],
  duplicate(){stat.docCopies++;const o=temp(opts.width??1200,opts.height??800,'RGB');app.activeDocument=o;return o},
  selection:{
   get bounds(){if(!opts.selected)throw Error('no selection');return [0,0,1,1]},
   store(){if(opts.failStore)throw Error('mock selection store failure');stat.selectionStored=true},deselect(){stat.selectionDeselected=true},load(){stat.selectionRestored=true}
  },
  suspendHistory(name,code){stat.histories++;historySnapshot=this.channels.map(c=>[c.name,c.kind]);new Function('$',code)($)},
  get activeHistoryState(){return 'before'},
  set activeHistoryState(v){stat.rollbacks++;if(historySnapshot){this.channels=channels(this,historySnapshot);this.componentChannels=this.channels.filter(x=>x.kind===component)}}
 }
 const defs=[['RGB',component]]
 if(opts.prior)defs.push([opts.prior==='W2'?'W2':'W1',opts.nonspot?alpha:spot])
 doc.channels=channels(doc,defs);doc.componentChannels=doc.channels.filter(x=>x.kind===component);doc.activeChannels=doc.componentChannels
 app={documents:[doc],activeDocument:doc,preferences:{rulerUnits:'mm'},
  open(){stat.opens++;if(opts.failOpen)throw Error('mock open failure');const o=temp(opts.openW??1200,opts.openH??800,'Gray');app.activeDocument=o;return o}
 }
 const ctx={
  app,$,Units:{PIXELS:'px'},DocumentMode:{RGB:'rgb'},ChangeMode:{RGB:'rgb'},BitsPerChannelType:{EIGHT:8},
  ChannelType:{SPOTCOLOR:spot,COMPONENT:component},SaveOptions:{DONOTSAVECHANGES:0},Extension:{LOWERCASE:0},
  File:function(path){this.path=path},PNGSaveOptions:function(){},SolidColor:function(){this.rgb={}},
  ActionReference:function(){this.putProperty=()=>{};this.putEnumerated=()=>{}},
  stringIDToTypeID:s=>s,
  executeActionGet:()=>({getInteger(){if(!opts.amID)throw Error('AM unavailable');return app.activeDocument===doc?opts.amID:999}}),
  confirm(){stat.confirms++;return !opts.cancel}
 }
 function run(payload=PAYLOAD){
  return new Function(...Object.keys(ctx),'return '+src.replace('__PRESS__',JSON.stringify(payload)))(...Object.values(ctx))
 }
 return {doc,app,stat,run,names:()=>doc.channels.map(c=>c.name)}
}
function checkUnchanged(m,pattern,payload=PAYLOAD){
 assert.match(m.run(payload),pattern);assert.equal(m.stat.opens,0);assert.equal(m.stat.duplicates,0);assert.equal(m.stat.histories,0);assert.deepEqual(m.names(),['RGB']);assert.equal(m.app.preferences.rulerUnits,'mm')
}
test('真实脚本入口：捕获在临时副本之前记住原文档身份与精确整数像素',()=>{
 for(const opts of [{width:1199.999999999,height:800.00000001},{missingID:true,amID:42,width:1200.000001}]){
  const m=mock(opts)
  assert.equal(m.run({ps:true,action:'capture',path:'mock.png'}),'SOURCE:42:1200:800')
  assert.equal(m.stat.docCopies,1);assert.equal(m.stat.pngSaves,1);assert.equal(m.stat.closes,1)
  assert.equal(m.app.activeDocument,m.doc);assert.equal(m.app.preferences.rulerUnits,'mm')
 }
})
test('同 ID、UnitValue 浮点微误差：完整写入 W1 与 W2 并保留各 100% 不透明度',()=>{
 for(const channel of ['W1','W2'])for(const noReturn of [false,true]){
  const m=mock({width:1199.999999999,height:800.00000001,noReturn,selected:true})
  assert.equal(m.run({...PAYLOAD,channel}),'已生成专色通道 '+channel)
  assert.equal(m.stat.opens,1);assert.equal(m.stat.duplicates,1);assert.equal(m.stat.histories,1);assert.equal(m.stat.closes,1);assert.equal(m.stat.rollbacks,0)
  const ch=m.doc.channels.getByName(channel);assert.equal(ch.kind,'spot');assert.equal(ch.opacity,100);assert.equal(ch.color.rgb.hexValue,channel==='W1'?'33B2E0':'F551AC')
  assert.deepEqual(m.names(),['RGB',channel]);assert.equal(m.stat.selectionRestored,true);assert.equal(m.app.activeDocument,m.doc);assert.equal(m.app.preferences.rulerUnits,'mm')
 }
})
test('真正 1px 尺寸变化、非整数尺寸或非有限值、不同文档 ID 均拒绝，不开启历史/文件/通道',()=>{
 for(const w of [1199,1201])checkUnchanged(mock({width:w}),/当前画布尺寸.*不一致/)
 for(const w of [1199.99,1200.2,Infinity,NaN])checkUnchanged(mock({width:w}),/整数像素尺寸/)
 checkUnchanged(mock({id:43}),/文档已切换/)
 checkUnchanged(mock({id:42,amID:43}),/文档已切换/)
})
test('缺失或无效文档ID不能靠尺寸冒充，Action Manager 是安全后备',()=>{
 const m=mock({missingID:true});assert.match(m.run({ps:true,action:'capture',path:'mock.png'}),/无法读取 Photoshop 文档 ID/);assert.equal(m.stat.docCopies,0)
 checkUnchanged(mock({missingID:true}),/无法读取 Photoshop 文档 ID/)
 checkUnchanged(mock({id:0}),/无法读取 Photoshop 文档 ID/)
 checkUnchanged(mock(),/原稿文档 ID 无效/,{...PAYLOAD,sourceID:'undefined'})
 checkUnchanged(mock(),/原稿文档 ID 无效/,{...PAYLOAD,sourceID:null})
 const safe=mock({missingID:true,amID:42})
 assert.equal(safe.run(),'已生成专色通道 W1')
})
test('捕获原尺寸和PNG参数不一致，以及打开的PNG尺寸异常，都不能导入专色',()=>{
 checkUnchanged(mock(),/遮罩尺寸.*与原稿.*不一致/,{...PAYLOAD,pw:1199})
 checkUnchanged(mock(),/遮罩像素数据无效/,{...PAYLOAD,sourceW:1200.001})
 checkUnchanged(mock(),/遮罩像素数据无效/,{...PAYLOAD,pw:0})
 const m=mock({openW:1199});assert.match(m.run(),/打开的遮罩尺寸.*与原稿.*不一致/)
 assert.equal(m.stat.opens,1);assert.equal(m.stat.closes,1);assert.equal(m.stat.duplicates,0);assert.deepEqual(m.names(),['RGB'])
})
test('原有专色确认、取消及非专色保护，失败后原通道和选区得到恢复',()=>{
 let m=mock({prior:true,cancel:true})
 assert.equal(m.run(),'已取消，原通道未改动');assert.equal(m.stat.opens,0);assert.equal(m.stat.duplicates,0);assert.deepEqual(m.names(),['RGB','W1'])
 m=mock({prior:true,nonspot:true});assert.match(m.run(),/已被其他类型通道占用/);assert.equal(m.stat.opens,0);assert.deepEqual(m.names(),['RGB','W1'])
 m=mock({prior:true});assert.equal(m.run(),'已生成专色通道 W1');assert.equal(m.stat.confirms,1);assert.deepEqual(m.names(),['RGB','W1']);assert.equal(m.doc.channels[1].kind,'spot')
 for(const opt of [{failKind:true,selected:true},{failDuplicate:true},{failOpen:true},{failStore:true,selected:true}]){
  m=mock({prior:true,...opt});assert.match(m.run(),/操作未完成/);assert.deepEqual(m.names(),['RGB','W1']);assert.equal(m.doc.channels[1].kind,'spot');assert.equal(m.stat.rollbacks,1);assert.equal(m.app.activeDocument,m.doc)
  if(opt.selected&&!opt.failStore)assert.equal(m.stat.selectionRestored,true);if(opt.failStore)assert.equal(m.stat.selectionRestored,undefined)
 }
})
test('对比页 capture snapshot 不要求专色文档ID，保持既有行为',()=>{
 const m=mock({missingID:true});assert.match(m.run({ps:true,action:'snapshot',path:'mock.png'}),/^ART:/);assert.equal(m.stat.docCopies,1);assert.equal(m.stat.pngSaves,1);assert.equal(m.stat.closes,1)
})
