new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const Core = makeCore(Astronomy);
const store = { get(k){ try { return JSON.parse(localStorage.getItem('realsky:' + k)); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem('realsky:' + k, JSON.stringify(v)); } catch(e){} } };
const navL = (navigator.language || 'en').slice(0, 2).toLowerCase();
let lang = store.get('lang') || (LANGS.some(x => x[0] === navL) ? navL : 'en');
try { const ql = new URLSearchParams(location.search).get('lang'); if (ql && Object.hasOwn(I18N, ql)) lang = ql; } catch (e) {}
if (!Object.hasOwn(I18N, lang)) lang = 'en';
function momentInput() {
  const doy = d => { const [, m, dd] = d.split('-').map(Number); return (m - 1) * 30.44 + dd; };
  const n = new Date(), today = n.getMonth() * 30.44 + n.getDate();
  const dist = m => { const x = Math.abs(doy(m.d) - today); return Math.min(x, 365.25 - x); };
  const i = MOMENTS.reduce((b, m, k) => dist(m) < dist(MOMENTS[b]) ? k : b, 0), m = MOMENTS[i];
  return { date: m.d, time: m.tm || '12:00', unk: !!m.unk, place: m.place, cust: false, lat: m.lat, lon: m.lon, tz: m.tz, example: true, moment: i };
}
const remembered = !!store.get('remember');
if (!remembered) { for (const k of ['input', 'partner', 'here']) store.set(k, null); }
let input = remembered ? store.get('input') : null;
if (!input || input.example) input = momentInput();
let result = null;
const yearCache = {};
const C = () => I18N[lang] || I18N.en;
const t = k => { const v = C().t[k]; return v !== undefined ? v : I18N.en.t[k]; };
const loc = () => (LANGS.find(x => x[0] === lang) || LANGS[0])[2];
const latin = s => (typeof CCEN !== 'undefined' && CCEN[s]) ? CCEN[s][2] : s;
const cname = s => (C().con[s] && C().con[s].n) || (C().cn && C().cn[s]) || latin(s);
const cglyph = s => GLY[s] ? GLY[s] + VS : '';
const pname = b => C().pl[b][0];
const GUIDE = location.protocol === 'file:' ? 'https://real-sky.netlify.app' : '';   // constellation guide pages
const tag = s => `<span class="g">${cglyph(s)}</span> ${esc(cname(s))}`;
const inParts = s => t('inC')(s, cname(s));
const joinIn = (p, g, n) => p + (g ? ' ' + g : '') + (/[’']$/.test(p) && !g ? '' : ' ') + n;
const tagIn = s => joinIn(esc(inParts(s)[0]), cglyph(s) ? `<span class="g">${cglyph(s)}</span>` : '', esc(inParts(s)[1]));
const txtIn = s => joinIn(inParts(s)[0], cglyph(s), inParts(s)[1]);
const V4 = () => C().v4 || I18N.en.v4;
const onPath = (chart, b) => ZOD.includes(b.con) ? b.con : (zodAt(chart.sectors, b.lon) || 'Psc');   // nearest constellation on the Sun's path
const keep = (k, v) => store.set(k, $('remember').checked ? v : null);                              // personal data is stored only on request

// ---------- Place search: src/place.js ----------
const { normS, attachAC, placeOf, findCity } = makePlaces({ esc, t, loc, lang: () => lang });

// ---------- Time zones ----------
function tzOffsetMin(tz, ms) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p = {}; for (const x of f.formatToParts(new Date(ms))) p[x.type] = x.value;
  const d = new Date(0); d.setUTCFullYear(+p.year, +p.month - 1, +p.day); d.setUTCHours(+p.hour % 24, +p.minute, +p.second, 0);
  return Math.round((d.getTime() - ms) / 6e4);
}
function zonedToUTC(y, mo, d, h, mi, tz) {
  const g = new Date(0); g.setUTCFullYear(y, mo - 1, d); g.setUTCHours(h, mi, 0, 0);
  const gm = g.getTime(); let off = tzOffsetMin(tz, gm); let u = gm - off * 6e4;
  const off2 = tzOffsetMin(tz, u); if (off2 !== off) { u = gm - off2 * 6e4; off = off2; }
  return { ms: u, off };
}
const fmtOff = m => (m < 0 ? '−' : '+') + String(Math.floor(Math.abs(m) / 60)).padStart(2, '0') + ':' + String(Math.abs(m) % 60).padStart(2, '0');

// ---------- Compute ----------
const sunYearOf = y => yearCache[y] || (yearCache[y] = Core.sunYear(y));
// The Sun's whole stay in the constellation of day `doy` (days counted from 1 January of year y), also across New Year.
function sunStay(y, doy) {
  const Y0 = sunYearOf(y), s = Y0.real.find(x => doy >= x.start && doy <= x.end); if (!s) return null;
  let { start, end } = s;
  if (start === 0) { const q = sunYearOf(y - 1), l = q.real[q.real.length - 1]; if (l.key === s.key) start = l.start - q.days; }
  if (end === Y0.days - 1) { const f = sunYearOf(y + 1).real[0]; if (f.key === s.key) end = Y0.days + f.end; }
  return { key: s.key, start, end };
}

function compute() {
  const [y, mo, d] = input.date.split('-').map(Number);
  const [h, mi] = input.unk || !input.time ? [12, 0] : input.time.split(':').map(Number);
  const z = zonedToUTC(y, mo, d, h, mi, input.tz);
  const c = Core.chart(new Date(z.ms), input.lat, input.lon);
  if (!yearCache[y]) yearCache[y] = Core.sunYear(y);
  const doy = Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(y, 0, 1)) / 864e5);
  const ph = Astronomy.MoonPhase(c.time), ill = Astronomy.Illumination('Moon', c.time).phase_fraction;
  result = { ...c, y, doy, off: z.off, year: yearCache[y], when: new Date(Date.UTC(y, mo - 1, d)), phase: phaseIdx(ph, ill), lit: Math.round(ill * 100) };
}

// First entry and last exit of a slow planet's passage through constellation `con` around `date`. Retrograde loops that
// briefly carry it back over the border (gaps up to `gap` days) count as one passage.
const stayCache = {};
function planetStay(body, con, date) {
  const key = body + con + isoOf(date); if (stayCache[key]) return stayCache[key];
  const obs = new Astronomy.Observer(input.lat, input.lon, 0), step = { Jupiter: 4, Saturn: 8, Uranus: 15, Neptune: 25, Pluto: 25 }[body], gap = { Jupiter: 260, Saturn: 330, Uranus: 400, Neptune: 700, Pluto: 1100 }[body];
  const inside = ms => { const e = Astronomy.Equator(body, Astronomy.MakeTime(new Date(ms)), obs, false, true); return Astronomy.Constellation(e.ra, e.dec).symbol === con; };
  const edge = dir => {
    let a = date.getTime(), b, x = a;
    for (let i = 0; i < 1500; i++) { x += dir * step * 864e5; if (inside(x)) a = x; else if (Math.abs(x - a) > gap * 864e5) break; }
    b = a + dir * step * 864e5;
    while (Math.abs(b - a) > 864e5) { const m = (a + b) / 2; if (inside(m)) a = m; else b = m; }
    return new Date(a);
  };
  return stayCache[key] = [edge(-1), edge(1)];
}

// ---------- Render ----------
function renderStatic() {
  document.documentElement.lang = lang;
  if ($('readL')) $('readL').innerHTML = (t('readL') || []).slice(3).map(x => `<li>${esc(x)}</li>`).join('');
  for (const el of document.querySelectorAll('[data-t]')) { const v = t(el.dataset.t); if (typeof v === 'string') el.textContent = v; }
  for (const el of document.querySelectorAll('[data-ph]')) el.placeholder = t(el.dataset.ph);
  $('langSel').value = lang;
  $('why').innerHTML = C().why.map(([h, p]) => `<div><h3>${h}</h3><p>${p}</p></div>`).join('');
  $('how').innerHTML = C().how.map(p => `<p>${p}</p>`).join('');
  $('priv').textContent = C().priv || I18N.en.priv;
  $('refs').innerHTML = REFS.map(r => `<li>${r}</li>`).join('');
}

function render() {
  if (!result) return;
  const r = result, sun = r.bodies[0], moon = r.bodies[1];
  const oldS = SIGNS[sun.sign], rise = r.asc && !input.unk ? r.asc.con : null;
  const h0 = $('headline').innerHTML;
  $('headline').innerHTML = oldS === sun.con ? t('hSame')(tagIn(sun.con)) : t('hDiff')(tag(oldS), tagIn(sun.con));
  if (h0.length > 20 && h0 !== $('headline').innerHTML) show($('headline'), 10, 500);
  const dstr = r.when.toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const where = input.cust ? `${(+input.lat).toFixed(2)}°, ${(+input.lon).toFixed(2)}°` : input.place;
  const mom = input.example && MOMENTS[input.moment];
  $('who').textContent = (input.example ? t('example') + ' ' : '') + (mom ? (mom.l[lang] || mom.l.en) + ' · ' : '') + `${dstr}, ${input.unk ? t('noon') : input.time}, ${where}`;
  $('tzinfo').textContent = t('tz')(fmtOff(r.off), input.tz);

  // sky table
  $('tb').innerHTML = r.bodies.map(b => {
    const o = SIGNS[b.sign], diff = o !== b.con, off = !GLY[b.con];
    const sky = b.alt > 0 ? t('above')(Math.round(b.alt)) : t('below');
    return `<tr><td><span class="g">${PLG[b.body]}${VS}</span>${esc(pname(b.body))}</td><td>${tag(o)}</td><td class="${diff ? 'diff' : ''}">${tag(b.con)}${off ? `<span class="tag">${t('offZ')}</span>` : ''}</td><td class="mut">${input.unk && b.body !== 'Sun' ? '~ ' : ''}${sky}</td></tr>`;
  }).join('');

  // a constellation's name links to its guide page
  const con = k => ZINFO[k] ? `<a class="conl" href="${GUIDE}/${lang}/${ZINFO[k].slug}/">${esc(cname(k))}</a>` : esc(cname(k));
  // the Sun leads the reading, the Moon and the rising constellation follow
  const card = (k, s, zs, idx, extra) => {
    if (!s) return `<div class="card"><div class="k">${k}</div><span class="big g">?</span><p class="mut">${t('riseNA')}</p></div>`;
    const near = zs !== s ? `<p class="mut small">${esc(V4().near(cname(zs)))}</p>` : '';
    return `<div class="card"><div class="k">${k}</div><span class="big g">${cglyph(s) || '✶' + VS}</span><h3>${con(s)}</h3>
      ${idx === 2 ? `<p class="mut small rexp">${esc(t('riseExp'))}</p>` : ''}<p>${esc(V4().big[ZOD.indexOf(zs)][idx])}</p>${near}${extra ? `<p class="mut small">${extra}</p>` : ''}</div>`;
  };
  const phaseTxt = `<span class="mrow">${moonSVG(moonLook(r.time.date), 44)}<span>${esc(t('phase')(C().phases[r.phase], r.lit) + (input.unk ? ' ' + t('moonUnc') : ''))}</span></span>`;
  $('cards').innerHTML = card(t('cMoon'), moon.con, onPath(r, moon), 1, phaseTxt) + card(t('cRise'), rise, rise && onPath(r, r.asc), 2, '');
  $('needTimeR').hidden = !input.unk; $('needTimeR').textContent = t('needTime') || '';
  const LF = I18N[lang] && I18N[lang].life, sc = ZOD.includes(sun.con) ? sun.con : (zodAt(r.sectors, sun.lon) || sun.con), lf = LF && LF[sc];
  $('life').hidden = !lf;
  if (lf) $('life').innerHTML = `<div class="lifeh"><span class="g">${cglyph(sc)}</span><div><p class="mut small">${esc(t('cSun'))}</p><h2>${con(sc)}</h2></div></div>
    <p class="lead">${esc(V4().big[ZOD.indexOf(sc)][0])}</p>${sc !== sun.con ? `<p class="mut small">${esc(V4().near(cname(sc)))}</p>` : ''}<p class="lifep">${esc(lf.p)}</p>
    <div class="lifeg"><div><h3>${esc(t('strT'))}</h3><ul>${lf.s.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>${esc(t('wkT'))}</h3><ul>${lf.w.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div><h3>${esc(t('loveT'))}</h3><p>${esc(lf.l)}</p></div><div><h3>${esc(t('workT'))}</h3><p>${esc(lf.k)}</p></div></div>`;

  // planets
  const pdate = d => d.toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  $('pl').innerHTML = r.bodies.slice(2, 5).map((b, f) => {
    const zs = onPath(r, b), off = !GLY[b.con];
    return `<div><span class="g">${PLG[b.body]}${VS}</span><b>${esc(pname(b.body))} · ${tag(b.con)}${off ? `<span class="tag">${t('offZ')}</span>` : ''}</b><p>${esc(V4().pl3[ZOD.indexOf(zs)][f] + (off ? ' ' + V4().near(cname(zs)) : ''))}</p></div>`;
  }).join('');
  $('gen').innerHTML = r.bodies.slice(5).map(b => {
    const [a, z] = planetStay(b.body, b.con, r.time.date);
    return `<li><b><span class="g">${PLG[b.body]}${VS}</span> ${esc(pname(b.body))} · ${tag(b.con)}</b><span class="mut small">${esc(pdate(a))} – ${esc(pdate(z))}</span><p>${esc(V4().gp[b.body])}</p></li>`;
  }).join('');

  // calendar
  const Y = r.year, pct = n => (100 * n / Y.days).toFixed(3) + '%';
  $('calTitle').textContent = t('calTitle')(r.y);
  const seg = (s, cls, sym) => `<div class="${cls}" style="width:${pct(s.end - s.start + 1)}" title="${esc(cname(sym))}"><span class="g">${cglyph(sym)}</span></div>`;
  const mk = `<i class="mk" style="left:calc(${pct(r.doy + 0.5)} - 1px)"></i>`;
  $('btrop').innerHTML = Y.trop.map(s => seg(s, '', SIGNS[s.key])).join('') + mk;
  $('breal').innerHTML = Y.real.map(s => seg(s, s.key === sun.con && r.doy >= s.start - 1 && r.doy <= s.end + 1 ? 'hit' : '', s.key)).join('') + mk;
  const df = i => new Date(Date.UTC(r.y, 0, 1 + i)).toLocaleDateString(loc(), { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const merged = {}; for (const s of Y.real) (merged[s.key] = merged[s.key] || []).push(s);
  $('guides').innerHTML = ZOD.filter(k => merged[k]).map(k => {
    const ss = merged[k].slice().sort((a, b) => b.start - a.start), n = ss.reduce((a, s) => a + s.end - s.start + 1, 0);
    const range = k === 'Sgr' && ss.length > 1 ? `${df(ss[0].start)} – ${df(ss[1].end)}` : ss.map(s => `${df(s.start)} – ${df(s.end)}`).join(', ');
    return `<a href="${GUIDE}/${lang}/${ZINFO[k].slug}/"${k === sun.con ? ' class="me"' : ''}><span class="g">${cglyph(k)}</span><span><b>${esc(cname(k))}</b><span class="small mut"><span class="nw">${range}</span> <span class="nw">· ${t('days')(n)}</span></span></span></a>`;
  }).join('');
  if (wheelNow) turnWheel(); drawDome(); renderToday(); renderMatch(); renderPrec(); renderEncBirth(); evKey = ''; renderEvents();
}

// ---------- Wheel ----------
const svg = $('wheel');
// Motion: everything that moves goes through tween(), which jumps straight to the end when the visitor prefers less motion.
const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
function tween(ms, step, done) {
  if (calm() || document.hidden) { step(1); if (done) done(); return () => {}; }
  let id = 0, t0 = 0, off = false;
  const tick = now => { if (off) return; t0 = t0 || now; const x = Math.min(1, (now - t0) / ms); step(x); if (x < 1) id = requestAnimationFrame(tick); else if (done) done(); };
  id = requestAnimationFrame(tick);
  return () => { off = true; cancelAnimationFrame(id); };
}
const show = (el, dy = 8, ms = 420, delay = 0) => { if (el && el.animate && !calm()) el.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, delay, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }); };

