/*
SKYVIEW MEDIA — OFFICE VISIT REQUEST FORM
   Systeme.io Compatible · No Header/Footer · Paste into Custom HTML block
   Submits to Formspree, then redirects to a customised WhatsApp message
*/

(function(){
  var FORM_ENDPOINT = "https://formspree.io/f/xjyvqykw";
  var WHATSAPP_NUMBER = "2348125795874";

  var form = document.getElementById('svm-office-form');
  var btn = document.getElementById('svm-submit-btn');
  var cardBody = document.getElementById('svm-form-body');
  var successEl = document.getElementById('svm-success');
  var errorEl = document.getElementById('svm-error');

  function formatDate(value) {
    if (!value) return '';
    var parts = value.split('-');
    if (parts.length !== 3) return value;
    var months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var y = parts[0], m = parseInt(parts[1], 10) - 1, d = parseInt(parts[2], 10);
    return d + ' ' + months[m] + ' ' + y;
  }

  function formatTime(value) {
    if (!value) return '';
    var parts = value.split(':');
    if (parts.length < 2) return value;
    var h = parseInt(parts[0], 10);
    var min = parts[1];
    var ampm = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12;
    if (h12 === 0) h12 = 12;
    return h12 + ':' + min + ' ' + ampm;
  }

  function buildWhatsAppMessage(data) {
    var msg = "Hello SkyView Media, my name is " + data.name + " from " + data.company + ". " +
      "I am the " + data.position + " there. " +
      "I would like to invite you to visit our office at " + data.office_address + " on " +
      formatDate(data.visit_date) + " at " + formatTime(data.visit_time) + ". " +
      "You can reach me on " + data.phone + " or " + data.email + ".";
    return msg;
  }

  form.addEventListener('submit', function(e){
    e.preventDefault();

    var data = {
      name: document.getElementById('svm-name').value.trim(),
      company: document.getElementById('svm-company').value.trim(),
      email: document.getElementById('svm-email').value.trim(),
      phone: document.getElementById('svm-phone').value.trim(),
      position: document.getElementById('svm-position').value.trim(),
      visit_date: document.getElementById('svm-date').value,
      visit_time: document.getElementById('svm-time').value,
      office_address: document.getElementById('svm-address').value.trim()
    };

    // Basic required-field guard (native HTML5 required already blocks this, this is a safety net)
    for (var key in data) {
      if (!data[key]) {
        form.reportValidity ? form.reportValidity() : alert('Please fill in all fields.');
        return;
      }
    }

    btn.disabled = true;
    btn.textContent = 'Submitting...';

    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(function(response){
      if (response.ok) {
        cardBody.style.display = 'none';
        successEl.style.display = 'block';

        var waMessage = buildWhatsAppMessage(data);
        var waUrl = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(waMessage);

        setTimeout(function(){
          window.location.href = waUrl;
        }, 1800);
      } else {
        response.json().then(function(){
          cardBody.style.display = 'none';
          errorEl.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Submit & Continue On WhatsApp';
        });
      }
    }).catch(function(){
      cardBody.style.display = 'none';
      errorEl.style.display = 'block';
      btn.disabled = false;
      btn.textContent = 'Submit & Continue On WhatsApp';
    });
  });
})();
