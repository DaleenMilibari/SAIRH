/* SAIRH Program page: the two-day agenda as a time grid, built from Content/data/agenda.json (the file the Home hub reads).
   One row per start time, one column per hall, so talks that run at the same time sit side by side; breaks and ceremonies
   are bands across the three halls. Choosing a track shows that hall alone, with more about each speaker; a phone shows one
   hall at a time. Times are the data's (Riyadh). Ceremony#s12 opens one talk, #d1-0900 a time, ?track=b a track, and
   ?at=2027-03-28T09:40 previews any moment. */
(function () {
  'use strict';
  var root = document.getElementById('program-schedule');
  var box = document.getElementById('agenda');
  if (!root || !box || !window.fetch) return;
  var AR = /^ar/i.test(document.documentElement.lang || '') || document.documentElement.getAttribute('dir') === 'rtl';
  var L = AR ? 1 : 0, LK = AR ? 'ar' : 'en';
  var TZ = '+03:00';
  var W = {
    all: ['All sessions', 'جميع الجلسات'],
    track: ['Track #', 'المسار #'],
    hall: ['Hall #', 'القاعة #'],
    day: [['Day 1', 'Day 2'], ['اليوم الأول', 'اليوم الثاني']],
    month: ['March', 'مارس'],
    days: ['Choose the day', 'اختيار اليوم'],
    tracks: ['Choose the track', 'اختيار المسار'],
    noTalk: ['No talk at this time', 'لا توجد محاضرة في هذا الوقت'],
    programme: ['What is in it', 'تفاصيل الفقرة'],
    now: ['Now', 'الآن'],
    close: ['Close', 'إغلاق'],
    speakers: ['All speakers', 'جميع المتحدثين'],
    failed: ['The program could not be loaded. Refresh the page and try again.', 'تعذّر تحميل البرنامج. حدّث الصفحة وحاول مرة أخرى.']
  };
  var TRACKS = {
    A: ['Digital', 'الرقمي'],
    B: ['Clinical radiology', 'الأشعة السريرية'],
    C: ['Health innovation', 'الابتكار الصحي']
  };
  var ICON = { registration: 'person-badge', break: 'cup-hot', networking: 'people', tour: 'compass', ceremony: 'trophy', closing: 'trophy', showcase: 'display', tracks: 'mic-fill' };
  function w(k, n) { var v = W[k][L]; return n === undefined ? v : v.replace('#', n); }
  function pick(o) { return o ? (o[LK] || o.en || '') : ''; }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function icon(name) { var i = el('i', 'bi bi-' + name); i.setAttribute('aria-hidden', 'true'); return i; }
  function hallName(n) { return w('hall', n + 'ABC'.charAt(n - 1)); }
  function span(a, b, cls) { var s = el('bdi', cls, a + '–' + b); s.setAttribute('dir', 'ltr'); return s; }
  function calm() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }

  var params = new URLSearchParams(location.search);
  var shift = 0;
  if (params.get('at')) {
    var at0 = params.get('at'), t0 = Date.parse(/T\d\d:\d\d$/.test(at0) ? at0 + ':00' + TZ : at0 + (/[Z+]/.test(at0) ? '' : TZ));
    if (!isNaN(t0)) shift = t0 - Date.now();
  }
  function when(date, hhmm) { return Date.parse(date + 'T' + hhmm + ':00' + TZ); }

  var phone = matchMedia('(max-width: 767px)');
  var DATA, day = 0, track = (params.get('track') || '').toUpperCase(), els = {};
  if (!TRACKS[track]) track = '';
  var photos = root.getAttribute('data-photos') || '';

  /* one hall is shown when a track is chosen, and always on a phone */
  function shownTrack() { return track || (phone.matches ? 'A' : ''); }

  function avatar(sp, cls) {
    var a = el('span', 'ag-av ' + (cls || ''));
    a.setAttribute('aria-hidden', 'true');
    a.appendChild(el('b', '', sp.initials || (pick(sp.name) || '?').slice(0, 1)));
    if (sp.photo && !/Speaker-Photo|placeholder/i.test(sp.photo)) {
      var im = new Image(); im.alt = ''; im.decoding = 'async';
      im.onload = function () { a.appendChild(im); };
      im.src = sp.photo.charAt(0) === '/' ? sp.photo : photos + encodeURIComponent(sp.photo); // an uploaded photo is an address
    }
    return a;
  }

  /* ---- the frame: day switch, track switch, grid ---- */
  function build() {
    box.textContent = '';
    var days = el('div', 'ag-days'); days.setAttribute('role', 'group'); days.setAttribute('aria-label', w('days'));
    els.days = DATA.days.map(function (d, i) {
      var b = el('button', 'ag-day'); b.type = 'button';
      var num = el('span', 'ag-dayNum'); num.appendChild(el('b', '', d.date.slice(8).replace(/^0/, ''))); num.appendChild(el('small', '', w('month'))); b.appendChild(num);
      var t = el('span', 'ag-dayText'); t.appendChild(el('b', '', W.day[L][i])); t.appendChild(el('small', '', pick(d.name))); b.appendChild(t);
      b.addEventListener('click', function () { day = i; render(); });
      days.appendChild(b); return b;
    });
    box.appendChild(days);

    var tracks = el('div', 'ag-tracks'); tracks.setAttribute('role', 'group'); tracks.setAttribute('aria-label', w('tracks'));
    els.tracks = ['', 'A', 'B', 'C'].map(function (id) {
      var b = el('button', 'ag-track' + (id ? '' : ' ag-trackAll')); b.type = 'button'; b.setAttribute('data-t', id || 'all');
      if (id) { b.appendChild(el('i', 'ag-dot')); b.appendChild(el('b', '', w('track', id))); b.appendChild(el('small', '', TRACKS[id][L])); }
      else { b.appendChild(icon('grid-3x3-gap')); b.appendChild(el('b', '', w('all'))); }
      b.addEventListener('click', function () { track = id; render(); });
      tracks.appendChild(b); return b;
    });
    box.appendChild(tracks);

    els.body = el('div', 'ag-body'); box.appendChild(els.body);

    var x0 = null, y0 = 0;
    els.body.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    els.body.addEventListener('touchend', function (e) {
      if (x0 === null || !phone.matches) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      var step = (dx < 0 ? 1 : -1) * (AR ? -1 : 1), ids = ['A', 'B', 'C'];
      track = ids[(ids.indexOf(shownTrack()) + step + 3) % 3]; render();
    }, { passive: true });
  }

  function talkCard(s, d, wide) {
    var b = el('button', 'ag-talk'); b.type = 'button'; b.id = s.id; b.setAttribute('data-t', s.track);
    b.setAttribute('aria-haspopup', 'dialog');
    b.appendChild(el('span', 'ag-title', pick(s.title)));
    var who = el('span', 'ag-who'); who.appendChild(avatar(s.speaker));
    var n = el('span', 'ag-name'); n.appendChild(el('b', '', pick(s.speaker.name)));
    if (wide) { var sub = [pick(s.speaker.title), pick(s.speaker.org)].filter(Boolean).join(AR ? '، ' : ', '); if (sub) n.appendChild(el('small', '', sub)); }
    who.appendChild(n); b.appendChild(who);
    b.addEventListener('click', function () { openTalk(s, d); });
    return b;
  }

  function band(b) {
    var x = el('div', 'ag-band k-' + b.kind);
    var head = el('div', 'ag-bandHead');
    head.appendChild(icon(ICON[b.kind] || 'clock'));
    head.appendChild(el('h3', 'ag-bandTitle', pick(b.title)));
    head.appendChild(span(b.start, b.end, 'ag-bandTime'));
    x.appendChild(head);
    if (b.note) x.appendChild(el('p', 'ag-note', pick(b.note)));
    if (b.groups && b.groups.length) {
      var det = el('details', 'ag-more'); det.appendChild(el('summary', '', w('programme')));
      var inner = el('div', 'ag-groups');
      b.groups.forEach(function (g) {
        var gr = el('div');
        if (g.title) gr.appendChild(el('p', 'ag-groupTitle', pick(g.title)));
        var ul = el('ul'); g.items.forEach(function (it) { ul.appendChild(el('li', '', pick(it))); });
        gr.appendChild(ul); inner.appendChild(gr);
      });
      det.appendChild(inner); x.appendChild(det);
    }
    return x;
  }

  function render() {
    var d = DATA.days[day], only = shownTrack(), body = els.body;
    els.days.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === day)); });
    els.tracks.forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-t') === 'all' ? '' : b.getAttribute('data-t')) === only)); });
    body.textContent = '';
    body.className = 'ag-body' + (only ? ' is-one' : '');
    if (only) body.setAttribute('data-t', only); else body.removeAttribute('data-t');

    var sess = DATA.sessions.filter(function (s) { return s.day === d.day && (!only || s.track === only); });
    var halls = only ? DATA.tracks.filter(function (t) { return t.id === only; }) : DATA.tracks;
    var head = el('div', 'ag-halls');
    head.appendChild(el('span', 'ag-corner'));
    halls.forEach(function (t) {
      var h = el('div', 'ag-hall'); h.setAttribute('data-t', t.id);
      h.appendChild(el('b', '', hallName(t.hall)));
      h.appendChild(el('small', '', w('track', t.id) + (AR ? '، ' : ', ') + TRACKS[t.id][L]));
      head.appendChild(h);
    });
    body.appendChild(head);

    /* one entry per talk start time, plus every block that is not a talk block */
    var times = {};
    sess.forEach(function (s) { (times[s.start] = times[s.start] || { talks: [] }).talks.push(s); });
    var rows = Object.keys(times).map(function (t) { return { start: t, talks: times[t].talks }; })
      .concat(d.blocks.filter(function (b) { return b.kind !== 'tracks'; }).map(function (b) { return { start: b.start, block: b }; }));
    rows.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });

    rows.forEach(function (r) {
      var end = r.block ? r.block.end : r.talks[0].end;
      var row = el('div', 'ag-row' + (r.block ? ' is-block k-' + r.block.kind : ''));
      row.id = 'd' + d.day + '-' + r.start.replace(':', '');
      row.setAttribute('data-a', when(d.date, r.start)); row.setAttribute('data-b', when(d.date, end));
      var time = el('div', 'ag-time'); var tb = el('b', '', r.start); tb.setAttribute('dir', 'ltr'); time.appendChild(tb);
      var te = el('small', '', end); te.setAttribute('dir', 'ltr'); time.appendChild(te);
      time.appendChild(el('span', 'ag-now', w('now')));
      row.appendChild(time);
      if (r.block) row.appendChild(band(r.block));
      else halls.forEach(function (t) {
        var s = r.talks.filter(function (x) { return x.track === t.id; })[0];
        if (s) row.appendChild(talkCard(s, d, !!only));
        else { var none = el('div', 'ag-none'); none.appendChild(el('span', 'sr-only', w('noTalk'))); row.appendChild(none); }
      });
      body.appendChild(row);
    });
    tick();
  }

  /* ---- one talk, in a pop-up ---- */
  var dlg;
  function openTalk(s, d) {
    if (!dlg) {
      dlg = el('dialog', 'ag-dialog');
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      document.body.appendChild(dlg);
    }
    dlg.textContent = '';
    dlg.setAttribute('data-t', s.track);
    var card = el('div', 'ag-card');
    var x = el('button', 'ag-x'); x.type = 'button'; x.setAttribute('aria-label', w('close')); x.appendChild(icon('x-lg'));
    x.addEventListener('click', function () { dlg.close(); });
    card.appendChild(x);
    var person = el('div', 'ag-person'); person.appendChild(avatar(s.speaker, 'is-big'));
    person.appendChild(el('p', 'ag-pName', pick(s.speaker.name)));
    if (pick(s.speaker.title)) person.appendChild(el('p', 'ag-pRole', pick(s.speaker.title)));
    if (pick(s.speaker.org)) person.appendChild(el('p', 'ag-pOrg', pick(s.speaker.org)));
    card.appendChild(person);
    var talk = el('div', 'ag-talkInfo');
    talk.appendChild(el('h2', 'ag-pTitle', pick(s.title)));
    var meta = el('ul', 'ag-meta');
    [['calendar3', W.day[L][d.day - 1]], ['clock', null], ['geo-alt', hallName(s.hall)], [null, w('track', s.track)]].forEach(function (m) {
      var li = el('li');
      if (m[0]) li.appendChild(icon(m[0])); else li.appendChild(el('i', 'ag-dot'));
      li.appendChild(m[0] === 'clock' ? span(s.start, s.end) : el('span', '', m[1]));
      meta.appendChild(li);
    });
    talk.appendChild(meta);
    var a = el('a', 'ag-all', w('speakers')); a.href = 'Speakers'; talk.appendChild(a);
    card.appendChild(talk);
    dlg.appendChild(card);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  /* ---- what is on now ---- */
  function tick() {
    var ms = Date.now() + shift;
    [].forEach.call(els.body.querySelectorAll('.ag-row'), function (r) {
      r.classList.toggle('is-now', ms >= Number(r.getAttribute('data-a')) && ms < Number(r.getAttribute('data-b')));
    });
  }

  function reveal(target) {
    target.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    target.classList.add('is-found');
    setTimeout(function () { target.classList.remove('is-found'); }, 4000);
  }

  /* #s12 is one talk, #d2-1115 one time */
  function followHash() {
    var t = /^#s(\d+)$/.exec(location.hash), at = /^#d([12])-\d{4}$/.exec(location.hash);
    if (t) {
      var s = DATA.sessions.filter(function (x) { return x.id === 's' + t[1]; })[0]; if (!s) return;
      day = s.day - 1; if (track && track !== s.track) track = ''; if (phone.matches) track = s.track;
    } else if (at) day = Number(at[1]) - 1;
    else return;
    render();
    var target = document.getElementById(location.hash.slice(1));
    if (target) setTimeout(function () { reveal(target); }, 120);
  }

  /* the track cards further up the page */
  window.filterTrackAndScroll = function (id) {
    track = String(id).replace('track-', '').toUpperCase();
    if (!TRACKS[track]) track = '';
    if (DATA) render();
    root.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
  };

  fetch(root.getAttribute('data-src')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
    DATA = data;
    var ms = Date.now() + shift;
    DATA.days.forEach(function (d, i) { if (ms >= when(d.date, '00:00') && ms < when(d.date, '23:59')) day = i; });
    build(); render();
    if (location.hash) followHash();
    else if (params.get('track')) setTimeout(function () { root.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); }, 120);
    window.addEventListener('hashchange', followHash);
    if (phone.addEventListener) phone.addEventListener('change', render);
    setInterval(function () { if (!document.hidden) tick(); }, 30000);
  }).catch(function () { box.textContent = ''; box.appendChild(el('p', 'ag-failed', w('failed'))); });
})();
