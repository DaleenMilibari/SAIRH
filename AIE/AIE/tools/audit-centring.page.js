/* SAIRH site: centring audit, the part that runs inside the page.
   Finds every pill, tab, button, chip and badge that is on screen and measures where its content sits in its box.
   A control whose label is off-centre (more than TOL px, either axis) is listed. Never judged by eye: run this on every page,
   in English and Arabic, Dark and Light, at 320 / 390 / 768 / 1272 / 1440 / 1920 px (see audit-centring.mjs).
   Defines window.__centringAudit(), which returns an array of { sel, text, dx, dy, box } (empty = clean). */
window.__centringAudit = function () {
  var TOL = 1.5;
  var SELECTOR = [
    'button', 'a.btn', '[role=tab]', '[role=radio]', '[role=button]', 'input[type=button]', 'input[type=submit]',
    '[class*="-btn"]', '[class*="Btn"]', '[class*="-tab"]', '[class*="-pill"]', '[class*="-chip"]', '[class*="-badge"]', '[class*="-tag"]',
    '.btn', '.pill', '.chip', '.badge', '.tag'
  ].join(',');

  function visible(e) {
    var r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return r.width > 4 && r.height > 4 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0' && !e.closest('[hidden],[aria-hidden="true"]');
  }
  /* union of the rects of the content: text nodes and inline children (icons count, absolutely placed things do not) */
  function contentRect(e) {
    var u = null, lines = new Set();
    function add(r) {
      if (r.width < 0.5 || r.height < 0.5) return;
      lines.add(Math.round(r.top / 4));
      u = u ? { l: Math.min(u.l, r.left), t: Math.min(u.t, r.top), r: Math.max(u.r, r.right), b: Math.max(u.b, r.bottom) } : { l: r.left, t: r.top, r: r.right, b: r.bottom };
    }
    (function walk(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) {
          if (!c.nodeValue.trim()) continue;
          var rg = document.createRange(); rg.selectNodeContents(c);
          [].forEach.call(rg.getClientRects(), add);
        } else if (c.nodeType === 1) {
          var cs = getComputedStyle(c);
          if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
          var empty = !c.textContent.trim(), cr = c.getBoundingClientRect();
          /* an icon, a swatch or a picture, or a badge with its own padding or fill, counts as a whole box */
          if (empty || c.tagName === 'IMG' || parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) > 0 || cs.backgroundColor !== 'rgba(0, 0, 0, 0)') { add(cr); continue; }
          walk(c);
        }
      }
    })(e);
    return u && { l: u.l, t: u.t, r: u.r, b: u.b, lines: lines.size };
  }
  function label(e) {
    var s = e.tagName.toLowerCase();
    if (e.id) s += '#' + e.id;
    if (e.className && typeof e.className === 'string') s += '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.');
    return s;
  }

  var out = [], seen = new Set();
  [].forEach.call(document.querySelectorAll(SELECTOR), function (e) {
    if (seen.has(e) || !visible(e)) return; seen.add(e);
    if (e.querySelector('button, [role=tab], [role=radio], a.btn')) return;     /* a group that holds controls is not itself one */
    if (e.tagName === 'A' && !/btn|button|pill|chip|tag|tab/i.test(e.className)) return;
    var c = contentRect(e); if (!c) return;
    var cs = getComputedStyle(e), b = e.getBoundingClientRect();
    var textW = c.r - c.l;
    /* a box that holds its words closely, or says it centres them, is a pill; a wide row or card that starts its words at the start is not */
    var centred = cs.textAlign === 'center' || cs.justifyContent === 'center' || cs.justifyContent === 'space-around' || cs.display.indexOf('inline') === 0 || b.width < textW + 110;
    var dy = ((c.t + c.b) / 2) - ((b.top + b.bottom) / 2);
    var dx = ((c.l + c.r) / 2) - ((b.left + b.right) / 2);
    if (c.lines > 1 && cs.textAlign !== 'center') dx = 0;       /* a two-line label that starts at the start: only height counts */
    if (!centred) dx = 0;
    if (Math.abs(dy) > TOL || Math.abs(dx) > TOL) {
      out.push({ sel: label(e), text: (e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 40), dx: Math.round(dx * 10) / 10, dy: Math.round(dy * 10) / 10, box: Math.round(b.width) + 'x' + Math.round(b.height) });
    }
  });
  return out;
};
