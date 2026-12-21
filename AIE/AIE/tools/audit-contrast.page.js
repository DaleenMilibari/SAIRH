/* SAIRH site: text contrast audit, the part that runs inside the page.
   Defines window.__contrastAudit(): lists visible text whose colour against its (flattened) background is under 4.5:1
   (3:1 for large text: 24 px, or 18.66 px bold). Backgrounds that are images or gradients are skipped (judge those by eye). */
window.__contrastAudit = function () {
  function parse(c) { var m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; var p = m[1].split(/[ ,\/]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 && !isNaN(p[3]) ? p[3] : 1 }; }
  function over(top, bot) { var a = top.a + bot.a * (1 - top.a); if (a === 0) return { r: 0, g: 0, b: 0, a: 0 }; return { r: (top.r * top.a + bot.r * bot.a * (1 - top.a)) / a, g: (top.g * top.a + bot.g * bot.a * (1 - top.a)) / a, b: (top.b * top.a + bot.b * bot.a * (1 - top.a)) / a, a: a }; }
  function lum(c) { function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  /* the background behind e: layers from the element up; null when an image or gradient is in the way */
  function backdrop(e) {
    var layers = [];
    for (var n = e; n && n.nodeType === 1; n = n.parentElement) {
      var cs = getComputedStyle(n);
      if (cs.backgroundImage !== 'none') return null;
      var c = parse(cs.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
    }
    var out = { r: 255, g: 255, b: 255, a: 1 };
    if (!layers.length || layers[layers.length - 1].a < 1) { var bg = parse(getComputedStyle(document.documentElement).backgroundColor); out = bg && bg.a > 0 ? bg : parse(getComputedStyle(document.body).backgroundColor) || out; if (out.a < 1) out = { r: 255, g: 255, b: 255, a: 1 }; }
    for (var i = layers.length - 1; i >= 0; i--) out = over(layers[i], out);
    return out;
  }
  var out = [], seen = new Set();
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (var t; (t = w.nextNode());) {
    if (!t.nodeValue.trim()) continue;
    var e = t.parentElement; if (!e || seen.has(e)) continue; seen.add(e);
    if (e.closest('script,style,noscript,[hidden],[aria-hidden="true"]')) continue;
    var r = document.createRange(); r.selectNodeContents(t); var b = r.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) continue;
    var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    var op = 1; for (var q = e; q && q.nodeType === 1; q = q.parentElement) op *= Number(getComputedStyle(q).opacity);
    if (op < 0.6) continue;                       /* not revealed yet (scroll the page first) */
    var fg = parse(cs.color); if (!fg) continue;
    var bgc = backdrop(e); if (!bgc) continue;
    fg = over({ r: fg.r, g: fg.g, b: fg.b, a: fg.a * op }, bgc);
    var px = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight, 10) >= 700, large = px >= 24 || (px >= 18.66 && bold);
    var cr = ratio(fg, bgc);
    if (cr < (large ? 3 : 4.5)) out.push({ sel: e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''), text: t.nodeValue.trim().slice(0, 28), ratio: Math.round(cr * 100) / 100, px: px });
  }
  return out;
};
