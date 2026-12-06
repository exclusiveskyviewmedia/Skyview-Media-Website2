/*
SKYVIEW MEDIA — Internship Program Landing Page
Paste into a systeme.io Custom HTML / Code Block element
*/

(function(){

  /* ═══ SHARED CANVAS PARTICLES ═══ */
  function buildCanvas(id, count, colorA, colorB){
    var cv = document.getElementById(id);
    if(!cv) return;
    var cx = cv.getContext('2d');
    var pts = [];
    function resize(){ cv.width=cv.offsetWidth||900; cv.height=cv.offsetHeight||600; }
    resize();
    window.addEventListener('resize', resize);
    for(var i=0;i<count;i++){
      pts.push({
        x:Math.random()*1200, y:Math.random()*900,
        r:Math.random()*2.2+.5,
        dx:(Math.random()-.5)*.5, dy:(Math.random()-.5)*.5,
        a:Math.random()*.3+.05,
        p:Math.random()*Math.PI*2,
        c:Math.random()>.55 ? colorA : colorB
      });
    }
    (function tick(){
      var W=cv.width,H=cv.height;
      cx.clearRect(0,0,W,H);
      for(var i=0;i<pts.length;i++){
        for(var j=i+1;j<pts.length;j++){
          var dx=pts[i].x-pts[j].x, dy=pts[i].y-pts[j].y;
          var d=Math.sqrt(dx*dx+dy*dy);
          if(d<130){ var a=(1-d/130)*.18; cx.beginPath(); cx.moveTo(pts[i].x,pts[i].y); cx.lineTo(pts[j].x,pts[j].y); cx.strokeStyle='rgba(32,111,190,'+a+')'; cx.lineWidth=.5; cx.stroke(); }
        }
      }
      pts.forEach(function(p){
        p.x+=p.dx; p.y+=p.dy; p.p+=.03;
        if(p.x<0||p.x>W)p.dx*=-1; if(p.y<0||p.y>H)p.dy*=-1;
        var alpha = p.a + Math.sin(p.p)*.15;
        cx.beginPath(); cx.arc(p.x,p.y,p.r,0,Math.PI*2);
        cx.fillStyle=p.c; cx.globalAlpha=alpha; cx.fill(); cx.globalAlpha=1;
      });
      requestAnimationFrame(tick);
    })();
  }
  buildCanvas('ipCanvas', 70, '#206fbe', '#ff8b00');
  buildCanvas('ipApplyCanvas', 50, '#3d8fd4', '#ff8b00');

  /* ═══ HERO HEADLINE WORDS ═══ */
  var line1El = document.getElementById('ipHeroLine1');
  if(line1El){
    ['SkyView','Media'].forEach(function(w,i){
      var s=document.createElement('span');
      s.className='ip-hl-word'; s.textContent=w+(i<1?' ':'');
      line1El.appendChild(s);
      setTimeout(function(){s.classList.add('on');},300+i*200);
    });
  }
  setTimeout(function(){
    var l2=document.getElementById('ipHeroLine2');
    if(l2) l2.classList.add('on');
  },800);

  /* ═══ SCROLL REVEAL — FIXED ═══
     Only hide elements if IntersectionObserver is available.
     This prevents content from staying invisible on browsers
     where the observer doesn't fire correctly.
  ═══════════════════════════════ */
  var page = document.querySelector('.ip-page');

  if(page && 'IntersectionObserver' in window){
    /* Mark page so CSS hides .ip-reveal elements */
    page.classList.add('ip-js-ready');

    var revealObs = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){
          e.target.classList.add('on');
          revealObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -40px 0px' });

    /* Small delay so hidden CSS state is painted before observing */
    setTimeout(function(){
      document.querySelectorAll('.ip-reveal').forEach(function(el){
        revealObs.observe(el);
      });
    }, 50);
  }
  /* If IntersectionObserver not supported: no ip-js-ready class,
     elements stay visible (opacity:1) — no animation, but full content shown */

  /* ═══ STAT COUNTERS ═══ */
  var counted = false;
  function checkStats(){
    if(counted) return;
    var section = document.getElementById('ipEligibility');
    if(!section) return;
    var rect = section.getBoundingClientRect();
    if(rect.top < window.innerHeight - 100){
      counted = true;
      document.querySelectorAll('.ip-stat-big[data-target]').forEach(function(el){
        var target = parseInt(el.getAttribute('data-target'));
        var cur=0, step=Math.max(1,Math.ceil(target/55));
        var timer=setInterval(function(){
          cur+=step; if(cur>=target){cur=target;clearInterval(timer);}
          el.textContent=cur;
        },25);
      });
    }
  }
  window.addEventListener('scroll', checkStats);
  checkStats();

})();
