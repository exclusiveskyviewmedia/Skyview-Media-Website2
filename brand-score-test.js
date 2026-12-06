(function () {
  var root = document.getElementById('svm-score');
  if (!root || root.getAttribute('data-ready') === '1') { return; }
  root.setAttribute('data-ready', '1');

  /* ------------------------------------------------------------
     SETTINGS (the developer edits this part)
     endpoint : optional Formspree (or similar) URL. When set, a
                summary of each completed test is posted here in the
                background so SkyView can follow up with leads. Leave
                empty to turn this off - the test still works fully
                without it.
     whatsapp : the team WhatsApp number, international format, no
                plus sign.
     logoUrl  : full link to the logo image. Leave empty to show the
                text name.
     ------------------------------------------------------------ */
  var CONFIG = {
    endpoint: 'https://formspree.io/f/xoevwozk',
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
  /* A forward step through the test - each "Next" click. */
  function sndClick() { playTone(620, { type: 'triangle', dur: 0.05, peak: 0.07 }); }
  /* Stepping back a section. */
  function sndBack() { playTone(420, { type: 'triangle', dur: 0.06, peak: 0.06 }); }
  /* Picking an answer option. */
  function sndSelect() { playTone(760, { type: 'sine', dur: 0.04, peak: 0.035 }); }
  /* The "See my brand score" click - a warm bell/gong. */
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
  /* Retaking the test - a downward sweep. */
  function sndReset() { playTone(500, { type: 'sawtooth', dur: 0.22, peak: 0.05, glideTo: 180 }); }

  /* ------------------------------------------------------------
     SCORE BANDS (low to high). Edit label/text/color freely; keep
     "min" values in ascending order covering 0 to 100.
     ------------------------------------------------------------ */
  var BANDS = [
    { min: 0,  label: 'Early-stage brand, real opportunity', color: 'var(--svm-sun-deep)', text: 'Several parts of your brand look disconnected right now, which likely means lost trust and sales. The good news: every gap below is specific and fixable, not vague.' },
    { min: 50, label: 'Developing brand', color: 'var(--svm-sun-deep)', text: 'You have some real pieces in place, but gaps are creating an inconsistent impression. Fixing your two or three weakest areas first will move the score fastest.' },
    { min: 70, label: 'Solid brand foundation', color: 'var(--svm-sky)', text: 'Your brand is working and recognisable. A few sharper moves would put you on par with the best in your industry.' },
    { min: 85, label: 'Strong, consistent brand', color: 'var(--svm-good)', text: 'Your brand meets the standard of well established, professional brands. From here, the priority is protecting this consistency as you grow.' }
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
      title: 'Brand strategy and positioning',
      intro: 'The thinking behind the brand - what it stands for, who it is for, and where it is going.',
      improve: 'Write a one-sentence positioning statement - what you do, for whom, and why you are different - get the whole team saying it the same way, and set clear 1 to 2 year goals everyone can work toward.',
      strength: 'Your positioning is clear, it guides real decisions, and your team is pulling in the same direction. That is the foundation most businesses skip.',
      questions: [
        { id: 'strategy_1', cat: 'strategy', text: 'Do you have a clear, one-sentence answer for what your brand does and who it serves?', options: [
          { l: 'No, we do not have one yet', s: 1 },
          { l: 'We have an idea, but it changes depending on who is asking', s: 2 },
          { l: 'We have one, but not everyone on the team says it the same way', s: 3 },
          { l: 'Yes - it is written down and the whole team says it the same way', s: 4 }
        ]},
        { id: 'strategy_2', cat: 'strategy', text: 'How well do you understand who your ideal customer is?', options: [
          { l: 'Not really defined', s: 1 },
          { l: 'A rough idea in our heads', s: 2 },
          { l: 'Defined, but not written down anywhere', s: 3 },
          { l: 'Clearly defined and documented (needs, behaviour, budget)', s: 4 }
        ]},
        { id: 'strategy_3', cat: 'strategy', text: 'If a customer compared you to your top competitors, could they clearly say why you are different?', options: [
          { l: 'No, we look and sound similar to everyone else', s: 1 },
          { l: 'Maybe, if they looked closely', s: 2 },
          { l: 'Yes, but we could explain it better ourselves', s: 3 },
          { l: 'Yes, it is obvious and we say it often', s: 4 }
        ]},
        { id: 'strategy_4', cat: 'strategy', text: 'Do you have a written brand strategy (mission, values, positioning)?', options: [
          { l: 'No', s: 1 },
          { l: 'Just in my head', s: 2 },
          { l: 'A rough document we rarely open', s: 3 },
          { l: 'Yes, documented and used when we make decisions', s: 4 }
        ]},
        { id: 'strategy_5', cat: 'strategy', text: 'Do decisions in your business - pricing, marketing, even who you hire - line up with a clear brand direction?', options: [
          { l: 'No, decisions are made case by case with no real direction', s: 1 },
          { l: 'Sometimes, but it depends on who is deciding', s: 2 },
          { l: 'Mostly, though it is not written down anywhere', s: 3 },
          { l: 'Yes, every major decision is checked against our brand direction', s: 4 }
        ]},
        { id: 'strategy_6', cat: 'strategy', text: 'Do you have clear goals for what your brand should achieve in the next 1 to 2 years?', options: [
          { l: 'No specific goals', s: 1 },
          { l: 'A general idea, nothing written down', s: 2 },
          { l: 'Written goals, but we do not track progress against them', s: 3 },
          { l: 'Yes, clear documented goals we actively track', s: 4 }
        ]}
      ]
    },
    {
      id: 'identity',
      title: 'Visual identity and brand voice',
      intro: 'How the brand looks and sounds - logo, colours, materials, tone and message.',
      improve: 'Invest in a professional logo, a simple one-page guideline for colours and fonts, and a clear tone of voice - so everything you put out, from a flyer to a caption, sounds and looks like the same business.',
      strength: 'Your visual identity and voice are consistent and professional across every touchpoint. That builds instant trust before anyone reads a word.',
      questions: [
        { id: 'identity_1', cat: 'visual', text: 'Do you have a professionally designed logo?', options: [
          { l: 'No logo, or one made quickly with no design input', s: 1 },
          { l: 'A logo, but it does not feel premium', s: 2 },
          { l: 'A decent logo, but no formal guidelines around it', s: 3 },
          { l: 'A professional logo with usage guidelines', s: 4 }
        ]},
        { id: 'identity_2', cat: 'visual', text: 'Are your brand colours and fonts the same everywhere - website, social media, print?', options: [
          { l: 'They are different depending on where you look', s: 1 },
          { l: 'Mostly similar, but not exact', s: 2 },
          { l: 'Mostly consistent, with a few exceptions', s: 3 },
          { l: 'Always exactly the same everywhere', s: 4 }
        ]},
        { id: 'identity_3', cat: 'visual', text: 'How would you rate the visual quality of your marketing materials (flyers, posts, packaging)?', options: [
          { l: 'Basic or inconsistent quality', s: 1 },
          { l: 'Okay, but it could look more polished', s: 2 },
          { l: 'Good, generally professional', s: 3 },
          { l: 'Excellent and consistently on-brand', s: 4 }
        ]},
        { id: 'identity_4', cat: 'messaging', text: 'Can a stranger understand what you offer within 5 seconds of seeing your page or profile?', options: [
          { l: 'No, it is confusing', s: 1 },
          { l: 'They would have to read a while to get it', s: 2 },
          { l: 'Mostly, with a bit of digging', s: 3 },
          { l: 'Yes, immediately clear', s: 4 }
        ]},
        { id: 'identity_5', cat: 'messaging', text: 'Does your brand have a consistent tone of voice (formal, friendly, bold, and so on)?', options: [
          { l: 'No, it changes depending on who is writing', s: 1 },
          { l: 'Somewhat, but it is not intentional', s: 2 },
          { l: 'Mostly consistent', s: 3 },
          { l: 'Yes, clearly defined and followed', s: 4 }
        ]},
        { id: 'identity_6', cat: 'messaging', text: 'Do you have a tagline or short pitch that people actually remember?', options: [
          { l: 'No', s: 1 },
          { l: 'We have one, but it does not stick', s: 2 },
          { l: 'Yes, but we rarely use it', s: 3 },
          { l: 'Yes, and we use it everywhere', s: 4 }
        ]}
      ]
    },
    {
      id: 'presence',
      title: 'Digital presence and customer experience',
      intro: 'How the brand shows up online, and what happens once someone becomes a customer.',
      improve: 'Improve your website, post consistently where your customers actually are, and standardise how your team handles every customer - then start collecting the testimonials that prove it is working.',
      strength: 'Customers can find you easily online and get a consistent, trustworthy experience once they do. That is what turns first-time buyers into repeat customers.',
      questions: [
        { id: 'presence_1', cat: 'digital', text: 'How would you rate your website, or the lack of one?', options: [
          { l: 'No website', s: 1 },
          { l: 'Outdated or hard to use', s: 2 },
          { l: 'Decent, but it could be improved', s: 3 },
          { l: 'Modern, fast and easy to use', s: 4 }
        ]},
        { id: 'presence_2', cat: 'digital', text: 'How active and consistent are you on social media?', options: [
          { l: 'Rarely post, or not active at all', s: 1 },
          { l: 'Post occasionally, inconsistent look', s: 2 },
          { l: 'Post regularly and mostly on-brand', s: 3 },
          { l: 'Consistent schedule, on-brand every time', s: 4 }
        ]},
        { id: 'presence_3', cat: 'digital', text: 'What do your online reviews and ratings look like?', options: [
          { l: 'Mostly negative, or none at all', s: 1 },
          { l: 'Mixed reviews', s: 2 },
          { l: 'Mostly positive', s: 3 },
          { l: 'Strong ratings with many positive reviews', s: 4 }
        ]},
        { id: 'presence_4', cat: 'experience', text: 'Is the experience customers get the same every time, regardless of who serves them?', options: [
          { l: 'No, it depends on the day or the person', s: 1 },
          { l: 'Somewhat consistent', s: 2 },
          { l: 'Mostly consistent', s: 3 },
          { l: 'Yes, always consistent', s: 4 }
        ]},
        { id: 'presence_5', cat: 'experience', text: 'Do you have testimonials, case studies or proof of results you can show?', options: [
          { l: 'No', s: 1 },
          { l: 'A few, not organised anywhere', s: 2 },
          { l: 'Some, and we use them occasionally', s: 3 },
          { l: 'Plenty, and we use them actively in marketing', s: 4 }
        ]},
        { id: 'presence_6', cat: 'experience', text: 'Would your customers recommend you to a friend without hesitation?', options: [
          { l: 'Not sure, or probably not', s: 1 },
          { l: 'Maybe', s: 2 },
          { l: 'Most would', s: 3 },
          { l: 'Yes, confidently', s: 4 }
        ]}
      ]
    },
    {
      id: 'recognition',
      title: 'Brand recognition and competitive edge',
      intro: 'How known, memorable and defensible the brand is in its market.',
      improve: 'Show up consistently in front of the people you want as customers, and focus on being memorable and different rather than cheaper - repetition of your look and message is what builds recognition over time.',
      strength: 'Your brand is recognisable, shows up consistently, and commands real loyalty. That is a genuine competitive advantage, not a nice-to-have.',
      questions: [
        { id: 'recognition_1', cat: 'recognition', text: 'If your logo was hidden, would people still recognise your brand from its colours or style?', options: [
          { l: 'No', s: 1 },
          { l: 'Maybe a few loyal customers', s: 2 },
          { l: 'Most regular customers would', s: 3 },
          { l: 'Yes, easily', s: 4 }
        ]},
        { id: 'recognition_2', cat: 'recognition', text: 'How much of your new business comes from referrals or word of mouth?', options: [
          { l: 'Very little', s: 1 },
          { l: 'Some', s: 2 },
          { l: 'A good amount', s: 3 },
          { l: 'Most of our new business', s: 4 }
        ]},
        { id: 'recognition_3', cat: 'recognition', text: 'Can you charge a premium compared to competitors because of your brand?', options: [
          { l: 'No, we compete mainly on price', s: 1 },
          { l: 'Sometimes', s: 2 },
          { l: 'Often', s: 3 },
          { l: 'Yes, customers expect to pay more for us', s: 4 }
        ]},
        { id: 'recognition_4', cat: 'recognition', text: 'Overall, how known is your brand in your target market?', options: [
          { l: 'Barely known', s: 1 },
          { l: 'Known by a small circle', s: 2 },
          { l: 'Fairly well known', s: 3 },
          { l: 'Well known and respected', s: 4 }
        ]},
        { id: 'recognition_5', cat: 'recognition', text: 'How consistently does your brand show up in front of the people you want as customers (content, ads, activity)?', options: [
          { l: 'Rarely - we show up only when we remember to', s: 1 },
          { l: 'Occasionally, in bursts', s: 2 },
          { l: 'Fairly regularly', s: 3 },
          { l: 'Consistently, on a real schedule', s: 4 }
        ]},
        { id: 'recognition_6', cat: 'recognition', text: 'If your business disappeared for 6 months, would your customers miss you specifically, or just find another option?', options: [
          { l: 'They would barely notice, or move on immediately', s: 1 },
          { l: 'A few loyal customers would miss us', s: 2 },
          { l: 'Most would miss us, but could replace us eventually', s: 3 },
          { l: 'They would miss us badly - nothing else feels like us', s: 4 }
        ]}
      ]
    }
  ];

  /* ------------------------------------------------------------
     SCORING CATEGORIES (6, independent of the 4 sections above).
     Each question above carries a "cat" tag matching one of these
     ids - that tag decides which of these 6 the answer counts
     toward, no matter which of the 4 sections the question lives
     in on screen. Results (category bars, strengths/improvements)
     are always reported against these 6.
     ------------------------------------------------------------ */
  var SCORE_CATS = [
    { id: 'strategy', title: 'Brand strategy and positioning',
      improve: 'Write a one-sentence positioning statement - what you do, for whom, and why you are different - get the whole team saying it the same way, and set clear 1 to 2 year goals everyone can work toward.',
      strength: 'Your positioning is clear, it guides real decisions, and your team is pulling in the same direction. That is the foundation most businesses skip.' },
    { id: 'visual', title: 'Visual identity',
      improve: 'Invest in a professional logo and a simple one-page guideline (colours, fonts, spacing) so every material looks like it comes from the same business.',
      strength: 'Your visual identity is consistent and professional across platforms. That builds instant trust before anyone reads a word.' },
    { id: 'messaging', title: 'Messaging and voice',
      improve: 'Simplify your message so a stranger understands what you do within 5 seconds, and write down your tone of voice so everyone sounds the same.',
      strength: 'People understand what you do quickly, and your voice is consistent. That combination is rarer than most businesses realise.' },
    { id: 'digital', title: 'Digital presence and reputation',
      improve: 'Improve your website, post consistently on the platforms your customers actually use, and ask happy customers for reviews.',
      strength: 'Your online presence is active, easy to find and consistent. Keep that rhythm going.' },
    { id: 'experience', title: 'Customer experience and trust',
      improve: 'Standardise how your team handles customers from first contact to delivery, and start collecting testimonials and case studies you can show off.',
      strength: 'Customers get a consistent, trustworthy experience. That is what turns first-time buyers into repeat customers.' },
    { id: 'recognition', title: 'Brand recognition and competitive edge',
      improve: 'Show up consistently in front of the people you want as customers, and focus on being memorable and different rather than cheaper - repetition of your look and message is what builds recognition over time.',
      strength: 'Your brand is recognisable, shows up consistently, and commands real loyalty. That is a genuine competitive advantage, not a nice-to-have.' }
  ];

  /* ------------------------------------------------------------
     Code below does not need editing
     ------------------------------------------------------------ */
  var INTRO = {
    id: 'intro', title: 'Before we start', intro: 'Tell us who to send the results to. Your information is used to provide your test results and, if you choose, help you discuss them with SkyView Media. We will not sell your information.',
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

  function validate(idx) {
    var firstBad = null;
    SECTIONS[idx].questions.forEach(function (q) {
      var w = wrapOf(q);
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
    nextBtn.textContent = i === last ? 'See my brand score' : 'Next';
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
      'Brand Score Test - ' + fieldValue(Q.business_name),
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
      'Hello ' + CONFIG.brandName + ', I just completed the Brand Score Test.',
      '',
      '*Name:* ' + fieldValue(Q.full_name),
      '*Business:* ' + fieldValue(Q.business_name),
      '*Score:* ' + r.overall + '% (' + band.label + ')',
      top ? '*Weakest areas:* ' + top : '',
      '',
      'I would like to discuss improving my brand.'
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
    params.append('_subject', 'Brand Score Test: ' + fieldValue(Q.business_name) + ' (' + r.overall + '%)');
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
    params.append('status', 'Started brand score test, not yet completed');
    appendAttribution(params);
    params.append('_subject', 'Brand Score Test (started): ' + fieldValue(Q.business_name));
    params.append('_replyto', fieldValue(Q.email));
    fetch(CONFIG.endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: params }).catch(function () {});
  }

  var testCompleted = false;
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
    stepLabel.textContent = 'Your results are ready. Review each stage below to see what’s already working and where there may be room to improve, then chat with a SkyView Media Branding Expert if you’d like help.';
    waBtns.forEach(function (btn) { btn.onclick = function () { sndConfirm(); trackEvent('strategy_cta_clicked'); window.open(waLink(r, band, weak), '_blank'); }; });
    testCompleted = true;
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

  /* Landing CTAs reveal the test itself. */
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
    params.append('status', 'Requested help after seeing test results');
    appendAttribution(params);
    params.append('_subject', 'Brand Score Test (wants help): ' + fieldValue(Q.business_name));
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
     intro (first name/business/email) fields, fired once. */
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
    if ((formStarted || cur > 0) && !testCompleted) {
      trackEvent('form_abandoned', { last_section_reached: cur + 1, section_total: SECTIONS.length });
    }
  });

  trackEvent('page_view');
  show(0);
})();
