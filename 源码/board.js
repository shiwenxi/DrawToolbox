// Guillotine layouts in integer micrometres. Each cut leaves two disjoint stock rectangles.
function initialSolve(s,parts,extra){
 if(hasBands(s,parts,extra))return bandLayouts(s,parts,extra,false)
 if(s.straight===false)return multiPass(s,parts,extra)
 if(s.edge)return roller(s,parts,extra)
 return freeCut(s,parts,extra)
}
function freeCut(s,parts,extra){
 const {w,h,l,t,r,b,g,v,target}=s,W=w-l-r,H=h-t-b
 if(W<=0||H<=0||!parts.length)throw Error('请检查可用板面和每套零件')
 const area=parts.reduce((a,p)=>a+p.w*p.h*p.n,0),upper=Math.floor(W*H/area)
 if(!upper)return []
 if(Math.min(upper,target||upper)>4000)throw Error('单板超过 4000 套，请检查铁皮和零件尺寸')
 const sort=(p,k)=>[p.w*p.h,p.w,p.h,Math.max(p.w,p.h)][k]
 let orders=[],seen=new Set()
 for(let k=0;k<4;k++){
  let ids=parts.map((_,i)=>i).sort((a,b)=>sort(parts[b],k)-sort(parts[a],k))
  for(let i=0;i<Math.min(ids.length,5);i++){
   let a=ids.slice(i).concat(ids.slice(0,i))
   if(!seen.has(a.join())){seen.add(a.join());orders.push(a)}
  }
 }
 function attempt(n,order,style,free=[[l,t,W+g,H+v]],blocks=[]){
  let bonus=0
  function put(p,id,left,rot=-1){
   while(left>0){
    let best=null
    for(let i=0;i<free.length;i++){
     let [x,y,A,B]=free[i]
     for(let z=0;z<=(p.rot?1:0);z++){
      if(!s.mixed&&rot>=0&&z!==rot)continue
      let a=(z?p.h:p.w)+g,d=(z?p.w:p.h)+v,C=Math.floor(A/a),R=Math.floor(B/d)
      if(!C||!R)continue
      let col=style&1?Math.ceil(Math.min(left,C*R)/R):Math.min(C,left)
      let row=Math.min(R,Math.floor(left/col))
      if(style&1){row=Math.min(R,left);col=Math.min(C,Math.floor(left/row))}
      let count=row*col,score=Math.min(left,C*R)*1e6+count*100+(style&4?z:1-z)*1e4+count*a*d/(A*B)
      if(!best||score>best.score)best={i,x,y,A,B,a,d,z,col,row,count,score}
     }
    }
    if(!best)return false
    let {i,x,y,A,B,a,d,z,col,row,count}=best
    rot=z;free.splice(i,1)
    let u=col*a,q=row*d
    function add(x,y,w,h){if(w>g&&h>v)free.push([x,y,w,h])}
    let vertical=style&2
    add(x+u,y,A-u,vertical?B:q);add(x,y+q,vertical?u:A,B-q)
    blocks.push([id,x,y,col,row,z])
    if(id===parts.length)bonus+=count
    left-=count
   }
   return true
  }
  for(let i of order)if(!put(parts[i],i,parts[i].n*n))return null
  if(extra)put(extra,parts.length,Infinity)
  let counts=parts.map(p=>p.n*n),added=[],used=n*area+(extra?extra.w*extra.h*bonus:0)
  if(s.fill!==false&&s.straight===false){
   let ids=parts.map((_,i)=>i).sort((i,j)=>sort(parts[j],0)-sort(parts[i],0))
   for(let id of ids){
    let p=parts[id],start=blocks.length
    put(p,id,Infinity,blocks.find(b=>b[0]===id)[5])
    for(let i=start;i<blocks.length;i++){
     added.push(i);let q=blocks[i][3]*blocks[i][4]
     counts[id]+=q;used+=p.w*p.h*q
    }
   }
  }
  return {n,bonus,blocks,used,counts,added,surplus:counts.map((q,i)=>q-n*parts[i].n)}
 }
 // Explore other grid widths and split directions before giving up a complete set.
 // All residual rectangles come from edge-to-edge cuts. Mixed rotations require per-item permission.
 function search(n,accept,limit){
  let left=parts.map(p=>p.n*n),rotation=parts.map(()=>-1),stack=[],hits=0
  const A=W+g,B=H+v,needed=parts.reduce((u,p,i)=>u+left[i]*(p.w+g)*(p.h+v),0)
  if(needed>A*B)return
  function visit(free,remaining){
   if(--limit<0||hits>=32||stack.length>18)return
   if(!remaining){
    for(let style=0;style<(extra?8:1);style++)accept(attempt(n,[],style,free.slice(),stack.slice()))
    hits++;return
   }
   let candidates=[],usable=0,capacity=parts.map(()=>[0,0])
   for(let k=0;k<free.length;k++){
    let [x,y,U,V]=free[k],fits=false
    for(let id=0;id<parts.length;id++){
     if(!left[id])continue
     let p=parts[id]
     for(let z=0;z<=(p.rot&&p.w!==p.h?1:0);z++){
      if(!s.mixed&&rotation[id]>=0&&z!==rotation[id])continue
      let w=(z?p.h:p.w)+g,h=(z?p.w:p.h)+v,C=Math.floor(U/w),R=Math.floor(V/h)
      if(!C||!R)continue
      fits=true;capacity[id][z]+=C*R
      let need=left[id],cols=Math.min(C,need),rows=Math.min(R,need)
      let choices=new Set([cols,Math.ceil(need/rows),Math.floor(need/rows),1])
      if(cols<=32)for(let c=2;c<cols;c++)choices.add(c)
      else for(let r=1;r<=Math.min(32,rows);r++)choices.add(Math.floor(need/r))
      for(let c of choices){
       if(c<1||c>cols)continue
       let r=Math.min(R,Math.floor(need/c)),count=c*r
       if(!count)continue
       let u=c*w,v=r*h
       let score=(count===need?5:0)+(u===U?2:0)+(v===V?2:0)+count/need+u*v/(U*V)
       candidates.push({k,id,x,y,U,V,u,v,c,r,z,count,score})
      }
     }
    }
    if(fits)usable+=U*V
   }
   if(usable<remaining||left.some((q,i)=>q>(s.mixed?capacity[i][0]+capacity[i][1]:Math.max(...capacity[i]))))return
   candidates.sort((a,b)=>b.score-a.score)
   for(let {k,id,x,y,U,V,u,v,c,r,z,count} of candidates){
    let was=rotation[id];rotation[id]=z;left[id]-=count;stack.push([id,x,y,c,r,z])
    for(let cut=0;cut<(u<U&&v<V?2:1);cut++){
     let pool=free.slice();pool.splice(k,1)
     if(U>u)pool.push([x+u,y,U-u,cut?V:v])
     if(V>v)pool.push([x,y+v,cut?u:U,V-v])
     visit(pool,remaining-u*v)
     if(limit<=0||hits>=32)return
    }
    stack.pop();left[id]+=count;rotation[id]=was
   }
  }
  visit([[l,t,A,B]],needed)
 }
 function find(n){
  let keys=new Map()
  function accept(a){
   if(!a)return
   // Adjacent blocks with the same item and orientation may describe the same layout.
   const corners=new Map()
   for(let [id,x,y,c,r,z] of a.blocks){
    let p=parts[id]||extra,X=x+c*((z?p.h:p.w)+g),Y=y+r*((z?p.w:p.h)+v)
    function mark(u,v,d){let k=id+'.'+z+'.'+u+'.'+v;corners.set(k,(corners.get(k)||0)+d)}
    mark(x,y,1);mark(X,Y,1);mark(x,Y,-1);mark(X,y,-1)
   }
   let key=[...corners].filter(pair=>pair[1]).sort().join(':')
   if(!keys.has(key)||keys.get(key).blocks.length>a.blocks.length)keys.set(key,a)
  }
  for(let order of orders)for(let style=0;style<8;style++)accept(attempt(n,order,style))
  if(extra||keys.size<4)search(n,accept,keys.size?450:1800)
  let choices=[...keys.values()]
  return choices.sort((a,b)=>b.bonus-a.bonus||b.used-a.used||a.blocks.length-b.blocks.length).slice(0,12)
 }
 let high=Math.min(upper,target||upper,...parts.map(p=>Math.floor(Math.max(Math.floor((W+g)/(p.w+g))*Math.floor((H+v)/(p.h+v)),p.rot?Math.floor((W+g)/(p.h+g))*Math.floor((H+v)/(p.w+v)):0)/p.n))),low=1,result=[]
 for(let j=0;j<12&&high>=low;j++,high--){let list=find(high);if(list.length)return list}
 while(low<=high){let mid=Math.floor((low+high)/2),list=find(mid)
  if(list.length){low=mid+1;result=list}else high=mid-1
 }
 return result
}
// Project every part onto the axis across the feed. Two projected intervals
// may coincide or be disjoint. Any other overlap means a knife hits artwork.
function knifeLines(s,items,blocks){
 const vertical=s.edge==='下'||s.edge==='上', spans=[]
 for(let [i,x,y,n,m,z] of blocks){
  let p=items[i],w=z?p.h:p.w,h=z?p.w:p.h
  if(x<s.l||y<s.t||x+n*w>s.w-s.r||y+m*h>s.h-s.b)throw Error('零件超出可用板面')
  let a=vertical?x:y,d=vertical?w:h,count=vertical?n:m
  spans.push([a,a+d*count,d])
 }
 spans.sort((a,b)=>a[0]-b[0])
 let end=-1,step=0,base=0
 for(let [a,b,d] of spans){
  if(a>=end){base=a;step=d}
  else if(d!==step||(a-base)%step)throw Error('滚刀线穿过零件，请重新计算')
  end=Math.max(end,b)
 }
 return spans
}
function roller(s,parts,extra,collect){
 const vertical=s.edge==='下'||s.edge==='上',reverse=s.edge==='下'||s.edge==='右'
 const width=s.w-s.l-s.r,height=s.h-s.t-s.b,across=vertical?width:height,along=vertical?height:width
 if(width<=0||height<=0||!parts.length)throw Error('请检查可用板面和每套零件')
 const area=parts.reduce((a,p)=>a+p.w*p.h*p.n,0),upper=Math.min(s.target||Infinity,Math.floor(width*height/area))
 if(upper>4000)throw Error('单板超过 4000 套，请检查尺寸')
 const items=extra?[...parts,extra]:parts
 function dims(p,id,z){
  let w=z?p.h:p.w,h=z?p.w:p.h
  let d=vertical?w:h,len=vertical?h:w
  return {id,z,d,len,cap:Math.floor(along/len)}
 }
 function options(p,id){
  return (p.rot&&p.w!==p.h?[0,1]:[0]).map(z=>dims(p,id,z)).filter(o=>o.cap&&o.d<=across)
 }
 let sets=[[]]
 parts.forEach((p,id)=>{sets=sets.flatMap(a=>options(p,id).map(o=>[...a,o]))})
 const bonuses=extra?options(extra,parts.length):[]
 let best=0,results=new Map()
 // A run represents adjacent strips of equal width with identical contents.
 function pack(order,n){
  let runs=[],used=0
  for(let o of order){
   let qty=parts[o.id].n*n
   for(let i=0;i<runs.length&&qty;i++){
    let r=runs[i]
    if(r.d!==o.d)continue
    let cap=Math.floor((along-r.end)/o.len)
    if(!cap)continue
    let lanes=Math.min(Math.floor(qty/cap),r.count),one=lanes<r.count?qty%cap:0
    let replace=[]
    function append(count,q){
     if(count)replace.push({d:r.d,count,end:r.end+q*o.len,seq:q?[...r.seq,[o,r.end,q]]:r.seq})
    }
    append(lanes,cap);append(one?1:0,one);append(r.count-lanes-(one?1:0),0)
    runs.splice(i,1,...replace);i+=replace.length-1;qty-=lanes*cap+one
   }
   if(!qty)continue
   used+=Math.ceil(qty/o.cap)*o.d
   if(used>across)return null
   function create(count,q){if(count)runs.push({d:o.d,count,end:q*o.len,seq:[[o,0,q]]})}
   create(Math.floor(qty/o.cap),o.cap);create(qty%o.cap?1:0,qty%o.cap)
  }
  return {runs,used}
 }
 // Search equal-width pieces along an existing lane, then whole lanes across
 // the unused edge. Keep sizes in micrometres and respect the chosen rotation.
 function mix(room,candidates){
  let opts=candidates.filter(c=>c.size<=room).sort((a,b)=>b.value/b.size-a.value/a.size||b.size-a.size)
  let best=0,answer=[],path=[],budget=2500
  function visit(i,left,score){
   if(score>best){best=score;answer=path.slice()}
   if(i===opts.length||--budget<0||score+left*opts[i].value/opts[i].size<=best)return
   let o=opts[i],max=Math.floor(left/o.size)
   for(let q=max;q>=0&&budget>0;q--){
    if(q)path.push([o,q])
    visit(i+1,left-o.size*q,score+o.value*q)
    if(q)path.pop()
    if(i===opts.length-1||score+left*opts[i].value/opts[i].size<=best)break
   }
  }
  visit(0,room,0)
  return answer
 }
 function record(layout,n,bonus,flip,order){
  let blocks=[],offset=0,num=0,counts=parts.map(()=>0),added=[],used=0
  const fill=s.fill!==false
  function put(o,start,count,lanes,more=false){
   if(!count||!lanes)return
   let pos=reverse?along-start-count*o.len:start
   if(more)added.push(blocks.length)
   blocks.push(vertical?[o.id,s.l+offset,s.t+pos,lanes,count,o.z]:[o.id,s.l+pos,s.t+offset,count,lanes,o.z])
   if(o===bonus)num+=count*lanes
   else counts[o.id]+=count*lanes
   used+=count*lanes*o.d*o.len
  }
  function fit(d,room,preferred){
   let candidates=order.filter(o=>o.d===d).map(o=>({o,size:o.len,value:o.len}))
   candidates.sort((a,b)=>(b.o===preferred)-(a.o===preferred))
   return mix(room,candidates)
  }
  function topOff(d,end,lanes,last){
   if(bonus&&bonus.d===d){
    let q=Math.floor((along-end)/bonus.len)
    put(bonus,end,q,lanes);end+=q*bonus.len
   }
   if(fill&&end<along)for(let [{o},q] of fit(d,along-end,last)){
    put(o,end,q,lanes,true);end+=q*o.len
   }
   offset+=lanes*d
  }
  for(let r of flip?[...layout.runs].reverse():layout.runs){
   for(let [o,pos,q] of r.seq)put(o,pos,q,r.count)
   topOff(r.d,r.end,r.count,r.seq[r.seq.length-1][0])
  }
  if(bonus&&bonus.d<=across-offset)topOff(bonus.d,0,Math.floor((across-offset)/bonus.d))
  if(fill&&offset<across){
   let widths=[...new Set(order.map(o=>o.d))].filter(d=>d<=across-offset)
   let lanes=widths.map(d=>{
    let seq=fit(d,along)
    return {size:d,value:d*seq.reduce((u,[c,q])=>u+c.size*q,0),seq}
   })
   for(let [lane,c] of mix(across-offset,lanes)){
    let start=0
    for(let [{o},q] of lane.seq){put(o,start,q,c,true);start+=o.len*q}
    offset+=c*lane.size
   }
  }
  let key=JSON.stringify(blocks)
  let surplus=counts.map((qty,i)=>qty-n*parts[i].n)
  if(!results.has(key))results.set(key,{n,blocks,bonus:num,used,counts,surplus,added})
 }
 for(let set of sets){
  let sorted=[...set].sort((a,b)=>b.len-a.len),orders=[set]
  if(set.some((o,i)=>set.slice(i+1).some(p=>p.d===o.d&&p.len!==o.len))){
   orders.push(sorted,[...sorted].reverse())
  }
  for(let order of orders){
   if(collect){
    // Width never needs to exceed the occupied lanes. Trim trailing empty stock.
    let max=Math.min(upper,...order.map(o=>Math.floor(Math.floor(across/o.d)*o.cap/parts[o.id].n)))
    for(let n=1;n<=max;n++){
     let layout=pack(order,n)
     if(!layout)break
     collect(n,layout.used,Math.max(...layout.runs.map(r=>r.end)))
    }
    continue
   }
   let lo=Math.max(1,best),hi=upper,chosen=null
   while(lo<=hi){
    let mid=Math.floor((lo+hi)/2),layout=pack(order,mid)
    if(layout){chosen=layout;lo=mid+1}else hi=mid-1
   }
   if(!chosen)continue
   if(hi>best){results.clear();best=hi}
   for(let b of bonuses.length?bonuses:[null])for(let flip of [false,true])record(chosen,hi,b,flip,order)
  }
 }
 // Allocate whole strips in either allowed orientation for a given item.
 // Minimize width consumed across the feed, then minimize changes of direction.
 if(s.two&&sets.length){
  const variants=parts.map(options),all=variants.flat()
  function mixed(n){
   let used=0,runs=[]
   for(let id=0;id<parts.length;id++){
    let need=parts[id].n*n,[a,b]=variants[id],pick=null
    if(b&&b.cap>a.cap)[a,b]=[b,a]
    let max=Math.min(Math.ceil(need/a.cap),Math.floor((across-used)/a.d))
    for(let u=max;u>=0;u--){
     let rest=Math.max(0,need-u*a.cap)
     if(rest&&!b)break
     let v=rest?Math.ceil(rest/b.cap):0,span=u*a.d+(v?b.d*v:0)
     if(span<=across-used&&(!pick||span<pick.span||span===pick.span&&(!u||!v)))pick={span,rest}
    }
    if(!pick)return null
    used+=pick.span
    function add(o,q){
     if(!q)return
     let full=Math.floor(q/o.cap),tail=q%o.cap
     if(full)runs.push({d:o.d,count:full,end:o.cap*o.len,seq:[[o,0,o.cap]]})
     if(tail)runs.push({d:o.d,count:1,end:tail*o.len,seq:[[o,0,tail]]})
    }
    add(a,need-pick.rest);add(b,pick.rest)
   }
   return {runs,used}
  }
  if(collect){
   for(let n=1;n<=upper;n++){
    let layout=mixed(n)
    if(!layout)break
    collect(n,layout.used,Math.max(...layout.runs.map(r=>r.end)))
   }
  }else{
   let lo=Math.max(1,best),hi=upper,layout
   while(lo<=hi){
    let n=Math.floor((lo+hi)/2),trial=mixed(n)
    if(trial){layout=trial;lo=n+1}else hi=n-1
   }
   if(layout){
    if(hi>best){results.clear();best=hi}
    const layouts=[layout]
    // Split an outer run into two flanks as an alternative, never a requirement.
    for(let r of layout.runs){
     if(r.count<2||layout.runs.length<2)continue
     let left=Math.floor(r.count/2)
     layouts.push({used:layout.used,runs:[{...r,count:left},...layout.runs.filter(t=>t!==r),{...r,count:r.count-left}]})
    }
    for(let v of layouts)for(let b of bonuses.length?bonuses:[null])
     for(let flip of [false,true])record(v,hi,b,flip,all)
   }
  }
 }
 let out=[...results.values()].sort((a,b)=>b.bonus-a.bonus||b.used-a.used||a.blocks.length-b.blocks.length).slice(0,12)
 for(let plan of out)knifeLines(s,items,plan.blocks)
 return out
}
function wire(s,items,plan){
 if(s.bands)checkBands(s,items,plan.blocks)
 if(s.edge&&s.straight!==false)knifeLines(s,items,plan.blocks)
 const enc=a=>a.map(n=>n.toString(36)).join('.')
 return ['CDRBOX1','board','make',s.doc,enc([s.w,s.h,s.g,s.v]),items.map(p=>[p.id,...[p.w,p.h].map(n=>n.toString(36))].join('.')).join('Q'),...plan.blocks.map(enc)].join(':')
}

