/* Instant page changes: fallback prefetch for browsers without Speculation Rules. */
(function () {
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) return;
  var done = {};
  function hint(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.origin !== location.origin) return;
    if (a.pathname === location.pathname || /^\/(api|admin)\//i.test(a.pathname)) return;
    if (done[a.pathname + a.search]) return;
    done[a.pathname + a.search] = 1;
    var l = document.createElement('link');
    l.rel = 'prefetch'; l.href = a.href;
    document.head.appendChild(l);
  }
  document.addEventListener('pointerover', hint, { passive: true });
  document.addEventListener('touchstart', hint, { passive: true });
})();
