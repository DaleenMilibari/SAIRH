/* How many talks each track has, on the track cards (Program and Track Overview), counted from the agenda's own data. */
(function () {
  var me = document.currentScript, slots = document.querySelectorAll('.tk-count');
  if (!me || !slots.length || !window.fetch) return;
  var ar = document.documentElement.getAttribute('dir') === 'rtl';
  function words(n) {
    if (!ar) return n + (n === 1 ? ' talk' : ' talks');
    return n === 1 ? 'محاضرة واحدة' : n === 2 ? 'محاضرتان' : n >= 3 && n <= 10 ? n + ' محاضرات' : n + ' محاضرة';
  }
  fetch(me.getAttribute('data-src')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    [].forEach.call(slots, function (s) {
      var n = d.sessions.filter(function (x) { return x.track === s.getAttribute('data-count'); }).length;
      s.textContent = words(n);
    });
  }).catch(function () {});
})();
