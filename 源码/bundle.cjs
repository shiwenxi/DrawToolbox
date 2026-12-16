const fs=require('fs'),path=require('path');process.chdir(__dirname);
const tools=fs.readdirSync('modules').filter(f=>f.endsWith('.js')).sort().map(f=>fs.readFileSync('modules/'+f,'utf8')).join('\n');
const runtime=fs.readFileSync('Engine.in','utf8').replace('/*MODULES*/',()=>tools);
new Function('host','alert',runtime);
fs.writeFileSync('Engine.js',runtime);
