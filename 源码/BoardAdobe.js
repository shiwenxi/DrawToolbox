// ExtendScript ES3. Coordinates are mm from the document origin, y down.
(function(request,kind,photoFile){
function fail(s){throw new Error(s)}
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
  var candidate=edges[0].a;
  if(closed)candidate=edges[i].a;
  else if(i)candidate=edges[n-1].z;
  var dist=distance(ref,candidate);
  if(dist<best-1e-7){best=dist;start=i}
 }
 var rev=dir===3;
 if(closed){
  if(dir===0)rev=area>0;
  if(dir===1)rev=area<0;
 }else{
  if(dir===3)rev=!start;
  else if(dir===2)rev=false;
  else rev=start!==0;
 }
 var x=l,y=b-gap-em,rows=[],maxRow=0;
 line([x,y],[x+total,y]);
 for(i=0;i<=n;i++){
  line([x,y-em*.35],[x,y+em*.35]);if(i===n)break;
  var index=i;
  if(closed){
   index=start+i;
   if(rev)index=start-i-1;
   if(index<0)index+=n;
   if(index>=n)index-=n;
  }else if(rev)index=n-1-i;
  e=edges[index];result.ordered.push(e);
  var str=fmt(e.len)+(e.r?' (R'+Number(e.r.toFixed(3))+')':''),cx=x+e.len/2,half=em*(str.length*.34+.6),row=0;
  while(rows[row]!==undefined&&rows[row]>cx-half)row++;
  rows[row]=cx+half;maxRow=Math.max(maxRow,row);
  var cy=y-em*(1.2+row*1.6);
  if(row)line([cx,y],[cx,cy+em*.65]);text(str,cx,cy);x+=e.len;
 }
 result.name=fmt(total)+' mm';text('L = '+result.name,l+total/2,y-em*(3.4+maxRow*1.6));return result
}

function traceAdobe(){
 var paths=[],i,j;
 function vec(v){return [Number(v[0])/scale,(ps?-1:1)*Number(v[1])/scale]}
 function edge(m,n,flip){
  var A=vec(m.anchor),B=vec(m.rightDirection),C=vec(n.leftDirection),D=vec(n.anchor);
  if(flip){B=vec(m.leftDirection);C=vec(n.rightDirection)}
  return {line:false,at:function(t){var u=1-t;function value(k){return u*u*u*A[k]+3*u*u*t*B[k]+3*u*t*t*C[k]+t*t*t*D[k]}return [value(0),value(1)]}}
 }
 function add(s){
  if(s.typename==='CompoundPathItem'){for(var k=0;k<s.pathItems.length;k++)add(s.pathItems[k]);return}
  if(!s.pathPoints)fail('请选择矢量路径');
  var pts=s.pathPoints,parts=[];
  if(ps&&a[2]==='angle'&&s.closed&&pts.length===4){
   // Older line tools outline a stroke with a narrow quadrilateral.
   var corners=[],lengths=[],idx;
   for(idx=0;idx<4;idx++)corners.push(vec(pts[idx].anchor));
   function span(p,q){var dx=p[0]-q[0],dy=p[1]-q[1];return Math.sqrt(dx*dx+dy*dy)}
   function middle(p,q){return [(p[0]+q[0])/2,(p[1]+q[1])/2]}
   for(idx=0;idx<4;idx++)lengths.push(span(corners[idx],corners[(idx+1)%4]));
   var shortIndex=lengths[0]<lengths[1]?0:1;
   if(Math.min(lengths[0],lengths[1])*5<Math.max(lengths[0],lengths[1])&&Math.abs(lengths[2]-lengths[0])<.02&&Math.abs(lengths[3]-lengths[1])<.02){
    var end1=middle(corners[shortIndex],corners[shortIndex+1]),end2=middle(corners[shortIndex+2],corners[(shortIndex+3)%4]);
    paths.push({closed:false,parts:[{line:true,at:function(t){if(t)return end2;return end1}}]});return;
   }
  }
  // Native Photoshop shapes and imported paths can expose opposite handle orders.
  var flip=false,score=0,count=pts.length-(s.closed?0:1),q;
  if(ps){
   for(q=0;q<count;q++){
    var m=pts[q],n=pts[(q+1)%pts.length],from=m.anchor,to=n.anchor;
    for(var axis=0;axis<2;axis++){
     score+=(to[axis]-from[axis])*(m.rightDirection[axis]-m.leftDirection[axis]+n.rightDirection[axis]-n.leftDirection[axis]);
    }
   }
   flip=score<0
  }
  if(ps&&a[2]==='angle'&&pts.length===2)count=1;
  for(q=0;q<count;q++)parts.push(edge(pts[q],pts[(q+1)%pts.length],flip));
  paths.push({parts:parts,closed:s.closed})
 }
 if(ps&&a[2]==='angle'&&sel.length>1){
  if(sel.length!==2)fail('请只选两个直线形状图层');
  var original=d.activeLayer;
  try{
   for(i=0;i<2;i++){
    d.activeLayer=sel[i];var mask=null;
    for(j=0;j<d.pathItems.length;j++)if(d.pathItems[j].kind===PathKind.VECTORMASK){mask=d.pathItems[j];break}
    if(!mask||mask.subPathItems.length!==1)fail('请选两个矢量直线形状图层，每层一条线');
    add(mask.subPathItems[0]);
   }
  }finally{
   var alternate=sel[0];if(alternate.id===original.id)alternate=sel[1];
   d.activeLayer=alternate;
   var ref=new ActionReference(),restore=new ActionDescriptor();
   ref.putIdentifier(charIDToTypeID('Lyr '),original.id);restore.putReference(charIDToTypeID('null'),ref);
   restore.putEnumerated(stringIDToTypeID('selectionModifier'),stringIDToTypeID('selectionModifierType'),stringIDToTypeID('addToSelection'));
   restore.putBoolean(charIDToTypeID('MkVs'),false);executeAction(charIDToTypeID('slct'),restore,DialogModes.NO);
  }
 }else if(ps){
  var path=null;
  for(i=0;i<d.pathItems.length;i++){
   var pp=d.pathItems[i];
   if(pp.kind===PathKind.VECTORMASK){path=pp;break}
   if(pp.kind===PathKind.WORKPATH)path=pp
  }
  if(!path){
   try{var ar=new ActionReference();ar.putEnumerated(charIDToTypeID('Path'),charIDToTypeID('Ordn'),charIDToTypeID('Trgt'));
   var desc=executeActionGet(ar),keyName=charIDToTypeID('PthN');
   if(desc.hasKey(keyName))path=d.pathItems.getByName(desc.getString(keyName))}catch(noActive){}
   if(!path&&d.pathItems.length===1&&d.pathItems[0].kind===PathKind.NORMALPATH)path=d.pathItems[0]
  }
  if(!path)fail('PS 请选矢量蒙版或创建工作路径，夹角请放在同一路径中');
  for(i=0;i<path.subPathItems.length;i++)add(path.subPathItems[i])
 }else for(i=0;i<sel.length;i++)add(sel[i]);
 var plan=tracePlan(paths,a.slice(2)),col=a[8],dx=0,dy=0;
 if(plan.preview)return plan.preview;
 if(ps){
  var left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,em=plan.size/pt;
  function include(x,y,w,h){left=Math.min(left,x-w);right=Math.max(right,x+w);top=Math.min(top,-y-h);bottom=Math.max(bottom,-y+h)}
  for(i=0;i<plan.lines.length;i++){var line=plan.lines[i];include(line[0],line[1],.3,.3);include(line[2],line[3],.3,.3)}
  for(j=0;j<plan.labels.length;j++){var lab=plan.labels[j];include(lab[1],lab[2],lab[0].length*em*.35,em)}
  if(right-left>page[2]||bottom-top>page[3])fail('画布放不下原比例标注，请扩大画布');
  if(a[2]==='arcs'&&(left<0||top<0||right>page[2]||bottom>page[3]))fail('圆角标注超出画布，请留白或减小间距和字号');
  dx=Math.max(-left,Math.min(0,page[2]-right));dy=Math.max(-top,Math.min(0,page[3]-bottom))
 }
 start('DrawToolbox '+plan.name);paintLayer('Dimensions');
 for(i=0;i<plan.lines.length;i++){var v=plan.lines[i];segment(v[0]+dx,-v[1]+dy,v[2]+dx,-v[3]+dy,col,Math.max(.12,plan.size*.012))}
 for(j=0;j<plan.labels.length;j++){var h=plan.labels[j];label(h[0],h[1]+dx,-h[2]+dy,plan.size,col)}
 return a[2]==="arcs"?"已标注 "+plan.labels.length+" 段，含弧长与相邻直线":"已标注 "+plan.name
}

