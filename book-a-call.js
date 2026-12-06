/*
SKYVIEW MEDIA | BOOK A CALL PAGE
   Systeme.io compatible. No header or footer. Paste into a Custom HTML block.
   Submits to Formspree, then opens a customised WhatsApp message.
   Edit the CONFIG block in the script to change hours, days or numbers.
*/

(function () {
  /* ------------------------------------------------------------
     SETTINGS
     OPEN_DAYS : 0 Sunday, 1 Monday ... 6 Saturday
     SLOTS     : start times in 24 hour format
     MAX_DAYS  : how far ahead people can book
     ------------------------------------------------------------ */
  var CONFIG = {
    endpoint: 'https://formspree.io/f/xjyvqykw',
    whatsapp: '2348125795874',
    openDays: [1, 2, 3, 4, 5, 6],
    slots: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    maxDays: 60,
    redirectDelay: 2200
  };

  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  var $ = function (id) { return document.getElementById(id); };
  var form = $('svm-call-form');
  var btn = $('svm-submit-btn');
  var bodyEl = $('svm-call-body');
  var successEl = $('svm-call-success');
  var errorEl = $('svm-call-error');
  var grid = $('svmc-grid');
  var monthEl = $('svmc-month');
  var prevBtn = $('svmc-prev');
  var nextBtn = $('svmc-next');
  var timesBox = $('svmc-times');
  var timesLabel = $('svmc-times-label');
  var slotsBox = $('svmc-slots');
  var errWhen = $('svmc-err-when');
  var errForm = $('svmc-err-form');

  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var firstDay = new Date(today.getTime());
  firstDay.setDate(firstDay.getDate() + 1);
  var lastDay = new Date(today.getTime());
  lastDay.setDate(lastDay.getDate() + CONFIG.maxDays);

  var viewYear = firstDay.getFullYear();
  var viewMonth = firstDay.getMonth();
  var selDate = '';
  var selTime = '';
  var waTimer = null;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  function longDate(value) {
    var p = value.split('-');
    var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    return DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function niceTime(value) {
    var p = value.split(':');
    var h = parseInt(p[0], 10);
    var ampm = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12;
    if (h12 === 0) { h12 = 12; }
    return h12 + ':' + p[1] + ' ' + ampm;
  }

  function isBookable(d) {
    if (d < firstDay || d > lastDay) { return false; }
    return CONFIG.openDays.indexOf(d.getDay()) !== -1;
  }

  /* ---------- Calendar ---------- */
  function renderCalendar() {
    grid.innerHTML = '';
    monthEl.textContent = MONTHS[viewMonth] + ' ' + viewYear;

    var short = ['S','M','T','W','T','F','S'];
    short.forEach(function (s) {
      var h = document.createElement('div');
      h.className = 'svm-dow';
      h.textContent = s;
      grid.appendChild(h);
    });

    var first = new Date(viewYear, viewMonth, 1);
    var startPad = first.getDay();
    var count = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (var b = 0; b < startPad; b++) {
      var blank = document.createElement('button');
      blank.type = 'button';
      blank.className = 'svm-day svm-blank';
      blank.disabled = true;
      blank.setAttribute('tabindex', '-1');
      grid.appendChild(blank);
    }

    for (var n = 1; n <= count; n++) {
      (function (day) {
        var d = new Date(viewYear, viewMonth, day);
        var key = iso(d);
        var cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'svm-day' + (key === selDate ? ' svm-sel' : '');
        cell.textContent = day;
        cell.disabled = !isBookable(d);
        cell.setAttribute('aria-label', longDate(key));
        cell.addEventListener('click', function () { pickDate(key); });
        grid.appendChild(cell);
      })(n);
    }

    var prevOk = (viewYear > firstDay.getFullYear()) || (viewYear === firstDay.getFullYear() && viewMonth > firstDay.getMonth());
    var nextOk = (viewYear < lastDay.getFullYear()) || (viewYear === lastDay.getFullYear() && viewMonth < lastDay.getMonth());
    prevBtn.disabled = !prevOk;
    nextBtn.disabled = !nextOk;
  }

  function pickDate(key) {
    selDate = key;
    selTime = '';
    errWhen.textContent = '';
    renderCalendar();
    renderSlots();
  }

  function renderSlots() {
    slotsBox.innerHTML = '';
    if (!selDate) { timesBox.className = 'svm-times'; return; }
    timesLabel.innerHTML = 'Available times for <strong>' + longDate(selDate) + '</strong>';
    CONFIG.slots.forEach(function (t) {
      var lab = document.createElement('label');
      lab.className = 'svm-slot';
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'svmc-slot';
      input.value = t;
      input.addEventListener('change', function () {
        selTime = t;
        errWhen.textContent = '';
      });
      var span = document.createElement('span');
      span.textContent = niceTime(t);
      lab.appendChild(input);
      lab.appendChild(span);
      slotsBox.appendChild(lab);
    });
    timesBox.className = 'svm-times svm-on';
  }

  prevBtn.addEventListener('click', function () {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderCalendar();
  });
  nextBtn.addEventListener('click', function () {
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderCalendar();
  });

  /* ---------- Form ---------- */
  function readData() {
    var methodEl = form.querySelector('input[name="method"]:checked');
    return {
      name: $('svmc-name').value.trim(),
      company: $('svmc-company').value.trim(),
      email: $('svmc-email').value.trim(),
      phone: $('svmc-phone').value.trim(),
      topic: $('svmc-topic').value,
      method: methodEl ? methodEl.value : '',
      stage: $('svmc-stage').value,
      brief: $('svmc-brief').value.trim(),
      call_date: selDate,
      call_time: selTime
    };
  }

  function validate(data) {
    errForm.textContent = '';
    errWhen.textContent = '';
    var required = ['name', 'company', 'email', 'phone', 'topic', 'method', 'stage'];
    for (var i = 0; i < required.length; i++) {
      if (!data[required[i]]) {
        errForm.textContent = 'Please fill in every field marked with a star.';
        return false;
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errForm.textContent = 'Please enter a valid email address, like name@example.com.';
      return false;
    }
    if (data.phone.replace(/\D/g, '').length < 7) {
      errForm.textContent = 'Please enter a phone number we can reach on WhatsApp.';
      return false;
    }
    if (!data.call_date || !data.call_time) {
      errWhen.textContent = 'Please pick a day and a time for your call.';
      return false;
    }
    return true;
  }

  function buildWhatsAppMessage(d) {
    var msg = 'Hello SkyView Media, my name is ' + d.name + ' from ' + d.company + '. ' +
      'I just booked a call with you for ' + longDate(d.call_date) + ' at ' + niceTime(d.call_time) + '. ' +
      'Please call me by ' + d.method.toLowerCase() + '. ' +
      'I want to talk about: ' + d.topic + '. ' +
      'My business stage: ' + d.stage + '. ' +
      (d.brief ? 'More details: ' + d.brief + ' ' : '') +
      'You can reach me on ' + d.phone + ' or ' + d.email + '.';
    return msg;
  }

  function showError() {
    bodyEl.style.display = 'none';
    successEl.style.display = 'none';
    errorEl.style.display = 'block';
    btn.disabled = false;
    btn.textContent = 'Book My Call & Continue On WhatsApp';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = readData();
    if (!validate(data)) { return; }

    var trap = $('svmc-hp');
    var waUrl = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(buildWhatsAppMessage(data));

    function showSuccess() {
      bodyEl.style.display = 'none';
      errorEl.style.display = 'none';
      successEl.style.display = 'block';
      $('svmc-thanks-title').textContent = 'Thank you, ' + data.name.split(' ')[0] + '. Your call is booked.';
      $('svmc-thanks-when').textContent = longDate(data.call_date) + ' at ' + niceTime(data.call_time) + ' (WAT), by ' + data.method.toLowerCase() + '.';
      $('svmc-wa-link').setAttribute('href', waUrl);
      if (waTimer) { clearTimeout(waTimer); }
      waTimer = setTimeout(function () { window.location.href = waUrl; }, CONFIG.redirectDelay);
      successEl.scrollIntoView({ block: 'start' });
    }

    if (trap && trap.value) { showSuccess(); return; }

    btn.disabled = true;
    btn.textContent = 'Booking...';

    var payload = {
      name: data.name,
      company: data.company,
      email: data.email,
      phone: data.phone,
      call_topic: data.topic,
      call_method: data.method,
      business_stage: data.stage,
      details: data.brief,
      call_date: longDate(data.call_date),
      call_time: niceTime(data.call_time) + ' WAT',
      _subject: 'New call booking: ' + data.company + ' on ' + longDate(data.call_date) + ' at ' + niceTime(data.call_time),
      _replyto: data.email
    };

    fetch(CONFIG.endpoint, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (res.ok) { showSuccess(); } else { showError(); }
    }).catch(function () { showError(); });
  });

  $('svmc-retry').addEventListener('click', function () {
    errorEl.style.display = 'none';
    bodyEl.style.display = 'block';
  });

  renderCalendar();
})();
