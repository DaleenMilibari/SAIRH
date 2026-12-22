/**
 * SAIRH - live countdown in the home hero to 28 March 2027 09:00 AM AST.
 * (The 3-slide carousel that used to live here was replaced by the glass hero: Content/js/hero-glass.js.)
 */
(function () {
    'use strict';

    // Target Date: 28 March 2027 09:00:00 AST (UTC+3 => 06:00:00 UTC)
    var SUMMIT_TARGET_UTC = Date.UTC(2027, 2, 28, 6, 0, 0);
    var SUMMIT_DAY2_UTC = Date.UTC(2027, 2, 28, 21, 0, 0);   // 29 March 00:00 AST
    var SUMMIT_END_UTC = Date.UTC(2027, 2, 29, 21, 0, 0);    // 30 March 00:00 AST: the summit is over

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    function init() {
        var d = document.querySelector('.hero-countdown-days');
        var h = document.querySelector('.hero-countdown-hours');
        var m = document.querySelector('.hero-countdown-minutes');
        var s = document.querySelector('.hero-countdown-seconds');
        if (!d || !h || !m || !s) { return; }

        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        function put(el, v) {
            if (el.textContent === v) { return; }
            el.textContent = v;
            if (!reduce && el.classList.contains('gl-n')) {
                el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
            }
        }

        var tiles = document.querySelector('.gl-tiles'), note = document.querySelector('.gl-liveNote'), cap = document.querySelector('.gl-clockCap');
        var AR = document.documentElement.getAttribute('dir') === 'rtl' || /^ar/i.test(document.documentElement.lang || '');
        /* ?at=2027-03-28T10:15 previews any moment (Riyadh time), the same as the live hub */
        var atP = new URLSearchParams(location.search).get('at'), atMs = atP ? Date.parse(atP + '+03:00') : NaN;
        function now() { return isNaN(atMs) ? Date.now() : atMs; }
        var STR = {
            live1: AR ? ['القمة جارية الآن', 'اليوم الأول · 28 مارس', 'شاهد ما يُعرض الآن', 'Ceremony'] : ['The summit is live', 'Day 1 · 28 March', "See what's on now", 'Ceremony'],
            live2: AR ? ['القمة جارية الآن', 'اليوم الثاني · 29 مارس', 'شاهد ما يُعرض الآن', 'Ceremony'] : ['The summit is live', 'Day 2 · 29 March', "See what's on now", 'Ceremony'],
            after: AR ? ['شكرًا لمشاركتكم في SAIRH 2027', 'تصفّحوا البرنامج والمتحدثين.', 'تعرّف على المتحدثين', 'Speakers'] : ['Thank you for joining SAIRH 2027', 'Look back at the program and the speakers.', 'Meet the speakers', 'Speakers']
        };
        var shownState = '';
        function show(state) {
            if (!note || shownState === state) { return; }
            shownState = state;
            var t = STR[state]; if (!t) { return; }
            note.textContent = '';
            var h = document.createElement('span'); h.className = 'gl-stateT'; h.textContent = t[0];
            var sub = document.createElement('span'); sub.className = 'gl-stateS'; sub.textContent = t[1];
            var go = document.createElement('a'); go.className = 'gl-stateGo'; go.href = t[3]; go.textContent = t[2];
            if (state !== 'after') { var dot = document.createElement('i'); dot.className = 'gl-stateDot'; dot.setAttribute('aria-hidden', 'true'); h.insertBefore(dot, h.firstChild); }
            note.appendChild(h); note.appendChild(sub); note.appendChild(go);
        }
        function tick() {
            var t = now(), left = Math.max(0, SUMMIT_TARGET_UTC - t);
            var live = left === 0, over = t >= SUMMIT_END_UTC;
            if (note && tiles) {
                note.hidden = !live; tiles.hidden = live; if (cap) { cap.hidden = live; }
                if (live) { show(over ? 'after' : (t < SUMMIT_DAY2_UTC ? 'live1' : 'live2')); }
            }
            put(d, pad(Math.floor(left / 86400000)));
            put(h, pad(Math.floor(left % 86400000 / 3600000)));
            put(m, pad(Math.floor(left % 3600000 / 60000)));
            put(s, pad(Math.floor(left % 60000 / 1000)));
        }

        tick();
        setInterval(tick, 1000);
    }

    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
