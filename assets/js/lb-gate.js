/* LawBull sign-in prompt for the static pages (the SPA in /index.html has its own).
 *
 * - Service pages (/services/<slug>/ and /global/<slug>/): sign-in is required
 *   to view them. The page keeps its own URL and its content stays in the HTML
 *   (no redirect, nothing removed), so search engines can still index it; a
 *   visitor without a session sees a sign-in window over the page.
 * - Other pages: a closable sign-in window once per browser session, shared
 *   with the SPA's prompt (same sessionStorage key).
 *
 * Signed-in state is read from supabase-js's saved session in localStorage, so
 * these pages do not need to load supabase-js. This is a visitor gate, not a
 * security boundary: enquiries and orders are still checked by Supabase.
 */
(function () {
  'use strict';
  var DISMISSED = 'lb_auth_prompt_dismissed';
  var RETURN_TO = 'lb_auth_return_to';
  var SESSION = 'sb-tsyqqzakgpnpjjtaeajq-auth-token';

  function signedIn() {
    try {
      var s = JSON.parse(localStorage.getItem(SESSION) || 'null');
      return !!(s && (s.refresh_token || (s.currentSession && s.currentSession.refresh_token)));
    } catch (e) { return false; }
  }
  if (signedIn()) return;

  var path = location.pathname;
  var required = /^\/(services|global)\/[^\/]+\/?$/.test(path);
  var dismissed = false;
  try { dismissed = sessionStorage.getItem(DISMISSED) === '1'; } catch (e) {}
  if (!required && dismissed) return;

  function remember(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  var css = document.createElement('style');
  css.textContent =
    '#lb-gate{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;font-family:inherit}' +
    '#lb-gate .lbg-back{position:absolute;inset:0;background:rgba(15,23,42,.62);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}' +
    '#lb-gate .lbg-panel{position:relative;width:min(460px,100%);background:#fff;border:1px solid #e5e7eb;border-radius:14px;box-shadow:0 24px 80px rgba(0,0,0,.25);padding:26px 24px 22px}' +
    '#lb-gate .lbg-x{position:absolute;top:10px;right:10px;width:36px;height:36px;border:1px solid #d1d5db;border-radius:50%;background:#fff;color:#111827;font-size:24px;line-height:1;cursor:pointer}' +
    '#lb-gate .lbg-k{font-size:11px;letter-spacing:.14em;font-weight:700;color:#0b3b66}' +
    '#lb-gate h2{margin:8px 36px 8px 0;font-size:24px;line-height:1.25;color:#111827}' +
    '#lb-gate p{margin:0 0 16px;color:#4b5563;line-height:1.55;font-size:15px}' +
    '#lb-gate .lbg-go{display:block;width:100%;box-sizing:border-box;text-align:center;background:#0b3b66;color:#fff;font-weight:700;border:0;border-radius:8px;padding:13px 16px;font-size:16px;cursor:pointer;text-decoration:none}' +
    '#lb-gate .lbg-go:hover{background:#082c4d}' +
    '#lb-gate .lbg-alt{margin:12px 0 0;font-size:13.5px;text-align:center}' +
    '#lb-gate .lbg-alt a{color:#0b3b66}' +
    'html.lb-gate-open,html.lb-gate-open body{overflow:hidden}';
  document.head.appendChild(css);

  var m = document.createElement('div');
  m.id = 'lb-gate';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.setAttribute('aria-labelledby', 'lb-gate-title');
  m.innerHTML =
    '<div class="lbg-back"></div><section class="lbg-panel">' +
    '<button type="button" class="lbg-x" aria-label="' + (required ? 'Close and go back' : 'Close') + '">×</button>' +
    '<span class="lbg-k">LAWBULL ACCOUNT</span>' +
    '<h2 id="lb-gate-title">' + (required ? 'Sign in to view this service' : 'Sign in to LawBull') + '</h2>' +
    '<p>' + (required
      ? 'Sign in once with a one-time code to see service details, pricing and to place an order. After that you can use the whole website.'
      : 'Sign in once with a one-time code to open any service, send an enquiry or place an order. You can close this and keep browsing.') + '</p>' +
    '<a class="lbg-go" href="/#/login">Sign in / Create account</a>' +
    '<p class="lbg-alt">Need help? <a href="https://wa.me/919151670445" target="_blank" rel="noopener">WhatsApp us</a></p>' +
    '</section>';

  function close() {
    if (required) {
      var ref = document.referrer;
      if (ref && ref.indexOf(location.origin + '/') === 0 && ref !== location.href && history.length > 1) history.back();
      else location.href = '/services/';
      return;
    }
    remember(DISMISSED, '1');
    m.remove();
    document.documentElement.classList.remove('lb-gate-open');
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  m.querySelector('.lbg-go').addEventListener('click', function () {
    remember(RETURN_TO, path);
    remember(DISMISSED, '1'); // do not show the SPA's own prompt over the login page
  });
  m.querySelector('.lbg-x').addEventListener('click', close);
  if (!required) m.querySelector('.lbg-back').addEventListener('click', close);
  document.addEventListener('keydown', onKey);

  function show() {
    document.body.appendChild(m);
    document.documentElement.classList.add('lb-gate-open');
    var go = m.querySelector('.lbg-go');
    if (go && go.focus) go.focus({ preventScroll: true });
  }
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show, { once: true });
})();
