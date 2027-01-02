export const controls = `<fieldset style="border:1px solid #596482;border-radius:10px">
<legend>Publish after rendering</legend>
<label><input style="width:auto" id="yt" type="checkbox" checked> YouTube</label>
<label><input style="width:auto" id="ig" type="checkbox" disabled> Instagram Reel</label>
<div hidden id="igOptions"><textarea id="caption" maxlength="2200" placeholder="Instagram caption and hashtags · defaults to title"></textarea>
<label><input id="feed" type="checkbox" style="width:auto"> Also show in Instagram feed</label>
<p>Instagram uses your account visibility. YouTube privacy applies only to YouTube.</p></div>
<p class="muted">Clear both to render only.</p></fieldset>`
export const live = `
let instagramId=''
$('ig').onchange=()=>{$('igOptions').hidden=!$('ig').checked}
function destinations(){
  const ig=$('ig').checked,yt=$('yt').checked
  if(ig&&!instagramId)throw Error('Connect Instagram first.')
  if(ig&&!confirm('Publish the selected masters as Reels to '+$('ig').parentElement.textContent.trim()+'?'))throw Error('Cancelled')
  return {ig,yt,account:instagramId,feed:$('feed').checked,caption:$('caption').value,visibility:$('visibility').value,visual_id:$('visual').value}
}
async function refresh(){
 const res=await api('status')
 if(!res.ok){$('accounts').textContent='Status unavailable · refresh or sign in again.';return}
 const x=await res.json(),selectedVisual=$('visual').value
 visuals=x.visuals
 $('visual').replaceChildren(...(visuals.length?visuals.map(v=>new Option(v.name,v.id)):[new Option('Upload a visual first','')]))
 if(visuals.some(v=>v.id===selectedVisual))$('visual').value=selectedVisual
 if(instagramId!==x.igId){$('ig').checked=false;$('ig').onchange()}
 instagramId=x.igId
 $('ig').disabled=!instagramId
 $('ig').parentElement.lastChild.textContent=' Instagram Reel'+(instagramId?' @'+x.igName:'')
 $('accounts').textContent=(x.youtube?'YouTube linked':'Connect YouTube')+' · '+(instagramId?'Instagram @'+x.igName:'Instagram disconnected')
 $('jobs').replaceChildren()
 for(const r of x.releases){
   const box=document.createElement('div')
   box.className='job'
   const add=(tag,label)=>{const n=document.createElement(tag);n.textContent=label;box.append(n);return n}
   add('b',r.title)
   const cancelled=r.state==='failed' && r.message==='Cancelled before rendering; not sent to publishing.'
   add('div',cancelled?'Cancelled before rendering · not sent to publishing':r.state==='queued'?'Server received the file · waiting for the renderer to start': 'Render · '+r.state+' '+r.progress+'% · '+r.message).className='muted'
   add('div','Received: '+new Date(r.created_at).toLocaleString()+(r.renderer_claimed_at?' · Renderer started: '+new Date(r.renderer_claimed_at).toLocaleString():'')).className='muted'
   if(r.state==='queued'){
     add('button','Cancel pending release').onclick=async ev=>{
       if(!confirm('Cancel “'+r.title+'” before rendering and publishing?'))return
       ev.target.disabled=true
       try{const response=await api('cancel/'+r.id,{method:'POST',body:'{}'});if(!response.ok)alert(await response.text());await refresh()}catch{alert('Could not confirm cancellation. Refresh status.')}
     }
   }
   const posts=x.posts.filter(p=>p.release_id===r.id)
   if(!posts.length&&['rendered','failed'].includes(r.state)&&r.destinations==='["render"]')posts.push({platform:'youtube',status:'review',message:'Legacy failure · check saved files on retry'})
   for(const p of posts){
     if(cancelled)continue
     const label=p.platform==='youtube'?'YouTube':'Instagram'
     add('p',label+' · '+p.status+' · '+p.message)
     if(p.remote_id){
       const a=add(p.platform==='youtube'?'a':'span',label+' ID '+p.remote_id)
       if(p.platform==='youtube')a.href='https://youtu.be/'+encodeURIComponent(p.remote_id)
     }else if(['failed','review'].includes(p.status)){
       add('button','Retry '+label+' Upload').onclick=async ev=>{
         if(!confirm('Check '+label+' for an existing post first. Retry “'+r.title+'” on '+label+(p.platform==='youtube'?' ('+r.visibility+')':'')+' only if it is missing?'))return
         ev.target.disabled=true
         try{const response=await api('retry/'+r.id+'/'+p.platform,{method:'POST'});if(!response.ok)alert(await response.text());await refresh()}catch{alert('Refresh status before trying again.')}
       }
     }
   }
   $('jobs').append(box)
 }
 if(!x.releases.length)$('jobs').textContent='No releases queued.'
}
`
