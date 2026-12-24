// DRAWBAR 2.26 · macOS · Board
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
  function boardKey(str){
 var n=7;for(var i=0;i<str.length;i++)n=(n*131+str.charCodeAt(i))%2147483647;return String(n)
}
function boardSize(n){return Math.ceil(n*1000-.00001)}
function boardPlan(tokens,key,find){
 function numbers(str){var a=str.split('.');for(var j=0;j<a.length;j++){a[j]=parseInt(a[j],36);if(!(a[j]>=0&&a[j]<=10000000))fail('无效的拼板数据')}return a}
 if(key!==tokens[3])fail('请切回取件时的文件和页面')
 var s=numbers(tokens[4]),parts=tokens[5].split('Q'),jobs=[],blocks=[]
 for(var i=0;i<parts.length;i++){
  var fields=parts[i].split('.'),id=fields.shift(),size=numbers(fields.join('.')),p=id==='frame'?null:find(id)
  if(!size[0]||!size[1]||id!=='frame'&&(!p||p.w!==size[0]||p.h!==size[1]))fail('原件已变化，请重新读取')
  parts[i]={src:p?p.src:null,w:size[0],h:size[1]}
 }
 for(i=6;i<tokens.length;i++){
  var b=numbers(tokens[i]),item=parts[b[0]],x=b[1],y=b[2],cols=b[3],rows=b[4],rot=b[5]
  if(!item||!cols||!rows||jobs.length+cols*rows>1000)fail('拼板数量无效')
  var w=rot?item.h:item.w,h=rot?item.w:item.h,X=x+cols*(w+s[2]),Y=y+rows*(h+s[3])
  if(X>s[0]+s[2]||Y>s[1]+s[3])fail('超出铁皮范围')
  for(var j=0;j<blocks.length;j++){var f=blocks[j];if(x<f[2]&&X>f[0]&&y<f[3]&&Y>f[1])fail('拼板重叠')}
  blocks.push([x,y,X,Y])
  for(var c=0;c<cols;c++)for(var r=0;r<rows;r++)jobs.push({src:item.src,x:(x+c*(w+s[2]))/1000,y:(y+r*(h+s[3]))/1000,w:w/1000,h:h/1000,rot:rot})
 }
 return {w:s[0]/1000,h:s[1]/1000,jobs:jobs}
}
tool('board',function(a){
 var page=doc.ActivePage,key=boardKey(String(doc.FullFileName)+'|'+doc.Name+'|'+page.Index),made=[],map={}
 function info(s){var b=bounds(s);return {src:s,w:boardSize(b.r-b.l),h:boardSize(b.t-b.b)}}
 if(a[0]!=='make'){
  if(shapes.length!==1)fail('请单选一个图形或群组')
  var q=info(shapes[0])
  if(!q.w||!q.h)fail('请选择有宽高的图形')
  try{makeTemp('DBBOARD:'+a[0]+':'+key+':'+shapes[0].StaticID+':'+q.w+':'+q.h).Copy()}finally{cleanup()}
  return
 }
 var list=page.Shapes
 for(var i=1;i<=list.Count;i++){var shape=list.Item(i);map[String(shape.StaticID)]=shape}
 var plan=boardPlan(parts,key,function(id){return map[id]?info(map[id]):null})
 var x=page.CenterX+page.SizeWidth/2+15,y=page.CenterY+page.SizeHeight/2
 if(!isFinite(x+y))fail('无法读取页面尺寸')
 for(i=1;i<=list.Count;i++)x=Math.max(x,list.Item(i).RightX+15)
 function frame(l,t,w,h){var box=layer.CreateRectangle(l,t,l+w,t-h);made.push(box);box.Fill.ApplyNoFill();box.Outline.Width=.1}
 begin()
 try{
  frame(x,y,plan.w,plan.h)
  for(i=0;i<plan.jobs.length;i++){
   var j=plan.jobs[i]
   if(!j.src){frame(x+j.x,y-j.y,j.w,j.h);continue}
   var copy=j.src.Duplicate(0,0);made.push(copy)
   if(j.rot)copy.Rotate(90)
   copy.Move(x+j.x-copy.LeftX,y-j.y-copy.TopY)
   if(Math.abs(copy.LeftX-x-j.x)>.01||Math.abs(copy.TopY-y+j.y)>.01)fail('图形无法移动，请检查锁定状态')
  }
 }catch(e){for(i=made.length-1;i>=0;i--)try{made[i].Delete()}catch(ignore){}throw e}
})

  try {
    if (!host.Documents.Count) fail('先打开一个 CorelDRAW 文档。');
    doc=host.ActiveDocument; range=host.ActiveSelectionRange;layer=host.ActiveLayer;
    var action='__TOOL_REQUEST__';
    var auditing=action.indexOf('CDRBOX1:board:make:')===0||action.indexOf("CDRBOX1:audit:")===0;
    if(!auditing&&!range.Count&&action.indexOf('CDRBOX1:ean:new:')!==0) fail('请用选择工具选中图形，再运行工具箱。');
    if(!auditing&&range.Count>300)fail('一次最多处理 300 个对象，请分批选择。');
    for(var i=1;i<=range.Count;i++)shapes.push(getShape(i));
    oldUnit=doc.Unit;doc.Unit=3;
    var parts=action.split(':'), receipt='';
    if(/^R[0-9A-F]{8}$/.test(parts[parts.length-1]))receipt=' '+parts.pop();
    if(action.length>700)fail('请在工具箱内重新选择操作。');
    if(parts[0]!=='CDRBOX1'||!Object.prototype.hasOwnProperty.call(tools,parts[1])) fail('请从绘图工具箱悬浮条发起操作。');
    tools[parts[1]](parts.slice(2));
  } catch(e) {alert('绘图工具箱 · '+(e.message||String(e)));}
  finally {
    try {cleanup();}catch(ignore){}
    if(doc && oldUnit!==undefined) try {doc.Unit=oldUnit;}catch(ignore){}
    if(started) {try {if(shapes.length){shapes[0].CreateSelection();for(var k=1;k<shapes.length;k++)shapes[k].AddToSelection();}}catch(ignore){} try {doc.EndCommandGroup();}catch(ignore){}}
  }
})();
