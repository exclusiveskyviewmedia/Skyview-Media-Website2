/* Homepage and contact page: count-up numbers, scroll reveal, progress bar, hero spotlight, 3D tilt, magnetic buttons, marquees */
(function(){
'use strict';
var root=document.getElementById('sv');if(!root)return;

/* count-up numbers */
var nums=Array.prototype.slice.call(root.querySelectorAll('[data-c]'));
function run(el){
  if(el._d)return;el._d=1;
  var to=+el.getAttribute('data-c'),sf=el.getAttribute('data-s')||'',t0=null;
  function step(ts){
    if(!t0)t0=ts;
    var p=Math.min((ts-t0)/1500,1),v=Math.floor((1-Math.pow(1-p,3))*to);
    el.textContent=v.toLocaleString('en-US')+(p<1?'':sf);
    if(p<1)requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){run(e.target);io.unobserve(e.target);}});},{threshold:.3});
  nums.forEach(function(n){io.observe(n);});
}else{nums.forEach(function(n){n.textContent=(+n.getAttribute('data-c')).toLocaleString('en-US')+(n.getAttribute('data-s')||'');});}


/* ===== CREATIVE LAYER ===== */
var rm=window.matchMedia('(prefers-reduced-motion:reduce)').matches,hov=window.matchMedia('(hover:hover)').matches;
['sv-rt','sv-lt'].forEach(function(id){var t=document.getElementById(id);if(t)t.innerHTML+=t.innerHTML;});

/* scroll reveal with stagger */
var rvs=Array.prototype.slice.call(root.querySelectorAll('h2,.lead,.ab>div,.ck li,.sc,.ai,.sn,.wg img,.sp div,.tc,.ci,.fm'));
var rio='IntersectionObserver' in window?new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');rio.unobserve(e.target);}});},{threshold:.15}):null;
rvs.forEach(function(el){
  if(!rio)return;
  el.classList.add('rv');
  el.style.setProperty('--d',(Array.prototype.indexOf.call(el.parentNode.children,el)%5)*.12+'s');
  rio.observe(el);
});

/* scroll progress bar */
var pg=document.getElementById('sv-pg');
function prog(){var h=document.documentElement.scrollHeight-window.innerHeight;pg.style.transform='scaleX('+(h>0?Math.min(window.pageYOffset/h,1):0)+')';}
window.addEventListener('scroll',prog,{passive:true});prog();

if(!rm&&hov){
  /* hero spotlight and shape parallax */
  var hero=document.getElementById('sv-hero');
  if(hero)hero.addEventListener('mousemove',function(e){
    var r=hero.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    hero.style.setProperty('--x',x*100+'%');hero.style.setProperty('--y',y*100+'%');
    hero.style.setProperty('--mx',(x-.5)*2);hero.style.setProperty('--my',(y-.5)*2);
  });
  /* 3D tilt on cards */
  root.querySelectorAll('.sc,.tc,.sp div').forEach(function(c){
    c.addEventListener('mousemove',function(e){
      var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      c.style.transform='perspective(800px) rotateY('+x*8+'deg) rotateX('+(-y*8)+'deg) translateY(-4px)';
    });
    c.addEventListener('mouseleave',function(){c.style.transform='';});
  });
  /* magnetic buttons */
  root.querySelectorAll('.btn').forEach(function(b){
    b.addEventListener('mousemove',function(e){
      var r=b.getBoundingClientRect();
      b.style.translate=((e.clientX-r.left-r.width/2)*.18)+'px '+((e.clientY-r.top-r.height/2)*.3)+'px';
    });
    b.addEventListener('mouseleave',function(){b.style.translate='';});
  });
}
})();
