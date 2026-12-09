'use strict';
(()=>{
  const $=(id)=>document.getElementById(id), make=(t,text,cls)=>{const e=document.createElement(t);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
  const tr=x=>typeof x==='string'?x.trim():'', words=x=>(Array.isArray(x)?x:[x]).map(tr).filter(Boolean), norm=x=>String(x??'').normalize('NFKC').toLocaleLowerCase(), num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
  const href=x=>{if(typeof x!=='string'||!/^https?:\/\//i.test(x))return '';try{const u=new URL(x);return u.username||u.password?'':u.href}catch{return ''}};
  const local=(x,allowed)=>{
    if(typeof x!=='string'||!allowed.some(p=>x.startsWith(p)))return '';
    if(/[\\?#%\x00-\x1f]/.test(x)||x.split('/').some(p=>!p||p==='.'||p==='..'))return '';
    return x.split('/').map(encodeURIComponent).join('/');
  };
  const catalog=window.FABLE_CATALOG;
  if(!catalog||!Array.isArray(catalog.items)){$('snapshot').textContent='暂时无法加载目录，请稍后刷新。';return}
  const history=Array.isArray(catalog.history)?catalog.history:[],latest=history[history.length-1]?.date??'';
  const ids=new Set(), dateCmp=(x,y)=>(y.posted||'').localeCompare(x.posted||'');
  const codeRoot=['source/','sources/','code/','assets/source/','assets/code/'], videoRoot=['video/','videos/','assets/video/','assets/videos/'];
  const rows=catalog.items.filter(x=>x&&typeof x==='object').map((x,index)=>{
    const id=tr(String(x.id??''))||'work-'+(index+1), title=tr(x.title)||'未命名作品', category=tr(x.category)||'其他作品', tags=words(x.tags), source=words(x.sourceNames), notes=words(x.notes).join('\n');
    const postUrl=href(x.postUrl), workUrl=href(x.workUrl), videoUrl=href(x.videoUrl), codeUrl=href(x.codeUrl), videoPath=local(x.videoPath,videoRoot), codePath=local(x.codePath,codeRoot);
    const playerPath=/\.html?$/i.test(x.playerPath??'')?local(x.playerPath,['video/']):'', downloadUrl=href(x.downloadUrl);
    const duration=num(x.duration)??tr(x.duration);
    const game=/游戏|game|gaming|赛车|塔防/i.test([category,...tags].join(' '));
    const video=Boolean(videoUrl||videoPath||playerPath||downloadUrl||duration||/视频|动画|影片|animation|movie|video/i.test([category,...tags].join(' ')));
    return {id,title,category,tags,source,notes,batch:tr(x.statusLabel),addedOn:tr(x.addedOn),likesSource:tr(x.likesSource),githubStarsObservedAt:tr(x.githubStarsObservedAt),githubStars:num(x.githubStars),postUrl,workUrl,videoUrl,videoPath,cloneCommand:/^git clone --depth=1 https:\/\/(?:github\.com|git\.patch\.gg)\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\.git$/.test(tr(x.cloneCommand))?tr(x.cloneCommand):'',cloneVerified:x.cloneVerified===true,prompts:Array.isArray(x.prompts)?x.prompts.map(p=>({title:tr(p.title),kind:tr(p.kind),path:local(p.path,['prompts/']),url:href(p.url)})).filter(p=>p.path||p.url):[],cloneCommit:tr(x.cloneCommit||x.sourceCommit),playerPath,downloadUrl,codeUrl,codePath,duration,game,video,author:tr(x.author),posted:tr(x.posted),model:tr(x.model),datePrecision:tr(x.datePrecision),license:words(x.license).join(' · '),search:norm([id,title,category,x.author,x.model,...tags,...source,notes].join(' ')),likes:num(x.likes),bookmarks:num(x.bookmarks),views:num(x.views)};
  }).filter(x=>{if(ids.has(x.id))return false;ids.add(x.id);return true});
  const key='fable-archive-local-v1', nf=new Intl.NumberFormat('zh-CN'), locale=new Intl.Collator('zh-CN',{numeric:true}), opts=['category','kind','code','video','batch','sort'], perPage=24;
  let saved=new Map(), storage=true, page=0;
  function settings(x){
    if(!x||typeof x!=='object')return {star:false,seen:false,note:''};
    return {star:x.star===true,seen:x.seen===true,note:typeof x.note==='string'?x.note.slice(0,4000):''};
  }
  function load(obj){
    if(!obj||obj.version!==1||!Array.isArray(obj.marks)||obj.marks.length>10000)throw Error('invalid');
    const next=new Map();
    for(const entry of obj.marks){
      if(!Array.isArray(entry)||entry.length!==2||typeof entry[0]!=='string'||entry[0].length>150)continue;
      const [id,x]=entry,v=settings(x);
      if(v.star||v.seen||v.note)next.set(id,v);
    }
    return next;
  }
  try{const raw=localStorage.getItem(key);if(raw)saved=load(JSON.parse(raw))}catch{storage=false}
  function payload(){return {version:1,marks:[...saved]}}
  function say(t){$('notice').textContent=t}
  function persist(){
    if(storage){try{localStorage.setItem(key,JSON.stringify(payload()));return}catch{storage=false}}
    say('浏览器当前无法跨次保存标记；可用「导出标记」留存。');
  }
  function patch(id,change){const v={...settings(saved.get(id)),...change}; if(v.star||v.seen||v.note)saved.set(id,v);else saved.delete(id);persist(); }
  const stat=(n,label)=>{const e=make('span');e.append(make('strong',nf.format(n)),document.createTextNode(' '+label));return e};
  $('snapshot').textContent=[tr(catalog.asOf)?'查找截至 '+tr(catalog.asOf):'',tr(catalog.summaryLine||catalog.summary)].filter(Boolean).join(' · ')||'从公开来源整理的作品索引';
  $('stats').append(stat(rows.length,'条索引'),stat(rows.filter(x=>x.game).length,'件游戏'),stat(rows.filter(x=>x.video).length,'件视频'),stat(rows.filter(x=>x.codeUrl).length,'条源码链接'),stat(rows.filter(x=>x.prompts.length).length,'件有作者资料'));
  for(const h of [...history].reverse())$('update-history').append(make('li',h.date+' · 新增 '+h.addedIds.length+' 件 · '+h.note));
  for(const c of [...new Set(rows.map(x=>x.category))].sort(locale.compare)){const o=make('option',c);o.value=c;$('category').append(o)}
  const external=(label,url)=>{const a=make('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
  const download=(label,url)=>{const a=make('a',label,'local');a.href=url;a.download='';return a};
  const demos=new Map([
    ['repo:modelbehavioryt/claude-ai-kart-racer/10-minutes','https://modelbehavioryt.github.io/claude-ai-kart-racer/10-minutes/'],
    ['repo:modelbehavioryt/claude-ai-kart-racer/1-hour','https://modelbehavioryt.github.io/claude-ai-kart-racer/1-hour/']
  ]);
  const featured=[
    ['2128890930107208027','三维场景','在云层间滑行，看看作者如何做出空间感。'],
    ['repo:modelbehavioryt/claude-ai-kart-racer/10-minutes','同题赛车 · 10 分钟','和 1 小时版用同一个题目。'],
    ['repo:modelbehavioryt/claude-ai-kart-racer/1-hour','同题赛车 · 1 小时','对比更长开发时间带来的变化。'],
    ['2128480691809890782','制作拆解','看作者演示卡通塔防的制作过程。']
  ];
  const byId=new Map(rows.map(x=>[x.id,x]));
  function previewSource(x){
    if(demos.get(x.id)===x.workUrl)return {type:'demo',url:x.workUrl};
    for(const link of [x.videoUrl,x.postUrl]){
      if(!link)continue;
      const u=new URL(link);
      if(u.protocol!=='https:'||u.port)continue;
      if(['x.com','www.x.com','twitter.com','www.twitter.com'].includes(u.hostname)){
        const match=/^\/[A-Za-z0-9_]{1,15}\/status\/(\d{5,25})\/?$/.exec(u.pathname);
        if(match)return {type:'x',url:link,id:match[1]};
      }
      let videoId='';
      if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)&&u.pathname==='/watch')videoId=u.searchParams.get('v')||'';
      if(u.hostname==='youtu.be')videoId=u.pathname.slice(1);
      if(/^[\w-]{11}$/.test(videoId))return {type:'youtube',url:link,id:videoId};
    }
    return null;
  }
  let widgetPromise, previewVersion=0, opener=null;
  function xWidgets(){
    if(window.twttr?.widgets?.createTweet)return Promise.resolve(window.twttr.widgets);
    if(widgetPromise)return widgetPromise;
    const script=make('script');script.async=true;script.src='https://platform.x.com/widgets.js';
    widgetPromise=new Promise((resolve,reject)=>{
      const fail=()=>{clearTimeout(timer);script.remove();reject(Error('X unavailable'))};
      const ok=api=>{if(!api?.widgets?.createTweet)return fail();clearTimeout(timer);resolve(api.widgets)};
      const timer=setTimeout(fail,12000);
      script.addEventListener('error',fail);
      script.addEventListener('load',()=>{
        if(window.twttr?.widgets?.createTweet)ok(window.twttr);
        else if(window.twttr?.ready)window.twttr.ready(ok);
        else fail();
      });
      document.head.append(script);
    }).catch(error=>{widgetPromise=null;throw error});
    return widgetPromise;
  }
  function showPreview(x,trigger){
    const p=previewSource(x);const url=p?.url||x.workUrl||x.videoUrl||x.postUrl;if(!url)return;
    const run=++previewVersion;opener=trigger;
    const panel=$('preview-panel'),title=$('preview-title'),status=$('preview-status'),media=$('preview-media');
    panel.hidden=false;title.textContent=x.title;status.textContent='';media.replaceChildren();
    const links=$('preview-links');
    links.replaceChildren(external(p?.type==='demo'?'在原站试玩':'打开原始演示',url));
    if(x.codeUrl)links.append(external('查看源码',x.codeUrl));
    if(x.prompts[0]?.url)links.append(external('作者 Prompt／资料',x.prompts[0].url));
    title.focus({preventScroll:true});panel.scrollIntoView({block:'start'});
    if(!p){status.textContent='原站未提供可内嵌的演示，请通过上方链接查看。';return}
    if(p.type==='demo'||p.type==='youtube'){
      const f=make('iframe',null,'effect-frame');f.title=x.title+(p.type==='demo'?' · 在线试玩':' · 视频演示');f.referrerPolicy=p.type==='youtube'?'strict-origin-when-cross-origin':'no-referrer';
      f.setAttribute('allowfullscreen','');
      if(p.type==='demo'){f.setAttribute('sandbox','allow-scripts');f.src=p.url;status.textContent='试玩来自作者站点；如果画面未加载，可打开原站。'}
      else {f.src='https://www.youtube-nocookie.com/embed/'+p.id;status.textContent='来自 YouTube 的作者演示。'}
      media.append(f);return;
    }
    const box=make('div',null,'x-preview');media.append(box);status.textContent='正在加载 X 官方卡片…';
    const timeout=setTimeout(()=>{if(run===previewVersion)status.textContent='卡片暂未显示，可直接打开 X 原帖。'},14000);
    xWidgets().then(api=>run===previewVersion?api.createTweet(p.id,box,{dnt:true,lang:'zh-cn',conversation:'none'}):null).then(widget=>{
      if(run===previewVersion)status.textContent=widget?'X 官方原帖。视频需点播放。':'卡片未加载，可直接打开 X 原帖。';
    }).catch(()=>{if(run===previewVersion)status.textContent='卡片未加载，可直接打开 X 原帖。'}).finally(()=>clearTimeout(timeout));
  }
  $('preview-close').addEventListener('click',()=>{
    previewVersion++;$('preview-panel').hidden=true;$('preview-media').replaceChildren();opener?.focus();opener=null;
  });
  const canShow=x=>Boolean(previewSource(x)||x.workUrl||x.videoUrl||x.postUrl);
  function rank(){
    const metric=$('rank-metric').value==='githubStars'?'githubStars':'likes';
    const isX=metric==='likes', label=isX?'X 点赞':'GitHub 星标';
    const eligible=rows.filter(x=>x[metric]!==null).sort((a,b)=>b[metric]-a[metric]||(isX?(b.bookmarks??-1)-(a.bookmarks??-1):0)||locale.compare(a.title,b.title));
    $('rank-note').textContent='全库前 '+Math.min(10,eligible.length)+' · '+label+'快照（'+nf.format(eligible.length)+' 件有数据，不含未知值）。不同作品的采集时间可能不同。'+(isX?' 同赞按收藏数排列。':' 不与 X 点赞混排。');
    $('rank-list').replaceChildren(...eligible.slice(0,10).map((x,i)=>{
      const row=make('li'), n=make('span',String(i+1).padStart(2,'0'),'rank-number'), info=make('div',null,'rank-info');
      const source=isX?(x.likesSource||'来源时间未标注'):(x.githubStarsObservedAt||'采集时间未标注');
      info.append(make('strong',x.title),make('span',[x.author,source].filter(Boolean).join(' · '),'rank-source'));
      const score=make('span',nf.format(x[metric]),'rank-score');
      row.append(n,info,score);
      if(canShow(x)){const b=make('button','看效果');b.type='button';b.setAttribute('aria-label','看效果：'+x.title);b.addEventListener('click',()=>showPreview(x,b));row.append(b)}
      else if(x.codeUrl)row.append(external('源码',x.codeUrl));
      return row;
    }));
  }
  $('rank-metric').addEventListener('change',rank);rank();
  for(const [id,label,caption] of featured){
    const x=byId.get(id);if(!x||!canShow(x))continue;
    const tile=make('div',null,'showcase-tile'), b=make('button',x.title+' →');b.type='button';b.addEventListener('click',()=>showPreview(x,b));
    tile.append(make('span',label,'eyebrow'),b,make('p',caption));$('showcase-list').append(tile);
  }
  function card(x){
    const e=make('article',null,'card'), title=make('h3',x.title);
    e.append(make('p',x.category+(x.license?' · '+x.license:''),'eyebrow'),title);
    let meta=[x.author,x.posted,x.model].filter(Boolean).join(' · ');
    if(x.datePrecision&&!/^(?:exact|timestamp|minute|day|date)$/i.test(x.datePrecision))meta+=' · '+x.datePrecision;
    if(meta)e.append(make('p',meta,'meta'));
    if(x.addedOn)e.append(make('p','收录 '+x.addedOn+(x.addedOn===latest?' · 最近一批':''),'meta'));
    if(x.notes)e.append(make('p',x.notes,'note'));
    const labels=make('div',null,'asset-labels');
    labels.append(make('span',x.codePath?'源码 · 包内下载':x.codeUrl?'源码 · 上游链接':'源码 · 无下载入口','badge'+(x.codePath?' included':'')));
    labels.append(make('span',x.videoPath?'视频 · 包内播放':x.playerPath?'动画 · 离线 HTML':x.downloadUrl?'视频 · 原站可下载':(x.videoUrl||x.video&&x.postUrl)?'视频 · 在线观看':'视频 · 无观看入口','badge'+(x.videoPath||x.playerPath?' included':'')));
    e.append(labels);
    const m=make('div',null,'metrics');
    for(const [name,v] of [['赞',x.likes],['藏',x.bookmarks],['浏览',x.views]])if(v!==null)m.append(make('span',name+' '+nf.format(v)));
    if(x.githubStars!==null)m.append(make('span','GitHub 星标 '+nf.format(x.githubStars)+(x.githubStarsObservedAt?' · '+x.githubStarsObservedAt:'')));
    if(x.likes!==null&&x.likesSource)m.append(make('span',x.likesSource));
    if(x.duration)m.append(make('span',typeof x.duration==='number'?nf.format(x.duration)+' 秒':x.duration));
    if(m.childNodes.length)e.append(m);
    const act=make('div',null,'actions');
    if(previewSource(x)){const b=make('button','看效果');b.type='button';b.addEventListener('click',()=>showPreview(x,b));act.append(b)}
    if(x.workUrl&&x.workUrl!==x.postUrl&&x.workUrl!==x.videoUrl)act.append(external(x.game?'在线试玩':'作品页面',x.workUrl));
    if(x.videoPath){
      const show=make('button','播放包内视频');show.type='button';show.addEventListener('click',()=>{
        show.disabled=true;const v=make('video');v.controls=true;v.preload='metadata';v.src=x.videoPath;v.style.width='100%';v.setAttribute('aria-label',x.title+'：视频');act.after(v);
      });act.append(show,download('下载视频',x.videoPath));
    }
    if(x.playerPath){const a=make('a','打开离线动画（HTML）','local');a.href=x.playerPath;a.target='_blank';a.rel='noopener noreferrer';act.append(a)}
    if(x.downloadUrl)act.append(external('原站下载',x.downloadUrl));
    const canonical=x.postUrl;
    if(x.videoUrl)act.append(external('在线视频',x.videoUrl)); 
    if(canonical&&canonical!==x.videoUrl)act.append(external('原始出处',canonical));
    if(x.codePath)act.append(download('包内源码',x.codePath));
    if(x.codeUrl)act.append(external('上游源码',x.codeUrl));
    if(act.childNodes.length)e.append(act);
    if(x.cloneCommand){const details=make('details',null,'note-box'), top=make('summary',x.cloneVerified?'Git 克隆 · 已核验':'Git 克隆命令'), code=make('code',x.cloneCommand);details.append(top,code);if(x.cloneCommit)details.append(make('p','核验提交 '+x.cloneCommit.slice(0,12),'meta'));e.append(details)}
    if(x.prompts.length){const d=make('details',null,'note-box');d.append(make('summary','作者 Prompt／原始资料 · '+x.prompts.length+' 项'));for(const p of x.prompts){const row=make('p',null,'actions');if(p.path)row.append(download('包内：'+p.title,p.path));if(p.url)row.append(external((p.path?'原文件':'作者来源')+'：'+p.title,p.url));if(p.kind)row.append(make('span',p.kind,'meta'));d.append(row)}e.append(d)}
    const edit=make('div',null,'card-edit'), current=settings(saved.get(x.id));
    const b=make('button',current.star?'已收藏':'收藏');b.type='button';b.setAttribute('aria-pressed',String(current.star));b.setAttribute('aria-label','收藏：'+x.title);b.addEventListener('click',()=>{
      const v=!settings(saved.get(x.id)).star;patch(x.id,{star:v});b.textContent=v?'已收藏':'收藏';b.setAttribute('aria-pressed',String(v));if($('starred').checked)draw();
    });
    const l=make('label'),ck=make('input');ck.type='checkbox';ck.checked=current.seen;ck.addEventListener('change',()=>{patch(x.id,{seen:ck.checked}); if($('watched').checked)draw()});l.append(ck,document.createTextNode(' 已看'));
    const d=make('details',null,'note-box'), ds=make('summary',current.note?'我的备注 · 已记录':'我的备注'), ta=make('textarea');ta.value=current.note;ta.maxLength=4000;ta.setAttribute('aria-label','备注：'+x.title);ta.placeholder='只保存到本浏览器';
    ta.addEventListener('input',()=>{patch(x.id,{note:ta.value});ds.textContent=ta.value?'我的备注 · 已记录':'我的备注'});
    d.append(ds,ta);edit.append(b,l,d);e.append(edit);return e;
  }
  function filter(x,q){
    const {value:kind}=$('kind'), c=$('code').value,v=$('video').value;
    const hasCode=x.codePath?'local':x.codeUrl?'link':'none';
    const hasVideo=x.videoPath||x.playerPath?'local':x.videoUrl||x.downloadUrl||x.video&&x.postUrl?'link':'none';
    const current=settings(saved.get(x.id));
    return (!$('batch').value||($('batch').value==='latest'&&x.addedOn===latest))&&q.every(w=>x.search.includes(w))&&(!$('category').value||$('category').value===x.category)&&(!kind||x[kind])&&(!c||hasCode===c)&&(!v||hasVideo===v)&&(!$('starred').checked||current.star)&&(!$('watched').checked||current.seen);
  }
  function draw(){
    const q=norm($('search').value).trim().split(/\s+/).filter(Boolean);
    const order=$('sort').value;
    const filtered=rows.filter(x=>filter(x,q)).sort((a,b)=>order==='date'?dateCmp(a,b):order==='addedOn'?(b.addedOn.localeCompare(a.addedOn)||dateCmp(a,b)):order==='title'?locale.compare(a.title,b.title):((b[order]??-1)-(a[order]??-1)||(order==='likes'?(b.bookmarks??-1)-(a.bookmarks??-1):0)||dateCmp(a,b)));
    const pages=Math.max(1,Math.ceil(filtered.length/perPage));page=Math.min(page,pages-1);
    const start=page*perPage, current=filtered.slice(start,start+perPage);
    $('counts').textContent=filtered.length?'显示 '+nf.format(start+1)+'–'+nf.format(start+current.length)+' / '+nf.format(filtered.length)+' 件':'0 件';
    $('grid').replaceChildren(...(current.length?current.map(card):[make('p','没有匹配的作品。可以换关键词或清空筛选。','empty')]));
    $('pagination').replaceChildren();
    if(pages>1){
      const pre=make('button','上一页'), nex=make('button','下一页');
      pre.disabled=page===0;nex.disabled=page>=pages-1;
      const jump=n=>{page+=n;draw();$('works').focus({preventScroll:true});$('works').scrollIntoView({block:'start'})};
      pre.addEventListener('click',()=>jump(-1));nex.addEventListener('click',()=>jump(1));$('pagination').append(pre,make('span','第 '+(page+1)+' / '+pages+' 页'),nex);
    }
  }
  const reset=()=>{page=0;draw()};
  $('search').addEventListener('input',reset);
  for(const id of [...opts,'starred','watched'])$(id).addEventListener('change',reset);
  $('clear').addEventListener('click',()=>{$('search').value='';for(const id of opts)$(id).selectedIndex=0;$('starred').checked=$('watched').checked=false;reset();$('search').focus()});
  $('export').addEventListener('click',()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload(),null,2)],{type:'application/json'}));
    const a=make('a');a.href=url;a.download='fable-个人标记.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);say('已导出标记备份。');
  });
  $('import').addEventListener('click',()=>$('import-file').click());
  $('import-file').addEventListener('change',async()=>{
    const input=$('import-file'),file=input.files?.[0];input.value='';if(!file)return;
    if(file.size>2_000_000){say('标记文件太大，未导入。');return}
    try{
      const incoming=load(JSON.parse(await file.text()));
      for(const [id,v] of incoming){const old=settings(saved.get(id));saved.set(id,{star:old.star||v.star,seen:old.seen||v.seen,note:old.note||v.note})}
      say('已合并 '+incoming.size+' 件作品的个人标记。已有备注保留。');persist();reset();
    }catch{say('不是有效的 Fable 标记备份，未修改已有数据。')}
  });
  if(!storage)say('浏览器当前无法跨次保存标记；可用「导出标记」留存。');
  draw();
})();
