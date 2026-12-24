// DRAWBAR 2.40 · macOS · Production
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
  // Coordinates are in modules, with a four-module quiet zone on every side.
function qrPaths(bits,wechat){
 var n=Math.sqrt(bits.length),w=n+8,out=[],layer,half=w/2;
 function color(black){layer=[];out.push([black,layer])}
 function arc(p,x,y,rx,ry,a,b,k){
  for(var j=0;j<=k;j++){var t=a+(b-a)*j/k;p.push([x+rx*Math.cos(t),y+ry*Math.sin(t)])}
 }
 function rect(x,y,a,b,r){
  if(!r){layer.push([[x,y],[x+a,y],[x+a,y+b],[x,y+b]]);return}
  var p=[],k=r<.2?1:r<.7?4:7;
  for(var z=0;z<4;z++)arc(p,x+(z===0||z===3?r:a-r),y+(z<2?r:b-r),r,r,(z-2)*Math.PI/2,(z-1)*Math.PI/2,k);
  layer.push(p)
 }
 function eye(x,y){
  rect(x,y,7,7,.64);var p=layer.pop();rect(x+1,y+1,5,5,.37);layer[layer.length-1].reverse();layer.push(p);
  rect(x+2,y+2,3,3,.32)
 }
 color(false);rect(0,0,w,w,0);color(true);
 var bs=Math.min(n*.244,n<33?5:9),gap=Math.ceil(bs/2)+.5;
 for(var y=0;y<n;y++)for(var x=0;x<n;x++){
  if(bits.charAt(y*n+x)!=='1')continue;
  if(wechat){
   if((y<7&&(x<7||x>=n-7))||(x<7&&y>=n-7))continue;
   if(Math.abs(x+.5-n/2)<gap&&Math.abs(y+.5-n/2)<gap)continue;
   rect(x+4.10,y+4.10,.8,.8,.115)
  }else{
   var start=x;while(x+1<n&&bits.charAt(y*n+x+1)==='1')x++;
   rect(start+4,y+4,x-start+1,1,0)
  }
 }
 if(wechat){
  eye(4,4);eye(n-3,4);eye(4,n-3);
  var s=bs/9;
  rect(half-bs/2,half-bs/2,bs,bs,1.15*s);
  function bubble(dx,dy,rx,ry,side){
   var p=[],cx=half+dx*s,cy=half+dy*s;
   arc(p,cx,cy,rx*s,ry*s,0,.30,3);
   if(side>0){p.push([cx+rx*s*.81,cy+ry*s*.65],[cx+rx*s*.88,cy+ry*s*1.1])}
   arc(p,cx,cy,rx*s,ry*s,side>0?.99:.35,side<0?2.16:2.80,16);
   if(side<0)p.push([cx-rx*s*.88,cy+ry*s*1.12],[cx-rx*s*.81,cy+ry*s*.65]);
   arc(p,cx,cy,rx*s,ry*s,2.85,6.265,22);layer.push(p)
  }
  function dots(dx,dy,r){for(var a=-1;a<=1;a+=2){var p=[];arc(p,half+(dx+a*r*3.1)*s,half+dy*s,r*s,r*s,0,6.15,16);layer.push(p)}}
  color(false);bubble(-.92,-.67,2.18,1.82,-1);
  color(true);dots(-.92,-1.18,.215);bubble(1.13,.8,2.08,1.77,1);
  color(false);bubble(1.13,.8,1.88,1.57,1);
  color(true);dots(1.13,.45,.19)
 }
 return out
}

