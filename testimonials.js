/*
SKYVIEW MEDIA · testimonials page · v3 · Where Creativity Meets Sales · Systeme.io custom HTML
*/

(function(){
'use strict';
var root=document.getElementById('svt');if(!root)return;
var nums=[].slice.call(root.querySelectorAll('[data-c]'));
function run(el){
  if(el._d)return;el._d=1;
  var to=+el.getAttribute('data-c'),sf=el.getAttribute('data-s')||'',t0=null;
  function step(ts){
    if(!t0)t0=ts;
    var p=Math.min((ts-t0)/1700,1),v=Math.floor((1-Math.pow(1-p,3))*to);
    el.textContent=v.toLocaleString('en-US')+(p<1?'':sf);
    if(p<1)requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
function show(n){n.textContent=(+n.getAttribute('data-c')).toLocaleString('en-US')+(n.getAttribute('data-s')||'');}
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){run(e.target);io.unobserve(e.target);}});},{threshold:.3});
  nums.forEach(function(n){io.observe(n);});
}else{nums.forEach(show);}
root.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#"]');if(!a)return;
  var t=document.querySelector(a.getAttribute('href'));
  if(t){e.preventDefault();t.scrollIntoView({behavior:'smooth',block:'start'});}
});
var f=root.querySelector('.svform');
if(f)f.addEventListener('submit',function(e){
  e.preventDefault();
  var b=f.querySelector('button'),o=b.textContent;b.disabled=true;b.textContent='Sending...';
  fetch(f.action,{method:'POST',headers:{'Accept':'application/json'},body:new FormData(f)})
  .then(function(r){
    if(r.ok){b.textContent='Sent';f.reset();setTimeout(function(){window.location.href='our-services.html';},1200);}
    else{b.textContent='Try again';b.disabled=false;setTimeout(function(){b.textContent=o;},3000);}
  }).catch(function(){b.textContent='Try again';b.disabled=false;setTimeout(function(){b.textContent=o;},3000);});
});
})();
