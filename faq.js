/*
SKYVIEW MEDIA · faq page · v4 · Where Creativity Meets Sales · Systeme.io custom HTML
*/

(function(){
'use strict';
var root=document.getElementById('svf');if(!root)return;
root.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#"]');if(!a)return;
  var t=document.querySelector(a.getAttribute('href'));
  if(t){e.preventDefault();t.scrollIntoView({behavior:'smooth',block:'start'});}
});
})();

/* FAQ accordion with image answers */
(function(){
'use strict';
var items=[].slice.call(document.querySelectorAll('#svf .fi'));
if(!items.length)return;

function panelOf(it){return it.querySelector('.fa');}

/* Let the panel grow with its content. Used once the animation ends
   and again whenever an image finishes loading while the item is open. */
function release(it){
  var p=panelOf(it);
  if(it.classList.contains('open')){p.style.height='auto';}
}

function load(it){
  var im=it.querySelector('img[data-src]');
  if(!im)return;
  var box=im.parentNode;
  im.addEventListener('load',function(){
    box.classList.add('ready');
    box.style.minHeight='0';
    release(it);
  });
  im.addEventListener('error',function(){
    box.classList.add('failed');
    box.innerHTML='<p>This answer image could not load. Please check your connection, or <a href="start-my-campaign.html" target="_blank" rel="noopener">ask us on WhatsApp</a>.</p>';
    release(it);
  });
  im.src=im.getAttribute('data-src');
  im.removeAttribute('data-src');
}

function openItem(it){
  var p=panelOf(it),btn=it.querySelector('.fq');
  load(it);
  it.classList.add('open');
  btn.setAttribute('aria-expanded','true');
  clearTimeout(p._t);
  p.style.height=p.scrollHeight+'px';
  p._t=setTimeout(function(){release(it);},460);
}

function closeItem(it){
  var p=panelOf(it),btn=it.querySelector('.fq');
  clearTimeout(p._t);
  p.style.height=p.offsetHeight+'px';
  void p.offsetHeight;
  it.classList.remove('open');
  btn.setAttribute('aria-expanded','false');
  p.style.height='0px';
}

items.forEach(function(it){
  it.querySelector('.fq').addEventListener('click',function(){
    var was=it.classList.contains('open');
    items.forEach(function(o){if(o!==it&&o.classList.contains('open')){closeItem(o);}});
    if(was){closeItem(it);return;}
    openItem(it);
    /* keep the opened question in view, since the item above has just collapsed */
    setTimeout(function(){
      var top=it.getBoundingClientRect().top;
      if(top<0||top>window.innerHeight*0.6){it.scrollIntoView({behavior:'smooth',block:'start'});}
    },480);
  });
});

/* Quietly fetch the images in the background so answers open instantly */
window.addEventListener('load',function(){setTimeout(function(){items.forEach(load);},1500);});
})();
