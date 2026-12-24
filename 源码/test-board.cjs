const fs=require('fs'),assert=require('node:assert/strict'),test=require('node:test')
const {solve,wire,boardPlan}=new Function(fs.readFileSync('board.js','utf8')+fs.readFileSync('modules/board-common.js','utf8')+';function fail(e){throw Error(e)};return {solve,wire,boardPlan}')()
const sheet={doc:'22',w:1000000,h:800000,l:0,t:0,r:0,b:0,g:0,v:0}
const body={id:'1',w:260000,h:150000,n:2},lid={id:'2',w:125000,h:125000,n:1},spare={id:'frame',w:90000,h:80000}
test('整套优先，余料单独计数',()=>{
 const a=solve(sheet,[body,lid],spare)[0]
 assert.equal(a.n,7);assert.equal(a.bonus,12)
 assert.equal(solve({...sheet,target:3},[body,lid],spare)[0].n,3)
 assert.equal(solve({...sheet,target:20},[body,lid],spare)[0].n,7)
})
test('旋转授权与标口边距',()=>{
 const p={...body,w:790000,h:910000,n:1}
 assert.equal(solve(sheet,[p]).length,0)
 assert.equal(solve({...sheet,b:10000},[{...p,rot:true}])[0].n,1)
 assert.equal(solve({...sheet,b:10001},[{...p,rot:true}]).length,0)
})
test('100 组尺寸核对比例、边距、间距、无重叠和跨文档保护',()=>{
 for(let k=0;k<100;k++){
 let s={...sheet,l:k*100,t:3000,b:12500,r:3500,g:k*13,v:1500}
 let parts=[{...body,w:120000+k*1531,rot:k%2},{...lid,h:90000+k*351,rot:k%3===0}]
 let all=parts.concat(spare)
 for(let plan of solve(s,parts,spare)){
 let cmd=wire(s,all,plan).split(':'),find=id=>({...parts[id-1],src:id})
 assert.throws(()=>boardPlan(cmd,'33',find))
 let jobs=boardPlan(cmd,s.doc,find).jobs
 assert.equal(jobs.filter(p=>p.src==='1').length,plan.n*2)
 assert.equal(jobs.filter(p=>p.src==='2').length,plan.n)
 assert.equal(jobs.filter(p=>!p.src).length,plan.bonus)
 for(let j of jobs)assert(j.x>=s.l/1000&&j.y>=s.t/1000&&(j.x+j.w)*1000<=s.w-s.r+.001&&(j.y+j.h)*1000<=s.h-s.b+.001)
 }
 }
})
test('870.5 × 795 印铁样稿：罐身 5×2，方盖 2×5，直切且达到面积上限',()=>{
 const a={w:110500,h:386000,n:1,id:'101'},b={w:159000,h:159000,n:1,id:'102'},s={...sheet,w:870500,h:795000}
 for(let items of [[a,b],[b,a]]){
 const plans=solve(s,items)
 assert.equal(plans[0].n,10)
 const jobs=boardPlan(wire(s,items,plans[0]).split(':'),s.doc,id=>({...items.find(p=>p.id===id),src:id})).jobs
 assert.equal(jobs.length,20)
 for(let [p,x,y] of [[a,5,2],[b,2,5]]){
 let pieces=jobs.filter(j=>j.src===p.id)
 assert.equal(new Set(pieces.map(j=>j.x)).size,x)
 assert.equal(new Set(pieces.map(j=>j.y)).size,y)
 }
 }
 assert.equal(solve({...s,b:1000},[a,b])[0].n<10,true)
})
test('不同列数和分割方向的组合能拼出 7 套',()=>{
 const parts=[[77,148,1],[154,93,2],[229,117,1],[83,248,1]].map(([w,h,n],i)=>({id:String(i),w:w*1000,h:h*1000,n,rot:i===2}))
 const s={...sheet,w:870500,h:795000},a=solve(s,parts)[0]
 assert.ok(a.n>=7)
 const jobs=boardPlan(wire(s,parts,a).split(':'),s.doc,id=>({...parts[id],src:id})).jobs
 assert.equal(jobs.length,5*a.n)
})
test('按咬口进刀：上下 10 套、左右 7 套，长边贯通',()=>{
 const parts=[{w:110500,h:386000,n:1,id:'1'},{w:159000,h:159000,n:1,id:'2'}]
 for(let edge of '下上左右'){
  let s={...sheet,w:870500,h:795000,edge},a=solve(s,parts)
  assert.equal(a[0].n,'上下'.includes(edge)?10:7)
  let jobs=boardPlan(wire(s,parts,a[0]).split(':'),s.doc,id=>({...parts[id-1],src:id})).jobs
  for(let i of ['1','2']){
   let js=jobs.filter(j=>j.src===i)
   assert(js.some(j=>({上:j.y===0,下:j.y+j.h===795,左:j.x===0,右:j.x+j.w===870.5})[edge]))
  }
 }
})
test('主件与补件刀线冲突禁止生成，等宽允许接排',()=>{
 const p=[{id:'1',w:100000,h:60000,n:1},{id:'2',w:100000,h:40000,n:1}]
 let s={...sheet,w:100000,h:100000,edge:'下'}
 assert.equal(solve(s,p)[0].n,1)
 assert.equal(solve(s,p.slice(0,1),{...spare,w:50000,h:40000})[0].bonus,0)
 assert.equal(solve(s,p.slice(0,1),{...spare,w:100000,h:40000})[0].bonus,1)
 assert.throws(()=>wire(s,[p[0],{...spare,w:50000,h:40000}],{blocks:[[0,0,40000,1,1,0],[1,0,0,2,1,0]]}),/滚刀线/)
})
test('四向随机组合，每条刀线均不穿过主件及补件，数量和旋转正确',()=>{
 let seed=33,r=n=>(seed=seed*16807%2147483647)%n
 let total=0
 for(let edge of '下上左右')for(let i=0;i<150;i++){
  let s={...sheet,w:600000+r(450)*1000,h:600000+r(350)*1000,l:2000,t:3000,r:4000,b:5000,edge}
  s[({上:'t',下:'b',左:'l',右:'r'})[edge]]+=11000
  let parts=Array.from({length:2+r(3)},(_,id)=>({id:String(id),w:(4+r(14))*10000,h:(4+r(14))*10000,n:1+r(3),rot:!!r(2)}))
  let e={...spare,w:(4+r(8))*10000,h:(3+r(10))*10000,rot:true},items=parts.concat(e)
  for(let a of solve(s,parts,e)){
   total++
   let jobs=boardPlan(wire(s,items,a).split(':'),s.doc,id=>({...parts[id],src:id})).jobs
   let v='上下'.includes(edge)
   for(let j of jobs){
    assert(j.x>=s.l/1000&&j.y>=s.t/1000&&j.x+j.w<=(s.w-s.r)/1000&&j.y+j.h<=(s.h-s.b)/1000)
    if(j.rot)assert((j.src?parts[j.src]:e).rot)
    for(let k of jobs)assert(v?!(j.x<k.x&&k.x<j.x+j.w):!(j.y<k.y&&k.y<j.y+j.h))
    for(let k of jobs)assert(v?!(j.x<k.x+k.w&&k.x+k.w<j.x+j.w):!(j.y<k.y+k.h&&k.y+k.h<j.y+j.h))
   }
   parts.forEach((p,k)=>{
    assert.equal(jobs.filter(j=>j.src===p.id).length,a.counts[k])
    assert.equal(a.counts[k],p.n*a.n+a.surplus[k])
    assert.ok(a.surplus[k]>=0)
   })
   assert.equal(jobs.reduce((sum,j)=>sum+Math.round(j.w*j.h*1e6),0),a.used)
   assert.equal(jobs.filter(j=>!j.src).length,a.bonus)
  }
 }
 console.log('verified roller plans',total);assert(total>600)
})
test('截图 1000×800，每套一身两盖；加排各一件，出图 23 件；可退回严格配套',()=>{
 let s={...sheet,edge:'下'},parts=[{id:'1',w:110500,h:386000,n:1},{id:'2',w:159000,h:159000,n:2}]
 for(let fill of [true,false]){
  s.fill=fill
  let plans=solve(s,parts)
  assert(plans.length)
  for(let a of plans){
   let jobs=boardPlan(wire(s,parts,a).split(':'),s.doc,id=>({...parts[id-1],src:id})).jobs
   assert.equal(a.n,7)
   assert.deepEqual(a.counts,fill?[8,15]:[7,14])
   assert.equal(jobs.length,fill?23:21)
   assert.equal(a.added.length,fill?2:0)
   if(fill)assert.equal(a.used,720439000000)
  }
 }
})
test('指定补件优先，自动补满只用剩余位置',()=>{
 let s={...sheet,edge:'下',w:150000,h:100000}
 let parts=[{id:'1',w:50000,h:50000,n:4}]
 let a=solve(s,parts,{id:'frame',w:50000,h:60000})[0]
 assert.equal(a.n,1);assert.equal(a.bonus,1);assert.equal(a.counts[0],4)
 let b=solve(s,parts)[0]
 assert.equal(b.n,1);assert.equal(b.counts[0],6)
})
const recommendSheets=Function(fs.readFileSync('board.js','utf8')+';return recommendSheets')()
test('限尺 1 米方板：1:1 和 1:2 的成套推荐、出图尺寸与旋转',()=>{
 let s={...sheet,w:1000000,h:1000000,edge:'下'},parts=[{w:110500,h:386000,n:1,id:'1'},{w:159000,h:159000,n:1,id:'2'}]
 let sizes=()=>recommendSheets(s,parts).map(a=>[a.s.w,a.s.h,a.plans[0].n])
 assert.deepEqual(sizes(),[[870500,795000,10],[981000,954000,12]])
 parts[1].n=2
 assert.deepEqual(sizes(),[[649500,954000,6],[919000,954000,8]])
 parts[0].rot=true
 assert.deepEqual(sizes(),[[863000,994500,9]])
 assert.equal(s.h,1000000)
})
test('同利用率取更多套，铁皮不能越过边距与咬口限制',()=>{
 let s={...sheet,edge:'右',r:0},p=[{w:100000,h:100000,n:1,id:'1'}]
 assert.equal(recommendSheets(s,p)[0].plans[0].n,80)
 s.r=10000;s.b=15000
 let a=recommendSheets(s,p)[0];assert.deepEqual([a.plans[0].n,a.s.w,a.s.h],[63,910000,715000])
})
test('随机限尺、配比、四向滚刀；出图、套数和用料效率与独立枚举核对',()=>{
 let seed=176,r=n=>(seed=seed*16807%2147483647)%n,count=0
 for(let i=0;i<400;i++){
  let s={...sheet,edge:'上下左右'[i%4],l:r(6000),t:r(14000),r:r(6000),b:r(16000),w:600000+r(460001),h:650000+r(380001)}
  let p=Array.from({length:2+r(3)},(_,id)=>({id:String(id),w:70000+r(140000),h:60000+r(170000),rot:!!r(2),n:1+r(2)}))
  let vertical=i%4<2,along=vertical?s.h-s.t-s.b:s.w-s.l-s.r,across=vertical?s.w-s.l-s.r:s.h-s.t-s.b
  let max=0,rate=0,area=p.reduce((a,t)=>a+t.w*t.h*t.n,0)
  for(let z=0;z<(1<<p.length);z++){
   if(p.some((t,j)=>(z>>j&1)&&!t.rot))continue
   let dims=p.map((t,j)=>vertical!==!!(z>>j&1)?[t.w,t.h]:[t.h,t.w])
   for(let [,len] of dims)for(let L=len;L<=along;L+=len){
    let caps=dims.map(([,h])=>Math.floor(L/h))
    if(caps.includes(0))continue
    for(let n=1;;n++){
     let used=p.reduce((a,t,j)=>a+Math.ceil(t.n*n/caps[j])*dims[j][0],0)
     if(used>across)break
     max=Math.max(max,n);rate=Math.max(rate,n*area/((used+(vertical?s.l+s.r:s.t+s.b))*(L+(vertical?s.t+s.b:s.l+s.r))))
    }
   }
  }
  let extra=i%2?spare:null,items=extra?p.concat(extra):p
  let picks=recommendSheets(s,p,extra)
  assert.equal(picks.at(-1)?.plans[0].n||0,max)
  if(!max)continue
  assert(Math.abs(picks[0].rate-rate)<1e-10)
  for(let pick of picks)for(let a of pick.plans){
   let q=pick.s
   assert(q.w<=s.w&&q.h<=s.h)
   let generated=boardPlan(wire(q,items,a).split(':'),q.doc,id=>({...p[id],src:id}))
   assert(generated.w===q.w/1000&&generated.h===q.h/1000)
   assert(generated.jobs.length===a.counts.reduce((u,v)=>u+v,0)+a.bonus)
   count++
  }
 }
 console.log('verified recommended plans',count)
})
test('滚刀开关：左进刀 7 套，分区 10 套，出图前只在开启时检查贯穿线',()=>{
 let parts=[{id:'1',w:110500,h:386000,n:1},{id:'2',w:159000,h:159000,n:1}]
 let s={...sheet,w:870500,h:795000,edge:'左'},off={...s,straight:false}
 assert.equal(solve(s,parts)[0].n,7)
 let plan=solve(off,parts)[0]
 assert.equal(plan.n,10)
 assert.throws(()=>wire(s,parts,plan),/滚刀线/)
 assert.doesNotThrow(()=>wire(off,parts,plan))
 let rec=recommendSheets({...off,w:1000000,h:1000000},parts)
 assert.deepEqual([rec[0].s.w,rec[0].s.h,rec[0].plans[0].n],[870500,795000,10])
})
test('非直通：四侧边距、咬口、主件、指定补件、转向及出图核验',()=>{
 let seed=81,r=n=>(seed=seed*16807%2147483647)%n,checked=0
 for(let i=0;i<100;i++){
  let edge='上下左右'[i%4],s={...sheet,w:600000+r(400000),h:620000+r(320000),l:1100,t:2100,r:3100,b:4100,edge,fill:i%3!==0}
  s[({左:'l',右:'r',上:'t',下:'b'})[edge]]+=14000
  let p=Array.from({length:2+r(3)},(_,id)=>({id:String(id),w:60000+r(120000),h:70000+r(170000),n:1+r(2),rot:!!r(2)}))
  let off={...s,straight:false},e=i%2?spare:null,items=e?p.concat(e):p
  let fixed=solve(off,p,e)
  assert((fixed[0]?.n||0)>=(solve(s,p,e)[0]?.n||0))
  let choices=[{s:off,plans:fixed}]
  if(i<20)choices.push(...recommendSheets(off,p,e))
  for(let {s:q,plans} of choices)for(let plan of plans){
   assert(q.w<=s.w&&q.h<=s.h&&q.edge===s.edge&&!q.straight)
   let jobs=boardPlan(wire(q,items,plan).split(':'),q.doc,id=>({...p[id],src:id})).jobs
   for(let j of jobs){
    assert(j.x*1000>=s.l-.01&&j.y*1000>=s.t-.01&&(j.x+j.w)*1000<=q.w-s.r+.01&&(j.y+j.h)*1000<=q.h-s.b+.01)
    if(j.rot)assert((j.src?p[j.src]:e).rot)
   }
   p.forEach((part,k)=>{assert.equal(jobs.filter(j=>j.src===part.id).length,plan.counts[k]);assert.equal(plan.counts[k],plan.n*part.n+plan.surplus[k]);if(!s.fill)assert.equal(plan.surplus[k],0)})
   assert.equal(jobs.filter(j=>!j.src).length,plan.bonus)
   checked++
  }
 }
 console.log('multi-pass layouts',checked)
})
test('二次裁切分条混排、两侧分放、同侧集中和旋转限制',()=>{
 let s={...sheet,w:1055000,h:706000,edge:'上',straight:true,two:true}
 let p=[{id:'1',w:312000,h:141000,n:1,rot:true},{id:'2',w:145000,h:116000,n:1}]
 for(let edge of '上下左右'){
  let swap='左右'.includes(edge)
  let q={...s,edge,w:swap?s.h:s.w,h:swap?s.w:s.h}
  let parts=swap?p.map(t=>({...t,w:t.h,h:t.w})):p
  let plans=solve(q,parts)
  assert.equal(plans[0].n,12)
  assert(plans.some(a=>a.blocks[0][0]===1&&a.blocks.at(-1)[0]===1))
  assert(plans.some(a=>a.blocks.filter(b=>b[0]===1).length===1))
  for(let a of plans){
   let jobs=boardPlan(wire(q,parts,a).split(':'),q.doc,id=>({...parts[id-1],src:id})).jobs
   assert.equal(jobs.length,24)
   assert.equal(jobs.filter(j=>j.rot&&j.src==='1').length,2)
   assert.equal(jobs.filter(j=>!j.rot&&j.src==='1').length,10)
   assert(!jobs.some(j=>j.rot&&j.src==='2'))
  }
  assert.equal(solve({...q,two:false},parts)[0].n,10)
  assert.equal(solve(q,parts.map(t=>({...t,rot:false})))[0].n,10)
  assert.equal(solve({...q,straight:false,two:false},parts)[0].n,12)
  assert.equal(recommendSheets(q,parts).at(-1).plans[0].n,12)
 }
})
test('二次裁切随机四向、自动补满、指定补件、配套和刀线',()=>{
 let seed=415,r=n=>(seed=seed*16807%2147483647)%n,total=0
 for(let i=0;i<180;i++){
  let s={...sheet,w:700000+r(360000),h:650000+r(320000),edge:'上下左右'[i%4],l:5000,t:6000,r:8000,b:9000,straight:true,two:true,fill:!!(i%2)}
  let parts=Array.from({length:2+r(3)},(_,id)=>({id:String(id),w:50000+r(160000),h:80000+r(160000),rot:!!r(2),n:1+r(2)}))
  let e=i%3?spare:null,items=e?parts.concat(e):parts
  let plans=solve(s,parts,e)
  assert((plans[0]?.n||0)>=(solve({...s,two:false},parts,e)[0]?.n||0))
  for(let a of plans){
   let jobs=boardPlan(wire(s,items,a).split(':'),s.doc,id=>({...parts[id],src:id})).jobs
   for(let j of jobs){
    if(j.rot)assert(j.src&&parts[j.src].rot)
    for(let k of jobs){
     if('上下'.includes(s.edge))assert(j.x===k.x&&j.w===k.w||j.x+j.w<=k.x+.00001||k.x+k.w<=j.x+.00001)
     else assert(j.y===k.y&&j.h===k.h||j.y+j.h<=k.y+.00001||k.y+k.h<=j.y+.00001)
    }
   }
   parts.forEach((p,k)=>assert.equal(jobs.filter(j=>j.src===p.id).length,p.n*a.n+a.surplus[k]))
   total++
  }
 }
 console.log('two stage plans',total)
})
const compareCuts=Function(fs.readFileSync('board.js','utf8')+';return compareCuts')()
test('自动推荐：三档同套数首选滚刀，后两档同套数选二次，更多套数优先',()=>{
 const p=[{w:312000,h:141000,n:1,rot:true},{w:145000,h:116000,n:1}]
 let s={...sheet,w:1055000,h:706000,edge:'上'}
 const a=compareCuts(s,p,null,false)
 assert.deepEqual(a.rows.map(r=>r.n),[10,12,12]);assert.equal(a.winner.mode,'two')
 assert.equal(compareCuts({...s,edge:'左'},p,null,false).winner.mode,'multi')
 const tie=compareCuts({...s,w:1000000,h:1000000,t:4000},p,null,true);assert.deepEqual(tie.rows.map(r=>r.n),[15,15,15]);assert.equal(tie.winner.mode,'roll')
 assert.equal(compareCuts({...s,w:10000},p,null,false).winner,null)
})
test('三档比较和各模式单算一致，保留补件及咬口，不改输入',()=>{
 for(let i=0;i<32;i++){
 let s={...sheet,w:800000+i*1351,t:5000,l:6500,b:6000,r:1000,edge:'上下左右'[i%4],fill:!!(i%2)}
 let p=[{...body,rot:!!(i%3)},lid],extra=i%3?spare:null,smart=i%5===0
 const before=JSON.stringify([s,p,extra]),c=compareCuts(s,p,extra,smart)
 for(let row of c.rows){
  let q={...s,straight:row.mode!=='multi',two:row.mode==='two'}
  let entry=smart?recommendSheets(q,p,extra).at(-1):{s:q,plans:solve(q,p,extra)}
  assert.equal(row.n,entry?.plans[0]?.n||0)
  if(row.n)assert.equal(row.percent,100*entry.plans[0].used/(entry.s.w*entry.s.h))
 }
 assert.equal(c.winner,c.rows.find(r=>r.n===Math.max(...c.rows.map(a=>a.n))))
 assert.equal(JSON.stringify([s,p,extra]),before)
 }
})
test('黄绿合拼 1000×900，分开两边仍有六套',()=>{
 const p=[[110500,386000],[159000,159000],[137000,109000],[133000,293500]].map(([w,h],i)=>({id:String(i),w,h,n:1,band:i<2?1:2}))
 const s={...sheet,h:900000,edge:'上',fill:false,bands:true}
 const row=compareCuts(s,p,null,true).winner
 assert.equal(row.n,6)
 const {plans,s:q}=row.best
 assert.ok(plans.length>=2)
 for(const a of plans){
  assert.deepEqual(a.counts,[6,6,6,6])
  assert.equal(boardPlan(wire(q,p,a).split(':'),q.doc,id=>({...p[id],src:id})).jobs.length,24)
 }
 const mixed={blocks:[[0,0,0,1,1,0],[2,0,386000,1,1,0]]}
 assert.throws(()=>wire(q,p,mixed),/分区交叉/)
})
test('三色分区、四边咬口、三种工序及同色和独立补件',()=>{
 const p=[[93,133],[71,120],[95,110],[86,175]].map(([w,h],i)=>({id:String(i),w:w*1000,h:h*1000,n:i===2?2:1,rot:i===1,band:[1,2,1,3][i]}))
 for(let edge of ['上','下','左','右'])for(let smart of [true,false]){
  let e={...spare,band:smart?1:4,rot:true},items=p.concat(e)
  const s={...sheet,edge,t:8000,l:17000,b:13000,r:12000,fill:true,bands:true}
  for(let row of compareCuts(s,p,e,smart).rows){
   assert.ok(row.n)
   for(let {plans,s:q} of row.picks)for(let a of plans){
    let jobs=boardPlan(wire(q,items,a).split(':'),q.doc,id=>({...p[id],src:id})).jobs
    assert.equal(jobs.length,a.bonus+a.counts.reduce((u,v)=>u+v))
    for(let j of jobs){
     assert.ok(j.x>=17&&j.y>=8&&j.x+j.w<=(q.w-q.r)/1000&&j.y+j.h<=(q.h-q.b)/1000)
    }
    p.forEach((v,i)=>assert.ok(a.counts[i]>=a.n*v.n))
   }
  }
 }
})
test('限尺缩料，固定板保留连贯余料，四边都不越咬口',()=>{
 const ps=[[110500,386000],[159000,159000],[137000,109000],[133000,293500]].map(([w,h],i)=>({id:String(i),w,h,n:1,band:i<2?1:2}))
 for(const edge of '上下左右'){
  let vertical='上下'.includes(edge),p=vertical?ps:ps.map(a=>({...a,w:a.h,h:a.w}))
  let s={...sheet,edge,w:vertical?1000000:900000,h:vertical?900000:1000000,straight:false,fill:false,bands:true}
  let q=recommendSheets(s,p).at(-1)
  assert.equal(q.plans[0].n,6)
  assert(q.s.w*q.s.h<=998500*805000)
  let fixed=solve(s,p)[0];assert(fixed.rest.area>=95000*1000000)
  for(let [sheet,plans] of [[q.s,q.plans],[s,[fixed]]])for(let plan of plans){
   let jobs=boardPlan(wire(sheet,p,plan).split(':'),s.doc,id=>({...p[id],src:id})).jobs
   assert.equal(jobs.length,24)
   let a=plan.rest
   for(let t of jobs)assert(t.x*1000>=a.x+a.w||t.y*1000>=a.y+a.h||(t.x+t.w)*1000<=a.x||(t.y+t.h)*1000<=a.y)
  }
 }
})
