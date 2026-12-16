// DRAWBAR 2.6 · macOS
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
  function rgb(code) {return host.CreateRGBColor(parseInt(code.substring(0,2),16),parseInt(code.substring(2,4),16),parseInt(code.substring(4,6),16));}
  function cleanup() { if(temp) {temp.Delete();temp=null;} }
  function makeTemp(str) {begin();temp=layer.CreateArtisticText(0,0,str);return temp.Text.Story;}
  tool('pick',function () {
  if(shapes.length!==1)fail('取色时请只选一个纯色填充的对象。');
  var shape=shapes[0],c;
  if(shape.Fill.Type===1)c=shape.Fill.UniformColor.GetCopy();
  else if(shape.Fill.Type===0 && shape.Outline.Type!==0)c=shape.Outline.Color.GetCopy();
  else fail('请选择纯色填充对象，或在面板中直接选色。');
  c.ConvertToRGB();
  function pair(n){if(!(n>=0&&n<=255))fail('无法读取 RGB 色值。');return ('0'+Math.round(n).toString(16)).slice(-2);}
  var hex='#'+(pair(c.RGBRed)+pair(c.RGBGreen)+pair(c.RGBBlue)).toUpperCase();
  try{makeTemp(hex).Copy();}catch(err){alert('色号 '+hex+'，请手动输入工具箱。');return;}
  finally{cleanup();}
  alert('取色完成 '+hex+' 。回到工具箱面板按 ⌘V 查配色。');
});
tool('fill',function(args){
  if(args.length!==1||!/^([A-F0-9]{6})$/.test(args[0]))fail('颜色指令无效。');
  var c=rgb(args[0]);begin();
  for(var i=0;i<shapes.length;i++)shapes[i].Fill.ApplyUniformFill(c);
});
tool('swatches',function(args){
  if(args.length<2||args.length>10||args.some(function(x){return !/^[A-F0-9]{6}$/.test(x);}))fail('色卡指令无效。');
  var b=allBounds(shapes),x=b.l,y=b.b-8; begin();
  for(var i=0;i<args.length;i++){
    var tile=layer.CreateRectangle(x,y,x+22,y-14);
    tile.Fill.ApplyUniformFill(rgb(args[i]));tile.Outline.SetNoOutline();
    var label=layer.CreateArtisticText(x,y-18,'#'+args[i],undefined,undefined,undefined,8);
    label.Fill.ApplyUniformFill(rgb('222222')); x+=24;
  }
});

