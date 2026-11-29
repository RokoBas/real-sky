# Real Sky

An entertainment horoscope computed from the real sky: IAU constellation boundaries (Ophiuchus included), true positions from [Astronomy Engine](https://github.com/cosinekitty/astronomy), and a playful reading on top.

Live: https://real-sky.netlify.app

## Languages
English, Hrvatski, Deutsch, Italiano, Español, Français. Each language is one file in `src/i18n/`
(`en` and `hr` are split into `*.base.js` + `*.extra.js`). Choose with the header menu or `?lang=xx`.

## Build
```
npm install          # astronomy-engine, used by the constellation-page generator
python3 build.py     # writes dist/ (site + /<lang>/<constellation>/ pages + sitemap)
```
`dist/` is committed. Netlify publishes it as-is (see `netlify.toml`), so every push to `main` deploys.

## Layout
- `src/core.js` astronomy core (chart, Sun's yearly path)
- `src/data.js` constellations, deep-sky objects (with ESO / ESA-Hubble image credits), example moments
- `src/app.js`, `src/body.html`, `src/style.css` the single-page app
- `tools/pages.js` static constellation guide pages
- `static/`, `fonts_src/`, `vendor_src/` copied into `dist/`

Images are hot-linked from ESO and ESA/Hubble (CC BY 4.0, credits shown on each image). To use your own,
change the `img` entries in `src/data.js` and the `img-src` line in `build.py`'s `_headers`.
