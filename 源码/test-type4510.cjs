const test=require('node:test'),assert=require('node:assert/strict')
const code=require('fs').readFileSync(__dirname+'/type-tool.js','utf8')
function run(story,probe){
 const names=['芫荽 Regular','Iansui Regular','芫荽','Iansui','Iansui-Regular']
 const args=['0',...names.map(n=>Array.from(n,c=>c.charCodeAt(0).toString(16).padStart(4,'0').toUpperCase()).join(''))]
 new Function('tool','shapes','begin','makeTemp','cleanup','fail',code)((id,fn)=>fn(args),[{Type:6,Text:{Story:story}}],()=>{},probe,()=>{},m=>{throw Error(m)})
}
test('CDR accepts family-only font with localized name even if style setters fail',()=>{
 const make=()=>({Text:'阿道夫',set Font(v){this.result=v==='Iansui'?'Iansui-Regular':'Arial'},get Font(){return this.result},set Bold(v){throw Error()}})
 const story=make();run(story,make);assert.equal(story.Font,'Iansui-Regular')
})
test('CDR substitute leaves original unchanged',()=>{
 const story={Text:'阿道夫',Font:'Original'}
 assert.throws(()=>run(story,()=>({set Font(v){},get Font(){return 'Arial'}})),/CDR 返回「Arial」/)
 assert.equal(story.Font,'Original')
})