// What the wheel shows: the ecliptic longitude at the left edge, every body's longitude and its distance from the centre.
function wheelView() {
  const r = result, asc = !!(r.asc && !input.unk), ref = asc ? r.asc.lon : r.bodies[0].lon, v = { ref, asc: asc ? 1 : 0, lon: {}, lv: {}, y: r.y, ms: r.time.date.getTime() };
  const minSep = svg.clientWidth < 420 ? 13 : 9, placed = [];
  for (const p of r.bodies.map(b => ({ b, a: ((b.lon - ref) % 360 + 360) % 360 })).sort((p, q) => p.a - q.a)) {
    let lv = 0; while (lv < 2 && placed.some(q => q.lv === lv && Math.min(Math.abs(q.a - p.a), 360 - Math.abs(q.a - p.a)) < minSep)) lv++;
    placed.push({ a: p.a, lv }); v.lon[p.b.body] = p.b.lon; v.lv[p.b.body] = lv;
  }
  return v;
}
let wheelNow = null, wheelStop = null, wheelHold = false;
// Turn the wheel from what it shows now to the current result: forwards for a later moment, backwards for an earlier one.
// The zodiac turns with the horizon (one extra full turn when the dates differ by a day or more), the Sun and the fast
// planets run round the ring, the slow planets take the short way.
function turnWheel(ms = 1500, always = false) {
  if (!result || wheelHold) return;
  if (wheelStop) { wheelStop(); wheelStop = null; }
  if (svg.clientWidth === 0) { wheelNow = null; return; }
  const B = wheelView(); let A = wheelNow || { ...B, ref: B.ref - 100, intro: true };
  const same = A.ms === B.ms && Math.abs(A.ref - B.ref) < 1e-6 && A.asc === B.asc, round = always && (same || A.intro);   // round: nothing to turn to, so make one full turn
  if (round) A = B;
  if (same && !round) { drawWheel(); return; }
  const dt = (B.ms - A.ms) / 864e5, dir = dt < 0 ? -1 : 1, near = (a, b) => ((b - a) % 360 + 540) % 360 - 180, along = (a, b) => dir * (((b - a) * dir % 360 + 360) % 360);
  const dRef = round ? 360 : A.intro ? 100 : Math.abs(dt) < 0.5 ? near(A.ref, B.ref) : along(A.ref, B.ref) + (Math.abs(dt) >= 1 ? 360 * dir : 0);
  const d = {}; for (const b in B.lon) d[b] = round ? (['Sun', 'Moon', 'Mercury', 'Venus'].includes(b) ? 360 : 0) : Math.abs(dt) > (b === 'Sun' ? 1 : b === 'Moon' ? 14 : ['Mercury', 'Venus', 'Mars'].includes(b) ? 300 : 1e9) ? along(A.lon[b], B.lon[b]) : near(A.lon[b], B.lon[b]);
  wheelStop = tween(ms, x => {
    if (x >= 1) return; const e = ease(x), v = { ref: A.ref + dRef * e, asc: A.asc + (B.asc - A.asc) * e, lon: {}, lv: {}, y: Math.round(A.y + (B.y - A.y) * e), ms: A.ms + (B.ms - A.ms) * e, moving: true };
    for (const b in B.lon) { v.lon[b] = A.lon[b] + d[b] * e; v.lv[b] = A.lv[b] + (B.lv[b] - A.lv[b]) * e; }
    drawWheel(v);
  }, () => { wheelStop = null; drawWheel(null, !A.intro); });
}
function drawWheel(view, pulse) {
  if (!result || svg.clientWidth === 0) return;
  const v = view || wheelView(); wheelNow = v;
  const W = svg.clientWidth, H = svg.clientHeight || W, S = Math.min(W, H), cx = W / 2, cy = H / 2;
  const R0 = S * 0.455, R1 = S * 0.39, R2 = S * 0.38, R3 = S * 0.255, small = S < 420;
  const r = result, hasAsc = v.asc > 0.01, ref = v.ref;
  const ang = lon => (180 + (lon - ref)) * Math.PI / 180;
  const P = (lon, rad) => [cx + rad * Math.cos(ang(lon)), cy - rad * Math.sin(ang(lon))];
  const f = n => n.toFixed(2);
  const arc = (l1, l2, ro, ri) => {
    const [a, b] = P(l1, ro), [c, d] = P(l2, ro), [e, g] = P(l2, ri), [h, k] = P(l1, ri), lg = (l2 - l1) > 180 ? 1 : 0;
    return `M${f(a)},${f(b)} A${f(ro)},${f(ro)} 0 ${lg} 0 ${f(c)},${f(d)} L${f(e)},${f(g)} A${f(ri)},${f(ri)} 0 ${lg} 1 ${f(h)},${f(k)}Z`;
  };
  let o = '';
  // outer ring: tropical signs
  o += `<circle cx="${cx}" cy="${cy}" r="${R0}" fill="none" stroke="var(--line)"/><circle cx="${cx}" cy="${cy}" r="${R1}" fill="none" stroke="var(--line)"/>`;
  for (let i = 0; i < 12; i++) {
    const [a, b] = P(i * 30, R0), [c, d] = P(i * 30, R1);
    o += `<line x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(d)}" stroke="var(--line)"/>`;
    const [x, y] = P(i * 30 + 15, (R0 + R1) / 2);
    o += `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central" class="g" font-size="${f(S * 0.032)}" fill="var(--mut)">${GLY[SIGNS[i]]}${VS}</text>`;
  }
  // inner ring: IAU constellations along the ecliptic
  const sunCon = v.moving ? zodAt(r.sectors, v.lon.Sun) : r.bodies[0].con;
  for (const s of r.sectors) {
    const hit = s.con === sunCon, fg = hit ? '#fff' : 'var(--bg)';
    o += `<path d="${arc(s.start, s.end, R2, R3)}" fill="${hit ? 'var(--acc)' : 'var(--ink)'}" stroke="var(--bg)" stroke-width="1.5"/>`;
    const mid = (s.start + s.end) / 2, [x, y] = P(mid, R2 - (R2 - R3) * 0.3), [x2, y2] = P(mid, R2 - (R2 - R3) * 0.7);
    o += `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central" class="g" font-size="${f(S * (s.width < 10 ? 0.03 : 0.04))}" fill="${fg}">${cglyph(s.con)}</text>`;
    if (!small && s.width > 12) {
      let deg = 90 - (180 + mid - ref); deg = ((deg % 360) + 360) % 360; if (deg > 90 && deg < 270) deg -= 180;
      const nm = cname(s.con), arcLen = (R2 - (R2 - R3) * 0.7) * s.width * Math.PI / 180, nfs = Math.min(S * 0.021, arcLen / (nm.length * 0.62));
      if (nfs >= 8) o += `<text x="${f(x2)}" y="${f(y2)}" text-anchor="middle" dominant-baseline="central" font-size="${f(nfs)}" font-family="Inter,sans-serif" fill="${fg}" opacity=".85" transform="rotate(${f(deg)} ${f(x2)} ${f(y2)})">${esc(nm)}</text>`;
    }
  }
  // horizon at birth: the half of the ecliptic below the horizon is shaded, dawn glow at the eastern point (rising constellation)
  if (hasAsc) {
    o += `<g opacity="${f(v.asc)}">`;
    o += `<path d="M${f(cx - R0)},${f(cy)} A${f(R0)},${f(R0)} 0 0 0 ${f(cx + R0)},${f(cy)} Z" fill="var(--ink)" opacity=".09"/>`;
    o += `<line x1="${f(cx - R0)}" y1="${f(cy)}" x2="${f(cx + R0)}" y2="${f(cy)}" stroke="var(--mut)" stroke-width="1" stroke-dasharray="3 4" opacity=".6"/>`;
    o += `<circle cx="${f(cx - R0)}" cy="${f(cy)}" r="${f(S * 0.04)}" fill="#EF9F27" opacity=".22"/><circle cx="${f(cx - R0)}" cy="${f(cy)}" r="${f(S * 0.016)}" fill="#EF9F27"/>`;
    o += `<text x="${f(cx - R0)}" y="${f(cy - S * 0.055)}" text-anchor="middle" font-family="Inter,sans-serif" font-size="${f(Math.max(11, S * 0.022))}" fill="#BA7517">${esc(t('riseLbl'))}</text></g>`;
  }
  // planets: radial tick at true longitude, glyph pushed inward when crowded
  const lvR = l => R3 - S * (0.055 + 0.065 * l), placed = r.bodies.map(b => ({ b, lon: v.lon[b.body], lv: v.lv[b.body] }));
  // two passes: every connector line first, then every glyph, so lines always run underneath the planet circles
  for (const p of placed) {
    const [tx, ty] = P(p.lon, R3), [ix, iy] = P(p.lon, lvR(p.lv) + S * 0.027);
    o += `<line x1="${f(tx)}" y1="${f(ty)}" x2="${f(ix)}" y2="${f(iy)}" stroke="var(--mut)" stroke-width="1"/>`;
  }
  for (const p of placed) {
    const [gx, gy] = P(p.lon, lvR(p.lv)), isSun = p.b.body === 'Sun';
    if (isSun && pulse) o += `<circle class="sunpulse" cx="${f(gx)}" cy="${f(gy)}" r="${f(S * 0.027)}" fill="var(--acc)"/>`;
    o += `<circle cx="${f(gx)}" cy="${f(gy)}" r="${f(S * 0.027)}" fill="${isSun ? 'var(--acc)' : 'var(--bg)'}" stroke="${isSun ? 'var(--acc)' : 'var(--line)'}"/>`;
    o += `<text x="${f(gx)}" y="${f(gy)}" text-anchor="middle" dominant-baseline="central" class="g" font-size="${f(S * 0.032)}" fill="${isSun ? '#fff' : 'var(--ink)'}"><title>${esc(pname(p.b.body))}: ${esc(cname(p.b.con))}</title>${PLG[p.b.body]}${VS}</text>`;
  }
  o += `<text x="${f(cx)}" y="${f(cy)}" text-anchor="middle" dominant-baseline="central" font-family="Instrument Serif,serif" font-size="${f(S * 0.055)}" fill="var(--ink)">${v.y}</text>`;
  if (!hasAsc && !v.moving) o += `<text x="${f(cx)}" y="${f(cy + S * 0.045)}" text-anchor="middle" font-family="Inter,sans-serif" font-size="${f(Math.max(11, S * 0.02))}" fill="var(--mut)">${esc(t('unkLbl'))}</text>`;
  svg.innerHTML = o;
}
const wheelRO = new ResizeObserver(() => { if (wheelStop || wheelHold) return; if (wheelNow) drawWheel(); else turnWheel(1100); }); wheelRO.observe(svg);


