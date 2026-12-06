(function () {
  var root = document.getElementById('svm-audit');
  if (!root || root.getAttribute('data-ready') === '1') { return; }
  root.setAttribute('data-ready', '1');

  /* ------------------------------------------------------------
     SETTINGS (the developer edits this part)
     endpoint : optional Formspree (or similar) URL. When set, a
                summary of each completed audit is posted here in the
                background so SkyView can follow up with leads. Leave
                empty to turn this off - the audit still works fully
                without it.
     whatsapp : the team WhatsApp number, international format, no
                plus sign.
     logoUrl  : full link to the logo image. Leave empty to show the
                text name.
     ------------------------------------------------------------ */
  var CONFIG = {
    endpoint: 'https://formspree.io/f/xrpblwgk',
    whatsapp: '2348125795874',
    logoUrl: '',
    brandName: 'Exclusive SkyView Media',
    sound: true
  };

  /* ------------------------------------------------------------
     ANALYTICS - pushes events to window.dataLayer, the standard
     Google Tag Manager convention. This is a safe no-op until a GTM
     container (or anything else reading dataLayer) is installed on
     the page it's embedded in - it just builds a plain array, it
     never calls out to a network. Wire up GTM later and every event
     below starts flowing with no code changes needed.
     Also reads UTM / segment params from the page URL (set by
     whatever links to this page - e.g. a cold email's CTA link) so
     every event and every Formspree submission can be attributed
     back to a campaign.
     ------------------------------------------------------------ */
  var urlParams = new URLSearchParams(window.location.search);
  var ATTRIBUTION = {
    utm_source: urlParams.get('utm_source') || '',
    utm_medium: urlParams.get('utm_medium') || '',
    utm_campaign: urlParams.get('utm_campaign') || '',
    utm_content: urlParams.get('utm_content') || '',
    segment: urlParams.get('segment') || ''
  };
  var DEVICE_TYPE = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
  function trackEvent(eventName, params) {
    window.dataLayer = window.dataLayer || [];
    var payload = {
      event: eventName,
      device_type: DEVICE_TYPE,
      utm_source: ATTRIBUTION.utm_source,
      utm_medium: ATTRIBUTION.utm_medium,
      utm_campaign: ATTRIBUTION.utm_campaign,
      utm_content: ATTRIBUTION.utm_content,
      segment: ATTRIBUTION.segment
    };
    if (params) { for (var k in params) { if (params.hasOwnProperty(k)) { payload[k] = params[k]; } } }
    window.dataLayer.push(payload);
  }
  /* Appends non-empty UTM/segment values onto a Formspree submission so
     every lead record can be traced back to the campaign that sent it. */
  function appendAttribution(params) {
    for (var k in ATTRIBUTION) {
      if (ATTRIBUTION.hasOwnProperty(k) && ATTRIBUTION[k]) { params.append(k, ATTRIBUTION[k]); }
    }
  }

  /* ------------------------------------------------------------
     SOUND EFFECTS - synthesised with the Web Audio API, so nothing
     needs to be uploaded or hosted separately. Set CONFIG.sound to
     false above to turn every sound off in one place.
     Browsers block audio before the visitor has interacted with the
     page, so the audio context is created lazily on the very first
     click rather than on page load.
     ------------------------------------------------------------ */
  var audioCtx = null;
  function getAudioCtx() {
    if (!CONFIG.sound) { return null; }
    try {
      if (!audioCtx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) { return null; }
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') { audioCtx.resume(); }
      return audioCtx;
    } catch (e) { return null; }
  }
  /* One oscillator, one short volume envelope. freq can be a single
     number or an array of numbers played together (a chord). */
  function playTone(freq, opts) {
    var ac = getAudioCtx();
    if (!ac) { return; }
    opts = opts || {};
    var type = opts.type || 'sine';
    var dur = opts.dur || 0.12;
    var peak = opts.peak || 0.08;
    var delay = opts.delay || 0;
    var glideTo = opts.glideTo;
    var freqs = Array.isArray(freq) ? freq : [freq];
    freqs.forEach(function (f) {
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type;
      var t0 = ac.currentTime + delay;
      osc.frequency.setValueAtTime(f, t0);
      if (glideTo) { osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur); }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }
  /* A forward step through the audit - each "Next" click. */
  function sndClick() { playTone(620, { type: 'triangle', dur: 0.05, peak: 0.07 }); }
  /* Stepping back a section. */
  function sndBack() { playTone(420, { type: 'triangle', dur: 0.06, peak: 0.06 }); }
  /* Picking an answer option. */
  function sndSelect() { playTone(760, { type: 'sine', dur: 0.04, peak: 0.035 }); }
  /* The "See my sales funnel score" click - a warm bell/gong. */
  function sndScore() { playTone([523.25, 659.25, 784.0], { type: 'sine', dur: 0.9, peak: 0.09 }); }
  /* WhatsApp / contact buttons - a short confirming double-note. */
  function sndConfirm() {
    playTone(660, { type: 'sine', dur: 0.09, peak: 0.07 });
    playTone(990, { type: 'sine', dur: 0.14, peak: 0.07, delay: 0.09 });
  }
  /* Copy-to-clipboard - a light double tick. */
  function sndCopy() {
    playTone(900, { type: 'sine', dur: 0.05, peak: 0.05 });
    playTone(1200, { type: 'sine', dur: 0.05, peak: 0.05, delay: 0.06 });
  }
  /* Retaking the audit - a downward sweep. */
  function sndReset() { playTone(500, { type: 'sawtooth', dur: 0.22, peak: 0.05, glideTo: 180 }); }

  /* ------------------------------------------------------------
     SCORE BANDS (low to high). Edit label/text/color freely; keep
     "min" values in ascending order covering 0 to 100.
     ------------------------------------------------------------ */
  var BANDS = [
    { min: 0,  label: 'Early-stage funnel, real opportunity', color: 'var(--svm-sun-deep)',  text: 'Several stages of your funnel look disconnected right now, which means real opportunities are likely being missed. The good news: every gap below is specific and fixable, not vague.' },
    { min: 50, label: 'Basic structure, real opportunities', color: 'var(--svm-sun-deep)', text: 'You have real pieces working, but there are gaps between them where customers may be dropping off. Closing your two or three weakest stages first will move this score fastest.' },
    { min: 70, label: 'Solid, converting funnel', color: 'var(--svm-sky)', text: 'Your sales funnel is functional and bringing in results. A few sharper moves would put you ahead of most competitors in your space.' },
    { min: 85, label: 'High-performing funnel', color: 'var(--svm-good)', text: 'Your sales funnel meets the standard of the best-run companies in your industry. From here, the priority is protecting and scaling what is already working.' }
  ];

  /* ------------------------------------------------------------
     CATEGORIES AND QUESTIONS (the developer edits this part)
     Every question is single-select. Each option carries a score
     from 1 (weakest) to 4 (strongest) - edit wording freely but keep
     four options per question so scoring stays consistent.
     ------------------------------------------------------------ */
  var CATEGORIES = [
    {
      id: 'strategy',
      title: 'Sales strategy and offer clarity',
      intro: 'The thinking behind how a stranger becomes a paying customer - your offer, your ideal customer, and your plan to get there.',
      improve: 'Document a specific offer, a clear ideal-customer profile, and a written plan for how a stranger becomes a customer - most businesses are guessing here, and guessing is expensive.',
      strength: 'You know exactly who you are selling to, what you are offering them, and how the journey from stranger to customer works. That clarity is what makes every other stage of the funnel actually work.',
      questions: [
        { id: 'strategy_1', cat: 'strategy', text: 'Do you have a specific, written offer (what you sell, for whom, at what price) rather than a general description of your business?', options: [
          { l: 'No, we describe the business generally', s: 1 },
          { l: 'We have an offer, but it changes depending on who is asking', s: 2 },
          { l: 'We have one written down, but the team does not always use it', s: 3 },
          { l: 'Yes, one clear offer, written down and used consistently', s: 4 }
        ]},
        { id: 'strategy_2', cat: 'strategy', text: 'How clearly can you describe your ideal customer (who they are, what they need, what they can afford)?', options: [
          { l: 'Not really defined', s: 1 },
          { l: 'A rough idea in our heads', s: 2 },
          { l: 'Defined, but not written down anywhere', s: 3 },
          { l: 'Clearly defined and documented', s: 4 }
        ]},
        { id: 'strategy_3', cat: 'strategy', text: 'Do you know your numbers - how many leads you need for one sale, and what it costs to get a lead?', options: [
          { l: 'No idea', s: 1 },
          { l: 'A rough guess', s: 2 },
          { l: 'We know some numbers, not all', s: 3 },
          { l: 'Yes, we track this closely', s: 4 }
        ]}
      ]
    },
    {
      id: 'creatives',
      title: 'Creatives and sales messaging',
      intro: 'The ads, videos, graphics and copy that do the actual selling before a human ever gets involved.',
      improve: 'Invest in creatives built to sell, not just look nice - clear hooks, real benefits, and a specific call to action - and test more than one version instead of running on a single guess.',
      strength: 'Your creatives are built to convert, not just decorate. That is the difference between marketing that gets noticed and marketing that gets sales.',
      questions: [
        { id: 'creatives_1', cat: 'creatives', text: 'Are your ads and marketing creatives built with a specific goal to sell, or mostly to look nice?', options: [
          { l: 'Mostly just to look nice', s: 1 },
          { l: 'A mix, but not intentional', s: 2 },
          { l: 'Mostly built to sell, could be sharper', s: 3 },
          { l: 'Yes, every creative has a clear sales goal', s: 4 }
        ]},
        { id: 'creatives_2', cat: 'creatives', text: 'Does every ad or post have one clear call to action, or are people left to figure out what to do next?', options: [
          { l: 'No clear call to action', s: 1 },
          { l: 'Sometimes', s: 2 },
          { l: 'Usually', s: 3 },
          { l: 'Yes, always a specific next step', s: 4 }
        ]},
        { id: 'creatives_3', cat: 'creatives', text: 'Do your creatives speak to a specific pain point or desire of your ideal customer, or are they generic?', options: [
          { l: 'Generic, could be for anyone', s: 1 },
          { l: 'Somewhat specific', s: 2 },
          { l: 'Mostly specific', s: 3 },
          { l: 'Yes, speaks directly to their exact pain or desire', s: 4 }
        ]}
      ]
    },
    {
      id: 'ads',
      title: 'Paid ads and traffic generation',
      intro: 'How strangers actually find out you exist, and whether that traffic is deliberate or accidental.',
      improve: 'Run paid ads with real audience targeting instead of relying only on organic reach, and put a proper tracking pixel and budget structure in place so every naira spent is measurable.',
      strength: 'You are generating deliberate, trackable traffic instead of hoping people stumble onto you. That is the engine every other part of the funnel depends on.',
      questions: [
        { id: 'ads_gate', gate: true, text: 'Have you run paid ads for your business before, or are you currently running any - Meta, Google, TikTok, or any platform?', options: [
          { l: 'Yes, currently running ads and/or have run them before', s: 'yes' },
          { l: 'No, we have never run paid ads', s: 'no' }
        ]},
        { id: 'ads_1', cat: 'ads', gatedBy: 'ads_gate', text: 'Do you have a tracking pixel and analytics set up to measure what your ads are actually doing?', options: [
          { l: 'No tracking at all', s: 1 },
          { l: 'Some tracking, not sure it is accurate', s: 2 },
          { l: 'Mostly set up', s: 3 },
          { l: 'Yes, fully set up and reviewed regularly', s: 4 }
        ]},
        { id: 'ads_2', cat: 'ads', gatedBy: 'ads_gate', text: 'Is your ad budget planned and consistent, or does it start and stop depending on how business feels that month?', options: [
          { l: 'Starts and stops randomly', s: 1 },
          { l: 'Loosely planned', s: 2 },
          { l: 'Mostly consistent', s: 3 },
          { l: 'Yes, planned and consistent', s: 4 }
        ]},
        { id: 'ads_3', cat: 'ads', gatedBy: 'ads_gate', text: 'Overall, how predictable is your flow of new leads month to month?', options: [
          { l: 'Very unpredictable, feast or famine', s: 1 },
          { l: 'Somewhat unpredictable', s: 2 },
          { l: 'Fairly predictable', s: 3 },
          { l: 'Yes, steady and predictable', s: 4 }
        ]}
      ]
    },
    {
      id: 'website',
      title: 'Website and landing pages',
      intro: 'Where traffic actually lands, and whether that page is built to convert or just to exist.',
      improve: 'Build a dedicated landing page for each offer instead of sending every ad to your homepage, and strip out anything that distracts from the one action you want a visitor to take.',
      strength: 'Your pages are built to convert, not just inform. Visitors know exactly what to do the moment they land.',
      questions: [
        { id: 'website_gate', gate: true, text: 'Do you have a landing page or website you send potential customers to?', options: [
          { l: 'Yes, we have one', s: 'yes' },
          { l: 'No, we do not have one', s: 'no' }
        ]},
        { id: 'website_1', cat: 'website', gatedBy: 'website_gate', text: 'Does your landing page have one clear call to action, or several competing options?', options: [
          { l: 'Several competing options, or none clear', s: 1 },
          { l: 'Somewhat clear', s: 2 },
          { l: 'Mostly one clear action', s: 3 },
          { l: 'Yes, one obvious next step', s: 4 }
        ]},
        { id: 'website_2', cat: 'website', gatedBy: 'website_gate', text: 'Does your page clearly explain the benefit to the customer, or mostly describe your business and its features?', options: [
          { l: 'Mostly about us, not them', s: 1 },
          { l: 'A mix', s: 2 },
          { l: 'Mostly about the benefit to them', s: 3 },
          { l: 'Yes, entirely framed around their benefit', s: 4 }
        ]},
        { id: 'website_3', cat: 'website', gatedBy: 'website_gate', text: 'Do you have trust elements on your page - testimonials, guarantees, real results, certifications?', options: [
          { l: 'None', s: 1 },
          { l: 'One or two, not prominent', s: 2 },
          { l: 'A few, reasonably visible', s: 3 },
          { l: 'Yes, strong and prominent', s: 4 }
        ]}
      ]
    },
    {
      id: 'followup',
      title: 'Email and follow-up sequence',
      intro: 'What happens after someone shows interest but does not buy immediately - which is most people, every time.',
      improve: 'Set up an automated follow-up sequence with several touches over days, not one message and silence, and aim to make first contact within minutes, not days.',
      strength: 'You follow up like it is a system, not an afterthought. Most sales are lost right here, and you are capturing them.',
      questions: [
        { id: 'followup_gate', gate: true, text: 'Do you have any kind of follow-up sequence - email, SMS or WhatsApp - for people who do not buy immediately?', options: [
          { l: 'Yes, we have some kind of follow-up', s: 'yes' },
          { l: 'No, we do not follow up', s: 'no' }
        ]},
        { id: 'followup_1', cat: 'followup', gatedBy: 'followup_gate', text: 'When someone shows interest - fills a form, messages you, comments - how fast do you typically respond?', options: [
          { l: 'Hours or days later, if at all', s: 1 },
          { l: 'Same day, sometimes', s: 2 },
          { l: 'Usually within a couple of hours', s: 3 },
          { l: 'Within minutes, every time', s: 4 }
        ]},
        { id: 'followup_2', cat: 'followup', gatedBy: 'followup_gate', text: 'How many times do you typically follow up with a lead before giving up?', options: [
          { l: 'Once, maybe twice', s: 1 },
          { l: 'A few times', s: 2 },
          { l: 'Several times over a week or two', s: 3 },
          { l: 'A full multi-touch sequence over weeks', s: 4 }
        ]},
        { id: 'followup_3', cat: 'followup', gatedBy: 'followup_gate', text: 'Are your leads stored and tracked in one place - a CRM or organised list - or scattered across chats and notebooks?', options: [
          { l: 'Scattered everywhere', s: 1 },
          { l: 'Loosely organised', s: 2 },
          { l: 'Mostly organised in one place', s: 3 },
          { l: 'Yes, tracked properly in one system', s: 4 }
        ]}
      ]
    },
    {
      id: 'conversion',
      title: 'Sales process and conversion',
      intro: 'What actually happens when a lead is ready to buy, and how well that moment is handled.',
      improve: 'Build a defined sales process - a script or checklist for handling objections and closing - and start tracking your close rate so you know exactly where deals are lost.',
      strength: 'Your sales process is deliberate and consistent, not improvised. That is what turns interest into revenue reliably.',
      questions: [
        { id: 'conversion_1', cat: 'conversion', text: 'Do you have a defined sales process - steps, a script or checklist - for turning an interested lead into a paying customer?', options: [
          { l: 'No, it is improvised every time', s: 1 },
          { l: 'A rough idea, not written down', s: 2 },
          { l: 'Partly defined', s: 3 },
          { l: 'Yes, clearly defined and followed', s: 4 }
        ]},
        { id: 'conversion_2', cat: 'conversion', text: 'Do you track your close rate - how many leads actually become paying customers?', options: [
          { l: 'No idea', s: 1 },
          { l: 'A rough guess', s: 2 },
          { l: 'We track it loosely', s: 3 },
          { l: 'Yes, tracked closely', s: 4 }
        ]},
        { id: 'conversion_3', cat: 'conversion', text: 'Overall, how confident are you that your sales process would work even if you personally were not the one closing every deal?', options: [
          { l: 'Not confident, it depends entirely on me', s: 1 },
          { l: 'Somewhat confident', s: 2 },
          { l: 'Fairly confident', s: 3 },
          { l: 'Very confident, it works without me', s: 4 }
        ]}
      ]
    }
  ];

  /* ------------------------------------------------------------
     SCORING CATEGORIES (6, one per section above). Each question
     carries a "cat" tag matching one of these ids. Kept as a
     separate list from CATEGORIES, same pattern as our other tools,
     so scoring can be regrouped later without touching the questions.
     ------------------------------------------------------------ */
  var SCORE_CATS = [
    { id: 'strategy', title: 'Sales strategy and offer clarity',
      improve: 'Document a specific offer, a clear ideal-customer profile, and a written plan for how a stranger becomes a customer - most businesses are guessing here, and guessing is expensive.',
      strength: 'You know exactly who you are selling to, what you are offering them, and how the journey from stranger to customer works. That clarity is what makes every other stage of the funnel actually work.' },
    { id: 'creatives', title: 'Creatives and sales messaging',
      improve: 'Invest in creatives built to sell, not just look nice - clear hooks, real benefits, and a specific call to action - and test more than one version instead of running on a single guess.',
      strength: 'Your creatives are built to convert, not just decorate. That is the difference between marketing that gets noticed and marketing that gets sales.' },
    { id: 'ads', title: 'Paid ads and traffic generation',
      improve: 'Run paid ads with real audience targeting instead of relying only on organic reach, and put a proper tracking pixel and budget structure in place so every naira spent is measurable.',
      strength: 'You are generating deliberate, trackable traffic instead of hoping people stumble onto you. That is the engine every other part of the funnel depends on.' },
    { id: 'website', title: 'Website and landing pages',
      improve: 'Build a dedicated landing page for each offer instead of sending every ad to your homepage, and strip out anything that distracts from the one action you want a visitor to take.',
      strength: 'Your pages are built to convert, not just inform. Visitors know exactly what to do the moment they land.' },
    { id: 'followup', title: 'Email and follow-up sequence',
      improve: 'Set up an automated follow-up sequence with several touches over days, not one message and silence, and aim to make first contact within minutes, not days.',
      strength: 'You follow up like it is a system, not an afterthought. Most sales are lost right here, and you are capturing them.' },
    { id: 'conversion', title: 'Sales process and conversion',
      improve: 'Build a defined sales process - a script or checklist for handling objections and closing - and start tracking your close rate so you know exactly where deals are lost.',
      strength: 'Your sales process is deliberate and consistent, not improvised. That is what turns interest into revenue reliably.' }
  ];

  /* ------------------------------------------------------------
     Code below does not need editing
     ------------------------------------------------------------ */
  var INTRO = {
    id: 'intro', title: 'Before we start', intro: 'Tell us who to send the results to. Your information is used to provide your audit results and, if you choose, help you discuss them with SkyView Media. We will not sell your information.',
    questions: [
      { id: 'full_name', kind: 'text', required: true, autocomplete: 'given-name', label: 'First name' },
      { id: 'business_name', kind: 'text', required: true, label: 'Business name' },
      { id: 'email', kind: 'email', required: true, autocomplete: 'email', label: 'Email address' }
    ]
  };

  var SECTIONS = [INTRO].concat(CATEGORIES);
  var Q = {};
  var cur = 0;
  var last = SECTIONS.length - 1;

  var stepsBox = root.querySelector('.ss-steps');
  var fill = root.querySelector('.ss-fill');
  var sun = root.querySelector('.ss-sun');
  var track = root.querySelector('.ss-track');
  var stepLabel = root.querySelector('.ss-step-label');
  var titleEl = root.querySelector('.ss-title');
  var leadEl = root.querySelector('.ss-lead');
  var backBtn = root.querySelector('.ss-back');
  var nextBtn = root.querySelector('.ss-next');
  var navBox = root.querySelector('.ss-nav');
  var noteBox = root.querySelector('.ss-note');
  var resultsBox = root.querySelector('.ss-results');
  var heroNum = root.querySelector('.ss-hv-num');
  var heroBand = root.querySelector('.ss-hero-band');
  var heroText = root.querySelector('.ss-hero-text');
  var dangerAlert = root.querySelector('.ss-danger-alert');
  var meterFill = root.querySelector('.ss-meter-fill');
  var catsBox = root.querySelector('.ss-cats');
  var goodList = root.querySelector('.ss-good-list');
  var improveList = root.querySelector('.ss-improve-list');
  var goodPanel = root.querySelector('.ss-good');
  var improvePanel = root.querySelector('.ss-improve');
  var opportunityEl = root.querySelector('.ss-opportunity');
  var ctaText = root.querySelector('.ss-cta-text');
  var waBtns = root.querySelectorAll('.ss-wa');
  var copyBtn = root.querySelector('.ss-copy');
  var retakeBtn = root.querySelector('.ss-retake');
  var reviewLaterBtn = root.querySelector('.ss-review-later');
  var copyBox = root.querySelector('.ss-copybox');
  var startBtns = root.querySelectorAll('.ss-start-audit');
  var helpAsk = root.querySelector('.ss-help-ask');
  var helpYesBtn = root.querySelector('.ss-help-yes');
  var helpNoBtn = root.querySelector('.ss-help-no');
  var helpPhoneBox = root.querySelector('.ss-help-phone');
  var helpPhoneInput = root.querySelector('#ss-f-help_phone');
  var helpSubmitBtn = root.querySelector('.ss-help-submit');
  var helpSentMsg = root.querySelector('.ss-help-sent');

  var lastResultText = '';

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs) {
      if (k === 'text') { n.textContent = attrs[k]; }
      else { n.setAttribute(k, attrs[k]); }
    }
    (kids || []).forEach(function (c) { if (c) { n.appendChild(c); } });
    return n;
  }

  if (CONFIG.logoUrl) {
    var logoBox = root.querySelector('.ss-logo');
    logoBox.textContent = '';
    logoBox.appendChild(el('img', { src: CONFIG.logoUrl, alt: CONFIG.brandName }));
  }

  function setError(wrap, msg) {
    var err = wrap.querySelector('.ss-err');
    if (err) { err.textContent = msg || ''; }
    if (msg) { wrap.classList.add('ss-bad'); } else { wrap.classList.remove('ss-bad'); }
  }

  /* Intro fields (plain inputs) */
  function buildField(q) {
    var fid = 'ss-f-' + q.id;
    var wrap = el('div', { 'class': 'ss-q', 'data-q': q.id });
    var label = el('label', { 'class': 'ss-label', 'for': fid });
    label.appendChild(document.createTextNode(q.label));
    if (q.required) { label.appendChild(el('span', { 'class': 'ss-req', 'text': 'Required' })); }
    wrap.appendChild(label);
    var field = el('input', { 'class': 'ss-input', 'type': q.kind, 'id': fid, 'name': q.id });
    if (q.autocomplete) { field.setAttribute('autocomplete', q.autocomplete); }
    if (q.placeholder) { field.setAttribute('placeholder', q.placeholder); }
    if (q.kind === 'tel') { field.setAttribute('inputmode', 'tel'); }
    wrap.appendChild(field);
    wrap.appendChild(el('p', { 'class': 'ss-err', 'aria-live': 'polite' }));
    wrap.addEventListener('input', function () { setError(wrap, ''); });
    return wrap;
  }

  /* Scored questions (radio, four options) */
  function buildQuestion(q) {
    var fid = 'ss-f-' + q.id;
    var wrap = el('div', { 'class': 'ss-q', 'data-q': q.id });
    var label = el('div', { 'class': 'ss-label', 'id': fid + '-l' });
    label.appendChild(document.createTextNode(q.text));
    label.appendChild(el('span', { 'class': 'ss-req', 'text': 'Required' }));
    wrap.appendChild(label);
    var opts = el('div', { 'class': 'ss-opts', 'role': 'radiogroup', 'aria-labelledby': fid + '-l' });
    q.options.forEach(function (o, i) {
      var input = el('input', { 'type': 'radio', 'name': q.id, 'value': String(o.s) });
      opts.appendChild(el('label', { 'class': 'ss-opt' }, [input, el('span', { 'text': o.l })]));
    });
    wrap.appendChild(opts);
    wrap.appendChild(el('p', { 'class': 'ss-err', 'aria-live': 'polite' }));
    wrap.addEventListener('change', function () { setError(wrap, ''); sndSelect(); });
    return wrap;
  }

  SECTIONS.forEach(function (s) {
    var sec = el('section', { 'class': 'ss-step' });
    sec.hidden = true;
    sec.appendChild(el('h3', { 'class': 'ss-sec-title', 'text': s.title }));
    sec.appendChild(el('p', { 'class': 'ss-sec-intro', 'text': s.intro }));
    s.questions.forEach(function (q) {
      Q[q.id] = q;
      sec.appendChild(q.kind ? buildField(q) : buildQuestion(q));
    });
    stepsBox.appendChild(sec);
  });
  var stepEls = stepsBox.querySelectorAll('.ss-step');

  function wrapOf(q) { return root.querySelector('[data-q="' + q.id + '"]'); }

  function fieldValue(q) {
    var w = wrapOf(q);
    var f = w.querySelector('input');
    return f ? f.value.trim() : '';
  }

  function questionScore(q) {
    var w = wrapOf(q);
    var sel = w.querySelector('input:checked');
    return sel ? Number(sel.value) : 0;
  }

  /* Conditional gating: some categories open with a Yes/No gate question.
     "No" hides that category's scored sub-questions and auto-selects the
     weakest option on each so compute() keeps working with no other
     changes. "Yes" reveals them and clears any auto-selection so the
     person has to actually answer. */
  CATEGORIES.forEach(function (cat) {
    var gateQ = null;
    cat.questions.forEach(function (q) { if (q.gate) { gateQ = q; } });
    if (!gateQ) { return; }
    var subs = cat.questions.filter(function (q) { return q.gatedBy === gateQ.id; });
    var subWraps = subs.map(wrapOf);

    subWraps.forEach(function (w) { w.hidden = true; });

    var gateWrap = wrapOf(gateQ);
    gateWrap.addEventListener('change', function () {
      var sel = gateWrap.querySelector('input:checked');
      if (!sel) { return; }
      var open = sel.value === 'yes';
      subWraps.forEach(function (w) {
        w.hidden = !open;
        setError(w, '');
        var radios = w.querySelectorAll('input[type="radio"]');
        if (open) {
          radios.forEach(function (r) { r.checked = false; });
        } else {
          radios.forEach(function (r) { r.checked = (r.value === '1'); });
        }
      });
    });
  });

  function validate(idx) {
    var firstBad = null;
    SECTIONS[idx].questions.forEach(function (q) {
      var w = wrapOf(q);
      if (w.hidden) { return; }
      var msg = '';
      if (q.kind) {
        var v = fieldValue(q);
        if (q.required && v === '') { msg = 'Please answer this question.'; }
        else if (v && q.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { msg = 'Please enter a valid email address.'; }
        else if (v && q.kind === 'tel' && v.replace(/\D/g, '').length < 7) { msg = 'Please enter a phone number we can reach on WhatsApp.'; }
      } else {
        var sel = w.querySelector('input:checked');
        if (!sel) { msg = 'Please choose one option.'; }
      }
      setError(w, msg);
      if (msg && !firstBad) { firstBad = w; }
    });
    if (firstBad) {
      var target = firstBad.querySelector('input');
      if (target) { target.focus(); }
      firstBad.scrollIntoView({ block: 'center' });
      return false;
    }
    return true;
  }

  function show(i) {
    cur = i;
    for (var n = 0; n < stepEls.length; n++) { stepEls[n].hidden = (n !== i); }
    var pct = ((i + 1) / SECTIONS.length) * 100;
    fill.style.width = pct + '%';
    sun.style.left = pct + '%';
    track.setAttribute('aria-valuemax', SECTIONS.length);
    track.setAttribute('aria-valuenow', i + 1);
    stepLabel.textContent = 'Section ' + (i + 1) + ' of ' + SECTIONS.length + ' · ' + Math.round(pct) + '% complete: ' + SECTIONS[i].title;
    backBtn.style.display = i === 0 ? 'none' : '';
    nextBtn.textContent = i === last ? 'See my sales funnel score' : 'Next';
    if (root.classList.contains('ss-started')) {
      trackEvent('question_progress', { section: i + 1, section_total: SECTIONS.length, percent_complete: Math.round(pct), section_title: SECTIONS[i].title });
    }
    if (root.getBoundingClientRect().top < 0) { root.scrollIntoView({ block: 'start' }); }
  }

  function bandFor(pct) {
    var b = BANDS[0];
    for (var i = 0; i < BANDS.length; i++) { if (pct >= BANDS[i].min) { b = BANDS[i]; } }
    return b;
  }

  function compute() {
    var sums = {};
    SCORE_CATS.forEach(function (c) { sums[c.id] = { earned: 0, max: 0 }; });
    Object.keys(Q).forEach(function (qid) {
      var q = Q[qid];
      if (!q.cat || !sums[q.cat]) { return; } // skips intro fields, which have no scoring category
      sums[q.cat].earned += questionScore(q);
      sums[q.cat].max += 4;
    });
    var totalEarned = 0, totalMax = 0;
    var catResults = SCORE_CATS.map(function (c) {
      var s = sums[c.id];
      totalEarned += s.earned; totalMax += s.max;
      return { id: c.id, title: c.title, improve: c.improve, strength: c.strength, pct: Math.round((s.earned / s.max) * 100) };
    });
    var overall = Math.round((totalEarned / totalMax) * 100);
    return { overall: overall, cats: catResults };
  }

  function renderResults(r) {
    var band = bandFor(r.overall);
    var isLow = r.overall < 50;
    heroNum.textContent = r.overall;
    dangerAlert.classList.toggle('ss-on', isLow);
    heroBand.textContent = band.label;
    heroBand.style.background = band.color;
    heroBand.style.color = '#fff';
    heroText.textContent = band.text;
    meterFill.style.width = r.overall + '%';
    meterFill.style.background = band.color;

    catsBox.innerHTML = '';
    r.cats.forEach(function (c) {
      var cb = bandFor(c.pct);
      var row = el('div', { 'class': 'ss-cat-row' });
      var top = el('div', { 'class': 'ss-cat-top' }, [
        el('span', { 'class': 'ss-cat-name', 'text': c.title }),
        el('span', { 'class': 'ss-cat-pct', 'text': c.pct + '%' })
      ]);
      var trackEl = el('div', { 'class': 'ss-cat-track' });
      var fillEl = el('div', { 'class': 'ss-cat-fill' });
      fillEl.style.width = c.pct + '%';
      fillEl.style.background = cb.color;
      trackEl.appendChild(fillEl);
      row.appendChild(top);
      row.appendChild(trackEl);
      catsBox.appendChild(row);
    });

    var good = r.cats.filter(function (c) { return c.pct >= 75; }).sort(function (a, b) { return b.pct - a.pct; });
    var weak = r.cats.filter(function (c) { return c.pct < 75; }).sort(function (a, b) { return a.pct - b.pct; });

    goodList.innerHTML = '';
    if (good.length) {
      good.forEach(function (c) {
        goodList.appendChild(el('li', {}, [document.createTextNode(''), (function () { var s = el('span'); s.innerHTML = '<strong>' + c.title + ' (' + c.pct + '%).</strong> ' + c.strength; return s; })()]));
      });
      goodPanel.style.display = '';
    } else {
      goodList.appendChild(el('li', { text: 'Nothing scored 75% or higher yet - the improvement list below is where to start.' }));
    }

    improveList.innerHTML = '';
    if (weak.length) {
      weak.forEach(function (c) {
        improveList.appendChild(el('li', {}, [(function () { var s = el('span'); s.innerHTML = '<strong>' + c.title + ' (' + c.pct + '%).</strong> ' + c.improve; return s; })()]));
      });
      improvePanel.style.display = '';
      opportunityEl.innerHTML = 'Your first area to consider: <strong>' + weak[0].title + ' (' + weak[0].pct + '%)</strong>';
    } else {
      improvePanel.style.display = 'none';
      opportunityEl.innerHTML = '';
    }

    lastResultText = buildResultText(r, band, good, weak);
  }

  function buildResultText(r, band, good, weak) {
    var lines = [
      'Sales Funnel Audit - ' + fieldValue(Q.business_name),
      'Name: ' + fieldValue(Q.full_name),
      'Overall score: ' + r.overall + '% - ' + band.label,
      ''
    ];
    r.cats.forEach(function (c) { lines.push(c.title + ': ' + c.pct + '%'); });
    lines.push('');
    if (weak.length) {
      lines.push('To improve:');
      weak.forEach(function (c) { lines.push('- ' + c.title + ' (' + c.pct + '%): ' + c.improve); });
      lines.push('');
    }
    if (good.length) {
      lines.push('Doing well:');
      good.forEach(function (c) { lines.push('- ' + c.title + ' (' + c.pct + '%): ' + c.strength); });
    }
    return lines.join('\n');
  }

  function waLink(r, band, weak) {
    var top = weak.slice(0, 2).map(function (c) { return c.title; }).join(' and ');
    var msg = [
      'Hello ' + CONFIG.brandName + ', I just completed the Sales Funnel Audit.',
      '',
      '*Name:* ' + fieldValue(Q.full_name),
      '*Business:* ' + fieldValue(Q.business_name),
      '*Score:* ' + r.overall + '% (' + band.label + ')',
      top ? '*Weakest areas:* ' + top : '',
      '',
      'I would like to discuss building out a full, connected sales funnel.'
    ].filter(function (l) { return l !== ''; }).join('\n');
    return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(msg);
  }

  function postResults(r, band) {
    if (!CONFIG.endpoint) { return; }
    var trap = root.querySelector('.ss-hp input');
    if (trap && trap.value) { return; }
    var params = new URLSearchParams();
    params.append('full_name', fieldValue(Q.full_name));
    params.append('business_name', fieldValue(Q.business_name));
    params.append('email', fieldValue(Q.email));
    params.append('overall_score', r.overall + '%');
    params.append('band', band.label);
    r.cats.forEach(function (c) { params.append(c.id + '_pct', c.pct + '%'); });
    appendAttribution(params);
    params.append('_subject', 'Sales Funnel Audit: ' + fieldValue(Q.business_name) + ' (' + r.overall + '%)');
    params.append('_replyto', fieldValue(Q.email));
    fetch(CONFIG.endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: params }).catch(function () {});
  }

  /* Capture the lead the moment the intro is done, so a drop-off partway
     through the questions still leaves us their contact details. Only
     fires once. */
  var partialSent = false;
  function postPartialLead() {
    if (partialSent || !CONFIG.endpoint) { return; }
    var trap = root.querySelector('.ss-hp input');
    if (trap && trap.value) { return; }
    partialSent = true;
    var params = new URLSearchParams();
    params.append('full_name', fieldValue(Q.full_name));
    params.append('business_name', fieldValue(Q.business_name));
    params.append('email', fieldValue(Q.email));
    params.append('status', 'Started audit, not yet completed');
    appendAttribution(params);
    params.append('_subject', 'Sales Funnel Audit (started): ' + fieldValue(Q.business_name));
    params.append('_replyto', fieldValue(Q.email));
    fetch(CONFIG.endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: params }).catch(function () {});
  }

  var auditCompleted = false;
  function finish() {
    var r = compute();
    var band = bandFor(r.overall);
    var weak = r.cats.filter(function (c) { return c.pct < 75; }).sort(function (a, b) { return a.pct - b.pct; });
    renderResults(r);
    postResults(r, band);
    stepsBox.style.display = 'none';
    navBox.style.display = 'none';
    noteBox.style.display = 'none';
    root.querySelector('.ss-hp').style.display = 'none';
    resultsBox.className = 'ss-results ss-on';
    titleEl.style.display = 'none';
    leadEl.style.display = 'none';
    track.style.display = 'none';
    stepLabel.className = 'ss-step-label ss-done';
    stepLabel.textContent = 'Your results are ready. Review each stage below to see what’s already working and where there may be room to improve, then chat with a SkyView Media Sales Funnel Expert if you’d like help.';
    waBtns.forEach(function (btn) { btn.onclick = function () { sndConfirm(); trackEvent('strategy_cta_clicked'); window.open(waLink(r, band, weak), '_blank'); }; });
    auditCompleted = true;
    trackEvent('audit_completed', { overall_score: r.overall, band: band.label });
    trackEvent('result_viewed', { overall_score: r.overall, band: band.label });
    if (root.getBoundingClientRect().top < 0) { root.scrollIntoView({ block: 'start' }); }
  }

  function reset() {
    sndReset();
    root.querySelectorAll('input').forEach(function (i) {
      if (i.type === 'radio') { i.checked = false; } else { i.value = ''; }
    });
    root.querySelectorAll('.ss-q').forEach(function (w) { setError(w, ''); });
    copyBox.className = 'ss-copybox';
    stepsBox.style.display = '';
    navBox.style.display = '';
    noteBox.style.display = '';
    root.querySelector('.ss-hp').style.display = '';
    resultsBox.className = 'ss-results';
    titleEl.style.display = '';
    leadEl.style.display = '';
    track.style.display = '';
    stepLabel.className = 'ss-step-label';
    resetHelpAsk();
    show(0);
  }

  /* Landing CTAs reveal the quiz itself. */
  function startAudit() {
    sndClick();
    trackEvent('audit_cta_click');
    root.classList.add('ss-started');
    show(0);
    trackEvent('audit_started');
    root.scrollIntoView({ block: 'start' });
  }
  startBtns.forEach(function (b) { b.addEventListener('click', startAudit); });

  /* Post-results opt-in: only ask for a phone number if the visitor
     actively asks for help. Keeps the initial form to name/business/email. */
  function resetHelpAsk() {
    if (!helpAsk) { return; }
    helpAsk.style.display = '';
    helpPhoneBox.hidden = true;
    helpSentMsg.hidden = true;
    if (helpPhoneInput) { helpPhoneInput.value = ''; }
    setError(helpPhoneBox, '');
  }
  function postHelpRequest(phone) {
    if (!CONFIG.endpoint) { return; }
    var params = new URLSearchParams();
    params.append('full_name', fieldValue(Q.full_name));
    params.append('business_name', fieldValue(Q.business_name));
    params.append('email', fieldValue(Q.email));
    params.append('whatsapp', phone);
    params.append('status', 'Requested help after seeing audit results');
    appendAttribution(params);
    params.append('_subject', 'Sales Funnel Audit (wants help): ' + fieldValue(Q.business_name));
    params.append('_replyto', fieldValue(Q.email));
    fetch(CONFIG.endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: params }).catch(function () {});
  }
  if (helpYesBtn) {
    helpYesBtn.addEventListener('click', function () {
      sndSelect();
      helpPhoneBox.hidden = false;
      if (helpPhoneInput) { helpPhoneInput.focus(); }
    });
  }
  if (helpNoBtn) {
    helpNoBtn.addEventListener('click', function () {
      sndSelect();
      helpAsk.style.display = 'none';
    });
  }
  if (helpSubmitBtn) {
    helpSubmitBtn.addEventListener('click', function () {
      var v = helpPhoneInput ? helpPhoneInput.value.trim() : '';
      if (v.replace(/\D/g, '').length < 7) {
        setError(helpPhoneBox, 'Please enter a phone number we can reach on WhatsApp.');
        return;
      }
      setError(helpPhoneBox, '');
      sndConfirm();
      postHelpRequest(v);
      trackEvent('phone_submitted');
      helpPhoneBox.hidden = true;
      helpSentMsg.hidden = false;
    });
  }

  function copyText() {
    sndCopy();
    copyBox.value = lastResultText;
    copyBox.className = 'ss-copybox ss-on';
    function ok() { copyBtn.textContent = 'Copied'; }
    function fallback() { copyBox.focus(); copyBox.select(); try { document.execCommand('copy'); ok(); } catch (e) {} }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastResultText).then(ok, fallback);
    } else { fallback(); }
  }

  nextBtn.addEventListener('click', function () {
    if (!validate(cur)) { return; }
    if (cur === 0) { postPartialLead(); }
    if (cur < last) { sndClick(); show(cur + 1); } else { sndScore(); finish(); }
  });
  backBtn.addEventListener('click', function () { if (cur > 0) { sndBack(); show(cur - 1); } });
  copyBtn.addEventListener('click', copyText);
  retakeBtn.addEventListener('click', reset);
  if (reviewLaterBtn) {
    reviewLaterBtn.addEventListener('click', function () {
      var hero = root.querySelector('.ss-hero');
      if (hero) { hero.scrollIntoView({ block: 'start' }); }
    });
  }

  /* Office-visit CTAs appear in two places (right after results, and
     lower in the visit panel) - track whichever one gets clicked. */
  root.querySelectorAll('.ss-office-cta').forEach(function (a) {
    a.addEventListener('click', function () { trackEvent('office_visit_cta_clicked'); });
  });

  /* form_started: first time the visitor actually interacts with the
     intro (name/business/email) fields, fired once. */
  var formStarted = false;
  var introStep = stepEls[0];
  if (introStep) {
    introStep.addEventListener('input', function () {
      if (!formStarted) { formStarted = true; trackEvent('form_started'); }
    });
  }

  /* form_abandoned: best-effort signal for visitors who started
     (gave at least one intro field, or moved past intro) but left
     before seeing their result. */
  window.addEventListener('beforeunload', function () {
    if ((formStarted || cur > 0) && !auditCompleted) {
      trackEvent('form_abandoned', { last_section_reached: cur + 1, section_total: SECTIONS.length });
    }
  });

  trackEvent('page_view');
  show(0);
})();
