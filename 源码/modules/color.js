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
