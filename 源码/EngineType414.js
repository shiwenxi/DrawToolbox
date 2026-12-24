// DRAWBAR 2.17 · macOS · Typeface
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
  // Scope 0 = selection, 1 = current page, 2 = all pages.
// Return only plain numeric records, never evaluate clipboard data.
tool('audit',function(a){
  var scope=+a[0],op=a[1],token=a[2],active=doc.ActivePage;
  if(!/^[012]$/.test(a[0])||!/^Q[0-9]+$/.test(token))fail('统计指令无效。');
  function send(data){
    try{makeTemp('DBS'+token+';'+data).Copy();}finally{cleanup();}
  }
  if(op==="ground"){var size=pageGround(active,a[3]);send("ground;"+size.join(";"));return;}
  if(op==='cards'){
    var inks=a.slice(3).map(processInk);
    if(!inks.length||inks.length>6)fail('请选择有颜色的列表页。');
    var x=active.CenterX-inks.length*13,y=active.CenterY+10;
    begin();
    inks.forEach(function(ink,i){
      var left=x+i*26,box=layer.CreateRectangle(left,y,left+24,y-14);
      box.Fill.ApplyUniformFill(ink.color);box.Outline.SetNoOutline();
      var v=ink.values,label=layer.CreateArtisticText(left,y-18,'C'+v[0]+' M'+v[1]+'\rY'+v[2]+' K'+v[3],undefined,undefined,undefined,8);
      label.Fill.ApplyUniformFill(host.CreateCMYKColor(0,0,0,100));
    });
    send('cards;'+inks.length);return;
  }
  if(!scope&&!shapes.length){send('empty');return;}
  var byKey={},rows=[],hits=[],roots=[],total=0,ignored=0,locked=0,visited=0,signature=[],hash=5381;
  function mix(s){for(var i=0;i<s.length;i++)hash=(hash*33^s.charCodeAt(i))>>>0;}
  mix(doc.Name+'|'+scope+'|'+active.Index);
  function record(s,root,onPage,editable,outline){
    var c=outline?s.Outline.Color:s.Fill.UniformColor;
    var kind=Number(c.Type),key,model='C',copy=c;
    if(c.IsSpot){
      model='S';key='S'+c.PaletteID+'.'+c.SpotColorID+'.'+c.Tint;
    }else if(kind===5){
      model='R';key='R'+c.RGBRed+'.'+c.RGBGreen+'.'+c.RGBBlue;
    }else if(kind!==2){ignored++;return;}
    if(model!=='C'){copy=c.GetCopy();copy.ConvertToCMYK();}
    var v=[copy.CMYKCyan,copy.CMYKMagenta,copy.CMYKYellow,copy.CMYKBlack];
    if(v.some(function(n){return typeof n!=='number'||!(n>=0&&n<=100);})){ignored++;return;}
    key=key||'C'+v.join('.');
    if(!/^[CRS][0-9.]+$/.test(key)){ignored++;return;}
    signature.push(s.StaticID+'|'+outline+'|'+key+'|'+editable);
    var item=byKey[key];
    if(!item){
      item=byKey[key]={key:key,v:v.map(Math.round).join('/'),counts:[0,0]};
      rows.push(item);
    }
    item.counts[outline]++;
    if(!editable)locked++;
    if(key===a[4]&&editable&&(a[5]==='0'||+a[5]===outline+1)){
      hits.push({s:s,o:outline});
      if(onPage&&roots[roots.length-1]!==root)roots.push(root);
    }
  }
  function walk(s,root,onPage,allowed){
    if(++visited>10000)fail('对象超过一万，请缩小统计范围。');
    var editable=false;
    try{editable=allowed&&!s.Locked&&s.Layer.Editable;}catch(e){}
    if(s.Type===7){list(s.Shapes,root,onPage,editable);return;}
    total++;
    if(s.Type===5){ignored++;return;}
    try{if(s.Fill.Type===1)record(s,root,onPage,editable,0);else if(s.Fill.Type!==0)ignored++;}catch(e){ignored++;}
    try{if(s.Outline.Type!==0)record(s,root,onPage,editable,1);}catch(e){ignored++;}
  }
  function list(collection,root,onPage,editable){
    var n=collection.Count;
    for(var i=1;i<=n;i++){
      var s=collection.Item(i);walk(s,root||s,onPage,editable);
    }
  }
  if(scope===0)shapes.forEach(function(s){walk(s,s,true,true);});
  else if(scope===1)list(active.Shapes,null,true,true);
  else for(var p=1;p<=doc.Pages.Count;p++){
    mix('page'+p);list(doc.Pages.Item(p).Shapes,null,p===active.Index,true);
  }
  signature.sort().forEach(mix);
  if(op==="scan"){
    if(rows.length>1000)fail('超过 1000 种颜色，请缩小统计范围。');
    rows.sort(function(u,v){return v.counts[0]+v.counts[1]-u.counts[0]-u.counts[1];});
    send(['scan',hash,total,ignored,locked,rows.length].concat(rows.map(function(r){
      return [r.key,r.v,r.counts[0],r.counts[1]].join(',');
    })).join(';'));return;
  }
  if(String(hash)!==a[3]){send('stale');return;}
  if(op==='select'){
    if(!roots.length){send('none');return;}
    send('select;'+roots.length);shapes=roots;return;
  }
  if(op!=='replace'||!/^([CR])/.test(a[4])||!/^([012])$/.test(a[5]))fail('只支持替换纯色 CMYK 或 RGB。');
  if(!hits.length){send('none');return;}
  var target=processInk(a[6]).color,ok=0;
  begin();
  hits.forEach(function(h){
    try{
      if(h.o)h.s.Outline.Color.CopyAssign(target);
      else h.s.Fill.ApplyUniformFill(target);
      ok++;
    }catch(e){}
  });
  send('replace;'+ok+';'+(hits.length-ok));
});

