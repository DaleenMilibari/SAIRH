/* The site no longer loads owl.carousel, magnific-popup, isotope, stellar and wow (no page uses them: about 120 KB of code and
   14 KB of styles, nine requests). The old template script (designesia.js) still calls them on every page, on elements that
   do not exist, so these empty stand-ins keep those calls harmless. */
(function ($) {
  'use strict';
  if (!$) return;
  var self = function () { return this; };
  ['owlCarousel', 'magnificPopup', 'isotope', 'stellar'].forEach(function (n) { if (!$.fn[n]) $.fn[n] = self; });
  if (!$.stellar) $.stellar = function () {};
  if (!$.magnificPopup) $.magnificPopup = { close: function () {}, open: function () {} };
  if (!window.WOW) window.WOW = function () { this.init = function () {}; };
})(window.jQuery);
