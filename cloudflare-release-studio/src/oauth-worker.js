import { instagramLogin, tick, reel } from './publish.js';
import studio from './worker.js';

const encoder = new TextEncoder();
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const defaultDescription = `#Techno #HouseMusic #ElectronicMusic #dub #dubstep #housemusic2027 #techno2027 #beatport #beatporttop100 #dubstep2027 #natesavard

NATE SAVARD ✠ A journey through the underground — dark, hypnotic techno, house music, dubstep, and downtempo soundscapes built for altered states and late-night sonic exploration.

Otherworldly soundscapes, transformation, altered states, and the spaces between worlds.
Dark • Hypnotic • Psychedelic • Futuristic Electronic Music
Sonic exploration | Psychedelic frequencies | Underground sound

Fusing Melodic Techno, Hard Techno, Tech House, Afro House, Bass Music, Hip-Hop and Downtempo into a continuous underground experience.

✠ Explore the sound: https://natesavard.com

---

N̷
The composition of waters — movement, growth, embodying and disembodying, drawing the spirits from bodies and bonding the spirits within bodies.
Blue sapphire dragons • Grand pro tour • Time traveller • Powerful mystic

NATE SAVARD
https://natesavard.com

#NateSavard #UndergroundElectronic #PsychedelicElectronic #ExperimentalElectronic #MelodicTechno #Dubstep #Downtempo #BassMusic #DJSet #RaveCulture #EDM2027 #NewMusic2027 #fashion2027 #Top10`;

// Presentation only: injected into the Studio document server-side. The uploader
// markup, scripts, endpoints, authentication, and storage behavior stay intact.
const studioAtmosphere = `<style id="ns-studio-atmosphere">
:root{--ns-ink:#eef2ff;--ns-muted:#acb7d5;--ns-line:rgba(152,177,255,.28)}
html,body{min-height:100%;background:#04030b}body{isolation:isolate;color:var(--ns-ink);font-family:Arial,Helvetica,sans-serif;background:#05030c}body:before,body:after{content:"";position:fixed;inset:0;pointer-events:none;z-index:-2}body:before{inset:-5%;background:linear-gradient(90deg,#03020aa8 8%,#05030b88 42%,#08030c30),linear-gradient(0deg,#03020bcc,transparent 45%,#03020b99),url('/rebirth-hero-02-purple.webp') center/cover no-repeat;filter:saturate(1.12) contrast(1.04);animation:ns-ken-burns 34s ease-in-out infinite alternate}body:after{z-index:-1;opacity:.82;background:radial-gradient(ellipse at 18% 14%,#356dff7d,transparent 39%),radial-gradient(ellipse at 80% 25%,#ad48ff61,transparent 40%),radial-gradient(ellipse at 46% 88%,#5936ff56,transparent 46%),radial-gradient(ellipse at 90% 70%,#1056dd45,transparent 39%);mix-blend-mode:screen;filter:blur(20px);animation:ns-light-drift 22s ease-in-out infinite alternate}.top{position:relative;border-color:var(--ns-line);padding-left:74px}.top:before{content:"";position:absolute;left:0;top:0;width:53px;height:53px;background:url('/nate-savard-ns-monogram.png') center/contain no-repeat;filter:drop-shadow(0 0 7px #56a4ff) drop-shadow(0 0 20px #713eff);animation:ns-symbol-pulse 11s ease-in-out infinite alternate}.top b{font-family:Arial,Helvetica,sans-serif;letter-spacing:-.04em;text-shadow:0 0 30px #758dff77}.top .muted{letter-spacing:.14em;text-transform:uppercase}.grid{gap:15px}section{border-color:var(--ns-line);background:linear-gradient(125deg,rgba(7,10,28,.84),rgba(9,5,23,.68));box-shadow:0 15px 52px #01010c80,inset 0 1px 0 #e6edff12;backdrop-filter:blur(15px)}section h3{letter-spacing:.15em;text-transform:uppercase}.drop{border-color:#a5bbff9c;background:linear-gradient(120deg,#3357b834,#2d165969)}input,textarea,select,button{background:#040716d4;color:var(--ns-ink);border-color:#9eaff34d}input::placeholder,textarea::placeholder{color:#a7b1cd}button{background:linear-gradient(105deg,#97b5ff,#aa9cff 57%,#d18dff);color:#070a1d;border-color:#b7c9ff88;letter-spacing:.045em}button:hover{filter:brightness(1.14)}.job{background:#050818b8;border-color:var(--ns-line)}.bar{background:#1a2345}.bar i{background:linear-gradient(90deg,#4282ff,#a67cff,#d09bff)}a{color:#c8d8ff}@keyframes ns-ken-burns{0%{transform:scale(1.02) translate3d(-.7%,-.4%,0)}100%{transform:scale(1.12) translate3d(1.2%,.8%,0)}}@keyframes ns-light-drift{0%{transform:scale(1.02) translate3d(-4%,-2%,0);filter:blur(20px) hue-rotate(0deg)}100%{transform:scale(1.18) translate3d(4%,3%,0);filter:blur(32px) hue-rotate(24deg)}}@keyframes ns-symbol-pulse{0%{opacity:.78;filter:drop-shadow(0 0 6px #56a4ff) drop-shadow(0 0 16px #713eff)}100%{opacity:1;filter:drop-shadow(0 0 13px #73d0ff) drop-shadow(0 0 32px #a34fff)}}@media(max-width:700px){body:before{background-position:63% center;opacity:.76}.top{padding-left:62px}.top:before{width:44px;height:44px}section{backdrop-filter:blur(11px)}}@media(prefers-reduced-motion:reduce){body:before,body:after,.top:before{animation:none}}
</style>`;

