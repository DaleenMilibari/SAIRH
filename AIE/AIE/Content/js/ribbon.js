/* SAIRH Sponsors: each partner group is a slow ribbon.
   It drifts by itself (rows alternate direction; Arabic mirrors), can be dragged or swiped or scrolled by hand,
   rests while a finger, mouse or focus is on it, and drifts on again about two seconds after the last touch.
   The loop has no seam (the logos are repeated). With Reduced Motion it stays a plain swipeable row. */
(function () {
  'use strict';
  var lists = document.querySelectorAll('.pw-logos');
  if (!lists.length) return;
  /* The drift is slow and the person's own choice (touch, drag, wheel) always wins, so it also runs with Reduced Motion on. */
  var reduce = false;
  var RTL = document.documentElement.getAttribute('dir') === 'rtl';
  var SPEED = 26;       // px per second
  var RESUME = 2000;    // ms after the last touch

  Array.prototype.forEach.call(lists, function (ul, row) {
    var items = Array.prototype.slice.call(ul.children);
    var view = document.createElement('div');
    view.className = 'pw-ribbon'; view.setAttribute('dir', 'ltr'); view.tabIndex = 0;
    view.setAttribute('role', 'group'); view.setAttribute('aria-label', (ul.closest('.pw-row').querySelector('h2') || {}).textContent || '');
    ul.parentNode.insertBefore(view, ul); view.appendChild(ul);
    ul.classList.add('is-ribbon');

    var setW = 0, started = false;
    function build() {
      Array.prototype.slice.call(ul.querySelectorAll('[data-clone]')).forEach(function (n) { n.remove(); });
      setW = ul.scrollWidth;
      if (reduce || !setW) return;
      var copies = Math.max(1, Math.ceil((view.clientWidth * 2) / setW));
      for (var c = 0; c < copies; c++) items.forEach(function (li) {
        var k = li.cloneNode(true); k.setAttribute('data-clone', ''); k.setAttribute('aria-hidden', 'true');
        var im = k.querySelector('img'); if (im) { im.loading = 'eager'; }
        ul.appendChild(k);
      });
    }
    function start() { if (started) return; started = true; build(); view.scrollLeft = row % 2 === 0 ? 0 : setW; }
    var dir = (row % 2 === 0 ? 1 : -1) * (RTL ? -1 : 1);

    var paused = false, hold = 0, last = 0, pos = 0, drag = null, dragged = false;
    function pause() { paused = true; clearTimeout(hold); }
    function later() { clearTimeout(hold); hold = setTimeout(function () { paused = false; pos = view.scrollLeft; }, RESUME); }
    function wrap() { if (!setW) return; if (view.scrollLeft >= setW * 2) view.scrollLeft -= setW; else if (view.scrollLeft <= 0) view.scrollLeft += setW; }

    function tick(t) {
      requestAnimationFrame(tick);
      var dt = Math.min(250, t - (last || t)); last = t;
      if (!started || reduce || paused || document.hidden || !setW) return;
      if (Math.abs(view.scrollLeft - pos) > 2) pos = view.scrollLeft;   // someone moved it by hand
      pos += dir * SPEED * dt / 1000;                                  // keep the fraction: browsers round scrollLeft
      view.scrollLeft = pos;
      if (pos >= setW * 2) { pos -= setW; view.scrollLeft = pos; } else if (pos <= 0) { pos += setW; view.scrollLeft = pos; }
    }

    ['touchstart', 'keydown'].forEach(function (ev) { view.addEventListener(ev, function () { pause(); }, { passive: true }); });
    ['touchend', 'touchcancel'].forEach(function (ev) { view.addEventListener(ev, later, { passive: true }); });
    view.addEventListener('wheel', function () { pause(); later(); }, { passive: true });
    view.addEventListener('keyup', later);
    view.addEventListener('scroll', function () { if (paused) { wrap(); } }, { passive: true });

    /* a mouse can drag it too (a finger already scrolls it) */
    view.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, s: view.scrollLeft }; dragged = false; pause(); view.classList.add('is-drag'); view.setPointerCapture(e.pointerId);
    });
    view.addEventListener('pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x; if (Math.abs(dx) > 4) dragged = true; view.scrollLeft = drag.s - dx; wrap();
    });
    function up(e) { if (!drag) return; drag = null; view.classList.remove('is-drag'); try { view.releasePointerCapture(e.pointerId); } catch (x) {} later(); }
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    view.addEventListener('click', function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);

    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) start(); }); }) : null;
    if (io) io.observe(view); else start();
    window.addEventListener('resize', function () { if (!started) return; var f = view.scrollLeft / (setW || 1); build(); view.scrollLeft = f * setW; pos = view.scrollLeft; });
    requestAnimationFrame(tick);
  });
})();
