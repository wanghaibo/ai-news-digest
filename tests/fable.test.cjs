const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const root=path.join(__dirname,'..'), read=f=>readFileSync(path.join(root,f),'utf8');
class Element {
 constructor(tag){this.tag=tag;this.childNodes=[];this.value='';this.checked=false;this.events={}}
 setAttribute(){} append(...a){this.childNodes.push(...a)} replaceChildren(...a){this.childNodes=a}
 addEventListener(k,v){this.events[k]=v} focus(){} scrollIntoView(){}
}
const find=(e,tag)=>e.childNodes.flatMap(x=>x instanceof Element?[...(x.tag===tag?[x]:[]),...find(x,tag)]:[]);
test('Homepage entry opens the independent Fable page and provides a return link',()=>{
 assert.match(read('index.html'),/href="\.\/fable\/"[^>]*>Fable 作品库/);
 assert.match(read('fable/index.html'),/href="\.\.\/"[^>]*>.*AI 日报/);
});
test('Fable catalog has unique source-backed rows and nonoverlapping append-only batches',()=>{
 const raw=read('fable/catalog.js'), m=/^window\.FABLE_CATALOG = (.*);\s*$/s.exec(raw); assert.ok(m);
 const c=JSON.parse(m[1]), ids=c.items.map(x=>x.id);
 assert.ok(ids.length>=262);assert.equal(new Set(ids).size,ids.length);
 const all=[...c.history.flatMap(x=>x.addedIds)];assert.equal(all.length,ids.length);
 assert.deepEqual(new Set(all),new Set(ids));assert.equal(new Set(all).size,all.length);
 assert.deepEqual([...new Set(c.history.map(x=>x.date))].sort(),c.history.map(x=>x.date));
 for(const x of c.items){assert.match(x.codeUrl,/^https:\/\//);assert.ok(!x.codePath&&!x.videoPath&&!x.playerPath);for(const p of x.prompts??[])assert.match(p.url,/^https:\/\//)}
});
test('Fable renders, ranks by X likes, and can find the new source and prompt',()=>{
 const ids=Object.fromEntries([...read('fable/index.html').matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element('stub')]));
 ids.sort.value='likes';
 const ctx=vm.createContext({window:{},document:{getElementById:id=>{assert.ok(ids[id],id);return ids[id]},createElement:k=>new Element(k),createTextNode:x=>x},localStorage:{getItem:()=>null,setItem:()=>{}},URL});
 vm.runInContext(read('fable/catalog.js'),ctx);vm.runInContext(read('fable/app.js'),ctx);
 const c=ctx.window.FABLE_CATALOG;assert.match(ids.counts.textContent,new RegExp(String(c.items.length)));
 const top=c.items.reduce((a,b)=>(b.likes??-1)>(a.likes??-1)?b:a);
 assert.equal(find(ids.grid,'h3')[0].textContent,top.title);
 ids.search.value='vibeOS';ids.search.events.input();
 assert.equal(find(ids.grid,'h3').length,1);
 assert.ok(find(ids.grid,'a').some(a=>a.href.includes('DimitriFourny/vibeOS/blob/')&&a.href.endsWith('/CLAUDE.md')));
 ids.search.value='COLD SIGNAL';ids.search.events.input();
 assert.ok(find(ids.grid,'a').some(a=>a.href.endsWith('/prompts/brief.md')));
});
test('Fable leaderboard separates metrics, ranks globally, and opens a real demo only on demand',()=>{
 const ids=Object.fromEntries([...read('fable/index.html').matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element('stub')]));
 ids.sort.value='likes';assert.ok(ids['rank-list']&&ids['showcase-list']&&ids['preview-media']);
 const head=new Element('head');
 const ctx=vm.createContext({window:{},document:{head,getElementById:id=>ids[id],createElement:k=>new Element(k),createTextNode:x=>x},localStorage:{getItem:()=>null,setItem:()=>{}},URL,setTimeout,clearTimeout});
 vm.runInContext(read('fable/catalog.js'),ctx);vm.runInContext(read('fable/app.js'),ctx);
 const rows=ctx.window.FABLE_CATALOG.items;
 const list=()=>find(ids['rank-list'],'li');assert.equal(list().length,10);
 const top=rows.filter(x=>Number.isFinite(x.likes)).sort((a,b)=>b.likes-a.likes)[0];
 assert.ok(find(list()[0],'strong').some(x=>x.textContent===top.title));
 ids['rank-metric'].value='githubStars';ids['rank-metric'].events.change();
 const stars=rows.filter(x=>Number.isFinite(x.githubStars));
 assert.equal(list().length,Math.min(10,stars.length));assert.match(ids['rank-note'].textContent,/GitHub/);
 ids.search.value='not-a-work';ids.search.events.input();assert.equal(find(ids.grid,'h3').length,0);assert.ok(list().length);
 assert.equal(head.childNodes.length,0);assert.equal(find(ids['preview-media'],'iframe').length,0);
 const demo=find(ids['showcase-list'],'button').find(x=>x.textContent.includes('Zoomie Dash'));
 assert.ok(demo);demo.events.click();
 assert.equal(find(ids['preview-media'],'iframe')[0].src,'https://modelbehavioryt.github.io/claude-ai-kart-racer/10-minutes/');
 assert.equal(ids['preview-panel'].hidden,false);
 ids['preview-close'].events.click();assert.equal(find(ids['preview-media'],'iframe').length,0);
});
test('Showcase uses the official X video post with a direct-link fallback',async()=>{
 const ids=Object.fromEntries([...read('fable/index.html').matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element('stub')]));
 ids.sort.value='likes';const calls=[];const widgets={createTweet:(id,_target,opts)=>{calls.push([id,opts.dnt]);return undefined}};
 const ctx=vm.createContext({window:{twttr:{widgets}},document:{getElementById:id=>ids[id],createElement:k=>new Element(k),createTextNode:x=>x},localStorage:{getItem:()=>null,setItem:()=>{}},URL,setTimeout,clearTimeout});
 vm.runInContext(read('fable/catalog.js'),ctx);vm.runInContext(read('fable/app.js'),ctx);
 assert.deepEqual(calls,[]);
 find(ids['showcase-list'],'button').find(x=>x.textContent.includes('The Last Lantern')).events.click();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(calls,[['2128626764901646456',true]]);
 assert.ok(find(ids['preview-links'],'a').some(a=>a.href==='https://x.com/kevin_t_ngo/status/2128626764901646456'));
 assert.match(ids['preview-status'].textContent,/可直接打开/);
});
