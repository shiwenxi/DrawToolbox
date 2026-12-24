const fs=require('fs')
// Only the runtime and the font operation are needed for a typeface request.
const src=fs.readFileSync('Engine.in','utf8')
 .replace('2.16 · macOS · Digit measurement','2.28 · macOS · Typeface')
 .replace('/*MODULES*/',()=>fs.readFileSync('type-tool.js','utf8'))
if(!src.includes("tool('typeface'")||!src.includes('2.28 · macOS · Typeface'))throw Error('Missing type tool')
new Function('host','alert',src)
fs.writeFileSync('EngineType.js',src)
