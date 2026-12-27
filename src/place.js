// Place search for the Real Sky app: built-in city list, offline GeoNames shards (/geo/xx.json),
// Photon geocoder as a fallback, offline time-zone lookup (tz-lookup). ctx = { esc, t, loc, lang } from the page.
function makePlaces(ctx) {
const FOLD = { 'đ': 'd', 'Đ': 'd', 'ł': 'l', 'Ł': 'l', 'ø': 'o', 'Ø': 'o', 'ß': 'ss', 'æ': 'ae', 'Æ': 'ae', 'œ': 'oe', 'Œ': 'oe', 'ı': 'i', 'ħ': 'h', 'Ħ': 'h', 'þ': 'th', 'Þ': 'th', 'ð': 'd', 'Ð': 'd' };
const normS = s => String(s).replace(/[đĐłŁøØßæÆœŒıħĦþÞðÐ]/g, c => FOLD[c]).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const GEO = {};
function geoSearch(nq) {
  const k0 = nq.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2), key = /^[a-z0-9]{2}$/.test(k0) ? k0 : '_';
  if (!GEO[key]) GEO[key] = fetch(`/geo/${key}.json`).then(r => r.ok ? r.json() : []).catch(() => []);
  let cn = null; try { cn = new Intl.DisplayNames([ctx.loc()], { type: 'region' }); } catch (e) {}
  return GEO[key].then(rows => {
    const out = [];
    for (const r of rows) {
      if (!normS(r[0]).startsWith(nq)) continue;
      let tz = 'UTC'; try { tz = tzlookup(r[1], r[2]); } catch (e) {}
      const country = cn ? (cn.of(r[3]) || r[3]) : r[3];
      out.push({ n: [r[0], country].filter(Boolean).join(', '), rg: r[4] !== r[0] ? r[4] : '', lat: r[1], lon: r[2], tz });
      if (out.length >= 8) break;
    }
    return out;
  });
}
const findCity = v => { const q = normS(v || ''); const c = CITIES.find(c => normS(c.n) === q); return c ? { n: c.n, lat: c.lat, lon: c.lon, tz: c.tz } : null; };
function placeOf(inp) {
  if (inp.dataset.place) { try { const p = JSON.parse(inp.dataset.place); if (p.n === inp.value) return p; } catch (e) {} }
  const c = findCity(inp.value); if (c) return c;
  if (inp.dataset.first) { try { const p = JSON.parse(inp.dataset.first), v = normS(inp.value.split(',')[0]); if (v.length >= 2 && normS(p.n).startsWith(v)) { inp.value = p.n; return p; } } catch (e) {} }
  return null;
}
function attachAC(inp, onPick) {
  const box = document.createElement('ul'); box.className = 'acl'; box.setAttribute('role', 'listbox'); box.hidden = true;
  inp.parentElement.classList.add('acw'); inp.after(box);
  inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list');
  let items = [], sel = -1, ctrl = null, timer = null, local = [], seq = 0;
  const show = (list, note) => {
    items = list; sel = -1;
    box.innerHTML = list.map((it, i) => `<li role="option" data-i="${i}"><b>${ctx.esc(it.n.split(',')[0])}</b><span>${ctx.esc([it.rg, it.n.split(',').slice(1).join(',').trim()].filter(Boolean).join(', '))}</span></li>`).join('') + (note ? `<li class="acn">${ctx.esc(note)}</li>` : '');
    box.hidden = !list.length && !note;
  };
  const pick = it => {
    seq++; clearTimeout(timer); if (ctrl) ctrl.abort();   // a late answer must not open the list again
    inp.value = it.n; inp.dataset.place = JSON.stringify({ n: it.n, lat: it.lat, lon: it.lon, tz: it.tz });
    box.hidden = true; if (onPick) onPick({ n: it.n, lat: it.lat, lon: it.lon, tz: it.tz });
  };
  inp.addEventListener('input', () => {
    delete inp.dataset.place; delete inp.dataset.first;
    const q = inp.value.trim(), nq = normS(q.split(',')[0]);
    clearTimeout(timer); if (ctrl) ctrl.abort();
    if (nq.length < 2) { show([]); return; }
    const mine = ++seq;
    geoSearch(nq).then(geo => {
      if (mine !== seq) return;
      const seen = new Set();
      local = CITIES.filter(c => normS(c.n).startsWith(nq)).map(c => ({ n: c.n, lat: c.lat, lon: c.lon, tz: c.tz })).concat(geo)
        .filter(x => { const k = normS(x.n.split(',')[0]) + Math.round(x.lat) + Math.round(x.lon); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
      if (local[0]) inp.dataset.first = JSON.stringify(local[0]);
      if (document.activeElement === inp) show(local, local.length || nq.length < 3 ? '' : ctx.t('fSearching'));
      if (local.length >= 5 || nq.length < 3) return;
      timer = setTimeout(() => {
        ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const stop = setTimeout(() => ctrl && ctrl.abort(), 4000);
        const pl = ['en', 'de', 'fr'].includes(ctx.lang()) ? ctx.lang() : 'default';
        fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lang=${pl}`, ctrl ? { signal: ctrl.signal } : {})
          .then(r => r.json()).then(j => {
            clearTimeout(stop); if (mine !== seq) return;
            const remote = (j.features || []).filter(f => f.properties && f.properties.osm_key === 'place')
              .map(f => { const p = f.properties, [lon, lat] = f.geometry.coordinates; let tz = 'UTC'; try { tz = tzlookup(lat, lon); } catch (e) {}
                return { n: [p.name, p.country].filter(Boolean).join(', '), rg: p.state && p.state !== p.name ? p.state : '', lat: +lat.toFixed(4), lon: +lon.toFixed(4), tz }; })
              .filter(x => { const k = normS(x.n.split(',')[0]) + Math.round(x.lat) + Math.round(x.lon); if (seen.has(k)) return false; seen.add(k); return true; });
            const all = local.concat(remote).slice(0, 8);
            if (all[0]) inp.dataset.first = JSON.stringify(all[0]);
            if (document.activeElement === inp) show(all, all.length ? '' : ctx.t('fNoRes'));
          }).catch(() => { clearTimeout(stop); if (mine === seq && document.activeElement === inp) show(local, local.length ? '' : ctx.t('fNoRes')); });
      }, 300);
    });
  });
  inp.addEventListener('keydown', e => {
    if (box.hidden || !items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; [...box.children].forEach((li, i) => li.classList.toggle('on', i === sel)); }
    else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); pick(items[sel]); }
    else if (e.key === 'Escape') box.hidden = true;
  });
  box.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); pick(items[+li.dataset.i]); } });
  inp.addEventListener('blur', () => setTimeout(() => { box.hidden = true; }, 150));
}
return { normS, attachAC, placeOf, findCity, geoSearch };
}
