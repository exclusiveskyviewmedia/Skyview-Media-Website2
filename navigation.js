/* SkyView Media: header navigation (mobile menu toggle + current-page highlight) */
(function () {
  'use strict';
  var header = document.getElementById('site-header');
  if (!header) return;
  var btn = header.querySelector('.tg');
  var nav = header.querySelector('.nl');

  function setOpen(open) {
    if (!btn || !nav) return;
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (btn && nav) {
    btn.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', function (e) { if (!header.contains(e.target)) setOpen(false); });
  }

  /* highlight the link that matches the page being viewed */
  var here = location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
  Array.prototype.forEach.call(header.querySelectorAll('.nl a:not(.btn)'), function (a) {
    var p = new URL(a.getAttribute('href'), location.href).pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
    if (p === here) { a.classList.add('on'); a.setAttribute('aria-current', 'page'); }
  });
})();
