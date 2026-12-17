const test=require('node:test'),assert=require('node:assert/strict');
const engine=require('fs').readFileSync(__dirname+'/Engine.js','utf8');
function simulate(command,boxes=[[10,40,130,10]],text=false){
 const run=new Function('host','alert',engine.replace('__TOOL_REQUEST__',command));
 const groups=[],selected=[];
 let edits=0,undoName;
 const calls=[],labels=[],alerts=[],tiles=[],colors=[],texts=[];
 let copied,open=0,trash=0;
 const makeColor=(r,g,b)=>({RGBRed:r,RGBGreen:g,RGBBlue:b,ConvertToRGB(){},GetCopy(){return this}});
 const items=boxes.map(([l,t,r,b,props])=>({Type:1,...props,LeftX:l,TopY:t,RightX:r,BottomY:b,CreateSelection(){selected.splice(0,selected.length,this)},AddToSelection(){selected.push(this)},Fill:{Type:1,UniformColor:props?.testColor||makeColor(33,56,255),ApplyUniformFill(c){colors.push(c)}}}));
 const doc={Unit:1,BeginCommandGroup(name){undoName=name;open++;edits++},EndCommandGroup(){open--}};
 const layer={
 CreateArtisticText(x,y,str){const story={Text:str,Paste(){throw Error("unexpected clipboard read")},Copy(){copied=this.Text}};
 const s={Text:{Story:story},Rotate(d){this.rotation=d},Fill:{ApplyUniformFill(c){colors.push(c)}},Delete(){trash++},CreateSelection(){selected.splice(0,selected.length,this)},AddToSelection(){selected.push(this)}};
 texts.push(str);if(str.endsWith('mm'))labels.push(s);return s},
 CreateLineSegment(...line){calls.push(line);return {Outline:{Color:{CopyAssign(c){colors.push(c)}}},CreateSelection(){selected.splice(0,selected.length,this)},AddToSelection(){selected.push(this)}}},
 CreateRectangle(...rect){tiles.push(rect);return {Outline:{SetNoOutline(){}},Fill:{ApplyUniformFill(c){colors.push(c)}}}}
 };
 const host={Documents:{Count:1},get ActiveSelectionRange(){let a=selected.length?selected:items;return {Item:i=>a[i-1],Count:a.length,Group(){let g={items:a.slice()};groups.push(g);return g}}},ActiveDocument:doc,ActiveLayer:layer,CreateRGBColor:makeColor,CreateCMYKColor:(...cmyk)=>({cmyk})};
 run(host,m=>alerts.push(m));assert.equal(doc.Unit,1);assert.equal(open,0);
 if(edits)assert.deepEqual(selected,items);return {undoName,edits,groups,calls,labels,alerts,tiles,colors,texts,copied,trash}
}
const cmd='CDRBOX1:',rects=[[10,30,60,10],[70,90,180,45]];
test('整体宽高、间距和毫米精度',()=>{const r=simulate(cmd+'measure:total:wh:8:2:0:1E444D',rects);assert.deepEqual(r.alerts,[]);assert.equal(r.calls.length,14);assert.deepEqual(r.calls[2],[10,98,180,98]);assert.deepEqual(r.calls[9],[2,10,2,90]);assert.deepEqual(r.labels.map(l=>l.Text.Story.Text),['170.00 mm','80.00 mm']);assert.equal(r.labels[1].rotation,90)});
test('逐个对象，单方向',()=>{const r=simulate(cmd+'measure:each:h:10.5:1',rects);assert.deepEqual(r.labels.map(l=>l.Text.Story.Text),['20.0 mm','45.0 mm'])});
test('零尺寸方向跳过',()=>{assert.equal(simulate(cmd+'measure:each:wh:5:1',[[0,12,0,1]]).labels.length,1)});
test('回填多个对象',()=>{const r=simulate(cmd+'fill:AA00CC',rects);assert.equal(r.colors.length,2);assert.deepEqual(r.colors[0].cmyk,[17,100,0,20])});
test('色卡放到选区下方',()=>{const r=simulate(cmd+'swatches:FFFFFF:008066:223344',rects);assert.equal(r.tiles.length,3);assert.deepEqual(r.tiles[0],[10,2,32,-12])});
test('无效指令、无选区和非法色值拒绝执行',()=>{for(const c of ['alert(1)',cmd+'fill:ZZZZZZ',cmd+'__proto__',cmd+'measure:each:wh:-8:1']){const r=simulate(c);assert.equal(r.alerts.length,1);assert.equal(r.calls.length+r.colors.length,0)}assert.equal(simulate(cmd+'pick',[]).alerts.length,1)});
test('悬浮标尺默认参数，一次撤销组，无需剪贴板',()=>{
 const r=simulate(cmd+'measure:total:wh:8:1:0:18B9C6',[[5,56,125,11]]);
 assert.deepEqual(r.alerts,[]);assert.equal(r.edits,1);assert.equal(r.trash,0);
 assert.deepEqual(r.labels.map(l=>l.Text.Story.Text),['120.0 mm','45.0 mm']);
 assert.equal(r.groups[0].Name,'尺寸 120.0 × 45.0 mm');assert.equal(r.groups[0].items.length,16);
});
test('逐个标注时两个组，仍归入同一次撤销',()=>{
 const r=simulate(cmd+'measure:each:wh:8:2:12:18B9C6',rects);
 assert.equal(r.groups.length,2);assert.equal(r.edits,1);assert.equal(r.labels.length,4);
});
test('大画布、负坐标、毫米取整',()=>{
 const r=simulate(cmd+'measure:total:wh:8:1:0:18B9C6',[[-1000,2.115,1000,-2.115]]);
 assert.deepEqual(r.labels.map(l=>l.Text.Story.Text),['2000.0 mm','4.2 mm']);
});
test('超出数量限制时不改动',()=>{
 const r=simulate(cmd+'measure:total:wh:8:1:0:18B9C6',Array(301).fill(rects[0]));
 assert.equal(r.alerts.length,1);assert.equal(r.edits,0);
});

