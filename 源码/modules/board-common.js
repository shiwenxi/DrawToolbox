function boardKey(str){
 var n=7;for(var i=0;i<str.length;i++)n=(n*131+str.charCodeAt(i))%2147483647;return String(n)
}
function boardSize(n){return Math.ceil(n*1000-.00001)}
function boardPlan(tokens,key,find){
 function numbers(str){var a=str.split('.');for(var j=0;j<a.length;j++){a[j]=parseInt(a[j],36);if(!(a[j]>=0&&a[j]<=10000000))fail('无效的拼板数据')}return a}
 if(key!==tokens[3])fail('请切回取件时的文件和页面')
 var s=numbers(tokens[4]),parts=tokens[5].split('Q'),jobs=[],blocks=[]
 for(var i=0;i<parts.length;i++){
  var fields=parts[i].split('.'),id=fields.shift(),size=numbers(fields.join('.')),p=id==='frame'?null:find(id)
  if(!size[0]||!size[1]||id!=='frame'&&(!p||p.w!==size[0]||p.h!==size[1]))fail('原件已变化，请重新读取')
  parts[i]={src:p?p.src:null,w:size[0],h:size[1]}
 }
 for(i=6;i<tokens.length;i++){
  var b=numbers(tokens[i]),item=parts[b[0]],x=b[1],y=b[2],cols=b[3],rows=b[4],rot=b[5]
  if(!item||!cols||!rows||jobs.length+cols*rows>1000)fail('拼板数量无效')
  var w=rot?item.h:item.w,h=rot?item.w:item.h,X=x+cols*(w+s[2]),Y=y+rows*(h+s[3])
  if(X>s[0]+s[2]||Y>s[1]+s[3])fail('超出铁皮范围')
  for(var j=0;j<blocks.length;j++){var f=blocks[j];if(x<f[2]&&X>f[0]&&y<f[3]&&Y>f[1])fail('拼板重叠')}
  blocks.push([x,y,X,Y])
  for(var c=0;c<cols;c++)for(var r=0;r<rows;r++)jobs.push({src:item.src,x:(x+c*(w+s[2]))/1000,y:(y+r*(h+s[3]))/1000,w:w/1000,h:h/1000,rot:rot})
 }
 return {w:s[0]/1000,h:s[1]/1000,jobs:jobs}
}