// ---------- Shared helpers ----------
const uniq = a => [...new Set(a)];
// Three pieces of advice: one from each constellation in `cons`. `seed` fixes the choice (a person, or a person and a day);
// neighbouring days walk through the list, so the same advice returns only after it has been used up.
const advice = (cons, k, seed, day = 0) => {
  const out = [], n = {};
  for (const s of cons) { const L = (C().rd[s] || {})[k]; if (!L) { out.push(C().gen[k]); continue; }
    n[s] = (n[s] ?? -1) + 1; let i = hashStr(seed + s + k) + day + n[s] * 3; while (out.includes(L[i % L.length])) i++; out.push(L[i % L.length]); }
  return uniq(out);
};
const sep = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
function aspectOf(a, b, orb) {
  const s = sep(a, b); let best = null;
  [0, 60, 90, 120, 180].forEach((x, k) => { const d = Math.abs(s - x); if (d <= orb && (!best || d < best.d)) best = { k, d }; });
  return best;
}
const ASPG = ['☌', '⚹', '□', '△', '☍'];
const isoOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const anyName = k => cname(k);

// ---------- Sky view (all-sky dome, stereographic from the zenith) ----------
const cv = $('domeCv'); let domeOff = 0;
const uvec = (ra, de) => { const a = ra * Math.PI / 180, d = de * Math.PI / 180; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; };
const rotv = (m, v) => [m[0][0]*v[0]+m[1][0]*v[1]+m[2][0]*v[2], m[0][1]*v[0]+m[1][1]*v[1]+m[2][1]*v[2], m[0][2]*v[0]+m[1][2]*v[1]+m[2][2]*v[2]];
const STAR_V = []; for (let i = 0; i < STARS.length; i += 4) STAR_V.push({ v: uvec(STARS[i], STARS[i + 1]), m: STARS[i + 2], bv: STARS[i + 3] });
const LINE_V = CLINES.map(([k, segs]) => ({ k, segs: segs.map(s => s.map(p => uvec(p[0], p[1]))) }));
const CEN_V = Object.entries(CCEN).map(([k, c]) => ({ k, v: uvec(c[0], c[1]) }));
const NAME_V = STARNAMES.filter(n => n[2] !== 'Toliman').concat([[37.95, 89.26, 'Polaris']]).map(n => ({ n: n[2], v: uvec(n[0], n[1]) }));
const SKY = [[-18, [5, 8, 20], [12, 18, 40]], [-6, [16, 26, 62], [58, 74, 128]], [0, [38, 68, 132], [104, 128, 178]], [10, [42, 86, 160], [122, 154, 200]]];
const mix = (a, b, f) => a.map((x, i) => Math.round(x + (b[i] - x) * f));
function skyCols(alt) {
  if (alt <= SKY[0][0]) return [SKY[0][1], SKY[0][2]];
  for (let i = 1; i < SKY.length; i++) if (alt <= SKY[i][0]) { const f = (alt - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]); return [mix(SKY[i - 1][1], SKY[i][1], f), mix(SKY[i - 1][2], SKY[i][2], f)]; }
  return [SKY[3][1], SKY[3][2]];
}
const rgb = a => `rgb(${a[0]},${a[1]},${a[2]})`;
const probe = document.createElement('span'); probe.style.display = 'none'; document.body.append(probe);
const cssColor = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
const mwCanvas = document.createElement('canvas');
const SYMF = 'Inter,"Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols","DejaVu Sans",sans-serif';

// Moon drawn with its lit fraction k; ang is the screen angle (rad) the bright limb points to
function moonShape(c, x, y, r, k, ang) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = 'rgba(58,62,80,.95)'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  const rx = r * Math.abs(1 - 2 * k);
  c.fillStyle = '#f1efe6'; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
  if (k < 0.5) c.ellipse(0, 0, rx, r, 0, Math.PI / 2, -Math.PI / 2, true); else c.ellipse(0, 0, rx, r, 0, Math.PI / 2, 3 * Math.PI / 2, false);
  c.closePath(); c.fill(); c.restore();
}