var eanLeft=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'],eanParity=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
// EAN-13. Units are millimetres; the two heights are measured from the same top edge.
function eanBits(digits){
  if(!/^\d{13}$/.test(digits))fail('请输入 13 位 EAN-13。');
  var sum=0,i;
  for(i=0;i<13;i++)sum+=Number(digits[i])*(i%2?3:1);
  if(sum%10)fail('EAN-13 校验位有误。');
  var l=eanLeft;
  var p=eanParity[+digits[0]];
  var bits='101';
  for(i=1;i<=12;i++){
    if(i===7)bits+='01010';
    var v=l[+digits[i]];
    if(i>6||p[i-1]==='G')v=v.replace(/[01]/g,function(c){return c==='1'?'0':'1';});
    if(i<=6&&p[i-1]==='G')v=v.split('').reverse().join('');
    bits+=v;
  }
  return bits+'101';
}

// Read-only sampling. Corel's converted quadrants are cubic Beziers, not
// exact arcs. CDR 2025 uses a different cubic for rectangle corners.
function curveDimensions(shape,box,diameter,corner,emit){
  var paths=shape.Curve&&shape.Curve.SubPaths;
  var path=null,count=paths?Number(paths.Count):0;
  if(count===1)path=paths.Item(1);
  else{
    // Corel returns area in document units squared. Holes may have reversed winding.
    var largest=0;
    for(var pi=1;pi<=count;pi++){
      var candidate=paths.Item(pi);
      if(!candidate.Closed)continue;
      var size=Math.abs(Number(candidate.Area));
      if(isFinite(size)&&size>largest){largest=size;path=candidate;}
    }
    if(!path)fail('没有可标注的闭合外轮廓。');
    var rect=path.BoundingBox;
    box.l=Number(rect.x);box.b=Number(rect.y);
    box.r=box.l+Number(rect.Width);box.t=box.b+Number(rect.Height);
    if(!(box.r>box.l&&box.t>box.b))fail('无法读取外轮廓尺寸。');
  }
  var segments=path.Segments,n=Number(segments.Count);
  if(!path.Closed||!(n>=2&&n<=512))fail('请选择闭合的转曲正圆或带圆角的轮廓（最多 512 段）。');
  var w=box.r-box.l,h=box.t-box.b,cx=box.l+w/2,cy=box.b+h/2;
  var parts=[],points=[],straight=false,area=0,tau=2*Math.PI;
  function norm(x,y){return Math.sqrt(x*x+y*y);}
  function point(seg,t){
    var p=seg.GetPointAt(t),x=Number(p.x===undefined?p.X:p.x),y=Number(p.y===undefined?p.Y:p.y);
    if(!isFinite(x)||!isFinite(y))fail('无法读取轮廓坐标。');
    return [x,y];
  }
  for(var i=1;i<=n;i++){
    var seg=segments.Item(i),line=Number(seg.Type)===0,m=line?1:12,ps=[];
    if(line)straight=true;
    for(var j=0;j<=m;j++){
      var p=point(seg,j/m);
      if(j){
        var q=ps[j-1];
        area+=(q[0]-cx)*(p[1]-cy)-(q[1]-cy)*(p[0]-cx);
      }
      ps.push(p);if(j<m)points.push(p);
    }
    parts.push({line:line,ps:ps});
  }
  if(!isFinite(area)||Math.abs(area)<1e-10)fail('曲线轮廓无效。');
  var sign=area>0?1:-1;
  // Reject reversals, flat sides, missing sectors and unequal radii.
  function follows(list,x,y,r,sweep){
    var a=0,last,err=Math.max(.0002,r*(sweep===tau?.0017:.002));
    for(var i=0;i<list.length;i++){
      var dx=list[i][0]-x,dy=list[i][1]-y;
      if(Math.abs(norm(dx,dy)-r)>err)return false;
      var angle=Math.atan2(dy,dx);
      if(i){
        var delta=sign*(angle-last);
        if(delta>Math.PI)delta-=tau;
        if(delta< -Math.PI)delta+=tau;
        if(delta<-.00005||delta>.55)return false;
        a+=delta;
      }
      last=angle;
    }
    return Math.abs(a-sweep)<.0001;
  }
  if(!straight&&Math.abs(w-h)<=Math.max(.0002,.000003*Math.max(w,h))){
    var radius=(w+h)/4;
    // For four equally spaced conversion nodes, use the anchor diameter
    // rather than the bounding box of a rotated cubic approximation.
    if(n===4){
      var anchor=norm(points[0][0]-cx,points[0][1]-cy);
      var anchors=[],ok=true;for(var ai=0;ai<parts.length;ai++){var ap=parts[ai].ps[0];anchors[ai]=norm(ap[0]-cx,ap[1]-cy);if(Math.abs(anchors[ai]-anchor)>=.0002)ok=false;}if(ok)radius=anchor;
      else if(Math.abs(anchors[0]-anchors[2])<.0002&&Math.abs(anchors[1]-anchors[3])<.0002&&Math.abs(anchors[0]-anchors[1])>.0004)fail('椭圆不支持圆形标注。');
    }
    if(follows(points.concat([points[0]]),cx,cy,radius,tau)){
      emit(cx,cy,radius,1,1);return;
    }
  }
  if(diameter)fail('轮廓不是完整正圆，已取消直径标注。');
  // Look for convex 90-degree fillets. A quadrant can span several
  // consecutive segments, including a split at the path's closing node.
  var found=0,used=[];
  for(i=0;i<n;i++){
    if(used[i]||parts[i].line)continue;
    var list=[],start=parts[i].ps[0];
    for(var step=0;step<Math.min(n-1,64);step++){
      var index=(i+step)%n,part=parts[index];
      if(part.line||used[index])break;
      list=list.concat(part.ps.slice(step?1:0));
      var end=list[list.length-1],dx=end[0]-start[0],dy=end[1]-start[1],r=norm(dx,dy)*Math.SQRT1_2;
      if(r<.001)continue;
      var x=start[0]+(dx-sign*dy)/2,y=start[1]+(dy+sign*dx)/2;
      if(!follows(list,x,y,r,Math.PI/2))continue;
      var u=sign*dy/(2*r*Math.SQRT1_2),v=-sign*dx/(2*r*Math.SQRT1_2);
      // Both adjacent edges must be tangent; independent pointed arcs
      // and round-looking lobes are not rectangular fillets.
      function tangent(a,b,at){
        var vx=b[0]-a[0],vy=b[1]-a[1],len=norm(vx,vy);
        if(len<1e-9)return false;
        return sign*((at[0]-x)*vy-(at[1]-y)*vx)/(r*len)>.995;
      }
      var prev=parts[(i+n-1)%n].ps,next=parts[(index+1)%n].ps;
      if(!tangent(prev[prev.length-2],start,start)||!tangent(end,next[1],end))continue;
      for(var t=0;t<=step;t++)used[(i+t)%n]=true;
      var id=(v>=0?'u':'l')+(u>=0?'r':'l');
      if(corner==='all'||corner===id){emit(x,y,r,u,v,true);found++;}
      break;
    }
  }
  if(!found)fail('没有识别到该位置的 90° 圆角或正圆，可选择「全部圆角」重试。');
}