const studioMotion = `<style id="ns-studio-motion">
/* Four independent liquid-light fields, intentionally distinct in timing. */
body:before{animation:ns-portrait-drift 60s ease-in-out infinite alternate}.top{padding-left:0}.top:before{display:none}main{position:relative;z-index:1}.ns-liquid,.ns-liquid i,.ns-journal-logo,.ns-signature-mark{pointer-events:none}.ns-liquid{position:fixed;inset:-18%;z-index:0;overflow:hidden;mix-blend-mode:screen;filter:blur(22px);opacity:.94}.ns-liquid i{position:absolute;width:70vw;height:70vw;border-radius:50%;will-change:transform,filter;opacity:.72}.ns-liquid i:nth-child(1){left:-22%;top:-19%;background:radial-gradient(circle,#187cffbb 0%,#135fff5c 31%,transparent 69%);animation:ns-sapphire 17s ease-in-out infinite alternate}.ns-liquid i:nth-child(2){right:-24%;top:-15%;background:radial-gradient(circle,#923dffad 0%,#5c28cf5e 32%,transparent 70%);animation:ns-ultraviolet 29s ease-in-out infinite alternate}.ns-liquid i:nth-child(3){left:18%;bottom:-38%;background:radial-gradient(circle,#24d5ffb8 0%,#167ff85d 30%,transparent 70%);animation:ns-cyan 23s ease-in-out infinite alternate}.ns-liquid i:nth-child(4){right:-14%;bottom:-40%;background:radial-gradient(circle,#d51caa9d 0%,#8c195f5d 35%,transparent 71%);animation:ns-magenta 41s ease-in-out infinite alternate}.ns-signature-mark{position:fixed;z-index:3;left:clamp(17px,3vw,42px);top:clamp(17px,3vw,35px);font:500 clamp(25px,3vw,39px)/1 Georgia,serif;color:#fff;letter-spacing:-.13em;text-shadow:0 0 5px #fff,0 0 15px #32bfff,0 0 31px #8455ff;animation:ns-signature-light 13s ease-in-out infinite}.ns-journal-logo{position:fixed;z-index:0;right:clamp(14px,3vw,52px);bottom:clamp(14px,4vh,45px);width:clamp(138px,19vw,265px);opacity:.8;isolation:isolate;animation:ns-logo-float 12s ease-in-out infinite}.ns-journal-logo:before{content:"";position:absolute;inset:-45%;z-index:-1;background:radial-gradient(circle,#55cbff7a 0%,#7449ff58 29%,#d434af3e 46%,transparent 71%);filter:blur(23px);animation:ns-logo-radiance 16s ease-in-out infinite}.ns-journal-logo img{display:block;width:100%;height:auto;filter:brightness(0) invert(1) drop-shadow(0 0 5px #fff) drop-shadow(0 0 15px #2bafff) drop-shadow(0 0 37px #7547ff);animation:ns-logo-colour 18s ease-in-out infinite}@keyframes ns-portrait-drift{0%{transform:scale(1.025) translate3d(-.7%,-.45%,0)}48%{transform:scale(1.085) translate3d(.55%,.4%,0)}100%{transform:scale(1.14) translate3d(-.15%,.9%,0)}}@keyframes ns-sapphire{0%{transform:translate3d(0,0,0) scale(.9)}55%{transform:translate3d(25%,35%,0) scale(1.2)}100%{transform:translate3d(55%,9%,0) scale(.96)}}@keyframes ns-ultraviolet{0%{transform:translate3d(0,0,0) scale(1.05)}50%{transform:translate3d(-41%,30%,0) scale(.82)}100%{transform:translate3d(-15%,65%,0) scale(1.18)}}@keyframes ns-cyan{0%{transform:translate3d(0,0,0) scale(.88)}46%{transform:translate3d(24%,-63%,0) scale(1.13)}100%{transform:translate3d(-28%,-24%,0) scale(.95)}}@keyframes ns-magenta{0%{transform:translate3d(0,0,0) scale(.95)}58%{transform:translate3d(-48%,-51%,0) scale(1.17)}100%{transform:translate3d(-12%,-81%,0) scale(.83)}}@keyframes ns-signature-light{0%,100%{color:#fff;filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 16px #2b9dff)}27%{color:#a7edff;filter:drop-shadow(0 0 8px #41cbff) drop-shadow(0 0 22px #4d72ff)}58%{color:#f3ecff;filter:drop-shadow(0 0 8px #fff) drop-shadow(0 0 28px #8f56ff)}80%{color:#d5ffff;filter:drop-shadow(0 0 7px #5eefff) drop-shadow(0 0 23px #5f7cff)}}@keyframes ns-logo-float{0%,100%{transform:translate3d(0,0,0) scale(1)}45%{transform:translate3d(-7px,-10px,0) scale(1.035)}72%{transform:translate3d(5px,2px,0) scale(.99)}}@keyframes ns-logo-radiance{0%,100%{transform:scale(.9);opacity:.56;filter:blur(21px) hue-rotate(0deg)}50%{transform:scale(1.28);opacity:1;filter:blur(31px) hue-rotate(75deg)}}@keyframes ns-logo-colour{0%,100%{filter:brightness(0) invert(1) drop-shadow(0 0 5px #fff) drop-shadow(0 0 15px #2bafff) drop-shadow(0 0 37px #7547ff)}38%{filter:brightness(0) invert(1) drop-shadow(0 0 7px #fff) drop-shadow(0 0 22px #7befff) drop-shadow(0 0 47px #4d65ff)}70%{filter:brightness(0) invert(1) drop-shadow(0 0 8px #fff) drop-shadow(0 0 22px #c87cff) drop-shadow(0 0 48px #9e40ff)}}@media(max-width:700px){.ns-liquid{opacity:.72;filter:blur(17px)}.ns-liquid i{width:105vw;height:105vw}.ns-journal-logo{width:122px;opacity:.62;bottom:12px}.ns-signature-mark{top:16px;left:17px}}@media(prefers-reduced-motion:reduce){body:before,.ns-liquid i,.ns-signature-mark,.ns-journal-logo,.ns-journal-logo:before,.ns-journal-logo img{animation:none!important}}
</style>`;

