// DRAWBAR 2.25 · macOS · Trace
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

// Geometry in millimetres, positive y up. Readers never convert source artwork.
function tracePlan(paths,args){
 var angle=args[0]==='angle',origin=+args[1],dir=+args[2],gap=+args[3],dp=+args[4],size=+args[5],i,j,pi=Math.PI;
 var lines=[],labels=[],edges=[],l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,area=0,total=0;
 function distance(a,z){var x=z[0]-a[0],y=z[1]-a[1];return Math.sqrt(x*x+y*y)}
 function cross(a,z){return a[0]*z[1]-a[1]*z[0]}
 function sub(a,z){return [a[0]-z[0],a[1]-z[1]]}
 function line(a,z){if(distance(a,z)>.00001)lines.push([a[0],a[1],z[0],z[1]])}
 function text(s,x,y){labels.push([s,x,y])}
 function fmt(x){return x.toFixed(dp)}
 function point(p){if(!isFinite(p[0])||!isFinite(p[1]))fail('无法读取节点');l=Math.min(l,p[0]);r=Math.max(r,p[0]);b=Math.min(b,p[1]);t=Math.max(t,p[1]);return p}
 if(!(gap>0&&gap<=500&&dp>=0&&dp<=3&&size>=0&&size<=500))fail('请核对标注参数');
 if(!paths.length||paths.length>(angle?2:1))fail(angle?'请选两条直线或一条两段折线':'请选择一条路径，多轮廓请先单独选择');
 for(i=0;i<paths.length;i++){
  var path=paths[i];
  for(j=0;j<path.parts.length;j++){
   var part=path.parts[j],a=point(part.at(0)),z=point(part.at(1)),chord=distance(a,z),len=chord,radius=0,curved=false,midArc=null;
   if(!part.line){
    var prev=a,pts=[a],sum=0,deviation=0;
    for(var k=1;k<=16;k++){
     var p=point(part.at(k/16));sum+=distance(p,prev);area+=cross(prev,p);prev=p;pts.push(p);
     deviation=Math.max(deviation,Math.abs(cross(sub(p,a),sub(z,a)))/Math.max(chord,.00001));
    }
    if(deviation>.00001||sum>chord+.00001){
     if(angle)fail('角度标注只支持两条直线');
     curved=true;midArc=pts[8];
     len=part.length>0?part.length:sum;
     if(!(part.length>0)){
      for(var count=32;count<=4096;count*=2){
       sum=0;prev=a;
       for(k=1;k<=count;k++){p=part.at(k/count);sum+=distance(p,prev);prev=p}
       var delta=sum-len;len=sum;
       if(delta<.000006){len+=delta/3;break}
      }
     }
     // Recognise quarter-circle Beziers, retaining numerical lengths for arbitrary curves.
     var mid=[(a[0]+z[0])/2,(a[1]+z[1])/2],v=sub(z,a),sgn=cross(v,sub(pts[8],mid))>0?1:-1;
     var center=[mid[0]+sgn*v[1]/2,mid[1]-sgn*v[0]/2],rad=chord*Math.SQRT1_2,ok=rad>0;
     for(k=1;k<16;k++)if(Math.abs(distance(pts[k],center)-rad)>rad*(part.corel ? 0.002:.0004))ok=false;
     if(ok&&Math.abs(len-rad*pi/2)<rad*(part.corel ? 0.004:.001)){radius=rad;len=rad*pi/2}
     else if(args[0]==='arcs'&&chord>.00001){
      var sag=distance(mid,midArc),rr=chord*chord/(8*sag)+sag/2;
      if(sag>chord*.005&&sag<chord*.51){
       var ctr=[mid[0]+(mid[0]-midArc[0])*(rr/sag-1),mid[1]+(mid[1]-midArc[1])*(rr/sag-1)],valid=true;
       for(k=1;k<16;k++)if(Math.abs(distance(ctr,pts[k])-rr)>Math.min(rr*.0005,chord*.001))valid=false;
       if(valid)radius=rr;
      }
     }
    }
   }else area+=cross(a,z);
   if(!isFinite(len))fail('未能测量该路径');
   if(len>.000001){edges.push({a:a,z:z,len:len,r:radius,curve:curved,mid:midArc});total+=len}
  }
 }
 var n=edges.length;if(!n||n>512)fail('请选择含 1 至 512 个有效段的路径');
 size=size||Math.max(8,Math.min(90,Math.max(r-l,t-b)*.07));var em=size*25.4/72;
 var result={lines:lines,labels:labels,size:size,total:total,ordered:[]};
 if(angle){
  if(n!==2)fail('请选两条直线或一条两段折线');
  var first=edges[0],second=edges[1],u=sub(first.z,first.a),w=sub(second.z,second.a),det=cross(u,w);
  if(Math.abs(det)<1e-9*first.len*second.len)fail('两线平行或重合，没有唯一交点');
  var f=cross(sub(second.a,first.a),w)/det,o=[first.a[0]+u[0]*f,first.a[1]+u[1]*f];
  function ray(e){var p=distance(o,e.a)>distance(o,e.z)?e.a:e.z;return Math.atan2(p[1]-o[1],p[0]-o[0])}
  var aa=ray(first),sweep=ray(second)-aa;
  if(sweep>pi)sweep-=2*pi;if(sweep< -pi)sweep+=2*pi;
  if(origin===3){if(sweep>0)sweep-=2*pi;else sweep+=2*pi}
  else if(origin===4){if(sweep>0)sweep-=pi;else sweep+=pi}
  else if(origin===1&&Math.abs(sweep)>pi/2||origin===2&&Math.abs(sweep)<pi/2)sweep+=sweep>0?-pi:pi;
  if(origin>=5){
   // Every physical half-line contributes one ray. A T has no selectable straight sector.
   var rays=[],circle=2*pi,tol=Math.max(.003,Math.min(first.len,second.len)*.00005);
   function collect(edge,idx){
    var near=Math.min(tol,edge.len*.1),sides=[edge.a,edge.z];
    var inside=distance(o,edge.a)+distance(o,edge.z)<=edge.len+near;
    for(var m=0;m<2;m++){
     var tip=sides[m],span=distance(o,tip);
     if(span<=near)continue;
     if(!inside&&span<distance(o,sides[1-m]))continue;
     var theta=Math.atan2(tip[1]-o[1],tip[0]-o[0]);
     if(Math.abs(theta)<1e-8)theta=0;
     if(theta<0)theta+=circle;
     rays.push({a:theta,edge:idx,len:span})
    }
   }
   collect(first,0);collect(second,1);
   rays.sort(function(p,q){return p.a-q.a});
   var sectors=[],lo=0,hi=0,signature='',fields=[];
   for(i=0;i<rays.length;i++){
    var ra=rays[i],rb=rays[(i+1)%rays.length];
    if(ra.edge===rb.edge)continue;
    var arc=rb.a-ra.a;if(arc<0)arc+=circle;
    var idx=sectors.length;
    sectors.push({a:ra.a,span:arc,first:ra,second:rb});
    if(arc<sectors[lo].span-1e-8)lo=idx;
    if(arc>sectors[hi].span+1e-8)hi=idx;
    fields.push((ra.a*180/pi).toFixed(7)+','+(arc*180/pi).toFixed(7));
   }
   if(sectors.length<2)fail('交点不明确，请检查线段端点');
   signature=fields.join(':');
   var checksum=17;
   for(i=0;i<signature.length;i++)checksum=(checksum*31+signature.charCodeAt(i))%1000000007;
   if(origin===5){result.preview='DBANG:'+checksum+':'+lo+':'+hi+':'+signature;return result}
   var pick=lo;
   if(origin===7)pick=hi;
   if(origin>=10){
    pick=origin-10;
    if(!sectors[pick]||Number(args[7])!==checksum)fail('线段方向或交点已变化，请重新读取线段');
   }
   var chosen=sectors[pick];
   aa=chosen.a;sweep=chosen.span;
  }
  if(distance(o,first.a)>Math.max(r-l,t-b)*12)fail('交点过远，请延长直线后再标注');
  var R=Math.max(gap,em*1.7,Math.min(first.len,second.len)*.24);
  if(chosen)R=Math.min(R,Math.min(chosen.first.len,chosen.second.len)*.85);
  function polar(x,rad){return [o[0]+rad*Math.cos(x),o[1]+rad*Math.sin(x)]}
  var steps=Math.ceil(Math.abs(sweep)*14)+2;
  for(i=0;i<steps;i++)line(polar(aa+sweep*i/steps,R),polar(aa+sweep*(i+1)/steps,R));
  for(i=0;i<2;i++){
   var which=i;
   if(chosen){which=chosen.first.edge;if(i===1)which=chosen.second.edge}
   var e=edges[which],end=polar(aa+i*sweep,R+em*.45);
   if(distance(end,e.a)+distance(end,e.z)>e.len+.001)line(o,end);
   if(distance(o,e.a)+distance(o,e.z)>e.len+.001)line(o,distance(o,e.a)<distance(o,e.z)?e.a:e.z)
  }
  var pos=polar(aa+sweep/2,R+em*2.6);result.name=fmt(Math.abs(sweep)*180/pi)+'°';text(result.name,pos[0],pos[1]);return result
 }
 var closed=paths[0].closed;
 if(args[0]==='total'){
  result.name=fmt(total)+' mm';text('L = '+result.name,(l+r)/2,b-gap-em);return result
 }
 if(args[0]==='arcs'){
  var mark=[],arcs=0,placed=[];
  for(i=0;i<n;i++)if(edges[i].r){
   mark[i]=true;arcs++;
   for(j=-1;j<=1;j+=2){var adj=i+j;if(closed)adj=(adj+n)%n;
    if(edges[adj]&&!edges[adj].curve)mark[adj]=true}
  }
  if(!arcs)fail('没有找到圆角弧段，请选含圆角的单条路径');
  for(i=0;i<n;i++)if(mark[i]){
   var seg=edges[i],A=seg.a,B=seg.z,midpoint=[(A[0]+B[0])/2,(A[1]+B[1])/2];
   var anchor=seg.mid||midpoint,side=area>0?1:-1,normal=seg.r?sub(anchor,midpoint):[(B[1]-A[1])*side,(A[0]-B[0])*side];
   var mag=distance(normal,[0,0]);if(!mag)continue;
   var nx=normal[0]/mag,ny=normal[1]/mag;
   var value=(seg.r?'S = ':'')+fmt(seg.len),hw=em*.34*value.length;
   var offset=gap+em+Math.abs(nx)*hw,xx,yy,collision;
   do{
    xx=anchor[0]+nx*offset;yy=anchor[1]+ny*offset;collision=false;
    for(j=0;j<placed.length;j++)if(Math.abs(xx-placed[j][0])<hw+placed[j][2]+em*.6&&Math.abs(yy-placed[j][1])<1.5*em){collision=true;break}
    offset+=em*1.6;
   }while(collision);
   placed.push([xx,yy,hw]);text(value,xx,yy);
   if(seg.r){
    line(anchor,[xx-nx*(hw*Math.abs(nx)+em*.62),yy-ny*(hw*Math.abs(nx)+em*.62)]);
    line(A,[A[0]+nx*em*.55,A[1]+ny*em*.55]);line(B,[B[0]+nx*em*.55,B[1]+ny*em*.55]);
   }else{
    var U=[A[0]+nx*gap,A[1]+ny*gap],V=[B[0]+nx*gap,B[1]+ny*gap];
    line(A,U);line(B,V);line(U,V)
   }
  }
  result.name=arcs+' arcs';return result
 }
 var ref=[origin===2||origin===3?r:l,origin===0||origin===3?b:t],start=0,best=Infinity;
 if(origin!==4)for(i=0;i<(closed?n:2);i++){
  var dist=distance(ref,closed?edges[i].a:i?edges[n-1].z:edges[0].a);
  if(dist<best-1e-7){best=dist;start=i}
 }
 var rev=closed?(dir===3||dir===0&&area>0||dir===1&&area<0):(dir===3?!start:dir===2?false:!!start);
 var x=l,y=b-gap-em,rows=[],maxRow=0;
 line([x,y],[x+total,y]);
 for(i=0;i<=n;i++){
  line([x,y-em*.35],[x,y+em*.35]);if(i===n)break;
  var index=closed?(start+(rev?-i-1:i)+n)%n:rev?n-1-i:i;
  e=edges[index];result.ordered.push(e);
  var str=fmt(e.len)+(e.r?' (R'+Number(e.r.toFixed(3))+')':''),cx=x+e.len/2,half=em*(str.length*.34+.6),row=0;
  while(rows[row]!==undefined&&rows[row]>cx-half)row++;
  rows[row]=cx+half;maxRow=Math.max(maxRow,row);
  var cy=y-em*(1.2+row*1.6);
  if(row)line([cx,y],[cx,cy+em*.65]);text(str,cx,cy);x+=e.len;
 }
 result.name=fmt(total)+' mm';text('L = '+result.name,l+total/2,y-em*(3.4+maxRow*1.6));return result
}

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

  try {
    if (!host.Documents.Count) fail('先打开一个 CorelDRAW 文档。');
    doc=host.ActiveDocument; range=host.ActiveSelectionRange;layer=host.ActiveLayer;
    var action='__TOOL_REQUEST__';
    var auditing=action.indexOf("CDRBOX1:audit:")===0;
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