function unpackText(token){
  if(!/^B[0-9A-F]{90}$/.test(token))fail('文字排版参数错误。');
  var runs=[];
  for(var i=0;i<3;i++){
    var run=[];
    for(var j=0;j<5;j++)run.push((parseInt(token.substr(1+30*i+6*j,6),16)-8388608)/1000);
    if(!(run[1]>0&&run[2]>0&&run[1]<700&&run[2]<=200&&Math.abs(run[4])<=2000))fail('文字尺寸超出范围。');
    runs.push(run);
  }
  return runs;
}

var ps=kind==='PS',d,oldUnits,history,sel=[],page,output=null,saveSel=null,changed=false;
var a=request.split(':'),op=a[1],pt=72/25.4,scale,white='C0M0Y0K0',black='C0M0Y0K100';
function list(o){var z=[];for(var i=0,n=o.length;i<n;i++)z.push(o[i]);return z}
function box(v){return ps?[v[0].as('px')/scale,v[1].as('px')/scale,v[2].as('px')/scale,v[3].as('px')/scale]:[v[0]/pt,-v[1]/pt,v[2]/pt,-v[3]/pt]}
function bounds(p){if(!ps&&p.typename==="TextFrame"&&output&&p.parent===output){var outline=p.duplicate().createOutline();try{return box(outline.geometricBounds)}finally{outline.remove()}}return box(ps?p.bounds:p.geometricBounds)}
function union(items){
 if(!items.length)fail('请先选择对象');var b=bounds(items[0]);
 for(var i=1;i<items.length;i++){var v=bounds(items[i]);for(var k=0;k<4;k++)b[k]=k<2?Math.min(b[k],v[k]):Math.max(b[k],v[k])}return b
}
function ink(code){
 var v=code.match(/\d+/g);if(!v||v.length!==4)fail('无效的四色值');
 var color=ps?new SolidColor():new CMYKColor(),c=ps?color.cmyk:color;
 c.cyan=+v[0];c.magenta=+v[1];c.yellow=+v[2];c.black=+v[3];return color
}
function start(name){
 if(output)return output;
 if(ps){
   try{var b=d.selection.bounds;if(b){saveSel=d.channels.add();d.selection.store(saveSel);d.activeChannels=d.componentChannels;d.selection.deselect()}}catch(e){if(saveSel)throw e}
   output=d.layerSets.add()
 }else output=d.groupItems.add();
 output.name=name;changed=true;return output
}
function px(x){return UnitValue(x*scale,'px')}
function polygon(coords,col){
 if(ps){
  var pts=[];for(var i=0;i<coords.length;i++)pts.push([Math.round(coords[i][0]*scale),Math.round(coords[i][1]*scale)]);
  d.selection.select(pts,SelectionType.REPLACE,0,false);d.selection.fill(ink(col));d.selection.deselect();return
 }
 var path=output.pathItems.add(),points=[];
 for(var j=0;j<coords.length;j++)points.push([coords[j][0]*pt,-coords[j][1]*pt]);
 path.setEntirePath(points);path.closed=true;path.stroked=false;path.filled=true;path.fillColor=ink(col);return path
}
function paintLayer(name){
 if(ps){var layer=output.artLayers.add();layer.name=name;d.activeLayer=layer}
}
function rect(x,y,w,h,c){return polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c)}
function segment(x,y,X,Y,c,width){
 var dx=X-x,dy=Y-y,len=Math.sqrt(dx*dx+dy*dy);if(!len)return;
 if(!ps){
  var stroke=output.pathItems.add();
  stroke.setEntirePath([[x*pt,-y*pt],[X*pt,-Y*pt]]);
  stroke.closed=false;stroke.filled=false;stroke.stroked=true;stroke.strokeColor=ink(c);
  stroke.strokeWidth=(width||.21)*pt;stroke.strokeDashes=[];stroke.strokeCap=StrokeCap.BUTTENDCAP;
  return stroke
 }
 var n=Math.max(width||.21,1.5/scale)/2/len,u=-dy*n,v=dx*n;
 polygon([[x+u,y+v],[X+u,Y+v],[X-u,Y-v],[x-u,y-v]],c)
}
function pointer(x,y,u,v,c,z){
 if(!ps){segment(x,y,x+(u-v*.26)*z,y+(v+u*.26)*z,c);segment(x,y,x+(u+v*.26)*z,y+(v-u*.26)*z,c);return}
 polygon([[x,y],[x+(u-v*.26)*z,y+(v+u*.26)*z],[x+(u+v*.26)*z,y+(v-u*.26)*z]],c)}
