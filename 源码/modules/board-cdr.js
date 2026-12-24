tool('board',function(a){
 var page=doc.ActivePage,key=boardKey(String(doc.FullFileName)+'|'+doc.Name+'|'+page.Index),made=[],map={}
 function info(s){var b=bounds(s);return {src:s,w:boardSize(b.r-b.l),h:boardSize(b.t-b.b)}}
 if(a[0]!=='make'){
  if(shapes.length!==1)fail('请单选一个图形或群组')
  var q=info(shapes[0])
  if(!q.w||!q.h)fail('请选择有宽高的图形')
  try{makeTemp('DBBOARD:'+a[0]+':'+key+':'+shapes[0].StaticID+':'+q.w+':'+q.h).Copy()}finally{cleanup()}
  return
 }
 var list=page.Shapes
 for(var i=1;i<=list.Count;i++){var shape=list.Item(i);map[String(shape.StaticID)]=shape}
 var plan=boardPlan(parts,key,function(id){return map[id]?info(map[id]):null})
 var x=page.CenterX+page.SizeWidth/2+15,y=page.CenterY+page.SizeHeight/2
 if(!isFinite(x+y))fail('无法读取页面尺寸')
 for(i=1;i<=list.Count;i++)x=Math.max(x,list.Item(i).RightX+15)
 function frame(l,t,w,h){var box=layer.CreateRectangle(l,t,l+w,t-h);made.push(box);box.Fill.ApplyNoFill();box.Outline.Width=.1}
 begin()
 try{
  frame(x,y,plan.w,plan.h)
  for(i=0;i<plan.jobs.length;i++){
   var j=plan.jobs[i]
   if(!j.src){frame(x+j.x,y-j.y,j.w,j.h);continue}
   var copy=j.src.Duplicate(0,0);made.push(copy)
   if(j.rot)copy.Rotate(90)
   copy.Move(x+j.x-copy.LeftX,y-j.y-copy.TopY)
   if(Math.abs(copy.LeftX-x-j.x)>.01||Math.abs(copy.TopY-y+j.y)>.01)fail('图形无法移动，请检查锁定状态')
  }
 }catch(e){for(i=made.length-1;i>=0;i--)try{made[i].Delete()}catch(ignore){}throw e}
})
