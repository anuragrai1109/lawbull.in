/* LawBull analytics: Google Tag Manager loads only after the visitor opts in.
   Shared by the homepage app and public static pages. The GTM container must
   contain a Google tag for G-PP43L664V9 with send_page_view set to false.
   No form values, names, email addresses, phone numbers or account details
   are sent to analytics. */
(function () {
  var GTM_ID = 'GTM-NLFX6K4H';
  var KEY = 'lawbull_analytics_consent';

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });
  window.lbGaLoaded = false;

  function getChoice() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setChoice(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function pagePath() {
    var path = location.pathname;
    if (location.hash && location.hash.indexOf('#/') === 0) {
      var route = location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
      return path + '#/' + route;
    }
    return path;
  }

  function trackPageView() {
    if (!window.lbGaLoaded) return;
    var p = pagePath();
    window.gtag('event', 'page_view', {
      page_title: document.title,
      page_location: location.origin + p,
      page_path: p
    });
  }

  function enable() {
    if (window.lbGaLoaded) return;
    window.lbGaLoaded = true;
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID);
    document.head.appendChild(s);
    trackPageView();
  }

  function deleteGaCookies() {
    var host = location.hostname;
    var root = host.replace(/^www\./, '');
    var domains = ['', host, '.' + host, '.' + root];
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0) {
        domains.forEach(function (d) {
          document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  function disable() {
    window.lbGaLoaded = false;
    window.gtag('consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    deleteGaCookies();
  }

  function showBanner() {
    if (document.getElementById('lb-analytics-consent')) return;
    var b = document.createElement('aside');
    b.id = 'lb-analytics-consent';
    b.setAttribute('role', 'region');
    b.setAttribute('aria-label', 'Analytics preferences');
    b.style.cssText = 'position:fixed;z-index:1000;left:16px;right:16px;bottom:16px;max-width:760px;margin:0 auto;padding:16px 18px;background:#fff;color:#2a1f55;border:1px solid #d6c9ff;border-radius:14px;box-shadow:0 12px 36px #24104a33;font:13px/1.55 Arial,sans-serif;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap';
    b.innerHTML = '<div style="flex:1;min-width:220px">LawBull uses optional Google Analytics to understand how the website is used. It stays off unless you allow it, and you can change your choice at any time from "Analytics preferences" at the bottom of every page. No enquiry form values or account details are sent to analytics. <a href="/privacy-policy/#cookies-and-tracking" style="color:#6d28d9;text-decoration:underline">Privacy policy</a></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="lb-analytics-reject" style="padding:9px 13px;border:1px solid #7c3aed;border-radius:8px;background:#fff;color:#4c1d95;cursor:pointer">Reject optional</button><button type="button" id="lb-analytics-accept" style="padding:9px 13px;border:0;border-radius:8px;background:#7c3aed;color:#fff;cursor:pointer">Allow analytics</button></div>';
    document.body.appendChild(b);
    document.getElementById('lb-analytics-accept').addEventListener('click', function () { setChoice('granted'); b.remove(); enable(); });
    document.getElementById('lb-analytics-reject').addEventListener('click', function () { setChoice('denied'); b.remove(); disable(); });
  }

  function addPreferencesLink() {
    var footer = document.querySelector('footer');
    if (!footer) return;
    var placed = footer.querySelector('.lb-analytics-prefs');
    if (placed) {
      if (!placed.getAttribute('data-bound')) {
        placed.setAttribute('data-bound', '1');
        placed.addEventListener('click', function (ev) { ev.preventDefault(); showBanner(); });
      }
      return;
    }
    var anchors = footer.querySelectorAll('a[href="/refund-policy/"], a[href="/terms-of-service/"]');
    var after = anchors[anchors.length - 1];
    var a = document.createElement('a');
    a.href = '#analytics-preferences';
    a.className = 'lb-analytics-prefs';
    a.textContent = 'Analytics preferences';
    a.addEventListener('click', function (ev) { ev.preventDefault(); showBanner(); });
    if (after && after.parentNode) {
      if (after.parentNode.tagName === 'P') after.parentNode.insertBefore(document.createTextNode(' · '), after.nextSibling);
      after.parentNode.insertBefore(a, after.nextSibling && after.parentNode.tagName === 'P' ? after.nextSibling.nextSibling : after.nextSibling);
    } else {
      footer.appendChild(a);
    }
  }

  window.lbGaEvent = function (name, params) {
    if (!window.lbGaLoaded || typeof window.gtag !== 'function') return;
    window.gtag('event', name, params || {});
  };
  window.lbOpenAnalyticsPrefs = showBanner;

  /* Contact and form-intent events. Only the page path and a form id are sent:
     never phone numbers, message text or anything typed into a form.
     Leads themselves are counted once, as generate_lead, by the app after a
     successful save; these events only measure intent. */
  function linkKind(a) {
    var href = (a.getAttribute('href') || '').toLowerCase();
    if (href.indexOf('tel:') === 0) return 'click_to_call';
    if (href.indexOf('https://wa.me/') === 0 || href.indexOf('https://api.whatsapp.com/') === 0 || href.indexOf('whatsapp://') === 0) return 'click_whatsapp';
    return null;
  }
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return;
    var kind = linkKind(a);
    if (kind) window.lbGaEvent(kind, { link_page: pagePath() });
  }, true);

  var startedForms = {};
  var SKIP_FORMS = { 'lb-login-form': 1, 'lb-update-password-form': 1 };
  document.addEventListener('focusin', function (ev) {
    var f = ev.target && ev.target.form;
    if (!f) return;
    var id = (f.id || f.getAttribute('name') || 'form').slice(0, 80);
    if (SKIP_FORMS[id] || startedForms[id + '|' + pagePath()]) return;
    startedForms[id + '|' + pagePath()] = true;
    window.lbGaEvent('form_start', { form_id: id, link_page: pagePath() });
  }, true);

  function init() {
    addPreferencesLink();
    var choice = getChoice();
    if (choice === 'granted') enable();
    else if (choice !== 'denied') showBanner();
  }

  window.addEventListener('hashchange', trackPageView);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
