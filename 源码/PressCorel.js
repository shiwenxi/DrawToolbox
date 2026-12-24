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
