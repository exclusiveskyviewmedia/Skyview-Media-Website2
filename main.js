/* SkyView Media: shared bootstrap, loaded on every page */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var y = String(new Date().getFullYear());
  Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) { el.textContent = y; });
})();
