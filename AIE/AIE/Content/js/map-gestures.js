/* SAIRH exhibition map: move it the way people expect.
   Two fingers pinch to zoom, one finger (or the mouse) drags it when it is zoomed, double tap or double click
   zooms in on that spot, a trackpad pinch or Ctrl + wheel zooms, and the buttons zoom around the middle.
   The map is vector, so it stays sharp: only the viewBox changes. At 1x one finger still scrolls the page. */
(function () {
  'use strict';
  var svg = document.getElementById('exhibition-map');
  var card = document.getElementById('sitemapCanvasCard');
  if (!svg || !card) return;
  var B = { x: 0, y: 0, w: 1060, h: 520 }, MAX = 5;
  var v = { x: B.x, y: B.y, w: B.w, h: B.h };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  svg.style.minWidth = '0'; svg.style.transform = 'none'; svg.style.transition = 'none';
  card.classList.add('is-gesture');

  function zoom() { return B.w / v.w; }
  function clamp() {
    v.w = Math.max(B.w / MAX, Math.min(B.w, v.w)); v.h = v.w * B.h / B.w;
    v.x = Math.max(B.x, Math.min(B.x + B.w - v.w, v.x)); v.y = Math.max(B.y, Math.min(B.y + B.h - v.h, v.y));
  }
  function apply() {
    clamp(); svg.setAttribute('viewBox', v.x.toFixed(2) + ' ' + v.y.toFixed(2) + ' ' + v.w.toFixed(2) + ' ' + v.h.toFixed(2));
    var z = zoom(); card.classList.toggle('is-zoomed', z > 1.02);
    svg.style.touchAction = z > 1.02 ? 'none' : 'pan-y';
    var lab = card.querySelector('.map-zoom-chip'); if (lab) lab.textContent = Math.round(z * 100) + '%';
  }
  function toSvg(cx, cy) { var r = svg.getBoundingClientRect(); return { x: v.x + (cx - r.left) / r.width * v.w, y: v.y + (cy - r.top) / r.height * v.h, fx: (cx - r.left) / r.width, fy: (cy - r.top) / r.height }; }
  function zoomAt(factor, cx, cy) {
    var p = toSvg(cx, cy), nw = Math.max(B.w / MAX, Math.min(B.w, v.w / factor));
    v.w = nw; v.h = nw * B.h / B.w; v.x = p.x - p.fx * v.w; v.y = p.y - p.fy * v.h; apply();
  }
  function centre() { var r = svg.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function glide(to) {
    if (reduce) { v = to; apply(); return; }
    var from = { x: v.x, y: v.y, w: v.w }, t0 = performance.now(), D = 320;
    (function step(t) {
      var k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
      v.w = from.w + (to.w - from.w) * e; v.h = v.w * B.h / B.w; v.x = from.x + (to.x - from.x) * e; v.y = from.y + (to.y - from.y) * e; apply();
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* the buttons (the page's own onclick names) */
  window.zoomMap = function (f) { var c = centre(); zoomAt(f > 1 ? 1.5 : 1 / 1.5, c.x, c.y); };
  window.resetMapZoom = function () { glide({ x: B.x, y: B.y, w: B.w, h: B.h }); };
  window.zoomToBooth = function (code) {
    var r = document.getElementById('rect-' + code); if (!r) return;
    var x = +r.getAttribute('x') + (+r.getAttribute('width')) / 2, y = +r.getAttribute('y') + (+r.getAttribute('height')) / 2, w = B.w / 3;
    glide({ x: x - w / 2, y: y - (w * B.h / B.w) / 2, w: w });
  };

  /* fingers and mouse */
  var ptrs = {}, last = null, moved = 0, lastTap = 0, lastTapAt = null;
  function two() { var k = Object.keys(ptrs); return k.length === 2 ? [ptrs[k[0]], ptrs[k[1]]] : null; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  svg.addEventListener('pointerdown', function (e) {
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; moved = 0;
    try { svg.setPointerCapture(e.pointerId); } catch (x) {}
    var t = two(); last = t ? { d: dist(t[0], t[1]), cx: (t[0].x + t[1].x) / 2, cy: (t[0].y + t[1].y) / 2 } : { x: e.clientX, y: e.clientY };
    if (e.pointerType === 'mouse') svg.classList.add('is-drag');
  });
  svg.addEventListener('pointermove', function (e) {
    var p = ptrs[e.pointerId]; if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    var t = two(), r = svg.getBoundingClientRect();
    if (t) {
      var d = dist(t[0], t[1]), cx = (t[0].x + t[1].x) / 2, cy = (t[0].y + t[1].y) / 2;
      if (last && last.d) { zoomAt(d / last.d, cx, cy); v.x -= (cx - last.cx) / r.width * v.w; v.y -= (cy - last.cy) / r.height * v.h; apply(); }
      last = { d: d, cx: cx, cy: cy }; moved = 99; hideTip();
    } else if (zoom() > 1.02 && last && last.x !== undefined) {
      var dx = e.clientX - last.x, dy = e.clientY - last.y; moved += Math.abs(dx) + Math.abs(dy);
      v.x -= dx / r.width * v.w; v.y -= dy / r.height * v.h; last = { x: e.clientX, y: e.clientY }; apply(); if (moved > 6) hideTip();
    }
  });
  function end(e) {
    var had = ptrs[e.pointerId]; delete ptrs[e.pointerId]; svg.classList.remove('is-drag');
    var k = Object.keys(ptrs); last = k.length === 1 ? { x: ptrs[k[0]].x, y: ptrs[k[0]].y } : null;
    if (!had) return;
    /* a quick second tap on the same spot zooms in there (or back out) */
    if (e.type === 'pointerup' && moved < 8 && !k.length) {
      var now = Date.now();
      if (now - lastTap < 320 && lastTapAt && Math.hypot(e.clientX - lastTapAt.x, e.clientY - lastTapAt.y) < 28) { zoom() > 2.2 ? window.resetMapZoom() : zoomAt(2, e.clientX, e.clientY); lastTap = 0; moved = 99; }
      else { lastTap = now; lastTapAt = { x: e.clientX, y: e.clientY }; }
    }
  }
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  function hideTip() { if (typeof window.hideBoothTooltip === 'function') window.hideBoothTooltip(); }
  /* a drag that ends on a booth must not open it */
  svg.addEventListener('click', function (e) { if (moved > 6) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);
  svg.addEventListener('dblclick', function (e) { e.preventDefault(); });

  /* trackpad pinch and Ctrl + wheel zoom; a plain wheel still scrolls the page */
  svg.addEventListener('wheel', function (e) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
  }, { passive: false });

  /* a search that finds one booth brings it into view */
  var inp = document.getElementById('mapSearchInput');
  if (inp) inp.addEventListener('input', function () {
    clearTimeout(inp._z); inp._z = setTimeout(function () {
      var m = document.querySelectorAll('#booths-layer .booth-rect.highlighted-match');
      if (inp.value.trim() && m.length === 1) window.zoomToBooth(m[0].id.replace('rect-', ''));
      else if (!inp.value.trim()) window.resetMapZoom();
    }, 350);
  });

  /* the zoom chip + hint inside the map */
  var chip = document.createElement('div'); chip.className = 'map-zoom-hint';
  var AR = document.documentElement.getAttribute('dir') === 'rtl';
  chip.innerHTML = '<i class="bi bi-zoom-in" aria-hidden="true"></i><span>' + (AR ? 'اضغط بإصبعين للتكبير' : 'Pinch to zoom') + '</span><b class="map-zoom-chip">100%</b>';
  card.appendChild(chip);
  apply();
})();
