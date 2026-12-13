'use strict';
const by=id=>document.getElementById(id),api=window.Inspiration;
const fmt=new Intl.NumberFormat('zh-CN');
const groups={
 fable:{label:'Fable 作品',stamp:'01',href:'../fable/',hint:'看叙事、关卡和交互',accent:'forest'},
 astra:{label:'Astra 作品',stamp:'02',hint:'看做法、源码和 Prompt',accent:'blue'},
 earnings:{label:'AI 赚钱案例',stamp:'03',href:'../ai-earnings/',hint:'看产品怎么收费、收入怎么核实',accent:'rust'}
};
const blank=()=>api.normalize();
let data=blank(),limit=18,failed=[];
let current=api.fields.includes(location.hash.slice(1))?location.hash.slice(1):'all';
const make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e;};
function card(row){
 const g=groups[row.section],a=make('article','','card '+g.accent);
 const meta=make('div','','meta');meta.append(make('span',g.label,'kind'),make('span',row.category,'hint'));a.append(meta);
 a.append(make('h3',row.title),make('p',[row.author,row.addedOn?'收录 '+row.addedOn:''].filter(Boolean).join(' · '),'byline'));
 if(row.amount){a.append(make('p',row.amount,'amount'),make('p',row.period,'period'));}
 if(row.description)a.append(make('p',row.description,'copy'));
 if(row.extra)a.append(make('p',row.extra,row.section==='earnings'?'copy':'model'));
 if(row.evidence)a.append(make('p',row.evidence,'evidence'));
 if(row.notes){const d=make('details','','evidence-note');d.append(make('summary','收入口径'),make('p',row.notes,'copy'));a.append(d);}
 const links=make('div','','links');
 for(const l of row.links){const el=make('a',l.label+' ↗');el.href=l.url;el.target='_blank';el.rel='noopener noreferrer';links.append(el);}
 a.append(links);return a;
}
function render(){
 const query=by('query').value.trim(),codeOnly=by('code-only').checked,initial=current==='all'&&!query&&!codeOnly;
 const out=by('results');out.replaceChildren();
 for(const b of by('filters').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.section===current));
 by('code-only').disabled=current==='earnings';by('code-label').hidden=current==='earnings';
 const selection=api.select(data,{section:current,query,codeOnly:current!=='earnings'&&codeOnly});
 by('status').textContent=(failed.length?'暂时无法读取：'+failed.join('、')+'。 ':'')+(initial?'':fmt.format(selection.length)+' 条结果 · 按收录时间');
 const board=initial?api.fields.map(k=>[k,selection.filter(x=>x.section===k).slice(0,3)]):[[current,selection.slice(0,limit)]];
 for(const [k,list] of board){
  if(!list.length)continue;
  const sec=make('section','','shelf');
  if(initial){
   const g=groups[k],head=make('div','','shelf-head'),caption=make('div');
   caption.append(make('p',g.stamp+'  /  '+g.hint,'section-note'),make('h2',g.label));
   const all=make('a','查看全部 ›','morelink');all.href='#'+k;head.append(caption,all);sec.append(head);
  }
  const grid=make('div','','grid');
  for(const row of list)grid.append(card(row));
  sec.append(grid);out.append(sec);
 }
 if(!selection.length)out.append(make('p','没有匹配的条目。可以换个关键词，或切回全部。','empty'));
 by('more').hidden=initial||selection.length<=limit;
}
function section(key){current=api.fields.includes(key)?key:'all';limit=18;if(current==='earnings')by('code-only').checked=false;render();}
by('filters').addEventListener('click',e=>{
 const b=e.target.closest('button[data-section]');if(!b)return;const key=b.dataset.section;
 if(location.hash.slice(1)!==key)history.replaceState(null,'',key==='all'?location.pathname+location.search:'#'+key);
 section(key);
});
window.addEventListener('hashchange',()=>section(location.hash.slice(1)));
for(const [id,event] of [['query','input'],['code-only','change']])by(id).addEventListener(event,()=>{limit=18;render()});
by('more').addEventListener('click',()=>{limit+=18;render();const firstNew=by('results').querySelectorAll('article')[limit-18];firstNew?.querySelector('a')?.focus()});
async function request(path,key){const r=await fetch(path);if(!r.ok)throw Error(r.status);const j=await r.json();if(j.schemaVersion!==1||!Array.isArray(j[key]))throw Error('invalid schema');return j[key]}
(async()=>{
 const f=window.FABLE_CATALOG?.items;
 const [a,e]=await Promise.allSettled([request('./astra.json','items'),request('../ai-earnings/cases.json','cases')]);
 if(!Array.isArray(f))failed.push('Fable');
 if(a.status==='rejected')failed.push('Astra');
 if(e.status==='rejected')failed.push('赚钱案例');
 data=api.normalize({fable:f,astra:a.value,earnings:e.value});
 by('totals').textContent=api.fields.filter(k=>!failed.includes(k==='earnings'?'赚钱案例':k==='fable'?'Fable':'Astra')).map(k=>groups[k].label+' '+fmt.format(data[k].length)).join('  ·  ')||'数据暂不可用';
 render();
})();