// Only own a single, explicitly named rectangle on a dedicated page layer.
function pageGround(page,code){
  var ink=processInk(code).color,w=page.SizeWidth,h=page.SizeHeight,x=page.CenterX,y=page.CenterY;
  if(!(w>0&&h>0&&isFinite(x)&&isFinite(y)))fail('无法读取画板尺寸。');
  var name='DrawBar_BG',layers=page.Layers,b=null,bottom=null,r=null,fresh=false;
  for(var i=1;i<=layers.Count;i++){
    var l=layers.Item(i);
    if(l.Name===name){if(b)fail('存在重名底色图层。');b=l;}
    else if(!l.Master&&!l.IsGuidesLayer&&l.Printable)bottom=l;
  }
  if(b&&(b.Master||!b.Printable||!b.Editable||!b.Visible||b.Shapes.Count>1))fail('底色图层已隐藏、锁定或有其他对象。');
  if(b&&b.Shapes.Count){
    r=b.Shapes.Item(1);
    if(r.Name!==name||r.Type!==1)fail('底色图层有其他对象，未修改。');
  }
  var old=r,created=false;
  begin();
  try{
    if(!b){b=page.CreateLayer(name);created=true;}
    if(bottom)b.MoveBelow(bottom);
    r=b.CreateRectangle(x-w/2,y+h/2,x+w/2,y-h/2);fresh=true;
    r.Name=name;r.Outline.SetNoOutline();r.Fill.ApplyUniformFill(ink);
    r.Locked=true;
    if(!r.Locked)fail('无法锁定底色。');
    if(old){old.Locked=false;old.Delete();}
  }catch(e){
    try{if(old)old.Locked=true;}catch(ignore){}
    try{if(fresh){r.Locked=false;r.Delete();}if(created)b.Delete();}catch(ignore){}
    throw e;
  }finally{try{layer.Activate();}catch(ignore){}}
  return [Math.round(w*100)/100,Math.round(h*100)/100];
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
function eanSettings(args){
  var centered=args[args.length-1]==='C',tracking=centered||args[args.length-1]==='A';
  if(tracking)args=args.slice(0,-1);
  var unit=args.length>=9?Number(args[8]):.33;
  if(!(unit>=.08&&unit<=3)||args.length<8||(args.length>9&&args.length!==13&&args.length!==14)||!/^([A-F0-9]{4}){1,128}$/.test(args[7]))fail('条码参数错误。');
  var bits=eanBits(args[0]),v=[],font='';
  for(var j=1;j<=6;j++){
    if(!/^\d{1,3}(\.\d{1,3})?$/.test(args[j])||+args[j]>200)fail('尺寸超出范围。');
    v.push(+args[j]);
  }
  for(var k=0;k<args[7].length;k+=4)font+=String.fromCharCode(parseInt(args[7].substr(k,4),16));
  if(/[\x00-\x1f]/.test(font))fail('字体名称无效。');
  var d=args.length>=13?args.slice(9,13).map(Number):[2.75,0,.33,0];
  if(d.some(function(v){return !isFinite(v)||v<0||v>200;})||d[0]<.1||d[1]>(tracking?8:7)*unit+.00001)fail('请检查数字尺寸。');
  var runs=args.length===14?unpackText(args[13]):null;
  var lead=d[3]||Math.min(2.25,v[2]/2);
  if(v[1]<1||v[0]<v[1]||v[2]<Math.min(2,unit*6)-.001||v[0]+v[5]+(centered?v[4]:0)+0.00001<v[1]+d[0]+d[2])fail('请检查条高和数字所需空间。');
  return {centered:centered,tracking:tracking,runs:runs,digit:d,lead:lead,unit:unit,bits:bits,h:v[0],s:v[1],left:v[2],right:v[3],top:v[4],bottom:v[5],font:font};
}
// CDR for Mac can silently discard long group names. Store short, numbered
// fragments on the members before grouping. Never require metadata to draw.
function eanSave(items,args){
  var s=args.slice(0,13).concat(['A','C'].indexOf(args[args.length-1])>=0?args.slice(-1):[]).join(':'),chunk=Math.max(16,Math.ceil(s.length/items.length)),count=Math.ceil(s.length/chunk);
  for(var i=0;i<count;i++){
    try{items[i].Name='DBE'+('0'+i).slice(-2)+('0'+count).slice(-2)+'_'+s.slice(i*chunk,(i+1)*chunk);}catch(ignore){}
  }
}
function eanSelected(){
  var g=shapes[0],data=null,reason='请只选一个工具箱生成的完整条码组。';
  if(shapes.length!==1||!g.Shapes)fail(reason);
  var n=Number(g.Shapes.Count);if(n!==34&&n!==44)fail(reason);
  var name=String(g.Name);
  if(/^EAN13:\d{13}:/.test(name))data=name.split(':').slice(1);
  else{
    var chunks=[],count=0;
    for(var i=1;i<=n;i++){
      var m=/^DBE(\d\d)(\d\d)_([A-F0-9:.]{1,21})$/.exec(String(g.Shapes.Item(i).Name));
      if(!m)continue;
      if((count&&count!==+m[2])||+m[1]>=+m[2]||+m[2]>n||chunks[+m[1]])fail(reason);
      count=+m[2];chunks[+m[1]]=m[3];
    }
    if(!count)fail(reason);
    for(i=0;i<count;i++)if(!chunks[i])fail(reason);
    data=chunks.join('').split(':');
    if(name!=='EAN13_'+data[0]&&name!=='')fail(reason);
  }
  eanSettings(data);return data;
}
function eanReply(s){
  try{makeTemp(s).Copy();}finally{cleanup();}
}
tool('eanread',function(){
  var saved;
  try{saved=eanSelected();}catch(ignore){}
  try{readExternal(saved);}catch(e){
    if(saved)eanReply('EAN13:'+saved.join(':'));else eanReply('DBSCAN:EMPTY');
  }
});
tool('eanscan',function(){
  // Do not trust old group names. Read visible digit objects in spatial order.
  var pieces=[],found=[],visited=0;
  function normalize(s){
    return s.replace(/[０-９]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-65248);});
  }
  function accept(s){
    if(!/^\d{13}$/.test(s))return;
    try{eanBits(s);if(found.indexOf(s)<0)found.push(s);}catch(ignore){}
  }
  function inspectShape(it,depth){
    if(++visited>800||depth>12)return;
    var story='';
    try{if(it.Type==6||it.Type===undefined)story=normalize(String(it.Text.Story.Text));}catch(ignore){}
    if(story){
      var digits=story.replace(/[\s\-\u0000]/g,'');
      if(/^\d{1,13}$/.test(digits))pieces.push({x:Number(it.LeftX),digits:digits});
      var numbers=digits.match(/\d+/g)||[];
      for(var j=0;j<numbers.length;j++)accept(numbers[j]);
      return;
    }
    try{if(it.Type==7||it.Type===undefined){
      var children=it.Shapes;
      for(var k=1;k<=children.Count&&visited<800;k++)inspectShape(children.Item(k),depth+1);
    }}catch(ignore){}
  }
  for(var i=0;i<shapes.length;i++)inspectShape(shapes[i],0);
  pieces.sort(function(a,b){return a.x-b.x;});
  accept(pieces.map(function(p){return p.digits;}).join(''));
  if(found.length===1){eanReply('DBSCAN:'+found[0]);return;}
  if(found.length>1){eanReply('DBSCAN:MULTI');return;}
  // Mac CorelDRAW places a PNG/TIFF rendering of the selected artwork on the pasteboard.
  try{if(shapes.length===1)shapes[0].Copy();else range.Copy();}
  catch(e){eanReply('DBSCAN:EMPTY');}
});
// Keep the original font outlines. Only point size controls glyph height,
// and Corel's own tracking controls the width of each six-digit string.
function fitNumbers(t,th,target){
  var story=t.Text.Story;
  for(var j=0;j<3;j++){
    var h=Number(t.SizeHeight),pt=Number(story.Size);
    if(!(h>0&&pt>0))fail('无法读取字体高度，请检查数字字体。');
    if(Math.abs(h-th)<.0005)break;
    story.Size=pt*th/h;
  }
  if(Math.abs(t.SizeHeight-th)>.005)fail('无法按字号设置数字高度。');
  if(!target)return;
  var initial=Number(story.CharSpacing),w=Number(t.SizeWidth);
  if(!isFinite(initial)||!(w>0))fail('无法读取字间距。');
  story.CharSpacing=initial+50;
  var slope=(Number(t.SizeWidth)-w)/50;
  if(!(slope>0))fail('当前字体无法调整字间距。');
  var estimate=initial+(target-w)/slope;
  if(estimate < -100||estimate>1000)fail('字距超出排版范围，请调整字高或字距。');
  var best=Math.round(estimate),error=Infinity;
  for(j=Math.floor(estimate);j<=Math.ceil(estimate);j++){
    story.CharSpacing=j;
    var diff=Math.abs(Number(t.SizeWidth)-target);
    if(diff<error){error=diff;best=j;}
  }
  story.CharSpacing=best;
  if(error>Math.max(.01,slope*.55))fail('字距无法匹配，请调整字高或字距。');
}
tool('ean',function(args){
  var mode=args.shift();
  if(mode!=='new'&&mode!=='edit')fail('条码操作无效。');
  var cfg=eanSettings(args),old=null,items=[],group=null;
  var width=95*cfg.unit+cfg.left+cfg.right,height=cfg.top+cfg.h+cfg.bottom,x,y;
  if(mode==='edit'){
    eanSelected();old=shapes[0];
    if(Math.abs(Number(old.RotationAngle)||0)>0.001)fail('请先将条码旋转角度还原为 0°。');
    var box=bounds(old);x=(box.l+box.r-width)/2;y=(box.t+box.b+height)/2;
    if(old.Layer)layer=old.Layer;
  }else if(shapes.length){
    var ref=allBounds(shapes);x=ref.l;y=ref.b-5;
  }else{
    var page=doc.ActivePage,cx=Number(page.CenterX),cy=Number(page.CenterY);
    if(!isFinite(cx))cx=Number(page.SizeWidth)/2;
    if(!isFinite(cy))cy=Number(page.SizeHeight)/2;
    if(!isFinite(cx)||!isFinite(cy))fail('无法定位页面，请选中参考对象后插入。');
    x=cx-width/2;y=cy+height/2;
  }
  var black=host.CreateCMYKColor(0,0,0,100),paper=host.CreateCMYKColor(0,0,0,0);
  function plain(shape,ink){
    if(!shape)fail('无法建立条码对象。');
    items.push(shape);shape.Outline.SetNoOutline();shape.Fill.ApplyUniformFill(ink);return shape;
  }
  begin();
  try{
    plain(layer.CreateRectangle(x,y,x+width,y-height),paper);
    var a=x+cfg.left,b=y-cfg.top,i=0;
    while(i<95){
      if(cfg.bits[i]==='0'){i++;continue;}
      var start=i;while(cfg.bits[i]==='1')i++;
      var guard=start<3||(start>=45&&start<50)||start>=92;
      plain(layer.CreateRectangle(a+start*cfg.unit,b,a+i*cfg.unit,b-(guard?cfg.h:cfg.s)),black);
    }
    var texts=[args[0].slice(0,1),args[0].slice(1,7),args[0].slice(7)];
    for(i=0;i<3;i++){
      var run=cfg.runs&&cfg.runs[i],offset=i===0?-cfg.lead:cfg.unit*(i===1?24:71);
      var t=plain(layer.CreateArtisticText(a,b,texts[i],undefined,undefined,cfg.font,11),black);
      var th=run?run[2]:cfg.digit[0];
      var pitch=cfg.tracking&&cfg.digit[1]?cfg.digit[1]:7*cfg.unit;
      var allowance=!cfg.tracking&&cfg.digit[1]?cfg.digit[1]:Math.min(5.75*cfg.unit,th*.66);
      fitNumbers(t,th,i?(run?run[1]:5*pitch+allowance):0);
      var center=run?run[0]:offset;
      if(i===0&&cfg.tracking&&!run&&!cfg.digit[3])center=cfg.centered?-5.5*cfg.unit:-cfg.left/2;
      if(i===0&&((!cfg.centered&&center-t.SizeWidth/2 < -cfg.left-.001)||center+t.SizeWidth/2>.001))fail('首位数字放不下，请调整首位偏移、左边距或字高。');
      if(i&&t.SizeWidth>42*cfg.unit+.002)fail('六位数字超出黑条区域，请减小字距或字高。');
      t.CenterX=a+center;t.CenterY=b-cfg.s-(run?run[3]:cfg.digit[2])-th/2;
    }
    if(cfg.centered){
      var content=allBounds(items.slice(1));
      if(content.r-content.l>width+.001||content.t-content.b>height+.001)fail('数字与黑条超出白框，请扩大白框。');
      var dx=x+width/2-(content.l+content.r)/2,dy=y-height/2-(content.t+content.b)/2;
      for(i=1;i<items.length;i++)items[i].Move(dx,dy);
    }
    eanSave(items,args);
    items[0].CreateSelection();
    for(i=1;i<items.length;i++)items[i].AddToSelection();
    var sel=host.ActiveSelectionRange;
    if(sel.Count!==34)fail('条码未完整选中。');
    group=sel.Group();
    if(!group)fail('条码组合失败。');
    try{group.Name='EAN13_'+args[0];}catch(ignore){}
    group.CreateSelection();
    if(old)old.Delete();
    shapes=[group];
  }catch(e){
    if(group){try{group.Delete();}catch(ignore){}}
    else for(var n=items.length-1;n>=0;n--){try{items[n].Delete();}catch(ignore){}}
    throw e;
  }
});

