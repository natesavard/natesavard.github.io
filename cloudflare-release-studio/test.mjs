import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import studio from './src/oauth-worker.js'
import raw from './src/worker.js'
import {tick,validate,media,instagramLogin} from './src/publish.js'
const db=new DatabaseSync(':memory:')
for(const f of ['schema.sql','publishing.sql','publishing.sql'])db.exec(readFileSync(f,'utf8'))
const DB={prepare(sql){
  const q=db.prepare(sql)
  let args=[]
  return {bind(...a){args=a;return this},first:async()=>q.get(...args),run:async()=>({meta:q.run(...args)}),all:async()=>({results:q.all(...args)})}
},batch:async qs=>Promise.all(qs.map(q=>q.run()))}
const bytes=Buffer.from('0000000866747970000000086d6f6f76000000086d646174','hex')
const e={DB,STUDIO_USER:'test',STUDIO_PASSWORD:'local',RELEASE_STUDIO_RUNNER_TOKEN:'test',MEDIA:{
  list:async({prefix})=>({objects:[{key:prefix+'000000',size:bytes.length}]}),
  get:async(k,opt)=>opt?new Response(bytes.subarray(opt.range.offset,opt.range.offset+opt.range.length)):Response.json({filename:'a.wav'})
}}
const origin='https://natesavard.com'
const request=(path,data,headers={})=>new Request(origin+'/upload'+path,{method:data?'POST':'GET',headers:{origin,'content-type':'application/json',Authorization:'Basic '+btoa('test:local'),...headers},body:data?JSON.stringify(data):undefined})
const html=await (await studio.fetch(request(''),e)).text()
assert.match(html,/Instagram Reel/)
new Function(html.split('<script>')[1].split('</script>')[0])
assert.equal((await studio.fetch(new Request(origin+'/upload/api/status'),e)).status,401)
const call=(path,data,headers)=>raw.fetch(request('/api/'+path,data,headers),e,async()=>({user:'123',name:'test'}))
const finish='uploads/'+'b'.repeat(32)+'/finish'
const visual_id=(await (await call(finish,{kind:'visual'})).json()).id
const {id}=await (await call(finish,{kind:'release',visual_id,title:'test',ig:true,account:'123',feed:true})).json()
const repeated=await call(finish,{kind:'release',visual_id,title:'test',ig:true,account:'123',feed:true})
assert.equal(repeated.status,200)
assert.equal((await repeated.json()).id,id)
assert.equal(db.prepare('select count(*) n from studio_releases').get().n,1)
assert.equal(db.prepare('select count(*) n from studio_posts').get().n,2)
const runner={Authorization:'Bearer test'}
db.prepare("insert into studio_releases(id,title,source_key,visual_id,destinations,state,created_at,updated_at) values(?,?,?,?,?,'queued',?,?)").run('d'.repeat(32),'legacy queued','legacy source',visual_id,'[\"render\"]','2000-01-01','2000-01-01')
assert.equal((await (await call('runner/jobs/next',null,runner)).json()).job,false)
const job=await (await call('runner/jobs/next',null,{...runner,'X-Studio-Renderer':'2'})).json()
assert.equal(job.id,id)
assert.equal(db.prepare('select state from studio_releases where id=?').get('d'.repeat(32)).state,'queued')
const postState=id=>db.prepare('select state from studio_releases where id=?').get(id).state
const status='runner/releases/'+id+'/status'
const originalList=e.MEDIA.list
e.MEDIA.list=async()=>({objects:[]})
assert.equal((await call(status,{state:'rendered'},runner)).status,409)
assert.equal(postState(id),'rendering')
e.MEDIA.list=originalList
assert.equal((await call(status,{state:'rendered'},runner)).status,200)
await call(status,{state:'failed'},runner)
assert.equal((await (await call('status')).json()).releases[0].state,'rendered')
const post=p=>db.prepare('select * from studio_posts where platform=?').get(p)
const auth={youtube:async()=>Response.json({access_token:'fake'}),decrypt:async v=>v==='ig'?JSON.stringify({user:'123',token:'fake'}):v,encrypt:async v=>v}
let calls=0
globalThis.fetch=async(url,o)=>{
 calls++
 if(calls===1)return new Response(null,{headers:{location:'https://www.googleapis.com/session'}})
 if(calls===2)return new Response(null,{status:502})
 if(calls===3){assert.equal(o.headers['Content-Range'],'bytes */24');return new Response(null,{status:308,headers:{Range:'bytes=0-7'}})}
 assert.equal(o.headers['Content-Range'],'bytes 8-23/24')
 return Response.json({id:'receipt'})
}
await tick(e,'youtube',auth)
assert.equal(post('youtube').attempts,1)
db.exec("update studio_posts set due=0")
await tick(e,'youtube',auth)
assert.equal(post('youtube').remote_id,'receipt')
assert.equal((await call('retry/'+id+'/youtube',{})).status,409)
await tick(e,'youtube',auth)
assert.equal(calls,4)
db.exec("insert into studio_connections values('instagram','ig',datetime('now'))")
globalThis.fetch=async(url,o)=>{
 if(url.endsWith('/media')){
   assert.equal(o.body.get('share_to_feed'),'true')
   const data=await studio.fetch(new Request(o.body.get('video_url'),{headers:{Range:'bytes=8-15'}}),e)
   assert.equal(data.status,206)
   assert.deepEqual(Buffer.from(await data.arrayBuffer()),bytes.subarray(8,16))
   return Response.json({id:'container'})
 }
 if(url.includes('status_code'))return Response.json({status_code:'FINISHED'})
 return Response.json({id:'insta'})
}
await tick(e,'instagram',auth)
assert.equal(post('instagram').session,'container')
db.exec("update studio_posts set due=0")
await tick(e,'instagram',auth)
assert.equal(post('instagram').remote_id,'insta')
assert.equal(post('instagram').ticket,null)
const old=(await (await call('uploads/'+'c'.repeat(32)+'/finish',{kind:'release',visual_id,yt:false})).json()).id
db.prepare("update studio_releases set state='failed',destinations='[\"render\"]' where id=?").run(old)
assert.equal((await call('retry/'+old+'/youtube',{})).status,202)
assert.equal((await call('retry/'+old+'/youtube',{})).status,409)
await assert.rejects(validate({...await media(e,id,'portrait'),size:23}))
console.log('PASS UI syntax, auth, migration, render, independent queues, 502 resume, ranged Reel, receipts, legacy recovery, duplicates, truncated video')
db.exec("update studio_posts set status='queued',remote_id=NULL,session='c',due=0 where platform='instagram'")
globalThis.fetch=async url=>url.includes('status_code')?Response.json({status_code:'FINISHED'}):new Response(null,{status:502})
await tick(e,'instagram',auth)
assert.equal(post('instagram').status,'review')
await tick(e,'youtube',{...auth,youtube:async()=>Response.json({reason:'invalid_grant'},{status:400})})
assert.match(db.prepare("select message from studio_posts where release_id=?").get(old).message,/Reconnect/)
console.log('PASS uncertain Instagram receipt and Google invalid_grant')