// For each orientation, a lane's capacity changes at a piece-length multiple.
// Also try sums of lengths where equal-width parts can share one lane.
function initialSheets(limit,parts,extra){
 if(hasBands(limit,parts,extra))return bandLayouts(limit,parts,extra,true)
 if(limit.straight===false)return multiSizes(limit,parts,extra)
 const vertical=['上','下'].includes(limit.edge),W=limit.w-limit.l-limit.r,H=limit.h-limit.t-limit.b
 const across=vertical?W:H,along=vertical?H:W,area=parts.reduce((a,p)=>a+p.n*p.w*p.h,0)
 if(!parts.length||W<=0||H<=0||!area)throw Error('请检查尺寸上限、边距和每套零件')
 const upper=Math.floor(W*H/area)
 if(!upper)return []
 if(upper>4000)throw Error('单板超过 4000 套，请检查尺寸')
 const best=new Map(),edgesX=limit.l+limit.r,edgesY=limit.t+limit.b
 function keep(n,cross,feed){
  let w=(vertical?cross:feed)+edgesX,h=(vertical?feed:cross)+edgesY
  if(w>limit.w||h>limit.h)return
  let old=best.get(n)
  if(!old||old.w*old.h>w*h)best.set(n,{...limit,w,h})
 }
 let sizes=new Set([along]),groups=new Map(),combos=1
 for(let p of parts){
  let variants=p.rot&&p.w!==p.h?[0,1]:[0]
  combos*=variants.length
  for(let z of variants){
   let d=vertical!==!!z?p.w:p.h,len=vertical!==!!z?p.h:p.w
   if(d>across||len>along)continue
   if(!groups.has(d))groups.set(d,new Set())
   groups.get(d).add(len)
   for(let j=1;j<=Math.min(upper*p.n,Math.floor(along/len));j++)sizes.add(j*len)
  }
 }
 for(let lengths of groups.values())if(lengths.size>1){
  let sums=new Set([0])
  for(let a of sums){
   for(let len of lengths)if(a+len<=along){sums.add(a+len);sizes.add(a+len)}
   if(sums.size>=512)break
  }
 }
 let candidates=[...sizes].sort((a,b)=>b-a)
 // In very dense jobs evaluate a bounded sample, including the full stock.
 let cap=Math.max(12,Math.floor(100000/(combos*Math.min(upper,150))))
 if(candidates.length>cap)candidates=Array.from({length:cap},(_,i)=>candidates[Math.round(i*(candidates.length-1)/(cap-1))])
 for(let feed of candidates){
  let s={...limit,w:vertical?limit.w:feed+edgesX,h:vertical?feed+edgesY:limit.h}
  roller(s,parts,null,keep)
 }
 const ranked=[...best].map(([n,s])=>({n,s,rate:n*area/(s.w*s.h)}))
 if(!ranked.length)return []
 ranked.sort((a,b)=>Math.abs(b.rate-a.rate)>1e-12?b.rate-a.rate:b.n-a.n)
 const lean=ranked[0],most=ranked.reduce((a,b)=>a.n>b.n?a:b)
 let picks=[]
 for(let entry of lean===most?[lean]:[lean,most]){
  let plans=roller(entry.s,parts,extra)
  if(!plans.length)continue
  let tag=lean===most?'省铁 · 套数最多':entry===lean?'省铁优先':'套数优先'
  picks.push({tag,s:entry.s,plans,rate:plans[0].n*area/(entry.s.w*entry.s.h)})
 }
 return picks
}

