// The saved Light theme, applied before the first paint (same key as the app: "sairh.theme"). Also wires the header switch.
/* No saved choice: follow the device (light or dark) and follow it when the device switches. A tap on the header switch is a choice and is kept. */
(function () {
  var root = document.documentElement, mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null, saved = null;
  try { saved = localStorage.getItem("sairh.theme"); } catch (e) {}
  function set(light) { if (light) root.setAttribute("data-theme", "light"); else root.removeAttribute("data-theme"); }
  if (saved === "light" || saved === "dark") set(saved === "light"); else if (mq) {
    set(mq.matches);
    var on = function (e) { var s = null; try { s = localStorage.getItem("sairh.theme"); } catch (x) {} if (s) return; set(e.matches); var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", e.matches ? "#f4f8fd" : "#0a1433"); document.querySelectorAll(".sx-theme-sw button").forEach(function (b) { b.setAttribute("aria-pressed", String((b.getAttribute("data-mode") === "light") === e.matches)); }); };
    if (mq.addEventListener) mq.addEventListener("change", on); else if (mq.addListener) mq.addListener(on);
  }
})();
document.addEventListener("DOMContentLoaded", function () {
  var root = document.documentElement;
  var btns = document.querySelectorAll(".sx-theme-sw button");
  function paint() {
    var light = root.getAttribute("data-theme") === "light";
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-pressed", String((btns[i].getAttribute("data-mode") === "light") === light));
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", light ? "#f4f8fd" : "#0a1433");
  }
  for (var i = 0; i < btns.length; i++) btns[i].addEventListener("click", function () {
    var light = this.getAttribute("data-mode") === "light";
    if (light) root.setAttribute("data-theme", "light"); else root.removeAttribute("data-theme");
    try { localStorage.setItem("sairh.theme", light ? "light" : "dark"); } catch (e) {}
    paint();
  });
  paint();
});

/* A speaker photo that fails to load gives way to the initials beside it (data-fallback). */
document.addEventListener("error", function (e) {
  var img = e.target;
  if (!img || img.tagName !== "IMG" || !img.hasAttribute("data-fallback")) return;
  img.style.display = "none";
  if (img.nextElementSibling) img.nextElementSibling.style.display = "flex";
}, true);
