// DRAWBAR 2.28 · macOS · Typeface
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
  tool('typeface',function(a){
  if(!/^[0-3]$/.test(a[0])||a.length<2||a.length>6)fail('字体参数异常');
  var names=[],targets=[],style=+a[0],i;
  for(i=1;i<a.length;i++){
    var encoded=a[i],name='';
    if(!/^(?:[0-9A-F]{4}){1,128}$/.test(encoded))fail('字体名称无效');
    for(var j=0;j<encoded.length;j+=4)name+=String.fromCharCode(parseInt(encoded.substr(j,4),16));
    names.push(name);
  }
  for(i=0;i<shapes.length;i++)if(Number(shapes[i].Type)===6&&!shapes[i].Locked)targets.push(shapes[i]);
  if(!targets.length)fail('请选中可编辑的文字对象。图片和转曲轮廓不能直接换字体。');
  function key(n){return String(n).replace(/[\s_-]/g,'').toLowerCase().replace(/regular$/,'')}
  function accepted(n){
    for(var k=0;k<names.length;k++)if(key(names[k])===key(n))return true;
    return false;
  }
  // Corel can silently substitute the default font. Probe on a disposable object.
  begin();
  var plans=[],tested={};
  function apply(story,plan){
    story.Font=plan.name;
    if(plan.style){story.Bold=!!(style&1);story.Italic=!!(style&2);}
    reported=String(story.Font||'');return accepted(reported);
  }
  for(var t=0;t<targets.length;t++){
    var text=String(targets[t].Text.Story.Text).replace(/\s/g,'').slice(0,32)||'Aa123';
    var sample=text.charAt(0);
    if(!/[\u3400-\u9fff]/.test(sample)&&/[\u3400-\u9fff]/.test(text))sample+=text.match(/[\u3400-\u9fff]/)[0];
    if(!/[a-zA-Z]/.test(sample)&&/[a-zA-Z]/.test(text))sample+=text.match(/[a-zA-Z]/)[0];
    var reported='',plan=tested['@'+sample];
    if(!plan){
      for(i=0;i<names.length;i++){
        var useStyle=i!==0||!!style;
        for(var pass=0;pass<(useStyle&&!style?2:1);pass++){
          try{
            var probe=makeTemp(sample),candidate={name:names[i],style:useStyle&&pass===0};
            if(apply(probe,candidate)){plan=candidate;tested['@'+sample]=plan;break;}
          }catch(ignore){}finally{cleanup()}
        }
        if(plan)break;
      }
    }
    if(!plan)fail('系统已安装「'+names[0]+'」，CDR 未确认切换。'+(reported?'CDR 返回「'+reported.slice(0,55)+'」。':'')+'原文字未改动。请在 CDR 字体列表核对，若刚安装且未出现，请保存文档后重启 CDR。');
    plans.push(plan);
  }
  for(i=0;i<targets.length;i++){
    if(!apply(targets[i].Text.Story,plans[i]))fail('CDR 替换了该字体，请撤销并检查字体列表。');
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