const metaEnv={...e,META_APP_ID:'12345',META_CONFIG_ID:'67890',META_APP_SECRET:'test-secret',OAUTH_ENCRYPTION_KEY:'test-key'}
const metaStart=await instagramLogin(new Request(origin+'/upload/connect/instagram'),metaEnv,auth)
const loginUrl=new URL(metaStart.headers.get('location'))
assert.equal(loginUrl.hostname,'www.facebook.com')
assert.equal(loginUrl.searchParams.get('config_id'),'67890')
const metaState=loginUrl.searchParams.get('state')
const metaCookie=metaStart.headers.get('set-cookie').split(';')[0]
let seen=[]
globalThis.fetch=async(url,options={})=>{
  url=String(url);seen.push(url)
  if(url.includes('oauth/access_token'))return Response.json({access_token:'test-meta-token',expires_in:5184000})
  assert.equal(options.headers.Authorization,'Bearer test-meta-token')
  if(url.includes('assigned_instagram_accounts'))return Response.json({data:[{id:'987',username:'test-user'}]})
  if(url.includes('client_business_id'))return Response.json({client_business_id:'654'})
  throw Error('Unexpected Meta API call')
}
const invalid=await instagramLogin(new Request(origin+'/upload/oauth/instagram/callback?code=test&state='+metaState),metaEnv,auth)
assert.equal(invalid.status,400)
const callback=await instagramLogin(new Request(origin+'/upload/oauth/instagram/callback?code=test&state='+metaState,{headers:{cookie:metaCookie}}),metaEnv,auth)
assert.equal(callback.status,302)
const linked=JSON.parse(db.prepare("select encrypted_refresh_token from studio_connections where provider='instagram'").get().encrypted_refresh_token)
assert.equal(linked.kind,'unified')
assert.equal(linked.user,'987')
assert.equal(linked.business,'654')
assert.equal(linked.config,'67890')
assert.ok(linked.expiresAt>Math.floor(Date.now()/1000))
assert.equal(seen.length,3)
assert.equal((await instagramLogin(new Request(origin+'/upload/oauth/instagram/callback?code=test&state='+metaState,{headers:{cookie:metaCookie}}),metaEnv,auth)).status,400)
db.prepare("update studio_posts set status='queued',remote_id=NULL,session=NULL,due=0,account=? where release_id=? and platform='instagram'").run('987',id)
globalThis.fetch=async(url,options={})=>{
  url=String(url)
  assert.ok(url.startsWith('https://graph.facebook.com/v27.0/'))
  assert.equal(options.headers.Authorization,'Bearer test-meta-token')
  if(url.endsWith('/media'))return Response.json({id:'unified-container'})
  if(url.includes('status_code'))return Response.json({status_code:'FINISHED'})
  if(url.endsWith('/media_publish'))return Response.json({id:'unified-receipt'})
  throw Error('Unexpected unified publication call')
}
await tick(metaEnv,'instagram',auth)
assert.equal(post('instagram').session,'unified-container')
db.exec("update studio_posts set due=0 where platform='instagram'")
await tick(metaEnv,'instagram',auth)
assert.equal(post('instagram').remote_id,'unified-receipt')
console.log('PASS Unified Login state validation, token exchange, account discovery and encrypted-storage handoff')