// All geometry is in millimetres. Each measured box gets its own editable group.
tool('measure',function (args) {
  var each=args[0]==='each', axis=args[1], gap=Number(args[2]), prec=Number(args[3]);
  var manual=Number(args[4]||0), ink=args[5]||'1E444D';
  if(!/^(each|total)$/.test(args[0])||!/^(wh|w|h)$/.test(axis)||!(gap>=1&&gap<=500)||[0,1,2,3].indexOf(prec)<0||!(manual===0||manual>=4&&manual<=500)||!/^[0-9A-F]{6}$/.test(ink))fail('标注参数无效，请检查标注设置。');
  var jobs=each?shapes.map(function(s){return bounds(s);}):[allBounds(shapes)], made=0;
  function draw(box) {
    var l=box.l,r=box.r,t=box.t,b=box.b,w=r-l,h=t-b,items=[];
    var pt=manual||Math.max(9,Math.min(240,Math.round(Math.max(w,h)*0.072)));
    var em=pt*25.4/72, lw=Math.max(0.12,em*0.043),ext=Math.min(em*0.36,gap*0.36);
    var color=rgb(ink);
    function line(x1,y1,x2,y2) {
      var s=layer.CreateLineSegment(x1,y1,x2,y2);
      if(!s)fail('当前图层无法创建线段，请切换到可编辑的普通图层。');
      items.push(s);s.Outline.Width=lw;
      s.Outline.Color.CopyAssign(color);
    }
    function dim(vertical,length) {
      if(length<0.00001)return;
      // u follows the measured edge, v points away from the object.
      function stroke(u,v,U,V) {
        if(vertical)line(l-v,b+u,l-V,b+U);
        else line(l+u,t+v,l+U,t+V);
      }
      var d=gap, arrow=Math.min(em*0.68,length*0.26),wing=arrow*0.35;
      stroke(0,ext,0,d+ext);stroke(length,ext,length,d+ext);stroke(0,d,length,d);
      stroke(0,d,arrow,d-wing);stroke(0,d,arrow,d+wing);
      stroke(length,d,length-arrow,d-wing);stroke(length,d,length-arrow,d+wing);
      var content=length.toFixed(prec)+' mm', tx=vertical?l-d-em*.7:(l+r)/2,ty=vertical?(b+t)/2:t+d+em*.7;
      var label=layer.CreateArtisticText(tx,ty,content,undefined,undefined,undefined,pt);
      if(!label)fail('无法创建尺寸文字。');
      items.push(label);label.Fill.ApplyUniformFill(color);if(vertical)label.Rotate(90);
      label.CenterX=tx;label.CenterY=ty;
      made++;
    }
    if(axis.indexOf('w')>=0)dim(false,w);
    if(axis.indexOf('h')>=0)dim(true,h);
    if(items.length>1){
      try {
        items[0].CreateSelection();
        for(var n=1;n<items.length;n++)items[n].AddToSelection();
        var selected=host.ActiveSelectionRange;
        if(selected.Count===items.length){var g=selected.Group();if(g)g.Name='尺寸 '+w.toFixed(prec)+' × '+h.toFixed(prec)+' mm';}
      }catch(groupError){/* Individual vector components are still valid. */}
    }
  }
  begin();
  for(var j=0;j<jobs.length;j++)draw(jobs[j]);
  if(!made)fail('所选方向的尺寸为零。');
});