// Multi-pass cuts keep all stock margins. A full-length strip layout remains
// a valid candidate, but subsequent cuts can also be local to a sub-sheet.
function multiPass(s,parts,extra){
 const options=[...freeCut(s,parts,extra)]
 if(parts.some(p=>p.rot))options.push(...freeCut({...s,mixed:true},parts,extra))
 for(let edge of ['上','左'])options.push(...roller({...s,edge,two:true},parts,extra))
 return rankLayouts(options)
}
function rankLayouts(options){
 options.sort((a,b)=>b.n-a.n||b.bonus-a.bonus||b.used-a.used||a.blocks.length-b.blocks.length)
 let seen=new Set(),out=[]
 for(let p of options){
  if(p.n!==options[0].n||out.length===12)break
  let key=p.blocks.map(b=>b.join('.')).sort().join(':')
  if(!seen.has(key)){seen.add(key);out.push(p)}
 }
 return out
}
function multiSizes(limit,parts,extra){
 const area=parts.reduce((a,p)=>a+p.w*p.h*p.n,0),items=extra?[...parts,extra]:parts
 const candidates=new Map()
 function include(s,plan){
  const rate=plan.n*area/(s.w*s.h),key=s.w+':'+s.h
  if(!candidates.has(key))candidates.set(key,{s,rate,plans:[plan]})
  else{
   let a=candidates.get(key);a.plans=rankLayouts([...a.plans,plan]);a.rate=Math.max(a.rate,rate)
  }
 }
 // Keep both families of strip recommendations, even when the feed side
 // changes. The bite has already been reserved on its original side.
 for(let edge of ['上','左']){
  for(let pick of initialSheets({...limit,edge,straight:true,two:true},parts,extra)){
   let s={...limit,w:pick.s.w,h:pick.s.h}
   for(let p of pick.plans)include(s,p)
  }
 }
 const upper=Math.floor((limit.w-limit.l-limit.r)*(limit.h-limit.t-limit.b)/area)
 const targets=new Set([upper])
 for(let a of candidates.values())targets.add(a.plans[0].n)
 for(let i=1;i<=Math.min(upper,10);i++)targets.add(Math.ceil(i*upper/10))
 const trim=new Map()
 for(let target of targets){
  if(!target)continue
  for(let p of freeCut({...limit,target,fill:false,mixed:true},parts,null)){
   let w=0,h=0
   for(let [i,x,y,c,r,z] of p.blocks){
    let a=items[i]
    w=Math.max(w,x+c*(z?a.h:a.w)+limit.r)
    h=Math.max(h,y+r*(z?a.w:a.h)+limit.b)
   }
   const prev=trim.get(p.n)
   if(!prev||w*h<prev.w*prev.h)trim.set(p.n,{...limit,w,h})
  }
 }
 for(let s of [...trim.values(),limit]){
  for(let p of multiPass(s,parts,extra))include(s,p)
 }
 let ranked=[...candidates.values()].sort((a,b)=>Math.abs(a.rate-b.rate)>1e-12?b.rate-a.rate:b.plans[0].n-a.plans[0].n)
 if(!ranked.length)return []
 const lean=ranked[0],most=ranked.reduce((a,b)=>a.plans[0].n>=b.plans[0].n?a:b)
 return (lean===most?[lean]:[lean,most]).map(p=>({...p,tag:lean===most?'省铁 · 套数最多':p===lean?'省铁优先':'套数优先'}))
}

