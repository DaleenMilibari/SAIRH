/* SAIRH page tops: each page's object answers a finger or a mouse.
   Hover or touch: the object leans toward the pointer; each part lifts and names itself;
   a click or tap takes the person to what the part stands for. Decorative, so it stays out of the keyboard
   order (the same places are linked in the page). Calm: no motion when Reduced Motion is on. */
(function () {
  'use strict';
  var art = document.querySelector('.pt-art');
  if (!art) return;
  var AR = document.documentElement.getAttribute('dir') === 'rtl';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function base(src) { return (src || '').split('/').pop().split('?')[0].toLowerCase(); }
  function go(sel) { var t = $(sel); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); return !!t; }

  /* lean toward the pointer */
  var raf = 0, px = 0, py = 0;
  function lean() { raf = 0; art.style.setProperty('--px', px.toFixed(3)); art.style.setProperty('--py', py.toFixed(3)); }
  function move(e) {
    var r = art.getBoundingClientRect();
    px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2));
    py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2));
    if (!reduce && !raf) raf = requestAnimationFrame(lean);
  }
  function rest() { px = 0; py = 0; if (!raf) raf = requestAnimationFrame(lean); }
  art.addEventListener('pointermove', move);
  art.addEventListener('pointerleave', rest);
  art.addEventListener('pointercancel', rest);

  /* one part at a time is "on" (hover, or the last tap) */
  var parts = $$('.pt-faces > span, .pt-leaf, .pt-rings g, .pt-floor .booth, .pt-orbit .pt-logo, .pt-orbit .pt-hub, .pt-card');
  function on(el) { parts.forEach(function (p) { p.classList.toggle('is-on', p === el); }); art.classList.toggle('has-on', !!el); }
  parts.forEach(function (p) {
    p.addEventListener('pointerenter', function () { on(p); });
    p.addEventListener('pointerleave', function () { if (p.classList.contains('is-on')) on(null); });
  });
  document.addEventListener('pointerdown', function (e) { if (!art.contains(e.target)) on(null); });

  /* speakers: the face names itself; a tap opens that speaker */
  var faces = $$('.pt-faces > span');
  if (faces.length) {
    var src = art.getAttribute('data-src') || (document.currentScript && document.currentScript.getAttribute('data-speakers'));
    var list = [];
    function label() {
      faces.forEach(function (f) {
        var img = $('img', f); var m = list.filter(function (s) { return base(s.ImagePath) === base(img.getAttribute('src')); })[0];
        if (m) { f.setAttribute('data-name', AR ? m.FullNameAr : m.FullNameEn); f.setAttribute('data-key', m.FullNameEn); }
      });
    }
    var s = document.currentScript || $('script[data-speakers]');
    var url = s && s.getAttribute('data-speakers');
    if (url && window.fetch) fetch(url).then(function (r) { return r.json(); }).then(function (d) { list = d; label(); }).catch(function () {});
    faces.forEach(function (f) {
      f.addEventListener('click', function () {
        if (!f.classList.contains('is-on') || !f.getAttribute('data-key')) { on(f); }
        var k = (f.getAttribute('data-key') || '').toLowerCase();
        var card = $$('.speaker-card').filter(function (c) { return k && c.textContent.toLowerCase().indexOf(k) > -1; })[0];
        var btn = card && $('.btn-speaker-detail', card);
        if (btn && f.dataset.tapped === '1') { f.dataset.tapped = ''; btn.click(); }
        else { f.dataset.tapped = '1'; setTimeout(function () { f.dataset.tapped = ''; }, 2500); }
      });
    });
  }

  /* program: each leaf goes to its day in the grid */
  $$('.pt-leaf').forEach(function (l, i) {
    l.addEventListener('click', function () {
      var t = $('#program-schedule'); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (location.hash !== '#d' + (i + 1) + '-0900') { try { history.replaceState(null, '', '#d' + (i + 1) + '-0900'); window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (e) {} }
    });
  });

  /* track rings: to that track's sessions */
  $$('.pt-rings g').forEach(function (g, i) {
    g.addEventListener('click', function () { var t = ['a', 'b', 'c'][i]; location.href = (AR ? '../Ar_Sa/' : '') + 'Ceremony?track=' + t + '#program-schedule'; });
  });

  /* exhibition floor: to the map */
  $$('.pt-floor .booth').forEach(function (b) { b.addEventListener('click', function () { go('#sitemapCanvasCard'); }); });

  /* sponsors: the logo names itself; a tap goes to it in the list */
  var NAMES = { 'ruaa': ['RUAA', 'رعى'], 'sdaia': ['SDAIA', 'سدايا'], 'ge': ['GE HealthCare', 'جي إي هيلثكير'], 'aramco-digital': ['Aramco Digital', 'أرامكو الرقمية'], 'philips': ['Philips Healthcare', 'فيليبس'], 'siemens': ['Siemens Healthineers', 'سيمنز هيلثينيرز'], 'rdia': ['RDIA', 'هيئة الأبحاث والتطوير والابتكار'], 'dga': ['DGA', 'هيئة الحكومة الرقمية'], 'moh-seha': ['Ministry of Health', 'وزارة الصحة'], 'kacst': ['KACST', 'مدينة الملك عبدالعزيز للعلوم والتقنية'], 'nca': ['NCA', 'الهيئة الوطنية للأمن السيبراني'], 'saso': ['SASO', 'الهيئة السعودية للمواصفات والمقاييس'], 'sfda': ['SFDA', 'الهيئة العامة للغذاء والدواء'] };
  $$('.pt-orbit .pt-logo').forEach(function (l) {
    var key = base($('img', l).getAttribute('src')).replace(/\.[a-z]+$/, '');
    var n = NAMES[key]; if (n) l.setAttribute('data-name', n[AR ? 1 : 0]);
    l.addEventListener('click', function () {
      var img = $$('.pw-logos img').filter(function (i) { return base(i.getAttribute('src')) === base($('img', l).getAttribute('src')); })[0];
      var li = img && img.closest('li'); if (!li) return;
      li.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      li.classList.remove('pt-ping'); void li.offsetWidth; li.classList.add('pt-ping');
    });
  });

  /* venue: the pin drops again; a tap goes to the map */
  $$('.pt-card').forEach(function (c) { c.addEventListener('click', function () { var a = $('a[href*="google.com/maps"]') || $('.vn-btn'); if (a) a.click(); else go('#venueTitle'); }); });
})();
