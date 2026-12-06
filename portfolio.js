/*
WhatsApp FAB
*/

(function(){
'use strict';

/* ── HERO SLIDESHOW ── */
(function(){
  var slides = document.querySelectorAll('#skv-hero-slides .skv-slide');
  var dots   = document.querySelectorAll('#skv-dots .skv-dot');
  if (!slides.length) return;
  var current = 0, timer = null, INTERVAL = 5000;

  function goTo(idx) {
    var prev = current;
    current = (idx + slides.length) % slides.length;
    if (prev === current) return;
    slides[prev].classList.remove('active');
    slides[current].classList.add('active');
    if (dots[prev]) dots[prev].classList.remove('active');
    if (dots[current]) dots[current].classList.add('active');
  }

  Array.prototype.forEach.call(dots, function(dot) {
    dot.addEventListener('click', function() {
      goTo(parseInt(this.getAttribute('data-idx'), 10));
      clearInterval(timer); timer = setInterval(function(){ goTo(current + 1); }, INTERVAL);
    });
  });

  timer = setInterval(function(){ goTo(current + 1); }, INTERVAL);
})();

/* ── SCROLL REVEAL ── */
(function(){
  var root = document.getElementById('pf');
  if (!root || !window.IntersectionObserver) return;
  var els = root.querySelectorAll('.r,.rl,.rr');
  if (!els.length) return;
  var activated = false;
  var cObs = new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('on'); cObs.unobserve(e.target); } });
  }, { threshold: .08, rootMargin: '0px 0px -20px 0px' });
  var sentinel = document.createElement('div');
  sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:1px;pointer-events:none;';
  root.style.position = root.style.position || 'relative';
  root.insertBefore(sentinel, root.firstChild);
  var sObs = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (e.isIntersecting && !activated) {
        activated = true;
        root.classList.add('js-on');
        els.forEach(function(el){ cObs.observe(el); });
        sObs.disconnect();
        if (root.contains(sentinel)) root.removeChild(sentinel);
      }
    });
  }, { threshold: 0 });
  sObs.observe(sentinel);
  setTimeout(function(){ if (!activated){ root.classList.remove('js-on'); els.forEach(function(el){ el.style.opacity='1'; el.style.transform='none'; }); } }, 1500);
})();

/* ── COUNTERS ── */
function runCounter(el) {
  if (el._done) return; el._done = true;
  var target = parseInt(el.getAttribute('data-count') || '0');
  var suf = el.getAttribute('data-suffix'); if (suf === null) suf = '+';
  var duration = 1800, startTime = null;
  function ease(x){ return 1 - Math.pow(1 - x, 3); }
  function step(ts){
    if (!startTime) startTime = ts;
    var p = Math.min((ts - startTime) / duration, 1);
    el.textContent = Math.floor(ease(p) * target).toLocaleString() + suf;
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = target.toLocaleString() + suf;
  }
  el.textContent = '0' + suf;
  requestAnimationFrame(step);
}
(function(){
  var els = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
  if (!els.length) return;
  if (window.IntersectionObserver) {
    var obs = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if (e.isIntersecting){ runCounter(e.target); obs.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: '200px 0px 200px 0px' });
    els.forEach(function(el){ obs.observe(el); });
  } else {
    els.forEach(function(el){ runCounter(el); });
  }
})();

/* ── VIDEO: one at a time ── */
(function(){
  var vids = document.querySelectorAll('#pf-video video');
  Array.prototype.forEach.call(vids, function(v){
    v.addEventListener('play', function(){
      Array.prototype.forEach.call(vids, function(o){ if (o !== v) o.pause(); });
    });
  });
})();

})();
