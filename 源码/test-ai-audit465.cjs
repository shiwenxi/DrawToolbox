const fs=require('node:fs'),assert=require('node:assert/strict'),test=require('node:test')
const code=fs.readFileSync(__dirname+'/Adobe.js','utf8')
test('AI 画板统计只遍历图层一次，复用同次 RGB 换算并保留锁定计数',()=>{
 let calls=0
 const shape={typename:'PathItem',geometricBounds:[5,80,30,50],filled:true,editable:true,locked:false,fillColor:{typename:'RGBColor',red:50,green:70,blue:90}}
 const outside={typename:'GroupItem',geometricBounds:[105,80,160,50],get pageItems(){throw Error('不应展开画板外群组')}}
 const inner={typename:'GroupItem',geometricBounds:[0,95,70,40],locked:true,pageItems:[{...shape,uuid:'a'},{...shape,uuid:'b'}]}
 const d={name:'check',get pageItems(){throw Error('不应展开完整文档')},layers:[{pageItems:[outside,inner],layers:[{pageItems:[{...shape,uuid:'c'}],layers:[]}]}],artboards:{getActiveArtboardIndex:()=>0,0:{artboardRect:[0,100,100,0]}}}
 const app={documents:[d],activeDocument:d,convertSampleColor(){calls++;return [22,33,44,55]}}
 const run=new Function('app','ImageColorSpace','ColorConvertPurpose','return '+code.slice(code.indexOf('(function(request')).replace('__REQUEST__','CDRBOX1:audit:1:scan:123').replace('__KIND__','AI'))
 const reply=run(app,{},{});assert.match(reply,/;3;0;2;1;R22M33M44M55,22\/33\/44\/55,3,0$/);assert.equal(calls,1)
})
