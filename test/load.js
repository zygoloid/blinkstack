// loads the DOM-free modules into one scope for Node tests
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=(files,extra='')=>{const src=files.map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8').replace(/^'use strict';/,'')).join('\n');
const names=['T','TNAME','CLIMB','LIQ','LIGHT','ONEWAY','HURT','WET','FH','FLOORS','TOP','BASE','H',...[...src.matchAll(/^(?:const|let|function|class) (?:\{[^}]*\}|([A-Za-z_$][\w$]*))/gm)].map(m=>m[1]).filter(Boolean)].filter(n=>new RegExp('\\b'+n+'\\b').test(src));
return vm.runInThisContext('(function(require){'+src+'\n;return {'+[...new Set(names)].join(',')+'}})')(require)};
