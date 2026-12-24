// Only own a single, explicitly named rectangle on a dedicated page layer.
function pageGround(page,code,lock){
  lock=lock!==false;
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
  var old=r,wasLocked=r&&r.Locked,created=false;
  begin();
  try{
    if(!b){b=page.CreateLayer(name);created=true;}
    if(bottom)b.MoveBelow(bottom);
    r=b.CreateRectangle(x-w/2,y+h/2,x+w/2,y-h/2);fresh=true;
    r.Name=name;r.Outline.SetNoOutline();r.Fill.ApplyUniformFill(ink);
    r.Locked=lock;
    if(!!r.Locked!==lock)fail('底色锁定状态设置失败。');
    if(old){old.Locked=false;old.Delete();}
  }catch(e){
    try{if(old)old.Locked=wasLocked;}catch(ignore){}
    try{if(fresh){r.Locked=false;r.Delete();}if(created)b.Delete();}catch(ignore){}
    throw e;
  }finally{try{layer.Activate();}catch(ignore){}}
  return [Math.round(w*100)/100,Math.round(h*100)/100];
}
