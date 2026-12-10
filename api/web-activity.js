/*
 * LawBull Insights: lawbull.in website activity from Vercel Web Analytics.
 *
 * GET /api/web-activity?days=30
 * Authorization: Bearer <Supabase access token of a signed-in Insights user>
 *
 * The caller must be allowed to read the management dashboard (the same
 * Supabase check the dashboard itself uses: get_management_insights()).
 * The Vercel token stays server-side in the VERCEL_ANALYTICS_TOKEN
 * environment variable and is never sent to the browser.
 *
 * Only aggregate counts are returned (visitors, page views, pages, sources,
 * countries, devices, browsers, UTM). No IP addresses or visitor identifiers.
 */
'use strict';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://tsyqqzakgpnpjjtaeajq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_4Ah7E-vJCgjqK5Te2GAouw_8IlthCVB';
const VERCEL_PROJECT_ID = process.env.VERCEL_ANALYTICS_PROJECT_ID || 'prj_ao9VoE6N04ZRwKEpOpW0KABbXMBu';
const VERCEL_TEAM_ID = process.env.VERCEL_ANALYTICS_TEAM_ID || 'team_zmRtClwwHebWAfonTeLaxjQL';
const VERCEL_API = 'https://api.vercel.com/v1/query/web-analytics/visits/aggregate';
const ALLOWED_DAYS = [7, 30, 90];
const CACHE_MS = 5 * 60 * 1000;

// Small per-instance caches: verified tokens and analytics results.
const accessCache = new Map();
const dataCache = new Map();

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(JSON.stringify(body));
}

async function canViewInsights(token) {
  const hit = accessCache.get(token);
  if (hit && hit.expires > Date.now()) return hit.ok;
  const headers = { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  const user = await fetch(SUPABASE_URL + '/auth/v1/user', { headers });
  if (!user.ok) return false;
  // Same permission gate as the dashboard: owner, or staff with an active management grant.
  const gate = await fetch(SUPABASE_URL + '/rest/v1/rpc/get_management_insights', { method: 'POST', headers, body: '{}' });
  const ok = gate.ok;
  if (accessCache.size > 200) accessCache.clear();
  accessCache.set(token, { ok, expires: Date.now() + CACHE_MS });
  return ok;
}

async function aggregate(token, by, since, until, limit) {
  const params = new URLSearchParams({ projectId: VERCEL_PROJECT_ID, teamId: VERCEL_TEAM_ID, since, until, limit: String(limit) });
  params.append('by', by);
  const response = await fetch(VERCEL_API + '?' + params.toString(), { headers: { Authorization: 'Bearer ' + token } });
  if (!response.ok) {
    const error = new Error('Vercel Web Analytics returned HTTP ' + response.status);
    error.status = response.status;
    throw error;
  }
  const json = await response.json();
  return Array.isArray(json.data) ? json.data : [];
}

function rows(data, key) {
  return data.map(row => ({
    key: row[key] === '' || row[key] == null ? null : String(row[key]),
    visitors: Number(row.visitors || 0),
    pageviews: Number(row.pageviews || 0)
  }));
}

async function loadActivity(days) {
  const cached = dataCache.get(days);
  if (cached && cached.expires > Date.now()) return cached.body;
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  const now = new Date();
  const until = now.toISOString();
  const start = new Date(now.getTime() - (days - 1) * 86400000);
  start.setUTCHours(0, 0, 0, 0);
  const since = start.toISOString();
  const [total, daily, pages, referrers, countries, devices, browsers, os, utm] = await Promise.all([
    aggregate(token, 'environment', since, until, 5),
    aggregate(token, 'day', since, until, 100),
    aggregate(token, 'requestPath', since, until, 15),
    aggregate(token, 'referrerHostname', since, until, 10),
    aggregate(token, 'country', since, until, 10),
    aggregate(token, 'deviceType', since, until, 5),
    aggregate(token, 'browserName', since, until, 6),
    aggregate(token, 'osName', since, until, 6),
    aggregate(token, 'utmSource', since, until, 8)
  ]);
  const series = daily.map(row => ({ date: String(row.timestamp || '').slice(0, 10), visitors: Number(row.visitors || 0), pageviews: Number(row.pageviews || 0) }));
  // Grouping by environment (production only) gives unique visitors for the whole range.
  const production = total.find(row => row.environment === 'production') || total[0] || {};
  const body = {
    configured: true,
    source: 'Vercel Web Analytics · www.lawbull.in (production)',
    range: { days, since, until },
    totals: {
      visitors: Number(production.visitors || 0),
      pageviews: Number(production.pageviews || 0)
    },
    daily: series,
    pages: rows(pages, 'requestPath'),
    referrers: rows(referrers, 'referrerHostname'),
    countries: rows(countries, 'country'),
    devices: rows(devices, 'deviceType'),
    browsers: rows(browsers, 'browserName'),
    os: rows(os, 'osName'),
    utm: rows(utm, 'utmSource').filter(row => row.key),
    fetched_at: now.toISOString()
  };
  dataCache.set(days, { body, expires: Date.now() + CACHE_MS });
  return body;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return send(res, 401, { error: 'Sign in to LawBull Insights first.' });
  try {
    if (!(await canViewInsights(token))) return send(res, 403, { error: 'Management dashboard permission required.' });
  } catch (error) {
    return send(res, 502, { error: 'Could not verify your Insights access. Please retry.' });
  }
  if (!process.env.VERCEL_ANALYTICS_TOKEN) {
    return send(res, 200, { configured: false, error: 'Website analytics is not connected yet. Add a read-only Vercel access token as VERCEL_ANALYTICS_TOKEN in the lawbull.in Vercel project settings, then redeploy.' });
  }
  const url = new URL(req.url, 'http://localhost');
  const requested = Number(url.searchParams.get('days') || 30);
  const days = ALLOWED_DAYS.includes(requested) ? requested : 30;
  try {
    return send(res, 200, await loadActivity(days));
  } catch (error) {
    const hint = error.status === 401 || error.status === 403 ? ' Check that VERCEL_ANALYTICS_TOKEN is valid and has access to the lawbull.in project.' : '';
    return send(res, 502, { configured: true, error: (error.message || 'Website analytics could not load.') + hint });
  }
};