tool('pick',function (args) {
  if(shapes.length!==1)fail('取色时请只选一个纯色填充的对象。');
  var shape=shapes[0],c;
  if(shape.Fill.Type===1)c=shape.Fill.UniformColor.GetCopy();
  else if(shape.Fill.Type===0 && shape.Outline.Type!==0)c=shape.Outline.Color.GetCopy();
  else fail('请选择纯色填充对象，或在面板中直接选色。');
  if(Number(c.Type)!==2)c.ConvertToCMYK();
  var values=[c.CMYKCyan,c.CMYKMagenta,c.CMYKYellow,c.CMYKBlack].map(function(n){
    if(typeof n!=='number'||!isFinite(n)||n<0||n>100)fail('读取 CMYK 数值失败。');return Math.round(n);
  });
  var code=values.join('/');
  try{makeTemp(code).Copy();}catch(err){alert('对象 CMYK 为 '+code+'，请在主色框中输入。');return;}
  finally{cleanup();}
});
// All palette operations use process colours. Legacy HEX requests can still
// occur immediately after upgrading, before the first click in the new bar.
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
tool('fill',function(args){
  if(args.length!==1)fail('颜色指令无效。');
  var c=processInk(args[0]).color;begin();
  for(var i=0;i<shapes.length;i++)shapes[i].Fill.ApplyUniformFill(c);
});
tool('swatches',function(args){
  if(args.length<2||args.length>10)fail('色卡指令无效。');
  var inks=args.map(processInk),black=processInk('C0M0Y0K100').color;
  var b=allBounds(shapes),x=b.l,y=b.b-8;
  begin();
  for(var i=0;i<inks.length;i++){
    var tile=layer.CreateRectangle(x,y,x+22,y-14),v=inks[i].values;
    tile.Fill.ApplyUniformFill(inks[i].color);tile.Outline.SetNoOutline();
    var label=layer.CreateArtisticText(x,y-18,'C'+v[0]+'  M'+v[1]+'\rY'+v[2]+'  K'+v[3],undefined,undefined,undefined,8);
    label.Fill.ApplyUniformFill(black);x+=24;
  }
});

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

