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
      var anchors=parts.map(function(s){var a=s.ps[0];return norm(a[0]-cx,a[1]-cy);});
      if(anchors.every(function(v){return Math.abs(v-anchor)<.0002;}))radius=anchor;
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
