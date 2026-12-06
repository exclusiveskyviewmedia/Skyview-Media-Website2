/* Homepage: smooth in-page scrolling and the welcome sound with its mute button */
(function(){
'use strict';
var root=document.getElementById('sv');if(!root)return;

/* smooth scroll to in-page links (e.g. the hero Explore button) */
root.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#"]');if(!a)return;
  var t=document.querySelector(a.getAttribute('href'));
  if(t){e.preventDefault();t.scrollIntoView({behavior:'smooth',block:'start'});}
});


/* ===== welcome sound: try on load + 2s, fall back to first interaction ===== */
var au=document.getElementById('sv-snd'),sb=document.getElementById('sv-snd-btn'),
    ex=document.getElementById('sv-explore'),
    evs=['pointerdown','click','touchstart','touchend','keydown','wheel','scroll','touchmove'];
function unbind(){evs.forEach(function(ev){window.removeEventListener(ev,attempt,true);});}
function allDone(){
  if(au&&au._ok)unbind();
}
function startTrack(a){
  if(!a||a._ok||a._busy)return;
  a._busy=true;
  a.muted=false;
  var p=a.play();
  if(p&&p.then){
    p.then(function(){a._ok=true;a._busy=false;allDone();})
     .catch(function(err){a._busy=false;/* blocked or not ready: keep listening and retry on the next interaction */});
  }else{a._ok=true;a._busy=false;allDone();}
}
function attempt(){
  startTrack(au);
}
if(au){
  au.volume=1;
  /* 1) try the moment the page opens */
  attempt();
  /* 2) try again 2 seconds after load */
  var afterLoad=function(){setTimeout(attempt,2000);};
  if(document.readyState==='complete'){afterLoad();}
  else{window.addEventListener('load',afterLoad);}
  /* 3) fallback: first tap, click, scroll or key press */
  evs.forEach(function(ev){window.addEventListener(ev,attempt,{capture:true,passive:true});});
  /* 4) the hero Explore button (desktop) also triggers the sound; the page scrolls via the smooth-scroll handler above */
  if(ex)ex.addEventListener('click',attempt);
}
if(au&&sb){
  sb.addEventListener('click',function(e){
    e.stopPropagation();
    if(au.ended){au.currentTime=0;au.muted=false;au.play();sb.classList.remove('muted');return;}
    au.muted=!au.muted;sb.classList.toggle('muted',au.muted);
  });
}
})();
