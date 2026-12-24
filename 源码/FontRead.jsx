// A raster of just the requested selection. No upload or document save here.
(function(ps,path){
 var tmp=null,doc=null,units,face='',file=new File(path);
 try{
  if(!app.documents.length)return 'ERR:请打开文档并选择文字或图层';
  doc=app.activeDocument;
  if(ps){
   units=app.preferences.rulerUnits;app.preferences.rulerUnits=Units.PIXELS;
   var original=doc.activeLayer;
   if(original.typename==='ArtLayer'&&original.kind===LayerKind.TEXT)try{face=original.textItem.font}catch(ignore){}
   tmp=doc.duplicate('DrawToolbox Type Preview');
   var layer=tmp.activeLayer,parent=layer.parent,b=layer.bounds;
   var x=Math.max(0,b[0].as('px')),y=Math.max(0,b[1].as('px')),r=Math.min(tmp.width.as('px'),b[2].as('px')),bot=Math.min(tmp.height.as('px'),b[3].as('px'));
   if(r<=x||bot<=y)return 'ERR:图层为空，或已超出画布';
   while(parent){
    for(var i=0;i<parent.layers.length;i++){var child=parent.layers[i];if(child.id!==layer.id&&child.visible)child.visible=false}
    layer.visible=true;
    if(parent.typename==='Document')break;
    layer=parent;parent=layer.parent
   }
   tmp.crop([UnitValue(x,'px'),UnitValue(y,'px'),UnitValue(r,'px'),UnitValue(bot,'px')]);
   if(Math.max(r-x,bot-y)>2000)tmp.resizeImage(UnitValue(Math.round(tmp.width.as('px')*2000/Math.max(r-x,bot-y)),'px'),undefined,undefined,ResampleMethod.BICUBIC);
   if(tmp.mode!==DocumentMode.RGB)tmp.changeMode(ChangeMode.RGB);
   tmp.bitsPerChannel=BitsPerChannelType.EIGHT;
   tmp.saveAs(file,new PNGSaveOptions(),true,Extension.LOWERCASE);
  }else{
   var items=[],sel=doc.selection;
   if(!sel||!sel.length||sel.typename==='TextRange')return 'ERR:请用选择工具选中文字或转曲轮廓';
   if(sel.length>500)return 'ERR:请缩小选区，或先组合文字';
   for(var j=0;j<sel.length;j++)items.push(sel[j]);
   if(items.length===1&&items[0].typename==='TextFrame')try{face=items[0].textRange.characterAttributes.textFont.name}catch(ignore){}
   app.copy();tmp=app.documents.add(DocumentColorSpace.RGB,1000,500);app.paste();
   var art=tmp.selection;if(!art||!art.length)return 'ERR:无法复制选区';
   var v=art[0].visibleBounds;
   for(var k=1;k<art.length;k++){var b0=art[k].visibleBounds;for(var m=0;m<4;m++)v[m]=(m===0||m===3)?Math.min(v[m],b0[m]):Math.max(v[m],b0[m])}
   var w=v[2]-v[0],h=v[1]-v[3];if(!(w>0&&h>0))return 'ERR:选区没有可见内容';
   var opt=new ImageCaptureOptions();opt.antiAliasing=true;opt.transparency=true;
   opt.resolution=Math.max(72,Math.min(1200,120000/Math.max(w,h)));
   tmp.imageCapture(file,v,opt);
  }
  return 'OK:'+face
 }catch(e){return 'ERR:'+e.message+' '+e.line}
 finally{if(tmp)tmp.close(SaveOptions.DONOTSAVECHANGES);if(ps&&units!==undefined)app.preferences.rulerUnits=units}
})(__PS__,'__FILE__')
