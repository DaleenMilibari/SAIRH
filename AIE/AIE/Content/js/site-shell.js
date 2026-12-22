/* What the pages used to write inline (the browser's security policy now allows only script files).
   Buttons name their action: data-act="fn" data-arg="x"; data-act-closest="fn" passes the nearest ".card";
   data-act-event="fn" passes the event first; data-backdrop="fn" closes on a press outside; data-input="fn" passes the typed value. */
(function () {
  'use strict';
  function call(name, args) { if (name && typeof window[name] === 'function') window[name].apply(window, args); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : e.target.parentNode, el;
    if ((el = t.closest('[data-act]'))) call(el.getAttribute('data-act'), el.hasAttribute('data-arg') ? [el.getAttribute('data-arg')] : []);
    if ((el = t.closest('[data-act-closest]'))) call(el.getAttribute('data-act-closest'), [el.closest(el.getAttribute('data-closest'))]);
    if ((el = t.closest('[data-act-event]'))) call(el.getAttribute('data-act-event'), [e, el.getAttribute('data-arg')]);
    if (e.target.hasAttribute && e.target.hasAttribute('data-backdrop')) call(e.target.getAttribute('data-backdrop'), []);
  });
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.hasAttribute && el.hasAttribute('data-input')) call(el.getAttribute('data-input'), [el.value]);
  });
  /* the header's menu button on phones */
  function menu() {
    var button = document.getElementById('menu-btn'), header = document.querySelector('header');
    if (!button || !header) return;
    button.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); header.classList.toggle('menu-open'); });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('menu-open') && !header.contains(e.target)) header.classList.remove('menu-open');
    });
    Array.prototype.forEach.call(header.querySelectorAll('ul#mainmenu a'), function (a) {
      a.addEventListener('click', function () { header.classList.remove('menu-open'); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', menu); else menu();
})();
