/* SAIRH Home, below the Hub: the Aims rail fills as you read, and the app screens ease in once. */
(function () {
  'use strict';

  var rail = document.querySelector('.vx-rail');
  if (rail) {
    var items = [].slice.call(rail.querySelectorAll('.vx-item'));
    var nodes = items.map(function (i) { return i.querySelector('.vx-node'); });
    var queued = false;
    rail.classList.add('js');
    var measure = function () {
      rail.style.setProperty('--rail-h', items[items.length - 1].offsetTop + 'px');
    };
    var update = function () {
      queued = false;
      var vh = window.innerHeight, mid = vh * 0.62;
      var r = rail.getBoundingClientRect();
      var top = r.top + 22, end = r.top + items[items.length - 1].offsetTop + 22;
      var f = (mid - top) / Math.max(1, end - top);
      rail.style.setProperty('--fill', Math.min(1, Math.max(0, f)).toFixed(4));
      items.forEach(function (it, i) { it.classList.toggle('on', nodes[i].getBoundingClientRect().top + 22 <= mid); });
    };
    var ask = function () { if (!queued) { queued = true; requestAnimationFrame(update); } };
    measure(); update();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', function () { measure(); ask(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); ask(); });
  }

  var phones = document.querySelector('.dx-phones');
  if (phones && 'IntersectionObserver' in window) {
    phones.classList.add('js');
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { phones.classList.add('in'); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(phones);
  }
})();