const studioDecor = `<div class="ns-liquid" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="ns-signature-mark" aria-hidden="true">N̷.</div><div class="ns-journal-logo" aria-hidden="true"><img src="/assets/journal-nate-logo.png" alt=""></div>`;

function signedIn(request, env) {
  const header = request.headers.get('authorization') || '';
  try { return header.startsWith('Basic ') && atob(header.slice(6)) === `${env.STUDIO_USER}:${env.STUDIO_PASSWORD}`; } catch { return false; }
}

function denied() {
  return new Response('Studio sign-in required.', { status: 401, headers: { 'www-authenticate': 'Basic realm="Release Studio"' } });
}

function base64(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))); }
function unbase64(value) { return Uint8Array.from(atob(value), char => char.charCodeAt(0)); }

async function cryptoKey(env) {
  const material = await crypto.subtle.digest('SHA-256', encoder.encode(env.OAUTH_ENCRYPTION_KEY));
  return crypto.subtle.importKey('raw', material, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function encrypt(value, env) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cryptoKey(env), encoder.encode(value));
  return `${base64(iv)}.${base64(ciphertext)}`;
}

async function decrypt(value, env) {
  const [iv, ciphertext] = value.split('.');
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unbase64(iv) }, await cryptoKey(env), unbase64(ciphertext));
  return new TextDecoder().decode(plaintext);
}

async function youtubeAccessToken(env) {
  const connection = await env.DB.prepare("SELECT encrypted_refresh_token FROM studio_connections WHERE provider='youtube'").first();
  if (!connection) return json({ error: 'YouTube has not been connected in Release Studio.' }, 409);
  const form = new URLSearchParams({ client_id: env.YOUTUBE_CLIENT_ID, client_secret: env.YOUTUBE_CLIENT_SECRET, refresh_token: await decrypt(connection.encrypted_refresh_token, env), grant_type: 'refresh_token' });
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: form });
  const payload = await response.json();
  return response.ok ? json({ access_token: payload.access_token }) : json({ reason: payload.error }, response.status);
}