test('标注颜色应用于全部线段、箭头和尺寸文字',()=>{
 for(const hex of ['FF0000','000000','FFFFFF','A03E76']){
 const r=simulate(cmd+'measure:total:wh:8:1:0:'+hex);
 assert.equal(r.colors.length,16);
 const expected={FF0000:[0,100,100,0],'000000':[0,0,0,100],FFFFFF:[0,0,0,0],A03E76:[0,61,26,37]}[hex];for(const c of r.colors)assert.deepEqual(c.cmyk,expected);
 }
});

test('橙色标注的独立撤消编号、精度和色号',()=>{
  const r=simulate(cmd+'measure:total:wh:8:3:24:FF8A00:RABC12345',[[0,145.702,233.889,0]]);
  assert.deepEqual(r.alerts,[]);assert.equal(r.undoName,'绘图工具箱 RABC12345');
  assert.deepEqual(r.labels.map(l=>l.Text.Story.Text),['233.889 mm','145.702 mm']);
  assert.equal(r.colors.length,16);assert.ok(r.colors.every(c=>c.cmyk.join('/')==='0/46/100/0'));
});
test('填充与色卡不把执行编号当成颜色',()=>{
 assert.equal(simulate(cmd+'fill:0080FE:R12345678').colors.length,1);
 assert.equal(simulate(cmd+'swatches:001100:FF0000:R12345678').tiles.length,2);
});
test('工具箱无编号指令，黄色 48 pt 标尺和绿色填充',()=>{
 const r=simulate(cmd+'measure:total:wh:8:3:48:FFD600');
 assert.deepEqual(r.alerts,[]);
 assert.equal(r.colors.length,16);
 assert.ok(r.colors.every(c=>c.cmyk.join('/')==='0/16/100/0'));
 const f=simulate(cmd+'fill:3BE357');
 assert.deepEqual(f.alerts,[]);
 assert.equal(f.colors.length,1);
 assert.deepEqual(f.colors[0].cmyk,[74,0,62,11]);
});
const rr={Rectangle:{CornerType:0,RadiusUpperRight:10,RadiusUpperLeft:5,RadiusLowerRight:0,RadiusLowerLeft:7.2}};
const circle={Type:2,Ellipse:{Type:0,HRadius:30,VRadius:30}};
const radial=(kind,boxes)=>simulate(cmd+'radial:'+kind+':8:2:12:FF8A00',boxes);
test('R角引线落在圆弧上，跳过直角，按位置取各自半径',()=>{
 let r=radial('rad:all',[[0,50,100,0,rr]]);
 assert.deepEqual(r.alerts,[]);assert.deepEqual(r.groups.map(g=>g.Name),['R10.00 mm','R5.00 mm','R7.20 mm']);
 assert.ok(Math.abs(r.calls[0][0]-90-Math.SQRT1_2*10)<1e-8);
 assert.ok(Math.abs(r.calls[0][1]-40-Math.SQRT1_2*10)<1e-8);
 assert.equal(r.edits,1);assert.equal(radial('rad:ll',[[0,50,100,0,rr]]).groups[0].Name,'R7.20 mm');
});
test('正圆直径跨过圆心，两端在圆周，半径为直径的一半',()=>{
 const c=[-30,30,30,-30,circle],r=radial('dia:ur',[c,c]);
 assert.deepEqual(r.alerts,[]);assert.equal(r.groups.length,2);assert.equal(r.groups[0].Name,'Φ60.00 mm');
 let [x,y,X,Y]=r.calls[0];assert.ok(Math.abs(Math.hypot(x-X,y-Y)-60)<1e-7);assert.equal(x+X,0);assert.equal(y+Y,0);
 assert.ok(r.colors.every(c=>c.cmyk.join('/')==='0/46/100/0'));
 assert.equal(radial('rad:ur',[c]).groups[0].Name,'R30.00 mm');
});
test('不误标椭圆、弧、倒角、普通直角和转曲对象，混选时不产生部分标注',()=>{
 for(const p of [{Type:2,Ellipse:{Type:1,HRadius:30,VRadius:30}},{Type:2,Ellipse:{Type:0,HRadius:29,VRadius:30}},{Type:3},{Rectangle:{CornerType:2}}, {...rr,RotationAngle:45},rr]){
 const r=radial('rad:lr',[[0,60,60,0,circle],[0,60,60,0,p]]);assert.equal(r.edits,0);assert.equal(r.alerts.length,1);
 }
 assert.equal(radial('dia:ur',[[0,60,60,0,rr]]).edits,0);
});
// Mock Corel's parametric GetPointAt with actual cubic control points.
const bez=(a,b,c,d)=>({Type:1,GetPointAt(t){let u=1-t;let f=i=>a[i]*u*u*u+3*b[i]*t*u*u+3*c[i]*t*t*u+d[i]*t*t*t;return {x:f(0),y:f(1)}}});
const ln=(a,b)=>({Type:0,GetPointAt(t){return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t}}});
const K=4*(Math.sqrt(2)-1)/3;
const path=(s,Closed=true)=>({Type:3,Curve:{SubPaths:{Count:1,Item:()=>({Closed,Segments:{Count:s.length,Item:i=>s[i-1]}})}}});
const oval=(r,h)=>[bez([r,0],[r,K*h],[K*r,h],[0,h]),bez([0,h],[-K*r,h],[-r,K*h],[-r,0]),bez([-r,0],[-r,-K*h],[-K*r,-h],[0,-h]),bez([0,-h],[K*r,-h],[r,-K*h],[r,0])];
const rounded=[ln([5,0],[90,0]),bez([90,0],[90+10*K,0],[100,10-10*K],[100,10]),ln([100,10],[100,38]),bez([100,38],[100,38+12*K],[88+12*K,50],[88,50]),ln([88,50],[0,50]),ln([0,50],[0,5]),bez([0,5],[0,5-5*K],[5-5*K,0],[5,0])];
const wrap=(s,fn)=>({Type:s.Type,GetPointAt:t=>fn(t)});
const reverse=arr=>arr.slice().reverse().map(s=>wrap(s,t=>s.GetPointAt(1-t)));
const boxcurve=arr=>[0,50,100,0,path(arr)];
test('转曲正圆，顺逆两种方向，直径和半径',()=>{
 for(let a of [oval(30,30),reverse(oval(30,30))]){
 const c=[-30,30,30,-30,path(a)];
 assert.equal(radial('dia:ur',[c]).groups[0].Name,'Φ60.00 mm');
 assert.equal(radial('rad:all',[c]).groups[0].Name,'R30.00 mm');
 }
});
test('转曲的不同半径圆角，跳过直角，箭头落点一致',()=>{
 for(let a of [rounded,reverse(rounded)]){
 let c=boxcurve(a),r=radial('rad:all',[c]);
 assert.deepEqual(r.alerts,[]);assert.deepEqual(r.groups.map(g=>g.Name).sort(),['R10.00 mm','R12.00 mm','R5.00 mm']);
 let ur=radial('rad:ur',[c]);assert.equal(ur.groups.length,1);
 assert.ok(Math.abs(ur.calls[0][0]-88-12*Math.SQRT1_2)<1e-6);
 assert.ok(Math.abs(ur.calls[0][1]-38-12*Math.SQRT1_2)<1e-6);
 assert.equal(radial('rad:ul',[c]).edits,0);
 assert.equal(radial('dia:ur',[c]).edits,0);
 }
});
test('转曲后圆角跨闭合节点分成两段，只标一次',()=>{
 const s=rounded[3],a=[wrap(s,t=>s.GetPointAt(.5+.5*t)),...rounded.slice(4),...rounded.slice(0,3),wrap(s,t=>s.GetPointAt(.5*t))];
 const r=radial('rad:ur',[boxcurve(a)]);assert.deepEqual(r.groups.map(g=>g.Name),['R12.00 mm']);
});
test('转曲椭圆、旋转45度等宽高椭圆、开曲线、倒角均不标',()=>{
 let rot=oval(30,15).map(s=>wrap(s,t=>{let {x,y}=s.GetPointAt(t);return{x:(x-y)*Math.SQRT1_2,y:(x+y)*Math.SQRT1_2}}));
 for(let c of [[-30,15,30,-15,path(oval(30,15))],[-23.72,23.72,23.72,-23.72,path(rot)],[-30,30,30,-30,path(oval(30,30),false)],boxcurve([ln([0,0],[100,0]),ln([100,0],[100,40]),ln([100,40],[90,50]),ln([90,50],[0,50]),ln([0,50],[0,0])])]){
 for(let mode of ['rad:all','dia:ur'])assert.equal(radial(mode,[c]).edits,0);
 }
});
test('原生正圆与转曲正圆可以批量标直径，撤销仅一步',()=>{
 const r=radial('dia:ur',[[-30,30,30,-30,path(oval(30,30))],[0,60,60,0,circle]]);
 assert.equal(r.groups.length,2);assert.equal(r.edits,1);
});
test('CDR 2025 实测 32.6425 mm 圆角，中点 (23.0538,-9.5887)',()=>{
 const r=32.6425,c=(23.0538-r*.5)/.375;
 const a=[ln([0,60],[80,60]),bez([80,60],[80+c,60],[80+r,60-r+c],[80+r,60-r]),ln([80+r,60-r],[80+r,0]),ln([80+r,0],[0,0]),ln([0,0],[0,60])];
 const result=radial('rad:ur',[[0,60,80+r,0,path(a)]]);
 assert.equal(result.groups.length,1);assert.ok(result.groups[0].Name.startsWith('R32.64'));
});
test('2.9 旧版色号与新版 CMYK 命令一致，五个色块及单黑说明文字都为四色',()=>{
 const codes=['B84B8F','7E9C47','4882A8','B4498C','C25499'];
 const sw=simulate(cmd+'swatches:'+codes.join(':'));
 assert.deepEqual(sw.alerts,[]);assert.equal(sw.edits,1);assert.equal(sw.colors.length,10);
 assert.deepEqual(sw.colors[0].cmyk,[0,59,22,28]);
 const specs=codes.map((hex,i)=>{
   const ink=sw.colors[2*i].cmyk,[c,m,y,k]=ink;
   assert.deepEqual(sw.colors[2*i+1].cmyk,[0,0,0,100]);
   assert.equal(sw.texts[i],'C'+c+'  M'+m+'\rY'+y+'  K'+k);
   const spec='C'+c+'M'+m+'Y'+y+'K'+k;
   for(let v of [spec,hex])assert.deepEqual(simulate(cmd+'fill:'+v,rects).colors.map(x=>x.cmyk),[ink,ink]);
   return spec;
 });
 const newSw=simulate(cmd+'swatches:'+specs.join(':'));
 assert.deepEqual(newSw.colors,sw.colors);assert.deepEqual(newSw.texts,sw.texts);
});
test('CMYK 黑白、灰阶和三原色',()=>{
 for(let [h,v] of Object.entries({'000000':[0,0,0,100],FFFFFF:[0,0,0,0],'808080':[0,0,0,50],'00FFFF':[100,0,0,0],FF00FF:[0,100,0,0],FFFF00:[0,0,100,0]}))
  assert.deepEqual(simulate(cmd+'fill:'+h).colors[0].cmyk,v);
});
test('无效四色值不会修改选区或创建半组色卡',()=>{
 for(let h of ['C101M0Y0K0','C0M0Y0K-1','C0M0Y100','C0M0Y0K1000']){
  let r=simulate(cmd+'swatches:C1M2Y3K4:'+h);
  assert.equal(r.alerts.length,1);assert.equal(r.tiles.length,0);assert.equal(r.edits,0);
 }
});
test('全部 48 组内置配色，240 个色位逐个填充及整组插入 CMYK 数值一致',()=>{
 const fs=require('fs'),path=require('path');
 const src=fs.readFileSync(path.join(__dirname,'Library.inc'),'utf8');
 const rows=src.split('\n').filter(l=>l.startsWith('{"'));
 assert.equal(rows.length,48);
 const names=new Set(),groups=new Set();
 for(const row of rows){
  names.add(row.split('"')[1]);
  const inks=Array.from(row.matchAll(/\{(\d+),(\d+),(\d+),(\d+)\}/g),m=>m.slice(1).map(Number));
  assert.equal(inks.length,5);
  const specs=inks.map(([c,m,y,k])=>'C'+c+'M'+m+'Y'+y+'K'+k);
  assert.equal(new Set(specs).size,5);groups.add(specs.join(':'));
  const cards=simulate(cmd+'swatches:'+specs.join(':'));
  assert.deepEqual(cards.alerts,[]);assert.equal(cards.tiles.length,5);
  for(let i=0;i<5;i++){
   assert.deepEqual(simulate(cmd+'fill:'+specs[i]).colors[0].cmyk,inks[i]);
   assert.deepEqual(cards.colors[2*i].cmyk,inks[i]);
   assert.deepEqual(cards.colors[2*i+1].cmyk,[0,0,0,100]);
  }
 }
 assert.equal(names.size,48);assert.equal(groups.size,48);
 if(process.env.PALETTE_BIN){
  const out=require('child_process').execFileSync(process.env.PALETTE_BIN,['--check','--palettes'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  assert.deepEqual(out.split('\n').filter(l=>l.startsWith('C')),[...groups]);
 }
});
test('0/51/29/25 在宽高、R 角、直径、转曲、填充和色卡中保持原值',()=>{
 const code='C0M51Y29K25',v=[0,51,29,25];
 for(const [op,boxes] of [
 ['measure:each:wh:8:1:24:',rects],
 ['radial:rad:all:8:1:24:',[[0,50,100,0,rr]]],
 ['radial:rad:ur:8:1:24:',[boxcurve(rounded)]],
 ['radial:dia:ur:8:1:24:',[[0,60,60,0,circle]]],
 ['radial:dia:ur:8:1:24:',[[-30,30,30,-30,path(oval(30,30))]]],
 ['fill:',rects]]){
   let r=simulate(cmd+op+code,boxes);assert.deepEqual(r.alerts,[]);assert.ok(r.colors.length);
   for(const c of r.colors)assert.deepEqual(c.cmyk,v);
 }
 assert.deepEqual(simulate(cmd+'swatches:'+code+':C0M0Y0K100').colors[0].cmyk,v);
});
test('对象取色保留黑版，清理取色临时文字',()=>{
 const testColor={Type:2,GetCopy(){return this},CMYKCyan:0,CMYKMagenta:51,CMYKYellow:29,CMYKBlack:25};
 const r=simulate(cmd+'pick',[[0,50,100,0,{testColor}]]);
 assert.deepEqual(r.alerts,[]);assert.equal(r.copied,'0/51/29/25');assert.equal(r.trash,1);
});
test('无效标注四色数值不创建任何标注',()=>{
 for(const op of ['measure:each:wh:8:1:24:','radial:rad:all:8:1:24:']){
 const r=simulate(cmd+op+'C0M101Y0K0',[[0,50,100,0,rr]]);
 assert.equal(r.edits,0);assert.equal(r.alerts.length,1);
 }
});
test('组合轮廓按闭合面积绝对值标最外轮廓，忽略内孔、方向及开放路径',()=>{
 const sub=(s,Area,x,y,Width,Height,Closed=true)=>({...path(s,Closed).Curve.SubPaths.Item(1),Area,BoundingBox:{x,y,Width,Height}})
 const compound=(...ps)=>({Type:3,Curve:{SubPaths:{Count:ps.length,Item:i=>ps[i-1]}}})
 const hole=sub(oval(10,10),314,-10,-10,20,20)
 const outer=sub(reverse(oval(30,30)),-2828,-30,-30,60,60)
 const open=sub(oval(100,100),31416,-100,-100,200,200,false)
 for(const list of [[hole,outer,open],[open,outer,hole]]){
   const obj=[-100,100,100,-100,compound(...list)]
   assert.deepEqual(radial('dia:ur',[obj]).groups.map(g=>g.Name),['Φ60.00 mm'])
   assert.deepEqual(radial('rad:all',[obj]).groups.map(g=>g.Name),['R30.00 mm'])
 }
 const box=[0,50,100,0,compound(hole,sub(rounded,4800,0,0,100,50))]
 assert.deepEqual(radial('rad:ur',[box]).groups.map(g=>g.Name),['R12.00 mm'])
 assert.equal(radial('dia:ur',[box]).edits,0)
 assert.equal(radial('dia:ur',[[0,50,100,0,compound(open,open)]]).edits,0)
})