// Decode the 30 individual black runs. Never use object names as evidence.
function externalDigits(bars,unit){
  var bits='',left=bars[0].l;
  bars.forEach(function(r){
    var a=(r.l-left)/unit,b=(r.r-left)/unit;
    if(Math.abs(a-Math.round(a))>.39||Math.abs(b-Math.round(b))>.39||Math.round(a)<bits.length||Math.round(b)<=Math.round(a))fail('黑条间距不符合 EAN-13。');
    while(bits.length<Math.round(a))bits+='0';
    while(bits.length<Math.round(b))bits+='1';
  });
  var parity='',digits='';
  for(var i=0;i<12;i++){
    var at=i<6?3+7*i:50+7*(i-6),word=bits.substr(at,7),found=false;
    for(var j=0;j<10;j++){
      var l=eanLeft[j],right=l.replace(/[01]/g,function(c){return c==='1'?'0':'1';});
      if(i<6?(word===l||word===right.split('').reverse().join('')):word===right){
        if(i<6)parity+=word===l?'L':'G';
        digits+=j;found=true;break;
      }
    }
    if(!found)fail('条码图案无效。');
  }
  digits=eanParity.indexOf(parity)+digits;
  if(eanBits(digits)!==bits)fail('条码校验失败。');
  return digits;
}
function externalID(){
  var hash=7;
  shapes.map(function(s){return String(s.StaticID);}).sort().forEach(function(id){
    for(var i=0;i<id.length;i++)hash=(hash*31+id.charCodeAt(i))>>>0;
  });
  return String(hash);
}
tool('eanphoto',function(a){
  if(a[0]!==externalID()){eanReply('DBSCAN:EMPTY');return;}
  if(shapes.length===1)shapes[0].Copy();else range.Copy();
});
function readExternal(saved){
  var whole=allBounds(shapes),width=whole.r-whole.l,height=whole.t-whole.b;
  var outlines=[],hasNumbers=false,bars=[],fonts=[],letters=[],visited=0,frames=[],bitmap=false;
  function inspect(s,depth){
    if(++visited>1500||depth>15)fail('请只选一个完整条码。');
    var type=Number(s.Type);
    if(type===7){var parts=s.Shapes;for(var i=1;i<=parts.Count;i++)inspect(parts.Item(i),depth+1);return;}
    if(type===5){bitmap=true;return;}
    if(type===6){
      try{var story=s.Text.Story,f=String(story.Font);var txt=String(story.Text).replace(/\s/g,'');
        if(/[0-9]/.test(txt))hasNumbers=true;
        if(/^[0-9]{1,6}$/.test(txt)){
          var letter=bounds(s);letter.text=txt;letter.track=Number(story.CharSpacing)||0;
          letters.push(letter);
        }if(/[0-9]/.test(story.Text)&&f&&fonts.indexOf(f)<0)fonts.push(f);}catch(ignore){}
      return;
    }
    function add(b){
      var w=b.r-b.l,h=b.t-b.b;
      if(w>0&&h>=height*.28&&h>w*2&&w<width*.06)bars.push(b);
      else if(w>0&&h>0&&w<width*.09&&h<height*.35)outlines.push(b);
      if(w>=width*.8&&h>=height*.8)frames.push(b);
    }
    if(type===3){
      var paths=s.Curve.SubPaths;
      if(paths.Count>1500)fail('曲线过多，请单选条码。');
      for(var k=1;k<=paths.Count;k++){
        var p=paths.Item(k),b=p.BoundingBox;
        if(p.Closed)add({l:b.x,r:b.x+b.Width,b:b.y,t:b.y+b.Height});
      }
    }else if(type===1)add(bounds(s));
  }
  shapes.forEach(function(s){inspect(s,0);});
  if(bars.length>=60){eanReply('DBSCAN:MULTI');return;}
  if(bars.length!==30||bitmap){
    if(saved)throw Error("无法测量原组");
    eanReply(['DBIMG',externalID(),width.toFixed(5),height.toFixed(5)].join(':'));return;
  }
  bars.sort(function(a,b){return a.l-b.l;});
  var first=bars[0],last=bars[29],unit=(last.r-first.l)/95,code=externalDigits(bars,unit);
  var guards=[],normal=[],tops=[];
  bars.forEach(function(b,i){
    (i<2||i===14||i===15||i>=28?guards:normal).push(b.t-b.b);tops.push(b.t);
  });
  function median(a){
    a.sort(function(x,y){return x-y;});
    if(a[a.length-1]-a[0]>Math.max(.15,unit*.6))fail('条码高度不一致，请检查旋转和所选对象。');
    return a[a.length>>1];
  }
  var h=median(guards),s=median(normal),top=median(tops),font='';
  if(fonts.length===1&&fonts[0].length<=128)for(var i=0;i<fonts[0].length;i++)font+=('000'+fonts[0].charCodeAt(i).toString(16).toUpperCase()).slice(-4);
  var frame=frames.length===1?frames[0]:whole;
  var sizes=[h,s,first.l-frame.l,frame.r-last.r,frame.t-top,top-h-frame.b];
  var dims=[],runs=[],token='',pitch=0;
  // Merge counters (e.g. both holes in an 8) with their outer contour.
  if(!letters.length&&outlines.length){
    outlines.sort(function(a,b){return a.l-b.l;});
    outlines.forEach(function(v){
      if(v.t>top-s+unit*.12||v.b<frame.b-.01||v.t-v.b<.2*unit)return;
      var q=letters[letters.length-1];
      if(q&&v.l<q.r-.001){
        q.r=Math.max(q.r,v.r);q.t=Math.max(q.t,v.t);q.b=Math.min(q.b,v.b);
      }else{v.text='0';letters.push(v);}
    });
  }
  letters.sort(function(a,b){return a.l-b.l;});
  if(letters.length===3&&letters[0].text.length===1&&letters[1].text.length===6&&letters[2].text.length===6){
    runs=letters.map(function(r){return [(r.l+r.r)/2-first.l,r.r-r.l,r.t-r.b,top-s-r.t,r.track];});
  }
  if(letters.length===13&&letters.every(function(r){return r.text.length===1;})){
    letters.sort(function(a,b){return a.l-b.l;});
    var heights=[],widths=[],gaps=[];
    letters.forEach(function(r){heights.push(r.t-r.b);widths.push(r.r-r.l);gaps.push(top-s-r.t);});
    function mid(a){return a.sort(function(x,y){return x-y;})[6];}
    var lead=first.l-(letters[0].l+letters[0].r)/2;
    if(lead>0&&mid(gaps)>=-.001){
      var letterWidth=mid(widths),steps=[];
      for(var j=2;j<13;j++)if(j!==7)steps.push((letters[j].l+letters[j].r-letters[j-1].l-letters[j-1].r)/2);
      steps.sort(function(a,b){return a-b;});
      pitch=(steps[4]+steps[5])/2;
      if(pitch>0&&pitch<=8*unit){
        function group(lo,hi){
          var L=letters[lo].l,R=letters[hi].r,T=-Infinity,B=Infinity;
          for(var k=lo;k<=hi;k++){T=Math.max(T,letters[k].t);B=Math.min(B,letters[k].b);}
          return [(L+R)/2-first.l,R-L,T-B,Math.max(0,top-s-T),0];
        }
        runs=[group(0,0),group(1,6),group(7,12)];
      }
      dims=[mid(heights),letterWidth,Math.max(0,mid(gaps)),lead].map(function(v){return v.toFixed(3);});
    }
  }
  if(runs.length){
    var firstRun=runs[0],main=runs[1];
    if(!pitch){
      pitch=(main[1]+runs[2][1]-2*firstRun[1])/10;
      if(saved&&saved.length>=14&&Number(saved[8])>0&&/^[AC]$/.test(saved[saved.length-1])){
        var requested=Number(saved[10])?Number(saved[10])*unit/Number(saved[8]):7*unit;
        if(Math.abs(requested-pitch)<unit*.6)pitch=requested;
      }
    }
    if(!(pitch>0&&pitch<=8*unit))pitch=0;
    dims=[(main[2]+runs[2][2])/2,pitch,Math.max(0,main[3]),Math.max(0,-firstRun[0])].map(function(v){return v.toFixed(3);});
    token=packText(runs);
  }
  if(!dims.length&&(hasNumbers||outlines.length)){
    eanReply(['DBIMG',externalID(),width.toFixed(5),height.toFixed(5)].join(':'));return;
  }
  var data=[saved?'EAN13':'DBEXT',code].concat(sizes.map(function(n){return Math.max(0,n).toFixed(3);}),[font||(saved?saved[7]:'NONE'),unit.toFixed(6)]);
  if(!saved)data.push(frames.length===1?'BOX':'BOUNDS');
  if(saved&&!dims.length)throw Error('无文字轮廓');
  eanReply(data.concat(dims,token?[token]:[],saved&&saved[saved.length-1]==='C'?['C']:[]).join(':'));
}

