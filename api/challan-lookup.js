'use strict';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://tsyqqzakgpnpjjtaeajq.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_4Ah7E-vJCgjqK5Te2GAouw_8IlthCVB';
const REGISTRATION = /^(?:[A-Z]{2}\d{2}[A-Z]{0,4}\d{1,4}|\d{2}BH\d{4}[A-Z]{1,2})$/;
const trim = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

async function lookup(url, token, registration) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + token},
    redirect: 'error',
    body: JSON.stringify({vehicle_number: registration}),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('Lookup unavailable');
  const data = await response.json();
  if (!Array.isArray(data?.challans)) throw new Error('Unrecognised lookup response');
  const records = new Map();
  for (const row of data.challans) {
    const number = trim(row?.challanNumber, 90);
    if (!number) throw new Error('Missing challan reference');
    if (row.vehicleNumber && String(row.vehicleNumber).replace(/[^A-Z0-9]/gi, '').toUpperCase() !== registration) {
      throw new Error('Unexpected vehicle in response');
    }
    const rawAmount = row.amount;
    const amount = typeof rawAmount === 'number' || (typeof rawAmount === 'string' && /^\d+(?:\.\d{1,2})?$/.test(rawAmount.trim()))
      ? Number(rawAmount) : NaN;
    records.set(number, {
      number,
      offence: trim(row.offenseName, 200),
      date: /^\d{4}-\d{2}-\d{2}(?:$|T)/.test(row.violationDate || '') ? row.violationDate.slice(0,10) : '',
      status: trim(row.status, 50),
      amount: Number.isFinite(amount) && amount >= 0 ? amount : null
    });
  }
  return {registration, available: true, records: [...records.values()]};
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, {error: 'Use POST for challan lookup.'});
  }
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
    return send(res, 415, {error: 'Send the lookup as JSON.'});
  }
  const sessionToken = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  if (!sessionToken) return send(res, 401, {error: 'Sign in to check challans.'});
  const {registrations, authorised} = req.body || {};
  if (authorised !== true || !Array.isArray(registrations) || !registrations.length || registrations.length > 10 ||
      registrations.some(value => typeof value !== 'string' || !REGISTRATION.test(value))) {
    return send(res, 400, {error: 'Confirm authorisation and enter up to 10 valid vehicle registrations.'});
  }
  try {
    const user = await fetch(SUPABASE_URL + '/auth/v1/user', {
      headers: {apikey: SUPABASE_KEY, Authorization: 'Bearer ' + sessionToken},
      redirect: 'error',
      signal: AbortSignal.timeout(5000)
    });
    if (user.status === 401 || user.status === 403) return send(res, 401, {error: 'Sign in again to check challans.'});
    if (!user.ok) throw new Error('Account check unavailable');
    const token = process.env.PARIVAHAN_API_KEY;
    const upstream = process.env.PARIVAHAN_API_URL;
    if (!token || !upstream || new URL(upstream).protocol !== 'https:') {
      return send(res, 503, {error: 'Live lookup is currently unavailable. You can still request LawBull assistance.'});
    }
    const vehicles = [...new Set(registrations)];
    const outcomes = await Promise.allSettled(vehicles.map(vehicle => lookup(upstream, token, vehicle)));
    const results = outcomes.map((item, index) => item.status === 'fulfilled'
      ? item.value : {registration: vehicles[index], available: false});
    return send(res, 200, {results});
  } catch {
    return send(res, 503, {error: 'Live lookup is currently unavailable. Try again or request LawBull assistance.'});
  }
};
