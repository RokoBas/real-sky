#!/usr/bin/env python3
"""Build Real Sky: dist/ for Netlify and artifact.html (single-file preview). Run tools/pages.js afterwards for constellation pages."""
import hashlib, json, os, shutil, subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, DIST = os.path.join(ROOT, 'src'), os.path.join(ROOT, 'dist')
SITE = 'https://real-sky.netlify.app'
rd = lambda p: open(os.path.join(SRC, p), encoding='utf-8').read()
LANGS = ['en', 'hr', 'de', 'it', 'es', 'fr']
i18n = []
for l in LANGS:
    for part in (f'{l}.base.js', f'{l}.extra.js', f'{l}.js', f'{l}.v3.js', f'{l}.v4.js', f'{l}.v5.js'):
        p = os.path.join(SRC, 'i18n', part)
        if os.path.exists(p): i18n.append(open(p, encoding='utf-8').read())
bundle = '\n'.join([rd('core.js'), rd('data.js'), rd('cities.js'), rd('place.js')] + i18n + [rd('app.js')])
css, body, sky = rd('style.css'), rd('body.html'), rd('sky-data.js')
TITLE = 'Real Sky: your horoscope, recalculated from the actual sky'
DESC = ('Enter your birth date, time and place and see where the Sun, Moon and planets really were, '
        'using official IAU constellations, Ophiuchus included. Sky map, eclipses, planets tonight and more.')

# ---------- single-file preview ----------
tz = open(os.path.join(ROOT, 'vendor_src', 'tz-lookup.js'), encoding='utf-8').read()
open(os.path.join(ROOT, 'artifact.html'), 'w', encoding='utf-8').write(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Real Sky Horoscope</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
{css}</style>
<script src="https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js"></script>
</head><body>
{body}
<script>
{tz}
{sky}
{bundle}</script>
</body></html>
''')

# ---------- Netlify site ----------
keep = None
if os.path.isdir(DIST):
    shutil.rmtree(DIST)
for d in ['assets', 'fonts', 'vendor']:
    os.makedirs(os.path.join(DIST, d))
font_css = []
LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
def face(fam, f, w, rng): font_css.append(f"@font-face{{font-family:'{fam}';font-style:normal;font-display:swap;font-weight:{w};src:url(/fonts/{f}) format('woff2');unicode-range:{rng}}}")
for sub, rng in [('latin-ext', EXT), ('latin', LAT)]:
    face('Instrument Serif', f'instrument-serif-{sub}-400-normal.woff2', 400, rng)
    for w in (400, 500, 600): face('Inter', f'inter-{sub}-{w}-normal.woff2', w, rng)
for folder, dest in [('fonts_src', 'fonts'), ('vendor_src', 'vendor'), ('static', '')]:
    for f in os.listdir(os.path.join(ROOT, folder)):
        shutil.copy(os.path.join(ROOT, folder, f), os.path.join(DIST, dest, f))
shutil.copytree(os.path.join(ROOT, 'geo_src'), os.path.join(DIST, 'geo'), dirs_exist_ok=True)
files = {'assets/style.css': '\n'.join(font_css) + '\n' + css, 'assets/sky-data.js': sky, 'assets/app.js': bundle}
ver = {}
for p, txt in files.items():
    open(os.path.join(DIST, p), 'w', encoding='utf-8').write(txt)
    ver[p] = hashlib.sha1(txt.encode()).hexdigest()[:8]
HEAD_COMMON = f'''<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#fafaf8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0b0b0d" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v={ver['assets/style.css']}">'''
open(os.path.join(DIST, 'head-common.html'), 'w').write(HEAD_COMMON)   # used by tools/pages.js, removed after
alts = '\n'.join(f'<link rel="alternate" hreflang="{l}" href="{SITE}/?lang={l}">' for l in LANGS)
open(os.path.join(DIST, 'index.html'), 'w', encoding='utf-8').write(f'''<!DOCTYPE html>
<html lang="en">
<head>
{HEAD_COMMON}
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="{SITE}/">
{alts}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Real Sky">
<meta property="og:url" content="{SITE}/">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:image" content="{SITE}/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE}/og-image.jpg">
</head>
<body>
<noscript><p style="padding:24px">Real Sky calculates the sky in your browser, so it needs JavaScript.</p></noscript>
{body}
<script src="/vendor/astronomy.browser.min.js"></script>
<script src="/vendor/tz-lookup.js"></script>
<script src="/assets/sky-data.js?v={ver['assets/sky-data.js']}"></script>
<script src="/assets/app.js?v={ver['assets/app.js']}"></script>
</body>
</html>
''')
open(os.path.join(DIST, '404.html'), 'w', encoding='utf-8').write('''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lost in space | Real Sky</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/style.css"></head>
<body><section class="band"><div class="wrap"><h1>Lost in space.</h1><p class="who" style="margin:14px 0 24px">This page drifted off the ecliptic. / Ova stranica je odlutala s ekliptike.</p>
<a class="btn" href="/">Back to the sky</a></div></section></body></html>
''')
star = 'M256 92C268 208 304 244 420 256C304 268 268 304 256 420C244 304 208 268 92 256C208 244 244 208 256 92Z'
open(os.path.join(DIST, 'favicon.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#0b0b0d"/><path d="{star}" fill="#8f9cff"/><circle cx="380" cy="132" r="22" fill="#efeee9"/></svg>\n')
json.dump({'name': 'Real Sky', 'short_name': 'Real Sky', 'description': DESC, 'start_url': '/', 'display': 'standalone',
           'background_color': '#0b0b0d', 'theme_color': '#0b0b0d',
           'icons': [{'src': '/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
                     {'src': '/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
                     {'src': '/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]},
          open(os.path.join(DIST, 'site.webmanifest'), 'w'), indent=2)
open(os.path.join(DIST, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n')
open(os.path.join(DIST, '_headers'), 'w').write('''/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(self), interest-cohort=()
  X-Frame-Options: DENY
  Cross-Origin-Opener-Policy: same-origin
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob: https://cdn.eso.org https://cdn.esahubble.org https://esahubble.org https://storage.noirlab.edu https://assets.science.nasa.gov; connect-src 'self' https://photon.komoot.io; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *

/vendor/*
  Cache-Control: public, max-age=31536000, immutable

/site.webmanifest
  Content-Type: application/manifest+json
''')
# constellation pages + sitemap
subprocess.run(['node', os.path.join(ROOT, 'tools', 'pages.js'), ROOT, SITE], check=True)
os.remove(os.path.join(DIST, 'head-common.html'))
print('built', sorted(os.listdir(DIST)))