// Compare the highest complete-set yield of each process. Ties preserve the
// process order, regardless of the area occupied by non-kit pieces.
function compareCuts(base,parts,extra,smart){
 const rows=['roll','two','multi'].map(mode=>{
  const s={...base,straight:mode!=='multi',two:mode==='two'}
  let picks=smart?recommendSheets(s,parts,extra):[{s,plans:solve(s,parts,extra)}]
  picks=picks.filter(p=>p.plans.length)
  let best=picks.reduce((a,b)=>!a||b.plans[0].n>a.plans[0].n?b:a,null)
  let plan=best?.plans[0]
  return {mode,picks,best,n:plan?.n||0,percent:plan?100*plan.used/(best.s.w*best.s.h):0}
 })
 const winner=rows.reduce((a,b)=>b.n>a.n?b:a)
 return {rows,winner:winner.n?winner:null}
}

// One continuous interval per ink group across the press feed, including extras.
function hasBands(s,parts,extra){
 return s.bands&&new Set((extra?parts.concat(extra):parts).map(p=>p.band)).size>1
}
function checkBands(s,items,blocks){
 const vertical=['上','下'].includes(s.edge),ranges=new Map()
 for(const [i,x,y,c,r,z] of blocks){
  const p=items[i],a=vertical?x:y,b=a+(vertical?c*(z?p.h:p.w):r*(z?p.w:p.h))
  if(!p.band)throw Error('请确认每个零件的底色组')
  const [l,h]=ranges.get(p.band)||[a,b]
  ranges.set(p.band,[Math.min(l,a),Math.max(h,b)])
 }
 let end=0
 for(const [a,b] of [...ranges.values()].sort((a,b)=>a[0]-b[0])){
  if(a<end)throw Error('底色分区交叉，请重新计算')
  end=b
 }
}
function bandLayouts(s,parts,extra,smart){
 const vertical=['上','下'].includes(s.edge),W=s.w-s.l-s.r,H=s.h-s.t-s.b
 const cross=vertical?W:H,feed=vertical?H:W,items=extra?parts.concat(extra):parts
 const area=parts.reduce((a,p)=>a+p.w*p.h*p.n,0),upper=Math.floor(W*H/area)
 if(W<=0||H<=0||!area)throw Error('请检查尺寸和边距')
 if(upper>4000)throw Error('单板超过 4000 套，请检查尺寸')
 if(!upper)return []
 const groups=[]
 parts.forEach((p,i)=>{
  let g=groups.find(a=>a.band===p.band)
  if(!g)groups.push(g={band:p.band,ids:[],ps:[]})
  g.ids.push(i);g.ps.push(p)
 })
 groups.sort((a,b)=>a.band-b.band)
 const separate=extra&&!groups.some(g=>g.band===extra.band)
 const local=(d,f,n,fill=false)=>({...s,bands:false,target:n,fill,l:0,t:0,b:0,r:0,w:vertical?d:f,h:vertical?f:d})
 function span(p,ps){
  let d=0,f=0
  for(const [i,x,y,c,r,z] of p.blocks){
   const a=ps[i],X=x+c*(z?a.h:a.w),Y=y+r*(z?a.w:a.h)
   d=Math.max(d,vertical?X:Y);f=Math.max(f,vertical?Y:X)
  }
  return [d,f]
 }
 // Find the narrowest strip that supplies n kits of this group. A sub-sheet
 // can use local crosscuts, but its artwork never enters another strip.
 function narrow(g,n,f,room){
  const ps=g.ps,min=Math.ceil(ps.reduce((a,p)=>a+p.w*p.h*p.n*n,0)/f)
  if(min>room)return null
  let best=null
  function tryWidth(width,full){
   const sheet=local(width,f,n)
   const plans=full?initialSolve(sheet,ps,null):roller(sheet,ps,null)
   for(const p of plans)if(p.n===n){
    const [d,len]=span(p,ps)
    if(!best||d<best.d||d===best.d&&len<best.len)best={d,len,p,g}
   }
  }
  tryWidth(room,false)
  if(!s.straight&&(ps.length>1||ps.some(p=>p.rot))){
   // Include the direct strip candidate even when a local heuristic misses it.
   let lo=min,hi=(best?best.d-1:room)
   if(hi>=lo&&!best)tryWidth(room,true)
   for(let i=0;i<6&&best&&lo<best.d;i++){
    let width=Math.floor((lo+best.d-1)/2)
    tryWidth(width,true)
    if(best.d>width)lo=width+1
   }
  }
  return best
 }
 const candidates=[]
 function fit(n,f){
  let left=cross,bands=[]
  for(const g of groups){
   let band=narrow(g,n,f,left)
   if(!band)return false
   bands.push(band);left-=band.d
  }
  const d=smart?cross-left:cross,len=smart?Math.max(...bands.map(b=>b.len)):feed
  const w=(vertical?d:len)+s.l+s.r,h=(vertical?len:d)+s.t+s.b
  candidates.push({n,bands,d,len,s:{...s,w,h},rate:n*area/(w*h)})
  return true
 }
 // Try several feed lengths as well as the full limit, keeping the best
 // utilisation and highest yield separately. Bound work for dense jobs.
 const lengths=new Set([feed])
 if(smart)for(const p of parts){
  for(const a of p.rot?[p.w,p.h]:[vertical?p.h:p.w]){
   const max=Math.min(upper*p.n,Math.floor(feed/a))
   for(let i=1;i<=Math.min(24,max);i++)lengths.add(a*Math.ceil(i*max/Math.min(24,max)))
  }
 }
 let feeds=[...lengths].sort((a,b)=>b-a)
 const cap=s.straight?32:12
 if(feeds.length>cap)feeds=Array.from({length:cap},(_,i)=>feeds[Math.round(i*(feeds.length-1)/(cap-1))])
 for(const f of feeds){
  let lo=1,hi=Math.floor(cross*f/area)
  if(smart&&hi>0) {if(!fit(1,f))continue;lo=2}
  while(lo<=hi){
   let mid=Math.ceil((lo+hi)/2)
   if(fit(mid,f))lo=mid+1
   else hi=mid-1
  }
 }
 if(!candidates.length)return []
 function assemble(a){
  const {n,d,len,bands}=a,slack=d-bands.reduce((t,b)=>t+b.d,0)
  const options=[]
  const recipients=slack&&(s.fill||extra)?bands.map((_,i)=>i):[-1]
  if(slack&&separate)recipients.unshift(-1)
  const cache=new Map()
  for(const recipient of recipients){
   const slices=bands.map(({g,p,d},i)=>{
    let width=d+(recipient===i?slack:0),e=extra?.band===g.band?extra:null
    const key=i+':'+width
    if(!cache.has(key)){
     let q=(s.fill||e)?initialSolve(local(width,len,n,s.fill),g.ps,e).find(v=>v.n===n):null
     cache.set(key,{width,ids:g.ids,plan:q||p})
    }
    return cache.get(key)
   })
   if(separate&&recipient<0&&slack){
    let p=initialSolve(local(slack,len,1,true),[{...extra,n:1}],null)[0]
    if(p)slices.push({width:slack,ids:[],plan:{...p,bonus:p.counts[0],counts:[],added:[]}})
   }
   for(const seq of [slices,slices.slice().reverse()]){
    let offset=0,blocks=[],counts=parts.map(()=>0),added=[],used=0,bonus=0
    for(const {width,ids,plan} of seq){
     added.push(...plan.added.map(j=>j+blocks.length))
     plan.blocks.forEach(([i,x,y,c,r,z])=>blocks.push([ids[i]??parts.length,x+s.l+(vertical?offset:0),y+s.t+(vertical?0:offset),c,r,z]))
     ids.forEach((id,i)=>counts[id]=plan.counts[i])
     used+=plan.used;bonus+=plan.bonus;offset+=width
    }
    checkBands(a.s,items,blocks)
    if(s.straight)knifeLines(a.s,items,blocks)
    options.push({n,blocks,counts,added,used,bonus,surplus:counts.map((q,i)=>q-n*parts[i].n)})
   }
  }
  return rankLayouts(options)
 }
 candidates.sort((a,b)=>b.n-a.n||b.rate-a.rate)
 const most=candidates[0]
 if(!smart)return assemble(most)
 const lean=candidates.reduce((a,b)=>b.rate>a.rate+1e-12?b:a)
 return (lean===most?[lean]:[lean,most]).map(a=>({s:a.s,rate:a.rate,plans:assemble(a),tag:lean===most?'省铁 · 套数最多':a===lean?'省铁优先':'套数优先'}))
}

