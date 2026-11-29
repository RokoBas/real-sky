# Real Sky

A horoscope site that calculates the real sky: the official IAU constellation of the Sun,
Moon and planets at your birth (Ophiuchus included), a live sky map, daily transits,
compatibility, Instagram story images and a precession time slider. English and Croatian.

Everything is computed in the visitor's browser. There is no server, no database and no
tracking, so nothing anyone types leaves their device.

## Deploy to Netlify

1. Log in at https://app.netlify.com and open **Add new site → Deploy manually**
   (or go straight to https://app.netlify.com/drop).
2. Drag in the unzipped `realsky-netlify` folder (the one with `index.html` at the top).
   Dragging the zip itself also works.
3. Netlify gives you a `something.netlify.app` address within seconds.
4. Optional: **Domain management → Add a domain** to use your own domain (HTTPS is automatic).

To update the site later, open the site in Netlify → **Deploys** and drag the new folder onto
the page. Each manual deploy uses 15 credits on Netlify's credit-based plans.

### Address

Live at https://real-sky.netlify.app (Netlify project `real-sky`). If you move to your own
domain, change `SITE` at the top of `build.py` (used for the social preview image, canonical
link and sitemap), rebuild and redeploy.

## Edit and rebuild

```
src/style.css     all styling
src/body.html     page structure (tabs, forms, panels)
src/app.js        everything else: calculations, texts (EN + HR), drawing, stories
src/sky-data.js   bright stars, constellation figures and labels (d3-celestial data)
static/           icons and the social preview image
fonts_src/        self-hosted fonts (no Google requests, GDPR-friendly)
vendor_src/       Astronomy Engine 2.1.19
```

Texts live in `src/app.js`: `T` (interface), `Z` (constellation readings and facts),
`RD` / `RS` (planet styles, Do / Don't), `WHY` and `HOW` (Learn tab).

Rebuild with Python 3 (no other dependencies):

```
python3 build.py
```

This writes `dist/` (upload this to Netlify) and `artifact.html` (one-file preview).

## Security headers

`dist/_headers` sets a strict Content Security Policy (only the site's own files load),
no-sniff, no framing and a restrictive Permissions-Policy. If you later add analytics,
payments or a geocoding service, add their domains to the CSP there.

## Credits and licences

- Astronomy Engine by Don Cross, MIT (`vendor_src/LICENSE-astronomy-engine.txt`)
- Star and constellation data from d3-celestial by Olaf Frohn, BSD-3-Clause
  (Yale Bright Star and Hipparcos catalogues)
- Inter and Instrument Serif, SIL Open Font License (`fonts_src/`)
- Constellation lookup: Roman, N. G. (1987), PASP 99, 695

## Next steps

- Payments: Stripe Checkout or a merchant of record (Lemon Squeezy, Paddle) for a paid
  PDF report; print-on-demand (Gelato, Printful) for posters, with a Netlify Function
  receiving the order webhook.
- City search: a geocoding API with a time-zone lookup. The site currently uses a
  built-in list of about 130 cities plus manual coordinates.
