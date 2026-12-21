/* SAIRH Home: the Live Summit Session Hub.
   One schedule (Content/data/agenda.json, built by tools/sync-agenda.mjs) read in Riyadh time, never the visitor's clock.
   Shows a day bar with one row per hall (true session times) and a moving "now" marker, then, per hall, what is
   on Now, what is Next and what comes Later. ?at=2027-03-28T10:15 previews any moment (Riyadh time). */
(function () {
  'use strict';
  var root = document.getElementById('dashboard-section');
  if (!root || !window.fetch) return;

  var AR = (root.getAttribute('data-lang') || '').slice(0, 2) === 'ar';
  var L = AR ? 1 : 0;
  var TZ = '+03:00';
  var HALL_COLOURS = ['a', 'b', 'c'];

  /* ---- words ---- */
  function plural(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    return (n >= 3 && n <= 10 ? few : many).replace('#', n);
  }
  var W = {
    hall: ['Hall #', 'القاعة #'],
    live: ['Live now', 'مباشر الآن'],
    next: ['Next', 'التالية'],
    later: ['Later', 'لاحقًا'],
    more: ['Show # more', 'عرض # أخرى'],
    less: ['Show less', 'عرض أقل'],
    day: ['Day #', 'اليوم #'],
    clock: ['Riyadh time', 'بتوقيت الرياض'],
    program: ['Full program', 'البرنامج الكامل'],
    planTitle: ['The day in order', 'اليوم بالترتيب'],
    soon: ['Title to be confirmed', 'العنوان بانتظار التأكيد'],
    idleBreak: ['No session at the moment', 'لا توجد جلسة حاليًا'],
    nothingLeft: ['No more sessions today', 'لا مزيد من الجلسات اليوم'],
    notStarted: ['Starts at #', 'تبدأ الساعة #'],
    endsIn: ['Ends in #', 'تنتهي بعد #'],
    preview: ['Preview of # ', 'معاينة: # '],
    exit: ['Back to now', 'العودة إلى الآن'],
    open: ['Open in the program', 'فتح في البرنامج'],
    kind: { registration: ['Registration', 'التسجيل'], networking: ['Networking', 'التواصل'], tour: ['Tour', 'الجولة'], ceremony: ['Ceremony', 'الحفل'], closing: ['Closing', 'الختام'], break: ['Break', 'استراحة'], tracks: ['Sessions', 'الجلسات'], showcase: ['Posters and showcase', 'ملصقات وعروض'] },
    details: ['Programme', 'تفاصيل البرنامج'],
    hideDetails: ['Hide programme', 'إخفاء التفاصيل'],
    summitDone: ['The summit has ended. Thank you for joining us.', 'انتهت القمة. شكرًا لحضوركم.'],
    mo: [['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']]
  };
  function w(key, n) { var v = W[key][L]; return n === undefined ? v : v.replace('#', n); }
  /* hall 1 holds track A, and so on: "Hall 1A", the way the signs name it */
  function hallName(n) { return w('hall', n + 'ABC'.charAt(n - 1)); }
  function dur(mins) {
    mins = Math.max(0, Math.round(mins));
    var d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
    if (d >= 1) return AR ? plural(d, 'يوم واحد', 'يومين', '# أيام', '# يومًا') : d + (d === 1 ? ' day' : ' days');
    if (h >= 1) {
      if (AR) return plural(h, 'ساعة واحدة', 'ساعتين', '# ساعات', '# ساعة') + (m ? ' و' + plural(m, 'دقيقة', 'دقيقتين', '# دقائق', '# دقيقة') : '');
      return h + ' h' + (m ? ' ' + m + ' min' : '');
    }
    if (m < 1) return AR ? 'أقل من دقيقة' : 'under a minute';
    return AR ? plural(m, 'دقيقة واحدة', 'دقيقتين', '# دقائق', '# دقيقة') : m + ' min';
  }

  /* ---- time (everything in Riyadh) ---- */
  var atParam = new URLSearchParams(location.search).get('at');
  var shift = 0, previewing = false;
  if (atParam) {
    var t0 = Date.parse(/T\d\d:\d\d$/.test(atParam) ? atParam + ':00' + TZ : atParam + (/[Z+]/.test(atParam) ? '' : TZ));
    if (!isNaN(t0)) { shift = t0 - Date.now(); previewing = true; }
  }
  function now() { return Date.now() + shift; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function at(date, hhmm) { return Date.parse(date + 'T' + hhmm + ':00' + TZ); }
  function mins(hhmm) { return Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)); }
  function hm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function rClock(ms) { var d = new Date(ms + 3 * 3600e3); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }
  function shortDate(date) { var p = date.split('-'); return Number(p[2]) + ' ' + W.mo[L][Number(p[1]) - 1]; }

  /* ---- small helpers ---- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function pick(o) { return o ? (o[AR ? 'ar' : 'en'] || o.en || '') : ''; }
  function $(sel) { return root.querySelector(sel); }

  var DATA, days, sel = 0, manual = false, hall = 1, expanded = {}, planOpen = {}, lastSig = '', refs = {}, hallSet = false, scrolled = false;
  var photoBase = root.getAttribute('data-photos') || '';
  var programUrl = root.getAttribute('data-program') || 'Ceremony';

  fetch(root.getAttribute('data-src'), { credentials: 'same-origin' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(function () { root.classList.add('is-failed'); var s = $('.hub-body'); if (s) s.textContent = ''; var n = $('.hub-fallback'); if (n) n.hidden = false; });

  function start(d) {
    DATA = d;
    days = d.days.map(function (x) {
      var ss = d.sessions.filter(function (s) { return s.day === x.day; });
      var starts = x.blocks.map(function (b) { return mins(b.start); }).concat(ss.map(function (s) { return mins(s.start); }));
      var ends = x.blocks.map(function (b) { return mins(b.end); }).concat(ss.map(function (s) { return mins(s.end); }));
      var lo = Math.min.apply(null, starts), hi = Math.max.apply(null, ends);
      var from = Math.floor(lo / 60) * 60, to = Math.ceil(hi / 60) * 60;
      return { day: x.day, date: x.date, name: x.name, blocks: x.blocks, sessions: ss, from: from, to: to,
               open: at(x.date, hm(lo)), close: at(x.date, hm(hi)), axisStart: at(x.date, hm(from)), axisEnd: at(x.date, hm(to)) };
    });
    build();
    sel = autoDay();
    render(true);
    root.classList.add('is-ready');
    tick();
  }

  function autoDay() {
    var n = now();
    for (var i = 0; i < days.length; i++) if (n < days[i].close) return i;
    return days.length - 1;
  }

  /* ---- the shell, built once ---- */
  function build() {
    var body = $('.hub-body'); body.textContent = '';
    var bar = el('div', 'hub-bar');

    var top = el('div', 'hub-top');
    var sw = el('div', 'hub-days'); sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', AR ? 'اختيار اليوم' : 'Choose the day');
    refs.dayBtns = days.map(function (d, i) {
      var b = el('button', 'hub-dayBtn'); b.type = 'button';
      b.appendChild(el('b', '', w('day', d.day))); b.appendChild(el('small', '', shortDate(d.date)));
      b.addEventListener('click', function () { manual = true; sel = i; scrolled = false; lastSig = ''; render(true); tick(); });
      sw.appendChild(b); return b;
    });
    top.appendChild(sw);
    refs.dayName = el('p', 'hub-dayName'); top.appendChild(refs.dayName);
    var clock = el('p', 'hub-clock'); refs.clock = el('b', 'hub-clockTime'); clock.appendChild(refs.clock); clock.appendChild(el('small', '', w('clock'))); top.appendChild(clock);
    bar.appendChild(top);

    refs.preview = el('p', 'hub-preview'); refs.preview.hidden = true; bar.appendChild(refs.preview);
    refs.state = el('p', 'hub-state'); refs.state.setAttribute('role', 'status'); refs.state.setAttribute('aria-live', 'polite'); bar.appendChild(refs.state);

    refs.scroll = el('div', 'hub-scroll'); refs.scroll.tabIndex = 0; refs.scroll.setAttribute('role', 'group'); refs.scroll.setAttribute('aria-label', AR ? 'مخطط اليوم' : 'Timeline of the day');
    refs.track = el('div', 'hub-track'); refs.scroll.appendChild(refs.track); bar.appendChild(refs.scroll);
    body.appendChild(bar);

    refs.tabs = el('div', 'hub-tabs'); refs.tabs.setAttribute('role', 'tablist'); refs.tabs.setAttribute('aria-label', AR ? 'اختيار القاعة' : 'Choose the hall');
    refs.tabBtns = [1, 2, 3].map(function (n) {
      var b = el('button', 'hub-tab'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('data-c', HALL_COLOURS[n - 1]);
      b.appendChild(el('b', '', hallName(n)));
      b.addEventListener('click', function () { setHall(n, true); });
      b.addEventListener('keydown', function (e) {
        var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (AR) step = -step;
        if (!step) return;
        e.preventDefault(); setHall(((n - 1 + step + 3) % 3) + 1, true);
      });
      refs.tabs.appendChild(b); return b;
    });
    body.appendChild(refs.tabs);

    refs.lanes = el('div', 'hub-lanes'); body.appendChild(refs.lanes);
    refs.plan = el('div', 'hub-plan'); body.appendChild(refs.plan);
    var foot = el('p', 'hub-foot'); var a = el('a', 'hub-more', w('program')); a.href = programUrl; foot.appendChild(a); body.appendChild(foot);

    var x0 = 0;
    refs.lanes.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    refs.lanes.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) < 60 || window.innerWidth > 767) return;
      var step = dx < 0 ? 1 : -1; if (AR) step = -step;
      setHall(((hall - 1 + step + 3) % 3) + 1, false);
    }, { passive: true });
  }

  function setHall(n, user) {
    hall = n;
    refs.tabBtns.forEach(function (b, i) { var on = i + 1 === n; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; if (on && user) b.focus(); });
    [].forEach.call(refs.lanes.children, function (l, i) { l.classList.toggle('is-active', i + 1 === n); });
  }

  /* ---- what is happening, for one day at one moment ---- */
  function lane(day, n, ms) {
    var out = { now: null, next: [] };
    day.sessions.filter(function (s) { return s.hall === n; }).forEach(function (s) {
      s._a = at(day.date, s.start); s._b = at(day.date, s.end);
      if (ms >= s._a && ms < s._b) out.now = s; else if (s._a > ms) out.next.push(s);
    });
    return out;
  }
  function blockNow(day, ms) {
    for (var i = 0; i < day.blocks.length; i++) { var b = day.blocks[i]; if (ms >= at(day.date, b.start) && ms < at(day.date, b.end)) return b; }
    return null;
  }

  /* ---- render: rebuilt only when something on screen changes ---- */
  function render(force) {
    var day = days[sel], ms = now();
    var info = [1, 2, 3].map(function (n) { return lane(day, n, ms); });
    var sig = sel + '|' + planIndex(day, ms) + '|' + info.map(function (x) { return (x.now ? x.now.id : '-') + (x.next[0] ? x.next[0].id : '-') + x.next.length; }).join('|');
    refs.dayBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', i === sel ? 'true' : 'false'); });
    refs.dayName.textContent = pick(day.name);
    refs.tabs.hidden = !day.sessions.length;
    if (!force && sig === lastSig) return;
    lastSig = sig;
    drawTrack(day);
    drawLanes(day, info, ms);
    if (!hallSet) { hallSet = true; var live = info.map(function (x) { return !!x.now; }).indexOf(true); hall = live >= 0 ? live + 1 : 1; }
    setHall(hall);
  }

  function pct(day, hhmm) { return ((mins(hhmm) - day.from) / (day.to - day.from)) * 100; }

  function drawTrack(day) {
    var t = refs.track; t.textContent = '';
    var span = (day.to - day.from) / 60;
    t.style.setProperty('--hours', span);
    var events = el('div', 'hub-events');
    var shown = day.blocks.filter(function (b) { return b.kind !== 'tracks' && b.kind !== 'break'; });
    shown.forEach(function (b, bi) {
      var x = pct(day, b.start), wd = pct(day, b.end) - x;
      var nx = shown[bi + 1], gap = nx ? pct(day, nx.start) - (x + wd) : 100;
      /* a short block names itself beside the bar; when the next block starts right after, the name has no room and the day in order says it */
      var s = el('a', 'hub-block k-' + b.kind + (wd < 9 ? ' narrow' + (x + wd > 85 ? ' flip' : '') + (gap < 18 ? ' bare' : '') : '')); s.style.setProperty('--x', x + '%'); s.style.setProperty('--w', wd + '%');
      s.appendChild(el('i', '', W.kind[b.kind] ? W.kind[b.kind][L] : pick(b.title))); s.title = pick(b.title) + ' ' + b.start + '–' + b.end; s.href = programUrl + '#program-schedule'; events.appendChild(s);
    });
    var rows = el('div', 'hub-rows');
    [1, 2, 3].forEach(function (n) {
      var row = el('div', 'hub-row'); row.setAttribute('data-c', HALL_COLOURS[n - 1]);
      var chip = el('span', 'hub-rowName'); chip.appendChild(el('i')); chip.appendChild(el('b', '', hallName(n))); row.appendChild(chip);
      var rail = el('div', 'hub-rail');
      var ss = day.sessions.filter(function (s) { return s.hall === n; });
      var parts = ss.length ? ss.map(function (s) { return { a: s.start, b: s.end, cls: '', s: s }; })
        : day.blocks.filter(function (b) { return b.kind === 'tracks' || b.kind === 'closing'; }).map(function (b) { return { a: b.start, b: b.end, cls: ' tba' }; });
      parts.forEach(function (p) { var g = p.s ? link(p.s, 'hub-seg') : el('span', 'hub-seg' + p.cls); if (p.s) g.title = pick(p.s.title) + ' ' + p.s.start + '–' + p.s.end; g.style.setProperty('--x', pct(day, p.a) + '%'); g.style.setProperty('--w', (pct(day, p.b) - pct(day, p.a)) + '%'); rail.appendChild(g); });
      row.appendChild(rail); rows.appendChild(row);
    });
    var ticks = el('div', 'hub-ticks'); ticks.setAttribute('aria-hidden', 'true');
    for (var h = 0; h <= span; h++) {
      var tk = el('span', 'hub-tick' + (h % 2 ? ' odd' : '')); tk.style.setProperty('--x', (h / span * 100) + '%'); tk.appendChild(el('i', '', pad(day.from / 60 + h) + ':00')); ticks.appendChild(tk);
    }
    refs.marker = el('div', 'hub-marker'); refs.marker.setAttribute('aria-hidden', 'true');
    refs.marker.appendChild(el('i')); refs.markerTime = el('b'); refs.marker.appendChild(refs.markerTime);
    t.appendChild(events); t.appendChild(rows); t.appendChild(ticks); t.appendChild(refs.marker);
  }

  function avatar(sp) {
    var box = el('span', 'hub-av'); box.appendChild(el('b', '', sp.initials || (pick(sp.name) || '?').slice(0, 1)));
    if (sp.photo) {
      var im = new Image(); im.alt = ''; im.width = 48; im.height = 48; im.decoding = 'async';
      im.onload = function () { box.appendChild(im); box.classList.add('has'); };
      im.src = photoBase + encodeURIComponent(sp.photo);
    }
    return box;
  }
  function who(s) { var p = el('span', 'hub-who'); p.appendChild(el('b', '', pick(s.speaker.name))); var sub = pick(s.speaker.title); if (sub) p.appendChild(el('small', '', sub)); return p; }
  function soon(s, parent) { if (s.confirm === 'confirm') parent.appendChild(el('small', 'hub-soon', w('soon'))); }
  function link(s, cls) { var a = el('a', cls); a.href = programUrl + '#' + s.id; a.setAttribute('aria-label', pick(s.title) + ', ' + s.start + '. ' + w('open')); return a; }

  function drawLanes(day, info, ms) {
    var box = refs.lanes; box.textContent = ''; refs.live = []; refs.plan.textContent = '';
    drawPlan(day, ms);
    if (!day.sessions.length) return;
    info.forEach(function (x, i) {
      var n = i + 1, tr = DATA.tracks.filter(function (t) { return t.hall === n; })[0] || {};
      var ln = el('div', 'hub-lane'); ln.setAttribute('role', 'group'); ln.setAttribute('data-c', HALL_COLOURS[i]); ln.setAttribute('aria-label', hallName(n) + (tr.short ? ', ' + pick(tr.short) : ''));
      var hd = el('div', 'hub-laneHead'); hd.appendChild(el('b', '', hallName(n))); if (tr.short) hd.appendChild(el('small', '', pick(tr.short))); ln.appendChild(hd);

      var cur;
      if (x.now) {
        cur = link(x.now, 'hub-now live');
        var st = el('span', 'hub-pill'); st.appendChild(el('i')); st.appendChild(document.createTextNode(w('live'))); cur.appendChild(st);
        cur.appendChild(el('span', 'hub-title', pick(x.now.title))); soon(x.now, cur);
        var row = el('span', 'hub-speaker'); row.appendChild(avatar(x.now.speaker)); row.appendChild(who(x.now)); cur.appendChild(row);
        var meta = el('span', 'hub-meta'); meta.appendChild(el('span', 'hub-time', x.now.start + '–' + x.now.end));
        var left = el('span', 'hub-left'); meta.appendChild(left); cur.appendChild(meta);
        var pr = el('span', 'hub-prog'); pr.setAttribute('aria-hidden', 'true'); var fill = el('i'); fill.setAttribute('data-a', x.now._a); fill.setAttribute('data-b', x.now._b); pr.appendChild(fill); cur.appendChild(pr);
        refs.live.push({ left: left, fill: fill });
      } else {
        cur = el('div', 'hub-now idle');
        var first = x.next[0], bl = blockNow(day, ms);
        cur.appendChild(el('span', 'hub-idleTitle', first ? w('idleBreak') : w('nothingLeft')));
        if (first) cur.appendChild(el('span', 'hub-idleSub', w('notStarted', first.start)));
        else if (bl) cur.appendChild(el('span', 'hub-idleSub', pick(bl.title)));
      }
      ln.appendChild(cur);

      if (x.next.length) {
        var nx = x.next[0], nl = link(nx, 'hub-next');
        nl.appendChild(el('small', 'hub-tag', w('next') + ' · ' + nx.start));
        nl.appendChild(el('span', 'hub-nextTitle', pick(nx.title))); soon(nx, nl);
        nl.appendChild(el('span', 'hub-nextWho', pick(nx.speaker.name)));
        ln.appendChild(nl);
        var rest = x.next.slice(1);
        if (rest.length) {
          var lt = el('div', 'hub-later'); lt.appendChild(el('small', 'hub-tag', w('later')));
          var ul = el('ul', 'hub-list');
          rest.forEach(function (s, k) {
            var li = el('li'); if (k >= 2 && !expanded[n]) li.hidden = true;
            var a = link(s, 'hub-item'); a.appendChild(el('time', '', s.start)); a.appendChild(el('span', '', pick(s.title))); soon(s, a); li.appendChild(a); ul.appendChild(li);
          });
          lt.appendChild(ul);
          if (rest.length > 2) {
            var tg = el('button', 'hub-toggle', expanded[n] ? w('less') : w('more', rest.length - 2)); tg.type = 'button'; tg.setAttribute('aria-expanded', expanded[n] ? 'true' : 'false');
            tg.addEventListener('click', function () { expanded[n] = !expanded[n]; lastSig = ''; render(true); tick(); });
            lt.appendChild(tg);
          }
          ln.appendChild(lt);
        }
      }
      box.appendChild(ln);
    });
  }

  /* a day with no talk times yet: the day as a timeline (from the blocks), the block on now lit, the next one marked,
     and the tour / ceremony open to show their programme */
  function planIndex(day, ms) {
    var cur = -1, nxt = -1;
    day.blocks.forEach(function (b, i) {
      var a = at(day.date, b.start), z = at(day.date, b.end);
      if (ms >= a && ms < z) cur = i; else if (a > ms && nxt < 0) nxt = i;
    });
    return cur + ':' + nxt;
  }
  function drawPlan(day, ms) {
    var ix = planIndex(day, ms).split(':'), cur = Number(ix[0]), nxt = Number(ix[1]);
    var ln = el('div', 'hub-blocks'); ln.setAttribute('role', 'group'); ln.setAttribute('aria-label', w('planTitle') + ', ' + pick(day.name));
    ln.appendChild(el('h3', 'hub-planH', w('planTitle')));
    var ol = el('ol', 'hub-tl');
    day.blocks.forEach(function (b, i) {
      var z = at(day.date, b.end), key = day.day + ':' + i;
      var li = el('li', 'hub-tlItem k-' + b.kind + (i === cur ? ' on' : ms >= z ? ' done' : '') + (i === nxt ? ' is-next' : ''));
      var tm = el('div', 'hub-tlTime'); tm.appendChild(el('b', '', b.start)); tm.appendChild(el('small', '', b.end)); li.appendChild(tm);
      li.appendChild(el('span', 'hub-tlNode'));
      var bd = el('div', 'hub-tlBody');
      var tags = el('div', 'hub-tlTags');
      tags.appendChild(el('span', 'hub-tlKind', W.kind[b.kind] ? W.kind[b.kind][L] : ''));
      if (i === cur) { var lv = el('span', 'hub-pill'); lv.appendChild(el('i')); lv.appendChild(document.createTextNode(w('live'))); tags.appendChild(lv); }
      else if (i === nxt) tags.appendChild(el('span', 'hub-tlNext', w('next')));
      bd.appendChild(tags);
      bd.appendChild(el('p', 'hub-tlTitle', pick(b.title)));
      if (b.kind === 'tracks') {
        var halls = el('div', 'hub-tlHalls');
        [1, 2, 3].forEach(function (n) {
          var talks = day.sessions.filter(function (s) { return s.hall === n && s.start >= b.start && s.start < b.end; })
            .sort(function (x, y) { return x.start < y.start ? -1 : 1; });
          var h = el(talks.length ? 'a' : 'span', 'hub-tlHall'); h.setAttribute('data-c', HALL_COLOURS[n - 1]);
          /* the hall alone in the program's grid, at its first talk */
          if (talks.length) h.href = programUrl + '?track=' + 'ABC'.charAt(n - 1) + '#d' + day.day + '-' + talks[0].start.replace(':', '');
          h.appendChild(el('i'));
          var tx = el('span'); tx.appendChild(el('b', '', hallName(n)));
          tx.appendChild(el('small', '', !talks.length ? (AR ? 'لا توجد محاضرات' : 'No talks') : AR ? plural(talks.length, 'محاضرة واحدة', 'محاضرتان', '# محاضرات', '# محاضرة') : talks.length + (talks.length === 1 ? ' talk' : ' talks')));
          h.appendChild(tx); halls.appendChild(h);
        });
        bd.appendChild(halls);
      }
      if (b.note) bd.appendChild(el('p', 'hub-tlNote', pick(b.note)));
      if (b.groups && b.groups.length) {
        var open = planOpen[key] === undefined ? i === cur : planOpen[key];
        var panel = el('div', 'hub-tlPanel'); panel.id = 'hubtl' + key.replace(':', '-'); panel.hidden = !open;
        b.groups.forEach(function (g) {
          var gr = el('div', 'hub-tlGroup');
          if (g.title) gr.appendChild(el('p', 'hub-tlGroupT', pick(g.title)));
          var ul = el('ul', 'hub-tlList');
          g.items.forEach(function (it) { ul.appendChild(el('li', '', pick(it))); });
          gr.appendChild(ul); panel.appendChild(gr);
        });
        var tg = el('button', 'hub-tlToggle'); tg.type = 'button'; tg.setAttribute('aria-expanded', open ? 'true' : 'false'); tg.setAttribute('aria-controls', panel.id);
        tg.appendChild(el('span', '', open ? w('hideDetails') : w('details'))); tg.appendChild(el('i'));
        tg.addEventListener('click', function () {
          var now = tg.getAttribute('aria-expanded') !== 'true';
          planOpen[key] = now; tg.setAttribute('aria-expanded', now ? 'true' : 'false'); panel.hidden = !now; tg.firstChild.textContent = now ? w('hideDetails') : w('details');
        });
        bd.appendChild(tg); bd.appendChild(panel);
      }
      li.appendChild(bd); ol.appendChild(li);
    });
    ln.appendChild(ol); refs.plan.appendChild(ln);
  }

  /* ---- sentence under the bar, from the real moment (not the day on screen) ---- */
  function stateText(ms) {
    var cd = days[autoDay()], live = 0, nextStart = null;
    if (ms >= days[days.length - 1].close) return w('summitDone');
    if (ms < days[0].open) return (AR ? 'تنطلق القمة بعد ' : 'The summit opens in ') + dur((days[0].open - ms) / 60000);
    [1, 2, 3].forEach(function (n) { var l = lane(cd, n, ms); if (l.now) live++; if (l.next[0] && (nextStart === null || l.next[0]._a < nextStart)) nextStart = l.next[0]._a; });
    if (live) return AR ? 'الجلسات جارية في ' + plural(live, 'قاعة واحدة', 'قاعتين', 'ثلاث قاعات', '# قاعات') : 'Sessions are on in ' + live + (live === 1 ? ' hall' : ' halls');
    if (nextStart) return (AR ? 'الجلسة التالية الساعة ' : 'Next session at ') + rClock(nextStart);
    var bl = blockNow(cd, ms);
    if (bl) return (AR ? 'الآن: ' : 'Now: ') + (bl.kind === 'tour' ? W.kind.tour[L] : pick(bl.title));
    var i = days.indexOf(cd), before = days[i - 1];
    if (before && ms < cd.open) return AR ? 'انتهى اليوم ' + before.day + '. يبدأ اليوم ' + cd.day + ' الساعة ' + rClock(cd.open) : 'Day ' + before.day + ' has ended. Day ' + cd.day + ' starts at ' + rClock(cd.open);
    return '';
  }

  /* ---- every 20 s (and when the tab comes back): only the things that move ---- */
  function tick() {
    var ms = now();
    if (!manual) { var n2 = autoDay(); if (n2 !== sel) { sel = n2; lastSig = ''; scrolled = false; } }
    render(false);
    var day = days[sel];
    refs.clock.textContent = rClock(ms);
    refs.preview.hidden = !previewing;
    if (previewing && !refs.preview.firstChild) {
      refs.preview.appendChild(document.createTextNode(w('preview', shortDate(new Date(ms + 3 * 3600e3).toISOString().slice(0, 10)) + ' ' + rClock(ms))));
      var x = el('a', '', w('exit')); x.href = location.pathname + location.hash; refs.preview.appendChild(x);
    }
    refs.live.forEach(function (r) {
      var a = Number(r.fill.getAttribute('data-a')), b = Number(r.fill.getAttribute('data-b'));
      r.fill.style.transform = 'scaleX(' + Math.min(1, Math.max(0, (ms - a) / (b - a))).toFixed(3) + ')';
      r.left.textContent = w('endsIn', dur((b - ms) / 60000));
    });
    var inside = ms >= day.open - 15 * 60000 && ms <= day.close + 15 * 60000;
    refs.marker.hidden = !inside;
    if (inside) {
      var p = Math.min(1, Math.max(0, (ms - day.axisStart) / (day.axisEnd - day.axisStart)));
      refs.marker.style.setProperty('--p', p.toFixed(5)); refs.markerTime.textContent = rClock(ms);
      if (!scrolled && refs.scroll.scrollWidth > refs.scroll.clientWidth + 4) {
        scrolled = true;
        refs.scroll.scrollLeft = (AR ? -1 : 1) * Math.max(0, p * refs.track.offsetWidth - refs.scroll.clientWidth / 2);
      }
    }
    var s = stateText(ms);
    if (refs.state.textContent !== s) refs.state.textContent = s;
  }
  setInterval(function () { if (DATA && !document.hidden) tick(); }, 20000);
  document.addEventListener('visibilitychange', function () { if (DATA && !document.hidden) tick(); });
})();
