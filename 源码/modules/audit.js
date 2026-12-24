// Scope 0 = selection, 1 = current page, 2 = all pages.
// Return only plain numeric records, never evaluate clipboard data.
tool('audit',function(a){
  var scope=+a[0],op=a[1],token=a[2],active=doc.ActivePage;
  if(!/^[012]$/.test(a[0])||!/^Q[0-9]+$/.test(token))fail('统计指令无效。');
  function send(data){
    try{makeTemp('DBS'+token+';'+data).Copy();}finally{cleanup();}
  }
  if(op==="ground"){var lock=a[4]!=="0",size=pageGround(active,a[3],lock);send("ground;"+size.join(";")+";"+(lock?"1":"0"));return;}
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
