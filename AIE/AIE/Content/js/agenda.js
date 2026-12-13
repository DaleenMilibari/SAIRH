/* The summit programme, drawn from Content/data/agenda.json (both languages). Change the file, and the programme page and the
 * home page's session hub change with it. Talks are listed under their hall from Content/data/speakers.json, without times
 * until the organisers give them. A page asks for a part with data-agenda="tracks", "programme" or "hub" (data-lang="ar"). */
(function () {
    'use strict';

    var BASE = document.currentScript.src.replace(/Content\/js\/agenda\.js.*$/, '');
    var ICONS = { registration: 'person-check', tracks: 'easel', break: 'cup-hot', networking: 'people', tour: 'flag', ceremony: 'award', closing: 'chat-square-text' };
    var TRACK_ICON = { A: 'cpu', B: 'activity', C: 'lightbulb' };

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
    }
    function decode(s) { // the speaker data carries entities such as &mdash;
        var t = document.createElement('textarea');
        t.innerHTML = String(s || '');
        return t.value;
    }
    function words(ar) {
        return {
            track: ar ? 'المسار ' : 'Track ',
            hall: ar ? 'القاعة ' : 'Hall ',
            day: ar ? ['اليوم الأول (28 مارس)', 'اليوم الثاني (29 مارس)'] : ['Day 1 (28 March)', 'Day 2 (29 March)'],
            all: ar ? 'كل الجلسات' : 'All Sessions',
            view: ar ? 'عرض محاضرات المسار ' : 'View Track ',
            viewEnd: ar ? '' : ' Talks',
            tba: ar ? 'تُعلن المحاضرات لاحقاً' : 'Talks to be announced',
            times: ar ? 'تُعلن أوقات المحاضرات لاحقاً.' : 'Talk times will be announced.',
            happens: ar ? 'الفقرات' : 'What happens',
            talks: function (n) {
                if (!ar) return n + (n === 1 ? ' talk' : ' talks');
                return n === 1 ? 'محاضرة واحدة' : n === 2 ? 'محاضرتان' : n <= 10 ? n + ' محاضرات' : n + ' محاضرة';
            }
        };
    }
    var pick = function (x, ar) { return ar ? x.ar : x.en; };

    function talksFor(speakers, day, hall, ar) {
        return speakers.filter(function (s) { return s.IsActive !== false && s.DayNumber === day && s.RoomEn === 'Hall ' + hall; })
            .map(function (s) {
                return { title: decode((ar && s.LectureTitleAr) || s.LectureTitleEn), who: decode((ar && s.FullNameAr) || s.FullNameEn) };
            });
    }

    function groupsHtml(block, ar, w) {
        if (!block.groups) return '';
        return '<details class="agenda-more"><summary>' + w.happens + '</summary>' + block.groups.map(function (g) {
            return (g.title ? '<b>' + esc(pick(g.title, ar)) + '</b>' : '') + '<ul>' +
                g.items.map(function (i) { return '<li>' + esc(pick(i, ar)) + '</li>'; }).join('') + '</ul>';
        }).join('') + '</details>';
    }

    function drawTracks(el, data, ar) {
        var w = words(ar);
        el.innerHTML = data.tracks.map(function (t) {
            var id = t.id.toLowerCase();
            return '<div class="track-deck-card is-revealed"><div>' +
                '<span class="track-deck-pill pill-' + id + '"><i class="bi bi-' + TRACK_ICON[t.id] + '"></i> ' + w.track + t.id + ' · ' + w.hall + t.hall + '</span>' +
                '<h2 class="track-deck-title">' + esc(pick(t.name, ar)) + '</h2>' +
                '<div class="modality-chip-list mb-4">' + t.topics.map(function (x) { return '<span class="modality-chip">' + esc(pick(x, ar)) + '</span>'; }).join('') + '</div>' +
                '</div><div><button type="button" class="btn btn-outline-info rounded-pill w-100 py-2 font-weight-bold" data-go="' + t.id + '">' +
                '<i class="bi bi-funnel"></i> ' + w.view + t.id + w.viewEnd + ' <i class="bi bi-arrow-down"></i></button></div></div>';
        }).join('');
    }

    function drawProgramme(el, data, speakers, ar) {
        var w = words(ar);
        var days = data.days.map(function (d, n) {
            var listed = false;
            var rows = d.blocks.map(function (b) {
                var extra = groupsHtml(b, ar, w);
                if (b.kind === 'tracks') {
                    var withTalks = !listed;
                    listed = true;
                    var any = false;
                    extra = data.tracks.map(function (t) {
                        var talks = withTalks ? talksFor(speakers, d.day, t.hall, ar) : [];
                        var head = '<span class="track-badge track-' + t.id.toLowerCase() + '-badge">' + w.hall + t.hall + '</span><span class="agenda-hall-name">' + esc(pick(t.name, ar)) + '</span>';
                        if (!talks.length) {
                            return '<div class="agenda-hall agenda-hall-row" data-track="' + t.id + '">' + head + (withTalks ? '<small>' + w.tba + '</small>' : '') + '</div>';
                        }
                        any = true;
                        return '<details class="agenda-hall" data-track="' + t.id + '"><summary class="agenda-hall-row">' + head + '<small>' + w.talks(talks.length) + '</small></summary><ul>' +
                            talks.map(function (x) { return '<li><span>' + esc(x.title) + '</span><small>' + esc(x.who) + '</small></li>'; }).join('') + '</ul></details>';
                    }).join('') + (any ? '<p class="agenda-note">' + w.times + '</p>' : '');
                }
                return '<div class="session-item agenda-row is-revealed">' +
                    '<div class="session-time-col"><i class="bi bi-clock"></i> <span dir="ltr">' + b.start + '–' + b.end + '</span></div>' +
                    '<div class="session-main-col"><h3 class="session-title-text"><i class="bi bi-' + (ICONS[b.kind] || 'calendar-event') + ' text-info"></i> ' + esc(pick(b.title, ar)) + '</h3>' +
                    (extra ? '<div class="agenda-inner">' + extra + '</div>' : '') + '</div></div>';
            }).join('');
            return '<div class="day-panel' + (n ? '' : ' active') + '" data-panel="' + d.day + '">' + rows + '</div>';
        }).join('');

        el.innerHTML =
            '<div class="agenda-day-tabs is-revealed">' + data.days.map(function (d, n) {
                return '<button type="button" class="agenda-day-btn' + (n ? '' : ' active') + '" data-day="' + d.day + '"><i class="bi bi-calendar2-check"></i> ' + w.day[n] + ' – ' + esc(pick(d.name, ar)) + '</button>';
            }).join('') + '</div>' +
            '<div class="track-filter-bar is-revealed"><button type="button" class="track-filter-pill active" data-track="all"><i class="bi bi-grid-3x3-gap"></i> ' + w.all + '</button>' +
            data.tracks.map(function (t) {
                return '<button type="button" class="track-filter-pill" data-track="' + t.id + '"><i class="bi bi-' + TRACK_ICON[t.id] + '"></i> ' + w.track + t.id + ': ' + esc(pick(t.short, ar)) + '</button>';
            }).join('') + '</div>' + days;

        function filter(track) {
            el.querySelectorAll('.track-filter-pill').forEach(function (b) { b.classList.toggle('active', b.dataset.track === track); });
            el.querySelectorAll('.agenda-hall').forEach(function (h) {
                var on = track === 'all' || h.dataset.track === track;
                h.hidden = !on;
                if (h.tagName === 'DETAILS') h.open = on && track !== 'all';
            });
        }
        function go(track) {
            filter(track);
            document.getElementById('program-schedule').scrollIntoView({ behavior: 'smooth' });
        }
        el.addEventListener('click', function (e) {
            var day = e.target.closest('.agenda-day-btn'), pill = e.target.closest('.track-filter-pill');
            if (day) {
                el.querySelectorAll('.agenda-day-btn').forEach(function (b) { b.classList.toggle('active', b === day); });
                el.querySelectorAll('.day-panel').forEach(function (p) { p.classList.toggle('active', p.dataset.panel === day.dataset.day); });
            }
            if (pill) filter(pill.dataset.track);
        });
        document.querySelectorAll('[data-agenda="tracks"] [data-go]').forEach(function (b) {
            b.addEventListener('click', function () { go(b.dataset.go); });
        });
        var asked = (new URLSearchParams(window.location.search).get('track') || '').toUpperCase();
        if (TRACK_ICON[asked]) go(asked);
    }

    function drawHub(widget, data, ar) {
        var halls = ar ? 'القاعات 1–3' : 'Halls 1–3';
        var venue = ar ? 'فندق Grand Hyatt الخبر' : 'Grand Hyatt Alkhobar';
        var label = {
            location: ar ? 'المكان' : 'Location', schedule: ar ? 'الوقت' : 'Schedule', starts: ar ? 'تبدأ الجلسة بعد' : 'Starts In',
            upcoming: ar ? 'قادمة' : 'Upcoming', show: ar ? 'عرض الفقرة ' : 'Show session '
        };
        var slides = [];
        data.days.forEach(function (d, n) {
            d.blocks.forEach(function (b) {
                var names = b.kind === 'tracks' ? data.tracks.map(function (t) { return pick(t.name, ar); }).join(' · ') : '';
                var iso = function (time) { return d.date + 'T' + time + ':00' + data.timeZone; };
                slides.push('<article class="sairh-session-slide' + (slides.length ? '' : ' active') + '" data-start="' + iso(b.start) + '" data-end="' + iso(b.end) + '" data-language="' + (ar ? 'ar' : 'en') + '">' +
                    '<aside class="sairh-speaker-card"><div class="sairh-speaker-avatar-wrap agenda-kind"><i class="bi bi-' + (ICONS[b.kind] || 'calendar-event') + '" aria-hidden="true"></i></div>' +
                    '<h3 class="sairh-speaker-name">' + (ar ? (n ? 'اليوم الثاني' : 'اليوم الأول') : 'Day ' + d.day) + '</h3>' +
                    '<p class="sairh-speaker-role">' + esc(pick(d.name, ar)) + '</p></aside>' +
                    '<div class="sairh-session-main"><div class="sairh-slide-header"><span class="sairh-track-tag"><i class="bi bi-calendar2-check"></i> ' + (ar ? (27 + d.day) + ' مارس 2027' : (27 + d.day) + ' March 2027') + '</span>' +
                    '<div class="sairh-status upcoming"><span class="sairh-status-dot"></span><span class="sairh-status-text">' + label.upcoming + '</span></div></div>' +
                    '<h2 class="sairh-session-title">' + esc(pick(b.title, ar)) + '</h2>' + (names ? '<p class="agenda-names" dir="auto">' + esc(names) + '</p>' : '') +
                    '<div class="sairh-session-meta-grid">' +
                    '<div class="sairh-meta-card"><div class="sairh-meta-icon"><i class="bi bi-geo-alt"></i></div><div class="sairh-meta-info"><span class="sairh-meta-label">' + label.location + '</span><strong class="sairh-meta-value">' + (b.kind === 'tracks' ? halls : venue) + '</strong></div></div>' +
                    '<div class="sairh-meta-card"><div class="sairh-meta-icon"><i class="bi bi-clock"></i></div><div class="sairh-meta-info"><span class="sairh-meta-label">' + label.schedule + '</span><strong class="sairh-meta-value sairh-session-time" dir="ltr">' + b.start + '–' + b.end + '</strong></div></div>' +
                    '<div class="sairh-meta-card sairh-meta-card-highlight"><div class="sairh-meta-icon"><i class="bi bi-hourglass-split"></i></div><div class="sairh-meta-info"><span class="sairh-meta-label sairh-countdown-label">' + label.starts + '</span><strong class="sairh-meta-value sairh-countdown" aria-live="polite">' + label.upcoming + '</strong></div></div>' +
                    '</div><div class="sairh-progress-wrap"><div class="sairh-progress-track" aria-hidden="true"><div class="sairh-progress-fill" style="width: 0%;"></div></div></div></div></article>');
            });
        });
        widget.querySelector('.sairh-slider').innerHTML = slides.join('');
        widget.querySelector('.sairh-slider-dots').innerHTML = slides.map(function (_, i) {
            return '<button type="button" class="sairh-slider-dot' + (i ? '' : ' active') + '" data-index="' + i + '" aria-label="' + label.show + (i + 1) + '"></button>';
        }).join('');
        widget.setAttribute('data-ready', '');
        widget.dispatchEvent(new CustomEvent('sairh:agenda'));
    }

    var get = function (path) {
        return fetch(BASE + path).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    };
    var spots = document.querySelectorAll('[data-agenda]');
    if (!spots.length) return;
    Promise.all([get('Content/data/agenda.json'), get('Content/data/speakers.json').catch(function () { return []; })]).then(function (got) {
        // the tracks first: the programme wires their buttons
        ['tracks', 'programme', 'hub'].forEach(function (part) {
            spots.forEach(function (el) {
                if (el.dataset.agenda !== part) return;
                var ar = el.dataset.lang === 'ar';
                if (part === 'tracks') drawTracks(el, got[0], ar);
                else if (part === 'programme') drawProgramme(el, got[0], got[1], ar);
                else drawHub(el, got[0], ar);
            });
        });
    }).catch(function () {
        spots.forEach(function (el) {
            var into = el.querySelector('.sairh-slider') || el;
            into.innerHTML = '<p class="agenda-note" role="alert">' + (el.dataset.lang === 'ar' ? 'تعذّر تحميل البرنامج. حدّث الصفحة.' : 'The programme could not be loaded. Refresh the page.') + '</p>';
        });
    });
}());
