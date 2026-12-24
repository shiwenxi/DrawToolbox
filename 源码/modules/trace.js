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
