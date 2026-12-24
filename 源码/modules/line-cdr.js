function lineOperation(args){
 var op=args[1],v=Number(String(args[2]).replace(/^N/,'-')),pivot=Number(args[3]),made=[],edited=[];
 function get(s){
  if(!s||Number(s.Type)!==3||s.Locked)fail('请选未锁定的直线');
  var c=s.Curve;
  if(c.SubPaths.Count!==1||c.SubPaths.Item(1).Closed||c.Nodes.Count!==2)fail('请选仅有两个端点的直线');
  var p=c.Nodes.Item(1),q=c.Nodes.Item(2),x=+p.PositionX,y=+p.PositionY,X=+q.PositionX,Y=+q.PositionY,dx=X-x,dy=Y-y,L=Math.sqrt(dx*dx+dy*dy);
  if(!(L>.0001&&isFinite(L)))fail('线段太短');
  if(c.SubPaths.Item(1).Segments.Item(1).Type!==0&&Math.abs(c.Length-L)>.0005)fail('曲线不能作为直线使用');
  return {s:s,x:x,y:y,X:X,Y:Y,u:dx/L,w:dy/L,L:L,theta:Math.atan2(dy,dx)}
 }
 function info(a){
  var deg=(a.theta*180/Math.PI+360)%180;
  if(deg>=179.99995)deg=0;
  var str='DBLINE:'+a.L.toFixed(4)+':'+deg.toFixed(4)+':'+Math.abs(a.X-a.x).toFixed(4)+':'+Math.abs(a.Y-a.y).toFixed(4);
  try{makeTemp(str).Copy()}finally{cleanup()}
 }
 function place(s,x,y,X,Y){
  var p=s.Curve.Nodes.Item(1),q=s.Curve.Nodes.Item(2);
  if(Math.abs(q.PositionX-x)+Math.abs(q.PositionY-y)<.0005){q.SetPosition(X,Y);p.SetPosition(x,y)}
  else{p.SetPosition(x,y);q.SetPosition(X,Y)}
 }
 function set(a,x,y,X,Y,copy){
  var s=a.s;
  if(copy){s=s.Duplicate(0,0);made.push(s)}else edited.push(a);
  place(s,x,y,X,Y);
  var b=get(s);
  if(Math.max(Math.abs(b.x-x),Math.abs(b.y-y),Math.abs(b.X-X),Math.abs(b.Y-Y))>.001001)fail('端点校验失败，已取消操作');
  return b
 }
 if(shapes.length!==(op==='extend'?2:1))fail(op==='extend'?'请选择两条直线':'请单选一条直线');
 var a=get(shapes[0]),b,i;
 if(op==='read'){info(a);return}
 if(op==='snap'){tools.trace(['align']);info(get(a.s));return}
 if(!isFinite(v)||!(pivot>=0&&pivot<=2))fail('请检查参数');
 try{
  if(op==='extend'){
   b=get(shapes[1]);var det=a.u*b.w-a.w*b.u;
   if(Math.abs(det)<1e-9)fail('平行或重合的线没有唯一交点');
   var t=((b.x-a.x)*b.w-(b.y-a.y)*b.u)/det,xx=a.x+t*a.u,yy=a.y+t*a.w;
   function stretch(e){
    var d=(xx-e.x)*e.u+(yy-e.y)*e.w;
    if(d<-.0001){begin();set(e,xx,yy,e.X,e.Y,false)}
    else if(d>e.L+.0001){begin();set(e,e.x,e.y,xx,yy,false)}
   }
   stretch(a);stretch(b);return
  }
  if(op==='divide'){
   if(v<2||v>500||v!==Math.floor(v)||a.L/v<.001)fail('等分请输入 2 至 500 的整数，单段至少 0.001 mm');
   var dx=(a.X-a.x)/v,dy=(a.Y-a.y)/v;begin();
   for(i=1;i<v;i++)set(a,a.x+i*dx,a.y+i*dy,a.x+(i+1)*dx,a.y+(i+1)*dy,true);
   set(a,a.x,a.y,a.x+dx,a.y+dy,false);
   for(i=0;i<made.length;i++)shapes.push(made[i]);
   return
  }
  var L=a.L,angle=a.theta,ratio=pivot/2;
  if(op==='length'){if(v<.001)fail('长度至少 0.001 mm');L=v}
  else if(op==='rotate')angle+=v*Math.PI/180;
  else if(op==='absolute'){angle=v*Math.PI/180;if(Math.cos(angle-a.theta)<0)angle+=Math.PI}
  else if(op==='normal'){ratio=.5;angle+=Math.PI/2}
  else fail('未知线段操作');
  var cx=a.x+ratio*(a.X-a.x),cy=a.y+ratio*(a.Y-a.y),u=L*Math.cos(angle),w=L*Math.sin(angle);
  begin();b=set(a,cx-ratio*u,cy-ratio*w,cx+(1-ratio)*u,cy+(1-ratio)*w,op==='normal');
 }catch(e){
  for(i=made.length-1;i>=0;i--)try{made[i].Delete()}catch(ignore){}
  for(i=edited.length-1;i>=0;i--){var old=edited[i];place(old.s,old.x,old.y,old.X,old.Y)}
  throw e
 }
 if(op!=='normal')info(b)
}
