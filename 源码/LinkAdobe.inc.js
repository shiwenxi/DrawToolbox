function updateLeaders(){
 var groups=o.ps?doc.layerSets:doc.layers,changes=0;
 for(var gi=0;gi<groups.length;gi++){
  var g=groups[gi];
  if(g.name.indexOf('工艺标注 · DB-')!==0||!g.visible||(!o.ps&&g.locked))continue;
  var frames={},links={},texts={},attrs={},items=o.ps?g.artLayers:g.pageItems;
  var flat=[];
  for(var ii=0;ii<items.length;ii++){
   var child=items[ii];
   if(!o.ps&&child.typename==='GroupItem'&&String(child.note).indexOf('DB461wire.')===0){
    for(var pi=0;pi<child.pathItems.length;pi++)flat.push(child.pathItems[pi])
   }else flat.push(child)
  }
  for(var ii=0;ii<flat.length;ii++){
   var el=flat[ii],tag=o.ps?el.name:el.note;
   if(!tag||tag.indexOf('DB461.')!==0)continue;
   var fields=tag.split('.'),type=fields[1],index=fields[2],target=fields[3];
   if(type==='leader'){if(!links[index])links[index]=[];links[index][+fields[4]]=el;attrs[index]=fields;continue}
   var b=o.ps?el.bounds:el.geometricBounds;
   var rect=o.ps?[b[0].as('px'),b[1].as('px'),b[2].as('px'),b[3].as('px')]:[b[0],b[3],b[2],b[1]];
   if(type==='caption'){texts[index]=rect;continue}
   if(!frames[index])frames[index]=rect;
   else{var f=frames[index];f[0]=Math.min(f[0],rect[0]);f[1]=Math.min(f[1],rect[1]);f[2]=Math.max(f[2],rect[2]);f[3]=Math.max(f[3],rect[3])}
  }
  for(var id in links)if(links.hasOwnProperty(id)){
   var meta=attrs[id],frame=frames[id],caption=texts[meta[3]],set=links[id];
   if(!frame||!caption||!set[0])continue;
   var points=pressLink(frame,caption,+meta[5],+meta[6]/1000);
   if(o.ps){
    var signature=frame.concat(caption).join('_');
    if(meta[9]===signature)continue;
    var layer=set[0],color=new SolidColor();color.rgb.hexValue=meta[7];ink=color;
    doc.activeLayer=layer;doc.selection.selectAll();doc.selection.clear();doc.selection.deselect();
    for(var n=0;n<points.length;n++){var pair=points[n];psLine(['L',pair[0][0]/K,pair[0][1]/K,pair[1][0]/K,pair[1][1]/K,+meta[8]/1000])}
    meta[9]=signature;layer.name=meta.join('.');changes++
   }else{
    // Only an explicit refresh upgrades older, loose paths on this layer.
    if(o.action==='relink'&&!o.auto&&set.length>1&&set.length===points.length){
     var loose=true;
     for(var k=0;k<set.length;k++)if(!set[k]||set[k].parent.typename!=='Layer'||set[k].locked||set[k].hidden)loose=false;
     if(loose){
      var wire=g.groupItems.add();wire.name='工艺引线';wire.note='DB461wire.'+id;
      for(var k=0;k<set.length;k++)set[k].move(wire,ElementPlacement.PLACEATEND);
      changes++
     }
    }
    for(var j=0;j<points.length;j++)if(set[j]&&set[j].pathPoints.length===2){
     var path=set[j],orig=path.pathPoints[0].anchor,end=path.pathPoints[1].anchor,vec=points[j];
     if(Math.abs(orig[0]-vec[0][0])+Math.abs(orig[1]-vec[0][1])+Math.abs(end[0]-vec[1][0])+Math.abs(end[1]-vec[1][1])>.01){
      path.setEntirePath(vec);changes++
     }
    }
   }
  }
 }
 return changes
}
function refreshLinks(){
 if(!o.ps)return updateLeaders();
 K=doc.resolution/25.4;
 var obj=doc.activeLayer,result=0,fail=null;
 if(o.auto&&obj.name.indexOf('DB461.caption.')!==0)return 0;
 var mask=null,channels=doc.activeChannels;
 $.global.dbLines461=function(){
  try{
   try{doc.selection.bounds;mask=doc.channels.add();doc.selection.store(mask);doc.selection.deselect()}catch(e){}
   doc.activeChannels=doc.componentChannels;result=updateLeaders()
  }catch(e){fail=e}
  finally{
   if(mask){try{doc.selection.load(mask)}catch(e){}try{mask.remove()}catch(e){}}
   try{doc.activeLayer=obj;doc.activeChannels=channels}catch(e){}
  }
 };
 try{doc.suspendHistory('工艺标注 · 更新引线','$.global.dbLines461()')}finally{delete $.global.dbLines461}
 if(fail)throw fail;
 return result
}
