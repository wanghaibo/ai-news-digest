(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.Inspiration=api})(typeof window==='object'?window:this,function(){
'use strict';
const fields=['fable','astra','earnings'];
const asText=v=>typeof v==='string'?v.trim():'';
const asArray=v=>Array.isArray(v)?v:[];
function safeLink(value){
 try{const u=new URL(value);return u.protocol==='https:'&&u.hostname&&!u.username&&!u.password?u.href:null}
 catch{return null}
}
function links(xs){
 const seen=new Set();
 return xs.filter(x=>{x.url=safeLink(x.url);if(!x.url||seen.has(x.url))return false;seen.add(x.url);return true});
}
function normalize(input={}){
 const out={};
 for(const key of fields){
  const seen=new Set();
  out[key]=asArray(input[key]).filter(x=>x&&typeof x==='object').map(x=>{
   const title=asText(x.title||x.name),id=asText(x.id),author=asText(x.author),addedOn=asText(x.addedOn).slice(0,10),published=asText(x.posted||x.published||x.publishedAt);
   let category=asText(x.category),description=asText(x.notes||x.role),amount='',period='',evidence='',extra='',code=safeLink(x.codeUrl||x.code);
   let outward=[];
   if(key==='fable'){
    extra=asText(x.model);
    outward=links([{label:'试玩 / 观看',url:x.workUrl||x.videoUrl},{label:'源码',url:code},...asArray(x.prompts).slice(0,2).map(p=>({label:p.kind?.includes('原始 Prompt')?'原始 Prompt':'原始资料',url:p.url})),{label:'作者原帖',url:x.postUrl}]);
   }
   if(key==='astra'){
    category=code?'有源码入口':'展示 · 源码未核实';
    outward=links([{label:'试玩 / 观看',url:x.demo},{label:'源码',url:code},{label:'Prompt',url:x.prompt},{label:'原帖 / 官方页',url:x.original}]);
   }
   if(key==='earnings'){
    category='公开收入案例';description=asText(x.aiUse);extra=asText(x.monetization);amount=asText(x.amount);period=asText(x.period);evidence=asText(x.evidenceLevel);
    outward=links([{label:'原帖',url:x.xUrl},...asArray(x.sources).slice(0,3).map(s=>({label:asText(s.label)||'核验资料',url:s.url}))]);
   }
   return {section:key,id,title,author,addedOn,published,category,description,amount,period,evidence,code,extra,links:outward,notes:key==='earnings'?asText(x.notes):''};
  }).filter(x=>{if(!x.id||!x.title||!x.links.length||seen.has(x.id))return false;seen.add(x.id);return true});
 }
 return out;
}
const byRecent=(a,b)=>b.addedOn.localeCompare(a.addedOn)||b.published.localeCompare(a.published);
function select(data,{section='all',query='',codeOnly=false}={}){
 const terms=asText(query).toLowerCase().split(/\s+/).filter(Boolean);
 return (section==='all'?fields:[section]).flatMap(k=>asArray(data[k])).filter(x=>
   (!codeOnly||x.code)&&terms.every(t=>[x.title,x.author,x.category,x.description,x.extra,x.evidence,x.amount,x.period,x.notes].join(' ').toLowerCase().includes(t))
 ).sort(byRecent);
}
return {normalize,select,safeLink,fields};
});
