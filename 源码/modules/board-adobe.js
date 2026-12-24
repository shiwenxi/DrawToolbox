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
