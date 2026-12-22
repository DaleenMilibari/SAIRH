/* SAIRH home: floating 3D demo phone. Pictures of the real app (Content/images/phone), simple taps, fun notifications.
   Nothing here is the app itself; the app is on the store. */
(function () {
  'use strict';
  var pd = document.getElementById('pd');
  if (!pd) return;
  var hero = document.getElementById('glHero');
  var body = pd.querySelector('.pd-body'), front = pd.querySelector('.pd-front'), screen = pd.querySelector('.pd-screen');
  var hits = pd.querySelector('.pd-hits'), count = pd.querySelector('.pd-count'), note = pd.querySelector('.pd-note');
  var noteT = note.querySelector('.pd-nt'), noteTime = note.querySelector('.pd-nh span'), sr = pd.querySelector('.pd-sr');
  var base = pd.getAttribute('data-base');
  var rtl = document.documentElement.dir === 'rtl';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var weak = !!(conn.saveData || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2));
  var plang = pd.getAttribute('data-lang') === 'ar' ? 'ar' : 'en';
  var lite = window.matchMedia('(pointer: coarse), (max-width: 991px)').matches; /* phones and tablets: cheaper drawing */
  var cur = 'home', lastTab = 'home', busy = false, cache = {};

  var TABS = ['home', 'program', 'pass', 'map', 'passport'];
  var ALL = TABS.concat(['account', 'assistant']);
  var T = {
    en: { home: 'Home', program: 'Program', pass: 'Pass', map: 'Map', passport: 'Passport', assistant: 'Assistant', account: 'Account', back: 'Back', lang: 'Switch the demo phone to Arabic', now: 'now', screen: 'screen',
      hint: 'Open the app screen: ' },
    ar: { home: 'الرئيسية', program: 'البرنامج', pass: 'بطاقتي', map: 'الخريطة', passport: 'الجواز', assistant: 'المساعد', account: 'حسابك', back: 'رجوع', lang: 'تبديل الهاتف التجريبي إلى الإنجليزية', now: 'الآن', screen: 'شاشة',
      hint: 'فتح شاشة التطبيق: ' }
  };
  var LINES = {
    en: ['This is not real! The real app is coming soon.', 'Nice tap. The real app does so much more.', 'Psst, this phone is made of pixels.', 'Still a picture. Your real pass lives in the app.',
      'Plot twist: the real one works even better.', 'Breaking news: you tapped a screenshot.', 'The coffee is real. This phone is not.', 'In the real app, the booths stamp your passport.',
      'No stamps here, only in the real app.', 'Our robots are still practising.', 'Tip: the real app scrolls too.', 'Fun fact: this phone is pretend, the summit is real.'],
    ar: ['هذا ليس حقيقيًا! التطبيق الحقيقي قريبًا.', 'لمسة جميلة. التطبيق الحقيقي يفعل أكثر بكثير.', 'همسة: هذا الهاتف مصنوع من البكسلات.', 'ما زالت صورة. بطاقتك الحقيقية داخل التطبيق.',
      'مفاجأة: النسخة الحقيقية تعمل أفضل.', 'خبر عاجل: لمستَ لقطة شاشة.', 'القهوة حقيقية، أما هذا الهاتف فلا.', 'في التطبيق الحقيقي تختم الأجنحة جواز البحث.',
      'لا أختام هنا، بل في التطبيق الحقيقي.', 'الروبوتات ما زالت تتدرب.', 'نصيحة: في التطبيق الحقيقي يمكنك التمرير أيضًا.', 'معلومة: هذا الهاتف تمثيلي، أما القمة فحقيقية.']
  };

  /* Geometry of the app's own buttons, in the app's 390 x 844 screen units. */
  var W = 390, H = 844, SLOT = [4, 80, 157, 233, 310];
  var HEAD = {
    en: { chat: [220, 7, 44, 44], account: [268, 7, 44, 44], lang: [316, 7, 66, 44], back: [8, 7, 44, 44], brand: [8, 7, 110, 44], brand2: [56, 7, 110, 44] },
    ar: { chat: [132, 7, 44, 44], account: [84, 7, 44, 44], lang: [8, 7, 72, 44], back: [338, 7, 44, 44], brand: [272, 7, 110, 44], brand2: [224, 7, 110, 44] }
  };
  var DIGITS = { en: { x: [112.4, 195, 277.6], y: 441 }, ar: { x: [277.6, 195, 112.4], y: 476.4 } };

  function rectsFor(screen) {
    var hd = HEAD[plang], l = [], sub = screen === 'account' || screen === 'assistant';
    if (sub) l.push({ k: 'back', r: hd.back, go: lastTab });
    l.push({ k: 'brand', r: sub ? hd.brand2 : hd.brand, go: 'home', label: T[plang].home });
    if (screen !== 'assistant') l.push({ k: 'assistant', r: hd.chat, go: 'assistant' });
    l.push({ k: 'account', r: hd.account, go: 'account' });
    l.push({ k: 'lang', r: hd.lang, lang: true });
    TABS.forEach(function (n, i) {
      var slot = plang === 'ar' ? 4 - i : i;
      l.push({ k: n, r: n === 'pass' ? [SLOT[slot], 746, 76, 94] : [SLOT[slot], 784, 76, 56], go: n });
    });
    return l;
  }

  function buildHits() {
    hits.textContent = '';
    rectsFor(cur).forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pd-hit'; b.setAttribute('data-k', o.k);
      b.style.cssText = 'left:' + (o.r[0] / W * 100).toFixed(2) + '%;top:' + (o.r[1] / H * 100).toFixed(2) + '%;width:' + (o.r[2] / W * 100).toFixed(2) + '%;height:' + (o.r[3] / H * 100).toFixed(2) + '%';
      var lab = o.k === 'lang' ? T[plang].lang : (o.label || T[plang][o.k]);
      b.setAttribute('aria-label', (o.k === 'lang' || o.k === 'back') ? lab : T[plang].hint + lab);
      if (TABS.indexOf(o.k) > -1 && o.k === cur) b.setAttribute('aria-current', 'page');
      b.addEventListener('click', function (e) { e.stopPropagation(); act(o); });
      hits.appendChild(b);
    });
  }

  /* pictures */
  function key(n, l) { return (l || plang) + '-' + n; }
  function load(n) {
    var k = key(n);
    if (cache[k]) return cache[k];
    cache[k] = new Promise(function (res) {
      var im = new Image();
      im.className = 'pd-img'; im.width = 585; im.height = 1266; im.decoding = 'async'; im.alt = ''; im.draggable = false;
      /* decoded before it slides in, so the first tap does not stutter */
      im.onload = function () { if (im.decode) im.decode().then(function () { res(im); }, function () { res(im); }); else res(im); };
      im.onerror = function () { delete cache[k]; res(null); };
      im.src = base + k + '.webp';
    });
    return cache[k];
  }
  function warm() {
    if (weak) return;
    var i = 0;
    (function next() {
      if (i >= ALL.length) return;
      load(ALL[i++]);
      setTimeout(next, 250);
    })();
  }

  function digits() {
    var left = Math.max(0, Date.UTC(2027, 2, 28, 6, 0, 0) - Date.now());
    var d = Math.floor(left / 86400000), h = Math.floor(left % 86400000 / 3600000), m = Math.floor(left % 3600000 / 60000);
    var v = [String(d), h < 10 ? '0' + h : String(h), m < 10 ? '0' + m : String(m)];
    var el = count.children, g = DIGITS[plang];
    for (var i = 0; i < 3; i++) {
      el[i].textContent = v[i];
      el[i].style.left = (g.x[i] / W * 100).toFixed(2) + '%'; el[i].style.top = (g.y / H * 100).toFixed(2) + '%';
    }
  }
  setInterval(function () { if (cur === 'home') digits(); }, 20000);

  /* changing screens */
  function dirOf(from, to) {
    var a = TABS.indexOf(from), b = TABS.indexOf(to), sub = function (s) { return s === 'account' || s === 'assistant'; };
    var fwd = sub(to) ? true : sub(from) ? false : b > a;
    return (plang === 'ar' ? -1 : 1) * (fwd ? 1 : -1);
  }
  function show(to, silent) {
    if (to === cur && !silent) return;
    if (busy) return;
    busy = true;
    var from = cur;
    load(to).then(function (im) {
      if (!im) { busy = false; return; }
      var old = screen.querySelector('.pd-img.on');
      im.alt = '';
      if (to !== cur || silent) { /* proceed */ }
      cur = to;
      if (TABS.indexOf(to) > -1) lastTab = to;
      pd.setAttribute('data-screen', to);
      im.classList.add('on');
      screen.insertBefore(im, count);
      buildHits(); digits();
      sr.textContent = T[plang][to] + ' ' + T[plang].screen;
      var d = silent ? 0 : dirOf(from, to), fin = function () { if (old && old !== im) { old.classList.remove('on'); if (old.parentNode) old.parentNode.removeChild(old); } busy = false; };
      if (!old || silent || !im.animate) { fin(); return; }
      var t = reduce ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateX(' + (d * 100) + '%)' }, { transform: 'none' }];
      var a = im.animate(t, { duration: reduce ? 140 : 240, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
      if (!reduce) old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(' + (-d * 22) + '%)', opacity: .55 }], { duration: 240, easing: 'ease-out', fill: 'both' });
      a.onfinish = function () { a.cancel(); fin(); };
      setTimeout(fin, 420);
    });
  }

  function flip() {
    plang = plang === 'ar' ? 'en' : 'ar';
    pd.setAttribute('data-plang', plang);
    var old = screen.querySelector('.pd-img.on');
    load(cur).then(function (im) {
      if (!im) return;
      im.classList.add('on'); screen.insertBefore(im, count);
      if (old && old.parentNode) old.parentNode.removeChild(old);
      buildHits(); digits();
      if (!weak) { var i = 0; (function nx() { if (i < ALL.length) { load(ALL[i++]); setTimeout(nx, 250); } })(); }
    });
  }

  /* notifications */
  var li = -1, order = [], hideT = 0, first = true;
  function pick() {
    var n = LINES[plang].length;
    if (first) { first = false; li = 0; return 0; }
    var j; do { j = Math.floor(Math.random() * n); } while (j === li && n > 1);
    li = j; return j;
  }
  function notify() {
    noteT.textContent = LINES[plang][pick()];
    noteTime.textContent = T[plang].now;
    note.setAttribute('dir', plang === 'ar' ? 'rtl' : 'ltr');
    note.classList.add('show');
    clearTimeout(hideT); hideT = setTimeout(hide, 3600);
  }
  function hide() { note.classList.remove('show'); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });

  function act(o) {
    pd.classList.add('used');
    if (o.lang) flip(); else if (o.go) show(o.go);
  }
  screen.addEventListener('click', function () { pd.classList.add('used'); notify(); });

  /* 3D body: the pose follows the pointer or finger, eased */
  var BASE = rtl ? 16 : -16, ry = BASE, rx = 4, tY = BASE, tX = 4, tRaf = 0, tLast = 0;
  function pose() {
    body.style.transform = 'rotateY(' + ry.toFixed(2) + 'deg) rotateX(' + rx.toFixed(2) + 'deg)';
    if (!lite) pd.style.setProperty('--gx', (50 + (ry - BASE) * 2.2).toFixed(1));
  }
  function loop(now) {
    tRaf = 0;
    var dt = Math.min((now - (tLast || now)) / 1000, .1) || .016; tLast = now;
    var k = Math.min(1, dt * 6);
    ry += (tY - ry) * k; rx += (tX - rx) * k; pose();
    if (Math.abs(tY - ry) + Math.abs(tX - rx) > .04) { tRaf = requestAnimationFrame(loop); } else tLast = 0;
  }
  function aimAt(cx, cy) {
    var r = hero.getBoundingClientRect(); if (!r.width) return;
    var sb = pd.querySelector('.pd-stage').getBoundingClientRect(), m = 36;
    if (cx > sb.left - m && cx < sb.right + m && cy > sb.top - m && cy < sb.bottom + m) { rest(); return; } /* the phone holds still while you aim at it */
    var nx = (cx - r.left) / r.width - .5, ny = (cy - r.top) / r.height - .5;
    tY = Math.max(-34, Math.min(34, BASE + nx * 24)); tX = Math.max(-8, Math.min(14, 4 - ny * 16));
    if (!tRaf) tRaf = requestAnimationFrame(loop);
  }
  function rest() { tY = BASE; tX = 4; if (!tRaf) tRaf = requestAnimationFrame(loop); }
  if (hero) {
    hero.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') aimAt(e.clientX, e.clientY); }, { passive: true });
    hero.addEventListener('pointerleave', rest, { passive: true });
    /* a finger: the phone turns toward a tap, not while the page is being scrolled */
    var downX = 0, downY = 0;
    hero.addEventListener('touchstart', function (e) { var t = e.touches[0]; if (t) { downX = t.clientX; downY = t.clientY; } }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0];
      if (!t || Math.abs(t.clientX - downX) + Math.abs(t.clientY - downY) > 12) return;
      aimAt(t.clientX, t.clientY); setTimeout(rest, 900);
    }, { passive: true });
  }

  /* build the rim (the phone's thickness) and buttons */
  var ins = front, i, s;
  for (i = 11; i >= 1; i -= lite ? 3 : 1) { s = document.createElement('span'); s.className = 'pd-rim' + (i === 11 ? ' back' : ''); s.style.setProperty('--i', i + 1 > 12 ? 12 : i + 1); body.insertBefore(s, ins); }
  [['left', '16%', '5%'], ['left', '24%', '9%'], ['right', '25%', '12%']].forEach(function (k) {
    s = document.createElement('span'); s.className = 'pd-key'; s.style[k[0]] = 'calc(var(--pw) * -.0075)'; s.style.top = k[1]; s.style.height = k[2]; body.insertBefore(s, ins);
  });

  /* rest the float when the phone is off the screen or the page is moving under a finger */
  var away = false, scrolling = 0;
  function still() { pd.classList.toggle('rest', away || !!scrolling || document.hidden); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { away = !en[en.length - 1].isIntersecting; still(); }).observe(pd);
  if (lite) window.addEventListener('scroll', function () {
    var first = !scrolling;
    clearTimeout(scrolling); scrolling = setTimeout(function () { scrolling = 0; still(); }, 180);
    if (first) still();
  }, { passive: true });
  document.addEventListener('visibilitychange', still);

  /* start */
  pd.setAttribute('data-plang', plang);
  pd.setAttribute('data-screen', 'home');
  var first0 = screen.querySelector('.pd-img');
  if (first0) first0.classList.add('on');
  buildHits(); digits(); pose();
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) { if (en[en.length - 1].isIntersecting) { io.disconnect(); setTimeout(warm, 600); } }, { rootMargin: '200px' });
    io.observe(pd);
  } else setTimeout(warm, 2500);
})();