// Millimetres, origin at top left. The same drawing instructions feed all three hosts.
function pressPosition(o,w,h,boxes){
 if(o.action==='update'&&o.anchor)return o.anchor;
 var l=0,t=0,r=w,b=h;
 if(boxes.length){
  l=t=Infinity;r=b=-Infinity;
  for(var j=0;j<boxes.length;j++){var z=boxes[j];l=Math.min(l,z[0]);t=Math.min(t,z[1]);r=Math.max(r,z[2]);b=Math.max(b,z[3])}
  if(!isFinite(l+t+r+b))throw Error('选区边界无效');
 }
 var x=l,y=t;
 if(o.side==='左侧')x=l-o.gap-o.W;
 if(o.side==='右侧')x=r+o.gap;
 if(o.side==='上方')y=t-o.gap-o.H;
 if(o.side==='下方')y=b+o.gap;
 return [x,y]
}
function pressPlan(o,w,h,boxes){
 var p=[],i,j,pt=25.4/72,sz=o.pt*pt,stroke=o.stroke;
 function L(x,y,X,Y,b){p.push(['L',x,y,X,Y,b||stroke,part,i,together?0:i]);}
 function segment(x,y,X,Y){
  if(o.dash!=='虚线')return L(x,y,X,Y);
  var n=Math.min(90,Math.max(1,Math.round((Math.abs(x-X)+Math.abs(y-Y))/Math.max(2,stroke*8))));
  for(var k=0;k<n;k++)L(x+(X-x)*k/n,y+(Y-y)*k/n,x+(X-x)*(k+.62)/n,y+(Y-y)*(k+.62)/n);
 }
 if(o.action!=='mark'){
  var pos=pressPosition(o,w,h,boxes),x=pos[0],y=pos[1];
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
  var part="frame";segment(x1,y1,x2,y1);segment(x2,y1,x2,y2);segment(x2,y2,x1,y2);segment(x1,y2,x1,y1);
  var X=vert ? (x1+x2)/2 : (neg ? x1 : x2);var Y=vert ? (neg ? y1 : y2) : (y1+y2)/2;
  var u=vert?Math.max(prev+tw+3,X):X+sign*o.lead,V=vert?Y+sign*o.lead:Math.max(prev+sz*1.65,Y);
  if(together){u=vert?(l+r)/2:joinX;V=vert?joinY:(t+b)/2}
  if(auto&&o.ps){u=Math.max(tw+1,Math.min(w-tw-1,u));V=Math.min(h-sz,Math.max(sz,V))}
  prev=vert?u:V;
  part="leader";L(X,Y,u,V);var tx=vert?u-tw/2:(neg?u-tw-1:u+1),ty=vert?V+(neg?-1:sz+1):V+sz*.35;
  if(!together||i===0)p.push(['T',tx,ty,sz,o.label,0,'caption',i,i]);
  var a0=Math.atan2(V-Y,u-X),R=Math.min(o.lead/3,sz*.58);
  if(o.tip==='箭头')for(j=-1;j<=1;j+=2)L(X,Y,X+Math.cos(a0+j*.42)*R,Y+Math.sin(a0+j*.42)*R);
  if(o.tip==='圆点')for(j=0;j<12;j++)L(X+R*.26*Math.cos(j*.524),Y+R*.26*Math.sin(j*.524),X+R*.26*Math.cos((j+1)*.524),Y+R*.26*Math.sin((j+1)*.524),R*.55)
 }
 return p
}

// Intersect the centre-to-centre ray with both rectangular boundaries.
function pressLink(frame,text,tip,radius){
 function centre(a){return [(a[0]+a[2])/2,(a[1]+a[3])/2]}
 function edge(a,b){
  var c=centre(a),d=centre(b),dx=d[0]-c[0],dy=d[1]-c[1];
  if(!dx&&!dy)dx=1;
  var f=1/Math.max(Math.abs(dx)/Math.max(.001,Math.abs(a[2]-a[0])/2),Math.abs(dy)/Math.max(.001,Math.abs(a[3]-a[1])/2));
  return [c[0]+f*dx,c[1]+f*dy]
 }
 var a=edge(frame,text),b=edge(text,frame),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),lines=[[a,b]],i;
 if(tip===1)for(i=-1;i<=1;i+=2)lines.push([a,[a[0]+radius*Math.cos(ang+i*.42),a[1]+radius*Math.sin(ang+i*.42)]]);
 if(tip===2)for(i=0;i<12;i++)lines.push([[a[0]+radius*.26*Math.cos(i*.524),a[1]+radius*.26*Math.sin(i*.524)],[a[0]+radius*.26*Math.cos((i+1)*.524),a[1]+radius*.26*Math.sin((i+1)*.524)]]);
 return lines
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