async function connect(request, env) {
  if (!env.YOUTUBE_CLIENT_ID || !env.YOUTUBE_CLIENT_SECRET || !env.OAUTH_ENCRYPTION_KEY) return json({ error: 'YouTube is not configured.' }, 503);
  const origin = new URL(request.url).origin;
  const state = crypto.randomUUID().replaceAll('-', '');
  const verifier = crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '');
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(verifier));
  const challenge = base64(digest).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  await env.DB.prepare("INSERT INTO studio_oauth_states(state,verifier,expires_at,created_at) VALUES(?,?,datetime('now','+10 minutes'),?)").bind(state, verifier, new Date().toISOString()).run();
  const query = new URLSearchParams({ client_id: env.YOUTUBE_CLIENT_ID, redirect_uri: `${origin}/upload/oauth/youtube/callback`, response_type: 'code', scope: 'https://www.googleapis.com/auth/youtube.upload', access_type: 'offline', prompt: 'consent', state, code_challenge: challenge, code_challenge_method: 'S256' });
  return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${query}`, 302);
}

async function callback(request, env) {
  try {
  const url = new URL(request.url), state = url.searchParams.get('state'), code = url.searchParams.get('code');
  if (!state || !/^[a-f0-9]{32}$/.test(state) || !code) return new Response('YouTube authorization was cancelled.', { status: 400 });
  const record = await env.DB.prepare("SELECT verifier FROM studio_oauth_states WHERE state=? AND expires_at>datetime('now')").bind(state).first();
  if (!record) return new Response('YouTube authorization expired. Return to Release Studio and try again.', { status: 400 });
  const form = new URLSearchParams({ code, client_id: env.YOUTUBE_CLIENT_ID, client_secret: env.YOUTUBE_CLIENT_SECRET, redirect_uri: `${url.origin}/upload/oauth/youtube/callback`, grant_type: 'authorization_code', code_verifier: record.verifier });
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: form });
  const token = await response.json();
  if (!response.ok || !token.refresh_token) return new Response('Google did not return a refresh token. Remove the app from Google Account permissions and retry.', { status: 502 });
  const timestamp = new Date().toISOString();
  const encryptedRefreshToken = await encrypt(token.refresh_token, env);
  await env.DB.prepare('DELETE FROM studio_oauth_states WHERE state=?').bind(state).run();
  await env.DB.prepare("INSERT INTO studio_connections(provider,encrypted_refresh_token,updated_at) VALUES('youtube',?,?) ON CONFLICT(provider) DO UPDATE SET encrypted_refresh_token=excluded.encrypted_refresh_token,updated_at=excluded.updated_at").bind(encryptedRefreshToken, timestamp).run();
  return Response.redirect(new URL('/upload?youtube=connected', url.origin), 302);
  } catch (error) {
    return new Response(`YouTube connection could not be saved: ${error instanceof Error ? error.message : 'unknown error'}`, { status: 502, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
}

const auth={encrypt,decrypt,youtube:youtubeAccessToken}
export default {
  async scheduled(event,env,ctx){
    // Give each platform its own invocation and subrequest budget.
    await tick(env,Math.floor(event.scheduledTime/60000)%2?'instagram':'youtube',auth)
  },
  async fetch(request, env, context) {
    const path = new URL(request.url).pathname;
    if (path === '/upload/connect/youtube') return signedIn(request, env) ? connect(request, env) : denied();
    if (path === '/upload/oauth/youtube/callback') return callback(request, env);
    if(path==='/upload/connect/instagram'||path==='/upload/oauth/instagram/callback')
      return signedIn(request,env)?instagramLogin(request,env,auth):denied()
    const ticket=path.match(/^\/upload\/reel\/([a-f0-9]{64})$/)
    if(ticket)return reel(request,env,ticket[1])
    const response = await studio.fetch(request, env, async()=>{
      const row=await env.DB.prepare("SELECT encrypted_refresh_token FROM studio_connections WHERE provider='instagram'").first()
      return row?JSON.parse(await decrypt(row.encrypted_refresh_token,env)):{}
    });
    if (path !== '/upload' && path !== '/upload/') return response;
    const html = await response.text();
    const initial = html.replace('<main>', `${studioDecor}<main>`).replace('placeholder="Description / release notes"></textarea>', `placeholder="Description / release notes">${defaultDescription}</textarea>`).replace('</style>', `</style>${studioAtmosphere}${studioMotion}`);
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    return new Response(initial, { status: response.status, headers });
  }
};