function fontFor(name){
 if(!name)return null;
 var fallback=null,fonts=ps?app.fonts:app.textFonts;for(var i=0;i<fonts.length;i++){var f=fonts[i];if(f.name===name||f.postScriptName===name)return f;if(f.family===name){if(/^(regular|normal|book|roman|常规|标准)$/i.test(f.style))return f;if(!fallback)fallback=f}}
 return fallback
}
function label(str,x,y,size,col,font,h,w){
 var item,t,ts=size;
 if(ps){item=output.artLayers.add();item.kind=LayerKind.TEXT;t=item.textItem;t.contents=str;t.position=[px(x),px(y)];t.color=ink(col);if(font)t.font=font.postScriptName}
 else{item=output.textFrames.add();item.contents=str;t=item.textRange.characterAttributes;t.fillColor=ink(col);if(font)t.textFont=font;item.position=[x*pt,-y*pt]}
 function setSize(){t.size=ps?UnitValue(ts,'pt'):ts}
 setSize();
 var b=bounds(item);
 if(h){
  for(var i=0;i<3&&b[3]>b[1];i++){ts*=h/(b[3]-b[1]);setSize();b=bounds(item);if(Math.abs(b[3]-b[1])<.01)break}
  if(w){var tracking=Math.round((w-b[2]+b[0])*1000*pt/ts/(str.length-1));if(tracking< -500||tracking>5000)fail('请调整字距或更换字体');for(var k=0;k<3;k++){t.tracking=tracking;b=bounds(item);var delta=Math.round((w-b[2]+b[0])*1000*pt/ts/(str.length-1));if(!delta)break;tracking+=delta}}
 }
 var dx=x-(b[0]+b[2])/2,dy=y-(b[1]+b[3])/2;
 if(ps)item.translate(px(dx),px(dy));else item.translate(dx*pt,-dy*pt);
 return item
}
function measure(){
 var gap=+a[4],dp=+a[5],size=+a[6]||12,col=a[7],jobs=[],i;
 if(!sel.length)fail('请选中图形或图层');
 function add(b){if(b[2]<=b[0]||b[3]<=b[1])fail('选区没有有效尺寸');jobs.push(b)}
 if(op==='measure'){
   if(a[2]==='total')add(union(sel));else for(i=0;i<sel.length;i++)add(bounds(sel[i]))
 }else for(i=0;i<sel.length;i++)radial(sel[i],jobs);
 start('DrawToolbox • '+op);
 for(i=0;i<jobs.length;i++){
   var b=jobs[i],l=b[0],t=b[1],r=b[2],bt=b[3],x=l-gap,y=t-gap,z=Math.min(2,gap*.5),pad=size/pt*.8;
   if(op==='radial'){
    var u=b[3],v=b[4],direction=a[2]==='dia'?-1:0,X=l+r*u,Y=t+r*v;
    paintLayer('R / Φ');segment(l+direction*r*u,t+direction*r*v,X+gap*u,Y+gap*v,col);
    pointer(X,Y,-u,-v,col,z);if(direction)pointer(l-r*u,t-r*v,u,v,col,z);
    label((direction?'Φ':'R')+(r*(direction?2:1)).toFixed(dp)+' mm',X+gap*u,Y+gap*v-pad,size,col);continue
   }
   if(a[3]!=='h'){
    paintLayer('Width');segment(l,t,l,y-1,col);segment(r,t,r,y-1,col);segment(l,y,r,y,col);
    pointer(l,y,1,0,col,z);pointer(r,y,-1,0,col,z);label((r-l).toFixed(dp)+' mm',(l+r)/2,y-pad,size,col)
   }
   if(a[3]!=='w'){
    paintLayer('Height');segment(l,t,x-1,t,col);segment(l,bt,x-1,bt,col);segment(x,t,x,bt,col);
    pointer(x,t,0,1,col,z);pointer(x,bt,0,-1,col,z);label((bt-t).toFixed(dp)+' mm',x-pad*2.5,(t+bt)/2,size,col)
   }
 }
 return '已标注 '+jobs.length+' 项'
}
function radial(s,jobs){
 var p=s,b=bounds(s),i;
 if(ps){
  if(s.typename!=='ArtLayer'||s.kind!==LayerKind.SOLIDFILL)fail('请选择纯色矢量形状层');
  p=null;for(i=0;i<d.pathItems.length;i++)if(d.pathItems[i].kind===PathKind.VECTORMASK)p=d.pathItems[i];
  if(!p)fail('PS 请选中带矢量蒙版的形状图层');
  var max=-1;
  for(i=0;i<p.subPathItems.length;i++){var path=p.subPathItems[i];if(!path.closed)continue;var bb=[1e8,1e8,-1e8,-1e8];
   for(var j=0;j<path.pathPoints.length;j++){var q=path.pathPoints[j].anchor;for(var k=0;k<4;k++)bb[k]=k<2?Math.min(bb[k],q[k%2]/scale):Math.max(bb[k],q[k%2]/scale)}
   var area=(bb[2]-bb[0])*(bb[3]-bb[1]);if(area>max){max=area;b=bb;s=path}
  }p=s
 }else if(s.typename==='CompoundPathItem'){p=null;for(i=0;i<s.pathItems.length;i++){var c=s.pathItems[i];if(c.closed&&(!p||Math.abs(c.area)>Math.abs(p.area)))p=c}if(p)b=bounds(p)}
 if(!p||!p.closed||!p.pathPoints)fail('请选中闭合路径');
 function vec(v){return [v[0]/scale,(ps?-1:1)*v[1]/scale]}
 function cubic(A,B,C,D){
  return {Type:A[0]===B[0]&&A[1]===B[1]&&C[0]===D[0]&&C[1]===D[1]?0:1,GetPointAt:function(t){var u=1-t;function at(k){return u*u*u*A[k]+3*u*u*t*B[k]+3*u*t*t*C[k]+t*t*t*D[k]}return {x:at(0),y:at(1)}}}
 }
 var pts=p.pathPoints,segs=[];
 for(i=0;i<pts.length;i++){var m=pts[i],n=pts[(i+1)%pts.length];segs.push(cubic(vec(m.anchor),vec(ps?m.leftDirection:m.rightDirection),vec(ps?n.rightDirection:n.leftDirection),vec(n.anchor)))}
 var mock={Closed:true,Segments:{Count:segs.length,Item:function(n){return segs[n-1]}}};
 curveDimensions({Curve:{SubPaths:{Count:1,Item:function(){return mock}}}},{l:b[0],r:b[2],t:-b[1],b:-b[3]},a[2]==='dia',a[3],function(x,y,r,u,v,unit){var f=unit?1:Math.SQRT1_2;jobs.push([x,-y,r,u*f,-v*f])})
}
function solid(p,value){
 var sid=stringIDToTypeID;
 if(value){
   var ref=new ActionReference(),set=new ActionDescriptor(),body=new ActionDescriptor(),clr=new ActionDescriptor();
   d.activeLayer=p;ref.putEnumerated(sid('contentLayer'),sid('ordinal'),sid('targetEnum'));set.putReference(sid('null'),ref);
   var c=ink(value).cmyk;
   clr.putDouble(charIDToTypeID('Cyn '),c.cyan);clr.putDouble(charIDToTypeID('Mgnt'),c.magenta);clr.putDouble(charIDToTypeID('Ylw '),c.yellow);clr.putDouble(charIDToTypeID('Blck'),c.black);
   body.putObject(charIDToTypeID('Clr '),charIDToTypeID('CMYC'),clr);set.putObject(sid('to'),sid('solidColorLayer'),body);executeAction(sid('set'),set,DialogModes.NO);return
 }
 var r=new ActionReference();r.putIdentifier(sid('layer'),p.id);
 var desc=executeActionGet(r).getList(sid('adjustment')).getObjectValue(0).getObjectValue(sid('color')),color=new SolidColor();
 if(desc.hasKey(charIDToTypeID('Rd  '))){
  color.rgb.red=desc.getDouble(charIDToTypeID('Rd  '));color.rgb.green=desc.getDouble(charIDToTypeID('Grn '));color.rgb.blue=desc.getDouble(charIDToTypeID('Bl  '))
 }else{
  color.cmyk.cyan=desc.getDouble(charIDToTypeID('Cyn '));color.cmyk.magenta=desc.getDouble(charIDToTypeID('Mgnt'));color.cmyk.yellow=desc.getDouble(charIDToTypeID('Ylw '));color.cmyk.black=desc.getDouble(charIDToTypeID('Blck'))
 }return color
}
function value(p,stroke,set){
 if(ps){
  if(stroke)return null;
  if(p.kind===LayerKind.TEXT){if(set)p.textItem.color=ink(set);return p.textItem.color}
  if(p.kind===LayerKind.SOLIDFILL)return solid(p,set);return null
 }
 var prop=stroke?'strokeColor':'fillColor';
 if(p.typename==='TextFrame'){var attr=p.textRange.characterAttributes;if(set)attr[prop]=ink(set);return attr[prop]}
 if(p.typename!=='PathItem'||p.guides||p.clipping)return null;
 if(set)p[prop]=ink(set);return p[stroke?'stroked':'filled']?p[prop]:null
}
function channels(c,memo){
 if(!c||c.typename==='NoColor')return null;
 var prefix='C',v;
 if(ps){if(c.model===ColorModel.RGB)prefix='R';c=c.cmyk}
 else if(c.typename==='SpotColor'){prefix='S'+Math.abs(hash(c.spot.name+' '+c.tint))+'X';c=c.spot.color}
 if(c.typename==='RGBColor'){
  if(prefix==='C')prefix='R';
  var rgb=[c.red,c.green,c.blue],cacheKey=prefix+'#'+rgb.join(',');
  if(memo&&memo[cacheKey])return memo[cacheKey];
  v=app.convertSampleColor(ImageColorSpace.RGB,rgb,ImageColorSpace.CMYK,ColorConvertPurpose.defaultpurpose)
 }else if(c.typename==='GrayColor')v=[0,0,0,c.gray];
 else if(c.typename==='CMYKColor'||ps)v=[c.cyan,c.magenta,c.yellow,c.black];else return null;
 for(var i=0;i<4;i++)v[i]=Math.round(v[i]);
 var result=[prefix+v.join('M'),v.join('/')];if(memo&&cacheKey)memo[cacheKey]=result;return result
}
function hash(s){var h=7;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h}
function walk(p,locked,fn){
 if(ps){if(!p.visible)return;locked=locked||p.allLocked;
  if(p.typename==='LayerSet'){var layers=list(p.layers);for(var i=0;i<layers.length;i++)walk(layers[i],locked,fn);return}
 }else{
  if(p.hidden)return;locked=locked||!p.editable||p.locked;
  if(p.typename==='GroupItem'){var children=list(p.pageItems);for(var j=0;j<children.length;j++)walk(children[j],locked,fn);return}
  if(p.typename==='CompoundPathItem')p=p.pathItems[0]
 }
 if(p)fn(p,locked)
}
function cards(colors){
 start('DrawToolbox • CMYK');var x=(page[0]+page[2]-colors.length*26)/2,y=(page[1]+page[3])/2-10;
 for(var i=0;i<colors.length;i++,x+=26){
  paintLayer(colors[i]);rect(x,y,24,16,colors[i]);label(colors[i].match(/\d+/g).join('/'),x+12,y+19,7,black)
 }return '已插入 '+colors.length+' 个色样'
}
function ground(code,lock){
 var name='DrawToolbox BG '+(ps?'Canvas':d.artboards.getActiveArtboardIndex()),old=null;
 var groups=ps?d.layerSets:d.groupItems;
 for(var i=0;i<groups.length;i++)if(groups[i].name===name){if(old)fail('底色组重名');old=groups[i]}
 if(old&&((ps?old.layers:old.pageItems).length!==1||(ps?old.layers:old.pageItems)[0].name!=='DrawToolbox Ground'))fail('原底色组已修改，未覆盖');
 var w=page[2]-page[0],h=page[3]-page[1];
 start(name);paintLayer('DrawToolbox Ground');var shape=rect(page[0],page[1],w,h,code);
 if(ps){
  var last=d.layers[d.layers.length-1];if(last.id!==output.id)output.move(last,last.isBackgroundLayer?ElementPlacement.PLACEBEFORE:ElementPlacement.PLACEAFTER);
  output.allLocked=lock;if(!!output.allLocked!==lock)fail("底色锁定状态设置失败")
 }else{
  shape.name='DrawToolbox Ground';var layer=d.layers[d.layers.length-1];if(layer.locked||!layer.visible)fail('最底层不可编辑');
  output.move(layer,ElementPlacement.PLACEATEND);output.locked=lock;if(!!output.locked!==lock)fail("底色锁定状态设置失败")
 }
 if(old){if(ps)old.allLocked=false;else old.locked=false;old.remove()}
 return 'ground;'+w.toFixed(2)+';'+h.toFixed(2)+';'+(lock?'1':'0')
}
function audit(){
 var scope=+a[2],method=a[3],reply='DBS'+a[4]+';';
 if(method==='ground')return reply+ground(a[5],a[6]!=='0');
 if(method==='cards'){cards(a.slice(5));return reply+'cards;'+(a.length-5)}
 var memo={},roots=scope===0?sel:(ps?list(d.layers):[]),rows=[],table={},count=0,skip=0,fixed=0,matched=[],finger=d.name+'/'+scope+'/'+page.join(','),i;
 function outside(b){return b[0]>=page[2]||b[2]<=page[0]||b[1]>=page[3]||b[3]<=page[1]}
 function visitAI(p,locked,inside){
  if(p.hidden)return;
  var type=p.typename;
  if(type==='CompoundPathItem'){var paths=p.pathItems;if(!paths.length){skip++;return}var first=paths[0];locked=locked||!p.editable||p.locked;p=first;type=p.typename}
  if(!inside&&scope===1){
   var b=box(p.geometricBounds);
   if(outside(b))return;
   inside=b[0]>page[0]&&b[1]>page[1]&&b[2]<page[2]&&b[3]<page[3]
  }
  locked=locked||!p.editable||p.locked;
  if(type==='GroupItem'){
   var kids=p.pageItems;for(var j=0,n=kids.length;j<n;j++)visitAI(kids[j],locked,inside);
  }else inspect(p,locked,type)
 }
 function visitLayers(layers){
  for(var i=0,n=layers.length;i<n;i++){
   var layer=layers[i],items=layer.pageItems;
   for(var j=0,m=items.length;j<m;j++)visitAI(items[j],false,false);
   if(layer.layers.length)visitLayers(layer.layers)
  }
 }
 function inspect(p,locked,type){
  if(++count>10000)fail('对象超过一万，请缩小范围');
  var found=false,attr,identity;
  if(!ps){
   if(type==='PathItem'){if(p.guides||p.clipping){skip++;return}}
   else if(type==='TextFrame'){try{attr=p.textRange.characterAttributes}catch(e){skip++;return}}
   else{skip++;return}
  }
  for(var j=0;j<(ps?1:2);j++){
   var col;try{
    if(!ps&&!attr&&!(j?p.stroked:p.filled))continue;
    col=channels(ps?value(p,j):(attr||p)[j?'strokeColor':'fillColor'],memo)
   }catch(e){col=null}
   if(!col)continue;found=true;var key=col[0],row=table[key];
   if(!row){if(rows.length>=1000)fail('颜色过多');row=table[key]=[key,col[1],0,0];rows.push(row)}
   row[2+j]++;if(!identity)identity=ps?p.id:(p.uuid||count);finger+='|'+identity+key+j+locked;
   if(locked)fixed++;else if(key===a[6]&&(+a[7]===0||+a[7]===j+1))matched.push([p,j])
  }if(!found)skip++
 }
 if(!ps&&scope!==0)visitLayers(d.layers);
 else for(i=0;i<roots.length;i++){if(ps)walk(roots[i],false,inspect);else visitAI(roots[i],false,true)}
 var token='H'+Math.abs(hash(finger));
 if(method==='scan'){
  var data=[reply+'scan',token,count,skip,fixed,rows.length];for(i=0;i<rows.length;i++)data.push(rows[i].join(','));return data.join(';')
 }
 if(a[5]!==token)return reply+'stale';
 if(!matched.length)return reply+'none';
 if(method==='select'){
  if(ps)fail('PS 暂不支持多层同色选择');
  var local=[];for(i=0;i<matched.length;i++){var bb=bounds(matched[i][0]);if(bb[0]<page[2]&&bb[2]>page[0]&&bb[1]<page[3]&&bb[3]>page[1])local.push(matched[i][0])}
  if(!local.length)return reply+'none';d.selection=local;return reply+'select;'+local.length
 }
 if(method!=='replace'||a[6].charAt(0)==='S')fail('不支持此替换');
 var done=0;for(i=0;i<matched.length;i++){try{value(matched[i][0],matched[i][1],a[8]);done++}catch(e){}}
 return reply+'replace;'+done+';'+(matched.length-done)
}
function paperBounds(p){
 var items=ps?p.layers:p.pageItems;
 for(var i=0;i<items.length;i++)if(items[i].name==='Paper')return bounds(items[i]);
 return bounds(p)
}
function stored(p){
 if(!p||(ps?p.typename!=='LayerSet':p.typename!=='GroupItem'))return '';
 var v=ps?p.name:p.note;return v&&/^EAN13:\d{13}:/.test(v)?v:''
}
function barcode(){
 var code=a[3],bits=eanBits(code),g=+a[4],s=+a[5],l=+a[6],r=+a[7],top=+a[8],bot=+a[9],unit=+a[11],height=+a[12],pitch=+a[13]||unit*7,gap=+a[14],lead=+a[15]||l/2;
 var centered=a[a.length-1]==='C',runs=a[16].charAt(0)==='B'?unpackText(a[16]):null;
 var w=l+r+95*unit,h=top+g+bot,x=(page[0]+page[2]-w)/2,y=(page[1]+page[3]-h)/2,old=null,name='',i;
 if(a[2]==='edit'){
   if(sel.length!==1||!stored(sel[0]))fail('请选中本工具生成的条码组');
   old=sel[0];var box0=paperBounds(old);x=(box0[0]+box0[2]-w)/2;y=(box0[1]+box0[3]-h)/2
 }
 for(i=0;i<a[10].length;i+=4)name+=String.fromCharCode(parseInt(a[10].substr(i,4),16));
 var font=fontFor(name);if(!font)fail('请在目标软件安装所选字体');
 var meta='EAN13:'+a.slice(3).join(':');
 if(ps&&meta.length>250)fail('字体名与排版信息过长，请稍调字距后重试');
 if(ps&&(x<0||y<0||x+w>page[2]+.01||y+h>page[3]+.01||unit*scale<1))fail('请扩大画布或提高分辨率');
 start(ps?meta:'EAN-13 '+code);if(!ps)output.note=meta;
 paintLayer('Paper');var paper=rect(x,y,w,h,white);if(!ps)paper.name='Paper';
 var X=x+l,Y=y+top;
 if(centered){lead=+a[15]||unit*5.5;X=x+(w-95*unit+lead+height*.33)/2;Y=y+(h-Math.max(g,s+height+gap))/2}
 var bg=ps?output.layers[0]:output.pageItems[0];paintLayer('K100');
 for(i=0;i<95;){
   if(bits.charAt(i)!=='1'){i++;continue}
   var at=i;while(i<95&&bits.charAt(i)==='1')i++;
   rect(X+at*unit,Y,(i-at)*unit,at<3||at>=92||at>=45&&at<50?g:s,black)
 }
 for(i=0;i<3;i++){
  var run=runs&&runs[i],th=run?run[2]:height,offset=run?run[0]:(i?unit*(i===1?24:71):-lead),tw=run?run[1]:5*pitch+Math.min(unit*5.75,th*.66);
  var item=label(i?code.substr(i===1?1:7,6):code.charAt(0),X+offset,Y+s+(run?run[3]:gap)+th/2,th*pt*1.3,black,font,th,i?tw:0);
  var b=bounds(item);if((!centered&&(b[0]<x-.2||b[2]>x+w+.2||b[3]>y+h+.2))||(i&&b[2]-b[0]>unit*42+.25))fail('数字放不下，请调整字高或边距 '+i+' '+(b[2]-b[0]).toFixed(2))
 }
 if(centered){
   var parts=list(ps?output.layers:output.pageItems);parts.pop();var content=union(parts);
   if(content[2]-content[0]>w+.1||content[3]-content[1]>h+.1)fail('内容超出白框');
   var dx=x+(w-content[0]-content[2])/2,dy=y+(h-content[1]-content[3])/2;
   for(i=0;i<parts.length;i++){if(ps)parts[i].translate(px(dx),px(dy));else parts[i].translate(dx*pt,-dy*pt)}
 }
 if(old)old.remove();
 if(ps)d.activeLayer=output;else d.selection=[output];
 return '已生成 EAN-13 '+code
}
function readCode(){
 if(!sel.length)fail('请选中条码或条码图层');
 var saved=sel.length===1?stored(sel[0]):'';
 if(saved){
   if(op==='eanscan')return 'DBSCAN:'+saved.split(':')[1];
   var fields=saved.split(':'),b=paperBounds(sel[0]),sx=(b[2]-b[0])/(+fields[4]+ +fields[5]+95*fields[9]),sy=(b[3]-b[1])/(+fields[2]+ +fields[6]+ +fields[7]);
   if(Math.abs(sx-1)>.005||Math.abs(sy-1)>.005){
    for(var i=2;i<=13;i++)if(i!==8)fields[i]=(+fields[i]*(i===4||i===5||i===9||i===11||i===13?sx:sy)).toFixed(i===9?6:3);
    if(fields[14]&&fields[14].charAt(0)==='B'){
      var spans=unpackText(fields[14]),token='B';
      for(var j=0;j<3;j++)for(var k=0;k<5;k++){
        var factor=k<2?sx:k<4?sy:1;
        var raw=Math.round(spans[j][k]*factor*1000)+8388608;
        if(raw<0||raw>16777215)fail('缩放后数字尺寸超出范围');
        token+=('00000'+raw.toString(16).toUpperCase()).slice(-6)
      }
      fields[14]=token;
    }
   }
   if(fields[14]&&fields[14].charAt(0)==='B'&&fields[15]==='A')fields.pop();
   return fields.join(':')
 }
 var z=union(sel),w=z[2]-z[0],h=z[3]-z[1],file=new File(photoFile);
 if(!(w>0&&h>0))fail('请选完整的条码');
 if(ps){
  var copy=d.duplicate('DrawToolbox read');
  try{
   copy.crop([px(z[0]),px(z[1]),px(z[2]),px(z[3])]);copy.flatten();
   copy.changeMode(ChangeMode.RGB);copy.bitsPerChannel=BitsPerChannelType.EIGHT;
   copy.saveAs(file,new PNGSaveOptions(),true,Extension.LOWERCASE)
  }finally{copy.close(SaveOptions.DONOTSAVECHANGES)}
 }else{
  var opt=new ImageCaptureOptions();opt.resolution=Math.max(72,Math.min(600,40000/Math.max(w,h)));opt.antiAliasing=true;opt.transparency=false;
  d.imageCapture(file,[z[0]*pt,-z[1]*pt,z[2]*pt,-z[3]*pt],opt)
 }
 return 'PHOTO:'+w+':'+h
}
function applyFace(){
 var encoded=a[2],name='',font=null,i,targets=[];
 if(!/^(?:[0-9A-F]{4}){1,128}$/.test(encoded))fail('字体名称无效');
 for(i=0;i<encoded.length;i+=4)name+=String.fromCharCode(parseInt(encoded.substr(i,4),16));
 if(ps){
  var layer=d.activeLayer;
  if(!layer||layer.typename!=='ArtLayer'||layer.kind!==LayerKind.TEXT||layer.allLocked)fail('请选中可编辑的文字图层');
  for(i=0;i<app.fonts.length;i++)if(app.fonts[i].postScriptName===name){font=app.fonts[i];break}
  if(!font)fail('PS 暂未找到这款字体，请确认已安装');
  layer.textItem.font=name;
  if(layer.textItem.font!==name)fail('PS 未采用指定字体');
  return '已应用到当前文字图层'
 }
 if(d.selection&&d.selection.typename==='TextRange')targets.push(d.selection);
 else for(i=0;i<sel.length;i++){
   var item=sel[i];
   if(item.typename==='TextFrame'&&!item.locked)targets.push(item.textRange);
   else if(item.typename==='TextRange')targets.push(item)
 }
 if(!targets.length)fail('请选择可编辑文字，图片和转曲轮廓不能换字体');
 try{font=app.textFonts.getByName(name)}catch(e){}
 if(!font||font.name!==name)fail('AI 暂未找到这款字体，请确认已安装');
 for(i=0;i<targets.length;i++){
   targets[i].characterAttributes.textFont=font;
   if(targets[i].characterAttributes.textFont.name!==name)fail('AI 未采用指定字体，请检查字库')
 }
 return '已应用到 '+targets.length+' 处文字'
}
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
function boardAdobe(){
 var key=boardKey(ps?'PS'+d.id:'AI'+d.name+'|'+String(d.path)+'|'+d.artboards.getActiveArtboardIndex())
 function uid(p){return ps?String(p.id):String(p.uuid).replace(/[^0-9A-Fa-f]/g,'').toLowerCase()}
 // Measure exposed art. A clipping group contributes its mask, not the bleed beyond it.
 function exposed(p,b){
  if(p.typename!=='GroupItem')return b
  var children=p.pageItems,len=children.length,i,c,r=null
  if(p.clipped){
   for(i=0;i<len;i++){
    c=children[i]
    if(c.typename==='PathItem'&&c.clipping)return bounds(c)
    if(c.typename==='CompoundPathItem'&&c.pathItems.length&&c.pathItems[0].clipping)return bounds(c)
   }
   return b
  }
  // A background is usually at the bottom. Skip subtrees already inside the measured bounds.
  for(i=len-1;i>=0;i--){
   c=children[i];if(c.hidden||c.guides)continue;
   var u=bounds(c)
   if(r&&u[0]>=r[0]&&u[1]>=r[1]&&u[2]<=r[2]&&u[3]<=r[3])continue;
   u=exposed(c,u)
   if(!r)r=u
   else{r[0]=Math.min(r[0],u[0]);r[1]=Math.min(r[1],u[1]);r[2]=Math.max(r[2],u[2]);r[3]=Math.max(r[3],u[3])}
  }
  return r||b
 }
 function info(p){
  var raw=bounds(p),b=ps?raw:exposed(p,raw)
  function size(x){return ps?boardSize(x):Math.round(x*1000)}
  return {src:p,w:size(b[2]-b[0]),h:size(b[3]-b[1]),dx:b[0]-raw[0],dy:b[1]-raw[1],dr:b[2]-raw[2]}
 }
 // Only suggest a group for a large, solid background. Never rasterise artwork.
 function background(q){
  if(ps||a[2]==='sheet')return ''
  var left=96,best=0,code='',area=q.w*q.h/1000000
  function scan(p,depth){
   if(--left<0||depth>8||p.hidden||p.opacity<98)return
   if(p.typename==='GroupItem'){
    var children=p.pageItems
    for(var j=children.length-1;j>=0&&left>0&&best<.98;j--)scan(children[j],depth+1)
   }else if(p.typename==='PathItem'&&p.filled&&!p.clipping&&!p.guides){
    var ratio=Math.abs(p.area)/(scale*scale*area)
    if(ratio>=.52&&ratio>best){
     var inkCode=channels(p.fillColor)
     if(inkCode){code=inkCode[0];best=ratio}
    }
   }
  }
  try{scan(q.src,0)}catch(ignore){}
  return code?':'+code:''
 }
 if(a[2]!=='make'){
  if(sel.length!==1)fail('请单选一个对象或群组')
  var q=info(sel[0])
  if(!q.w||!q.h)fail('请选择有宽高的图形')
  return 'DBBOARD:'+a[2]+':'+key+':'+uid(q.src)+':'+q.w+':'+q.h+background(q)
 }
 function lookup(layers,id){
  for(var i=0,n=layers.length;i<n;i++){
   var p=layers[i]
   if(uid(p)===id)return info(p)
   if(ps&&p.typename==='LayerSet'){var hit=lookup(p.layers,id);if(hit)return hit}
  }
  return null
 }
 var metrics={}
 function locate(id){
  if(metrics[id])return metrics[id]
  var item=null
  if(!ps){
   try{item=d.getPageItemFromUuid(id)}catch(noIndex){}
   if(item&&uid(item)===id)return metrics[id]=info(item)
  }
  return metrics[id]=lookup(ps?d.layers:d.pageItems,id)
 }
 var plan=boardPlan(a,key,locate)
 var dest=null,j,p,b,i
 if(ps){
  var modes={};modes[DocumentMode.RGB]=NewDocumentMode.RGB;modes[DocumentMode.CMYK]=NewDocumentMode.CMYK;modes[DocumentMode.GRAYSCALE]=NewDocumentMode.GRAYSCALE
  if(!modes[d.mode])fail('PS 请使用 RGB、CMYK 或灰度文件')
  try{
   dest=app.documents.add(UnitValue(Math.ceil(plan.w*scale),'px'),UnitValue(Math.ceil(plan.h*scale),'px'),d.resolution,'智能拼板',modes[d.mode],DocumentFill.TRANSPARENT,1,d.bitsPerChannel,d.colorProfileName)
   var token='dbBoard'+new Date().getTime(),problem=null;
   $.global[token]=function(){try{
   for(i=0;i<plan.jobs.length;i++){
    j=plan.jobs[i]
    var x=Math.round(j.x*scale),y=Math.round(j.y*scale)
    if(!j.src){
     p=dest.artLayers.add();p.name='补件框'
     var X=Math.round((j.x+j.w)*scale),Y=Math.round((j.y+j.h)*scale)
     dest.selection.select([[x,y],[X,y],[X,Y],[x,Y]])
     dest.selection.stroke(ink(black),1,StrokeLocation.INSIDE);dest.selection.deselect();continue;
    }
    app.activeDocument=d;p=j.src.duplicate(dest,ElementPlacement.PLACEATBEGINNING);app.activeDocument=dest
    p=dest.layers[0];p.visible=true;if(p.allLocked)p.allLocked=false
    if(j.rot)p.rotate(90,AnchorPosition.MIDDLECENTER)
    b=p.bounds;p.translate(UnitValue(x-b[0].as('px'),'px'),UnitValue(y-b[1].as('px'),'px'))
    b=p.bounds;if(Math.abs(b[0].as('px')-x)>0.51||Math.abs(b[1].as('px')-y)>0.51||b[2].as('px')>Math.round((j.x+j.w)*scale)||b[3].as('px')>Math.round((j.y+j.h)*scale))fail('图层超出预览外框，请检查图层效果')
   }
   }catch(err){problem=err}};
   try{dest.suspendHistory('绘图工具箱 · 智能拼板','$.global["'+token+'"]()')}finally{delete $.global[token]}
   if(problem)throw problem
  }catch(e){if(dest)dest.close(SaveOptions.DONOTSAVECHANGES);app.activeDocument=d;throw e}
 }else{
  var left=page[2]+15,top=page[1]
  for(i=0;i<d.artboards.length;i++)left=Math.max(left,d.artboards[i].artboardRect[2]/pt+15)
  left=Math.max(left,d.geometricBounds[2]/pt+15)
  start('智能拼板')
  function rect(x,y,w,h){var f=output.pathItems.rectangle(-(top+y)*pt,(left+x)*pt,w*pt,h*pt);f.filled=false;f.stroked=true;f.strokeWidth=.1*pt;f.strokeColor=ink(black)}
  rect(0,0,plan.w,plan.h)
  for(i=0;i<plan.jobs.length;i++){
   j=plan.jobs[i]
   if(!j.src){rect(j.x,j.y,j.w,j.h);continue}
   var metric=metrics[uid(j.src)],dx=j.rot?metric.dy:metric.dx,dy=j.rot?-metric.dr:metric.dy
   p=j.src.duplicate(output,ElementPlacement.PLACEATBEGINNING)
   if(j.rot)p.rotate(90)
   b=bounds(p);p.translate((left+j.x-b[0]-dx)*pt,(b[1]+dy-top-j.y)*pt)
   b=bounds(p);if(Math.abs(b[0]+dx-left-j.x)>.01||Math.abs(b[1]+dy-top-j.y)>.01)fail('拼板超出画布范围')
  }
  // Keep the original selection. Selecting all production art forces AI to rebuild thousands of handles.
 }
 return '已生成 '+plan.jobs.length+' 件'+(ps?' · 新文档':' · 画板右侧')
}