// Validate the entire selection before starting an undo group.
tool('radial',function(a){
 var diameter=a[0]==='dia',corner=a[1],gap=Number(a[2]),dp=Number(a[3]),font=Number(a[4]),ink=a[5];
 if(!/^(dia|rad)$/.test(a[0])||!/^(ur|ul|lr|ll|all)$/.test(corner)||!(gap>=1&&gap<=500)||[0,1,2,3].indexOf(dp)<0||!(font===0||font>=4&&font<=500)||!/^[0-9A-F]{6}$/.test(ink))fail('请检查圆角或直径参数。');
 var jobs=[],k=Math.SQRT1_2;
 function plan(s){
   var b=bounds(s),w=b.r-b.l,h=b.t-b.b,cx=(b.r+b.l)/2,cy=(b.t+b.b)/2;
   if(!(w>0&&h>0))fail('无法标注零尺寸对象。');
   function add(x,y,r,sx,sy){
     jobs.push({x:x,y:y,r:r,u:sx*k,v:sy*k,box:b,pt:font||Math.max(9,Math.min(240,Math.round(Math.max(w,h)*.072)))});
   }
   if(Number(s.Type)===2){
     var e=s.Ellipse,rx=Number(e.HRadius),ry=Number(e.VRadius);
     if(Number(e.Type)!==0||!(rx>0&&ry>0)||Math.abs(rx-ry)>.0001||Math.abs(w-h)>.0002||Math.abs(w-2*rx)>.001)fail('请选完整正圆，椭圆、圆弧和扇形不适用。');
     add(cx,cy,rx,1,1);return;
   }
   if(diameter)fail('直径标注请选未转曲的正圆。');
   if(Number(s.Type)!==1||!s.Rectangle)fail('R 角请选未转曲的圆角矩形或正圆。');
   if(Math.abs(Number(s.RotationAngle)||0)%360>.0001||Math.abs(Number(s.SkewAngle)||0)>.0001)fail('请选未旋转、未倾斜的圆角矩形。');
   var rect=s.Rectangle,before=jobs.length;
   if(Number(rect.CornerType)!==0)fail('内凹角与倒角不属于圆角。');
   function one(id,r,sx,sy){
     if(corner!=='all'&&corner!==id)return;
     r=Number(r);
     if(!isFinite(r)||r<0||r>Math.min(w,h)+.001)fail('无法读取有效的圆角半径。');
     if(r>0)add((sx>0?b.r:b.l)-sx*r,(sy>0?b.t:b.b)-sy*r,r,sx,sy);
   }
   one('ur',rect.RadiusUpperRight,1,1);one('ul',rect.RadiusUpperLeft,-1,1);
   one('lr',rect.RadiusLowerRight,1,-1);one('ll',rect.RadiusLowerLeft,-1,-1);
   if(before===jobs.length)fail('所选位置没有圆角，请更换角位或选择全部圆角。');
 }
 shapes.forEach(plan);
 var color=rgb(ink);
 function draw(j){
   var items=[],em=j.pt*25.4/72,lw=Math.max(.12,.043*em),u=j.u,v=j.v,r=j.r;
   var text=(diameter?'Φ':'R')+((diameter?2:1)*r).toFixed(dp)+' mm';
   function line(x,y,X,Y){
     var l=layer.CreateLineSegment(x,y,X,Y);items.push(l);l.Outline.Width=lw;l.Outline.Color.CopyAssign(color);
   }
   function arrow(x,y,dx,dy){
     var len=Math.min(em*.68,r*.42),wing=len*.35;
     line(x,y,x+dx*len+dy*wing,y+dy*len-dx*wing);
     line(x,y,x+dx*len-dy*wing,y+dy*len+dx*wing);
   }
   var x=j.x+r*u,y=j.y+r*v,sx=u>0?1:-1,sy=v>0?1:-1;
   var run=Math.max(gap,em,(sy>0?j.box.t-y:y-j.box.b)+gap),X=x+sx*run,Y=y+sy*run;
   if(diameter){
     var ax=j.x-r*u,ay=j.y-r*v;
     line(ax,ay,x,y);arrow(ax,ay,u,v);arrow(x,y,-u,-v);
   }else arrow(x,y,u,v);
   line(x,y,X,Y);
   var label=layer.CreateArtisticText(X,Y,text,undefined,undefined,undefined,j.pt);
   items.push(label);label.Fill.ApplyUniformFill(color);
   var width=(Number(label.SizeWidth)||em*text.length*.6)+.55*em;
   line(X,Y,X+sx*width,Y);
   label.CenterX=X+sx*width/2;label.CenterY=Y+sy*em*.75;
   items[0].CreateSelection();
   for(var i=1;i<items.length;i++)items[i].AddToSelection();
   var sel=host.ActiveSelectionRange;
   if(sel.Count===items.length){var g=sel.Group();if(g)g.Name=text;}
 }
 begin();jobs.forEach(draw);
});

  try {
    if (!host.Documents.Count) fail('先打开一个 CorelDRAW 文档。');
    doc=host.ActiveDocument; range=host.ActiveSelectionRange;layer=host.ActiveLayer;
    if(!range.Count) fail('请用选择工具选中图形，再运行工具箱。');
    if(range.Count>300)fail('一次最多处理 300 个对象，请分批选择。');
    for(var i=1;i<=range.Count;i++)shapes.push(getShape(i));
    oldUnit=doc.Unit;doc.Unit=3;
    var action='__TOOL_REQUEST__';
    var parts=action.split(':'), receipt='';
    if(/^R[0-9A-F]{8}$/.test(parts[parts.length-1]))receipt=' '+parts.pop();
    if(action.length>200)fail('请在工具箱内重新选择操作。');
    if(parts[0]!=='CDRBOX1'||!Object.prototype.hasOwnProperty.call(tools,parts[1])) fail('请从绘图工具箱悬浮条发起操作。');
    tools[parts[1]](parts.slice(2));
  } catch(e) {alert('绘图工具箱 · '+(e.message||String(e)));}
  finally {
    try {cleanup();}catch(ignore){}
    if(doc && oldUnit!==undefined) try {doc.Unit=oldUnit;}catch(ignore){}
    if(started) {try {if(shapes.length){shapes[0].CreateSelection();for(var k=1;k<shapes.length;k++)shapes[k].AddToSelection();}}catch(ignore){} try {doc.EndCommandGroup();}catch(ignore){}}
  }
})();
