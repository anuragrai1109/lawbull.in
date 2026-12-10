/*
 * LawBull Insights: Bing Webmaster Tools reporting.
 * GET /api/bing-webmaster
 * Requires a signed-in management user and BING_WEBMASTER_API_KEY (server-side).
 * Uses Bing's JSON/REST endpoints only; legacy POX/SOAP endpoints are retired.
 */
'use strict';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://tsyqqzakgpnpjjtaeajq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_4Ah7E-vJCgjqK5Te2GAouw_8IlthCVB';
const BING_API = 'https://ssl.bing.com/webmaster/api.svc/json/';
const ACCESS_TTL = 5 * 60 * 1000;
const accessCache = new Map();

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
  const gate = await fetch(SUPABASE_URL + '/rest/v1/rpc/get_management_insights', { method: 'POST', headers, body: '{}' });
  const ok = gate.ok;
  if (accessCache.size > 200) accessCache.clear();
  accessCache.set(token, { ok, expires: Date.now() + ACCESS_TTL });
  return ok;
}

async function bing(method, key, siteUrl) {
  const url = new URL(BING_API + method);
  url.searchParams.set('apikey', key);
  if (siteUrl) url.searchParams.set('siteUrl', siteUrl);
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  const raw = await response.text();
  let json;
  try { json = raw ? JSON.parse(raw) : {}; } catch (_) { throw new Error('Bing returned an unreadable response.'); }
  if (!response.ok || json.ErrorCode || json.Message === 'InvalidApiKey') {
    const message = String(json.Message || 'Bing Webmaster API request failed.');
    const error = new Error(message);
    error.status = response.status || 502;
    throw error;
  }
  return json && Object.prototype.hasOwnProperty.call(json, 'd') ? json.d : json;
}

function list(value) { return Array.isArray(value) ? value : value == null ? [] : [value]; }
function dateMs(value) {
  if (typeof value === 'number') return value;
  const match = String(value || '').match(/\/Date\((-?\d+)/);
  if (match) return Number(match[1]);
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
function num(value) { const n = Number(value || 0); return Number.isFinite(n) ? n : 0; }

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return send(res, 401, { error: 'Sign in to LawBull Insights first.' });
  try {
    if (!(await canViewInsights(token))) return send(res, 403, { error: 'Management dashboard permission required.' });
  } catch (_) {
    return send(res, 502, { error: 'Could not verify your Insights access. Please retry.' });
  }

  const key = process.env.BING_WEBMASTER_API_KEY;
  if (!key) return send(res, 200, {
    configured: false,
    message: 'Bing API key is not configured on the server.',
    setup: 'Generate an API key in Bing Webmaster Tools → Settings → API Access, then add it to the lawbull.in Vercel project as BING_WEBMASTER_API_KEY (Production) and redeploy.'
  });

  try {
    const sites = list(await bing('GetUserSites', key));
    const site = sites.find(s => {
      try { const host = new URL(s.Url).hostname.toLowerCase().replace(/^www\./, ''); return host === 'lawbull.in' && s.IsVerified !== false; }
      catch (_) { return false; }
    });
    if (!site) return send(res, 200, {
      configured: true, connected: false, siteFound: false,
      message: 'The API key works, but no verified lawbull.in property was returned. Add and verify https://lawbull.in/ in this Bing Webmaster account.'
    });

    const siteUrl = site.Url;
    const settled = await Promise.allSettled([
      bing('GetRankAndTrafficStats', key, siteUrl),
      bing('GetQueryStats', key, siteUrl),
      bing('GetPageStats', key, siteUrl),
      bing('GetCrawlStats', key, siteUrl)
    ]);
    const unwrap = i => settled[i].status === 'fulfilled' ? list(settled[i].value) : [];
    const traffic = unwrap(0), queries = unwrap(1), pages = unwrap(2), crawl = unwrap(3);
    const cutoff = Date.now() - 28 * 86400000;
    const recent = traffic.filter(x => dateMs(x.Date) >= cutoff);
    const total = rows => rows.reduce((a, x) => ({ clicks: a.clicks + num(x.Clicks), impressions: a.impressions + num(x.Impressions) }), { clicks: 0, impressions: 0 });
    const totals = total(recent);
    const queryRows = queries.map(x => ({
      query: String(x.Query || x.Keyword || ''),
      clicks: num(x.Clicks), impressions: num(x.Impressions),
      ctr: num(x.Impressions) ? num(x.Clicks) / num(x.Impressions) : 0,
      averagePosition: num(x.AvgImpressionPosition || x.AverageImpressionPosition || x.AvgPosition)
    })).filter(x => x.query).sort((a, b) => b.impressions - a.impressions).slice(0, 10);
    const pageRows = pages.map(x => ({
      page: String(x.Query || x.Url || x.Page || ''),
      clicks: num(x.Clicks), impressions: num(x.Impressions),
      averagePosition: num(x.AvgImpressionPosition || x.AverageImpressionPosition || x.AvgPosition)
    })).filter(x => x.page).sort((a, b) => b.impressions - a.impressions).slice(0, 10);
    const crawlIssues = crawl.slice(0, 10).map(x => ({
      date: x.Date || x.date || null,
      pagesCrawled: num(x.CrawledPages || x.PagesCrawled),
      errors: num(x.CrawlErrors || x.Errors)
    }));
    return send(res, 200, {
      configured: true, connected: true, site: siteUrl, verified: site.IsVerified !== false,
      range: { days: 28 }, totals, daily: recent.map(x => ({ date: new Date(dateMs(x.Date)).toISOString().slice(0, 10), clicks: num(x.Clicks), impressions: num(x.Impressions) })).sort((a,b)=>a.date.localeCompare(b.date)),
      queries: queryRows, pages: pageRows, crawl: crawlIssues,
      partial: settled.some(x => x.status === 'rejected'),
      warnings: settled.map((x,i)=>x.status==='rejected'?['traffic','queries','pages','crawl'][i]+': '+String(x.reason && x.reason.message || 'unavailable'):null).filter(Boolean),
      fetchedAt: new Date().toISOString()
    });
  } catch (error) {
    const status = error.status === 401 || error.status === 403 ? 502 : 502;
    const message = /InvalidApiKey/i.test(error.message) ? 'Bing rejected the API key. Generate a new key in Bing Webmaster Tools → Settings → API Access.' : error.message;
    return send(res, status, { configured: true, error: message });
  }
};
