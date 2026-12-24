/* What organisers change in the admin panel, put into the pages: a notice, the announced partners, registration, the app's address and
   whether the program is still preliminary (api/content/summit). Without an answer the pages stay as they are written. */
(function () {
  'use strict';
  var me = document.currentScript;
  var url = me && me.getAttribute('data-summit');
  if (!url || !window.fetch) return;
  var AR = document.documentElement.getAttribute('dir') === 'rtl';
  var L = function (en, ar) { return AR ? ar : en; };
  var el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  var link = function (href, cls, text) {
    var a = el('a', cls, text);
    a.href = href;
    if (/^https:/i.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  };
  var web = function (u) { return /^https:\/\//i.test(u || '') ? u : ''; };

  function notices(list) {
    var page = document.getElementById('content');
    var first = page && [].filter.call(page.children, function (e) { return e.offsetHeight > 0; })[0];
    if (!first || !list.length) return;
    var box = el('div', 'container sx-notices');
    list.forEach(function (n) {
      var note = el('div', 'sx-notice');
      note.setAttribute('role', 'status');
      var icon = el('i', 'bi ' + (n.icon || 'bi-info-circle'));
      icon.setAttribute('aria-hidden', 'true');
      note.appendChild(icon);
      var text = el('p');
      text.appendChild(el('b', '', AR ? n.titleAr || n.title : n.title));
      text.appendChild(el('span', '', AR ? n.bodyAr || n.body : n.body));
      note.appendChild(text);
      if (n.href) note.appendChild(link(n.href, 'sx-notice-go', n.go));
      box.appendChild(note);
    });
    // a strip of its own under the fixed header; the page's first part then needs no room for the header
    page.insertBefore(box, first);
    first.classList.add('sx-after-notices');
  }

  function partners(list) {
    var lead = document.querySelector('.pw-lead');
    if (!lead || !list.length) return;
    lead.querySelector('h2').textContent = L('Our partners', 'شركاء القمة');
    lead.querySelector('p').textContent = L('With thanks to everyone who supports the summit.', 'مع الشكر لكل من يدعم القمة.');
    var groups = [
      { kind: 'sponsor', name: L('Sponsors', 'الرعاة') },
      { kind: 'partner', name: L('Partners', 'الشركاء') },
      { kind: 'exhibitor', name: L('Exhibitors', 'العارضون') }
    ];
    var after = lead;
    groups.forEach(function (g) {
      var own = list.filter(function (c) { return c.kind === g.kind; });
      if (!own.length) return;
      var block = el('div', 'pw-named');
      block.appendChild(el('h3', '', g.name));
      var ul = el('ul');
      own.forEach(function (c) {
        var li = el('li');
        var name = AR ? c.nameAr || c.name : c.name;
        var inner = web(c.website) ? link(c.website, '', '') : el('span');
        if (c.logo) {
          var img = el('img');
          img.src = c.logo;
          img.alt = '';
          img.loading = 'lazy';
          inner.appendChild(img);
        }
        inner.appendChild(el('b', '', name));
        li.appendChild(inner);
        ul.appendChild(li);
      });
      block.appendChild(ul);
      after.parentNode.insertBefore(block, after.nextSibling);
      after = block;
    });
  }

  function app(address) {
    if (!web(address)) return;
    [].forEach.call(document.querySelectorAll('[data-app]'), function (spot) {
      spot.textContent = '';
      spot.appendChild(link(address, 'sx-openapp', L('Open the SAIRH app', 'افتح تطبيق SAIRH')));
    });
  }

  fetch(url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (s) {
    if (s.programmeStatus === 'final') {
      [].forEach.call(document.querySelectorAll('[data-preliminary]'), function (p) { p.parentNode.removeChild(p); });
    }
    app(s.appUrl);
    partners(s.companies || []);
    var list = (s.notices || []).slice();
    var register = web(s.registrationUrl) || web(s.appUrl);
    if (s.registrationStatus === 'open' && register) {
      list.push({
        icon: 'bi-person-plus', title: 'Registration is open', titleAr: 'التسجيل مفتوح',
        body: 'Reserve your place at the summit.', bodyAr: 'احجز مقعدك في القمة.',
        href: register, go: L('Register', 'سجّل الآن')
      });
    }
    notices(list);
  }).catch(function () {});
})();
