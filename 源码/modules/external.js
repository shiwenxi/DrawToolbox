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
