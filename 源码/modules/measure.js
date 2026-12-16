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