function selectionColors(){
 var a=[],scope=0,active=doc.ActivePage;
 var byKey={},rows=[],hits=[],roots=[],total=0,ignored=0,locked=0,visited=0,signature=[],hash=5381;
  function mix(s){for(var i=0;i<s.length;i++)hash=(hash*33^s.charCodeAt(i))>>>0;}
  mix(doc.Name+'|'+scope+'|'+active.Index);
  function record(s,root,onPage,editable,outline){
    var c=outline?s.Outline.Color:s.Fill.UniformColor;
    var kind=Number(c.Type),key,model='C',copy=c;
    if(c.IsSpot){
      model='S';key='S'+c.PaletteID+'.'+c.SpotColorID+'.'+c.Tint;
    }else if(kind===5){
      model='R';key='R'+c.RGBRed+'.'+c.RGBGreen+'.'+c.RGBBlue;
    }else if(kind!==2){ignored++;return;}
    if(model!=='C'){copy=c.GetCopy();copy.ConvertToCMYK();}
    var v=[copy.CMYKCyan,copy.CMYKMagenta,copy.CMYKYellow,copy.CMYKBlack];
    if(v.some(function(n){return typeof n!=='number'||!(n>=0&&n<=100);})){ignored++;return;}
    key=key||'C'+v.join('.');
    if(!/^[CRS][0-9.]+$/.test(key)){ignored++;return;}
    signature.push(s.StaticID+'|'+outline+'|'+key+'|'+editable);
    var item=byKey[key];
    if(!item){
      item=byKey[key]={key:key,v:v.map(Math.round).join('/'),counts:[0,0]};
      rows.push(item);
    }
    item.counts[outline]++;
    if(!editable)locked++;
    if(key===a[4]&&editable&&(a[5]==='0'||+a[5]===outline+1)){
      hits.push({s:s,o:outline});
      if(onPage&&roots[roots.length-1]!==root)roots.push(root);
    }
  }
  function walk(s,root,onPage,allowed){
    if(++visited>10000)fail('对象超过一万，请缩小统计范围。');
    var editable=false;
    try{editable=allowed&&!s.Locked&&s.Layer.Editable;}catch(e){}
    if(s.Type===7){list(s.Shapes,root,onPage,editable);return;}
    total++;
    if(s.Type===5){ignored++;return;}
    try{if(s.Fill.Type===1)record(s,root,onPage,editable,0);else if(s.Fill.Type!==0)ignored++;}catch(e){ignored++;}
    try{if(s.Outline.Type!==0)record(s,root,onPage,editable,1);}catch(e){ignored++;}
  }
  function list(collection,root,onPage,editable){
    var n=collection.Count;
    for(var i=1;i<=n;i++){
      var s=collection.Item(i);walk(s,root||s,onPage,editable);
    }
  }

 shapes.forEach(function(s){walk(s,s,true,true)});
 if(rows.length>1000)fail('颜色超过 1000 种，请缩小选择范围');
 return rows.map(function(r){return [r.key,r.v,r.counts[0],r.counts[1]].join(',')}).join(';')
}
tool('press',function(args){
 var code=args[0],s='',i;
 if(!/^(?:[A-F0-9]{4})+$/.test(code))fail('指令格式无效');
 for(i=0;i<code.length;i+=4)s+=String.fromCharCode(parseInt(code.substr(i,4),16));
 var o=JSON.parse(s),page=doc.ActivePage,w=page.SizeWidth,h=page.SizeHeight,L=page.CenterX-w/2,T=page.CenterY+h/2;
 var mark=o.action==='relink'||o.action==='mark'||o.action==='clearMarks',prefix=mark?'工艺标注 · DB-':'印前确认 · DB-',old=[],box=[],ink=processInk(mark?o.color.substring(1).toUpperCase():'000000').color;
 for(i=1;i<=page.Layers.Count;i++){var a=page.Layers.Item(i);if(String(a.Name).indexOf(prefix)===0)old.push(a)}
 if(o.action==='qr'){
  begin();var dest=page.CreateLayer('二维码 · '+o.id);
  try{
   dest.Activate();
   if(o.vector){
    var groups=qrPaths(o.bits,o.wechat),unit=o.size/(Math.sqrt(o.bits.length)+8),left=page.CenterX-o.size/2,top=page.CenterY+o.size/2,parts=[];
    for(var a=0;a<groups.length;a++){
     var curve=host.CreateCurve(doc),polys=groups[a][1];
     for(var j=0;j<polys.length;j++){
      var poly=polys[j],sub=curve.CreateSubPath(left+poly[0][0]*unit,top-poly[0][1]*unit);
      for(var t=1;t<poly.length;t++)sub.AppendLineSegment(left+poly[t][0]*unit,top-poly[t][1]*unit);
      sub.Closed=true
     }
     var shape=dest.CreateCurve(curve);shape.Outline.SetNoOutline();shape.Fill.ApplyUniformFill(host.CreateCMYKColor(0,0,0,groups[a][0]?100:0));parts.push(shape)
    }
    parts[0].CreateSelection();for(var i=1;i<parts.length;i++)parts[i].AddToSelection();
    if(host.ActiveSelectionRange.Count!==parts.length)fail('二维码矢量编组失败');
    host.ActiveSelectionRange.Group().Name='二维码 · SVG';return
   }
   dest.Paste();
   if(dest.Shapes.Count!==1||dest.Shapes.Item(1).Type!==5)fail('二维码图片未传入');
   var qr=dest.Shapes.Item(1);qr.SetSize(o.size,o.size);qr.CenterX=page.CenterX;qr.CenterY=page.CenterY;qr.Name='二维码'
  }catch(e){dest.Delete();throw e}finally{layer.Activate()}
  return
 }
 if(o.action==='artMeta'){
  var tags=[],name=doc.FileName||doc.Name;
  function reply(data){makeTemp('DBART'+o.id+':'+JSON.stringify(data)).Copy()}
  if(!shapes.length){reply({error:'请在 CDR 选中设计稿'});return}
  for(i=0;i<shapes.length;i++){
   var item=shapes[i],ln=String(item.Layer.Name);
   if(ln.indexOf('印前确认 · DB-')===0||ln.indexOf('工艺标注 · DB-')===0){reply({error:'请只选择设计稿，不要包含确认单或标注'});return}

  }
  var bb=allBounds(shapes),colors;
  try{colors=selectionColors()}catch(err){reply({error:err.message});return}
  for(i=1;i<=page.Layers.Count;i++){
   var g=page.Layers.Item(i);
   if(String(g.Name).indexOf('工艺标注 · DB-')!==0)continue;
   for(var k=1;k<=g.Shapes.Count;k++){
    var label=g.Shapes.Item(k);
    if(String(label.Name).indexOf('DB463.title.')===0)tags.push(String(label.Text.Story.Text))
   }
  }
  reply({name:name,w:bb.r-bb.l,h:bb.t-bb.b,tags:tags,colors:colors});return
 }
 if(!mark&&old.length>1)fail('此页存在多个确认栏，请先整理图层');
 if(o.action==='create'&&old.length)fail('已存在确认栏，请使用更新');
 if(o.action!=='create'&&!mark&&!old.length)fail('本页没有工具箱生成的确认栏');
 if(o.action==='update'&&o.expected&&old[0].Name!==prefix+o.expected)fail('目标确认单已切换，未覆盖');
 if(o.action==='read'){var payload='',items=old[0].Shapes;
  for(var j=1;j<=items.Count;j++){
   var it=items.Item(j);
   if(it.Name==='DB468.data'){payload=':'+String(it.Text.Story.Text).replace(/\s/g,'');break}
  }
  makeTemp('DBPROOF:'+old[0].Name.slice(prefix.length)+payload).Copy();return}
 function segment(dst,pair,stroke,color){
  var obj=dst.CreateLineSegment(pair[0][0],pair[0][1],pair[1][0],pair[1][1]);
  obj.Outline.Width=stroke;obj.Outline.Color.CopyAssign(color);return obj
 }
 function connect(dst,frame,title,style){
  var width=+style[4]/1000,color=processInk(style[5]).color;
  function near(shape,other){
   var points=shape.SnapPoints,best=null,d=Infinity;
   for(var n=1;n<=points.Count;n++){
    var pt=points.Item(n),dx=pt.PositionX-other.CenterX,dy=pt.PositionY-other.CenterY,v=dx*dx+dy*dy;
    if(v<d){best=pt;d=v}
   }
   return best||points.Item(5)
  }
  var wire;
  if(!+style[6]&&dst.CreateConnector)try{
   wire=dst.CreateConnector(near(frame,title),near(title,frame));
   wire.Outline.Width=width;wire.Outline.Color.CopyAssign(color);
   wire.Name='DB463.native.'+style[2];return
  }catch(err){if(wire)wire.Delete()}
  var paths=pressLink([frame.LeftX,frame.BottomY,frame.RightX,frame.TopY],[title.LeftX,title.BottomY,title.RightX,title.TopY],+style[6],+style[7]/1000);
  var parts=[],group=null;
  try{
   for(var n=0;n<paths.length;n++)parts.push(segment(dst,paths[n],width,color));
   if(parts.length===1)group=parts[0];
   else{
    parts[0].CreateSelection();
    for(n=1;n<parts.length;n++)parts[n].AddToSelection();
    var picked=host.ActiveSelectionRange;
    if(picked.Count!==parts.length)fail('无法单独选中引线组件');
    group=picked.Group();
    if(!group)fail('无法将引线与箭头编组')
   }
   group.Name='DB463.line.'+style[2]
  }catch(e){
   if(group)try{group.Delete()}catch(ignore){}
   else for(var k=0;k<parts.length;k++)try{parts[k].Delete()}catch(ignore){}
   throw e
  }
 }
 if(o.action==='relink'){
  if(o.auto&&(shapes.length!==1||String(shapes[0].Name).indexOf('DB463.title.')!==0))return;
  for(i=0;i<old.length;i++){
   var set=old[i].Shapes,labels={},frames={},lines={};
   for(var j=1;j<=set.Count;j++){
    var part=set.Item(j),names=String(part.Name).split('.'),index=names[2];
    if(names[0]!=='DB463')continue;
    if(names[1]==='title')labels[index]=part;
    if(names[1]==='frame')frames[index]=part;
    if(names[1]==='line')(lines[index]||(lines[index]=[])).push(part)
   }
   for(var id in lines)if(lines.hasOwnProperty(id)&&frames[id]){
    var style=String(frames[id].Name).split('.'),target=labels[style[3]];
    if(!target||o.auto&&target.StaticID!==shapes[0].StaticID)continue;
    begin();connect(old[i],frames[id],target,style);
    for(var u=0;u<lines[id].length;u++)lines[id][u].Delete()
   }
  }
  return
 }
 if(o.action==='update'){
  var prev=old[0].Shapes,base=null;
  if(!prev||!prev.Count)fail('无法读取原确认单的位置，已保留原稿');
  var x0=Infinity,y0=-Infinity;
  for(i=1;i<=prev.Count;i++){
   var shape=prev.Item(i);
   if(shape.Name==='DB463.paper'){base=shape;break}
   if(shape.Type===7){
    var children=shape.Shapes;
    for(var q=1;q<=children.Count;q++){
     var member=children.Item(q);
     if(member.Name==='DB463.paper'){base=member;break}
    }
    if(base)break
   }
   x0=Math.min(x0,shape.LeftX);y0=Math.max(y0,shape.TopY)
  }
  o.anchor=[(base?base.LeftX:x0)-L,T-(base?base.TopY:y0)];
  if(!isFinite(o.anchor[0]+o.anchor[1]))fail('原确认单位置无效')
 }
 begin();
 if(o.action==='clearMarks'||o.action==='remove'||o.action==='update'){
  shapes=shapes.filter(function(s){return !s.Layer||String(s.Layer.Name).indexOf(prefix)!==0})
 }
 if(o.action==='clearMarks'||o.action==='remove'){for(i=0;i<old.length;i++)old[i].Delete();return}
 if(o.action!=='update')for(i=0;i<shapes.length;i++){var v=bounds(shapes[i]);box.push([v.l-L,T-v.t,v.r-L,T-v.b])}
 var plan=pressPlan(o,w,h,box),dst=page.CreateLayer(prefix+o.id);
 try{
  var anchors={},captions={},ends={},nativeOK=false;
  if(mark){
    for(i=0;i<plan.length;i++){
     var part=plan[i],key=part[7];
     if(part[0]==='T'){
      var title=dst.CreateArtisticText(L+part[1],T-part[2],part[4],undefined,undefined,undefined,part[3]*72/25.4);
      title.Fill.ApplyUniformFill(ink);title.LeftX=L+part[1];title.BottomY=T-part[2];title.Name="DB463.title."+key;captions[key]=title
     }
     if(part[6]==='frame'){
      var a=anchors[key]||(anchors[key]=[Infinity,Infinity,-Infinity,-Infinity]);
      a[0]=Math.min(a[0],part[1],part[3]);a[1]=Math.min(a[1],part[2],part[4]);a[2]=Math.max(a[2],part[1],part[3]);a[3]=Math.max(a[3],part[2],part[4]);ends[key]=part[8]
     }
    }
    for(var index in anchors)if(anchors.hasOwnProperty(index)){
     var bb=anchors[index],frame=dst.CreateRectangle(L+bb[0],T-bb[1],L+bb[2],T-bb[3]);
     frame.Fill.ApplyNoFill();frame.Outline.Width=o.stroke;frame.Outline.Color.CopyAssign(ink);
     var target=captions[ends[index]];
     var meta=['DB463','frame',index,ends[index],Math.round(o.stroke*1000),o.color.substr(1).toUpperCase(),o.tip==='箭头'?1:o.tip==='圆点'?2:0,Math.round(Math.min(o.lead/3,o.pt*25.4/72*.58)*1000)];
     frame.Name=meta.join('.');
     if(o.dash==='虚线')try{frame.Outline.Style=host.OutlineStyles.Item(2)}catch(e){}
     connect(dst,frame,target,meta)
    }
    nativeOK=true
  }
  if(!mark){
   // Import before creating any other shapes. ActiveShape may still refer to the paper or original selection.
   var logo=null;
   for(i=0;i<plan.length;i++)if(plan[i][0]==='I'){
    var image=plan[i];dst.Activate();dst.Paste();
    if(dst.Shapes.Count!==1||dst.Shapes.Item(1).Type!==5)fail('未粘贴到标志图片，请重新生成，原稿已保留');
    logo=dst.Shapes.Item(1);logo.Name='DB463.logo';logo.SetSize(image[3],image[4]);
    logo.CenterX=L+image[1]+image[3]/2;logo.CenterY=T-image[2]-image[4]/2
   }
   var pos=pressPosition(o,w,h,box),paper=dst.CreateRectangle(L+pos[0],T-pos[1],L+pos[0]+o.W,T-pos[1]-o.H);
   paper.Fill.ApplyUniformFill(host.CreateCMYKColor(0,0,0,0));paper.Outline.Width=.25;paper.Outline.Color.CopyAssign(host.CreateCMYKColor(0,0,0,100));paper.Name='DB463.paper';
   if(logo)paper.OrderToBack()
  }
  for(i=0;!nativeOK&&i<plan.length;i++){
   var z=plan[i],x=L+z[1],y=T-z[2],obj;
   if(z[0]==='L'){obj=dst.CreateLineSegment(x,y,L+z[3],T-z[4]);obj.Outline.Width=z[5];obj.Outline.Color.CopyAssign(ink)}
   if(z[0]==='T'){obj=dst.CreateArtisticText(x,y,z[4],undefined,undefined,o.family||undefined,z[3]*72/25.4);obj.Fill.ApplyUniformFill(z[6]==='#fff'?host.CreateCMYKColor(0,0,0,0):ink);if(z[5]){
     obj.Text.Story.Bold=true;
     if(z[7]==='notice'){obj.Outline.Width=z[3]*.028;obj.Outline.Color.CopyAssign(ink)}
    }obj.LeftX=x;obj.BottomY=y}
   if(z[0]==='S'){
    var c=z[5];obj=dst.CreateRectangle(x,y,x+z[3],y-z[4]);obj.Fill.ApplyUniformFill(host.CreateCMYKColor(c[0],c[1],c[2],c[3]));
    obj.Outline.Width=.1;obj.Outline.Color.CopyAssign(host.CreateCMYKColor(0,0,0,35))
   }
  }
  if(!mark&&dst.Shapes.Count>1){
   // Only the artwork belongs in the group. Hidden data must not enlarge its bounds.
   var members=[],items=dst.Shapes;
   for(var n=1;n<=items.Count;n++)members.push(items.Item(n));
   members[0].CreateSelection();
   for(n=1;n<members.length;n++)members[n].AddToSelection();
   var selection=host.ActiveSelectionRange;
   if(selection.Count!==members.length)fail('确认单组件未全部选中，已保留原稿');
   var proof=selection.Group();
   if(!proof)fail('确认单编组失败，已保留原稿');
   proof.Name='印前确认单'
  }
  if(!mark&&o.record){
   var data=dst.CreateArtisticText(L+pos[0]+1,T-pos[1]-1,o.record.replace(/.{100}(?=.)/g,'$&\r'),undefined,undefined,'Arial',1);
   data.Name='DB468.data';data.Visible=false;
   if(data.Visible||String(data.Text.Story.Text).replace(/\s/g,'')!==o.record)fail('无法保存确认单资料，已保留原单')
  }
  if(o.action==='update')old[0].Delete()
 }catch(e){try{dst.Delete()}catch(_){}throw e}
 finally{try{layer.Activate()}catch(_){}}
})

  try {
    var action='__TOOL_REQUEST__';
    if(action==='CDRBOX1:press:idle')return;
    if(action.indexOf('CDRBOX1:press:auto:')===0){
      if(!host.Documents.Count)return;
      range=host.ActiveSelectionRange;
      if(range.Count!==1||String(getShape(1).Name).indexOf('DB463.title.')!==0)return;
      action=action.replace(':press:auto:',':press:')
    }
    if (!host.Documents.Count) fail('先打开一个 CorelDRAW 文档。');
    doc=host.ActiveDocument; range=host.ActiveSelectionRange;layer=host.ActiveLayer;
    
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
