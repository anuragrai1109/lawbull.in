/*
 * LawBull Insights — native GA4 + Search Console reporting.
 * GET /api/google-seo-report
 * Requires a signed-in management user. Google refresh tokens are decrypted
 * only in this server function and never returned to the browser.
 */
'use strict';

const crypto = require('crypto');
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://tsyqqzakgpnpjjtaeajq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_4Ah7E-vJCgjqK5Te2GAouw_8IlthCVB';
const GA4_PROPERTY_ID = '567783701';
const GSC_SITE_URL = 'sc-domain:lawbull.in';

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(JSON.stringify(body));
}
function serviceKey() { return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || ''; }
function encryptionKey() {
  const value = String(process.env.GOOGLE_TOKEN_ENCRYPTION_KEY || '');
  const key = /^[a-f0-9]{64}$/i.test(value) ? Buffer.from(value, 'hex') : Buffer.from(value, 'base64');
  if (key.length !== 32) throw new Error('Encryption key unavailable.');
  return key;
}
function decrypt(row) {
  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(row.refresh_token_iv, 'base64'));
  decipher.setAuthTag(Buffer.from(row.refresh_token_tag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(row.refresh_token_ciphertext, 'base64')),
    decipher.final()
  ]).toString('utf8');
}
async function authorizedUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return false;
  const headers = { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  const user = await fetch(SUPABASE_URL + '/auth/v1/user', { headers });
  if (!user.ok) return false;
  const gate = await fetch(SUPABASE_URL + '/rest/v1/rpc/get_management_insights', { method: 'POST', headers, body: '{}' });
  return gate.ok;
}
async function rpc(name, body) {
  const key = serviceKey();
  const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: { apikey: key, ...(key.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + key }), 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  if (!response.ok) throw new Error('Secure Google token store is unavailable.');
  return response.json();
}
async function googleJson(url, token, body) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error('Google reporting API returned HTTP ' + response.status);
    error.status = response.status;
    throw error;
  }
  return data;
}
// GA4 Realtime API: activity in the last 30 minutes (Google's own real-time view).
async function realtimeReport(access, email) {
  const url = 'https://analyticsdata.googleapis.com/v1beta/properties/' + GA4_PROPERTY_ID + ':runRealtimeReport';
  const [last5, last30, byMinute, byPage, byCountry] = await Promise.allSettled([
    googleJson(url, access, { metrics: [{ name: 'activeUsers' }], minuteRanges: [{ startMinutesAgo: 4, endMinutesAgo: 0 }] }),
    googleJson(url, access, { metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], minuteRanges: [{ startMinutesAgo: 29, endMinutesAgo: 0 }] }),
    googleJson(url, access, { dimensions: [{ name: 'minutesAgo' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], limit: 30 }),
    googleJson(url, access, { dimensions: [{ name: 'unifiedScreenName' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], limit: 10 }),
    googleJson(url, access, { dimensions: [{ name: 'country' }, { name: 'deviceCategory' }], metrics: [{ name: 'activeUsers' }], limit: 10 })
  ]);
  const rows = (r, map) => (r.status === 'fulfilled' && r.value.rows || []).map(map);
  const minutes = rows(byMinute, r => ({ minutesAgo: Number(r.dimensionValues[0].value), activeUsers: Number(r.metricValues[0].value || 0), pageViews: Number(r.metricValues[1].value || 0) }));
  const first = (r, i) => r.status === 'fulfilled' && r.value.rows && r.value.rows[0] ? Number(r.value.rows[0].metricValues[i].value || 0) : 0;
  return {
    configured: true, connected: true, realtime: true, connectedEmail: email,
    available: last30.status === 'fulfilled',
    error: last30.status === 'rejected' ? String(last30.reason && last30.reason.message || 'unavailable') : null,
    activeUsers5: first(last5, 0),
    activeUsers30: first(last30, 0),
    pageViews30: first(last30, 1),
    minutes,
    pages: rows(byPage, r => ({ page: r.dimensionValues[0].value, activeUsers: Number(r.metricValues[0].value || 0), pageViews: Number(r.metricValues[1].value || 0) })),
    places: rows(byCountry, r => ({ country: r.dimensionValues[0].value, device: r.dimensionValues[1].value, activeUsers: Number(r.metricValues[0].value || 0) })),
    fetchedAt: new Date().toISOString()
  };
}
module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  try {
    if (!(await authorizedUser(req))) return send(res, 403, { error: 'Management dashboard permission required.' });
    if (!serviceKey() || !process.env.GOOGLE_OAUTH_CLIENT_ID || !process.env.GOOGLE_OAUTH_CLIENT_SECRET || !process.env.GOOGLE_TOKEN_ENCRYPTION_KEY) {
      return send(res, 200, { configured: false, message: 'Google OAuth server configuration is incomplete.' });
    }
    const rows = await rpc('get_google_oauth_credential', {});
    const row = rows && rows[0];
    if (!row) return send(res, 200, { configured: true, connected: false, message: 'Connect Google Analytics and Search Console to enable native reporting.' });
    const refresh = decrypt(row);
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_OAUTH_CLIENT_ID,
        client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
        refresh_token: refresh,
        grant_type: 'refresh_token'
      })
    });
    const token = await tokenRes.json();
    if (!tokenRes.ok || !token.access_token) return send(res, 502, { configured: true, connected: false, error: 'Google authorisation expired or was revoked. Reconnect the Google account.' });
    const access = token.access_token;
    if (/[?&]realtime=1\b/.test(req.url || '')) return send(res, 200, await realtimeReport(access, row.connected_email));
    const [ga4, gsc] = await Promise.allSettled([
      googleJson('https://analyticsdata.googleapis.com/v1beta/properties/' + GA4_PROPERTY_ID + ':runReport', access, {
        dateRanges: [{ startDate: '28daysAgo', endDate: 'today' }],
        dimensions: [{ name: 'sessionDefaultChannelGroup' }, { name: 'sessionSourceMedium' }],
        metrics: [{ name: 'sessions' }, { name: 'activeUsers' }, { name: 'engagedSessions' }, { name: 'keyEvents' }, { name: 'transactions' }, { name: 'totalRevenue' }],
        limit: 100
      }),
      googleJson('https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(GSC_SITE_URL) + '/searchAnalytics/query', access, {
        startDate: new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10),
        endDate: new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10),
        dimensions: ['query'],
        rowLimit: 25,
        dataState: 'final'
      })
    ]);
    const ga = ga4.status === 'fulfilled' ? ga4.value : null;
    const search = gsc.status === 'fulfilled' ? gsc.value : null;
    const gaRows = (ga && ga.rows || []).map(r => ({
      channel: r.dimensionValues?.[0]?.value || 'Unknown',
      sourceMedium: r.dimensionValues?.[1]?.value || 'Unknown',
      sessions: Number(r.metricValues?.[0]?.value || 0),
      activeUsers: Number(r.metricValues?.[1]?.value || 0),
      engagedSessions: Number(r.metricValues?.[2]?.value || 0),
      keyEvents: Number(r.metricValues?.[3]?.value || 0),
      transactions: Number(r.metricValues?.[4]?.value || 0),
      revenue: Number(r.metricValues?.[5]?.value || 0)
    }));
    const gscRows = (search && search.rows || []).map(r => ({
      query: r.keys?.[0] || '',
      clicks: Number(r.clicks || 0),
      impressions: Number(r.impressions || 0),
      ctr: Number(r.ctr || 0),
      position: Number(r.position || 0)
    }));
    return send(res, 200, {
      configured: true, connected: true, connectedEmail: row.connected_email,
      property: { ga4: 'properties/' + GA4_PROPERTY_ID, searchConsole: GSC_SITE_URL },
      range: { ga4: 'last 28 days through today', searchConsole: 'last 28 complete days (3-day freshness buffer)' },
      ga4: { available: !!ga, rows: gaRows, totals: ga && ga.totals ? ga.totals : null, error: ga4.status === 'rejected' ? String(ga4.reason?.message || 'unavailable') : null },
      searchConsole: { available: !!search, rows: gscRows, emptyRowsMeansZero: false, error: gsc.status === 'rejected' ? String(gsc.reason?.message || 'unavailable') : null },
      fetchedAt: new Date().toISOString()
    });
  } catch (error) {
    return send(res, error.status || 502, { error: error.message || 'Google SEO reporting failed.' });
  }
};
