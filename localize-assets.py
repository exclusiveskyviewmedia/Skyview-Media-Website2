#!/usr/bin/env python3
"""
Download every image, video and audio file that the site still loads from the old
Systeme.io CDN (d1yei2z3i6k35z.cloudfront.net) into /assets, then point the HTML,
CSS and JS at the local copies.

Run it ONCE, from the project root, on a computer with internet access:

    python3 scripts/localize-assets.py --dry-run     # list what would be downloaded
    python3 scripts/localize-assets.py               # download and rewrite

Needs Python 3.8+ and nothing else (standard library only).
Commit the downloaded files to GitHub afterwards.
"""
import os, re, sys, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CDN = re.compile(r'https://d1yei2z3i6k35z\.cloudfront\.net/[^\s"\'()<>\\#]+')
TEXT_EXT = {'.html', '.css', '.js'}
VIDEO = {'.mp4', '.webm', '.mov', '.m4v'}
AUDIO = {'.mp3', '.wav', '.ogg', '.m4a'}
ICON = {'.ico', '.svg'}

def bucket(url, files):
    name = url.rsplit('/', 1)[1]
    ext = Path(name).suffix.lower()
    if ext in VIDEO: return 'assets/videos'
    if ext in AUDIO: return 'assets/audio'
    if 'logo' in name.lower(): return 'assets/images/logo'
    if ext in ICON: return 'assets/icons'
    if files and all(f.name == 'testimonials.html' for f in files): return 'assets/images/testimonials'
    return 'assets/images/portfolio'

def safe(name):
    return re.sub(r'[^A-Za-z0-9._-]+', '_', name)

def main():
    dry = '--dry-run' in sys.argv
    files = [p for p in ROOT.rglob('*') if p.suffix in TEXT_EXT and 'node_modules' not in p.parts]
    found = {}
    for f in files:
        for u in CDN.findall(f.read_text(encoding='utf-8')):
            found.setdefault(u, set()).add(f)
    print(f'{len(found)} unique CDN files referenced in {len(files)} text files')
    plan = {}
    for u, fs in sorted(found.items()):
        dest = ROOT / bucket(u, fs) / safe(u.rsplit('/', 1)[1])
        plan[u] = dest
        print(('would save ' if dry else 'saving     ') + str(dest.relative_to(ROOT)))
    if dry: return
    failed = []
    for u, dest in plan.items():
        if dest.exists(): continue
        try:
            req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=60) as r: dest.write_bytes(r.read())
        except (urllib.error.URLError, TimeoutError) as e:
            failed.append((u, e)); print('FAILED', u, e)
    ok = {u: d for u, d in plan.items() if d.exists()}
    for f in files:
        txt = f.read_text(encoding='utf-8'); new = txt
        for u, d in ok.items():
            if u in new:
                # path from this file's folder to the saved asset
                new = new.replace(u, os.path.relpath(d, f.parent).replace(os.sep, '/'))
        if new != txt: f.write_text(new, encoding='utf-8')
    print(f'done: {len(ok)} files localised, {len(failed)} failed (those links were left on the CDN)')

if __name__ == '__main__':
    main()
