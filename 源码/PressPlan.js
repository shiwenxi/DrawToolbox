// Millimetres, origin at top left. The same drawing instructions feed all three hosts.
function pressPosition(o,w,h,boxes){
 if(o.action==='update'&&o.anchor)return o.anchor;
 var l=0,t=0,r=w,b=h;
 if(boxes.length){
  l=t=Infinity;r=b=-Infinity;
  for(var j=0;j<boxes.length;j++){var z=boxes[j];l=Math.min(l,z[0]);t=Math.min(t,z[1]);r=Math.max(r,z[2]);b=Math.max(b,z[3])}
  if(!isFinite(l+t+r+b))throw Error('选区边界无效');
 }
 var x=l,y=t;
 if(o.side==='左侧')x=l-o.gap-o.W;
 if(o.side==='右侧')x=r+o.gap;
 if(o.side==='上方')y=t-o.gap-o.H;
 if(o.side==='下方')y=b+o.gap;
 return [x,y]
}
function pressPlan(o,w,h,boxes){
 var p=[],i,j,pt=25.4/72,sz=o.pt*pt,stroke=o.stroke;
 function L(x,y,X,Y,b){p.push(['L',x,y,X,Y,b||stroke,part,i,together?0:i]);}
 function segment(x,y,X,Y){
  if(o.dash!=='虚线')return L(x,y,X,Y);
  var n=Math.min(90,Math.max(1,Math.round((Math.abs(x-X)+Math.abs(y-Y))/Math.max(2,stroke*8))));
  for(var k=0;k<n;k++)L(x+(X-x)*k/n,y+(Y-y)*k/n,x+(X-x)*(k+.62)/n,y+(Y-y)*(k+.62)/n);
 }
 if(o.action!=='mark'){
  var pos=pressPosition(o,w,h,boxes),x=pos[0],y=pos[1];
  for(i=0;i<o.ops.length;i++){var a=o.ops[i].slice();a[1]+=x;a[2]+=y;if(a[0]==='L'){a[3]+=x;a[4]+=y}p.push(a)}
  return p
 }
 if(!boxes.length||boxes.length>100)throw Error('请选中 1 至 100 个对象');
 var l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(i=0;i<boxes.length;i++){var v=boxes[i];l=Math.min(l,v[0]);t=Math.min(t,v[1]);r=Math.max(r,v[2]);b=Math.max(b,v[3])}
 var together=o.group==='合并标注'&&boxes.length>1;
 var auto=o.dir==='自动',dir=auto?(l>w-r?'左侧':'右侧'):o.dir,vert=dir==='上方'||dir==='下方',neg=dir==='左侧'||dir==='上方',sign=neg?-1:1,tw=sz*o.label.length,prev=-Infinity;
 boxes=boxes.slice().sort(function(a,b){return a[vert?0:1]-b[vert?0:1]});
 var joinX=neg?l-o.pad-o.lead:r+o.pad+o.lead,joinY=neg?t-o.pad-o.lead:b+o.pad+o.lead;
 for(i=0;i<boxes.length;i++){
  var z=boxes[i],x1=z[0]-o.pad,y1=z[1]-o.pad,x2=z[2]+o.pad,y2=z[3]+o.pad;
  var part="frame";segment(x1,y1,x2,y1);segment(x2,y1,x2,y2);segment(x2,y2,x1,y2);segment(x1,y2,x1,y1);
  var X=vert ? (x1+x2)/2 : (neg ? x1 : x2);var Y=vert ? (neg ? y1 : y2) : (y1+y2)/2;
  var u=vert?Math.max(prev+tw+3,X):X+sign*o.lead,V=vert?Y+sign*o.lead:Math.max(prev+sz*1.65,Y);
  if(together){u=vert?(l+r)/2:joinX;V=vert?joinY:(t+b)/2}
  if(auto&&o.ps){u=Math.max(tw+1,Math.min(w-tw-1,u));V=Math.min(h-sz,Math.max(sz,V))}
  prev=vert?u:V;
  part="leader";L(X,Y,u,V);var tx=vert?u-tw/2:(neg?u-tw-1:u+1),ty=vert?V+(neg?-1:sz+1):V+sz*.35;
  if(!together||i===0)p.push(['T',tx,ty,sz,o.label,0,'caption',i,i]);
  var a0=Math.atan2(V-Y,u-X),R=Math.min(o.lead/3,sz*.58);
  if(o.tip==='箭头')for(j=-1;j<=1;j+=2)L(X,Y,X+Math.cos(a0+j*.42)*R,Y+Math.sin(a0+j*.42)*R);
  if(o.tip==='圆点')for(j=0;j<12;j++)L(X+R*.26*Math.cos(j*.524),Y+R*.26*Math.sin(j*.524),X+R*.26*Math.cos((j+1)*.524),Y+R*.26*Math.sin((j+1)*.524),R*.55)
 }
 return p
}

// Intersect the centre-to-centre ray with both rectangular boundaries.
function pressLink(frame,text,tip,radius){
 function centre(a){return [(a[0]+a[2])/2,(a[1]+a[3])/2]}
 function edge(a,b){
  var c=centre(a),d=centre(b),dx=d[0]-c[0],dy=d[1]-c[1];
  if(!dx&&!dy)dx=1;
  var f=1/Math.max(Math.abs(dx)/Math.max(.001,Math.abs(a[2]-a[0])/2),Math.abs(dy)/Math.max(.001,Math.abs(a[3]-a[1])/2));
  return [c[0]+f*dx,c[1]+f*dy]
 }
 var a=edge(frame,text),b=edge(text,frame),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),lines=[[a,b]],i;
 if(tip===1)for(i=-1;i<=1;i+=2)lines.push([a,[a[0]+radius*Math.cos(ang+i*.42),a[1]+radius*Math.sin(ang+i*.42)]]);
 if(tip===2)for(i=0;i<12;i++)lines.push([[a[0]+radius*.26*Math.cos(i*.524),a[1]+radius*.26*Math.sin(i*.524)],[a[0]+radius*.26*Math.cos((i+1)*.524),a[1]+radius*.26*Math.sin((i+1)*.524)]]);
 return lines
}
