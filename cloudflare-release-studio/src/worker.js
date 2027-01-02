import {controls, live} from './ui.js'
import {retry, media, validate} from './publish.js'
const CHUNK = 20_000_000,
  MAX = 2_000_000_000;
const json = (x, s = 200) =>
    new Response(JSON.stringify(x), {
      status: s,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
      },
    }),
  id = () => crypto.randomUUID().replaceAll("-", ""),
  now = () => new Date().toISOString();
const page = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Release Studio</title><style>body{margin:0;background:#0d1117;color:#e6edf3;font:15px ui-monospace,monospace}main{max-width:1080px;margin:auto;padding:24px}.top{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #30363d;padding-bottom:16px}.drop,section{border:1px solid #30363d;border-radius:8px;background:#161b22;padding:16px}.drop{border-style:dashed;text-align:center}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:16px 0}input,textarea,select,button{box-sizing:border-box;width:100%;padding:10px;margin:6px 0;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px}button{background:#238636;border-color:#2ea043;font-weight:700}.muted{color:#8b949e}.job{border:1px solid #30363d;border-radius:6px;padding:12px;margin:8px 0}.bar{height:6px;background:#30363d;border-radius:9px}.bar i{display:block;height:100%;background:#58a6ff;border-radius:9px}@media(max-width:700px){.grid{grid-template-columns:1fr}main{padding:14px}}</style><main><div class="top"><div><b>RELEASE STUDIO</b><div class="muted">private remote release workspace</div></div><button id="refresh" style="width:auto">Refresh</button></div><div class="grid"><section><h3>Release queue</h3><div class="drop" id="drop">Drop one or more MP3, WAV, or FLAC masters here<input id="audio" type="file" multiple accept="audio/mpeg,audio/wav,audio/flac"></div><p id="batch" class="muted">Up to 2 GB per master · selected files upload one at a time.</p><input id="title" placeholder="Release title"><textarea id="description" placeholder="Description / release notes"></textarea><select id="visual"></select>${controls}<select id="visibility"><option value="private">YouTube: private</option><option value="unlisted">YouTube: unlisted</option><option value="public">YouTube: public</option></select><button id="queue">Queue selected masters</button><p id="message" class="muted"></p></section><section><h3>Visual loops</h3><input id="visualFile" type="file" accept="video/mp4,video/quicktime"><input id="visualName" placeholder="Visual name"><button id="uploadVisual">Upload visual</button><p class="muted">Upload a different MP4 or MOV whenever a release needs another loop. Media is temporary.</p><a href="/upload/connect/youtube">Connect YouTube</a> · <a href="/upload/connect/instagram">Connect Instagram</a><p id="accounts" class="muted"></p></section></div><section><h3>Release status</h3><div id="jobs"></div></section></main><script>const $=x=>document.getElementById(x),api=(p,o={})=>fetch('/upload/api/'+p,{...o,headers:{...(o.headers||{}),'content-type':'application/json'}}),bytes=n=>n>=1e9?(n/1e9).toFixed(2)+' GB':(n/1e6).toFixed(1)+' MB';let visuals=[];function selected(){let f=[...$('audio').files],n=f.reduce((a,x)=>a+x.size,0);$('batch').textContent=f.length?f.length+' master'+(f.length===1?'':'s')+' selected · '+bytes(n)+' total · uploads run one at a time.':'Up to 2 GB per master · selected files upload one at a time.'}async function upload(f,kind,meta={}){if(f.size>${MAX})throw Error(f.name+' exceeds the 2 GB per-file limit.');let u=crypto.randomUUID().replaceAll('-',''),h=[],c=Math.ceil(f.size/${CHUNK});for(let i=0;i<c;i++){let start=i*${CHUNK};$('message').textContent='Preparing '+f.name+' · '+Math.round(start/f.size*100)+'% · '+bytes(start)+' / '+bytes(f.size);let b=f.slice(start,Math.min(f.size,start+${CHUNK}));h.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join(''))}let r=await api('uploads/'+u,{method:'POST',body:JSON.stringify({filename:f.name,size:f.size,hashes:h,kind,...meta})});if(!r.ok)throw Error(await r.text());for(let i=0;i<h.length;i++){let start=i*${CHUNK};$('message').textContent='Uploading '+f.name+' · '+Math.round(start/f.size*100)+'% · '+bytes(start)+' / '+bytes(f.size);r=await fetch('/upload/api/uploads/'+u+'/chunks/'+i,{method:'PUT',body:f.slice(start,Math.min(f.size,start+${CHUNK}))});if(!r.ok)throw Error('Upload failed at '+Math.round(start/f.size*100)+'%. Retry this master.')}return u}${live}$('refresh').onclick=refresh;$('audio').onchange=selected;$('uploadVisual').onclick=async()=>{try{let f=$('visualFile').files[0];if(!f)throw Error('Choose a visual.');let u=await upload(f,'visual',{name:$('visualName').value||f.name}),r=await api('uploads/'+u+'/finish',{method:'POST',body:JSON.stringify({kind:'visual',name:$('visualName').value||f.name})});if(!r.ok)throw Error(await r.text());$('message').textContent='Visual saved.';refresh()}catch(e){$('message').textContent=e.message}};$('queue').onclick=async()=>{$('queue').disabled=true;try{let fs=[...$('audio').files];if(!fs.length)throw Error('Choose at least one master.');if(!$('visual').value)throw Error('Upload or select a visual first.');const opts=destinations();for(let f of fs){let u=await upload(f,'audio'),r=await api('uploads/'+u+'/finish',{method:'POST',body:JSON.stringify({kind:'release',title:$('title').value||f.name.replace(/\\.[^.]+$/,''),description:$('description').value,...opts})});if(!r.ok)throw Error(await r.text())}$('message').textContent='Queued for secure rendering.';refresh()}catch(e){$('message').textContent=e.message}finally{$('queue').disabled=false}};['dragenter','dragover'].forEach(n=>$('drop').addEventListener(n,e=>{e.preventDefault()}));$('drop').addEventListener('drop',e=>{e.preventDefault();$('audio').files=e.dataTransfer.files;selected()});refresh();setInterval(refresh,5000)</script>`;
const bulkPage = page
  .replace(
    'Drop one or more MP3, WAV, or FLAC masters here<input id="audio" type="file" multiple accept="audio/mpeg,audio/wav,audio/flac">',
    'Choose files or one finished-masters folder. Subfolders are ignored.<div class="actions"><button class="secondary" type="button" id="chooseFiles">Choose files</button><button class="secondary" type="button" id="chooseFolder">Choose Folder</button></div><input id="audio" type="file" multiple hidden accept="audio/mpeg,audio/wav,.mp3,.wav"><input id="folder" type="file" multiple hidden webkitdirectory directory accept="audio/mpeg,audio/wav,.mp3,.wav">',
  )
  .replace(
    "</script>",
    `const folder=$('folder'),audio=$('audio');function chooseEligible(files){const best=new Map(),skipped=[];for(const file of [...files]){const path=file.webkitRelativePath||file.name,match=file.name.match(/^(.*)\\.(mp3|wav)$/i);if(!match){skipped.push(path+': only MP3 and WAV files are accepted');continue}const key=match[1].toLowerCase(),old=best.get(key);if(old&&match[2].toLowerCase()!=='wav'){skipped.push(path+': skipped because the WAV master was selected');continue}if(old)skipped.push((old.webkitRelativePath||old.name)+': skipped because the WAV master was selected');best.set(key,file)}const transfer=new DataTransfer();[...best.values()].forEach(file=>transfer.items.add(file));audio.files=transfer.files;selected();$('message').textContent=skipped.join(' · ')||transfer.files.length+' eligible master'+(transfer.files.length===1?'':'s')+' ready.'}$('chooseFiles').onclick=()=>audio.click();$('chooseFolder').onclick=async()=>{try{if(window.showDirectoryPicker){const directory=await window.showDirectoryPicker(),files=[];for await(const [,handle] of directory.values())if(handle.kind==='file')files.push(await handle.getFile());chooseEligible(files)}else folder.click()}catch(error){if(error.name!=='AbortError')$('message').textContent='Could not read that folder. Please try again.'}};audio.onchange=e=>{chooseEligible(e.target.files);e.target.value=''};folder.onchange=e=>{const direct=[...e.target.files].filter(file=>{const parts=(file.webkitRelativePath||file.name).split('/').filter(Boolean);return parts.length<=2});chooseEligible(direct);e.target.value=''};</script>`,
  );
const basic = (r, e) => {
    let h = r.headers.get("authorization") || "";
    try {
      return (
        h.startsWith("Basic ") &&
        atob(h.slice(6)) === e.STUDIO_USER + ":" + e.STUDIO_PASSWORD
      );
    } catch {
      return false;
    }
  },
  runner = (r, e) =>
    !!e.RELEASE_STUDIO_RUNNER_TOKEN && r.headers.get("authorization") ===
    "Bearer " + e.RELEASE_STUDIO_RUNNER_TOKEN,
  deny = () =>
    new Response("Studio sign-in required.", {
      status: 401,
      headers: { "www-authenticate": 'Basic realm="Release Studio"' },
    });
async function run(r, e, p) {
  if (!runner(r, e)) return new Response("Unauthorized", { status: 401 });
  let base = new URL(r.url).origin;
  if (p.includes("/objects/") && r.method === "GET") {
    let k = decodeURIComponent(p.split("/objects/")[1] || ""),
      o = await e.MEDIA.get(k);
    return o
      ? new Response(o.body)
      : new Response("Not found", { status: 404 });
  }
  if (p.endsWith("/jobs/next") && r.method === "GET") {
    if(r.headers.get('X-Studio-Renderer')!=='2')return json({job:false})
    let q = await e.DB.prepare(
      `SELECT r.*,v.source_key visual_key FROM studio_releases r JOIN studio_visuals v ON v.id=r.visual_id WHERE r.state='queued' AND json_extract(r.destinations,'$[0]')='render-v2' ORDER BY r.created_at LIMIT 1`,
    ).first();
    if (!q) return json({ job: false });
    let keys = async (k) =>
        (await e.MEDIA.list({ prefix: k + "/chunks/" })).objects.map(
          (x) =>
            base + "/upload/api/runner/objects/" + encodeURIComponent(x.key),
        ),
      t = now();
    const claim=await e.DB.prepare(
      `UPDATE studio_releases SET state='rendering',progress=10,message=?,renderer_claimed_at=?,updated_at=? WHERE id=? AND state='queued'`,
    )
      .bind("GitHub renderer claimed this release.", t, t, q.id)
      .run();
    if(!claim.meta.changes)return json({job:false})
    return json({
      job: true,
      id: q.id,
      audio_chunks: await keys(q.source_key),
      visual_chunks: await keys(q.visual_key),
      upload_url: base + "/upload/api/runner/releases/" + q.id + "/assets",
      status_url: base + "/upload/api/runner/releases/" + q.id + "/status",
    });
  }
  let m = p.match(/\/releases\/([a-f0-9]{32})\/assets$/);
  if (m && r.method === "PUT") {
    let a = r.headers.get("x-release-asset"),
      n = r.headers.get("x-release-chunk");
    if (!["landscape", "portrait"].includes(a) || !/^\d+$/.test(n || ""))
      return json({ error: "Invalid render chunk" }, 400);
    await e.MEDIA.put(
      "studio/renders/" +
        m[1] +
        "/" +
        a +
        "/chunks/" +
        String(n).padStart(6, "0"),
      r.body,
    );
    return json({ ok: true });
  }
  m = p.match(/\/releases\/([a-f0-9]{32})\/status$/);
  if (m && r.method === "POST") {
    let x = await r.json(),
      s = ["rendered", "failed"].includes(x.state) ? x.state : "failed",
      t = now();
    // A successful status callback is not proof that all upload chunks arrived.
    // Never release a partial render into either publishing queue.
    if (s === 'rendered') {
      try {
        await validate(await media(e, m[1], 'landscape'));
        await validate(await media(e, m[1], 'portrait'));
      } catch (error) {
        return json({ error: 'Saved render is incomplete; it was not queued for publication.' }, 409);
      }
    }
    const key='studio/renders/'+m[1]
    await e.DB.batch([
      e.DB.prepare("UPDATE studio_releases SET state=?,progress=?,message=?,landscape_key=coalesce(?,landscape_key),portrait_key=coalesce(?,portrait_key),updated_at=? WHERE id=? AND state='rendering'")
       .bind(s,s==='rendered'?100:0,String(x.message||''),s==='rendered'?key+'/landscape':null,s==='rendered'?key+'/portrait':null,t,m[1]),
      e.DB.prepare("UPDATE studio_posts SET status='queued' WHERE release_id=? AND status='waiting' AND EXISTS(SELECT 1 FROM studio_releases WHERE id=? AND state='rendered')").bind(m[1],m[1])
    ])
    return json({ ok: true });
  }
  return json({ error: "Not found" }, 404);
}
export default {
  async fetch(r, e, account) {
    let p = new URL(r.url).pathname;
    if (p === "/upload/health")
      return json({ ok: true, storage: "r2", database: "d1" });
    if (!p.startsWith("/upload"))
      return new Response("Not found", { status: 404 });
    if (p.startsWith("/upload/api/runner/")) return run(r, e, p);
    if (!basic(r, e)) return deny();
    if (p === "/upload" || p === "/upload/")
      return new Response(page, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "cache-control": "no-store",
        },
      });
    let a = p.slice("/upload/api/".length),
      x;
    const action=a.match(/^retry\/([a-f0-9]{32})\/(youtube|instagram)$/)
    if(action)return retry(r,e,action[1],action[2])
    const cancel = a.match(/^cancel\/([a-f0-9]{32})$/)
    if (r.method === "POST" && cancel) {
      if (r.headers.get('origin') !== new URL(r.url).origin || !r.headers.get('content-type')?.startsWith('application/json')) return json({error:'Invalid request origin'},403)
      const result = await e.DB.prepare("UPDATE studio_releases SET state='failed',message='Cancelled before rendering; not sent to publishing.',updated_at=? WHERE id=? AND state='queued'").bind(now(),cancel[1]).run()
      if (!result.meta.changes) return json({error:'This release is no longer waiting to render. Refresh its status.'},409)
      return json({ok:true})
    }
    if (r.method === "GET" && a === "status") {
      let [v, q, c] = await Promise.all([
        e.DB.prepare(
          `SELECT id,name,status FROM studio_visuals WHERE status='ready' ORDER BY (id='c490bc4af4154fe68e4314d63e609c02') DESC, created_at DESC`,
        ).all(),
        e.DB.prepare(
          "SELECT id,title,state,progress,message,created_at,updated_at,renderer_claimed_at,destinations,visibility FROM studio_releases ORDER BY created_at DESC LIMIT 100",
        ).all(),
        e.DB.prepare(
          `SELECT provider FROM studio_connections WHERE provider='youtube'`,
        ).first(),
      ]);
      const posts=await e.DB.prepare('SELECT release_id,platform,status,message,remote_id FROM studio_posts WHERE release_id IN (SELECT id FROM studio_releases ORDER BY created_at DESC LIMIT 100)').all()
      const ig=await account()
      return json({ posts:posts.results,igId:ig.user||'',igName:ig.name||'',visuals: v.results, releases: q.results, youtube: !!c });
    }
    if (r.method === "POST" && /^uploads\/[a-f0-9]{32}$/.test(a)) {
      x = await r.json();
      if (!x || x.size < 1 || x.size > MAX || !Array.isArray(x.hashes))
        return json({ error: "Invalid upload" }, 400);
      let ext = (x.filename || "").split(".").pop().toLowerCase(),
        ok =
          x.kind === "visual"
            ? ["mp4", "mov"].includes(ext)
            : ["mp3", "wav", "flac"].includes(ext);
      if (!ok) return json({ error: "Unsupported file" }, 400);
      await e.MEDIA.put("studio/" + a + "/manifest.json", JSON.stringify(x));
      return json({ ok: true }, 201);
    }
    let m = a.match(/^uploads\/([a-f0-9]{32})\/chunks\/(\d+)$/);
    if (r.method === "PUT" && m) {
      await e.MEDIA.put(
        "studio/uploads/" + m[1] + "/chunks/" + m[2].padStart(6, "0"),
        await r.arrayBuffer(),
      );
      return json({ ok: true }, 201);
    }
    m = a.match(/^uploads\/([a-f0-9]{32})\/finish$/);
    if (r.method === "POST" && m) {
      if(r.headers.get('origin')!==new URL(r.url).origin || !r.headers.get('content-type')?.startsWith('application/json'))return json({error:'Invalid upload origin'},403)
      x = await r.json();
      let mf = await e.MEDIA.get("studio/uploads/" + m[1] + "/manifest.json");
      if (!mf) return json({ error: "Upload missing" }, 404);
      let metadata = await mf.json(),
        t = now();
      if (x.kind === "visual") {
        let k = id();
        await e.DB.prepare(
          "INSERT INTO studio_visuals(id,name,source_key,created_at,updated_at) VALUES(?,?,?,?,?)",
        )
          .bind(
            k,
            String(x.name || metadata.filename).slice(0, 120),
            "studio/uploads/" + m[1],
            t,
            t,
          )
          .run();
        return json({ id: k }, 201);
      }
      // A lost finish response must not create a second release on retry. The
      // upload ID is already unique and durable, so it is also the release ID.
      const sourceKey = "studio/uploads/" + m[1];
      const existing = await e.DB.prepare("SELECT id FROM studio_releases WHERE source_key=? LIMIT 1").bind(sourceKey).first();
      if (existing) return json({ id: existing.id }, 200);
      let k = m[1];
      const platforms=[]
      if(x.yt!==false)platforms.push('youtube')
      if(x.ig===true){
        if(!x.account||x.account!==(await account()).user)return json({error:'Check Instagram connection.'},409)
        platforms.push('instagram')
      }
      await e.DB.batch([e.DB.prepare(
        "INSERT OR IGNORE INTO studio_releases(id,title,description,source_key,visual_id,visibility,destinations,state,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
      )
        .bind(
          k,
          String(x.title || "").slice(0, 100),
          String(x.description || "").slice(0, 5000),
          sourceKey,
          x.visual_id,
          x.visibility || "private",
          JSON.stringify(['render-v2',...platforms]),
          "queued",
          t,
          t,
        )
        ,...platforms.map(platform=>e.DB.prepare('INSERT OR IGNORE INTO studio_posts(release_id,platform,caption,feed,account) VALUES(?,?,?,?,?)')
          .bind(k,platform,String(x.caption||x.title||'').slice(0,2200),x.feed?1:0,platform==='instagram'?x.account:null))])
      return json({ id: k }, 202);
    }
    return json({ error: "Not found" }, 404);
  },
};

