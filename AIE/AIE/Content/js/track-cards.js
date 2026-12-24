/* The track cards (Program page): the names, lines and topics the organisers keep in the admin panel, and how many talks each has. */
(function () {
  var me = document.currentScript, slots = document.querySelectorAll('.tk-count');
  if (!me || !slots.length || !window.fetch) return;
  var ar = document.documentElement.getAttribute('dir') === 'rtl';
  function words(n) {
    if (!n) return ar ? 'لا محاضرات بعد' : 'No talks yet';
    if (!ar) return n + (n === 1 ? ' talk' : ' talks');
    return n === 1 ? 'محاضرة واحدة' : n === 2 ? 'محاضرتان' : n >= 3 && n <= 10 ? n + ' محاضرات' : n + ' محاضرة';
  }
  var L = ar ? 'ar' : 'en';
  function fill(t) {
    var card = document.querySelector('.tk[data-t="' + t.id + '"]');
    if (!card || !t.topics || !t.topics.length) return; // the file kept for a stopped database has no topics: the page keeps its own
    card.querySelector('.tk-title').textContent = t.name[L];
    if (t.line && t.line[L]) card.querySelector('.tk-line').textContent = t.line[L];
    var list = card.querySelector('.tk-topics');
    list.textContent = '';
    t.topics.forEach(function (p) { var li = document.createElement('li'); li.textContent = p[L]; list.appendChild(li); });
  }
  fetch(me.getAttribute('data-src')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    d.tracks.forEach(fill);
    [].forEach.call(slots, function (s) {
      var n = d.sessions.filter(function (x) { return x.track === s.getAttribute('data-count'); }).length;
      s.textContent = words(n);
    });
  }).catch(function () {});
})();
