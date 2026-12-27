// Generates static constellation guide pages (13 zodiac constellations x every language) and sitemap.xml.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = process.argv[2], SITE = process.argv[3], DIST = path.join(ROOT, 'dist');
const A = require(require.resolve('astronomy-engine', { paths: [ROOT, path.join(ROOT, '..')] }));
const ctx = { console, Intl, Math, Date }; vm.createContext(ctx);
const rd = p => fs.readFileSync(path.join(ROOT, 'src', p), 'utf8');
vm.runInContext(rd('core.js') + '\n' + rd('data.js').replace(/^const /gm, 'var ') + '\nthis.makeCore=makeCore;', ctx);
for (const l of ['en', 'hr', 'de', 'it', 'es', 'fr']) for (const part of [`${l}.base.js`, `${l}.extra.js`, `${l}.js`, `${l}.v3.js`, `${l}.v4.js`, `${l}.v5.js`]) {
  const p = path.join(ROOT, 'src', 'i18n', part); if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8').replace(/^const /gm, 'var '), ctx);
}
const { I18N, ZOD, ZINFO, GLY, SIGNS, LANGS, VS, objName } = ctx;
const Core = ctx.makeCore(A), now = new Date(), Y = now.getUTCFullYear() + (now.getUTCMonth() === 11 ? 1 : 0) /* December: already next year */, year = Core.sunYear(Y);
const sectors = Core.chart(new Date(Date.UTC(Y, 6, 1)), 0, 0).sectors;
const head = fs.readFileSync(path.join(DIST, 'head-common.html'), 'utf8');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const langs = LANGS.filter(x => I18N[x[0]]);
const urls = [SITE + '/'];
const merge = (segs, key) => { const ss = segs.filter(s => s.key === key).sort((a, b) => a.start - b.start); if (ss.length === 2 && ss[0].start === 0 && ss[1].end >= year.days - 1) return [{ start: ss[1].start, end: ss[0].end, wrap: true }]; return ss; };
for (const [lc, lname, locale] of langs) {
  const L = I18N[lc], t = k => (L.t[k] !== undefined ? L.t[k] : I18N.en.t[k]);
  const cname = s => (L.con[s] && L.con[s].n) || s;
  const df = i => new Date(Date.UTC(Y, 0, 1 + i)).toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  for (const s of ZOD) {
    const Z = L.con[s], info = ZINFO[s], url = `${SITE}/${lc}/${info.slug}/`; urls.push(url);
    const real = merge(year.real, s)[0], days = real.wrap ? real.end + 1 + (year.days - real.start) : real.end - real.start + 1;
    const si = SIGNS.indexOf(s), trop = si >= 0 ? merge(year.trop, si)[0] : null;
    const sec = sectors.filter(x => x.con === s).reduce((a, x) => a + x.width, 0);
    const lf = L.life && L.life[s];
    const V = L.v4, zi = ZOD.indexOf(s), rd2 = L.rd[s] || I18N.en.rd[s];
    const pct = i => (100 * i / year.days).toFixed(2) + '%';
    const barSeg = (seg, cls) => seg.wrap ? `<i class="${cls}" style="left:0;width:${pct(seg.end + 1)}"></i><i class="${cls}" style="left:${pct(seg.start)};width:${pct(year.days - seg.start)}"></i>` : `<i class="${cls}" style="left:${pct(seg.start)};width:${pct(seg.end - seg.start + 1)}"></i>`;
    const alts = langs.map(([l2]) => `<link rel="alternate" hreflang="${l2}" href="${SITE}/${l2}/${info.slug}/">`).join('\n');
    const title = t('pgTitle')(cname(s));
    const desc = t('pgDesc')(cname(s), df(real.start), df(real.end));
    const others = ZOD.filter(x => x !== s).map(x => `<a href="/${lc}/${ZINFO[x].slug}/"><span class="g">${GLY[x]}${VS}</span>${esc(cname(x))}</a>`).join('');
    const html = `<!DOCTYPE html>
<html lang="${lc}">
<head>
${head}
<title>${esc(title)} | Real Sky</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${alts}
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og-image.jpg"><meta name="twitter:card" content="summary_large_image">
</head>
<body class="page">
<header><a class="brand" href="/?lang=${lc}">${esc(t('brand'))} <i class="g">✶${VS}</i></a>
<nav class="pglangs">${langs.map(([l2, n2]) => `<a href="/${l2}/${info.slug}/"${l2 === lc ? ' aria-current="page"' : ''} lang="${l2}">${l2.toUpperCase()}</a>`).join('')}</nav></header>
<section class="band"><div class="wrap pghero">
  <span class="g pgglyph">${GLY[s]}${VS}</span>
  <div><h1>${esc(cname(s))}</h1><p class="lead">${esc(df(real.start))} – ${esc(df(real.end))}</p><p class="mut">${esc(t('pgWidth')(Math.round(sec), days))} ${esc(t('pgArea')(info.area))}.</p>
  <p><a class="btn" href="/?lang=${lc}">${esc(t('pgCta'))}</a></p></div>
</div></section>
<section class="band" style="padding-top:0"><div class="wrap">
  <h2>${esc(t('pgDates')(Y))}</h2>
  <div class="pgbar"><div class="blab"><span>${esc(t('calReal'))}</span><span>${esc(t('calSpan'))}</span></div><div class="pgtrack">${barSeg(real, 'r')}</div>
  <div class="blab"><span>${esc(t('pgSign'))}</span></div><div class="pgtrack">${trop ? barSeg(trop, 'o') : ''}</div></div>
  <p class="mut">${trop ? esc(`${t('pgSign')}: ${df(trop.start)} – ${df(trop.end)}`) : esc(t('pgNoSign'))}</p>
</div></section>
<section class="band" style="padding-top:0"><div class="wrap why">
  <div><h3>${esc(t('pgMyth'))}</h3><p>${esc(Z.myth || I18N.en.con[s].myth)}</p><h3>${esc(t('pgFact'))}</h3><p>${esc(Z.fact)}</p></div>
  <div><h3>${esc(t('pgStars'))}</h3><p>${esc(info.stars.join(', '))}</p><h3>${esc(t('pgObjs'))}</h3><p>${esc(info.objs.map(o => objName(o, lc)).join(' · '))}</p></div>
</div></section>
<section class="band inv"><div class="wrap">
  <h2>${esc(t('pgHoro'))}</h2>
  <div class="cards">
    <div class="card"><div class="k">${esc(t('pgSunL'))}</div><p>${esc(V.big[zi][0])}</p></div>
    <div class="card"><div class="k">${esc(t('pgMoonL'))}</div><p>${esc(V.big[zi][1])}</p></div>
    <div class="card"><div class="k">${esc(t('pgRiseL'))}</div><p>${esc(V.big[zi][2])}</p></div>
  </div>
  <ul class="pgpl">${['Mercury', 'Venus', 'Mars'].map((b, i) => `<li><b>${esc(L.pl[b][0])}.</b> ${esc(V.pl3[zi][i])}</li>`).join('')}</ul>
  ${lf ? `<div class="pglife"><p>${esc(lf.p)}</p><div class="lifeg"><div><h3>${esc(t('strT'))}</h3><ul>${lf.s.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>${esc(t('wkT'))}</h3><ul>${lf.w.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>${esc(t('loveT'))}</h3><p>${esc(lf.l)}</p></div><div><h3>${esc(t('workT'))}</h3><p>${esc(lf.k)}</p></div></div></div>` : ''}
  <div class="dd"><div><h3>${esc(t('doT'))}</h3><ul>${rd2.do.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>${esc(t('dontT'))}</h3><ul>${rd2.dont.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
  <p><a class="btn" style="background:var(--bg);color:var(--ink)" href="/?lang=${lc}">${esc(t('pgCta'))}</a></p>
</div></section>
<section class="band"><div class="wrap"><h2>${esc(t('pgOthers'))}</h2><div class="guides">${others}</div></div></section>
<footer class="band"><div class="wrap"><p>${esc(t('foot'))}</p></div></footer>
</body>
</html>
`;
    const dir = path.join(DIST, lc, info.slug); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), html);
  }
}
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log('pages:', urls.length - 1);