// Per text run: centre relative to the first bar, width, height, gap, tracking.
// Signed thousandths in fixed-size hex keep the command clipboard-safe.
function packText(runs){
  var token='B';
  runs.forEach(function(run){run.forEach(function(v){
    var n=Math.round(v*1000)+8388608;
    if(!isFinite(n)||n<0||n>16777215)fail('文字尺寸无效。');
    token+=('00000'+n.toString(16).toUpperCase()).slice(-6);
  });});
  return token;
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

// All geometry is in millimetres. Each measured box gets its own editable group.
tool('measure',function (args) {
  var each=args[0]==='each', axis=args[1], gap=Number(args[2]), prec=Number(args[3]);
  var manual=Number(args[4]||0), ink=args[5]||'1E444D';
  if(!/^(each|total)$/.test(args[0])||!/^(wh|w|h)$/.test(axis)||!(gap>=1&&gap<=500)||[0,1,2,3].indexOf(prec)<0||!(manual===0||manual>=4&&manual<=500))fail('标注参数无效，请检查标注设置。');
  var color=processInk(ink).color;
  var jobs=each?shapes.map(function(s){return bounds(s);}):[allBounds(shapes)], made=0;
  function draw(box) {
    var l=box.l,r=box.r,t=box.t,b=box.b,w=r-l,h=t-b,items=[];
    var pt=manual||Math.max(9,Math.min(240,Math.round(Math.max(w,h)*0.072)));
    var em=pt*25.4/72, lw=Math.max(0.12,em*0.043),ext=Math.min(em*0.36,gap*0.36);

    function line(x1,y1,x2,y2) {
      var s=layer.CreateLineSegment(x1,y1,x2,y2);
      if(!s)fail('当前图层无法创建线段，请切换到可编辑的普通图层。');
      items.push(s);s.Outline.Width=lw;
      s.Outline.Color.CopyAssign(color);
    }
    function dim(vertical,length) {
      if(length<0.00001)return;
      // u follows the measured edge, v points away from the object.
      function stroke(u,v,U,V) {
        if(vertical)line(l-v,b+u,l-V,b+U);
        else line(l+u,t+v,l+U,t+V);
      }
      var d=gap, arrow=Math.min(em*0.68,length*0.26),wing=arrow*0.35;
      stroke(0,ext,0,d+ext);stroke(length,ext,length,d+ext);stroke(0,d,length,d);
      stroke(0,d,arrow,d-wing);stroke(0,d,arrow,d+wing);
      stroke(length,d,length-arrow,d-wing);stroke(length,d,length-arrow,d+wing);
      var content=length.toFixed(prec)+' mm', tx=vertical?l-d-em*.7:(l+r)/2,ty=vertical?(b+t)/2:t+d+em*.7;
      var label=layer.CreateArtisticText(tx,ty,content,undefined,undefined,undefined,pt);
      if(!label)fail('无法创建尺寸文字。');
      items.push(label);label.Fill.ApplyUniformFill(color);if(vertical)label.Rotate(90);
      label.CenterX=tx;label.CenterY=ty;
      made++;
    }
    if(axis.indexOf('w')>=0)dim(false,w);
    if(axis.indexOf('h')>=0)dim(true,h);
    if(items.length>1){
      try {
        items[0].CreateSelection();
        for(var n=1;n<items.length;n++)items[n].AddToSelection();
        var selected=host.ActiveSelectionRange;
        if(selected.Count===items.length){var g=selected.Group();if(g)g.Name='尺寸 '+w.toFixed(prec)+' × '+h.toFixed(prec)+' mm';}
      }catch(groupError){/* Individual vector components are still valid. */}
    }
  }
  begin();
  for(var j=0;j<jobs.length;j++)draw(jobs[j]);
  if(!made)fail('所选方向的尺寸为零。');
});

// Validate the entire selection before starting an undo group.
tool('radial',function(a){
 var diameter=a[0]==='dia',corner=a[1],gap=Number(a[2]),dp=Number(a[3]),font=Number(a[4]),ink=a[5];
 if(!/^(dia|rad)$/.test(a[0])||!/^(ur|ul|lr|ll|all)$/.test(corner)||!(gap>=1&&gap<=500)||[0,1,2,3].indexOf(dp)<0||!(font===0||font>=4&&font<=500))fail('请检查圆角或直径参数。');
 var jobs=[],k=Math.SQRT1_2;
 function plan(s){
   var b=bounds(s),w=b.r-b.l,h=b.t-b.b,cx=(b.r+b.l)/2,cy=(b.t+b.b)/2;
   if(!(w>0&&h>0))fail('无法标注零尺寸对象。');
   function add(x,y,r,sx,sy,unit){
     jobs.push({x:x,y:y,r:r,u:unit?sx:sx*k,v:unit?sy:sy*k,box:b,pt:font||Math.max(9,Math.min(240,Math.round(Math.max(w,h)*.072)))});
   }
   if(Number(s.Type)===3){curveDimensions(s,b,diameter,corner,add);return;}
   if(Number(s.Type)===2){
     var e=s.Ellipse,rx=Number(e.HRadius),ry=Number(e.VRadius);
     if(Number(e.Type)!==0||!(rx>0&&ry>0)||Math.abs(rx-ry)>.0001||Math.abs(w-h)>.0002||Math.abs(w-2*rx)>.001)fail('请选完整正圆，椭圆、圆弧和扇形不适用。');
     add(cx,cy,rx,1,1);return;
   }
   if(diameter)fail('直径标注请选完整正圆。');
   if(Number(s.Type)!==1||!s.Rectangle)fail('R 角请选圆角矩形、转曲圆角或正圆。');
   if(Math.abs(Number(s.RotationAngle)||0)%360>.0001||Math.abs(Number(s.SkewAngle)||0)>.0001)fail('请选未旋转、未倾斜的圆角矩形。');
   var rect=s.Rectangle,before=jobs.length;
   if(Number(rect.CornerType)!==0)fail('内凹角与倒角不属于圆角。');
   function one(id,r,sx,sy){
     if(corner!=='all'&&corner!==id)return;
     r=Number(r);
     if(!isFinite(r)||r<0||r>Math.min(w,h)+.001)fail('无法读取有效的圆角半径。');
     if(r>0)add((sx>0?b.r:b.l)-sx*r,(sy>0?b.t:b.b)-sy*r,r,sx,sy);
   }
   one('ur',rect.RadiusUpperRight,1,1);one('ul',rect.RadiusUpperLeft,-1,1);
   one('lr',rect.RadiusLowerRight,1,-1);one('ll',rect.RadiusLowerLeft,-1,-1);
   if(before===jobs.length)fail('所选位置没有圆角，请更换角位或选择全部圆角。');
 }
 shapes.forEach(plan);
 var color=processInk(ink).color;
 function draw(j){
   var items=[],em=j.pt*25.4/72,lw=Math.max(.12,.043*em),u=j.u,v=j.v,r=j.r;
   var text=(diameter?'Φ':'R')+((diameter?2:1)*r).toFixed(dp)+' mm';
   function line(x,y,X,Y){
     var l=layer.CreateLineSegment(x,y,X,Y);items.push(l);l.Outline.Width=lw;l.Outline.Color.CopyAssign(color);
   }
   function arrow(x,y,dx,dy){
     var len=Math.min(em*.68,r*.42),wing=len*.35;
     line(x,y,x+dx*len+dy*wing,y+dy*len-dx*wing);
     line(x,y,x+dx*len-dy*wing,y+dy*len+dx*wing);
   }
   var x=j.x+r*u,y=j.y+r*v,sx=u>0?1:-1,sy=v>0?1:-1;
   var run=Math.max(gap,em,(sy>0?j.box.t-y:y-j.box.b)+gap),X=x+sx*run,Y=y+sy*run;
   if(diameter){
     var ax=j.x-r*u,ay=j.y-r*v;
     line(ax,ay,x,y);arrow(ax,ay,u,v);arrow(x,y,-u,-v);
   }else arrow(x,y,u,v);
   line(x,y,X,Y);
   var label=layer.CreateArtisticText(X,Y,text,undefined,undefined,undefined,j.pt);
   items.push(label);label.Fill.ApplyUniformFill(color);
   var width=(Number(label.SizeWidth)||em*text.length*.6)+.55*em;
   line(X,Y,X+sx*width,Y);
   label.CenterX=X+sx*width/2;label.CenterY=Y+sy*em*.75;
   items[0].CreateSelection();
   for(var i=1;i<items.length;i++)items[i].AddToSelection();
   var sel=host.ActiveSelectionRange;
   if(sel.Count===items.length){var g=sel.Group();if(g)g.Name=text;}
 }
 begin();jobs.forEach(draw);
});

tool('typeface',function(a){
  if(!/^(?:[0-9A-F]{4}){1,128}$/.test(a[0])||!/^[0-3]$/.test(a[1]))fail('字体参数异常');
  var name='',targets=[];
  for(var j=0;j<a[0].length;j+=4)name+=String.fromCharCode(parseInt(a[0].substr(j,4),16));
  for(var i=0;i<shapes.length;i++)if(Number(shapes[i].Type)===6&&!shapes[i].Locked)targets.push(shapes[i]);
  if(!targets.length)fail('请选中可编辑的文字对象。图片和转曲轮廓不能直接换字体。');
  begin();
  for(i=0;i<targets.length;i++){
    var story=targets[i].Text.Story;
    story.Font=name;
    story.Bold=!!(a[1]&1);story.Italic=!!(a[1]&2);
  }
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