function main(){
 if(op==='probe')return kind+' '+app.version;
 if(!app.documents.length)fail('请先打开文档');
 d=app.activeDocument;scale=ps?d.resolution/25.4:pt;
 if(ps){
  oldUnits=app.preferences.rulerUnits;app.preferences.rulerUnits=Units.PIXELS;history=d.activeHistoryState;
  sel=[d.activeLayer];
  var readAngles=(op==='trace'&&a[2]==='angle'); if(readAngles||op==='measure'||op==='fill'||(op==='audit'&&a[2]==='0')){
   try{
    var idsRef=new ActionReference(),idsKey=stringIDToTypeID('targetLayersIDs');
    idsRef.putProperty(stringIDToTypeID('property'),idsKey);idsRef.putEnumerated(stringIDToTypeID('document'),stringIDToTypeID('ordinal'),stringIDToTypeID('targetEnum'));
    var ids=executeActionGet(idsRef).getList(idsKey),chosen=[],wanted={};
    for(var index=0;index<ids.count;index++)wanted[ids.getReference(index).getIdentifier()]=true;
    function visit(layers){for(var j=0;j<layers.length;j++){var item=layers[j];if(wanted[item.id])chosen.push(item);else if(item.typename==='LayerSet')visit(item.layers)}}
    if(ids.count>1){visit(d.layers);if(chosen.length)sel=chosen}
   }catch(ignoreIDs){}
  }
  page=[0,0,d.width.as('px')/scale,d.height.as('px')/scale]
 }else{
  var chosenAI=op==='audit'&&a[2]!=='0'?null:d.selection;sel=chosenAI&&chosenAI.typename!=='TextRange'?list(chosenAI):[];page=box(d.artboards[d.artboards.getActiveArtboardIndex()].artboardRect)
 }
 if(op==='board')return boardAdobe();
 if(op==='trace')return traceAdobe();
 if(op==='measure'||op==='radial')return measure();
 if(op==='audit')return audit();
 if(op==='swatches')return cards(a.slice(2));
 if(op==='typeface')return applyFace();
 if(op==='ean')return barcode();
 if(op==='eanread'||op==='eanscan')return readCode();
 if(!sel.length)fail('请选中图形或文字');
 if(op==='pick'){
  var col=channels(value(sel[0],0));if(!col)fail('请选中纯色形状或文字');return 'INK:'+col[1]
 }
 if(op==='fill'){
  var n=0;
  for(var i=0;i<sel.length;i++)walk(sel[i],false,function(p,locked){
   if(locked)return;
   if(ps&&p.kind!==LayerKind.TEXT&&p.kind!==LayerKind.SOLIDFILL) return;
   if(!ps&&p.typename!=='PathItem'&&p.typename!=='TextFrame')return;
   value(p,0,a[2]);n++
  });
  if(!n)fail('请选可编辑的纯色形状或文字');return '已填充 '+n+' 项'
 }
 fail('未识别操作')
}
var result;
function perform(){result=main();if(saveSel){d.selection.load(saveSel);saveSel.remove()}}
try{
 // Resolve the history label before testing host state. Keep ExtendScript conditions simple.
 var historyNames={fill:'填充颜色',measure:'标注宽高',radial:'半径与直径',trace:'路径标注',swatches:'插入色卡',ean:'商品条码',typeface:'应用字体'};
 var undoName=historyNames[op];
 if(op==='audit')undoName=({ground:'画板底色',cards:'插入色卡',replace:'批量替换颜色'})[a[3]];
 if(op==='trace')undoName=({angle:'两线夹角',arcs:'圆角段长',path:'分段展开',total:'路径总长'})[a[2]];
 if(op==='trace'&&a[2]==='angle'&&a[3]==='5')undoName=null;
 if(ps&&app.documents.length&&undoName){
  var key='drawToolbox4Run'+new Date().getTime(),problem=null;
  $.global[key]=function(){try{perform()}catch(err){problem=err}};
  try{app.activeDocument.suspendHistory('绘图工具箱 · '+undoName, '$.global["'+key+'"]()')}finally{delete $.global[key]}
  if(problem)throw problem;
  if(!result)fail('PS 未执行命令')
 }else perform()
}
catch(e){
 try{if(ps&&history&&d.activeHistoryState!==history)d.activeHistoryState=history;else if(!ps&&output){output.locked=false;output.remove()}}catch(ignored){}
 result='ERR:'+e.message+' ('+e.line+')'
}finally{if(ps&&oldUnits!==undefined)app.preferences.rulerUnits=oldUnits}
return result
})('__REQUEST__','__KIND__','__PHOTO__')
