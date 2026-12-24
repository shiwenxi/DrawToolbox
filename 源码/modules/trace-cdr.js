tool('trace',function(args){
 if(args[0]==='line')return lineOperation(args);
 if(args[0]==='align'){
  if(shapes.length!==1||Number(shapes[0].Type)!==3)fail('请单选一条直线');
  var target=shapes[0],subs=target.Curve.SubPaths;
  if(subs.Count!==1||subs.Item(1).Closed||subs.Item(1).Segments.Count!==1)fail('请选一条只有两个端点的开放直线');
  var part=read(subs.Item(1).Segments.Item(1)),A=part.at(0),B=part.at(1);
  var dx=B[0]-A[0],dy=B[1]-A[1],length=Math.sqrt(dx*dx+dy*dy);
  if(!(length>.000001&&isFinite(length)))fail('无法读取线段端点');
  if(!part.line)for(var n=1;n<5;n++){
    var sample=part.at(n/5);
    if(Math.abs((sample[0]-A[0])*dy-(sample[1]-A[1])*dx)>length*.00001)fail('只能拉直线段，曲线未改动');
  }
  var nodes=target.Curve.Nodes;
  if(nodes.Count!==2)fail('请选只有两个端点的直线');
  var first=nodes.Item(1),last=nodes.Item(2),ax=Number(first.PositionX),ay=Number(first.PositionY),bx=Number(last.PositionX),by=Number(last.PositionY);
  var cx=(ax+bx)/2,cy=(ay+by)/2,horizontal=Math.abs(bx-ax)>=Math.abs(by-ay);
  if(!isFinite(cx+cy))fail('无法读取节点坐标');
  if(horizontal&&ay===by||!horizontal&&ax===bx)return;
  var ux=0,uy=0;
  if(horizontal)ux=(bx>ax?1:-1)*length/2;
  else uy=(by>ay?1:-1)*length/2;
  begin();
  try{
   first.SetPosition(cx-ux,cy-uy);last.SetPosition(cx+ux,cy+uy);
   // Read back after each edit: transformed Corel nodes round independently.
   var tol=Math.min(.001,length*.001),best=Infinity,bestX=0,bestY=0;
   for(var attempt=0;attempt<5;attempt++){
    var fresh=target.Curve.Nodes,p=fresh.Item(1),q=fresh.Item(2);
    var x1=Number(p.PositionX),y1=Number(p.PositionY),x2=Number(q.PositionX),y2=Number(q.PositionY);
    var offset=horizontal?y2-y1:x2-x1;
    var measured=Math.sqrt((x2-x1)*(x2-x1)+(y2-y1)*(y2-y1));
    if(!isFinite(offset+measured)||measured<=0)fail('未能读取拉直后的线段，已恢复原线');
    if(Math.abs(offset)<best){best=Math.abs(offset);bestX=x2;bestY=y2}
    if(Math.abs(offset)<1e-9||attempt===4)break;
    var shift=offset+(offset>0?1:-1)*attempt*.00005;
    if(horizontal)q.SetPosition(x2,y2-shift);else q.SetPosition(x2-shift,y2);
   }
   if(Math.abs(offset)>best+1e-9)q.SetPosition(bestX,bestY);
   var check=target.Curve.Nodes,aa=check.Item(1),bb=check.Item(2);
   var ex=bb.PositionX-aa.PositionX,ey=bb.PositionY-aa.PositionY;
   var deviation=Math.abs(horizontal?ey:ex);
   if(!(deviation<=tol+1e-9&&Math.abs(Math.sqrt(ex*ex+ey*ey)-length)<=.001001&&Math.abs(aa.PositionX+ex/2-cx)<=.001001&&Math.abs(aa.PositionY+ey/2-cy)<=.001001))fail('拉直后偏差超出允许范围，已恢复原线');
  }catch(err){first.SetPosition(ax,ay);last.SetPosition(bx,by);throw err}
  return;
 }
 var paths=[],i,j,k,items=[],color=processInk(args[6]).color;
 function read(s){
  var length=0;
  try{length=Number(s.Length)}catch(ignore){}
  return {corel:true,line:Number(s.Type)===0,length:length,at:function(t){var p=s.GetPointAt(t);return [Number(p.x===undefined?p.X:p.x),Number(p.y===undefined?p.Y:p.y)]}}
 }
 function roundRect(s){
  var b=bounds(s),rect=s.Rectangle,parts=[],x=b.l,y=b.b;
  function edge(A,B){if(Math.abs(A-x)+Math.abs(B-y)>.0000001)parts.push({line:true,at:(function(a,z){return function(t){return t?z:a}})([x,y],[A,B])});x=A;y=B}
  function arc(cx,cy,r,start){
   if(!r)return;
   function at(t){var angle=(start-t)*Math.PI/2;return [cx+r*Math.cos(angle),cy+r*Math.sin(angle)]}
   parts.push({at:at,length:r*Math.PI/2});var end=at(1);x=end[0];y=end[1]
  }
  var ll=+rect.RadiusLowerLeft,ul=+rect.RadiusUpperLeft,ur=+rect.RadiusUpperRight,lr=+rect.RadiusLowerRight;
  if(!isFinite(ll+ul+ur+lr)||Math.min(ll,ul,ur,lr)<0||Math.max(ll+ul,lr+ur)>b.t-b.b+.0001||Math.max(ll+lr,ul+ur)>b.r-b.l+.0001)fail('请核对矩形的圆角半径');
  y+=ll;edge(b.l,b.t-ul);arc(b.l+ul,b.t-ul,ul,2);edge(b.r-ur,b.t);arc(b.r-ur,b.t-ur,ur,1);
  edge(b.r,b.b+lr);arc(b.r-lr,b.b+lr,lr,0);edge(b.l+ll,b.b);arc(b.l+ll,b.b+ll,ll,-1);
  return {parts:parts,closed:true}
 }
 for(i=0;i<shapes.length;i++){
  var shape=shapes[i],curve;
  if(Number(shape.Type)===1&&Number(shape.Rectangle.CornerType)===0&&!(Number(shape.RotationAngle)%360)&&!Number(shape.SkewAngle)){paths.push(roundRect(shape));continue}
  if(Number(shape.Type)===3)curve=shape.Curve;
  else if(Number(shape.Type)===1||Number(shape.Type)===2){try{curve=shape.DisplayCurve}catch(ignore){curve=null}}
  else fail('请选择直线或矢量轮廓');
  if(!curve)fail('该形状未提供轮廓，请选转曲路径');
  var list=curve.SubPaths;
  for(j=1;j<=list.Count;j++){
   var sub=list.Item(j),parts=[],segments=sub.Segments;
   for(k=1;k<=segments.Count;k++)parts.push(read(segments.Item(k)));
   paths.push({parts:parts,closed:sub.Closed});
  }
 }
 var plan=tracePlan(paths,args);
 if(plan.preview){try{makeTemp(plan.preview).Copy()}finally{cleanup()}return}
 begin();
 try{
  for(i=0;i<plan.lines.length;i++){
   var p=plan.lines[i],item=layer.CreateLineSegment(p[0],p[1],p[2],p[3]);items.push(item);
   item.Outline.Width=Math.max(.1,plan.size*.012);item.Outline.Color.CopyAssign(color);
  }
  for(i=0;i<plan.labels.length;i++){
   p=plan.labels[i];item=layer.CreateArtisticText(p[1],p[2],p[0],undefined,undefined,undefined,plan.size);items.push(item);
   item.Fill.ApplyUniformFill(color);item.CenterX=p[1];item.CenterY=p[2];
  }
  items[0].CreateSelection();for(i=1;i<items.length;i++)items[i].AddToSelection();
  var sel=host.ActiveSelectionRange;if(sel.Count===items.length){var group=sel.Group();if(group)group.Name=plan.name}
 }catch(err){for(i=items.length-1;i>=0;i--)try{items[i].Delete()}catch(ignore){}throw err}
});
