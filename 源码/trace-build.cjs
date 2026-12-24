const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
const src=read('Engine.in').replace('2.16 · macOS · Digit measurement','2.25 · macOS · Trace').replace('/*MODULES*/',()=>read('modules/color.js').split("tool('fill'")[0].split('function processInk').map((s,i)=>i?'function processInk'+s:'').join('')+'\n'+read('modules/trace.js')+'\n'+read('modules/line-cdr.js')+'\n'+read('modules/trace-cdr.js'))
new Function('host','alert',src)
fs.writeFileSync('EngineTrace.js',src)
