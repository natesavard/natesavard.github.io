(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const kinds = { all:'All files', theory:'Speculation', research:'Research', fiction:'Fiction / lore', 'field-note':'Field notes' };
  const notices = {
    theory:'Personal theory or opinion. Claims in this entry are not presented as verified evidence.',
    research:'Research notes. Check the linked sources and distinguish evidence from interpretation.',
    fiction:'Original fictional lore from the SUBLEVEL creative universe. This is not a real-world report.',
    'field-note':'Personal observations and notes. They are not independently verified.'
  };
  const el = (tag, cls, text) => { const n=document.createElement(tag); if(cls)n.className=cls; if(text!==undefined)n.textContent=text; return n; };
  const cleanTags = p => Array.isArray(p.tags) ? p.tags.filter(t=>typeof t==='string'&&t.trim()).map(t=>t.trim()).slice(0,30) : [];
  const kind = p => Object.hasOwn(notices,p.kind) ? p.kind : 'field-note';
  const fileCode = p => 'SL-' + (String(p.id).match(/^sl-(a\d+)-/i)?.[1] || String(p.id).replace(/[^a-z0-9]/gi,'').slice(0,8)).toUpperCase();
  const fileHash = p => '#file=' + encodeURIComponent(p.id);
  const local = value => { try{if(typeof value!=='string'||!value.trim())return ''; const u=new URL(value,location.origin); return u.origin===location.origin&&['http:','https:'].includes(u.protocol)?u.pathname+u.search:'';}catch{return '';} };
  const youtube = value => { try{const u=new URL(value);if(u.protocol!=='https:')return '';let id='';if(u.hostname==='youtu.be')id=u.pathname.split('/')[1];else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(u.hostname))id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)$/)?.[1];return /^[\w-]{11}$/.test(id||'')?'https://www.youtube-nocookie.com/embed/'+id:'';}catch{return '';} };
  let records=[], byId=new Map(), selectedKind='all', selectedTag='', query='', loaded=false, returnHash='#archive';
  let discovered=new Set();
  try{const a=JSON.parse(localStorage.getItem('ns-sublevel-discovered')||'[]');if(Array.isArray(a))discovered=new Set(a.filter(v=>typeof v==='string'));}catch{}
  const visible = p => !p.unlisted || discovered.has(p.id);
  const sorted = ps => [...ps].sort((a,b)=>Number(!!b.featured)-Number(!!a.featured)||String(b.date||'').localeCompare(String(a.date||'')));
  const references = p => [...new Set(Array.isArray(p.relatedIds)?p.relatedIds:[])].map(id=>byId.get(id)).filter(q=>q&&q.id!==p.id);
  function filterButton(label,pressed,onclick,cls='filter'){const b=el('button',cls,label);b.type='button';b.setAttribute('aria-pressed',String(pressed));b.addEventListener('click',onclick);return b;}
  function renderControls(){
    $('filters').replaceChildren(...Object.entries(kinds).map(([value,label])=>filterButton(label,selectedKind===value,()=>{selectedKind=value;selectedTag='';render();})));
    const tags=[...new Set(records.filter(visible).filter(p=>selectedKind==='all'||kind(p)===selectedKind).flatMap(cleanTags))].sort((a,b)=>a.localeCompare(b));
    const bar=$('tags');bar.hidden=!tags.length;bar.replaceChildren(...tags.map(t=>filterButton('#'+t,selectedTag===t,()=>{selectedTag=selectedTag===t?'':t;render();},'tag-button')));
  }
  function card(p){
    const a=el('a','file'+(p.featured?' featured':''));a.href=fileHash(p);
    const cover=el('div','file-cover');const img=local(p.image)||'/sublevel/hero.webp';
    if(img){const i=el('img');i.src=img;i.alt='';i.loading='lazy';i.addEventListener('error',()=>{if(i.getAttribute('src')!=='/sublevel/hero.webp')i.src='/sublevel/hero.webp';else i.remove();});cover.append(i);}
    cover.append(el('span','file-mark',p.unlisted?'DISCOVERED FILE':fileCode(p)));
    const body=el('div','file-body'),meta=el('div','file-meta');meta.append(el('span','kind '+kind(p),kinds[kind(p)]),el('span','',String(p.date||'').slice(0,10)));
    body.append(meta,el('h3','',p.title));
    if(typeof p.summary==='string'&&p.summary.trim())body.append(el('p','file-desc',p.summary));
    const tags=el('div','file-tags');cleanTags(p).forEach(t=>tags.append(el('span','','#'+t)));if(tags.childNodes.length)body.append(tags);
    const bottom=el('div','open-file');bottom.append(el('span','','Open dossier'),el('span','','↗'));body.append(bottom);a.append(cover,body);return a;
  }
  function render(){
    if(!loaded)return;renderControls();
    const matching=sorted(records.filter(visible).filter(p=>(selectedKind==='all'||kind(p)===selectedKind)&&(!selectedTag||cleanTags(p).includes(selectedTag))&&(!query||[p.title,p.summary,p.body,fileCode(p),...cleanTags(p)].some(x=>String(x||'').toLowerCase().includes(query)))));
    $('count').textContent=matching.length+' / '+records.filter(visible).length+' indexed files';
    $('files').replaceChildren(...matching.map(card));
    $('archive-status').textContent=matching.length?'':(records.length?'No files match these filters.':'No files have been published yet.');
    renderNetwork();
  }
  function node(p,hidden=false){if(hidden){const n=el('div','node restricted');n.append(el('span','','⟐'),el('strong','','Unlisted reference'));return n;}const n=el('a','node');n.href=fileHash(p);n.append(el('span','',fileCode(p)),el('strong','',p.title));return n;}
  function renderNetwork(){
    const holder=$('network');holder.replaceChildren();
    const links=new Set();
    sorted(records.filter(visible)).forEach(p=>references(p).forEach(q=>{
      const key=[p.id,q.id].sort().join('|');if(links.has(key))return;links.add(key);
      const row=el('div','connection-row');const line=el('div','network-line');line.setAttribute('aria-hidden','true');row.append(node(p),line,node(q,!visible(q)));holder.append(row);
    }));
    if(!holder.childNodes.length)holder.append(el('p','status','New cross-references appear here as the archive expands.'));
  }
  function inline(parent,text){
    const regex=/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*/g;
    let end=0;for(const m of text.matchAll(regex)){parent.append(document.createTextNode(text.slice(end,m.index)));if(m[1]){const a=el('a','',m[1]);a.href=m[2];a.target='_blank';a.rel='noopener noreferrer';parent.append(a);}else parent.append(el('strong','',m[3]));end=m.index+m[0].length;}parent.append(document.createTextNode(text.slice(end)));
  }
  function bodyContent(text){const writing=el('div','writing');String(text||'').replace(/\r\n?/g,'\n').split(/\n\s*\n/).forEach(b=>{if(!b.trim())return;const p=el('p');inline(p,b);writing.append(p);});return writing;}
  function openFile(id){
    const d=$('dossier'),host=$('dossier-content'),p=byId.get(id);host.replaceChildren();
    if(!p){$('dossier-code').textContent='FILE UNAVAILABLE';const h=el('h2','dossier-heading','File unavailable');h.id='dossier-title';host.append(h,el('p','status','This file does not exist or is no longer published.'));}
    else{
      if(p.unlisted&&!discovered.has(p.id)){discovered.add(p.id);try{localStorage.setItem('ns-sublevel-discovered',JSON.stringify([...discovered]));}catch{}render();}
      $('dossier-code').textContent=fileCode(p);
      const meta=el('div','dossier-classification');meta.append(el('span','stamp '+kind(p),kinds[kind(p)]),el('span','',String(p.date||'').slice(0,10)),el('span','',p.unlisted?'Unlisted • discovered':'Archive record'));
      const h=el('h2','dossier-heading',p.title);h.id='dossier-title';
      host.append(meta,h,el('p','dossier-notice',notices[kind(p)]));
      const image=local(p.image);if(image){const i=el('img','dossier-image');i.src=image;i.alt='';i.addEventListener('error',()=>i.remove());host.append(i);}
      host.append(bodyContent(p.body));
      const y=youtube(p.youtube),v=local(p.video);if(y){const frame=el('iframe','dossier-media');frame.src=y;frame.title='Video for '+p.title;frame.allowFullscreen=true;frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';host.append(frame);}else if(v){const player=el('video','dossier-media');player.src=v;player.controls=true;player.playsInline=true;player.preload='metadata';host.append(player);}
      const tags=el('div','file-tags');cleanTags(p).forEach(t=>tags.append(el('span','','#'+t)));if(tags.childNodes.length)host.append(tags);
      const related=references(p);
      if(related.length){const refs=el('div','references');refs.append(el('h3','','Cross-referenced files'));related.forEach(q=>{const a=node(q);if(q.unlisted&&!visible(q)){a.querySelector('strong').textContent='⟐ Open unlisted dossier';}refs.append(a);});refs.append(el('p','reference-hint','Follow the linked files to explore deeper into the archive.'));host.append(refs);}
    }
    if(!d.open)d.showModal();document.body.classList.add('dossier-open');d.scrollTop=0;$('close-file').focus();
  }
  function route(){
    if(!loaded)return;
    if(location.hash.startsWith('#file=')){try{openFile(decodeURIComponent(location.hash.slice(6)));}catch{openFile('');}}
    else{if($('dossier').open)$('dossier').close();document.body.classList.remove('dossier-open');if(location.hash==='#archive'||location.hash==='#connections')returnHash=location.hash;}
  }
  function close(){if(location.hash.startsWith('#file='))location.hash=returnHash;else{$('dossier').close();document.body.classList.remove('dossier-open');}}
  $('search').addEventListener('input',e=>{query=e.target.value.trim().toLowerCase();render();});
  $('close-file').addEventListener('click',close);
  $('dossier').addEventListener('cancel',e=>{e.preventDefault();close();});
  $('dossier').addEventListener('click',e=>{if(e.target===$('dossier'))close();});
  window.addEventListener('hashchange',route);
  (async()=>{
    try{const r=await fetch('/journal-feed.json',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const feed=await r.json();if(!Array.isArray(feed))throw Error('Invalid archive');records=feed.filter(p=>p&&typeof p.id==='string'&&p.collection==='sublevel'&&p.published!==false&&typeof p.title==='string'&&p.title.trim());byId=new Map(records.map(p=>[p.id,p]));loaded=true;render();route();}
    catch(e){$('archive-status').textContent='The archive is temporarily unavailable. Reload to try again.';$('count').textContent='Archive offline';console.error(e);}
  })();
})();
