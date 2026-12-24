// Coordinates are in modules, with a four-module quiet zone on every side.
function qrPaths(bits,wechat){
 var n=Math.sqrt(bits.length),w=n+8,out=[],layer,half=w/2;
 function color(black){layer=[];out.push([black,layer])}
 function arc(p,x,y,rx,ry,a,b,k){
  for(var j=0;j<=k;j++){var t=a+(b-a)*j/k;p.push([x+rx*Math.cos(t),y+ry*Math.sin(t)])}
 }
 function rect(x,y,a,b,r){
  if(!r){layer.push([[x,y],[x+a,y],[x+a,y+b],[x,y+b]]);return}
  var p=[],k=r<.2?1:r<.7?4:7;
  for(var z=0;z<4;z++)arc(p,x+(z===0||z===3?r:a-r),y+(z<2?r:b-r),r,r,(z-2)*Math.PI/2,(z-1)*Math.PI/2,k);
  layer.push(p)
 }
 function eye(x,y){
  rect(x,y,7,7,.64);var p=layer.pop();rect(x+1,y+1,5,5,.37);layer[layer.length-1].reverse();layer.push(p);
  rect(x+2,y+2,3,3,.32)
 }
 color(false);rect(0,0,w,w,0);color(true);
 var bs=Math.min(n*.244,n<33?5:9),gap=Math.ceil(bs/2)+.5;
 for(var y=0;y<n;y++)for(var x=0;x<n;x++){
  if(bits.charAt(y*n+x)!=='1')continue;
  if(wechat){
   if((y<7&&(x<7||x>=n-7))||(x<7&&y>=n-7))continue;
   if(Math.abs(x+.5-n/2)<gap&&Math.abs(y+.5-n/2)<gap)continue;
   rect(x+4.10,y+4.10,.8,.8,.115)
  }else{
   var start=x;while(x+1<n&&bits.charAt(y*n+x+1)==='1')x++;
   rect(start+4,y+4,x-start+1,1,0)
  }
 }
 if(wechat){
  eye(4,4);eye(n-3,4);eye(4,n-3);
  var s=bs/9;
  rect(half-bs/2,half-bs/2,bs,bs,1.15*s);
  function bubble(dx,dy,rx,ry,side){
   var p=[],cx=half+dx*s,cy=half+dy*s;
   arc(p,cx,cy,rx*s,ry*s,0,.30,3);
   if(side>0){p.push([cx+rx*s*.81,cy+ry*s*.65],[cx+rx*s*.88,cy+ry*s*1.1])}
   arc(p,cx,cy,rx*s,ry*s,side>0?.99:.35,side<0?2.16:2.80,16);
   if(side<0)p.push([cx-rx*s*.88,cy+ry*s*1.12],[cx-rx*s*.81,cy+ry*s*.65]);
   arc(p,cx,cy,rx*s,ry*s,2.85,6.265,22);layer.push(p)
  }
  function dots(dx,dy,r){for(var a=-1;a<=1;a+=2){var p=[];arc(p,half+(dx+a*r*3.1)*s,half+dy*s,r*s,r*s,0,6.15,16);layer.push(p)}}
  color(false);bubble(-.92,-.67,2.18,1.82,-1);
  color(true);dots(-.92,-1.18,.215);bubble(1.13,.8,2.08,1.77,1);
  color(false);bubble(1.13,.8,1.88,1.57,1);
  color(true);dots(1.13,.45,.19)
 }
 return out
}
