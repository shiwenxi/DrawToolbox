// DRAWBAR 2.29 · macOS · Production
// CorelDRAW 2025 / macOS · 工具箱脚本运行时
(function () {
  var doc, layer, range, shapes = [], started = false, temp = null, oldUnit;
  var tools = {};
  function tool(id, fn) { if(Object.prototype.hasOwnProperty.call(tools,id))fail('功能名称重复 '+id);tools[id] = fn; }
  function fail(msg) { throw new Error(msg); }
  function begin() {
    if (!started) { doc.BeginCommandGroup('绘图工具箱'+receipt); started = true; }
  }
  function getShape(i) {
    try { return range.Item(i); } catch (e) { return range.Shapes.Item(i); }
  }
  function bounds(s) {
    var b = {l:s.LeftX, r:s.RightX, t:s.TopY, b:s.BottomY};
    if (![b.l,b.r,b.t,b.b].every(function (v) {return typeof v === 'number' && isFinite(v);})) fail('无法读取外框，请先用选择工具选取对象。');
    return b;
  }
  function allBounds(list) {
    var b = bounds(list[0]);
    for (var i=1;i<list.length;i++) {
      var p=bounds(list[i]); b.l=Math.min(b.l,p.l); b.r=Math.max(b.r,p.r); b.t=Math.max(b.t,p.t); b.b=Math.min(b.b,p.b);
    }
    return b;
  }
  function cleanup() { if(temp) {temp.Delete();temp=null;} }
  function makeTemp(str) {begin();temp=layer.CreateArtisticText(0,0,str);return temp.Text.Story;}
  // Millimetres, origin at top left. The same drawing instructions feed all three hosts.
function pressPlan(o,w,h,boxes){
 var p=[],i,j,pt=25.4/72,sz=o.pt*pt,stroke=o.stroke;
 function L(x,y,X,Y,b){p.push(['L',x,y,X,Y,b||stroke]);}
 function segment(x,y,X,Y){
  if(o.dash!=='虚线')return L(x,y,X,Y);
  var n=Math.min(90,Math.max(1,Math.round((Math.abs(x-X)+Math.abs(y-Y))/Math.max(2,stroke*8))));
  for(var k=0;k<n;k++)L(x+(X-x)*k/n,y+(Y-y)*k/n,x+(X-x)*(k+.62)/n,y+(Y-y)*(k+.62)/n);
 }
 if(o.action!=='mark'){
  var x=o.side==='右侧'?w+o.gap:(o.side==='左侧'?-o.W-o.gap:0),y=o.side==='上方'?-o.H-o.gap:(o.side==='下方'?h+o.gap:0);
  for(i=0;i<o.ops.length;i++){var a=o.ops[i].slice();a[1]+=x;a[2]+=y;if(a[0]==='L'){a[3]+=x;a[4]+=y}p.push(a)}
  return p
 }
 if(!boxes.length||boxes.length>100)throw Error('请选中 1 至 100 个对象');
 var l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(i=0;i<boxes.length;i++){var v=boxes[i];l=Math.min(l,v[0]);t=Math.min(t,v[1]);r=Math.max(r,v[2]);b=Math.max(b,v[3])}
 var together=o.group==='合并标注'&&boxes.length>1;
 var auto=o.dir==='自动',dir=auto?(l>w-r?'左侧':'右侧'):o.dir,vert=dir==='上方'||dir==='下方',neg=dir==='左侧'||dir==='上方',sign=neg?-1:1,tw=sz*o.label.length,prev=-Infinity;
 boxes=boxes.slice().sort(function(a,b){return a[vert?0:1]-b[vert?0:1]});
 var joinX=neg?l-o.pad-o.lead:r+o.pad+o.lead,joinY=neg?t-o.pad-o.lead:b+o.pad+o.lead;
 for(i=0;i<boxes.length;i++){
  var z=boxes[i],x1=z[0]-o.pad,y1=z[1]-o.pad,x2=z[2]+o.pad,y2=z[3]+o.pad;
  segment(x1,y1,x2,y1);segment(x2,y1,x2,y2);segment(x2,y2,x1,y2);segment(x1,y2,x1,y1);
  var X=vert ? (x1+x2)/2 : (neg ? x1 : x2);var Y=vert ? (neg ? y1 : y2) : (y1+y2)/2;
  var u=vert?Math.max(prev+tw+3,X):X+sign*o.lead,V=vert?Y+sign*o.lead:Math.max(prev+sz*1.65,Y);
  if(together){u=vert?(l+r)/2:joinX;V=vert?joinY:(t+b)/2}
  if(auto&&o.ps){u=Math.max(tw+1,Math.min(w-tw-1,u));V=Math.min(h-sz,Math.max(sz,V))}
  prev=vert?u:V;
  L(X,Y,u,V);var tx=vert?u-tw/2:(neg?u-tw-1:u+1),ty=vert?V+(neg?-1:sz+1):V+sz*.35;
  if(!together||i===0)p.push(['T',tx,ty,sz,o.label,0]);
  var a0=Math.atan2(V-Y,u-X),R=Math.min(o.lead/3,sz*.58);
  if(o.tip==='箭头')for(j=-1;j<=1;j+=2)L(X,Y,X+Math.cos(a0+j*.42)*R,Y+Math.sin(a0+j*.42)*R);
  if(o.tip==='圆点')for(j=0;j<12;j++)L(X+R*.26*Math.cos(j*.524),Y+R*.26*Math.sin(j*.524),X+R*.26*Math.cos((j+1)*.524),Y+R*.26*Math.sin((j+1)*.524),R*.55)
 }
 return p
}

function processInk(code){
  var parts=/^C(\d{1,3})M(\d{1,3})Y(\d{1,3})K(\d{1,3})$/.exec(code),v;
  if(parts)v=parts.slice(1).map(Number);
  else if(/^[A-F0-9]{6}$/.test(code)){
    var r=parseInt(code.slice(0,2),16),g=parseInt(code.slice(2,4),16),b=parseInt(code.slice(4),16),hi=Math.max(r,g,b);
    function ink(n){return hi?Math.round((hi-n)*100/hi):0;}
    v=[ink(r),ink(g),ink(b),Math.round((255-hi)*100/255)];
  }
  if(!v||v.some(function(x){return !isFinite(x)||x<0||x>100;}))fail('CMYK 四色数值应为 0 至 100。');
  var c=host.CreateCMYKColor(v[0],v[1],v[2],v[3]);
  if(!c)fail('CDR 无法创建 CMYK 颜色。');
  return {color:c,values:v};
}

tool('press',function(args){
 var code=args[0],s='',i;
 if(!/^(?:[A-F0-9]{4})+$/.test(code))fail('指令格式无效');
 for(i=0;i<code.length;i+=4)s+=String.fromCharCode(parseInt(code.substr(i,4),16));
 var o=JSON.parse(s),page=doc.ActivePage,w=page.SizeWidth,h=page.SizeHeight,L=page.CenterX-w/2,T=page.CenterY+h/2;
 var mark=o.action==='mark'||o.action==='clearMarks',prefix=mark?'工艺标注 · DB-':'印前确认 · DB-',old=[],box=[],ink=processInk(mark?o.color.substring(1).toUpperCase():'000000').color;
 for(i=1;i<=page.Layers.Count;i++){var a=page.Layers.Item(i);if(String(a.Name).indexOf(prefix)===0)old.push(a)}
 if(!mark&&old.length>1)fail('此页存在多个确认栏，请先整理图层');
 if(o.action==='create'&&old.length)fail('已存在确认栏，请使用更新');
 if(o.action!=='create'&&!mark&&!old.length)fail('本页没有工具箱生成的确认栏');
 if(o.action==='read'){makeTemp('DBPROOF:'+old[0].Name.slice(prefix.length)).Copy();return}
 begin();
 if(o.action==='clearMarks'||o.action==='remove'){for(i=0;i<old.length;i++)old[i].Delete();return}
 for(i=0;i<shapes.length;i++){var v=bounds(shapes[i]);box.push([v.l-L,T-v.t,v.r-L,T-v.b])}
 var plan=pressPlan(o,w,h,box),dst=page.CreateLayer(prefix+o.id);
 try{
  for(i=0;i<plan.length;i++){
   var z=plan[i],x=L+z[1],y=T-z[2],obj;
   if(z[0]==='L'){obj=dst.CreateLineSegment(x,y,L+z[3],T-z[4]);obj.Outline.Width=z[5];obj.Outline.Color.CopyAssign(ink)}
   if(z[0]==='T'){obj=dst.CreateArtisticText(x,y,z[4],undefined,undefined,undefined,z[3]*72/25.4);obj.Fill.ApplyUniformFill(ink);if(z[5])obj.Text.Story.Bold=true;obj.LeftX=x;obj.BottomY=y}
   if(z[0]==='I'){dst.Activate();dst.Import(o.logoPath);obj=host.ActiveShape;if(!obj||obj.Layer.Name!==dst.Name)fail('导入标志失败');obj.SetSize(z[3],z[4]);obj.CenterX=x+z[3]/2;obj.CenterY=y-z[4]/2}
  }
  if(o.action==='update')old[0].Delete()
 }catch(e){try{dst.Delete()}catch(_){}throw e}
 finally{try{layer.Activate()}catch(_){}}
})

  try {
    if (!host.Documents.Count) fail('先打开一个 CorelDRAW 文档。');
    doc=host.ActiveDocument; range=host.ActiveSelectionRange;layer=host.ActiveLayer;
    var action='__TOOL_REQUEST__';
    var auditing=action.indexOf("CDRBOX1:audit:")===0;
    if(!auditing&&action.indexOf("CDRBOX1:press:")!==0&&!range.Count&&action.indexOf('CDRBOX1:ean:new:')!==0) fail('请用选择工具选中图形，再运行工具箱。');
    if(!auditing&&range.Count>300)fail('一次最多处理 300 个对象，请分批选择。');
    for(var i=1;i<=range.Count;i++)shapes.push(getShape(i));
    oldUnit=doc.Unit;doc.Unit=3;
    var parts=action.split(':'), receipt='';
    if(/^R[0-9A-F]{8}$/.test(parts[parts.length-1]))receipt=' '+parts.pop();
    if(action.length>240000)fail('请在工具箱内重新选择操作。');
    if(parts[0]!=='CDRBOX1'||!Object.prototype.hasOwnProperty.call(tools,parts[1])) fail('请从绘图工具箱悬浮条发起操作。');
    tools[parts[1]](parts.slice(2));
  } catch(e) {alert('绘图工具箱 · '+(e.message||String(e)));}
  finally {
    try {cleanup();}catch(ignore){}
    if(doc && oldUnit!==undefined) try {doc.Unit=oldUnit;}catch(ignore){}
    if(started) {try {if(shapes.length){shapes[0].CreateSelection();for(var k=1;k<shapes.length;k++)shapes[k].AddToSelection();}}catch(ignore){} try {doc.EndCommandGroup();}catch(ignore){}}
  }
})();