function paintSky(c, W, H, date, o = {}) {
  const S = Math.min(W, H), cx = W / 2, cy = H / 2, R = S * (o.rf || 0.46), k = S / 600;
  const tm = Astronomy.MakeTime(date), obs = new Astronomy.Observer(o.lat ?? input.lat, o.lon ?? input.lon, 0);
  const M = Astronomy.Rotation_EQJ_HOR(tm, obs).rot;
  const P = h => { const alt = Math.asin(Math.max(-1, Math.min(1, h[2]))), az = Math.atan2(-h[1], h[0]), r = R * Math.tan((Math.PI / 2 - alt) / 2); return [cx - r * Math.sin(az), cy - r * Math.cos(az), alt * 180 / Math.PI]; };
  const bodies = Core.BODIES.map(b => { const e = Astronomy.Equator(b, tm, obs, false, true), v = e.vec, n = Math.hypot(v.x, v.y, v.z), h = rotv(M, [v.x / n, v.y / n, v.z / n]); return { b, h, p: P(h), con: Astronomy.Constellation(e.ra, e.dec).symbol }; });
  const sunAlt = bodies[0].p[2], night = Math.max(0, Math.min(1, (-sunAlt - 2) / 12));
  const sunCon = result.bodies[0].con, acc = o.acc || cssColor('--acc');
  const [top, edge] = skyCols(sunAlt);
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(edge)); c.fillStyle = g; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  // Milky Way: analytic glow in galactic coordinates, inverse-projected per pixel
  if (night > 0.05) {
    const N = o.fast ? 90 : 180, MG = Astronomy.CombineRotation(Astronomy.Rotation_HOR_EQJ(tm, obs), Astronomy.Rotation_EQJ_GAL()).rot;
    mwCanvas.width = N; mwCanvas.height = N; const mc = mwCanvas.getContext('2d'), img = mc.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const dx = (i + 0.5) / N * 2 - 1, dy = (j + 0.5) / N * 2 - 1, rr = Math.hypot(dx, dy); if (rr > 1.02) continue;
      const alt = Math.PI / 2 - 2 * Math.atan(rr), az = Math.atan2(-dx, -dy), ca = Math.cos(alt);
      const gv = rotv(MG, [ca * Math.cos(az), -ca * Math.sin(az), Math.sin(alt)]);
      const b = Math.asin(gv[2]) * 180 / Math.PI, l = Math.atan2(gv[1], gv[0]) * 180 / Math.PI;
      const I = Math.exp(-((b / (6 + 5 * Math.exp(-((l / 35) ** 2)))) ** 2)) * (0.3 + 0.7 * Math.exp(-((l / 60) ** 2)));
      const q = (j * N + i) * 4; img.data[q] = 215; img.data[q + 1] = 222; img.data[q + 2] = 255; img.data[q + 3] = Math.round(I * 90 * night);
    }
    mc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(mwCanvas, cx - R, cy - R, 2 * R, 2 * R);
  }
  // constellation lines
  const lineSet = sel => { c.beginPath(); for (const Ln of LINE_V) { if (sel(Ln.k)) for (const s of Ln.segs) { let pen = false; for (const v of s) { const p = P(rotv(M, v)); if (p[2] < -25) { pen = false; continue; } pen ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); pen = true; } } } c.stroke(); };
  c.lineWidth = Math.max(1, k * 0.9); c.strokeStyle = `rgba(200,210,255,${0.16 + 0.18 * night})`; lineSet(x => x !== sunCon);
  c.lineWidth = Math.max(1.6, 1.8 * k); c.strokeStyle = acc; lineSet(x => x === sunCon);
  if (o.mark) { const p = P(rotv(M, o.mark)); if (p[2] > -5) { c.setLineDash([5 * k, 5 * k]); c.lineWidth = 1.5 * k; c.strokeStyle = acc; c.beginPath(); c.arc(p[0], p[1], 40 * k, 0, 7); c.stroke(); c.setLineDash([]); } }
  // ecliptic
  const ME = Astronomy.CombineRotation(Astronomy.Rotation_ECT_EQJ(tm), Astronomy.Rotation_EQJ_HOR(tm, obs)).rot;
  c.setLineDash([4 * k, 5 * k]); c.lineWidth = Math.max(1, k * 0.9); c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath();
  { let pen = false; for (let lo = 0; lo <= 360; lo += 2) { const a = lo * Math.PI / 180, p = P(rotv(ME, [Math.cos(a), Math.sin(a), 0])); if (p[2] < -30) { pen = false; continue; } pen ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); pen = true; } }
  c.stroke(); c.setLineDash([]);
  // stars
  const sa = 0.22 + 0.78 * night;
  for (const s of STAR_V) {
    const h = rotv(M, s.v); if (h[2] < 0) continue; const p = P(h), r = Math.max(0.45, (5.4 - s.m) * 0.5) * k;
    c.fillStyle = s.bv < 0 ? `rgba(200,218,255,${sa})` : s.bv < 0.6 ? `rgba(255,255,255,${sa})` : s.bv < 1.1 ? `rgba(255,240,214,${sa})` : `rgba(255,214,176,${sa})`;
    c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill();
  }
  // Sun, Moon (with its real phase and tilt), planets
  const vis = bodies.filter(b => b.p[2] >= 0), boxes = [], fs = Math.max(11, 12 * k);
  const rad = b => (b.b === 'Sun' ? 9 : b.b === 'Moon' ? 10 : 3.2) * k;
  for (const b of vis) {
    const [x, y] = b.p, r = rad(b);
    if (b.b === 'Sun') { c.fillStyle = 'rgba(255,250,220,.25)'; c.beginPath(); c.arc(x, y, r * 2.3, 0, 7); c.fill(); c.fillStyle = '#fff6cf'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    else if (b.b === 'Moon') {
      const sv = bodies[0].h, mv = b.h, q = mv.map((v, i) => v + 0.04 * (sv[i] - v)), n = Math.hypot(...q), p2 = P(q.map(v => v / n));
      moonShape(c, x, y, r, Astronomy.Illumination('Moon', tm).phase_fraction, Math.atan2(p2[1] - y, p2[0] - x));
    } else { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  }
  c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `600 ${fs}px ${SYMF}`; c.shadowColor = 'rgba(0,0,20,.7)'; c.shadowBlur = 4;
  for (const b of vis.slice().sort((a, q) => a.p[1] - q.p[1])) {
    const r = rad(b), txt = PLG[b.b] + VS + (S < 450 ? '' : ' ' + pname(b.b)), w = c.measureText(txt).width, h = fs + 2;
    let lx = b.p[0] + r + 5 * k, ly = b.p[1], ok = false;
    if (Math.hypot(lx + w - cx, ly - cy) > R) lx = b.p[0] - r - 5 * k - w;   // near the edge: label on the left
    for (let i = 0; i < 6 && !ok; i++) { ok = !boxes.some(bx => lx < bx[0] + bx[2] && lx + w > bx[0] && Math.abs(ly - bx[1]) < h); if (!ok) ly += h; }
    if (!ok) continue;
    boxes.push([lx, ly, w]); c.fillStyle = '#fff'; c.fillText(txt, lx, ly);
  }
  // constellation and star names, most important first; a name that would cover another one moves aside or is left out
  const taken = boxes.map(b => [b[0], b[1] - fs / 2, b[0] + b[2], b[1] + fs / 2]).concat(vis.map(b => { const r = rad(b) + 1; return [b.p[0] - r, b.p[1] - r, b.p[0] + r, b.p[1] + r]; }));
  const put = (txt, size, spots) => {
    const w = c.measureText(txt).width, h = size * 0.55;
    for (const [x, y] of spots(w, size)) {
      const q = [x - 2, y - h, x + w + 2, y + h];
      if ([[q[0], q[1]], [q[2], q[1]], [q[0], q[3]], [q[2], q[3]]].some(([a, b]) => Math.hypot(a - cx, b - cy) > R)) continue;
      if (!o.fast && taken.some(z => q[0] < z[2] && q[2] > z[0] && q[1] < z[3] && q[3] > z[1])) continue;
      taken.push(q); c.fillText(txt, x, y); return;
    }
  };
  c.shadowBlur = night < 0.5 ? 3 : 0; c.shadowColor = 'rgba(0,0,30,.55)';
  const conName = C => {
    const h = rotv(M, C.v); if (h[2] < 0.06) return; const p = P(h), zod = !!GLY[C.k], me = C.k === sunCon, size = Math.max(10, 11 * k);
    c.font = `${zod ? 600 : 400} ${size}px Inter,sans-serif`; c.fillStyle = me ? acc : `rgba(225,230,255,${zod ? 0.85 : 0.42})`;
    put(anyName(C.k), size, (w, z) => [0, 1.2, -1.2, 2.3, -2.3].map(d => [p[0] - w / 2, p[1] + d * z]));
  };
  if (o.fast) CEN_V.filter(C => GLY[C.k]).forEach(conName); else {
  CEN_V.filter(C => C.k === sunCon).forEach(conName); CEN_V.filter(C => C.k !== sunCon && GLY[C.k]).forEach(conName);
  for (const Nm of NAME_V) {
    const h = rotv(M, Nm.v); if (h[2] < 0.03) continue; const p = P(h), size = Math.max(9, 10 * k), g = 6 * k;
    c.font = `italic ${size}px Inter,sans-serif`; c.fillStyle = `rgba(225,230,255,${0.3 + 0.35 * night})`;
    put(Nm.n, size, (w, z) => [[p[0] + g, p[1]], [p[0] - g - w, p[1]], [p[0] - w / 2, p[1] - 1.1 * z], [p[0] - w / 2, p[1] + 1.2 * z]]);
  }
  CEN_V.filter(C => C.k !== sunCon && !GLY[C.k]).forEach(conName);
  }
  c.shadowBlur = 0; c.shadowColor = 'transparent';
  c.restore();
  // horizon and cardinal points (north up, east left: looking up)
  c.strokeStyle = o.mut || cssColor('--mut'); c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
  c.fillStyle = o.ink || cssColor('--ink'); c.font = `600 ${Math.max(12, 14 * k)}px Inter,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const CARD = t('card'), cg = Math.max(11, 13 * k);
  [[0, -1], [-1, 0], [0, 1], [1, 0]].forEach(([dx, dy], i) => c.fillText(CARD[i], cx + dx * (R + cg), cy + dy * (R + cg)));
  return { bodies, sunAlt };
}

function drawDome(fast) {
  fast = fast === true;
  if (!result || $('p-sky').hidden || cv.clientWidth === 0) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const date = new Date(result.time.date.getTime() + domeOff * 6e4);
  const { bodies, sunAlt } = paintSky(c, W, H, date, { rf: W < 500 ? 0.44 : 0.46, fast });
  const when = date.toLocaleString(loc(), { timeZone: input.tz, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  $('domeWhen').textContent = `${when}. ${sunAlt > 0 ? t('sDay') : sunAlt > -12 ? t('sTwi') : t('sNight')}`;
  const off = Math.round(Math.abs(domeOff)), hh = Math.floor(off / 60), mm = off % 60;
  $('domeOffLbl').textContent = off === 0 ? t('sBirth') : t(domeOff > 0 ? 'sAfter' : 'sBefore')(`${hh ? hh + ' h ' : ''}${mm ? mm + ' min' : ''}`.trim());
  const up = bodies.filter(b => b.p[2] > 0).sort((a, b) => b.p[2] - a.p[2]);
  $('domeVis').innerHTML = `<span class="mut">${t('sUp')}:</span> ` + (up.length ? up.map(b => `<span class="vi"><span class="g">${PLG[b.b]}${VS}</span> ${esc(pname(b.b))} ${Math.round(b.p[2])}°</span>`).join(' ') : '—');
}

const domeRO = new ResizeObserver(() => drawDome()); domeRO.observe(cv);
let domeStop = null, domePlaying = false;
const domeAt = (m, fast) => { domeOff = m; $('domeOff').value = Math.round(m); drawDome(fast === true); };
const domeHalt = () => { if (domeStop) { domeStop(); domeStop = null; } if (domePlaying) { domePlaying = false; $('domePlay').textContent = t('domePlay'); } };
// Slide the sky and the slider together from the shown moment to `to` minutes after birth.
function domeGlide(to, ms, curve, done) { const from = domeOff; domeStop = tween(ms, x => { if (x < 1) domeAt(from + (to - from) * curve(x), true); }, () => { domeStop = null; domeAt(to); if (done) done(); }); }
$('domeOff').addEventListener('input', e => { domeHalt(); domeAt(+e.target.value); });
// On a phone the sky sits above the buttons: bring it back into view before it moves.
const domeSee = () => { if (cv.getBoundingClientRect().top < 40) cv.parentElement.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); };
$('domeReset').addEventListener('click', () => { domeHalt(); domeSee(); if (domeOff) domeGlide(0, 700 + Math.abs(domeOff) * 1.6, ease); });
$('domePlay').addEventListener('click', () => {
  if (domePlaying) { const at = Math.round(domeOff); domeHalt(); domeAt(at); return; }
  domeHalt(); domeSee(); if (domeOff >= 715) domeOff = -720;
  if (calm()) { domeAt(Math.min(720, domeOff + 60)); return; }
  domePlaying = true; $('domePlay').textContent = t('domePause');
  domeGlide(720, (720 - domeOff) * 14, x => x, domeHalt);
});

// ---------- Today ----------
const ORB = {Sun:3,Moon:5,Mercury:3,Venus:3,Mars:3,Jupiter:2,Saturn:2};
let dayISO = isoOf(new Date());
function renderToday() {
  if (!result) return;
  $('dDate').value = dayISO;
  const [y, m, d] = dayISO.split('-').map(Number);
  const z = zonedToUTC(y, m, d, 12, 0, input.tz), c = Core.chart(new Date(z.ms), input.lat, input.lon), tb = c.bodies;
  const sunC = tb[0].con;
  const wd = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/\.$/, '');
  $('dHead').textContent = wd.charAt(0).toUpperCase() + wd.slice(1);
  if (!yearCache[y]) yearCache[y] = Core.sunYear(y);
  const doy = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5), sg = sunStay(y, doy);
  $('dSub').textContent = sg ? t('dSun')(txtIn(sunC), doy - sg.start + 1, sg.end - sg.start + 1) : '';
  const nat = [['Sun', result.bodies[0].lon]];
  if (!input.unk) { nat.push(['Moon', result.bodies[1].lon]); if (result.asc) nat.push(['Asc', result.asc.lon]); }
  const list = [];
  for (const b of tb) if (ORB[b.body]) for (const [np, nl] of nat) { const a = aspectOf(b.lon, nl, ORB[b.body]); if (a) list.push({ tb: b.body, np, ...a, w: a.d / ORB[b.body] }); }
  list.sort((p, q) => p.w - q.w);
  $('dMood').textContent = dailyText(c, list);
  if (!$('p-today').hidden) ['dHead', 'dSub', 'dMood', 'dDD', 'dTrBox'].forEach((id, i) => show($(id), 8, 420, i * 50));
  $('needTimeT').hidden = !input.unk; $('needTimeT').textContent = t('needTime') || '';
  const HZ = C().hz || I18N.en.hz;
  // The daily text already tells the two strongest transits, so below it only their angles are given and the list holds the rest.
  const told = dailyTransits(list), rest = list.filter(x => !told.includes(x)).slice(0, 4), g = x => `<span class="g">${x}${VS}</span>`, short = b => b === 'Asc' ? esc(t('cRise')) : g(PLG[b]);
  $('dSrc').innerHTML = told.map(x => `${g(PLG[x.tb])} ${g(ASPG[x.k])} ${short(x.np)} ${fmtN(x.d, 1)}°`).join('  ·  ');
  $('dTrBox').hidden = !rest.length;
  const mood = $('dMood').textContent, dn = Math.round(Date.parse(dayISO + 'T12:00:00Z') / 864e5);
  const trLine = x => { const arr = HZ.tr[x.tb][x.k === 0 ? 'conj' : x.k === 1 || x.k === 3 ? 'good' : 'hard'].map(l => l.replace(/^[+-]/, ''));
    for (let i = 0; i < arr.length; i++) { const l = arr[(dn + hashStr(x.tb + x.np) + i) % arr.length]; if (!mood.includes(l)) return l; } return arr[0]; };
  $('dTr').innerHTML = rest.map(x => `<div><b><span class="g">${PLG[x.tb]}${VS}${ASPG[x.k]}${VS}</span> ${esc(HZ.lead((HZ.todayBody && HZ.todayBody[x.tb]) || pname(x.tb), x.k, x.np, true))}</b> <span class="mut small">${HZ.aspName[x.k]} · ${fmtN(x.d, 1)}°</span><p>${esc(trLine(x))}</p></div>`).join('');
  const ns = result.bodies[0].con;
  const day3 = [onPath(c, tb[1]), sunC, ns], seedD = 'd' + input.date + input.time + input.lat;
  const dos = advice(day3, 'do', seedD, dn), donts = advice(day3, 'dont', seedD, dn);
  $('dDD').innerHTML = `<div><h3>${t('doT')}</h3><ul>${dos.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>${t('dontT')}</h3><ul>${donts.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
}
// Daily horoscope generator: Moon's place relative to the natal Sun (13-constellation "zones") + strongest personal transits.
function hashStr(x) { let h = 2166136261; for (let i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function zodAt(sectors, lon) { const L = ((lon % 360) + 360) % 360; for (const s of sectors) { const a = s.start, b = s.end; if ((a <= b && L >= a && L < b) || (a > b && (L >= a || L < b))) return s.con; } return null; }
// The transits the daily text speaks about: the closest ones, at most two, from two different planets.
function dailyTransits(list) { const H = C().hz || I18N.en.hz, out = []; for (const x of list) if (out.length < 2 && H.tr[x.tb] && !out.some(y => y.tb === x.tb)) out.push(x); return out; }
function dailyText(c, list) {
  const H = (I18N[lang] && I18N[lang].hz) || I18N.en.hz;
  const person = input.date + '|' + (input.time || '') + '|' + input.lat;
  const dayN = Math.round(Date.parse(dayISO + 'T12:00:00Z') / 864e5);
  let energy = 0;                      // +1 active, -1 quiet; once set, lines of the opposite energy are skipped
  const openers = new Set();
  const tagOf = x => x[0] === '+' ? 1 : x[0] === '-' ? -1 : 0, clean = x => /^[+-]/.test(x) ? x.slice(1) : x;
  const opener = x => clean(x).split(' ').slice(0, 2).join(' ').toLowerCase();
  // walk the list from a day-rotating start, so the same transit gets a different line each day
  const pick = (arr, key) => {
    const start = (dayN + hashStr(person + key)) % arr.length;
    for (let i = 0; i < arr.length; i++) {
      const x = arr[(start + i) % arr.length], tg = tagOf(x);
      if (tg && energy && tg !== energy) continue;
      if (openers.has(opener(x))) continue;
      if (tg) energy = tg;
      openers.add(opener(x)); return clean(x);
    }
    return clean(arr[start]);
  };
  const moon = c.bodies[1], natSun = result.bodies[0];
  const mz = zodAt(c.sectors, moon.lon) || moon.con, sz = ZOD.includes(natSun.con) ? natSun.con : (zodAt(result.sectors, natSun.lon) || natSun.con);
  const steps = (ZOD.indexOf(mz) - ZOD.indexOf(sz) + 13) % 13;
  const mIn = H.moonIn ? H.moonIn(moon.con, cname(moon.con)) : t('inC')(moon.con, cname(moon.con)).join(' ').replace(/’ /, '’');
  const out = [H.rel(mIn, steps), pick(H.zone[steps], 'z')];
  const cls = k => k === 0 ? 'conj' : (k === 1 || k === 3) ? 'good' : 'hard';
  const used = dailyTransits(list);
  for (const x of used) {
    const P = (H.todayBody && H.todayBody[x.tb]) || pname(x.tb), lead = H.lead(P, x.k, x.np);
    out.push(lead.charAt(0).toUpperCase() + lead.slice(1), pick(H.tr[x.tb][cls(x.k)], x.tb + x.np + x.k));
  }
  if (!used.length) out.push(pick(H.quiet, 'q'));
  const pa = Astronomy.MoonPhase(c.time), pk = Math.abs(((pa + 180) % 360) - 180) < 10 ? 0 : Math.abs(pa - 180) < 10 ? 4 : -1;
  if (H.phase[pk]) out.push(H.phase[pk]);
  return out.join(' ');
}
const shiftDay = n => { const [y, m, d] = dayISO.split('-').map(Number); dayISO = isoOf(new Date(y, m - 1, d + n)); renderToday(); };
$('dPrev').addEventListener('click', () => shiftDay(-1));
$('dNext').addEventListener('click', () => shiftDay(1));
$('dNowBtn').addEventListener('click', () => { dayISO = isoOf(new Date()); renderToday(); });
$('dDate').addEventListener('change', e => { if (e.target.value) { dayISO = e.target.value; renderToday(); } });

// ---------- Match ----------
let partner = store.get('partner');
const PAIRS = [['Sun','Sun'],['Moon','Moon'],['Sun','Moon'],['Moon','Sun'],['Venus','Mars'],['Mars','Venus'],['Venus','Venus'],['Mercury','Mercury']];
const GRP = { Ari: 'F', Leo: 'F', Sgr: 'F', Tau: 'E', Vir: 'E', Cap: 'E', Gem: 'A', Lib: 'A', Aqr: 'A', Cnc: 'W', Sco: 'W', Oph: 'W', Psc: 'W' };
const AFF = { FF: 4, EE: 4, AA: 4, WW: 4, FA: 4, EW: 4, FE: -1, AW: -1, FW: -3, EA: -3 };   // how the two Sun constellations get along
function chartFor(inp) {
  const [y, mo, d] = inp.date.split('-').map(Number), [h, mi] = inp.unk || !inp.time ? [12, 0] : inp.time.split(':').map(Number);
  const z = zonedToUTC(y, mo, d, h, mi, inp.tz); return Core.chart(new Date(z.ms), inp.lat, inp.lon);
}
function fillMatchForm() {
  if (!partner) return;
  $('mName').value = partner.name || ''; $('mDate').value = partner.date; $('mTime').value = partner.time || ''; $('mUnk').checked = !!partner.unk; $('mTime').disabled = !!partner.unk; $('mPlace').value = partner.place;
}
function renderMatch() {
  if (!result) return;
  if (!partner) { $('mRes').innerHTML = `<p class="mut" style="margin-top:20px">${t('mEmpty')}</p>`; return; }
  const B = chartFor(partner), A = result, nm = partner.name || t('mThem');
  const get = (C, b) => C.bodies.find(x => x.body === b);
  let score = 52; const rows = [];
  for (const [pa, pb] of PAIRS) {
    if ((pa === 'Moon' && input.unk) || (pb === 'Moon' && partner.unk)) continue;
    const lum = x => x === 'Sun' || x === 'Moon', orb = lum(pa) && lum(pb) ? 8 : 6, a = aspectOf(get(A, pa).lon, get(B, pb).lon, orb);
    if (!a) continue; const f = 1 - a.d / orb; score += [10, 6, -4, 8, 3][a.k] * f * 1.3; rows.push({ pa, pb, ...a, f });
  }
  const sa = onPath(A, A.bodies[0]), sb = onPath(B, B.bodies[0]), gk = ['F', 'E', 'A', 'W'].filter(x => x === GRP[sa] || x === GRP[sb]).join('').padEnd(2, GRP[sa]);
  score += AFF[gk];
  score = Math.max(12, Math.min(98, Math.round(score))); rows.sort((p, q) => q.f - p.f);
  const big = C => [['Sun', C.bodies[0].con], ['Moon', C.bodies[1].con], ['Asc', C.asc ? C.asc.con : null]];
  const ba = big(A), bb = big(B), rowName = {Sun: t('cSun'), Moon: t('cMoon'), Asc: t('cRise')};
  const cell = (s, unk) => s && !unk ? tag(s) : '<span class="mut">?</span>';
  const V = V4(), vtext = V.verd[[80, 60, 40, 0].findIndex(v => score >= v)], up = x => x.replace(/^./, ch => ch.toUpperCase());
  const sep = lang === 'fr' ? ' : ' : ': ', topic = x => up(C().pdom[x.pa + x.pb]), who = x => `${t('mYou')}${sep}${pname(x.pa)} · ${nm}${sep}${pname(x.pb)}`, asp = x => (C().hz || I18N.en.hz).aspName[x.k];
  const said = x => V.link[x.pa + x.pb][x.k === 0 ? 0 : x.k === 1 || x.k === 3 ? 1 : 2];
  lastMatch = { big: ba.map((x, i) => [rowName[x[0]], x[0] !== 'Sun' && input.unk ? null : x[1], x[0] !== 'Sun' && partner.unk ? null : bb[i][1]]), score, a: A.bodies[0].con, b: B.bodies[0].con, nm, verdict: vtext, rows: rows.map(x => [`${PLG[x.pa]}${VS}${ASPG[x.k]}${VS}${PLG[x.pb]}${VS}  ${topic(x)}`, who(x)]) };
  const brings = sa === sb ? `<h3>${esc(t('mBoth'))}</h3><p>${esc(V.rel[ZOD.indexOf(sa)])} ${esc(V.same)}</p>`
    : `<h3>${esc(t('mWho'))}</h3><p><b>${esc(t('mYou'))}.</b> ${esc(V.rel[ZOD.indexOf(sa)])}</p><p><b>${esc(nm)}.</b> ${esc(V.rel[ZOD.indexOf(sb)])}</p>`;
  $('mRes').innerHTML = `<div class="score"><span class="n">${score}%</span><div><h3>${tag(A.bodies[0].con)} × ${tag(B.bodies[0].con)}</h3><p class="mut" style="margin:0">${esc(vtext)}</p></div></div>
    <div class="mtext">${brings}<h3>${esc(t('mDyn'))}</h3><p>${esc(V.dyn[gk])}</p></div>
    <h3 class="mh">${esc(t('mLinks'))}</h3>
    <div class="tr mlinks">${rows.length ? rows.map(x => `<div><b><span class="g">${PLG[x.pa]}${VS}${ASPG[x.k]}${VS}${PLG[x.pb]}${VS}</span> ${esc(topic(x))}</b> <span class="mut small">${esc(who(x))} · ${esc(asp(x))} ${fmtN(x.d, 1)}°</span><p>${esc(said(x))}</p></div>`).join('') : `<p>${esc(t('mNone'))}</p>`}</div>
    <table class="stack" style="max-width:640px;margin-top:28px"><thead><tr><th></th><th>${t('mYou')}</th><th>${esc(nm)}</th></tr></thead><tbody>
    ${ba.map((x, i) => `<tr><td>${rowName[x[0]]}</td><td>${cell(x[1], x[0] !== 'Sun' && input.unk)}</td><td>${cell(bb[i][1], x[0] !== 'Sun' && partner.unk)}</td></tr>`).join('')}</tbody></table>
    <div class="actions"><button class="btn" type="button" data-story="match">${t('stBtn')}</button></div><p class="note" style="margin-top:14px">${input.unk || partner.unk ? esc(t('mNoT')) + ' ' : ''}${esc(t('mHow'))}</p>`;
}
$('mUnk').addEventListener('change', e => { $('mTime').disabled = e.target.checked; });
$('mf').addEventListener('submit', e => {
  e.preventDefault(); const err = $('mErr'); err.hidden = true;
  const date = $('mDate').value, yy = +date.slice(0, 4);
  if (!date || yy < 1800 || yy > 2100) { err.textContent = t('errDate'); err.hidden = false; return; }
  const c = placeOf($('mPlace'));
  if (!c) { err.textContent = t('errCity'); err.hidden = false; return; }
  partner = { name: $('mName').value.trim().slice(0, 40), date, time: $('mTime').value, unk: $('mUnk').checked || !$('mTime').value, place: c.n, lat: c.lat, lon: c.lon, tz: c.tz };
  keep('partner', partner); renderMatch();
  const n = document.querySelector('#mRes .score .n'); if (!n) return;
  const goal = parseInt(n.textContent, 10);
  document.activeElement.blur(); $('mRes').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  tween(1100, x => { n.textContent = Math.round(goal * (1 - Math.pow(1 - x, 3))) + '%'; });
  [...$('mRes').children].forEach((el, i) => show(el, 14, 500, i * 90));
});

// ---------- Moon appearance ----------
// Lit fraction and bright-limb angle from the zenith (Meeus ch. 48): theta = chi - q,
// chi = position angle of the bright limb, q = parallactic angle. Measured from "up" toward the left (east).
function moonLook(date, P = input) {
  const tm = Astronomy.MakeTime(date), obs = new Astronomy.Observer(P.lat, P.lon, 0), d2r = Math.PI / 180;
  const m = Astronomy.Equator('Moon', tm, obs, true, true), s = Astronomy.Equator('Sun', tm, obs, true, true);
  const am = m.ra * 15 * d2r, dm = m.dec * d2r, as = s.ra * 15 * d2r, ds = s.dec * d2r;
  const chi = Math.atan2(Math.cos(ds) * Math.sin(as - am), Math.sin(ds) * Math.cos(dm) - Math.cos(ds) * Math.sin(dm) * Math.cos(as - am));
  const H = (Astronomy.SiderealTime(tm) * 15 + P.lon) * d2r - am, phi = P.lat * d2r;
  const q = Math.atan2(Math.sin(H), Math.tan(phi) * Math.cos(dm) - Math.sin(dm) * Math.cos(H));
  const hor = Astronomy.Horizon(tm, obs, m.ra, m.dec, 'normal'), j = Astronomy.Equator('Moon', tm, obs, false, true);
  return { k: Astronomy.Illumination('Moon', tm).phase_fraction, theta: chi - q, alt: hor.altitude, az: hor.azimuth, con: Astronomy.Constellation(j.ra, j.dec).symbol, ph: Astronomy.MoonPhase(tm) };
}
function moonSVG(look, size, cls = '') {
  const r = 46, rx = r * Math.abs(1 - 2 * look.k), sw = look.k < 0.5 ? 0 : 1;
  const ang = Math.atan2(-Math.cos(look.theta), -Math.sin(look.theta)) * 180 / Math.PI;
  return `<svg class="moon ${cls}" viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true">
    <defs><radialGradient id="mg${size}" cx="35%" cy="35%" r="75%"><stop offset="0" stop-color="#fbf8ef"/><stop offset="1" stop-color="#d9d4c6"/></radialGradient></defs>
    <circle r="${r}" fill="var(--mdark)"/>
    <g transform="rotate(${ang.toFixed(1)})"><path d="M0,-${r} A${r},${r} 0 0 1 0,${r} A${rx.toFixed(2)},${r} 0 0 ${sw} 0,-${r}Z" fill="url(#mg${size})"/></g>
    <circle r="${r}" fill="none" stroke="var(--line)" stroke-width="1"/></svg>`;
}
const phaseIdx = (ph, k) => k < 0.03 ? 0 : k > 0.97 ? 4 : Math.abs(k - 0.5) < 0.03 ? (ph < 180 ? 2 : 6) : k < 0.5 ? (ph < 180 ? 1 : 7) : (ph < 180 ? 3 : 5);

function renderTonightMoon(P) {
  const [y, m, d] = isoOf(new Date()).split('-').map(Number), dayMs = zonedToUTC(y, m, d, 12, 0, P.tz).ms, obs = new Astronomy.Observer(P.lat, P.lon, 0);
  let culm = null; try { culm = Astronomy.SearchHourAngle('Moon', obs, 0, Astronomy.MakeTime(new Date(dayMs)), +1); } catch (e) {}
  const when = culm ? culm.time.date : new Date(dayMs), look = moonLook(when, P);
  const tstr = when.toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit', timeZone: P.tz });
  const sameDay = when.toLocaleDateString('en-CA', { timeZone: P.tz }) === isoOf(new Date());
  const dayStr = sameDay ? '' : ' ' + when.toLocaleDateString(loc(), { weekday: 'short', timeZone: P.tz });
  $('dMoonFig').innerHTML = moonSVG(look, 132);
  const az = look.az, dirn = az > 90 && az < 270 ? 0 : 1;
  $('dMoonTxt').innerHTML = esc(t('phase')(C().phases[phaseIdx(look.ph, look.k)], Math.round(look.k * 100))) + ' ' +
    (look.alt > 0 ? t('dMoonHi')(esc(tstr + dayStr), Math.round(look.alt), dirn, tagIn(look.con)) : esc(t('dMoonLow')));
}

// ---------- Precession: your birthday across the ages ----------
let precYear = new Date().getFullYear(), precKey = '', precStrip = null;
const fmtYear = y => y <= 0 ? t('yBCE')(1 - y) : t('yCE')(y);
function birthMD() { const [, m, d] = input.date.split('-').map(Number), u = result.time.date; return { m, d, h: u.getUTCHours() + u.getUTCMinutes() / 60 }; }
function sunOnBirthday(Y) {
  const { m, d, h } = birthMD(), dt = new Date(0); dt.setUTCFullYear(Y, m - 1, d); dt.setUTCHours(0, 0, 0, 0);
  const tm = Astronomy.MakeTime(new Date(dt.getTime() + h * 36e5)), eq = Astronomy.Equator('Sun', tm, new Astronomy.Observer(0, 0, 0), false, true);
  return { con: Astronomy.Constellation(eq.ra, eq.dec).symbol, sign: Math.floor(Astronomy.SunPosition(tm).elon / 30) % 12 };
}
const P0 = -3000, P1 = 4000, pPct = y => (100 * (y - P0) / (P1 - P0)).toFixed(3) + '%';
function renderPrec() {
  if (!result || $('p-learn').hidden) return;
  const key = input.date.slice(5) + result.time.date.getUTCHours();
  if (key !== precKey) {
    precKey = key; precStrip = [];
    for (let y = P0; y <= P1; y += 25) { const c = sunOnBirthday(y).con, L0 = precStrip[precStrip.length - 1]; if (L0 && L0.con === c) L0.end = y + 25; else precStrip.push({ con: c, start: y, end: y + 25 }); }
    precStrip[precStrip.length - 1].end = P1;
  }
  const now = new Date().getFullYear(), r = sunOnBirthday(precYear);
  $('pStrip').innerHTML = precStrip.map(s => `<div class="${r.con === s.con && precYear >= s.start && precYear < s.end ? 'hit' : ''}" style="width:${(100 * (s.end - s.start) / (P1 - P0)).toFixed(3)}%" title="${esc(cname(s.con))}"><span class="g">${cglyph(s.con)}</span></div>`).join('') + `<i class="mk" style="left:calc(${pPct(precYear)} - 1px)"></i>`;
  $('pYear').value = precYear;
  const [, m, d] = input.date.split('-').map(Number);
  const dm = new Date(Date.UTC(2000, m - 1, d)).toLocaleDateString(loc(), { day: 'numeric', month: 'long', timeZone: 'UTC' });
  $('pYearTxt').textContent = fmtYear(precYear);
  $('pGlyph').textContent = cglyph(r.con) || '✶' + VS;
  const tense = precYear < now - 1 ? 0 : precYear > now + 1 ? 2 : 1;
  $('pHead').innerHTML = t('pHead')(esc(dm), tagIn(r.con), tense);
  const near = (y, w) => Math.abs(precYear - y) <= w;
  $('pNote').textContent = t('pSign')(cname(SIGNS[r.sign])) + (near(-500, 150) ? ' ' + t('pN1') : near(2600, 100) ? ' ' + t('pN3') : '');
}
$('pYear').addEventListener('input', e => { precYear = +e.target.value; renderPrec(); });
for (const b of document.querySelectorAll('.ppre button')) b.addEventListener('click', () => { precYear = b.dataset.y === 'now' ? new Date().getFullYear() : +b.dataset.y; renderPrec(); });

// ---------- Instagram story images (1080 x 1920) ----------
let lastMatch = null, storyBlob = null;
function fitFont(c, text, max, size, fam, weight = '') { let s = size; do { c.font = `${weight} ${s}px ${fam}`.trim(); s -= 2; } while (c.measureText(text).width > max && s > 20); }
async function makeStory(kind) {
  try { await Promise.all([document.fonts.load('90px "Instrument Serif"'), document.fonts.load('600 40px Inter'), document.fonts.load('400 40px Inter')]); } catch (e) {}
  const W = 1080, H = 1920, cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H;
  const c = cvs.getContext('2d'), SER = '"Instrument Serif",Georgia,serif', SAN = 'Inter,"Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols",sans-serif', ACC = '#9aa6ff';
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060914'); g.addColorStop(1, '#151b3d'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.15 + 0.5 * rnd()})`; c.beginPath(); c.arc(rnd() * W, rnd() * H, rnd() * 1.6 + 0.3, 0, 7); c.fill(); }
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = `58px ${SER}`; c.fillText(t('brand'), 80, 150);
  c.fillStyle = ACC; c.fillText(' ✶' + VS, 80 + c.measureText(t('brand')).width, 150);
  const host = (location.hostname && !/claude|localhost|^$/.test(location.hostname)) ? location.hostname : 'real-sky.netlify.app';
  const footer = () => { c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.75)'; c.font = `500 36px ${SAN}`; c.fillText(t('stCta'), W / 2, H - 150); c.fillStyle = '#fff'; c.font = `600 44px ${SAN}`; c.fillText(host, W / 2, H - 92); };
  if (kind === 'sky') {
    const sun = result.bodies[0], oldS = SIGNS[sun.sign], same = oldS === sun.con;
    c.fillStyle = 'rgba(255,255,255,.55)'; fitFont(c, same ? t('stSame') : t('stOld')(cname(oldS)), 920, 84, SER); c.fillText(same ? t('stSame') : t('stOld')(cname(oldS)), 80, 300);
    if (!same) { const w = c.measureText(t('stOld')(cname(oldS))).width, fs = parseFloat(c.font); c.fillRect(80, 300 - fs * 0.33, w, 5); }
    c.fillStyle = '#fff'; fitFont(c, t('stWas'), 920, 84, SER); c.fillText(t('stWas'), 80, 395);
    c.fillStyle = ACC; fitFont(c, txtIn(sun.con), 920, 120, `${SER},${SAN}`); c.fillText(txtIn(sun.con), 80, 530);
    const sc = document.createElement('canvas'); sc.width = 940; sc.height = 940;
    paintSky(sc.getContext('2d'), 940, 940, result.time.date, { ink: 'rgba(255,255,255,.85)', mut: 'rgba(255,255,255,.35)', acc: ACC, rf: 0.455 });
    c.drawImage(sc, 70, 590);
    const cols = [[t('cSun'), sun.con], [t('cMoon'), result.bodies[1].con], [t('cRise'), result.asc && !input.unk ? result.asc.con : null]];
// three equal columns centred under the map, one text size for all of them
    const names = cols.map(([, s]) => s ? (cglyph(s) + ' ' + cname(s)).trim() : '?');
    const sizeOf = (list, size, w) => Math.min(...list.map(x => { fitFont(c, x, 285, size, SAN, w); return +c.font.match(/([\d.]+)px/)[1]; }));
    const fl = sizeOf(cols.map(x => x[0]), 34, '500'), fn = sizeOf(names, 46, '600'); c.textAlign = 'center';
    cols.forEach(([lab], i) => { const x = W / 2 + (i - 1) * 307; c.fillStyle = 'rgba(255,255,255,.6)'; c.font = `500 ${fl}px ${SAN}`; c.fillText(lab, x, 1600); c.fillStyle = '#fff'; c.font = `600 ${fn}px ${SAN}`; c.fillText(names[i], x, 1660); });
  } else {
    const m = lastMatch; if (!m) return null;
    c.textAlign = 'left'; c.fillStyle = '#fff'; fitFont(c, t('stMatch')(m.nm), 920, 80, SER); c.fillText(t('stMatch')(m.nm), 80, 300);
    c.fillStyle = ACC; c.font = `300px ${SER}`; c.fillText(m.score + '%', 70, 600);
    c.fillStyle = '#fff'; fitFont(c, cglyph(m.a) + ' ' + cname(m.a) + '  ×  ' + cglyph(m.b) + ' ' + cname(m.b), 920, 64, `${SER},${SAN}`); c.fillText(cglyph(m.a) + ' ' + cname(m.a) + '  ×  ' + cglyph(m.b) + ' ' + cname(m.b), 80, 720);
    c.fillStyle = 'rgba(255,255,255,.7)'; fitFont(c, m.verdict, 920, 48, SER); c.fillText(m.verdict, 80, 800);
    const nr = Math.min(3, m.rows.length); let y = 930 + (3 - nr) * 55;   // few rows: centred in the free space
    for (const row of m.rows.slice(0, 3)) { c.fillStyle = '#fff'; fitFont(c, row[0], 920, 40, SAN, '600'); c.fillText(row[0], 80, y); c.fillStyle = 'rgba(255,255,255,.7)'; fitFont(c, row[1], 920, 38, SAN); c.fillText(row[1], 80, y + 52); y += 135; }
    y = Math.max(y + 40, 1430);
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(80, y - 70, 920, 2);
    c.fillStyle = 'rgba(255,255,255,.6)'; c.font = `500 34px ${SAN}`; c.fillText(t('mYou'), 380, y); fitFont(c, m.nm, 300, 34, SAN, '500'); c.fillText(m.nm, 700, y);
    m.big.forEach(([lab, sa, sb], i) => { const yy = y + 80 + i * 76; c.fillStyle = 'rgba(255,255,255,.6)'; fitFont(c, lab, 270, 34, SAN, '500'); c.fillText(lab, 80, yy); c.fillStyle = '#fff';
      for (const [s, x] of [[sa, 380], [sb, 700]]) { const txt = s ? cglyph(s) + ' ' + cname(s) : '?'; fitFont(c, txt, 300, 40, SAN, '600'); c.fillText(txt, x, yy); } });
  }
  footer();
  return cvs;
}
async function openStory(kind) { openImage(await makeStory(kind), `real-sky-${kind}.png`); }
const closeStory = () => { $('story').hidden = true; };
$('stClose').addEventListener('click', closeStory);
$('story').addEventListener('click', e => { if (e.target.id === 'story') closeStory(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('story').hidden) closeStory(); });
$('stShare').addEventListener('click', () => { try { navigator.share({ files: [new File([storyBlob], 'real-sky.png', { type: 'image/png' })], title: t('brand') }).catch(() => {}); } catch (e) {} });
document.addEventListener('click', e => { const b = e.target.closest('[data-story]'); if (b) openStory(b.dataset.story); });
window.RealSky = { makeStory, paintSky };

// ---------- Where is your constellation tonight? ----------
let here = store.get('here') || null;            // {name, lat, lon, tz, geo}
const herePlace = () => here || { name: input.cust ? '' : input.place, lat: input.lat, lon: input.lon, tz: input.tz };
const conVecs = con => { const vs = []; for (const Ln of LINE_V) if (Ln.k === con) for (const s of Ln.segs) for (const v of s) vs.push(v); return vs; };
const centroid = vs => { const s = vs.reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]), n = Math.hypot(...s); return s.map(x => x / n); };
const altAz = (M, v) => { const h = rotv(M, v); return { alt: Math.asin(Math.max(-1, Math.min(1, h[2]))) * 180 / Math.PI, az: (Math.atan2(-h[1], h[0]) * 180 / Math.PI + 360) % 360 }; };

function darkWindow(obs, noonMs) {
  const start = Astronomy.MakeTime(new Date(noonMs));
  for (const lvl of [-12, -6, -0.833]) {
    let a = null, b = null;
    try { a = Astronomy.SearchAltitude('Sun', obs, -1, start, 1, lvl); if (a) b = Astronomy.SearchAltitude('Sun', obs, +1, a, 1, lvl); } catch (e) {}
    if (a && b) return { dusk: a.date, dawn: b.date, level: lvl };
  }
  const sunNoon = Astronomy.Horizon(start, obs, Astronomy.Equator('Sun', start, obs, true, true).ra, Astronomy.Equator('Sun', start, obs, true, true).dec, null).altitude;
  return sunNoon < 0 ? { dusk: new Date(noonMs - 6 * 36e5), dawn: new Date(noonMs + 18 * 36e5), level: 'polar' } : null;
}
function nightTrack(obs, win, cv, step) {
  const out = [];
  for (let ms = win.dusk.getTime(); ms <= win.dawn.getTime(); ms += step * 6e4) {
    const M = Astronomy.Rotation_EQJ_HOR(Astronomy.MakeTime(new Date(ms)), obs).rot;
    out.push({ ms, ...altAz(M, cv) });
  }
  return out;
}
function constTonight() {
  const P = herePlace(), con = result.bodies[0].con, vs = conVecs(con), cv = centroid(vs);
  const [y, m, d] = isoOf(new Date()).split('-').map(Number), obs = new Astronomy.Observer(P.lat, P.lon, 0);
  const noon = zonedToUTC(y, m, d, 12, 0, P.tz).ms, win = darkWindow(obs, noon);
  if (!win) return { P, con, cv, none: true };
  const tr = nightTrack(obs, win, cv, 10), best = tr.reduce((a, b) => b.alt > a.alt ? b : a, tr[0]);
  let rise = null, set = null;
  for (let i = 1; i < tr.length; i++) { if (tr[i - 1].alt < 0 && tr[i].alt >= 0 && !rise) rise = tr[i].ms; if (tr[i - 1].alt >= 0 && tr[i].alt < 0) set = tr[i].ms; }
  const bt = Astronomy.MakeTime(new Date(best.ms)), M = Astronomy.Rotation_EQJ_HOR(bt, obs).rot;
  const upFrac = vs.filter(v => altAz(M, v).alt > 0).length / vs.length;
  const me = Astronomy.Equator('Moon', bt, obs, false, true), mv = [me.vec.x, me.vec.y, me.vec.z], mn = Math.hypot(...mv), mvn = mv.map(x => x / mn);
  const moonAlt = altAz(M, mvn).alt, moonSep = Math.acos(Math.max(-1, Math.min(1, mvn[0] * cv[0] + mvn[1] * cv[1] + mvn[2] * cv[2]))) * 180 / Math.PI;
  const moonK = Astronomy.Illumination('Moon', bt).phase_fraction;
  let months = null;
  if (best.alt < 10) {
    months = [];
    for (let i = 1; i <= 12; i++) {
      const dt = new Date(Date.UTC(y, m - 1 + i, 15, 12)), w2 = darkWindow(obs, dt.getTime()); if (!w2) continue;
      const eve = { dusk: w2.dusk, dawn: new Date(Math.min(w2.dawn.getTime(), w2.dusk.getTime() + 5 * 36e5)) }, mx = Math.max(...nightTrack(obs, eve, cv, 20).map(s => s.alt)); months.push({ dt, mx });
    }
    const top = Math.max(...months.map(x => x.mx));
    months = top < 5 ? [] : months.filter(x => x.mx >= Math.max(5, top - 5)).sort((a, b) => a.dt.getUTCMonth() - b.dt.getUTCMonth());
    months.top = top;
  }
  return { P, con, cv, win, tr, best, rise, set, upFrac, moon: { alt: moonAlt, sep: moonSep, k: moonK }, months };
}

const cCv = $('cCv'); let cLast = null;
function drawConstSky() {
  if (!cLast || !cLast.best || $('p-events').hidden || cCv.clientWidth === 0) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cCv.clientWidth;
  cCv.width = Math.round(W * dpr); cCv.height = Math.round(W * dpr);
  const c = cCv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, W);
  paintSky(c, W, W, new Date(cLast.best.ms), { lat: cLast.P.lat, lon: cLast.P.lon, mark: cLast.cv, rf: 0.44 });
}
const cRO = new ResizeObserver(drawConstSky); cRO.observe(cCv);

function renderConstTonight() {
  if (!result) return;
  const r = cLast = constTonight(), P = r.P;
  const tf = ms => new Date(ms).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit', timeZone: P.tz });
  $('cHead').innerHTML = t('cHead')(tag(r.con));
  $('cPlace').value = here && !here.geo ? here.name : (here && here.geo ? '' : (P.name || ''));
  $('cPlace').placeholder = here && here.geo ? t('cGeoOk') : (P.name || '');
  $('cLocNote').textContent = here && here.geo ? `${t('cGeoOk')}: ${P.lat.toFixed(2)}°, ${P.lon.toFixed(2)}°` : '';
  const vis = r.best && r.best.alt >= 10;
  $('cFigWrap').hidden = !vis;
  if (r.none) {
    $('cTxt').textContent = t('cNoNight'); $('cDet').textContent = ''; $('cBars').innerHTML = ''; $('cDusk').textContent = $('cDawn').textContent = ''; $('cMoon').textContent = ''; $('cAltLbl').hidden = true; cLast = null; return;
  }
  $('cAltLbl').hidden = false;
  if (vis) {
    const a = Math.round(r.best.alt), dir = C().dir8[Math.round(r.best.az / 45) % 8];
    $('cTxt').innerHTML = t('cBest')(esc(tf(r.best.ms)), dir, t('cHeight')(a));
    const parts = [r.rise ? t('cRiseAt')(tf(r.rise)) : t('cUpDusk'), r.set ? t('cSet')(tf(r.set)) : t('cUpDawn'), t('cDark')(tf(r.win.dusk.getTime()), tf(r.win.dawn.getTime()))];
    if (r.upFrac < 0.6) parts.push(t('cPartly'));
    if (r.best.alt < 20) parts.push(t('cLow'));
    if (r.win.level !== -12) parts.push(t('cTwi'));
    $('cDet').textContent = parts.join(' ');
  } else {
    const ms = (r.months || []).map(x => x.dt.toLocaleDateString(loc(), { month: 'long', timeZone: 'UTC' }));
    $('cTxt').innerHTML = t('cHide')(tag(r.con));
    $('cDet').textContent = r.months && r.months.top < 5 ? t('cNever') : t('cNear') + (ms.length ? ' ' + t('cMonths')(ms.join(', ')) : '') + (r.months && r.months.top < 20 ? ' ' + t('cLowAll') : '');
  }
  $('cMoon').textContent = vis && r.moon.alt > 0 && r.moon.k > 0.4 && r.moon.sep < 40 ? t('cMoonNear')(Math.round(r.moon.k * 100), Math.round(r.moon.sep)) : '';
  $('cBars').innerHTML = r.tr.map(s => `<i class="${s === r.best && vis ? 'b' : s.alt < 0 ? 'u' : ''}" style="height:${Math.max(2, (Math.max(0, s.alt) / 90) * 100).toFixed(1)}%"></i>`).join('');
  $('cDusk').textContent = tf(r.win.dusk.getTime()); $('cDawn').textContent = tf(r.win.dawn.getTime());
  const q = t('mapQ');
  $('cPlugTxt').textContent = t('cPlug')(cname(r.con));
  $('cLinks').innerHTML = [t('cL1'), t('cL2'), t('cL3')].map((lab, i) => `<a class="btn ghost sm" href="https://www.google.com/maps/search/${encodeURIComponent(q[i])}" target="_blank" rel="noopener">${esc(lab)}</a>`).join('');
  drawConstSky();
}
$('cPlace').addEventListener('change', () => { if (!$('cPlace').value.trim()) { here = null; keep('here', null); evKey = ''; renderEvents(); } });
attachAC($('cPlace'), c => { here = { name: c.n, lat: c.lat, lon: c.lon, tz: c.tz }; keep('here', here); evKey = ''; renderEvents(); });
$('cGeo').addEventListener('click', () => {
  const fail = () => { $('cLocNote').textContent = t('cGeoErr'); };
  try {
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(p => {
      let tz = 'UTC'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
      here = { name: '', lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), tz, geo: true }; keep('here', here); evKey = ''; renderEvents();
    }, fail, { timeout: 10000, maximumAge: 6e5 });
  } catch (e) { fail(); }
});

const fmtN = (x, d = 1) => Number(x).toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d });
// ---------- Shared image modal (stories, chart export) ----------
async function openImage(cvs, filename) {
  if (!cvs) return;
  $('story').hidden = false; $('stImg').src = cvs.toDataURL('image/png');
  storyBlob = await new Promise(r => cvs.toBlob(r, 'image/png'));
  $('stDl').href = storyBlob ? URL.createObjectURL(storyBlob) : $('stImg').src; $('stDl').setAttribute('download', filename);
  let canShare = false; try { canShare = !!(storyBlob && navigator.canShare && navigator.canShare({ files: [new File([storyBlob], filename, { type: 'image/png' })] })); } catch (e) {}
  $('stShare').hidden = !canShare; $('stClose').focus();
}

