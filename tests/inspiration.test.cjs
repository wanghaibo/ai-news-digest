const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=()=>require('../inspiration/core.js');
test('the daily site links to the hub without removing existing sections',()=>{
 const home=fs.readFileSync('index.html','utf8');
 for(const path of ['inspiration','fable','ai-earnings'])assert.ok(home.includes('href="./'+path+'/"'));
});
test('the hub composes current data sources and omits unsafe links and duplicates',()=>{
 const box={window:{}};vm.runInNewContext(fs.readFileSync('fable/catalog.js','utf8'),box);
 const f=box.window.FABLE_CATALOG.items,a=require('../inspiration/astra.json').items,e=require('../ai-earnings/cases.json').cases;
 const c=C(),data=c.normalize({fable:f,astra:a,earnings:e});
 assert.deepEqual([data.fable.length,data.astra.length,data.earnings.length],[f.length,a.length,e.length]);
 assert.equal(c.safeLink('javascript:alert(1)'),null);
 assert.equal(c.safeLink('https://user:pass@github.com/x/y'),null);
 const duplicate=c.normalize({fable:[f[0],f[0]],astra:[],earnings:[]});
 assert.equal(duplicate.fable.length,1);
});
test('exact term search, evidence separation and latest ordering',()=>{
 const c=C(), d=c.normalize({fable:[{id:'1',title:'Test',category:'游戏',addedOn:'2026-12-12',codeUrl:'https://github.com/foo/game'}],astra:[{id:'A',name:'SkyGlide',author:'SouvHD',role:'Wingsuit',original:'https://example.com/',code:'https://github.com/a/b'},{id:'B',name:'Abyss',role:'reef',original:'https://example.org/'}],earnings:[{id:'E',title:'Reachlee',amount:'US$2,484',period:'过去 30 天',evidenceLevel:'支付数据',addedOn:'2026-12-13',xUrl:'https://x.com/test/status/123'}]});
 assert.equal(c.select(d,{section:'astra',codeOnly:true}).length,1);
 assert.equal(c.select(d,{section:'all',query:'reachlee 支付'}).at(0).id,'E');
 assert.equal(c.select(d,{section:'all'}).at(0).id,'E');
 assert.equal(d.earnings[0].amount,'US$2,484');
});