// Measure empty space inside usable stock only. A weighted histogram over
// block boundaries gives the largest clear rectangle, without a pixel grid.
function offcut(s,items,blocks){
 const x0=s.l,y0=s.t,x1=s.w-s.r,y1=s.h-s.b
 let boxes=blocks.map(([i,x,y,c,r,z])=>{
  const p=items[i]
  return [x,y,x+(z?p.h:p.w)*c,y+(z?p.w:p.h)*r]
 })
 const axis=(a,b,j)=>[...new Set([a,b,...boxes.flatMap(q=>[q[j],q[j+2]])])].sort((a,b)=>a-b)
 const X=axis(x0,x1,0),Y=axis(y0,y1,1),h=new Array(X.length).fill(0)
 let best={area:0,edge:0},perimeter=0
 const ranges=boxes.map(([x,y,u,v])=>[X.indexOf(x),y,X.indexOf(u),v])
 for(let j=1;j<Y.length;j++){
  const bottom=Y[j],dy=bottom-Y[j-1],stack=[]
  const taken=new Uint8Array(X.length)
  for(let [a,t,b,v] of ranges)if(t<bottom&&bottom<=v)taken.fill(1,a,b)
  for(let i=0;i<X.length;i++){
   if(i<X.length-1){
    if(!taken[i]){if(!h[i])perimeter+=2*(X[i+1]-X[i]);h[i]+=dy}
    else h[i]=0
    if(!taken[i]&&(!i||taken[i-1]))perimeter+=2*dy
   }
   let start=i
   while(stack.length&&stack.at(-1)[1]>h[i]){
    let [a,height]=stack.pop();start=a
    let width=X[i]-X[a],area=width*height
    let edge=+(a===0)+(X[i]===x1)+(bottom-height===y0)+(bottom===y1)
    if(area>best.area||area===best.area&&edge>best.edge)best={x:X[a],y:bottom-height,w:width,h:height,area,edge}
   }
   if(h[i]&&(!stack.length||stack.at(-1)[1]<h[i]))stack.push([start,h[i]])
  }
 }
 return {...best,perimeter}
}