// ---------- Export the chart wheel as PNG ----------
async function exportWheel() {
  if (!result) return;
  try { await Promise.all([document.fonts.load('60px "Instrument Serif"'), document.fonts.load('600 30px Inter')]); } catch (e) {}
  const W = 1600, H = 1980, S0 = svg.clientWidth || 600, S1 = svg.clientHeight || S0;
  const bg = cssColor('--bg'), ink = cssColor('--ink'), mut = cssColor('--mut');
  let markup = svg.innerHTML.replace(/var\(--([a-z]+)\)/g, (m, n) => cssColor('--' + n));
  markup = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="${Math.round(1400 * S1 / S0)}" viewBox="0 0 ${S0} ${S1}"><style>.g{font-family:"Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans","Apple Symbols",sans-serif}text{font-family:Georgia,serif}</style>${markup}</svg>`;
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup); }).catch(() => null);
  const cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H; const c = cvs.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  const SER = '"Instrument Serif",Georgia,serif', SAN = 'Inter,"Segoe UI Symbol","Noto Sans Symbols 2",sans-serif';
  c.fillStyle = ink; c.textBaseline = 'alphabetic'; c.font = `64px ${SER}`; c.fillText(t('exTitle'), 100, 140);
  c.fillStyle = mut; c.font = `500 30px ${SAN}`; c.fillText($('who').textContent.replace(/^[^:]*:\s*/, ''), 100, 190);
  const sun = result.bodies[0]; c.fillStyle = ink; c.font = `600 34px ${SAN}`;
  fitFont(c, `☉${VS} ${txtIn(sun.con)}  ·  ☽${VS} ${txtIn(result.bodies[1].con)}`, 1400, 34, SAN, '600'); c.fillText(`☉${VS} ${txtIn(sun.con)}  ·  ☽${VS} ${txtIn(result.bodies[1].con)}`, 100, 250);
  if (img.complete && img.naturalWidth) c.drawImage(img, 100, 300, 1400, 1400 * S1 / S0);
  c.fillStyle = mut; c.font = `500 26px ${SAN}`; c.fillText(`${t('lgOld')}  ·  ${t('lgReal')}`, 100, H - 120);
  const host = (location.hostname && !/claude|localhost|^$/.test(location.hostname)) ? location.hostname : 'real-sky.netlify.app';
  c.fillStyle = ink; c.font = `600 30px ${SAN}`; c.fillText(host, 100, H - 70);
  openImage(cvs, 'real-sky-chart.png');
}

// ---------- Close encounters with deep-sky objects ----------
const DSO_V = DSO.map(d => ({ ...d, v: uvec(d.ra, d.de) }));
const ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI;
const bodyVec = (b, tm, obs) => { const e = Astronomy.Equator(b, tm, obs, false, true), v = e.vec, n = Math.hypot(v.x, v.y, v.z); return [v.x / n, v.y / n, v.z / n]; };
const OCC_R = { Sun: 0.27, Moon: 0.26 };
function encountersAt(date, lat, lon) {
  const tm = Astronomy.MakeTime(date), obs = new Astronomy.Observer(lat, lon, 0), out = [];
  for (const b of Core.BODIES) { const bv = bodyVec(b, tm, obs); for (const d of DSO_V) { const s = ang(bv, d.v); if (s <= d.r) out.push({ b, d, sep: s, bv, occ: OCC_R[b] ? s < OCC_R[b] + d.sz : s < d.sz }); } }
  return out.sort((p, q) => p.sep / p.d.r - q.sep / q.d.r);
}
function upcomingEncounters(lat, lon, days = 60) {
  const obs = new Astronomy.Observer(lat, lon, 0), t0 = Date.now(), ev = [];
  const scan = (b, stepH, thr) => {
    const prev = {};
    for (let h = 0; h <= days * 24; h += stepH) {
      const ms = t0 + h * 36e5, bv = bodyVec(b, Astronomy.MakeTime(new Date(ms)), obs);
      for (const d of DSO_V) {
        const lim = thr(d); if (!lim) continue;
        const s = ang(bv, d.v), p = prev[d.id];
        if (p && p.s < lim && s > p.s && p.falling) ev.push({ b, d, sep: p.s, ms: p.ms, bv: p.bv, occ: OCC_R[b] ? p.s < OCC_R[b] + d.sz : p.s < d.sz });
        prev[d.id] = { s, ms, bv, falling: !p || s < p.s };
      }
    }
  };
  scan('Moon', 1, d => d.r > 7 ? 0 : Math.max(1, d.sz + 0.6));
  for (const b of ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) scan(b, 24, d => d.r > 7 ? 0 : Math.min(d.r, 2.5));
  return ev.sort((p, q) => p.ms - q.ms).slice(0, 8);
}
// Small gnomonic star chart around an object (used when there is no photo)
function drawChart(cvs, d, bv, label) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cvs.clientWidth || 280, H = cvs.clientHeight || 200;
  cvs.width = W * dpr; cvs.height = H * dpr; const c = cvs.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#0b1026'; c.fillRect(0, 0, W, H);
  const cn = d.v, z = [0, 0, 1]; let e = [z[1] * cn[2] - z[2] * cn[1], z[2] * cn[0] - z[0] * cn[2], z[0] * cn[1] - z[1] * cn[0]]; const en = Math.hypot(...e) || 1; e = e.map(x => x / en);
  const n = [cn[1] * e[2] - cn[2] * e[1], cn[2] * e[0] - cn[0] * e[2], cn[0] * e[1] - cn[1] * e[0]];
  const fov = Math.max(16, d.r * 2.2) * Math.PI / 180, sc = Math.min(W, H) / 2 / Math.tan(fov / 2);
  const P = v => { const dz = v[0] * cn[0] + v[1] * cn[1] + v[2] * cn[2]; if (dz < 0.5) return null; return [W / 2 - sc * (v[0] * e[0] + v[1] * e[1] + v[2] * e[2]) / dz, H / 2 - sc * (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) / dz]; };
  c.strokeStyle = 'rgba(200,210,255,.25)'; c.lineWidth = 1; c.beginPath();
  for (const Ln of LINE_V) for (const s of Ln.segs) { let pen = false; for (const v of s) { const p = P(v); if (!p) { pen = false; continue; } pen ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); pen = true; } }
  c.stroke();
  for (const s of STAR_V) { const p = P(s.v); if (!p || p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) continue; c.fillStyle = '#fff'; c.beginPath(); c.arc(p[0], p[1], Math.max(0.6, (5.6 - s.m) * 0.7), 0, 7); c.fill(); }
  const o = P(d.v); c.strokeStyle = '#9aa6ff'; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.arc(o[0], o[1], Math.max(8, d.sz * sc * Math.PI / 180), 0, 7); c.stroke(); c.setLineDash([]);
  const bp = bv && P(bv); if (bp) { c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(bp[0], bp[1], 5, 0, 7); c.fill(); c.font = `600 13px ${SYMF}`; c.fillStyle = '#fff'; c.fillText(label, bp[0] + 8, bp[1] - 6); }
}
function encCard(x, when, more = []) {
  const D = C().dso[x.d.id] || I18N.en.dso[x.d.id], dd = fmtN(Math.max(0.1, x.sep));
  const bname = pname(x.b), head = x.occ ? t('enOcc')(bname, D.n) : x.d.r > 7 ? t('enTow')(bname, D.n, dd) : t('enNear')(bname, D.n, dd);
  const pic = x.d.img ? `<a class="encimg" href="${x.d.img[2]}" target="_blank" rel="noopener"><img src="${x.d.img[0]}" alt="${esc(D.n)}" loading="lazy" referrerpolicy="no-referrer"><span>${esc(t('enImg'))}: ${esc(x.d.img[1])}</span></a>`
    : `<div class="encimg"><canvas data-dso="${x.d.id}" data-body="${x.b}"></canvas><span>${esc(t('enChart'))}</span></div>`;
  return `<article class="encc">${pic}<div><p class="small mut">${when ? esc(when) + ' · ' : ''}${esc(D.ty)}</p><h3><span class="g">${PLG[x.b]}${VS}</span> ${esc(head)}</h3>
    ${more.map(m => `<p class="small encmore">+ <span class="g">${PLG[m.b]}${VS}</span> ${esc(pname(m.b))}, ${esc(m.when)} · ${fmtN(Math.max(0.1, m.sep))}°</p>`).join('')}
    <ul class="encf">${D.f.map(f => `<li>${esc(f)}</li>`).join('')}</ul><p class="encm"><b>${esc(t('enMeans'))}:</b> ${esc(D.hs)}</p></div></article>`;
}
function paintEncCharts(root, list) {
  for (const cv2 of root.querySelectorAll('canvas[data-dso]')) {
    const x = list.find(y => y.d.id === cv2.dataset.dso && y.b === cv2.dataset.body); if (x) drawChart(cv2, x.d, x.bv, `${PLG[x.b]}${VS} ${pname(x.b)}`);
  }
}
function renderEncBirth() {
  if (!result) return;
  const list = encountersAt(result.time.date, input.lat, input.lon).filter(x => !(x.b === 'Moon' && input.unk)).slice(0, 3);
  $('encBirth').innerHTML = (list.length ? list.map(x => encCard(x)).join('') : `<p>${esc(t('enNone'))}</p>`);
  paintEncCharts($('encBirth'), list);
  const be = birthEclipse();
  if (be) {
    const bd = Math.round((Date.UTC(...input.date.split('-').map((v, i) => i === 1 ? v - 1 : +v)) - new Date(new Date(be.ms).toISOString().slice(0, 10) + 'T00:00:00Z').getTime()) / -864e5);
    const ds = new Date(be.ms).toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const where = be.body === 'sun' && isFinite(be.lat) ? ' ' + t('ecWhere')(`${Math.abs(be.lat).toFixed(0)}°${be.lat >= 0 ? 'N' : 'S'}`, `${Math.abs(be.lon).toFixed(0)}°${be.lon >= 0 ? 'E' : 'W'}`) : '';
    $('evBirthEcl').textContent = t('ecBirth')(t('ecName')(be.body, be.kind), ds, bd) + where;
  }
}

// ---------- Sky events: planets tonight, encounters, eclipses ----------
let evKey = '';
function planetsTonight(P) {
  const obs = new Astronomy.Observer(P.lat, P.lon, 0), [y, m, d] = isoOf(new Date()).split('-').map(Number);
  const win = darkWindow(obs, zonedToUTC(y, m, d, 12, 0, P.tz).ms); if (!win) return { none: true, list: [] };
  const list = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].map(b => {
    const tr = [];
    for (let ms = win.dusk.getTime(); ms <= win.dawn.getTime(); ms += 15 * 6e4) { const tm = Astronomy.MakeTime(new Date(ms)), e = Astronomy.Equator(b, tm, obs, true, true), h = Astronomy.Horizon(tm, obs, e.ra, e.dec, 'normal'); tr.push({ ms, alt: h.altitude, az: h.azimuth }); }
    const best = tr.reduce((a, q) => q.alt > a.alt ? q : a, tr[0]), bt = Astronomy.MakeTime(new Date(best.ms)), j = Astronomy.Equator(b, bt, obs, false, true);
    const upFrac = tr.filter(s => s.alt > 5).length / tr.length, idx = tr.indexOf(best) / Math.max(1, tr.length - 1);
    return { b, best, vis: best.alt >= 5, mag: Astronomy.Illumination(b, bt).mag, con: Astronomy.Constellation(j.ra, j.dec).symbol, when: upFrac > 0.6 ? 'evAll' : idx < 0.4 ? 'evEve' : idx > 0.6 ? 'evMorn' : 'evAll' };
  });
  return { win, list };
}
function eclipsesFor(P) {
  const obs = new Astronomy.Observer(P.lat, P.lon, 0), now = Astronomy.MakeTime(new Date()), limit = Date.now() + 3 * 365.25 * 864e5, out = [];
  try {
    let e = Astronomy.SearchLocalSolarEclipse(now, obs);
    for (let i = 0; i < 12 && e.peak.time.date.getTime() < limit; i++) { if (e.peak.altitude > 0) out.push({ body: 'sun', kind: e.kind, ms: e.peak.time.date.getTime(), p: Math.round(e.obscuration * 100) }); e = Astronomy.NextLocalSolarEclipse(e.peak.time, obs); }
  } catch (x) {}
  try {
    let e = Astronomy.SearchLunarEclipse(now);
    for (let i = 0; i < 12 && e.peak.date.getTime() < limit; i++) {
      const eq = Astronomy.Equator('Moon', e.peak, obs, true, true), h = Astronomy.Horizon(e.peak, obs, eq.ra, eq.dec, 'normal');
      if (h.altitude > 0) out.push({ body: 'moon', kind: e.kind, ms: e.peak.date.getTime(), a: Math.round(h.altitude) });
      e = Astronomy.NextLunarEclipse(e.peak);
    }
  } catch (x) {}
  return out.sort((p, q) => p.ms - q.ms).slice(0, 5);
}
function birthEclipse() {
  const b0 = result.time.date.getTime(), from = Astronomy.MakeTime(new Date(b0 - 200 * 864e5)), cand = [];
  try { let g = Astronomy.SearchGlobalSolarEclipse(from); for (let i = 0; i < 4; i++) { cand.push({ body: 'sun', kind: g.kind, ms: g.peak.date.getTime(), lat: g.latitude, lon: g.longitude }); g = Astronomy.NextGlobalSolarEclipse(g.peak); } } catch (x) {}
  try { let l = Astronomy.SearchLunarEclipse(from); for (let i = 0; i < 4; i++) { cand.push({ body: 'moon', kind: l.kind, ms: l.peak.date.getTime() }); l = Astronomy.NextLunarEclipse(l.peak); } } catch (x) {}
  cand.sort((p, q) => Math.abs(p.ms - b0) - Math.abs(q.ms - b0));
  return cand[0];
}
function renderEvents() {
  if (!result || $('p-events').hidden) return;
  const P = herePlace(), key = [lang, P.lat, P.lon, isoOf(new Date()), input.date, input.time].join('|');
  if (key === evKey) return; evKey = key;
  const tf = ms => new Date(ms).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit', timeZone: P.tz });
  const df = ms => new Date(ms).toLocaleDateString(loc(), { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: P.tz });
  renderTonightMoon(P); renderConstTonight(); drawConstSky(); nextFact();
  const pt = planetsTonight(P);
  $('evPl').innerHTML = pt.list.map(p => {
    const eye = p.b === 'Neptune' ? 'evScope' : p.mag > 5.5 ? 'evBino' : 'evEye';
    return `<article class="pcard${p.vis ? '' : ' off'}"><div class="ph"><span class="g">${PLG[p.b]}${VS}</span><div><h3>${esc(pname(p.b))}</h3><p class="small mut">${tag(p.con)} · ${esc(t('evMag')(fmtN(p.mag)))} · ${esc(t(eye))}</p></div></div>
      <p>${p.vis ? `<b>${esc(t(p.when))}.</b> ${esc(t('evBest')(tf(p.best.ms), C().dir8[Math.round(p.best.az / 45) % 8], Math.round(p.best.alt)))}` : esc(t('evNot'))}</p></article>`;
  }).join('');
  const up = upcomingEncounters(P.lat, P.lon), by = {}; for (const x of up) (by[x.d.id] = by[x.d.id] || []).push(x);
  const upBy = Object.values(by);
  $('evEnc').innerHTML = `<p class="mut small">${esc(t('enNextT'))}</p>` + (up.length ? upBy.map(([x, ...m]) => encCard(x, df(x.ms), m.map(q => ({ ...q, when: df(q.ms) })))).join('') : `<p>${esc(t('enNoneSoon'))}</p>`);
  paintEncCharts($('evEnc'), up);
  const ec = eclipsesFor(P), today0 = new Date(isoOf(new Date()) + 'T00:00:00').getTime();
  $('evEcl').innerHTML = ec.length ? ec.map(e => { const days = Math.round((e.ms - today0) / 864e5);
    return `<li><span class="g ecg">${e.body === 'sun' ? '☉' : '☽'}${VS}</span><div><b>${esc(t('ecName')(e.body, e.kind))}</b><p class="small mut">${esc(df(e.ms))} · ${esc(t('ecIn')(days))}</p><p>${esc(e.body === 'sun' ? t('ecSol')(e.p, tf(e.ms)) : t('ecLun')(tf(e.ms), e.a))}</p></div></li>`; }).join('') : `<li>${esc(t('ecNone'))}</li>`;
}
// One planet fact at a time, another on every click.
let factN = Math.floor(Math.random() * 70);
function nextFact() {
  const F = C().facts || I18N.en.facts, ks = Object.keys(F), k = ks[factN % ks.length], L = F[k];
  $('evFactTxt').innerHTML = `<b><span class="g">${PLG[k]}${VS}</span> ${esc(pname(k))}.</b> ${esc(L[Math.floor(factN / ks.length) % L.length])}`; factN++;
}
$('evFactBtn').addEventListener('click', () => { nextFact(); show($('evFactTxt'), 6, 300); });

// ---------- Tabs ----------
const TABS = ['sky', 'reading', 'today', 'match', 'events', 'learn'];
function showTab() {
  const h0 = location.hash.slice(1), h = h0 === 'calendar' ? 'learn' : h0, cur = TABS.includes(h) ? h : 'sky';
  for (const id of TABS) $('p-' + id).hidden = id !== cur;
  if (cur !== 'sky') domeHalt();
  for (const a of document.querySelectorAll('.tabs a')) a.setAttribute('aria-selected', a.dataset.tab === cur);
  if (cur === 'sky' && !wheelHold) turnWheel(wheelNow ? 1500 : 1100); if (cur === 'sky') drawDome(); if (cur === 'learn') renderPrec(); if (cur === 'events') { drawConstSky(); renderEvents(); } if (h0 === 'dome') $('dome-sky').scrollIntoView();
  const at = document.querySelector('.tabs a[aria-selected=true]'), tw = at && at.parentElement; if (tw) tw.scrollLeft = at.offsetLeft - (tw.clientWidth - at.offsetWidth) / 2;
}
window.addEventListener('hashchange', showTab);

// ---------- Form ----------
let zones = []; try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) {}
if (!zones.includes('UTC')) zones.unshift('UTC');
for (const z of [...new Set(CITIES.map(c => c.tz))]) if (!zones.includes(z)) zones.push(z);
$('tz').innerHTML = zones.map(z => `<option>${esc(z)}</option>`).join('');
function fillForm() {
  $('date').value = input.date; $('time').value = input.time || ''; $('unk').checked = !!input.unk; $('time').disabled = !!input.unk;
  $('place').value = input.cust ? '' : input.place; if (!input.cust) $('place').dataset.place = JSON.stringify({ n: input.place, lat: input.lat, lon: input.lon, tz: input.tz }); $('place').disabled = !!input.cust; $('cust').checked = !!input.cust; $('custom').classList.toggle('on', !!input.cust);
  $('lat').value = input.lat; $('lon').value = input.lon; $('tz').value = input.tz;
}
$('unk').addEventListener('change', e => { $('time').disabled = e.target.checked; });
$('cust').addEventListener('change', e => { $('custom').classList.toggle('on', e.target.checked); $('place').disabled = e.target.checked; });
attachAC($('place'), c => { $('lat').value = c.lat; $('lon').value = c.lon; $('tz').value = c.tz; });
attachAC($('mPlace'));
$('f').addEventListener('submit', e => {
  e.preventDefault();
  const err = $('err'); err.hidden = true;
  const date = $('date').value, yy = +date.slice(0, 4);
  if (!date || yy < 1800 || yy > 2100) { err.textContent = t('errDate'); err.hidden = false; return; }
  const next = { date, time: $('time').value, unk: $('unk').checked || !$('time').value, cust: $('cust').checked, example: false };
  if (next.cust) {
    next.lat = +$('lat').value; next.lon = +$('lon').value; next.tz = $('tz').value; next.place = '';
    if ($('lat').value === '' || $('lon').value === '' || !isFinite(next.lat) || !isFinite(next.lon) || Math.abs(next.lat) > 90 || Math.abs(next.lon) > 180) { err.textContent = t('errPlace'); err.hidden = false; return; }
  } else {
    const c = placeOf($('place'));
    if (!c) { err.textContent = t('errPlace'); err.hidden = false; return; }
    Object.assign(next, { place: c.n, lat: c.lat, lon: c.lon, tz: c.tz });
  }
  applyInput(next); clearTimeout(liveT);
  try { wheelHold = true; compute(); render(); } catch (ex) { wheelHold = false; err.textContent = String(ex.message || ex); err.hidden = false; return; }
  showWheel();
});
const applyInput = next => { input = next; store.set('input', $('remember').checked ? input : null); domeHalt(); domeOff = 0; $('domeOff').value = 0; };
// After "Show my sky": bring the wheel into view, then turn it to the new moment.
let wheelTimer = 0;
function showWheel() {
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();   // closes the phone keyboard
  if ($('p-sky').hidden) { history.pushState(null, '', '#sky'); showTab(); }
  const fig = $('wheelFig'), wr = $('wheelRes'); wr.innerHTML = $('headline').innerHTML; wr.hidden = false; wr.style.visibility = 'hidden';
  if (!wheelNow) drawWheel();
  fig.focus({ preventScroll: true }); fig.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' });
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => { wheelHold = false; turnWheel(2200, true); wr.style.visibility = ''; if ($('headline').getBoundingClientRect().bottom > 60) { wr.hidden = true; return; } show(wr, 10, 600, calm() ? 0 : 1700); }, calm() ? 0 : 550);
}
// The wheel also follows the date and time fields while they are being changed.
let liveT = 0;
const liveChange = () => { clearTimeout(liveT); liveT = setTimeout(() => {
  const date = $('date').value, yy = +date.slice(0, 4), time = $('time').value, unk = $('unk').checked || !time;
  if (!date || yy < 1800 || yy > 2100 || wheelHold || (date === input.date && time === (input.time || '') && unk === !!input.unk)) return;
  if ($('cust').checked !== !!input.cust || (!input.cust && $('place').value !== input.place)) return;   // place still being edited: wait for the button
  applyInput({ ...input, date, time, unk, example: false }); $('err').hidden = true;
  try { compute(); render(); } catch (ex) {}
}, 600); };
for (const id of ['date', 'time', 'unk']) $(id).addEventListener('change', liveChange);
const setLang = x => { lang = I18N[x] ? x : 'en'; store.set('lang', lang); evKey = ''; renderStatic(); render(); };
$('langSel').innerHTML = LANGS.filter(x => I18N[x[0]]).map(x => `<option value="${x[0]}">${x[1]}</option>`).join('');
$('langSel').addEventListener('change', e => setLang(e.target.value));
$('exBtn').addEventListener('click', exportWheel);
$('copy').addEventListener('click', () => {
  const r = result, rise = r.asc && !input.unk ? cname(r.asc.con) : '';
  const lines = [t('share')(txtIn(r.bodies[0].con), txtIn(r.bodies[1].con), rise)].concat(r.bodies.slice(2).map(b => `${PLG[b.body]} ${pname(b.body)}: ${cname(b.con)}`));
  const done = m => { $('copied').textContent = m; };
  try { navigator.clipboard.writeText(lines.join('\n')).then(() => done(t('copied')), () => done(t('copyFail'))); } catch (e) { done(t('copyFail')); }
});

$('remember').checked = remembered;
$('remember').addEventListener('change', e => { store.set('remember', e.target.checked); store.set('input', e.target.checked && !input.example ? input : null); keep('partner', partner); keep('here', here); });
$('newChart').addEventListener('click', () => {
  for (const k of ['input', 'partner', 'here']) store.set(k, null); partner = null; here = null;
  input = momentInput(); domeOff = 0; $('domeOff').value = 0; $('err').hidden = true;
  try { compute(); render(); } catch (ex) {}
  ['date', 'time', 'place', 'mName', 'mDate', 'mTime', 'mPlace'].forEach(id => { $(id).value = ''; $(id).disabled = false; });
  $('unk').checked = false; $('cust').checked = false; $('custom').classList.remove('on'); delete $('place').dataset.place;
  window.scrollTo({ top: 0, behavior: 'smooth' }); $('date').focus();
});
$('lat').addEventListener('input', e => {
  const m = e.target.value.match(/^\s*(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)\s*$/);
  if (m) { e.target.value = m[1].replace(',', '.'); $('lon').value = m[2].replace(',', '.'); }
});
fillForm(); fillMatchForm(); renderStatic();
try { compute(); render(); } catch (ex) { $('err').textContent = String(ex.message || ex); $('err').hidden = false; }
showTab();
}
