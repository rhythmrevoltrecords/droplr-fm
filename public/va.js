/* Veska Analytics: one cookieless page view per page. Sends the site, path (no query string), the
   referring site, utm_source/medium/campaign and the screen width to Veska's collector. Sets no
   cookie and stores nothing in the browser. Optional attributes on the script tag:
   data-site="example.com"  (default: this hostname)
   data-only="/,/pricing,/learn"  (count only these paths and anything under them)
   data-skip="/admin,/dashboard"  (never count these paths or anything under them) */
(function () {
  'use strict';
  try {
    var s = document.currentScript, attr = function (k) { return (s && s.getAttribute(k)) || ''; };
    var site = (attr('data-site') || location.hostname).replace(/^www\./, '');
    if (navigator.webdriver || /^(localhost|127\.|192\.168\.|\[::1\])/.test(location.hostname)) return;
    var list = function (v) { return v ? v.split(',').map(function (x) { return x.trim(); }).filter(Boolean) : []; };
    var only = list(attr('data-only')), skip = list(attr('data-skip'));
    var under = function (p, prefixes) {
      return prefixes.some(function (x) { return x === '/' ? p === '/' : p === x || p.indexOf(x.replace(/\/$/, '') + '/') === 0; });
    };
    var URL_ = 'https://owsrkemlkijznqpzfvrc.supabase.co/functions/v1/collect', last = '';
    var send = function () {
      var p = location.pathname || '/';
      if (p === last) return;
      last = p;
      if ((only.length && !under(p, only)) || under(p, skip)) return;
      var q = new URLSearchParams(location.search), u = {};
      ['source', 'medium', 'campaign'].forEach(function (k) { var v = q.get('utm_' + k); if (v) u[k] = v; });
      var body = JSON.stringify({ s: site, p: p, r: document.referrer || '', u: u, w: window.innerWidth || 0 });
      if (navigator.sendBeacon) navigator.sendBeacon(URL_, new Blob([body], { type: 'text/plain' }));
      else fetch(URL_, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' });
    };
    send();
    // Single-page apps change the path without a page load.
    var push = history.pushState;
    history.pushState = function () { var r = push.apply(this, arguments); setTimeout(send, 0); return r; };
    window.addEventListener('popstate', function () { setTimeout(send, 0); });
  } catch (e) { /* analytics must never break a page */ }
})();
