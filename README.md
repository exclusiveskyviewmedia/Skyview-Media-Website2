# SkyView Media Website

Static website for **SkyView Media**, "Where Creativity Meets Sales" (Abuja, Nigeria).
Originally built as Systeme.io custom HTML blocks, now organised as a plain static project that can be hosted on GitHub + Netlify or Cloudflare Pages.

## Technology

| Item | Detail |
|---|---|
| Framework | None. Plain **HTML5, CSS3 and vanilla JavaScript** (no build step, no npm dependencies) |
| Fonts | Google Fonts: Montserrat and Poppins (loaded by `<link>` in every page) |
| Forms | [Formspree](https://formspree.io) endpoints (see below), then a WhatsApp hand-off on the booking pages |
| Media | Images, video and audio are currently loaded from the old Systeme.io CDN (see **Images and media**) |
| Hosting | Any static host. `netlify.toml`, `_redirects` and `_headers` are included and also work on Cloudflare Pages |

## Project structure

```
SKYVIEW-MEDIA-WEBSITE/
├── index.html                      Homepage
├── pages/
│   ├── about-us.html
│   ├── our-services.html
│   ├── portfolio.html
│   ├── testimonials.html
│   ├── faq.html
│   ├── apply-for-internship.html
│   ├── contact.html                Homepage "Get in touch" section as its own page
│   ├── start-my-campaign.html      The "Chat with us" page (every Start My Campaign button goes here)
│   ├── book-a-call.html
│   ├── schedule-an-office-visit.html
│   ├── sales-funnel-audit.html     Self-scoring lead-gen quiz
│   └── brand-score-test.html       Self-scoring lead-gen quiz
├── css/
│   ├── global.css                  Body reset, anchor offset, floating-button fixes (all pages)
│   ├── header.css / footer.css     Shared header and footer (all pages)
│   ├── homepage.css, contact.css   Homepage and contact page
│   ├── about.css, services.css, portfolio.css, testimonials.css, faq.css, internship.css
│   └── book-a-call.css, office-visit.css, start-my-campaign.css, sales-funnel-audit.css, brand-score-test.css
├── js/
│   ├── main.js                     Loaded on every page (footer year)
│   ├── navigation.js               Header: mobile menu toggle, current-page highlight
│   ├── animations.js               Homepage and contact page: count-up, scroll reveal, progress bar, hero spotlight, tilt, magnetic buttons
│   ├── forms.js                    Homepage and contact page: contact form
│   ├── interactions.js             Homepage: smooth scroll, welcome sound
│   └── pages/                      One script per standalone page (forms, quizzes, FAQ accordion, slideshows ...)
├── assets/                         images/ (logo, banners, portfolio, testimonials, team), icons/, fonts/, videos/, audio/
├── scripts/localize-assets.py      Optional: copies CDN media into /assets
├── netlify.toml   _redirects   _headers
├── README.md
└── .gitignore
```

Each page's design is scoped under its own root id (`#sv`, `#sva`, `#svs`, `#svf`, `#svt`, `#pf`, `#svm-...`), so page stylesheets cannot affect each other. Keep that pattern when editing.

## Old Systeme.io URL to new file

Old links are redirected by `_redirects`, and every link inside the site now points to the new files.

| Old URL | New file |
|---|---|
| `/` | `index.html` |
| `/about-us`, `/our-services`, `/portfolio`, `/testimonials`, `/faq` | `pages/<same-name>.html` |
| `/apply-for-internship` | `pages/apply-for-internship.html` |
| `/chat-with-us`, `/chat` | `pages/start-my-campaign.html` |
| `/book-a-call` | `pages/book-a-call.html` |
| `/schedule-an-office-visit`, `/officevisit` | `pages/schedule-an-office-visit.html` |
| `/sales-funnel-audit`, `/brand-score-test` | `pages/<same-name>.html` |
| (homepage contact section) | `pages/contact.html` |

## Run locally

Open `index.html` directly, or serve the folder (recommended):

```bash
python3 -m http.server 8000      # then visit http://localhost:8000
# or
npx serve .
```

## Deploy

### 1. Put it on GitHub
```bash
cd SKYVIEW-MEDIA-WEBSITE
git init
git add .
git commit -m "SkyView Media website"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

### 2a. Netlify
1. Netlify dashboard: **Add new site, Import an existing project**, choose the GitHub repo.
2. Build command: leave empty. Publish directory: `.` (already set in `netlify.toml`).
3. Deploy. Then **Domain management, Add a domain** to connect your own domain.

### 2b. Cloudflare Pages
1. Cloudflare dashboard: **Workers & Pages, Create, Pages, Connect to Git**, choose the repo.
2. Framework preset: **None**. Build command: leave empty. Build output directory: `/` (or leave blank).
3. Save and deploy. Add your custom domain under **Custom domains**.

Every push to `main` redeploys automatically on both hosts.

## Forms

| Form | Formspree endpoint |
|---|---|
| Homepage, contact page and Testimonials page forms | `xeeydlde` |
| Book a Call, Schedule an Office Visit | `xjyvqykw` |
| Sales Funnel Audit | `xrpblwgk` |
| Brand Score Test | `xoevwozk` |

If you restrict allowed domains in Formspree, add your new domain there.

## Images and media

All images, video and audio still load from the Systeme.io CDN (`d1yei2z3i6k35z.cloudfront.net`), because that is where they were hosted. They work today, but they depend on your Systeme.io account staying active.

To make the project fully self-contained, run this once on a computer with internet access:

```bash
python3 scripts/localize-assets.py --dry-run   # preview the list (66 files)
python3 scripts/localize-assets.py             # download into /assets and rewrite every reference
git add . && git commit -m "Host media locally" && git push
```

Files are sorted into `assets/images/logo`, `assets/images/testimonials`, `assets/images/portfolio`, `assets/videos` and `assets/audio`. `assets/images/banners`, `assets/images/team`, `assets/icons` and `assets/fonts` are empty placeholders for files you add later. Fonts come from Google Fonts, so `assets/fonts` is empty by design.

## Editing notes

- The header and footer markup is repeated in every HTML file (a static site has no includes). To change the menu, search for `id="site-header"` and edit it in all 13 files.
- Links that point to other pages of this site are relative (`../index.html`, `about-us.html`), so the site works from any folder or sub-path.
- Internal links keep the `target="_blank"` setting they had on Systeme.io.

## Items to review

1. **Two links point to pages that were not part of the supplied code**, so they still go to the live Systeme.io site: `exclusiveskyviewmedia.com/internshipform` (the "Apply for Internship Here" button) and `skyviewmedia.com.ng/apply-for-rebranding` (the "Start my full rebrand" button in the Brand Score Test). If you move `skyviewmedia.com.ng` to Netlify/Cloudflare before rebuilding those two pages here, the rebrand link will stop working.
2. The old pages had no header or footer (Systeme.io supplied them), so a shared header and footer were added using the homepage's original nav and footer styles.
3. `contact.html` reuses the homepage contact section and `start-my-campaign.html` is the former "Chat with us" page.
4. Page titles and meta descriptions are short placeholders. Edit them in each `<head>` for SEO.
