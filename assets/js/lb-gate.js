/* LawBull welcome card: a small, closable sign-in invitation.
 *
 * Every page stays fully readable and every enquiry form works without an
 * account, so visitors from Google can read, enquire and become CRM leads.
 * The card does not cover the page or lock scrolling (search engines treat
 * full-screen pop-ups on landing as intrusive). It appears a few seconds after
 * load, once per browser session, and never for signed-in visitors.
 * Only placing an order (/#/checkout) asks for sign-in; that is handled by the
 * SPA's own gate in /index.html.
 */
(function () {
  'use strict';
  var DISMISSED = 'lb_auth_prompt_dismissed';
  var RETURN_TO = 'lb_auth_return_to';
  var SESSION = 'sb-tsyqqzakgpnpjjtaeajq-auth-token';
  var DELAY_MS = 6000;

  function signedIn() {
    try {
      var s = JSON.parse(localStorage.getItem(SESSION) || 'null');
      return !!(s && (s.refresh_token || (s.currentSession && s.currentSession.refresh_token)));
    } catch (e) { return false; }
  }
  function dismissed() { try { return sessionStorage.getItem(DISMISSED) === '1'; } catch (e) { return false; } }
  function remember(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  // In the SPA, stay out of the way on sign-in, dashboard and order pages.
  function quietRoute() { return /^#\/(login|dashboard|checkout|update-password)/.test(location.hash || ''); }

  if (signedIn() || dismissed()) return;

  var card = null;
  function hide(remembered) {
    if (remembered) remember(DISMISSED, '1');
    if (card) { card.remove(); card = null; }
  }

  function show() {
    if (card || signedIn() || dismissed() || quietRoute() || document.getElementById('lb-service-auth-modal')) return;
    var css = document.createElement('style');
    css.textContent =
      '#lb-welcome{position:fixed;right:18px;bottom:18px;z-index:2147482000;width:min(340px,calc(100vw - 24px));background:#fff;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 12px 40px rgba(15,23,42,.18);padding:16px 16px 14px;font-family:inherit;box-sizing:border-box}' +
      '#lb-welcome .lbw-x{position:absolute;top:6px;right:6px;width:32px;height:32px;border:0;background:transparent;color:#475467;font-size:22px;line-height:1;cursor:pointer;border-radius:50%}' +
      '#lb-welcome .lbw-x:hover{background:#f2f4f7}' +
      '#lb-welcome b{display:block;margin:0 28px 4px 0;color:#101828;font-size:15.5px}' +
      '#lb-welcome p{margin:0 0 12px;color:#475467;font-size:13.5px;line-height:1.5}' +
      '#lb-welcome .lbw-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}' +
      '#lb-welcome .lbw-go{background:#0b3b66;color:#fff;font-weight:700;border-radius:8px;padding:9px 14px;font-size:14px;text-decoration:none}' +
      '#lb-welcome .lbw-go:hover{background:#082c4d}' +
      '#lb-welcome .lbw-wa{color:#0b3b66;font-size:13.5px;font-weight:600}' +
      '@media(max-width:560px){#lb-welcome{left:12px;right:12px;bottom:12px;width:auto}}';
    document.head.appendChild(css);
    card = document.createElement('aside');
    card.id = 'lb-welcome';
    card.setAttribute('aria-label', 'Sign in to LawBull');
    card.innerHTML =
      '<button type="button" class="lbw-x" aria-label="Close">×</button>' +
      '<b>Track your requests with LawBull</b>' +
      '<p>Sign in with a one-time code to follow your enquiries, orders and payments. Browsing and enquiries need no account.</p>' +
      '<div class="lbw-row"><a class="lbw-go" href="/#/login">Sign in / Create account</a>' +
      '<a class="lbw-wa" href="https://wa.me/919151670445" target="_blank" rel="noopener">WhatsApp us</a></div>';
    card.querySelector('.lbw-x').addEventListener('click', function () { hide(true); });
    card.querySelector('.lbw-go').addEventListener('click', function () {
      if (location.pathname !== '/') remember(RETURN_TO, location.pathname);
      hide(true);
    });
    document.body.appendChild(card);
  }

  window.addEventListener('hashchange', function () { if (quietRoute()) hide(false); });
  window.addEventListener('lb-auth-session-updated', function () { if (window.lbAuthSession && window.lbAuthSession.user) hide(false); });
  setTimeout(show, DELAY_MS);
})();
