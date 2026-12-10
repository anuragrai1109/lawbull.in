/*
 * LawBull Insights — Google OAuth bootstrap.
 * POST /api/google-seo-oauth?action=start  (Authorization: Bearer Supabase session)
 * GET  /api/google-seo-oauth?action=callback&code=...&state=...
 *
 * Required server-only Vercel env vars:
 * GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET,
 * GOOGLE_OAUTH_REDIRECT_URI, GOOGLE_TOKEN_ENCRYPTION_KEY (32-byte base64 or 64-char hex),
 * SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY).
 */
'use strict';

const crypto = require('crypto');
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://tsyqqzakgpnpjjtaeajq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_4Ah7E-vJCgjqK5Te2GAouw_8IlthCVB';
const SCOPES = [
  'https://www.googleapis.com/auth/analytics.readonly',
  'https://www.googleapis.com/auth/webmasters.readonly'
];

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(JSON.stringify(body));
}
function redirect(res, url) {
  res.statusCode = 302;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', url);
  res.end();
}
function serviceKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
}
function configReady() {
  return !!(process.env.GOOGLE_OAUTH_CLIENT_ID && process.env.GOOGLE_OAUTH_CLIENT_SECRET &&
    process.env.GOOGLE_OAUTH_REDIRECT_URI && process.env.GOOGLE_TOKEN_ENCRYPTION_KEY && serviceKey());
}
async function db(path, method, body, prefer) {
  const key = serviceKey();
  const response = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
    method: method || 'GET',
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  if (!response.ok) throw new Error('Secure token store returned HTTP ' + response.status);
  return response.status === 204 ? null : response.json().catch(() => null);
}
async function signedInManagementUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  const headers = { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  const userRes = await fetch(SUPABASE_URL + '/auth/v1/user', { headers });
  if (!userRes.ok) return null;
  const user = await userRes.json();
  const gate = await fetch(SUPABASE_URL + '/rest/v1/rpc/get_management_insights', {
    method: 'POST', headers, body: '{}'
  });
  return gate.ok ? user : null;
}
function encryptionKey() {
  const value = String(process.env.GOOGLE_TOKEN_ENCRYPTION_KEY || '');
  const key = /^[a-f0-9]{64}$/i.test(value) ? Buffer.from(value, 'hex') : Buffer.from(value, 'base64');
  if (key.length !== 32) throw new Error('GOOGLE_TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes.');
  return key;
}
function encrypt(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return { ciphertext: encrypted.toString('base64'), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64') };
}
async function callback(req, res, url) {
  const error = url.searchParams.get('error');
  if (error) return redirect(res, 'https://insights.lawbull.in/#seo');
  const code = url.searchParams.get('code') || '';
  const state = url.searchParams.get('state') || '';
  if (!code || !state || state.length > 256 || !configReady()) {
    return redirect(res, 'https://insights.lawbull.in/#seo');
  }
  try {
    const stateHash = crypto.createHash('sha256').update(state).digest('hex');
    const rows = await db('google_oauth_states?select=state_hash,user_id,expires_at,consumed_at&state_hash=eq.' + stateHash, 'GET');
    const row = rows && rows[0];
    if (!row || row.consumed_at || Date.parse(row.expires_at) <= Date.now()) {
      return redirect(res, 'https://insights.lawbull.in/#seo');
    }
    await db('google_oauth_states?state_hash=eq.' + stateHash, 'PATCH', { consumed_at: new Date().toISOString() }, 'return=minimal');
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_OAUTH_CLIENT_ID,
        client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
        redirect_uri: process.env.GOOGLE_OAUTH_REDIRECT_URI,
        grant_type: 'authorization_code'
      })
    });
    const token = await tokenRes.json();
    if (!tokenRes.ok || !token.refresh_token) throw new Error('Google did not return a refresh token. Re-authorise with consent.');
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: 'Bearer ' + token.access_token }
    });
    const profile = profileRes.ok ? await profileRes.json() : {};
    const sealed = encrypt(token.refresh_token);
    await db('google_oauth_credentials?on_conflict=provider', 'POST', {
      provider: 'google_seo',
      connected_by: row.user_id,
      connected_email: String(profile.email || '').slice(0, 254),
      refresh_token_ciphertext: sealed.ciphertext,
      refresh_token_iv: sealed.iv,
      refresh_token_tag: sealed.tag,
      granted_scope: String(token.scope || SCOPES.join(' ')),
      updated_at: new Date().toISOString()
    }, 'resolution=merge-duplicates,return=minimal');
    return redirect(res, 'https://insights.lawbull.in/#seo');
  } catch (_) {
    return redirect(res, 'https://insights.lawbull.in/#seo');
  }
}

module.exports = async function handler(req, res) {
  const url = new URL(req.url, 'https://lawbull.in');
  const action = url.searchParams.get('action') || '';
  if (req.method === 'GET' && action === 'callback') return callback(req, res, url);
  if (req.method !== 'POST' || action !== 'start') return send(res, 405, { error: 'Method not allowed' });
  const user = await signedInManagementUser(req).catch(() => null);
  if (!user) return send(res, 403, { error: 'Sign in with a LawBull Insights management account.' });
  if (!configReady()) return send(res, 503, {
    configured: false,
    missing: [
      ['GOOGLE_OAUTH_CLIENT_ID', process.env.GOOGLE_OAUTH_CLIENT_ID],
      ['GOOGLE_OAUTH_CLIENT_SECRET', process.env.GOOGLE_OAUTH_CLIENT_SECRET],
      ['GOOGLE_OAUTH_REDIRECT_URI', process.env.GOOGLE_OAUTH_REDIRECT_URI],
      ['GOOGLE_TOKEN_ENCRYPTION_KEY', process.env.GOOGLE_TOKEN_ENCRYPTION_KEY],
      ['SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY', serviceKey()]
    ].filter(x => !x[1]).map(x => x[0])
  });
  try {
    const state = crypto.randomBytes(32).toString('base64url');
    const stateHash = crypto.createHash('sha256').update(state).digest('hex');
    await db('google_oauth_states', 'POST', {
      state_hash: stateHash,
      user_id: user.id,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString()
    }, 'return=minimal');
    const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    auth.searchParams.set('client_id', process.env.GOOGLE_OAUTH_CLIENT_ID);
    auth.searchParams.set('redirect_uri', process.env.GOOGLE_OAUTH_REDIRECT_URI);
    auth.searchParams.set('response_type', 'code');
    auth.searchParams.set('scope', SCOPES.join(' '));
    auth.searchParams.set('access_type', 'offline');
    auth.searchParams.set('prompt', 'consent');
    auth.searchParams.set('include_granted_scopes', 'true');
    auth.searchParams.set('state', state);
    return send(res, 200, { authorization_url: auth.toString() });
  } catch (_) {
    return send(res, 500, { error: 'Could not start secure Google authorisation.' });
  }
};
