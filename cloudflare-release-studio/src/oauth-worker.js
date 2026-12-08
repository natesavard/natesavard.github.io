import studio from './worker.js';

const encoder = new TextEncoder();
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const defaultDescription = `#Techno #HouseMusic #ElectronicMusic

NATE SAVARD ✠ A journey through the underground — dark, hypnotic techno, house music, dubstep, and downtempo soundscapes built for altered states and late-night sonic exploration.

Otherworldly soundscapes, transformation, altered states, and the spaces between worlds.
Dark • Hypnotic • Psychedelic • Futuristic Electronic Music
Sonic exploration | Psychedelic frequencies | Underground sound

Fusing Melodic Techno, Hard Techno, Tech House, Afro House, Bass Music, and Downtempo into a continuous underground experience.

✠ Explore the sound: https://natesavard.com

---

N̷
The composition of waters — movement, growth, embodying and disembodying, drawing the spirits from bodies and bonding the spirits within bodies.
Blue sapphire dragons • Grand pro tour • Time traveller • Powerful mystic

NATE SAVARD
https://natesavard.com

#NateSavard #UndergroundElectronic #PsychedelicElectronic #ExperimentalElectronic #MelodicTechno #Dubstep #Downtempo #BassMusic #DJSet #RaveCulture #EDM2026 #NewMusic2026`;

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

function renderer(request, env) { return request.headers.get('authorization') === `Bearer ${env.RELEASE_STUDIO_RUNNER_TOKEN}`; }

async function youtubeAccessToken(env) {
  const connection = await env.DB.prepare("SELECT encrypted_refresh_token FROM studio_connections WHERE provider='youtube'").first();
  if (!connection) return json({ error: 'YouTube has not been connected in Release Studio.' }, 409);
  const form = new URLSearchParams({ client_id: env.YOUTUBE_CLIENT_ID, client_secret: env.YOUTUBE_CLIENT_SECRET, refresh_token: await decrypt(connection.encrypted_refresh_token, env), grant_type: 'refresh_token' });
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: form });
  const payload = await response.json();
  return response.ok ? json({ access_token: payload.access_token }) : json({ error: 'Google token refresh failed.' }, 502);
}

async function youtubeMetadata(id, env) {
  const release = await env.DB.prepare('SELECT title,description,visibility FROM studio_releases WHERE id=?').bind(id).first();
  if (!release) return json({ error: 'Release not found.' }, 404);
  return json({ snippet: { title: release.title, description: release.description, categoryId: '10' }, status: { privacyStatus: release.visibility } });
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
  if (!state || !code) return new Response('YouTube authorization was cancelled.', { status: 400 });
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

export default {
  async fetch(request, env, context) {
    const path = new URL(request.url).pathname;
    if (path === '/upload/connect/youtube') return signedIn(request, env) ? connect(request, env) : denied();
    if (path === '/upload/oauth/youtube/callback') return callback(request, env);
    if (path === '/upload/api/runner/youtube-token') return renderer(request, env) ? youtubeAccessToken(env) : new Response('Unauthorized', { status: 401 });
    const metadata = path.match(/^\/upload\/api\/runner\/releases\/([a-f0-9]{32})\/youtube-metadata$/);
    if (metadata) return renderer(request, env) ? youtubeMetadata(metadata[1], env) : new Response('Unauthorized', { status: 401 });
    const response = await studio.fetch(request, env, context);
    if (path !== '/upload' && path !== '/upload/') return response;
    const html = await response.text();
    const initial = html.replace('placeholder="Description / release notes"></textarea>', `placeholder="Description / release notes">${defaultDescription}</textarea>`);
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    return new Response(initial, { status: response.status, headers });
  }
};