// Project complete strips onto the cross-feed axis. Only move intact strips
// separated by a through cut. Sort the short tails together at one side.
function gather(s,items,p){
 const v=['上','下'].includes(s.edge),rev=['右','下'].includes(s.edge),j=v?1:2
 let runs=[]
 const boxes=p.blocks.map(([i,x,y,c,r,z],k)=>{
  let a=items[i],X=x+c*(z?a.h:a.w),Y=y+r*(z?a.w:a.h)
  return {k,start:v?x:y,end:v?X:Y,depth:rev?-(v?y:x):(v?Y:X),band:s.bands?a.band:0}
 }).sort((a,b)=>a.start-b.start)
 for(const b of boxes){
  let a=runs.at(-1)
  if(!a||b.start>=a.end)runs.push({...b,ids:[b.k]})
  else{a.ids.push(b.k);a.end=Math.max(a.end,b.end);a.depth=Math.max(a.depth,b.depth)}
 }
 if(runs.length<2)return null
 let grouped=new Map()
 for(let r of runs){if(!grouped.has(r.band))grouped.set(r.band,[]);grouped.get(r.band).push(r)}
 let groups=[...grouped.values()].map(g=>g.sort((a,b)=>b.depth-a.depth))
 groups.sort((a,b)=>b.at(-1).depth-a.at(-1).depth)
 let blocks=p.blocks.map(a=>a.slice()),x=v?s.l:s.t
 for(let a of groups.flat()){
  for(let k of a.ids)blocks[k][j]+=x-a.start
  x+=a.end-a.start
 }
 return {...p,blocks}
}
function finishLayouts(s,items,plans){
 if(!plans.length||s.g||s.v)return plans
 let seen=new Set(),out=[]
 const n=Math.max(...plans.map(a=>a.n))
 for(const p of plans)if(p.n===n){
  for(const a of [p,gather(s,items,p)]){
   if(!a)continue
   let key=a.blocks.map(b=>b.join('.')).sort().join(':')
   if(seen.has(key))continue
   seen.add(key)
   if(s.bands)checkBands(s,items,a.blocks)
   if(s.straight!==false&&s.edge)knifeLines(s,items,a.blocks)
   out.push({...a,rest:offcut(s,items,a.blocks)})
  }
 }
 if(s.bands&&out.length===1){
  const p=out[0],vertical=['上','下'].includes(s.edge)
  let blocks=p.blocks.map(([i,x,y,c,r,z])=>{
   const a=items[i]
   if(vertical)x=s.w-s.r+s.l-x-c*(z?a.h:a.w)
   else y=s.h-s.b+s.t-y-r*(z?a.w:a.h)
   return [i,x,y,c,r,z]
  })
  if(!seen.has(blocks.map(b=>b.join('.')).sort().join(':')))out.push({...p,blocks,rest:offcut(s,items,blocks)})
 }
 return out.sort((a,b)=>b.bonus-a.bonus||b.used-a.used||b.rest.area-a.rest.area||b.rest.edge-a.rest.edge||a.rest.perimeter-b.rest.perimeter||a.blocks.length-b.blocks.length).slice(0,12)
}

