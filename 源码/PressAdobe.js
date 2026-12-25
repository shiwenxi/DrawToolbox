(function(o){
var names={qr:'生成二维码',create:'生成确认单',update:'更新确认单',remove:'移除确认单',mark:'工艺标注',clearMarks:'清除工艺标注'};
if(o.ps&&app.documents.length&&names[o.action]){
 var result,key='drawBarPress'+new Date().getTime();
 $.global[key]=function(){result=executePress()};
 try{app.activeDocument.suspendHistory('绘图工具箱 · '+names[o.action],'$.global["'+key+'"]()')}
 finally{delete $.global[key]}
 return result
}
return executePress();
function executePress(){
// Coordinates are in modules, with a four-module quiet zone on every side.
function qrPaths(bits,wechat){
 var n=Math.sqrt(bits.length),w=n+8,out=[],layer,half=w/2;
 function color(black){layer=[];out.push([black,layer])}
 function arc(p,x,y,rx,ry,a,b,k){
  for(var j=0;j<=k;j++){var t=a+(b-a)*j/k;p.push([x+rx*Math.cos(t),y+ry*Math.sin(t)])}
 }
 function rect(x,y,a,b,r){
  if(!r){layer.push([[x,y],[x+a,y],[x+a,y+b],[x,y+b]]);return}
  var p=[],k=r<.2?1:r<.7?4:7;
  for(var z=0;z<4;z++)arc(p,x+(z===0||z===3?r:a-r),y+(z<2?r:b-r),r,r,(z-2)*Math.PI/2,(z-1)*Math.PI/2,k);
  layer.push(p)
 }
 function eye(x,y){
  rect(x,y,7,7,.64);var p=layer.pop();rect(x+1,y+1,5,5,.37);layer[layer.length-1].reverse();layer.push(p);
  rect(x+2,y+2,3,3,.32)
 }
 color(false);rect(0,0,w,w,0);color(true);
 var bs=Math.min(n*.244,n<33?5:9),gap=Math.ceil(bs/2)+.5;
 for(var y=0;y<n;y++)for(var x=0;x<n;x++){
  if(bits.charAt(y*n+x)!=='1')continue;
  if(wechat){
   if((y<7&&(x<7||x>=n-7))||(x<7&&y>=n-7))continue;
   if(Math.abs(x+.5-n/2)<gap&&Math.abs(y+.5-n/2)<gap)continue;
   rect(x+4.10,y+4.10,.8,.8,.115)
  }else{
   var start=x;while(x+1<n&&bits.charAt(y*n+x+1)==='1')x++;
   rect(start+4,y+4,x-start+1,1,0)
  }
 }
 if(wechat){
  eye(4,4);eye(n-3,4);eye(4,n-3);
  var s=bs/9;
  rect(half-bs/2,half-bs/2,bs,bs,1.15*s);
  function bubble(dx,dy,rx,ry,side){
   var p=[],cx=half+dx*s,cy=half+dy*s;
   arc(p,cx,cy,rx*s,ry*s,0,.30,3);
   if(side>0){p.push([cx+rx*s*.81,cy+ry*s*.65],[cx+rx*s*.88,cy+ry*s*1.1])}
   arc(p,cx,cy,rx*s,ry*s,side>0?.99:.35,side<0?2.16:2.80,16);
   if(side<0)p.push([cx-rx*s*.88,cy+ry*s*1.12],[cx-rx*s*.81,cy+ry*s*.65]);
   arc(p,cx,cy,rx*s,ry*s,2.85,6.265,22);layer.push(p)
  }
  function dots(dx,dy,r){for(var a=-1;a<=1;a+=2){var p=[];arc(p,half+(dx+a*r*3.1)*s,half+dy*s,r*s,r*s,0,6.15,16);layer.push(p)}}
  color(false);bubble(-.92,-.67,2.18,1.82,-1);
  color(true);dots(-.92,-1.18,.215);bubble(1.13,.8,2.08,1.77,1);
  color(false);bubble(1.13,.8,1.88,1.57,1);
  color(true);dots(1.13,.45,.19)
 }
 return out
}

// Millimetres, origin at top left. The same drawing instructions feed all three hosts.
function pressPosition(o,w,h,boxes){
 if(o.action==='update'&&o.anchor)return o.anchor;
 var l=0,t=0,r=w,b=h;
 if(boxes.length){
  l=t=Infinity;r=b=-Infinity;
  for(var j=0;j<boxes.length;j++){var z=boxes[j];l=Math.min(l,z[0]);t=Math.min(t,z[1]);r=Math.max(r,z[2]);b=Math.max(b,z[3])}
  if(!isFinite(l+t+r+b))throw Error('选区边界无效');
 }
 var x=l,y=t;
 if(o.side==='左侧')x=l-o.gap-o.W;
 if(o.side==='右侧')x=r+o.gap;
 if(o.side==='上方')y=t-o.gap-o.H;
 if(o.side==='下方')y=b+o.gap;
 return [x,y]
}
function pressPlan(o,w,h,boxes){
 var p=[],i,j,pt=25.4/72,sz=o.pt*pt,stroke=o.stroke;
 function L(x,y,X,Y,b){p.push(['L',x,y,X,Y,b||stroke,part,i,together?0:i]);}
 function segment(x,y,X,Y){
  if(o.dash!=='虚线')return L(x,y,X,Y);
  var n=Math.min(90,Math.max(1,Math.round((Math.abs(x-X)+Math.abs(y-Y))/Math.max(2,stroke*8))));
  for(var k=0;k<n;k++)L(x+(X-x)*k/n,y+(Y-y)*k/n,x+(X-x)*(k+.62)/n,y+(Y-y)*(k+.62)/n);
 }
 if(o.action!=='mark'){
  var pos=pressPosition(o,w,h,boxes),x=pos[0],y=pos[1];
  for(i=0;i<o.ops.length;i++){var a=o.ops[i].slice();a[1]+=x;a[2]+=y;if(a[0]==='L'){a[3]+=x;a[4]+=y}p.push(a)}
  return p
 }
 if(!boxes.length||boxes.length>100)throw Error('请选中 1 至 100 个对象');
 var l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(i=0;i<boxes.length;i++){var v=boxes[i];l=Math.min(l,v[0]);t=Math.min(t,v[1]);r=Math.max(r,v[2]);b=Math.max(b,v[3])}
 var together=o.group==='合并标注'&&boxes.length>1;
 var auto=o.dir==='自动',dir=auto?(l>w-r?'左侧':'右侧'):o.dir,vert=dir==='上方'||dir==='下方',neg=dir==='左侧'||dir==='上方',sign=neg?-1:1,tw=sz*o.label.length,prev=-Infinity;
 boxes=boxes.slice().sort(function(a,b){return a[vert?0:1]-b[vert?0:1]});
 var joinX=neg?l-o.pad-o.lead:r+o.pad+o.lead,joinY=neg?t-o.pad-o.lead:b+o.pad+o.lead;
 for(i=0;i<boxes.length;i++){
  var z=boxes[i],x1=z[0]-o.pad,y1=z[1]-o.pad,x2=z[2]+o.pad,y2=z[3]+o.pad;
  var part="frame";segment(x1,y1,x2,y1);segment(x2,y1,x2,y2);segment(x2,y2,x1,y2);segment(x1,y2,x1,y1);
  var X=vert ? (x1+x2)/2 : (neg ? x1 : x2);var Y=vert ? (neg ? y1 : y2) : (y1+y2)/2;
  var u=vert?Math.max(prev+tw+3,X):X+sign*o.lead,V=vert?Y+sign*o.lead:Math.max(prev+sz*1.65,Y);
  if(together){u=vert?(l+r)/2:joinX;V=vert?joinY:(t+b)/2}
  if(auto&&o.ps){u=Math.max(tw+1,Math.min(w-tw-1,u));V=Math.min(h-sz,Math.max(sz,V))}
  prev=vert?u:V;
  part="leader";L(X,Y,u,V);var tx=vert?u-tw/2:(neg?u-tw-1:u+1),ty=vert?V+(neg?-1:sz+1):V+sz*.35;
  if(!together||i===0)p.push(['T',tx,ty,sz,o.label,0,'caption',i,i]);
  var a0=Math.atan2(V-Y,u-X),R=Math.min(o.lead/3,sz*.58);
  if(o.tip==='箭头')for(j=-1;j<=1;j+=2)L(X,Y,X+Math.cos(a0+j*.42)*R,Y+Math.sin(a0+j*.42)*R);
  if(o.tip==='圆点')for(j=0;j<12;j++)L(X+R*.26*Math.cos(j*.524),Y+R*.26*Math.sin(j*.524),X+R*.26*Math.cos((j+1)*.524),Y+R*.26*Math.sin((j+1)*.524),R*.55)
 }
 return p
}

// Intersect the centre-to-centre ray with both rectangular boundaries.
function pressLink(frame,text,tip,radius){
 function centre(a){return [(a[0]+a[2])/2,(a[1]+a[3])/2]}
 function edge(a,b){
  var c=centre(a),d=centre(b),dx=d[0]-c[0],dy=d[1]-c[1];
  if(!dx&&!dy)dx=1;
  var f=1/Math.max(Math.abs(dx)/Math.max(.001,Math.abs(a[2]-a[0])/2),Math.abs(dy)/Math.max(.001,Math.abs(a[3]-a[1])/2));
  return [c[0]+f*dx,c[1]+f*dy]
 }
 var a=edge(frame,text),b=edge(text,frame),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),lines=[[a,b]],i;
 if(tip===1)for(i=-1;i<=1;i+=2)lines.push([a,[a[0]+radius*Math.cos(ang+i*.42),a[1]+radius*Math.sin(ang+i*.42)]]);
 if(tip===2)for(i=0;i<12;i++)lines.push([[a[0]+radius*.26*Math.cos(i*.524),a[1]+radius*.26*Math.sin(i*.524)],[a[0]+radius*.26*Math.cos((i+1)*.524),a[1]+radius*.26*Math.sin((i+1)*.524)]]);
 return lines
}

function selectionColors(sel){
 var ps=o.ps,d=doc,page=[],a=['','',0,'scan','0'];
 function fail(msg){error(msg)}
 function list(o){var z=[];for(var i=0,n=o.length;i<n;i++)z.push(o[i]);return z}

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

 return audit().split(';').slice(7).join(';')
}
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

var doc,tmp,units,dialogs,output=null,old=[],i,j,mark=o.action==='mark'||o.action==='clearMarks',prefix=mark?'工艺标注 · DB-':'印前确认 · DB-',K=72/25.4,boxes=[],w,h,plan,ink,originX=0,originY=0;
function error(s){throw Error(s)}
// Photoshop's UnitValue can introduce tiny fractional roundoff even though
// canvas and PNG pixels are integer. Never accept a real one-pixel change.
function spotPixel(v){
 var n=Number(v),i=Math.round(n);
 if(!isFinite(n)||i<1||i>85000000||Math.abs(n-i)>.001)error('无法确认 Photoshop 画布的整数像素尺寸，请检查画布后重试');
 return i
}
function spotSize(d){return [spotPixel(d.width.as('px')),spotPixel(d.height.as('px'))]}
function spotID(v){
 var id=String(v).replace(/^\s+|\s+$/g,'');
 return /^[1-9][0-9]*$/.test(id)?id:null
}
// Prefer Photoshop's real document identifier. Legacy DOM implementations
// may not expose Document.id; the Action Manager returns the active ID.
function spotDocumentID(d){
 var id=null,key;
 try{
  key=stringIDToTypeID('documentID');
  var ref=new ActionReference();
  ref.putProperty(stringIDToTypeID('property'),key);
  ref.putEnumerated(stringIDToTypeID('document'),stringIDToTypeID('ordinal'),stringIDToTypeID('targetEnum'));
  id=spotID(executeActionGet(ref).getInteger(key))
 }catch(e){}
 if(!id)try{id=spotID(d.id)}catch(e){}
 if(!id)error('无法读取 Photoshop 文档 ID，为避免写入错文件，未生成专色通道');
 return id
}
function spotExpected(w,h){
 if(typeof w!=='number'||typeof h!=='number'||!isFinite(w)||!isFinite(h)||w<1||h<1||w!==Math.round(w)||h!==Math.round(h)||w>85000000/h)error('遮罩像素数据无效，请重新生成');
 return [w,h]
}
function spotSameSize(a,b){return a[0]===b[0]&&a[1]===b[1]}
function spotSizeText(a){return a[0]+'×'+a[1]+' px'}
function verifySpotSource(){
 var expected=spotID(o.sourceID),current=spotDocumentID(doc);
 if(!expected)error('原稿文档 ID 无效，请重新生成');
 if(current!==expected)error('当前 Photoshop 文档已切换，请返回原稿重新生成');
 var source=spotExpected(o.sourceW,o.sourceH),mask=spotExpected(o.pw,o.ph),actual=spotSize(doc);
 if(!spotSameSize(source,mask))error('遮罩尺寸 '+spotSizeText(mask)+' 与原稿 '+spotSizeText(source)+' 不一致，未生成');
 if(!spotSameSize(actual,source))error('当前画布尺寸 '+spotSizeText(actual)+' 与原稿 '+spotSizeText(source)+' 不一致，请重新生成');
 return mask
}
function psChannel(){
 var expected=verifySpotSource(),name=o.channel,prior=null,ch=null,saved=doc.activeChannels,selection=null,stored=false,selectionSaved=false,priorRenamed=false;
 if(name!=='W1'&&name!=='W2')error('专色通道名称无效');
 try{prior=doc.channels.getByName(name)}catch(e){}
 if(prior&&prior.kind!==ChannelType.SPOTCOLOR)error(name+' 已被其他类型通道占用');
 if(prior&&!confirm('已存在 '+name+' 专色通道，替换原版？'))return '已取消，原通道未改动';
 var count=doc.channels.length,duplicating=false;
 try{
  tmp=app.open(new File(o.path));
  var opened=spotSize(tmp);
  if(!spotSameSize(opened,expected))error('打开的遮罩尺寸 '+spotSizeText(opened)+' 与原稿 '+spotSizeText(expected)+' 不一致，未生成');
  duplicating=true;
  var imported=tmp.channels[0].duplicate(doc);
  if(doc.channels.length!==count+1)error('无法导入遮罩，原通道未改动');
  ch=imported||doc.channels[count];duplicating=false;
  tmp.close(SaveOptions.DONOTSAVECHANGES);tmp=null;app.activeDocument=doc;
  try{doc.selection.bounds;stored=true}catch(e){}
  if(stored){selection=doc.channels.add();doc.selection.store(selection);selectionSaved=true;doc.selection.deselect()}
  ch.name='DrawBar '+name;ch.kind=ChannelType.SPOTCOLOR;
  var col=new SolidColor();col.rgb.hexValue=name==='W1'?'33B2E0':'F551AC';ch.color=col;ch.opacity=100;
  if(prior){prior.name='DrawBar previous '+name;priorRenamed=true}
  ch.name=name;if(ch.name!==name)error('通道重名');
  if(prior)prior.remove();ch=null;
  return '已生成专色通道 '+name
 }finally{
  // A failed import must not leave the temporary PNG or half-created
  // channel in the user's document. All mutations are also history-guarded.
  if(tmp){try{tmp.close(SaveOptions.DONOTSAVECHANGES)}catch(e){}tmp=null;try{app.activeDocument=doc}catch(e){}}
  if(duplicating&&!ch&&doc.channels.length===count+1)try{ch=doc.channels[count]}catch(e){}
  if(ch)try{ch.remove()}catch(e){}
  if(prior&&ch&&priorRenamed)try{prior.name=name}catch(e){}
  if(selection){if(selectionSaved)try{doc.selection.load(selection)}catch(e){}try{selection.remove()}catch(e){}}
  try{doc.activeChannels=saved}catch(e){try{doc.activeChannels=doc.componentChannels}catch(e){}}
 }
}
function capture(){
 var size=spotSize(doc),W=size[0],H=size[1];if(W>85000000/H)error('画布超过 8500 万像素，请先在副本上分区处理');
 // Capture the original identity and size BEFORE creating/activating a copy.
 var id=o.action==='capture'?spotDocumentID(doc):null;
 tmp=doc.duplicate('DrawBar UV Preview');tmp.activeChannels=tmp.componentChannels;
 if(tmp.mode!==DocumentMode.RGB)tmp.changeMode(ChangeMode.RGB);
 tmp.bitsPerChannel=BitsPerChannelType.EIGHT;
 for(var ci=tmp.channels.length-1;ci>=0;ci--)if(tmp.channels[ci].kind!==ChannelType.COMPONENT)tmp.channels[ci].remove();
 tmp.saveAs(new File(o.path),new PNGSaveOptions(),true,Extension.LOWERCASE);
 return id?'SOURCE:'+id+':'+W+':'+H:'ART'
}
function aiPath(z,owner){
 var item=(owner||output).pathItems.add();item.setEntirePath([[originX+K*z[1],originY-K*z[2]],[originX+K*z[3],originY-K*z[4]]]);item.filled=false;item.stroked=true;item.strokeWidth=z[5]*K;item.strokeColor=ink;return item
}
function psLine(z){
 var x=z[1]*K,y=z[2]*K,X=z[3]*K,Y=z[4]*K,D=Math.sqrt((x-X)*(x-X)+(y-Y)*(y-Y))||1,r=Math.max(.5,z[5]*K/2),a=r*(Y-y)/D,b=r*(x-X)/D;
 if(Math.max(x,X)<0||Math.max(y,Y)<0||Math.min(x,X)>w*K||Math.min(y,Y)>h*K)return;
 doc.selection.select([[x+a,y+b],[X+a,Y+b],[X-a,Y-b],[x-a,y-b]],SelectionType.REPLACE,0,true);doc.selection.fill(ink);doc.selection.deselect()
}
try{
 if(!app.documents.length)error('请先打开稿件');
 doc=app.activeDocument;
 if(o.action==='qr'){
  if(o.ps){
   var historyBeforeForm=doc.activeHistoryState;
   if(o.vector){
    var place=new ActionDescriptor();place.putPath(charIDToTypeID('null'),new File(o.path));
    executeAction(charIDToTypeID('Plc '),place,DialogModes.NO);
    var qrLayer=doc.activeLayer;
    if(qrLayer.kind!==LayerKind.SMARTOBJECT)error('无法置入 SVG 智能对象')
   }else{
   tmp=app.open(new File(o.path));var qrLayer=tmp.activeLayer.duplicate(doc,ElementPlacement.PLACEATBEGINNING);
   tmp.close(SaveOptions.DONOTSAVECHANGES);tmp=null;app.activeDocument=doc;
   }
   var targetPx=Math.round(doc.resolution*o.size/25.4),b=qrLayer.bounds,ratio=100*targetPx/(b[2].as('px')-b[0].as('px'));
   qrLayer.resize(ratio,ratio,AnchorPosition.MIDDLECENTER);b=qrLayer.bounds;
   qrLayer.translate(UnitValue(Math.round((doc.width.as('px')-targetPx)/2-b[0].as('px')),'px'),UnitValue(Math.round((doc.height.as('px')-targetPx)/2-b[1].as('px')),'px'));qrLayer.name='二维码'
  }else{
   var art=doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
   var x0=(art[0]+art[2]-o.size*K)/2,y0=(art[1]+art[3]+o.size*K)/2;
   if(!o.vector){
    output=doc.placedItems.add();output.file=new File(o.path);output.width=o.size*K;output.height=o.size*K;output.position=[x0,y0];output.name='二维码';output.embed();output=null
   }else{
    var groups=qrPaths(o.bits,o.wechat),unit=o.size*K/(Math.sqrt(o.bits.length)+8);
    output=doc.groupItems.add();output.name='二维码 · SVG';
    for(var a=0;a<groups.length;a++){
     var blocks=output.compoundPathItems.add(),polys=groups[a][1],tone=new CMYKColor();
     tone.cyan=tone.magenta=tone.yellow=0;tone.black=groups[a][0]?100:0;
     for(var j=0;j<polys.length;j++){
      var poly=polys[j],coords=[];
      for(var t=0;t<poly.length;t++)coords.push([x0+poly[t][0]*unit,y0-poly[t][1]*unit]);
      var path=blocks.pathItems.add();path.setEntirePath(coords);path.closed=true
     }
     var first=blocks.pathItems[0];first.filled=true;first.fillColor=tone;first.stroked=false;first.evenodd=true
    }
    output=null
   }
  }
  return '已生成二维码'
 }
 if(o.action==='relink'){
  if(o.auto&&!o.ps){
   var sel=doc.selection,hit=false;
   if(!sel||!sel.length)return '';
   for(var q=0;q<sel.length;q++)if(String(sel[q].note).indexOf('DB461.caption.')===0)hit=true;
   if(!hit)return ''
  }
  if(o.ps){units=app.preferences.rulerUnits;app.preferences.rulerUnits=Units.PIXELS;w=doc.width.as('px')*25.4/doc.resolution;h=doc.height.as('px')*25.4/doc.resolution}
  return refreshLinks()?'已更新工艺引线':'引线已对齐或未找到新版标注'
 }
 if(o.action==='artMeta'){
  var tags=[],width,height;
  function tag(v){if(v&&v.length<150)tags.push(encodeURIComponent(v))}
  var ls=o.ps?doc.layerSets:doc.layers;
  for(i=0;i<ls.length;i++){
   var grp=ls[i];if(grp.name.indexOf('工艺标注 · DB-')!==0)continue;
   var items=o.ps?grp.artLayers:grp.textFrames;
   for(j=0;j<items.length;j++){
    var obj=items[j],label=o.ps?obj.name:obj.note;
    if(label&&label.indexOf('DB461.caption.')===0)tag(o.ps?obj.textItem.contents:obj.contents)
   }
  }
  function excluded(n){return n.indexOf('印前确认 · DB-')===0||n.indexOf('工艺标注 · DB-')===0}
  var selectedItems=[],a0=Infinity,b0=Infinity,a1=-Infinity,b1=-Infinity;
  function addItem(item,x,y,X,Y){
   selectedItems.push(item);a0=Math.min(a0,x);b0=Math.min(b0,y);a1=Math.max(a1,X);b1=Math.max(b1,Y)
  }
  if(o.ps){
   units=app.preferences.rulerUnits;app.preferences.rulerUnits=Units.PIXELS;
   var chosen=[],ids;
   try{
    var ref=new ActionReference(),idKey=stringIDToTypeID('targetLayersIDs');
    ref.putProperty(stringIDToTypeID('property'),idKey);
    ref.putEnumerated(stringIDToTypeID('document'),stringIDToTypeID('ordinal'),stringIDToTypeID('targetEnum'));
    ids=executeActionGet(ref).getList(idKey)
   }catch(ignore){}
   if(ids&&ids.count>1){
    var wanted={};for(i=0;i<ids.count;i++)wanted[ids.getReference(i).getIdentifier()]=true;
    var visit=function(ls){for(var n=0;n<ls.length;n++){
     var v=ls[n];if(wanted[v.id])chosen.push(v);else if(v.typename==='LayerSet')visit(v.layers)
    }};
    visit(doc.layers)
   }
   if(!chosen.length)chosen.push(doc.activeLayer);
   for(i=0;i<chosen.length;i++){
    var owner=chosen[i];while(owner&&owner.typename!=='Document'){if(excluded(owner.name))error('请只选择设计稿图层');owner=owner.parent}
    var crop=chosen[i].bounds;
    addItem(chosen[i],crop[0].as('px'),crop[1].as('px'),crop[2].as('px'),crop[3].as('px'))
   }
   try{var region=doc.selection.bounds;a0=region[0].as('px');b0=region[1].as('px');a1=region[2].as('px');b1=region[3].as('px')}catch(noMask){}
   K=doc.resolution/25.4
  }else{
   var src=doc.selection;
   if(!src||!src.length||src.typename==='TextRange')error('请在 AI 选中设计稿');
   for(i=0;i<src.length;i++){
    var item=src[i];if(excluded(item.layer.name))error('请只选择设计稿，不要包含确认单或标注');
    var bounds=item.geometricBounds;addItem(item,bounds[0],-bounds[1],bounds[2],-bounds[3])
   }
  }
  width=(a1-a0)/K;height=(b1-b0)/K;
  return 'DBART:'+encodeURIComponent(doc.name)+':'+width+':'+height+':'+tags.join(',')+':'+selectionColors(selectedItems)
 }
 if(o.action==='snapshot'){
  if(o.ps){units=app.preferences.rulerUnits;app.preferences.rulerUnits=Units.PIXELS;capture()}
  else{var exp=new ExportOptionsPNG24();exp.artBoardClipping=true;exp.transparency=true;exp.antiAliasing=true;
   var ab=doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
   exp.horizontalScale=exp.verticalScale=Math.min(250,220000/Math.max(ab[2]-ab[0],ab[1]-ab[3]));
   doc.exportFile(new File(o.path),ExportType.PNG24,exp)}
  return 'ART:'+doc.name
 }
 if(o.ps){
  units=app.preferences.rulerUnits;app.preferences.rulerUnits=Units.PIXELS;
  if(o.action==='capture')return capture();
  if(o.action==='channel'){
   verifySpotSource(); // Preflight before creating any history state.
   var answer='',failure=null,beforeSpot=doc.activeHistoryState;
   $.global.drawBarWritePlate461=function(){try{answer=psChannel()}catch(err){failure=err}};
   try{doc.suspendHistory('绘图工具箱 · '+o.channel+' '+(o.channel==='W2'?'光油':(o.solo?'白墨去黑':'全垫白墨')),'$.global.drawBarWritePlate461()')}
   catch(err){failure=err}
   finally{delete $.global.drawBarWritePlate461}
   if(failure){try{doc.activeHistoryState=beforeSpot}catch(ignore){}throw failure}
   return answer||'未能写入专色通道'
  }
  K=doc.resolution/25.4;w=doc.width.as('px')/K;h=doc.height.as('px')/K;
  if(mark){var bb;try{bb=doc.selection.bounds}catch(e){bb=doc.activeLayer.bounds}boxes.push([bb[0].as('px')/K,bb[1].as('px')/K,bb[2].as('px')/K,bb[3].as('px')/K])}
  ink=new SolidColor();ink.rgb.hexValue=o.color.substr(1)
 }else{
  var rect=doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;originX=rect[0];originY=rect[1];w=(rect[2]-originX)/K;h=(originY-rect[3])/K;
  if(o.action!=='update'&&doc.selection&&doc.selection.length)for(i=0;i<doc.selection.length;i++){if(!mark&&doc.selection[i].layer&&doc.selection[i].layer.name.indexOf(prefix)===0)continue;
   var b=doc.selection[i].geometricBounds;if(!b)error('请选择完整对象');boxes.push([(b[0]-originX)/K,(originY-b[1])/K,(b[2]-originX)/K,(originY-b[3])/K])}
  if(mark){ink=new RGBColor();ink.red=parseInt(o.color.substr(1,2),16);ink.green=parseInt(o.color.substr(3,2),16);ink.blue=parseInt(o.color.substr(5,2),16)}
  else{ink=new CMYKColor();ink.cyan=ink.magenta=ink.yellow=0;ink.black=100}
 }
 var layers=o.ps?doc.layerSets:doc.layers;
 for(i=0;i<layers.length;i++)if(layers[i].name.indexOf(prefix)===0)old.push(layers[i]);
 if(!mark&&old.length>1)error('存在多个确认栏，请先整理图层');
 if(o.action==='create'&&old.length)error('已有信息栏，请点更新');
 if(!mark&&o.action!=='create'&&!old.length)error('当前文档没有工具箱信息栏');
 function proofPaper(layer){
  try{return layer.pathItems.getByName('确认单底色')}catch(ignore){}
  for(var n=0;n<layer.groupItems.length;n++){
   try{return layer.groupItems[n].pathItems.getByName('确认单底色')}catch(ignore){}
  }
  return null
 }
 if(o.action==='update'){
  if(o.expected&&old[0].name!==prefix+o.expected)error('目标确认单已切换，未覆盖');
  if(o.ps){var base=old[0].bounds;o.anchor=[base[0].as('px')/K,base[1].as('px')/K]}
  else{
   var background;
   try{background=proofPaper(old[0])}catch(e){}
   if(!background)error('找不到原确认单底色，已保留原稿');
   var corner=background.geometricBounds;
   o.anchor=[(corner[0]-originX)/K,(originY-corner[1])/K]
  }
 }
 function extractRecord(group){
  if(!o.ps)return String(proofPaper(group).note||'');
  var xml=group.artLayers.getByName('客户确认表').xmpMetadata.rawData;
  var match=/DB468-(Z1[A-Za-z0-9+\/=]+)/.exec(xml);return match?match[1]:''
 }
 if(o.action==='read'){
  var data='';try{data=extractRecord(old[0])}catch(ignore){}
  return 'DBPROOF:'+old[0].name.substr(prefix.length)+(data?':'+data:'')
 }
 if(o.action==='remove'||o.action==='clearMarks'){for(i=0;i<old.length;i++)old[i].remove();return '已清除 '+old.length+' 个工具箱图层'}
 if(o.ps&&!mark){
  // Photoshop keeps an active layer even after deselecting. Only an explicit marquee anchors a new proof.
  var selected=null;
  try{selected=doc.selection.bounds}catch(noSelection){}
  if(o.action==='create'&&selected)boxes.push([selected[0].as('px')/K,selected[1].as('px')/K,selected[2].as('px')/K,selected[3].as('px')/K])
  var pos=pressPosition(o,w,h,boxes);

  var pw=Math.round(o.W*K),ph=Math.round(o.H*K),px=Math.round(pos[0]*K),py=Math.round(pos[1]*K);
  var left=Math.max(0,-px),top=Math.max(0,-py),right=Math.max(0,px+pw-Math.round(w*K)),bottom=Math.max(0,py+ph-Math.round(h*K));
  if(left+top+right+bottom&&!confirm('信息栏超出画布。是否扩展画布放置信息栏？原图尺寸不变。'))return '已取消，画布未更改';
  var historyBeforeForm=doc.activeHistoryState;
  if(selected){
   backup=doc.channels.add();doc.selection.store(backup);doc.selection.deselect();doc.activeChannels=doc.componentChannels
  }
  if(left+top)doc.resizeCanvas(UnitValue(w*K+left,'px'),UnitValue(h*K+top,'px'),AnchorPosition.BOTTOMRIGHT);
  if(right+bottom)doc.resizeCanvas(UnitValue(w*K+left+right,'px'),UnitValue(h*K+top+bottom,'px'),AnchorPosition.TOPLEFT);
  px+=left;py+=top;
 }
 plan=pressPlan(o,w,h,boxes);
 output=o.ps?doc.layerSets.add():doc.layers.add();output.name=prefix+o.id;
 if(o.ps&&!mark){
  tmp=app.open(new File(o.path));var pic=tmp.activeLayer.duplicate(doc,ElementPlacement.PLACEATBEGINNING);
  tmp.close(SaveOptions.DONOTSAVECHANGES);tmp=null;app.activeDocument=doc;
  pic.move(output,ElementPlacement.INSIDE);pic.name='客户确认表';
  var pb=pic.bounds;pic.resize(100*pw/(pb[2].as('px')-pb[0].as('px')),100*ph/(pb[3].as('px')-pb[1].as('px')),AnchorPosition.TOPLEFT);
  pic.translate(UnitValue(px-pic.bounds[0].as('px'),'px'),UnitValue(py-pic.bounds[1].as('px'),'px'))
 }else{
  if(!mark){
   var pos=pressPosition(o,w,h,boxes),sheet=output.pathItems.rectangle(originY-pos[1]*K,originX+pos[0]*K,o.W*K,o.H*K);
   var whiteInk=new CMYKColor();whiteInk.cyan=whiteInk.magenta=whiteInk.yellow=whiteInk.black=0;
   sheet.filled=true;sheet.fillColor=whiteInk;sheet.stroked=true;sheet.strokeWidth=.25*K;var border=new CMYKColor();border.cyan=border.magenta=border.yellow=0;border.black=100;sheet.strokeColor=border;sheet.name='确认单底色'
  }
  var lineLayer,backup,byKey={},framesAI={},serial={},pickedText=null;
  if(o.ps){
   try{doc.selection.bounds;backup=doc.channels.add();doc.selection.store(backup);doc.selection.deselect()}catch(e){}
   doc.activeChannels=doc.componentChannels
  }
  for(i=0;i<plan.length;i++){
   var z=plan[i],x=z[1]*K,y=z[2]*K;
   var key='DB461.'+z[6]+'.'+z[7]+'.'+z[8],seq=serial[key]||0;
   serial[key]=seq+1;
   var tag=key+'.'+(o.ps?0:seq)+'.'+(o.tip==='箭头'?1:(o.tip==='圆点'?2:0))+'.'+Math.round(Math.min(o.lead/3,o.pt*25.4/72*.58)*K*1000)+'.'+o.color.substr(1)+'.'+Math.round(o.stroke*1000);
   if(z[0]==='L'){
    if(o.ps){
     if(!byKey[key]){lineLayer=output.artLayers.add();lineLayer.name=tag;byKey[key]=lineLayer}
     doc.activeLayer=byKey[key];psLine(z)
    }else if(mark&&z[6]==='frame'){
     if(!framesAI[key]){
      var boundsFrame=[Infinity,Infinity,-Infinity,-Infinity];
      for(var q=i;q<plan.length&&plan[q][6]==='frame'&&plan[q][7]===z[7];q++){
       var seg=plan[q];boundsFrame[0]=Math.min(boundsFrame[0],seg[1],seg[3]);boundsFrame[1]=Math.min(boundsFrame[1],seg[2],seg[4]);
       boundsFrame[2]=Math.max(boundsFrame[2],seg[1],seg[3]);boundsFrame[3]=Math.max(boundsFrame[3],seg[2],seg[4])
      }
      var frame=output.pathItems.rectangle(originY-boundsFrame[1]*K,originX+boundsFrame[0]*K,(boundsFrame[2]-boundsFrame[0])*K,(boundsFrame[3]-boundsFrame[1])*K);
      frame.filled=false;frame.stroked=true;frame.strokeColor=ink;frame.strokeWidth=z[5]*K;frame.note=tag;framesAI[key]=frame;
      if(o.dash==='虚线')frame.strokeDashes=[1.6*K,.9*K]
     }
     }else if(mark&&z[6]==='leader'){
     if(!byKey[key]){
      byKey[key]=output.groupItems.add();byKey[key].name='工艺引线';byKey[key].note='DB461wire.'+z[7]
     }
     aiPath(z,byKey[key]).note=tag
    }else{var pathItem=aiPath(z);if(mark)pathItem.note=tag}
   }
   if(z[0]==='T'){
    if(o.ps){var tl=output.artLayers.add();tl.kind=LayerKind.TEXT;tl.textItem.contents=z[4];tl.textItem.position=[UnitValue(x,'px'),UnitValue(y,'px')];tl.textItem.size=UnitValue(o.pt,'pt');tl.textItem.color=ink;tl.name=key+'.'+o.label;pickedText=tl}
    else{var text=output.textFrames.pointText([originX+x,originY-y]);text.contents=z[4];if(mark)text.note=key;var ca=text.textRange.characterAttributes;ca.size=z[3]*K;ca.fillColor=ink;
     if(z[5]&&z[7]==='notice'){ca.strokeColor=ink;ca.strokeWeight=z[3]*K*.028}
     if(z[6]==='#fff'){var whiteText=new CMYKColor();whiteText.cyan=whiteText.magenta=whiteText.yellow=whiteText.black=0;ca.fillColor=whiteText;ca.overprintFill=false}
     try{ca.textFont=app.textFonts.getByName((z[5]&&o.fontBold)||o.fontPS||(z[5]?'PingFangSC-Semibold':'PingFangSC-Regular'))}catch(e){}}
   }
   if(z[0]==='S'){
    var patch=output.pathItems.rectangle(originY-y,originX+x,z[3]*K,z[4]*K),color=new CMYKColor();
    color.cyan=z[5][0];color.magenta=z[5][1];color.yellow=z[5][2];color.black=z[5][3];
    patch.filled=true;patch.fillColor=color;patch.stroked=true;patch.strokeWidth=.1*K;
    var edge=new GrayColor();edge.gray=35;patch.strokeColor=edge
   }
   if(z[0]==='I'){var logo=output.placedItems.add();logo.file=new File(o.logoPath);logo.width=z[3]*K;logo.height=z[4]*K;logo.position=[originX+x,originY-y];logo.embed();sheet.zOrder(ZOrderMethod.SENDTOBACK)}
  }
 }
 if(mark){
  if(o.ps&&pickedText)doc.activeLayer=pickedText;
  if(!o.ps)updateLeaders()
 }
 if(!mark&&!o.ps){
  var artwork=[],items=output.pageItems;
  for(var n=0;n<items.length;n++)artwork.push(items[n]);
  var proof=output.groupItems.add();proof.name='印前确认单';
  for(n=0;n<artwork.length;n++)artwork[n].move(proof,ElementPlacement.PLACEATEND)
 }
 if(!mark&&o.record){
  if(o.ps)pic.xmpMetadata.rawData='<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:db="urn:drawbar:proof:1/" db:record="DB468-'+o.record+'"/></rdf:RDF></x:xmpmeta>';
  else sheet.note=o.record;
  if(extractRecord(output)!==o.record)error('文档未能保存确认单资料，原单已保留')
 }
 if(o.action==='update')old[0].remove();output=null;
 if(mark)return '已标注 · '+o.label;return '已生成印前确认图层'
}catch(e){if(output)try{output.remove()}catch(_){}if(historyBeforeForm)try{doc.activeHistoryState=historyBeforeForm}catch(_){}return '操作未完成 · '+e.message}
finally{
 if(tmp)try{tmp.close(SaveOptions.DONOTSAVECHANGES)}catch(_){}
 if(backup){try{doc.selection.load(backup)}catch(_){}try{backup.remove()}catch(_){}}
 if(units!==undefined)app.preferences.rulerUnits=units
}
}
})(__PRESS__)
