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
