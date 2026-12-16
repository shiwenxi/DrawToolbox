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
