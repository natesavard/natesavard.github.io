const now = () => Math.floor(Date.now()/1000)
const uid = () => crypto.randomUUID().replaceAll('-','')
const query = (e,sql,...args) => e.DB.prepare(sql).bind(...args)
const reply = (message,status=200) => new Response(message,{status,headers:{'Cache-Control':'no-store'}})
const graph = 'https://graph.instagram.com/v24.0/'
const metaGraph = 'https://graph.facebook.com/v27.0/'
const origin = 'https://natesavard.com'
class Problem extends Error {
  constructor(message,status='failed'){super(message);this.status=status}
}
async function check(res,stage,unsafe=false){
  if(res.ok)return res
  const data=await res.json().catch(()=>({}))
  const reason=data.error?.errors?.[0]?.reason || data.error?.code || data.reason
  const detail=/^[\w-]{1,60}$/.test(String(reason||''))?' '+reason:''
  const retry=[429,500,502,503,504].includes(res.status)
  throw new Problem(stage+' HTTP '+res.status+detail+
    (res.status===401||reason===190||reason==='invalid_grant'?' · Reconnect account.':''),
    retry?(unsafe?'review':'queued'):'failed')
}
export async function media(e,id,kind){
  const prefix='studio/renders/'+id+'/'+kind+'/chunks/'
  const list=await e.MEDIA.list({prefix})
  if(list.truncated||!list.objects.length||list.objects.some((o,i)=>o.key!==prefix+String(i).padStart(6,'0')||!o.size))
    throw new Problem('Missing '+kind+' video chunks. Restore the render before retrying.')
  const size=list.objects.reduce((n,o)=>n+o.size,0)
  async function* parts(start,end){
    let pos=0
    for(const o of list.objects){
      const offset=Math.max(0,start-pos),length=Math.min(o.size,end-pos)-offset
      pos+=o.size
      if(length<=0)continue
      const item=await e.MEDIA.get(o.key,{range:{offset,length}})
      if(!item)throw new Problem('Stored media unavailable.')
      yield* item.body
    }
  }
  async function read(start,end){
    const buf=new Uint8Array(end-start)
    let n=0
    for await(const block of parts(start,end)){buf.set(block,n);n+=block.length}
    if(n!==buf.length)throw new Problem('Incomplete video.')
    return buf
  }
  return {size,read,parts}
}
// Old failure callbacks erased the database keys. Check MP4 boundaries before restoring them.
export async function validate(file){
  let pos=0,seen=new Set()
  for(let i=0;i<16 && pos+8<=file.size;i++){
    const head=await file.read(pos,Math.min(pos+16,file.size))
    const view=new DataView(head.buffer)
    let length=view.getUint32(0)
    if(length===1 && head.length===16)length=Number(view.getBigUint64(8))
    if(length<8)break
    seen.add(String.fromCharCode(...head.slice(4,8)))
    pos+=length
  }
  if(pos!==file.size||!['ftyp','moov','mdat'].every(t=>seen.has(t)))throw new Problem('Incomplete MP4. Retry stopped.')
}
export async function retry(r,e,id,p){
  if(r.method!=='POST'||r.headers.get('origin')!==new URL(r.url).origin)return reply('Invalid request',403)
  const release=await query(e,'SELECT * FROM studio_releases WHERE id=?',id).first()
  if(!release)return reply('Unknown release',404)
  const post=await query(e,'SELECT * FROM studio_posts WHERE release_id=? AND platform=?',id,p).first()
  const legacy=!post&&['failed','rendered'].includes(release.state)&&p==='youtube'&&release.destinations==='["render"]'
  if(!legacy&&(!post||post.remote_id||!['failed','review'].includes(post.status)))return reply('Already active or unavailable',409)
  try{
    await validate(await media(e,id,p==='youtube'?'landscape':'portrait'))
    if(legacy){
      let portrait=null
      try{await validate(await media(e,id,'portrait'));portrait='studio/renders/'+id+'/portrait'}catch{/* Landscape alone is sufficient for YouTube. */}
      await e.DB.batch([
        query(e,"INSERT OR IGNORE INTO studio_posts(release_id,platform,status) VALUES(?,?,'queued')",id,p),
        query(e,"UPDATE studio_releases SET state='rendered',progress=100,message='Recovered',landscape_key=?,portrait_key=? WHERE id=? AND state IN ('failed','rendered')",'studio/renders/'+id+'/landscape',portrait,id)
      ])
    }else{
      await query(e,"UPDATE studio_posts SET status='queued',attempts=0,due=0,message='',session=CASE WHEN status='review' OR platform='instagram' THEN NULL ELSE session END WHERE release_id=? AND platform=? AND status IN ('failed','review') AND remote_id IS NULL",id,p).run()
    }
    return reply('Queued',202)
  }catch(err){return reply(err instanceof Problem?err.message:'Storage check failed',409)}
}
export async function reel(r,e,key){
  const job=await query(e,"SELECT release_id FROM studio_posts WHERE ticket=? AND expiry>? AND platform='instagram' AND status IN ('working','queued')",key,now()).first()
  if(!job||!['GET','HEAD'].includes(r.method))return reply('Unavailable',404)
  const f=await media(e,job.release_id,'portrait')
  const range=r.headers.get('range'),m=range?.match(/^bytes=(\d+)-(\d*)$/)
  const start=m?Number(m[1]):0,end=m?.[2]?Math.min(Number(m[2])+1,f.size):f.size
  if((range&&!m)||start>=end)return reply('Range',416)
  const headers={'Content-Type':'video/mp4','Cache-Control':'private, no-store','Accept-Ranges':'bytes','Content-Length':String(end-start)}
  if(m)headers['Content-Range']='bytes '+start+'-'+(end-1)+'/'+f.size
  const it=f.parts(start,end)
  const body=new ReadableStream({async pull(c){const x=await it.next();if(x.done)c.close();else c.enqueue(x.value)},cancel(){return it.return()}})
  return new Response(r.method==='HEAD'?null:body,{status:m?206:200,headers})
}
async function youtube(e,j,save,auth){
  const token=await (await check(await auth.youtube(e),'Google token refresh')).json()
  if(!token.access_token)throw new Problem('Reconnect YouTube.')
  const headers={Authorization:'Bearer '+token.access_token}
  const f=await media(e,j.release_id,'landscape')
  let session=j.session?await auth.decrypt(j.session,e):null
  let offset=0
  async function put(range,body){
    return fetch(session,{method:'PUT',redirect:'manual',headers:{...headers,'Content-Type':'video/mp4','Content-Range':'bytes '+range+'/'+f.size},body})
  }
  async function accepted(res){
    if(res.status===308){
      const range=res.headers.get('range')
      offset=range?Number(range.split('-')[1])+1:0
      if(!Number.isSafeInteger(offset)||offset>=f.size)throw new Problem('Verify upload in YouTube Studio.','review')
      return false
    }
    if([404,410].includes(res.status))throw new Problem('Upload session expired. Check YouTube Studio.','review')
    await check(res,'YouTube upload')
    const result=await res.json()
    if(!result.id)throw new Problem('Missing YouTube receipt.','review')
    await save('published','Uploaded',String(result.id))
    return true
  }
  if(!session){
    const res=await check(await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',{
      method:'POST',headers:{...headers,'Content-Type':'application/json','X-Upload-Content-Type':'video/mp4','X-Upload-Content-Length':String(f.size)},
      body:JSON.stringify({snippet:{title:j.title,description:j.description,categoryId:'10'},status:{privacyStatus:j.visibility}})
    }),'YouTube initialization')
    session=res.headers.get('location')
    if(!session||!/^https:\/\/(?:[a-z0-9-]+\.)*googleapis\.com\//i.test(session))throw new Problem('Invalid upload session.')
    await save('working','Uploading',null,await auth.encrypt(session,e))
  }else if(await accepted(await put('*',new Uint8Array())))return
  for(let i=0;i<5;i++){
    const end=Math.min(f.size,offset+8388608),prev=offset
    if(await accepted(await put(offset+'-'+(end-1),await f.read(offset,end))))return
    if(offset<=prev)throw new Problem('YouTube transfer stalled','queued')
  }
  await save('queued','Uploaded '+Math.floor(100*offset/f.size)+'%',null,null,1,true)
}
export async function instagramLogin(r,e,auth){
  if(!e.META_APP_ID||!e.META_CONFIG_ID||!e.META_APP_SECRET||!e.OAUTH_ENCRYPTION_KEY)return reply('Instagram app setup required.',503)
  const url=new URL(r.url),redirect_uri=origin+'/upload/oauth/instagram/callback'
  if(url.pathname==='/upload/connect/instagram'){
    const state='ig-'+uid()
    await query(e,"INSERT INTO studio_oauth_states VALUES(?, 'instagram', datetime('now','+10 minutes'), datetime('now'))",state).run()
    return new Response(null,{status:302,headers:{Location:'https://www.facebook.com/dialog/oauth?'+new URLSearchParams({client_id:e.META_APP_ID,config_id:e.META_CONFIG_ID,redirect_uri,response_type:'code',state}),'Set-Cookie':'ig_state='+state+'; Path=/upload; Secure; HttpOnly; SameSite=Lax; Max-Age=600'}})
  }
  const state=url.searchParams.get('state'),code=url.searchParams.get('code')
  if(!code||!state?.startsWith('ig-')||!r.headers.get('cookie')?.split('; ').includes('ig_state='+state)||!(await query(e,"DELETE FROM studio_oauth_states WHERE state=? AND verifier='instagram' AND expires_at>datetime('now') RETURNING state",state).first()))return reply('Restart Instagram connection.',400)
  const exchange=await fetch(metaGraph+'oauth/access_token?'+new URLSearchParams({client_id:e.META_APP_ID,client_secret:e.META_APP_SECRET,code,redirect_uri}))
  const token=await exchange.json().catch(()=>({}))
  if(!exchange.ok||!token.access_token)return reply('Meta could not complete the account connection. Try connecting again.',400)
  const headers={Authorization:'Bearer '+token.access_token}
  const [businessResponse,accountsResponse]=await Promise.all([
    fetch(metaGraph+'me?fields=client_business_id',{headers}),
    fetch(metaGraph+'me/assigned_instagram_accounts?fields=id,username',{headers})
  ])
  const business=await businessResponse.json().catch(()=>({}))
  const accounts=await accountsResponse.json().catch(()=>({}))
  if(!businessResponse.ok||!accountsResponse.ok||!business.client_business_id||!Array.isArray(accounts.data))return reply('Meta could not verify the selected Instagram account. Check the app permissions and try again.',400)
  if(accounts.data.length!==1||accounts.paging?.next)return reply('Select exactly one Instagram account when connecting the studio, then try again.',409)
  const account=accounts.data[0]
  if(!account.id||!account.username)return reply('Meta did not return a usable Instagram account.',400)
  const expiresAt=Number(token.expires_in)>0?now()+Number(token.expires_in):null
  const value=await auth.encrypt(JSON.stringify({user:String(account.id),name:account.username,token:token.access_token,kind:'unified',business:String(business.client_business_id),config:e.META_CONFIG_ID,expiresAt}),e)
  await query(e,"INSERT OR REPLACE INTO studio_connections VALUES('instagram',?,datetime('now'))",value).run()
  return Response.redirect(origin+'/upload',302)
}
async function instagram(e,j,save,auth){
  const row=await query(e,"SELECT * FROM studio_connections WHERE provider='instagram'").first()
  if(!row)throw new Problem('Connect Instagram.')
  const account=JSON.parse(await auth.decrypt(row.encrypted_refresh_token,e))
  if(account.user!==j.account)throw new Problem('Reconnect the original Instagram account.')
  if(account.kind==='unified'&&account.expiresAt&&account.expiresAt<=now()+86400)throw new Problem('Instagram authorization is expiring or expired. Reconnect Instagram.')
  if(account.kind!=='unified'&&Date.now()-Date.parse(row.updated_at.replace(' ','T')+'Z')>30*86400000){
    const refresh=await check(await fetch('https://graph.instagram.com/refresh_access_token?'+new URLSearchParams({grant_type:'ig_refresh_token',access_token:account.token})),'Instagram refresh')
    account.token=(await refresh.json()).access_token
    if(!account.token)throw new Problem('Reconnect Instagram.')
    await query(e,"UPDATE studio_connections SET encrypted_refresh_token=?,updated_at=datetime('now') WHERE provider='instagram' AND encrypted_refresh_token=?",await auth.encrypt(JSON.stringify(account),e),row.encrypted_refresh_token).run()
  }
  const call=async(path,body,unsafe=false)=>{
    const response=await fetch((account.kind==='unified'?metaGraph:graph)+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+account.token},body:body?new URLSearchParams(body):undefined})
    return (await check(response,'Instagram '+path.split('/').pop(),unsafe)).json()
  }
  if(!j.session){
    const ticket=uid()+uid()
    await query(e,'UPDATE studio_posts SET ticket=?,expiry=? WHERE lease=?',ticket,now()+3600,j.lease).run()
    const result=await call(account.user+'/media',{media_type:'REELS',video_url:origin+'/upload/reel/'+ticket,caption:j.caption,share_to_feed:String(!!j.feed)})
    if(!result.id)throw new Problem('Instagram did not accept the Reel.')
    return save('queued','Processing Reel',null,result.id,60,true)
  }
  const result=await call(j.session+'?fields=status_code')
  if(result.status_code==='PUBLISHED')throw new Problem('Instagram already published. Verify the Reel.','review')
  if(result.status_code==='IN_PROGRESS'&&j.expiry>now())return save('queued','Processing Reel',null,null,60,true)
  if(result.status_code!=='FINISHED')throw new Problem('Instagram processing '+result.status_code+'. Check video length and format.')
  await save('sending','Confirming publication')
  try{
    const receipt=await call(account.user+'/media_publish',{creation_id:j.session},true)
    if(!receipt.id)throw new Error()
    await save('published','Published',String(receipt.id))
  }catch(err){throw err instanceof Problem?err:new Problem('Check Instagram before retrying.','review')}
}
export async function tick(e,p,auth){
  const lease=uid(),t=now()
  await query(e,"UPDATE studio_posts SET status='review',message='Check Instagram before retrying.',lease=NULL WHERE platform=? AND status='sending' AND due<?",p,t).run()
  const post=await query(e,`UPDATE studio_posts SET status='working',lease=?,due=?
    WHERE platform=? AND release_id=(SELECT release_id FROM studio_posts WHERE platform=? AND status IN ('queued','working') AND due<=? AND remote_id IS NULL ORDER BY due,rowid LIMIT 1) RETURNING *`,lease,t+900,p,p,t).first()
  if(!post)return
  async function save(status,message,id=null,session=null,delay=0,progress=false){
    const active=['working','sending'].includes(status)
    const result=await query(e,`UPDATE studio_posts SET status=?,message=?,remote_id=?,session=CASE WHEN ?='published' THEN NULL ELSE coalesce(?,session) END,
      due=?,lease=?,attempts=?,ticket=CASE WHEN ? IN ('published','failed','review') THEN NULL ELSE ticket END WHERE lease=?`,
      status,message,id,status,session,now()+(active?900:delay),active?lease:null,progress?0:post.attempts+(status==='queued'?1:0),status,lease).run()
    if(!result.meta.changes)throw new Error('Lost claim')
  }
  try{
    const release=await query(e,'SELECT title,description,visibility FROM studio_releases WHERE id=?',post.release_id).first()
    await (p==='youtube'?youtube:instagram)(e,{...post,...release},save,auth)
  }catch(err){
    const reason=err instanceof Problem?err.message:'Connection or storage error'
    let status=err.status||'queued'
    if(status==='queued'&&post.attempts>=4)status='failed'
    await save(status,reason+(status==='queued'?' · Automatic retry '+(post.attempts+1)+'/4':''),null,null,60*2**post.attempts)
  }
}
