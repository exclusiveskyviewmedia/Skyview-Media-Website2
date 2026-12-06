/* Contact form (Formspree) used on the homepage and the contact page */
(function(){
'use strict';
var root=document.getElementById('sv');if(!root)return;

/* contact form */
var f=document.getElementById('sv-form'),out=document.getElementById('sv-out');
if(f)f.addEventListener('submit',function(e){
  e.preventDefault();
  var b=f.querySelector('button'),o=b.textContent;b.disabled=true;b.textContent='Sending...';out.textContent='';
  fetch(f.action,{method:'POST',headers:{'Accept':'application/json'},body:new FormData(f)})
  .then(function(r){
    if(r.ok){f.reset();out.textContent='Thanks. We received your message and will reply shortly.';}
    else{out.textContent='Message not sent. Please try again or message us on WhatsApp.';}
    b.disabled=false;b.textContent=o;
  }).catch(function(){out.textContent='Message not sent. Please try again or message us on WhatsApp.';b.disabled=false;b.textContent=o;});
});
})();