// For small jobs memoize non-dominated guillotine rectangles by piece counts.
// Each join has a complete cut between the two children. Different ink groups
// may only join across the feed. Dense jobs retain the existing bounded search.
function compactChoices(s,parts,lower,smart,extra){
 if(s.straight!==false||s.g||s.v||!parts.length)return []
 const W=s.w-s.l-s.r,H=s.h-s.t-s.b,vertical=['上','下'].includes(s.edge)
 const area=parts.reduce((a,p)=>a+p.w*p.h*p.n,0),upper=Math.min(s.target||Infinity,Math.floor(W*H/area))
 let groups=new Map(),work=0,results=[]
 parts.forEach((p,i)=>{let key=s.bands?p.band:0;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i)})
 const cache=new Map(),stop={}
 function add(list,w,h,node){
  if(++work>110000)throw stop
  if(w>W||h>H||list.some(q=>q.w<=w&&q.h<=h))return
  for(let i=list.length-1;i>=0;i--)if(w<=list[i].w&&h<=list[i].h)list.splice(i,1)
  list.push({w,h,...node,area:node.a?node.a.area+node.b.area:w*h})
 }
 function join(out,A,B,band){
  for(let a of A)for(let b of B){
   if(!band||vertical)add(out,a.w+b.w,Math.max(a.h,b.h),{a,b,x:true})
   if(!band||!vertical)add(out,Math.max(a.w,b.w),a.h+b.h,{a,b,x:false})
  }
 }
 function shapes(ids,counts){
  let key=ids.join()+':'+counts.join()
  if(cache.has(key))return cache.get(key)
  let out=[],total=counts.reduce((a,b)=>a+b,0)
  cache.set(key,out)
  if(total===1){
   let i=ids[counts.indexOf(1)],p=parts[i]
   add(out,p.w,p.h,{i,z:0})
   if(p.rot)add(out,p.h,p.w,{i,z:1})
  }else{
   let size=counts.reduce((a,b)=>a*(b+1),1)
   // First try keeping whole runs of one kind together.
   for(let k=0;k<counts.length;k++)if(counts[k]&&counts[k]!==total){
    join(out,shapes(ids,counts.map((v,i)=>i===k?v:0)),shapes(ids,counts.map((v,i)=>i===k?0:v)),false)
   }
   for(let k=Math.floor((size-1)/2);k>=1;k--){
    let q=k,left=counts.map(n=>{let c=q%(n+1);q=Math.floor(q/(n+1));return c})
    join(out,shapes(ids,left),shapes(ids,counts.map((c,i)=>c-left[i])),false)
   }
  }
  return out
 }
 const sets=[...groups.values()]
 let max=upper
 while(max>0&&(parts.reduce((a,p)=>a+max*p.n,0)>32||sets.some(ids=>ids.reduce((a,i)=>a*(max*parts[i].n+1),1)>240)))max--
 try{
  for(let n=max;n>=1&&(smart||n>=lower);n--){
   let options=null
   for(const ids of sets){
    let pieces=shapes(ids,ids.map(i=>n*parts[i].n))
    if(!options)options=pieces
    else{let pairs=[];join(pairs,options,pieces,true);options=pairs}
    if(!options.length)break
   }
   for(const tree of options){
    const q=smart?{...s,w:tree.w+s.l+s.r,h:tree.h+s.t+s.b}:s
    let blocks=[],spaces=[]
    function gap(x,y,w,h){if(w>0&&h>0)spaces.push([x,y,w,h])}
    function write(t,x,y){
     if(!t.a){blocks.push([t.i,x,y,1,1,t.z]);return}
     let {a,b}=t
     if(t.x===vertical?(vertical?a.h:a.w)<(vertical?b.h:b.w):a.area*b.w*b.h<b.area*a.w*a.h)[a,b]=[b,a]
     if(t.x){gap(x,y+a.h,a.w,t.h-a.h);gap(x+a.w,y+b.h,b.w,t.h-b.h)}
     else{gap(x+a.w,y,t.w-a.w,a.h);gap(x+b.w,y+a.h,t.w-b.w,b.h)}
     write(a,x,y);write(b,x+(t.x?a.w:0),y+(t.x?0:a.h))
    }
    write(tree,s.l,s.t)
    // Merge neighbouring equal rows or columns to keep host commands short.
    for(let pass=0;pass<3;pass++)for(let i=0;i<blocks.length;i++){
     let a=blocks[i],p=parts[a[0]],w=a[5]?p.h:p.w,h=a[5]?p.w:p.h
     for(let j=i+1;j<blocks.length;j++){
      let b=blocks[j]
      if(a[0]!==b[0]||a[5]!==b[5])continue
      if(a[2]===b[2]&&a[4]===b[4]&&a[1]+w*a[3]===b[1])a[3]+=b[3]
      else if(a[1]===b[1]&&a[3]===b[3]&&a[2]+h*a[4]===b[2])a[4]+=b[4]
      else continue
      blocks.splice(j--,1)
     }
    }
    if(!smart){
     gap(s.l+tree.w,s.t,W-tree.w,tree.h)
     gap(s.l,s.t+tree.h,W,H-tree.h)
    }
    const plan={n,blocks,used:n*area,bonus:0,added:[],counts:parts.map(p=>p.n*n),surplus:parts.map(()=>0)}
    const items=extra?parts.concat(extra):parts
    if(extra||s.fill!==false)while(spaces.length&&blocks.length<48){
     const [x,y,w,h]=spaces.pop()
     let best=null
     for(let i=items.length-1;i>=0;i--){
      if(i<parts.length&&s.fill===false)break
      const item=items[i]
      for(let z=0;z<=(item.rot?1:0);z++){
       const u=z?item.h:item.w,v=z?item.w:item.h,c=Math.floor(w/u),r=Math.floor(h/v)
       if(!c||!r)continue
       if(s.bands){
        try{checkBands(q,items,blocks.concat([[i,x,y,c,r,z]]))}catch{continue}
       }
       let value=u*v*c*r
       if(!best||value>best.value)best={i,c,r,z,value,a:c*u,b:r*v}
      }
      if(best&&i===parts.length)break
     }
     if(!best)continue
     let {i,c,r,z,a,b,value}=best
     if(i===parts.length)plan.bonus+=c*r
     else{plan.added.push(blocks.length);plan.surplus[i]+=c*r;plan.counts[i]+=c*r}
     blocks.push([i,x,y,c,r,z]);plan.used+=value
     gap(x+a,y,w-a,b);gap(x,y+b,w,h-b)
    }
    if(['下','右'].includes(q.edge))for(const b of blocks){
     const p=items[b[0]]
     if(vertical)b[2]=q.h-q.b+q.t-b[2]-b[4]*(b[5]?p.w:p.h)
     else b[1]=q.w-q.r+q.l-b[1]-b[3]*(b[5]?p.h:p.w)
    }
    results.push({s:q,rate:n*area/(q.w*q.h),plans:[plan]})
   }
   if(!smart&&results.length)break
  }
 }catch(e){if(e!==stop)throw e}
 return results
}
function solve(s,parts,extra){
 const old=initialSolve(s,parts,extra)
 const added=compactChoices(s,parts,old[0]?.n||1,false,extra).flatMap(q=>q.plans)
 return finishLayouts(s,extra?parts.concat(extra):parts,old.concat(added))
}
function recommendSheets(s,parts,extra){
 const items=extra?parts.concat(extra):parts
 const old=initialSheets(s,parts,extra)
 const choices=old.concat(compactChoices(s,parts,1,true,extra))
 if(!choices.length)return []
 choices.sort((a,b)=>b.plans[0].n-a.plans[0].n||b.rate-a.rate)
 const most=choices[0],lean=choices.reduce((a,b)=>b.rate>a.rate+1e-12?b:a)
 return (lean===most?[most]:[lean,most]).map(q=>{
  const plans=choices.filter(a=>a.s.w===q.s.w&&a.s.h===q.s.h).flatMap(a=>a.plans)
  if(!old.includes(q)&&(extra||s.fill))plans.push(...initialSolve(q.s,parts,extra))
  return {...q,plans:finishLayouts(q.s,items,plans),tag:lean===most?'省铁 · 套数最多':q===lean?'省铁优先':'套数优先'}
 })
}
