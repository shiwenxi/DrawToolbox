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
