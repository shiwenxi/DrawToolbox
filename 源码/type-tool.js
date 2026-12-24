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
