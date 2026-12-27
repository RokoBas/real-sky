function makeCore(A) {
  const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const mod = (x, m) => ((x % m) + m) % m;

  // Geocentric apparent ecliptic-of-date longitude (tropical) for a body
  function eclLon(body, time) {
    const g = A.GeoVector(body, time, true);
    const v = A.RotateVector(A.Rotation_EQJ_ECT(time), g);
    const s = A.SphereFromVector(v);
    return { lon: mod(s.lon, 360), lat: s.lat };
  }

  // Constellation of a point on the ecliptic of date
  function eclPointCon(time, rot, lon) {
    const v = A.VectorFromSphere(new A.Spherical(0, lon, 1), time);
    const e = A.EquatorFromVector(A.RotateVector(rot, v));
    return A.Constellation(e.ra, e.dec).symbol;
  }

  // Constellation sectors along the ecliptic of date (true widths for that epoch)
  function eclipticSectors(time) {
    const rot = A.Rotation_ECT_EQJ(time);
    const step = 0.25, seg = [];
    let cur = eclPointCon(time, rot, 0), start = 0;
    for (let l = step; l <= 360 + 1e-9; l += step) {
      const c = eclPointCon(time, rot, l % 360);
      if (c !== cur) {
        // refine boundary by bisection
        let a = l - step, b = l;
        for (let i = 0; i < 12; i++) { const m = (a + b) / 2; (eclPointCon(time, rot, m % 360) === cur) ? a = m : b = m; }
        seg.push({ con: cur, start, end: (a + b) / 2 });
        cur = c; start = (a + b) / 2;
      }
    }
    // merge wrap-around segment
    if (seg.length && seg[0].con === cur) seg[0].start = start - 360; else seg.push({ con: cur, start, end: 360 });
    return seg.map(s => ({ ...s, width: s.end - s.start }));
  }

  // Ascendant: ecliptic point on the eastern horizon
  function ascendant(time, obs) {
    const rot = A.CombineRotation(A.Rotation_ECT_EQD(time), A.Rotation_EQD_HOR(time, obs));
    const altAz = lon => {
      const h = A.HorizonFromVector(A.RotateVector(rot, A.VectorFromSphere(new A.Spherical(0, lon, 1), time)), null);
      return { alt: h.lat, az: h.lon };
    };
    let prev = altAz(0);
    for (let l = 1; l <= 360; l++) {
      const p = altAz(l % 360);
      if (prev.alt * p.alt <= 0) {
        let a = l - 1, b = l, fa = prev.alt;
        for (let i = 0; i < 30; i++) {
          const m = (a + b) / 2, fm = altAz(m % 360).alt;
          if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
        }
        const lon = mod((a + b) / 2, 360), q = altAz(lon);
        if (q.az > 0 && q.az < 180) return { lon, con: eclPointCon(time, A.Rotation_ECT_EQJ(time), lon) };
      }
      prev = p;
    }
    return null; // circumpolar ecliptic edge case (polar latitudes)
  }

  function chart(dateUTC, lat, lon) {
    const time = A.MakeTime(dateUTC);
    const obs = new A.Observer(lat, lon, 0);
    const bodies = BODIES.map(b => {
      const topoJ = A.Equator(b, time, obs, false, true);      // J2000, topocentric
      const topoD = A.Equator(b, time, obs, true, true);       // of date, for horizon
      const hor = A.Horizon(time, obs, topoD.ra, topoD.dec, 'normal');
      const e = eclLon(b, time);
      return {
        body: b, lon: e.lon, lat: e.lat, sign: Math.floor(e.lon / 30),
        con: A.Constellation(topoJ.ra, topoJ.dec).symbol, alt: hor.altitude, az: hor.azimuth,
        ra: topoJ.ra, dec: topoJ.dec
      };
    });
    return { time, bodies, asc: ascendant(time, obs), sectors: eclipticSectors(time) };
  }

  // Sun's real constellation and tropical sign through a calendar year (UT noon samples)
  function sunYear(year) {
    const out = { real: [], trop: [] };
    const push = (arr, key, d) => { const L = arr[arr.length - 1]; if (L && L.key === key) L.end = d; else arr.push({ key, start: d, end: d }); };
    const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 864e5;
    for (let i = 0; i < days; i++) {
      const t = A.MakeTime(new Date(Date.UTC(year, 0, 1 + i, 12)));
      const eq = A.Equator('Sun', t, new A.Observer(0, 0, 0), false, true);
      push(out.real, A.Constellation(eq.ra, eq.dec).symbol, i);
      push(out.trop, Math.floor(eclLon('Sun', t).lon / 30), i);
    }
    out.days = days;
    return out;
  }

  return { chart, sunYear, BODIES };
}

// Language-neutral data: glyphs, constellation stats, deep-sky objects and image credits.
const VS = '︎';
const SIGNS = ['Ari', 'Tau', 'Gem', 'Cnc', 'Leo', 'Vir', 'Lib', 'Sco', 'Sgr', 'Cap', 'Aqr', 'Psc'];
const ZOD = ['Ari', 'Tau', 'Gem', 'Cnc', 'Leo', 'Vir', 'Lib', 'Sco', 'Oph', 'Sgr', 'Cap', 'Aqr', 'Psc'];
const GLY = { Ari: '♈', Tau: '♉', Gem: '♊', Cnc: '♋', Leo: '♌', Vir: '♍', Lib: '♎', Sco: '♏', Oph: '⛎', Sgr: '♐', Cap: '♑', Aqr: '♒', Psc: '♓' };
const PLG = { Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇' };
const LANGS = [['en', 'English', 'en-GB'], ['hr', 'Hrvatski', 'hr-HR'], ['de', 'Deutsch', 'de-DE'], ['it', 'Italiano', 'it-IT'], ['es', 'Español', 'es-ES'], ['fr', 'Français', 'fr-FR']];
const I18N = {};

// IAU area (square degrees), brightest stars, notable objects, URL slug
const ZINFO = {
  Ari: { slug: 'aries', area: 441, stars: ['Hamal', 'Sheratan', 'Mesarthim'], objs: ['Teegarden’s Star', 'NGC 772'] },
  Tau: { slug: 'taurus', area: 797, stars: ['Aldebaran', 'Elnath', 'Alcyone'], objs: ['M45 Pleiades', 'Hyades', 'M1 Crab Nebula'] },
  Gem: { slug: 'gemini', area: 514, stars: ['Pollux', 'Castor', 'Alhena'], objs: ['M35', 'NGC 2392 Eskimo Nebula', 'Geminids radiant'] },
  Cnc: { slug: 'cancer', area: 506, stars: ['Tarf', 'Asellus Australis', 'Acubens'], objs: ['M44 Beehive', 'M67', '55 Cancri'] },
  Leo: { slug: 'leo', area: 947, stars: ['Regulus', 'Denebola', 'Algieba'], objs: ['Leo Triplet (M65, M66, NGC 3628)', 'M95, M96, M105', 'Leonids radiant'] },
  Vir: { slug: 'virgo', area: 1294, stars: ['Spica', 'Porrima', 'Vindemiatrix'], objs: ['Virgo Cluster', 'M87', 'M104 Sombrero', '3C 273'] },
  Lib: { slug: 'libra', area: 538, stars: ['Zubeneschamali', 'Zubenelgenubi', 'Brachium'], objs: ['Gliese 581', 'NGC 5897'] },
  Sco: { slug: 'scorpius', area: 497, stars: ['Antares', 'Shaula', 'Sargas'], objs: ['M4', 'M6 Butterfly Cluster', 'M7 Ptolemy Cluster'] },
  Oph: { slug: 'ophiuchus', area: 948, stars: ['Rasalhague', 'Sabik', 'Han'], objs: ['Barnard’s Star', 'Kepler’s Supernova (SN 1604)', 'M10, M12', 'Pipe Nebula'] },
  Sgr: { slug: 'sagittarius', area: 867, stars: ['Kaus Australis', 'Nunki', 'Ascella'], objs: ['M8 Lagoon', 'M20 Trifid', 'M22', 'Sgr A*'] },
  Cap: { slug: 'capricornus', area: 414, stars: ['Deneb Algedi', 'Dabih', 'Algedi'], objs: ['M30', 'Algedi double star'] },
  Aqr: { slug: 'aquarius', area: 980, stars: ['Sadalsuud', 'Sadalmelik', 'Skat'], objs: ['NGC 7293 Helix', 'NGC 7009 Saturn Nebula', 'M2', 'TRAPPIST-1'] },
  Psc: { slug: 'pisces', area: 889, stars: ['Alpherg', 'Alrescha', 'Fumalsamakah'], objs: ['M74 Phantom Galaxy', 'Van Maanen’s Star'] }
};

// Names of the notable objects in the other languages (constellation guides)
const OBJN = {
 "hr": {
  "Teegarden’s Star": "Teegardenova zvijezda",
  "M45 Pleiades": "Plejade (M45)",
  "Hyades": "Hijade",
  "M1 Crab Nebula": "Rakova maglica (M1)",
  "NGC 2392 Eskimo Nebula": "NGC 2392 (planetarna maglica)",
  "Geminids radiant": "radijant Geminida",
  "M44 Beehive": "Jaslice (M44)",
  "Leo Triplet (M65, M66, NGC 3628)": "Lavov triplet (M65, M66, NGC 3628)",
  "Leonids radiant": "radijant Leonida",
  "Virgo Cluster": "skup galaksija u Djevici",
  "M104 Sombrero": "galaktika Sombrero (M104)",
  "M6 Butterfly Cluster": "skup Leptir (M6)",
  "M7 Ptolemy Cluster": "Ptolemejev skup (M7)",
  "Barnard’s Star": "Barnardova zvijezda",
  "Kepler’s Supernova (SN 1604)": "Keplerova supernova (SN 1604)",
  "Pipe Nebula": "maglica Lula",
  "M8 Lagoon": "maglica Laguna (M8)",
  "M20 Trifid": "maglica Trifid (M20)",
  "Algedi double star": "dvojna zvijezda Algedi",
  "NGC 7293 Helix": "maglica Helix (NGC 7293)",
  "NGC 7009 Saturn Nebula": "maglica Saturn (NGC 7009)",
  "M74 Phantom Galaxy": "Fantomska galaktika (M74)",
  "Van Maanen’s Star": "Van Maanenova zvijezda"
 },
 "de": {
  "Teegarden’s Star": "Teegardens Stern",
  "M45 Pleiades": "Plejaden (M45)",
  "Hyades": "Hyaden",
  "M1 Crab Nebula": "Krebsnebel (M1)",
  "NGC 2392 Eskimo Nebula": "NGC 2392 (planetarischer Nebel)",
  "Geminids radiant": "Radiant der Geminiden",
  "M44 Beehive": "Krippe (M44)",
  "Leo Triplet (M65, M66, NGC 3628)": "Leo-Triplett (M65, M66, NGC 3628)",
  "Leonids radiant": "Radiant der Leoniden",
  "Virgo Cluster": "Virgo-Galaxienhaufen",
  "M104 Sombrero": "Sombrerogalaxie (M104)",
  "M6 Butterfly Cluster": "Schmetterlingshaufen (M6)",
  "M7 Ptolemy Cluster": "Ptolemäus-Haufen (M7)",
  "Barnard’s Star": "Barnards Stern",
  "Kepler’s Supernova (SN 1604)": "Keplers Supernova (SN 1604)",
  "Pipe Nebula": "Pfeifennebel",
  "M8 Lagoon": "Lagunennebel (M8)",
  "M20 Trifid": "Trifidnebel (M20)",
  "Algedi double star": "Doppelstern Algedi",
  "NGC 7293 Helix": "Helixnebel (NGC 7293)",
  "NGC 7009 Saturn Nebula": "Saturnnebel (NGC 7009)",
  "M74 Phantom Galaxy": "Phantomgalaxie (M74)",
  "Van Maanen’s Star": "Van Maanens Stern"
 },
 "it": {
  "Teegarden’s Star": "Stella di Teegarden",
  "M45 Pleiades": "Pleiadi (M45)",
  "Hyades": "Iadi",
  "M1 Crab Nebula": "Nebulosa del Granchio (M1)",
  "NGC 2392 Eskimo Nebula": "NGC 2392 (nebulosa planetaria)",
  "Geminids radiant": "radiante delle Geminidi",
  "M44 Beehive": "Presepe (M44)",
  "Leo Triplet (M65, M66, NGC 3628)": "Tripletto del Leone (M65, M66, NGC 3628)",
  "Leonids radiant": "radiante delle Leonidi",
  "Virgo Cluster": "Ammasso della Vergine",
  "M104 Sombrero": "Galassia Sombrero (M104)",
  "M6 Butterfly Cluster": "Ammasso Farfalla (M6)",
  "M7 Ptolemy Cluster": "Ammasso di Tolomeo (M7)",
  "Barnard’s Star": "Stella di Barnard",
  "Kepler’s Supernova (SN 1604)": "Supernova di Keplero (SN 1604)",
  "Pipe Nebula": "Nebulosa Pipa",
  "M8 Lagoon": "Nebulosa Laguna (M8)",
  "M20 Trifid": "Nebulosa Trifida (M20)",
  "Algedi double star": "stella doppia Algedi",
  "NGC 7293 Helix": "Nebulosa Elica (NGC 7293)",
  "NGC 7009 Saturn Nebula": "Nebulosa Saturno (NGC 7009)",
  "M74 Phantom Galaxy": "Galassia Fantasma (M74)",
  "Van Maanen’s Star": "Stella di van Maanen"
 },
 "es": {
  "Teegarden’s Star": "Estrella de Teegarden",
  "M45 Pleiades": "Pléyades (M45)",
  "Hyades": "Híades",
  "M1 Crab Nebula": "Nebulosa del Cangrejo (M1)",
  "NGC 2392 Eskimo Nebula": "NGC 2392 (nebulosa planetaria)",
  "Geminids radiant": "radiante de las Gemínidas",
  "M44 Beehive": "El Pesebre (M44)",
  "Leo Triplet (M65, M66, NGC 3628)": "Triplete de Leo (M65, M66, NGC 3628)",
  "Leonids radiant": "radiante de las Leónidas",
  "Virgo Cluster": "Cúmulo de Virgo",
  "M104 Sombrero": "Galaxia del Sombrero (M104)",
  "M6 Butterfly Cluster": "Cúmulo de la Mariposa (M6)",
  "M7 Ptolemy Cluster": "Cúmulo de Ptolomeo (M7)",
  "Barnard’s Star": "Estrella de Barnard",
  "Kepler’s Supernova (SN 1604)": "Supernova de Kepler (SN 1604)",
  "Pipe Nebula": "Nebulosa de la Pipa",
  "M8 Lagoon": "Nebulosa de la Laguna (M8)",
  "M20 Trifid": "Nebulosa Trífida (M20)",
  "Algedi double star": "estrella doble Algedi",
  "NGC 7293 Helix": "Nebulosa de la Hélice (NGC 7293)",
  "NGC 7009 Saturn Nebula": "Nebulosa Saturno (NGC 7009)",
  "M74 Phantom Galaxy": "Galaxia Fantasma (M74)",
  "Van Maanen’s Star": "Estrella de Van Maanen"
 },
 "fr": {
  "Teegarden’s Star": "Étoile de Teegarden",
  "M45 Pleiades": "Pléiades (M45)",
  "Hyades": "Hyades",
  "M1 Crab Nebula": "Nébuleuse du Crabe (M1)",
  "NGC 2392 Eskimo Nebula": "NGC 2392 (nébuleuse planétaire)",
  "Geminids radiant": "radiant des Géminides",
  "M44 Beehive": "Amas de la Crèche (M44)",
  "Leo Triplet (M65, M66, NGC 3628)": "Triplet du Lion (M65, M66, NGC 3628)",
  "Leonids radiant": "radiant des Léonides",
  "Virgo Cluster": "Amas de la Vierge",
  "M104 Sombrero": "Galaxie du Sombrero (M104)",
  "M6 Butterfly Cluster": "Amas du Papillon (M6)",
  "M7 Ptolemy Cluster": "Amas de Ptolémée (M7)",
  "Barnard’s Star": "Étoile de Barnard",
  "Kepler’s Supernova (SN 1604)": "Supernova de Kepler (SN 1604)",
  "Pipe Nebula": "Nébuleuse de la Pipe",
  "M8 Lagoon": "Nébuleuse de la Lagune (M8)",
  "M20 Trifid": "Nébuleuse Trifide (M20)",
  "Algedi double star": "étoile double Algedi",
  "NGC 7293 Helix": "Nébuleuse de l’Hélice (NGC 7293)",
  "NGC 7009 Saturn Nebula": "Nébuleuse Saturne (NGC 7009)",
  "M74 Phantom Galaxy": "Galaxie Fantôme (M74)",
  "Van Maanen’s Star": "Étoile de van Maanen"
 },
 "en": {
  "NGC 2392 Eskimo Nebula": "NGC 2392 (planetary nebula)"
 }
};
const objName = (o, l) => (OBJN[l] && OBJN[l][o]) || o;

// Deep-sky "close encounter" targets. ra/de J2000 degrees, r = encounter radius (deg),
// sz = apparent half-size (deg) used for Moon occultations, img = ESO / ESA-Hubble image (CC BY 4.0)
const ESO = id => `https://cdn.eso.org/images/screen/${id}.jpg`, ESAH = id => `https://cdn.esahubble.org/archives/images/screen/${id}.jpg`, NOIR = id => `https://storage.noirlab.edu/media/archives/images/screen/${id}.jpg`;
const DSO = [
  { id: 'pleiades', ra: 56.75, de: 24.12, r: 4.5, sz: 1.0, img: ['https://assets.science.nasa.gov/dynamicimage/assets/science/missions/hubble/releases/2004/06/STScI-01EVVEYWX1TA3MGBK5F6EFQVGQ.tif?w=1280', 'NASA, ESA and AURA/Caltech', 'https://science.nasa.gov/asset/hubble/hubble-refines-distance-to-the-pleiades-star-cluster/'] },
  { id: 'hyades', ra: 67.40, de: 16.20, r: 6.5, sz: 2.5, img: null },
  { id: 'crab', ra: 83.63, de: 22.01, r: 3, sz: 0.1, img: [ESAH('heic0515a'), 'NASA, ESA, A. Loll/J. Hester (ASU), D. De Martin (ESA/Hubble)', 'https://esahubble.org/images/heic0515a/'] },
  { id: 'm35', ra: 92.25, de: 24.33, r: 3, sz: 0.2, img: [NOIR('noao-m35'), 'N.A.Sharp/NOIRLab/NSF/AURA', 'https://noirlab.edu/public/images/noao-m35/'] },
  { id: 'beehive', ra: 130.10, de: 19.67, r: 3, sz: 0.6, img: null },
  { id: 'regulus', ra: 152.09, de: 11.97, r: 3, sz: 0.01, img: null },
  { id: 'leo1', ra: 161.69, de: 11.82, r: 5, sz: 0.4, img: [NOIR('noao-m96'), 'NOIRLab/NSF/AURA', 'https://noirlab.edu/public/images/noao-m96/'] },
  { id: 'leotrio', ra: 170.06, de: 13.00, r: 9, sz: 0.4, img: [ESO('eso1126a'), 'ESO/INAF-VST/OmegaCAM, OmegaCen/Astro-WISE/Kapteyn Institute', 'https://www.eso.org/public/images/eso1126a/'] },
  { id: 'virgo', ra: 187.71, de: 12.39, r: 16, sz: 4, img: [NOIR('noirlab2521a'), 'RubinObs/NOIRLab/SLAC/NSF/DOE/AURA', 'https://noirlab.edu/public/images/noirlab2521a/'] },
  { id: 'sombrero', ra: 190.00, de: -11.62, r: 7.5, sz: 0.1, img: [ESAH('heic2506a'), 'ESA/Hubble & NASA, K. Noll', 'https://esahubble.org/images/heic2506a/'] },
  { id: 'spica', ra: 201.30, de: -11.16, r: 3, sz: 0.01, img: null },
  { id: 'antares', ra: 246.80, de: -24.80, r: 5.5, sz: 2, img: [ESO('eso1604d'), 'ESO/Digitized Sky Survey 2, D. De Martin', 'https://www.eso.org/public/images/eso1604d/'] },
  { id: 'lagoon', ra: 270.92, de: -24.38, r: 3, sz: 0.5, img: [ESO('eso1403a'), 'ESO/VPHAS+ team', 'https://www.eso.org/public/images/eso1403a/'] },
  { id: 'trifid', ra: 270.60, de: -23.03, r: 3, sz: 0.2, img: [ESO('eso0930a'), 'ESO', 'https://www.eso.org/public/images/eso0930a/'] },
  { id: 'gc', ra: 266.42, de: -29.01, r: 6.5, sz: 0.5, img: [ESO('eso2208-eht-mwa'), 'EHT Collaboration', 'https://www.eso.org/public/images/eso2208-eht-mwa/'] },
  { id: 'm22', ra: 279.10, de: -23.90, r: 3, sz: 0.25, img: [NOIR('noao-m22'), 'N.A.Sharp, REU program/NOIRLab/NSF/AURA', 'https://noirlab.edu/public/images/noao-m22/'] },
  { id: 'saturnneb', ra: 316.04, de: -11.36, r: 6, sz: 0.02, img: [ESO('eso1731a'), 'ESO/J. Walsh', 'https://www.eso.org/public/images/eso1731a/'] },
  { id: 'helix', ra: 337.41, de: -20.84, r: 11.5, sz: 0.2, img: [ESO('eso1205a'), 'ESO/VISTA/J. Emerson, Cambridge Astronomical Survey Unit', 'https://www.eso.org/public/images/eso1205a/'] },
  { id: 'phantom', ra: 24.17, de: 15.78, r: 6.5, sz: 0.1, img: [ESAH('potw2235b'), 'ESA/Webb, NASA & CSA, J. Lee & PHANGS-JWST; ESA/Hubble & NASA, R. Chandar', 'https://esahubble.org/images/potw2235b/'] }
];

const REFS = ['Delporte, E. (1930), <i>Délimitation scientifique des constellations</i>, Cambridge University Press.','Roman, N. G. (1987), “Identification of a Constellation from a Position”, <i>PASP</i> 99, 695. <a href="https://ui.adsabs.harvard.edu/abs/1987PASP...99..695R" target="_blank" rel="noopener">ADS</a>','Capitaine, N., Wallace, P. T. &amp; Chapront, J. (2003), “Expressions for IAU 2000 precession quantities”, <i>A&amp;A</i> 412, 567. <a href="https://ui.adsabs.harvard.edu/abs/2003A%26A...412..567C" target="_blank" rel="noopener">ADS</a>','Frohn, O., <i>d3-celestial</i>: star and constellation data from the Yale Bright Star and Hipparcos catalogues (BSD-3-Clause). <a href="https://github.com/ofrohn/d3-celestial" target="_blank" rel="noopener">GitHub</a>','Cross, D., <i>Astronomy Engine</i>, open-source astronomy library. <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noopener">GitHub</a>','Meeus, J. (1998), <i>Astronomical Algorithms</i>, 2nd ed., Willmann-Bell (Moon bright-limb and parallactic angles, ch. 14 and 48).','Images: ESO, ESA/Hubble, NASA, NOIRLab and Vera C. Rubin Observatory, CC BY 4.0, credited on each object. Place search: Photon by Komoot (OpenStreetMap data, ODbL). Time zones: tz-lookup (CC0).'];

// Famous astronomy moments used as the default example chart (the one closest to today's date)
const MOMENTS = [
  { d: '1610-01-07', tm: '18:00', place: 'Padova', lat: 45.408, lon: 11.886, tz: 'Europe/Rome', l: { en: 'Galileo first sees Jupiter’s moons', hr: 'Galileo prvi put vidi Jupiterove mjesece', de: 'Galilei sieht zum ersten Mal Jupitermonde', it: 'Galileo vede per la prima volta le lune di Giove', es: 'Galileo ve por primera vez las lunas de Júpiter', fr: 'Galilée voit pour la première fois les lunes de Jupiter' } },
  { d: '1929-01-17', unk: true, place: 'Pasadena', lat: 34.148, lon: -118.144, tz: 'America/Los_Angeles', l: { en: 'Hubble submits his paper on the expanding universe', hr: 'Hubble predaje rad o širenju svemira', de: 'Hubble reicht seine Arbeit über das expandierende Universum ein', it: 'Hubble invia il suo articolo sull’universo in espansione', es: 'Hubble envía su artículo sobre la expansión del universo', fr: 'Hubble soumet son article sur l’expansion de l’Univers' } },
  { d: '1930-02-18', tm: '16:00', place: 'Flagstaff', lat: 35.203, lon: -111.665, tz: 'America/Phoenix', l: { en: 'Clyde Tombaugh discovers Pluto', hr: 'Clyde Tombaugh otkriva Pluton', de: 'Clyde Tombaugh entdeckt Pluto', it: 'Clyde Tombaugh scopre Plutone', es: 'Clyde Tombaugh descubre Plutón', fr: 'Clyde Tombaugh découvre Pluton' } },
  { d: '1781-03-13', tm: '22:30', place: 'Bath', lat: 51.381, lon: -2.359, tz: 'Europe/London', l: { en: 'William Herschel discovers Uranus', hr: 'William Herschel otkriva Uran', de: 'William Herschel entdeckt Uranus', it: 'William Herschel scopre Urano', es: 'William Herschel descubre Urano', fr: 'William Herschel découvre Uranus' } },
  { d: '2019-04-10', tm: '15:07', place: 'Brussels', lat: 50.850, lon: 4.352, tz: 'Europe/Brussels', l: { en: 'The first image of a black hole is revealed', hr: 'Objavljena prva slika crne rupe', de: 'Das erste Bild eines Schwarzen Lochs wird enthüllt', it: 'Viene svelata la prima immagine di un buco nero', es: 'Se presenta la primera imagen de un agujero negro', fr: 'La première image d’un trou noir est dévoilée' } },
  { d: '1961-04-12', tm: '09:07', place: 'Baikonur', lat: 45.920, lon: 63.342, tz: 'Europe/Moscow', l: { en: 'Yuri Gagarin launches into orbit', hr: 'Jurij Gagarin polijeće u orbitu', de: 'Juri Gagarin startet in die Umlaufbahn', it: 'Jurij Gagarin parte per l’orbita', es: 'Yuri Gagarin despega hacia la órbita', fr: 'Youri Gagarine s’envole en orbite' } },
  { d: '1990-04-24', tm: '08:33', place: 'Cape Canaveral', lat: 28.573, lon: -80.649, tz: 'America/New_York', l: { en: 'The Hubble Space Telescope launches', hr: 'Lansiran svemirski teleskop Hubble', de: 'Das Hubble-Weltraumteleskop startet', it: 'Viene lanciato il telescopio spaziale Hubble', es: 'Despega el telescopio espacial Hubble', fr: 'Lancement du télescope spatial Hubble' } },
  { d: '1919-05-29', tm: '14:00', place: 'Príncipe', lat: 1.613, lon: 7.405, tz: 'Africa/Sao_Tome', l: { en: 'Eddington’s eclipse tests Einstein’s gravity', hr: 'Eddingtonova pomrčina provjerava Einsteinovu gravitaciju', de: 'Eddingtons Finsternis prüft Einsteins Gravitation', it: 'L’eclissi di Eddington mette alla prova la gravità di Einstein', es: 'El eclipse de Eddington pone a prueba la gravedad de Einstein', fr: 'L’éclipse d’Eddington met à l’épreuve la gravité d’Einstein' } },
  { d: '1969-07-20', tm: '15:17', place: 'Houston', lat: 29.760, lon: -95.370, tz: 'America/Chicago', l: { en: 'Apollo 11 lands on the Moon', hr: 'Apollo 11 slijeće na Mjesec', de: 'Apollo 11 landet auf dem Mond', it: 'L’Apollo 11 atterra sulla Luna', es: 'El Apolo 11 aterriza en la Luna', fr: 'Apollo 11 se pose sur la Lune' } },
  { d: '2015-09-14', tm: '04:50', place: 'Livingston, Louisiana', lat: 30.563, lon: -90.774, tz: 'America/Chicago', l: { en: 'LIGO detects gravitational waves for the first time', hr: 'LIGO prvi put detektira gravitacijske valove', de: 'LIGO weist erstmals Gravitationswellen nach', it: 'LIGO rileva per la prima volta le onde gravitazionali', es: 'LIGO detecta ondas gravitacionales por primera vez', fr: 'LIGO détecte pour la première fois des ondes gravitationnelles' } },
  { d: '1957-10-04', tm: '22:28', place: 'Baikonur', lat: 45.920, lon: 63.342, tz: 'Europe/Moscow', l: { en: 'Sputnik 1 launches', hr: 'Lansiran Sputnik 1', de: 'Sputnik 1 startet', it: 'Viene lanciato lo Sputnik 1', es: 'Despega el Sputnik 1', fr: 'Lancement de Spoutnik 1' } },
  { d: '1915-11-25', unk: true, place: 'Berlin', lat: 52.520, lon: 13.405, tz: 'Europe/Berlin', l: { en: 'Einstein presents general relativity', hr: 'Einstein predstavlja opću teoriju relativnosti', de: 'Einstein stellt die Allgemeine Relativitätstheorie vor', it: 'Einstein presenta la relatività generale', es: 'Einstein presenta la relatividad general', fr: 'Einstein présente la relativité générale' } },
  { d: '2021-12-25', tm: '09:20', place: 'Kourou', lat: 5.160, lon: -52.650, tz: 'America/Cayenne', l: { en: 'The James Webb Space Telescope launches', hr: 'Lansiran svemirski teleskop James Webb', de: 'Das James-Webb-Weltraumteleskop startet', it: 'Viene lanciato il telescopio spaziale James Webb', es: 'Despega el telescopio espacial James Webb', fr: 'Lancement du télescope spatial James-Webb' } }
];

const CITY_RAW = 'Zagreb|45.815|15.982|Europe/Zagreb;Split|43.508|16.440|Europe/Zagreb;Rijeka|45.327|14.442|Europe/Zagreb;Osijek|45.554|18.695|Europe/Zagreb;Zadar|44.119|15.231|Europe/Zagreb;Pula|44.866|13.850|Europe/Zagreb;Dubrovnik|42.650|18.094|Europe/Zagreb;Šibenik|43.735|15.889|Europe/Zagreb;Varaždin|46.304|16.338|Europe/Zagreb;Karlovac|45.487|15.548|Europe/Zagreb;Slavonski Brod|45.160|18.016|Europe/Zagreb;Sisak|45.466|16.378|Europe/Zagreb;Vukovar|45.351|19.002|Europe/Zagreb;Čakovec|46.384|16.434|Europe/Zagreb;Koprivnica|46.163|16.833|Europe/Zagreb;Bjelovar|45.899|16.849|Europe/Zagreb;Požega|45.340|17.685|Europe/Zagreb;Vinkovci|45.288|18.805|Europe/Zagreb;Virovitica|45.832|17.384|Europe/Zagreb;Gospić|44.546|15.375|Europe/Zagreb;Knin|44.041|16.199|Europe/Zagreb;Makarska|43.297|17.018|Europe/Zagreb;Poreč|45.227|13.595|Europe/Zagreb;Rovinj|45.081|13.639|Europe/Zagreb;Velika Gorica|45.713|16.075|Europe/Zagreb;Samobor|45.801|15.711|Europe/Zagreb;Ljubljana|46.056|14.506|Europe/Ljubljana;Maribor|46.554|15.646|Europe/Ljubljana;Sarajevo|43.856|18.413|Europe/Sarajevo;Mostar|43.343|17.808|Europe/Sarajevo;Banja Luka|44.772|17.191|Europe/Sarajevo;Tuzla|44.538|18.676|Europe/Sarajevo;Belgrade|44.787|20.457|Europe/Belgrade;Novi Sad|45.267|19.833|Europe/Belgrade;Podgorica|42.441|19.263|Europe/Podgorica;Skopje|41.997|21.428|Europe/Skopje;Tirana|41.327|19.819|Europe/Tirane;Budapest|47.498|19.040|Europe/Budapest;Vienna|48.208|16.373|Europe/Vienna;Graz|47.071|15.439|Europe/Vienna;Munich|48.137|11.576|Europe/Berlin;Berlin|52.520|13.405|Europe/Berlin;Frankfurt|50.110|8.682|Europe/Berlin;Hamburg|53.551|9.994|Europe/Berlin;Stuttgart|48.776|9.183|Europe/Berlin;Cologne|50.938|6.960|Europe/Berlin;Zurich|47.377|8.541|Europe/Zurich;Geneva|46.204|6.143|Europe/Zurich;Rome|41.903|12.496|Europe/Rome;Milan|45.464|9.190|Europe/Rome;Trieste|45.650|13.777|Europe/Rome;Venice|45.441|12.316|Europe/Rome;Naples|40.852|14.268|Europe/Rome;Paris|48.857|2.352|Europe/Paris;Lyon|45.764|4.836|Europe/Paris;Marseille|43.296|5.370|Europe/Paris;London|51.507|-0.128|Europe/London;Manchester|53.481|-2.243|Europe/London;Edinburgh|55.953|-3.188|Europe/London;Dublin|53.350|-6.260|Europe/Dublin;Madrid|40.417|-3.704|Europe/Madrid;Barcelona|41.385|2.173|Europe/Madrid;Lisbon|38.722|-9.139|Europe/Lisbon;Amsterdam|52.368|4.904|Europe/Amsterdam;Brussels|50.850|4.352|Europe/Brussels;Prague|50.076|14.438|Europe/Prague;Bratislava|48.149|17.107|Europe/Bratislava;Warsaw|52.230|21.012|Europe/Warsaw;Kraków|50.065|19.945|Europe/Warsaw;Copenhagen|55.676|12.568|Europe/Copenhagen;Stockholm|59.329|18.069|Europe/Stockholm;Oslo|59.914|10.752|Europe/Oslo;Helsinki|60.170|24.938|Europe/Helsinki;Reykjavík|64.147|-21.942|Atlantic/Reykjavik;Athens|37.984|23.728|Europe/Athens;Thessaloniki|40.640|22.944|Europe/Athens;Istanbul|41.008|28.978|Europe/Istanbul;Sofia|42.698|23.322|Europe/Sofia;Bucharest|44.426|26.103|Europe/Bucharest;Kyiv|50.450|30.523|Europe/Kyiv;Moscow|55.756|37.617|Europe/Moscow;Tel Aviv|32.085|34.782|Asia/Jerusalem;Cairo|30.044|31.236|Africa/Cairo;Dubai|25.205|55.271|Asia/Dubai;Mumbai|19.076|72.878|Asia/Kolkata;Delhi|28.614|77.209|Asia/Kolkata;Bangkok|13.756|100.502|Asia/Bangkok;Singapore|1.352|103.820|Asia/Singapore;Beijing|39.904|116.407|Asia/Shanghai;Shanghai|31.230|121.474|Asia/Shanghai;Hong Kong|22.320|114.169|Asia/Hong_Kong;Seoul|37.567|126.978|Asia/Seoul;Tokyo|35.676|139.650|Asia/Tokyo;Sydney|-33.869|151.209|Australia/Sydney;Melbourne|-37.814|144.963|Australia/Melbourne;Perth|-31.952|115.861|Australia/Perth;Auckland|-36.848|174.763|Pacific/Auckland;Johannesburg|-26.204|28.047|Africa/Johannesburg;Cape Town|-33.925|18.424|Africa/Johannesburg;Lagos|6.524|3.379|Africa/Lagos;Nairobi|-1.292|36.822|Africa/Nairobi;New York|40.713|-74.006|America/New_York;Boston|42.360|-71.059|America/New_York;Washington DC|38.907|-77.037|America/New_York;Chicago|41.878|-87.630|America/Chicago;Houston|29.760|-95.370|America/Chicago;Denver|39.739|-104.990|America/Denver;Los Angeles|34.052|-118.244|America/Los_Angeles;San Francisco|37.775|-122.419|America/Los_Angeles;Seattle|47.606|-122.332|America/Los_Angeles;Toronto|43.653|-79.383|America/Toronto;Vancouver|49.283|-123.121|America/Vancouver;Montreal|45.502|-73.567|America/Toronto;Mexico City|19.433|-99.133|America/Mexico_City;São Paulo|-23.551|-46.633|America/Sao_Paulo;Rio de Janeiro|-22.907|-43.173|America/Sao_Paulo;Buenos Aires|-34.604|-58.382|America/Argentina/Buenos_Aires;Santiago|-33.449|-70.669|America/Santiago;Lima|-12.046|-77.043|America/Lima;Bogotá|4.711|-74.072|America/Bogota';
const CITIES = CITY_RAW.split(';').map(s => { const [n, a, o, z] = s.split('|'); return { n, lat: +a, lon: +o, tz: z }; });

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

I18N.en = {
  t: {
    brand: "Real sky",
    lgOld: "Tropical signs, equal 30°",
    lgReal: "IAU constellations, true widths",
    lgSun: "The Sun’s constellation",
    fDate: "Date of birth",
    fTime: "Time of birth (local)",
    fUnk: "I don’t know my birth time",
    fPlace: "Place of birth",
    fCust: "Place not listed: enter coordinates",
    fLat: "Latitude °N",
    fLon: "Longitude °E",
    fTz: "Time zone",
    fGo: "Show my sky",
    tabSky: "Chart",
    tabDome: "Sky view",
    tabRead: "Reading",
    tabToday: "Today",
    tabMatch: "Match",
    tabLearn: "Learn",
    domeTitle: "The sky above you",
    domeNote: "Looking straight up: north at the top, east on the left. The dashed line is the ecliptic, the Sun’s path. Your Sun’s constellation is highlighted.",
    domeReset: "Back to birth time",
    sDay: "Daytime: the stars were there, just outshone by the Sun.",
    sTwi: "Twilight.",
    sNight: "Night.",
    sBirth: "At your birth",
    sAfter: x=>`${x} after birth`,
    sBefore: x=>`${x} before birth`,
    sUp: "Above the horizon",
    dHead: (d,m)=>`${d}. The Moon is in ${m}.`,
    dSun: (c,i,n)=>`The Sun is in ${c}, day ${i} of ${n}.`,
    dMood: x=>`Today runs on ${x}.`,
    dMood2: x=>`Today moves ${x}.`,
    dQuiet: "A quiet sky for you today: no close aspects to your Sun, Moon or rising point.",
    dTransits: "Your transits",
    dSkyNow: "Where everything is",
    dToday: "Today",
    dNote: "Transits are angles between today’s planets and your birth chart.",
    mTitle: "Real-sky compatibility",
    mName: "Their name (optional)",
    mGo: "Compare",
    mEmpty: "Enter someone’s birth details to compare your skies.",
    mThem: "Them",
    mYou: "You",
    mNone: "Few close links between your charts: plenty of room to surprise each other.",
    mHow: "Score from the angles between your Suns, Moons, Mercuries, Venuses and Marses. For entertainment.",
    errCity: "Pick a place from the list.",
    cHead: c=>`Where is ${c} tonight?`,
    cFrom: "Seen from",
    cGeo: "Use my location",
    cGeoOk: "Using your location",
    cGeoErr: "Location isn’t available here. Pick a city instead.",
    cAlt: "Height through the night",
    cBest: (tm,dir,h)=>`Best around ${tm}: face ${dir}, ${h}.`,
    cHeight: a=>a >= 70 ? 'almost straight overhead' : `about ${Math.max(1, Math.round(a / 10))} fist${Math.round(a / 10) > 1 ? 's' : ''} (${a}°) above the horizon`,
    cRise: "Rising",
    cSet: x=>`Sets around ${x}.`,
    cUpDusk: "Already up when it gets dark.",
    cUpDawn: "Still up at dawn.",
    cDark: (a,b)=>`Dark sky from ${a} to ${b}.`,
    cPartly: "Part of the figure stays below the horizon.",
    cLow: "It stays low, so you need a clear view of the horizon.",
    cTwi: "No full darkness tonight at this latitude; times use twilight.",
    cHide: c=>`${c} is hiding tonight.`,
    cNear: "It is up during the day, too close to the Sun to see.",
    cMonths: m=>`Best seen in ${m}.`,
    cNoNight: "The Sun doesn’t set here tonight, so there are no stars to see.",
    cNever: "From here it never climbs high enough to see well. Try a trip south, or a planetarium.",
    cLowAll: "Even then it stays low, so find a clear, open horizon.",
    cMoonNear: (p,s)=>`The Moon (${p}% lit) is ${s}° away and will wash out the fainter stars.`,
    cPlugT: "Can’t see it?",
    cPlug: c=>`Clouds, city lights or the wrong season: visit your local planetarium, observatory or astronomy club. They can show you ${c} under a dome or through a telescope, and they love this question.`,
    cL1: "Planetariums near me",
    cL2: "Observatories near me",
    cL3: "Astronomy clubs near me",
    dMoonT: "Tonight’s Moon",
    dMoonNote: "Drawn as it looks from your place, tilt included.",
    dMoonHi: (tm,a,dn,c)=>`Highest at ${tm}, ${a}° above the ${dn ? 'northern' : 'southern'} horizon, in ${c}.`,
    dMoonLow: "It stays below the horizon from here that day.",
    pTitle: "Your birthday across 7000 years",
    pSub: "Same calendar date, same season. Drag through time and watch the Sun slide past the constellations.",
    pM1: "500 BCE",
    pM2: "Now",
    pM3: "2600 CE",
    pHead: (dm,c,ts)=>[`On ${dm} the Sun stood in ${c}.`,`On ${dm} the Sun stands in ${c}.`,`On ${dm} the Sun will stand in ${c}.`][ts],
    pSign: s=>`Horoscope sign for that date: ${s}.`,
    pN1: "Around this time Babylonian astronomers were laying out the twelve equal signs.",
    pN3: "Around now the March equinox crosses from Pisces into Aquarius.",
    pCal: "Dates use the proleptic Gregorian calendar, so your birthday stays in the same season.",
    stBtn: "Share as story",
    stShare: "Share",
    stDl: "Download",
    stClose: "Close",
    stNote: "On a phone: Share, then pick Instagram and Story. On a computer: download it and send it to your phone.",
    stOld: o=>`Not ${/^[AEIOU]/.test(o) ? 'an' : 'a'} ${o}.`,
    stWas: "The Sun was in",
    stSame: "The sky agrees.",
    stCta: "Find your real sign at",
    stMatch: n=>`Me × ${n}`,
    tblTitle: "The whole sky at your birth",
    thBody: "Object",
    thOld: "Tropical sign",
    thReal: "Constellation",
    thSky: "In your sky",
    tblNote: "Constellation as seen from your birthplace, using official IAU boundaries.",
    plTitle: "Your planets",
    copy: "Copy my reading",
    copied: "Copied.",
    copyFail: "Couldn’t copy here.",
    calSub: "When the Sun was in each constellation that year, above the equal-sign calendar. The red line is your birthday.",
    calTrop: "Tropical signs",
    calReal: "Constellations",
    calSpan: "Jan → Dec",
    whyTitle: "The sky behind the signs",
    howTitle: "How it’s calculated",
    foot: "For entertainment. The positions are computed; the readings are just for fun.",
    hSame: o=>`Lucky you: the sky agrees. The Sun really was in <span class="real">${o}</span>.`,
    hDiff: (o,r)=>`You were told <span class="old">${o}</span>. The Sun was in <span class="real">${r}</span>.`,
    example: "Example chart:",
    noon: "time unknown, noon used",
    above: a=>`up, ${a}° high`,
    below: "below horizon",
    offZ: "off the zodiac",
    cSun: "Sun",
    cMoon: "Moon",
    core: "Your core",
    moonL: "Emotionally you run on",
    riseL: "First impression",
    riseNA: "Add a birth time to get your rising constellation.",
    moonUnc: "Without a birth time the Moon could be up to ~7° from here.",
    phase: (n,p)=>`${n}, ${p}% lit.`,
    doT: "Do",
    dontT: "Don’t",
    styleGen: c=>`like nobody else; nobody has written a horoscope for ${c}`,
    calTitle: y=>`The Sun’s path through ${y}`,
    days: n=>`${n} d`,
    tz: (o,z)=>`${z}, UTC${o} on that date`,
    errDate: "Please enter a valid date of birth.",
    errPlace: "Pick a place from the list, or enter coordinates.",
    share: (r,m,a)=>`My real sky: Sun in ${r}, Moon in ${m}${a ? `, rising ${a}` : ''}.`,
    riseLbl: "Rising",
    unkLbl: "time unknown"
  },
  con: {
    Ari: {
      n: "Aries",
      ess: "starting things and finishing roughly 40% of them",
      moon: "impulse, plus a strong opinion about that impulse",
      rise: "already halfway out the door",
      fact: "Small and faint. The zodiac “starts” here because the March equinox sat in Aries about 2000 years ago. It has since drifted into Pisces."
    },
    Tau: {
      n: "Taurus",
      ess: "patience, comfort and a snack in every bag",
      moon: "routine, soft blankets and not being rushed",
      rise: "calm, solid, possibly immovable",
      fact: "Home of the Pleiades and Hyades clusters, and red giant Aldebaran, the Bull’s eye."
    },
    Gem: {
      n: "Gemini",
      ess: "two tabs open in your head at all times",
      moon: "conversation; silence makes you itchy",
      rise: "fast talker, faster subject changer",
      fact: "Castor and Pollux mark the twins’ heads. Pluto was discovered here in 1930."
    },
    Cnc: {
      n: "Cancer",
      ess: "quietly protective, loudly nostalgic",
      moon: "home, memories and the family group chat",
      rise: "soft, but with a shell",
      fact: "The faintest zodiac constellation. Its jewel is the Beehive Cluster, M44, visible to the naked eye."
    },
    Leo: {
      n: "Leo",
      ess: "warmth with a spotlight attached",
      moon: "being appreciated, out loud",
      rise: "you enter rooms; rooms notice",
      fact: "Regulus lies almost exactly on the ecliptic, so the Moon regularly passes in front of it."
    },
    Vir: {
      n: "Virgo",
      ess: "a big piece of sky and an even bigger to-do list",
      moon: "order; a tidy desk is your love language",
      rise: "composed, observant, already spotted the typo",
      fact: "The largest zodiac constellation: the Sun spends about 45 days here. Behind Spica lies the Virgo Cluster of galaxies."
    },
    Lib: {
      n: "Libra",
      ess: "balance, after weighing it for three business days",
      moon: "harmony; conflict drains your battery",
      rise: "charming, diplomatic, hard to read",
      fact: "Its stars were once the Scorpion’s claws: Zubenelgenubi means “the southern claw”."
    },
    Sco: {
      n: "Scorpius",
      ess: "intensity in a compact format",
      moon: "depth or nothing",
      rise: "a calm surface over a very deep lake",
      fact: "The Sun crosses it in about a week. Its heart is Antares, a red supergiant hundreds of times wider than the Sun."
    },
    Oph: {
      n: "Ophiuchus",
      ess: "healer energy, rule-breaker vibes; you were always the 13th guest",
      moon: "fixing things, and people, whether they asked or not",
      rise: "mysterious; nobody can find you in their horoscope app",
      fact: "The Serpent-bearer, linked to the healer Asclepius. Kepler’s supernova of 1604 and Barnard’s Star are both here."
    },
    Sgr: {
      n: "Sagittarius",
      ess: "aiming at the centre of the galaxy, literally",
      moon: "freedom and a plane ticket",
      rise: "optimistic, loud, already planning the next trip",
      fact: "The Archer points toward the centre of the Milky Way and Sgr A*, the black hole imaged by the EHT in 2022."
    },
    Cap: {
      n: "Capricornus",
      ess: "climbing slowly, steadily, in good shoes",
      moon: "goals; feelings are scheduled for Thursday",
      rise: "serious at first, funny once they know you",
      fact: "A sea-goat inherited from Babylonian sky lore, and the second-faintest zodiac constellation after Cancer."
    },
    Aqr: {
      n: "Aquarius",
      ess: "original ideas, delivered slightly too early",
      moon: "independence; you love humanity, people are harder",
      rise: "friendly, a bit alien",
      fact: "Contains the Helix Nebula, one of the closest planetary nebulae. The “Age of Aquarius” starts when the equinox gets here, around 2600 CE."
    },
    Psc: {
      n: "Pisces",
      ess: "dreaming in watercolour; the equinox lives here now",
      moon: "intuition, music and long showers",
      rise: "gentle, elusive, a little bit elsewhere",
      fact: "The March equinox point, where the “sign of Aries” begins, actually sits in Pisces today."
    }
  },
  cn: {
    Cet: "Cetus",
    Ori: "Orion",
    Sex: "Sextans",
    Aur: "Auriga",
    Peg: "Pegasus",
    Sct: "Scutum",
    Crv: "Corvus",
    Crt: "Crater",
    Hya: "Hydra",
    Ser: "Serpens",
    Her: "Hercules",
    Boo: "Boötes",
    CMi: "Canis Minor",
    Aql: "Aquila",
    Eri: "Eridanus",
    Mon: "Monoceros",
    PsA: "Piscis Austrinus",
    Lup: "Lupus",
    CrA: "Corona Australis",
    Com: "Coma Berenices",
    LMi: "Leo Minor",
    Lyn: "Lynx",
    Tri: "Triangulum",
    And: "Andromeda",
    Per: "Perseus",
    Cen: "Centaurus",
    Mic: "Microscopium",
    Sge: "Sagitta",
    Equ: "Equuleus",
    Del: "Delphinus",
    Vul: "Vulpecula",
    CrB: "Corona Borealis",
    Lyr: "Lyra",
    Cyg: "Cygnus",
    Lac: "Lacerta"
  },
  pl: {
    Sun: ["Sun", "core self"],
    Moon: ["Moon", "emotions"],
    Mercury: ["Mercury", "mind"],
    Venus: ["Venus", "love"],
    Mars: ["Mars", "drive"],
    Jupiter: ["Jupiter", "luck"],
    Saturn: ["Saturn", "discipline"],
    Uranus: ["Uranus", "rebellion"],
    Neptune: ["Neptune", "dreams"],
    Pluto: ["Pluto", "transformation"]
  },
  rd: {
    Ari: {
      st: ["head-first, before anyone else has finished thinking", "like the first domino", "at full volume, no warm-up"],
      do: ["Start the thing", "Take the stairs two at a time"],
      dont: ["Send the angry text", "Leave twelve projects at 40%"]
    },
    Tau: {
      st: ["slowly, thoroughly and with snacks", "with the patience of a glacier", "only on a full stomach"],
      do: ["Buy the good olive oil", "Take a long lunch"],
      dont: ["Let anyone rush you", "Skip dessert"]
    },
    Gem: {
      st: ["in two directions at once", "with a running commentary", "via three group chats at once"],
      do: ["Text back", "Learn one weird fact"],
      dont: ["Open a 47th tab", "Finish other people’s sentences"]
    },
    Cnc: {
      st: ["from inside a very cosy shell", "like it’s a family recipe", "with a very long memory"],
      do: ["Call your mum", "Make soup"],
      dont: ["Reread old messages at 2 a.m.", "Hide in your shell all week"]
    },
    Leo: {
      st: ["loudly, warmly and with an audience", "as if a camera were rolling", "with a big golden heart"],
      do: ["Wear the shiny thing", "Compliment someone out loud"],
      dont: ["Wait for applause", "Hog the aux cable"]
    },
    Vir: {
      st: ["with a checklist and a backup checklist", "with colour-coded precision", "after reading the manual, twice"],
      do: ["Clean one drawer", "Make the spreadsheet"],
      dont: ["Fix other people’s typos", "Re-plan the plan"]
    },
    Lib: {
      st: ["after weighing both sides, twice", "with impeccable manners", "only once everything is aesthetically aligned"],
      do: ["Pick the restaurant", "Buy flowers"],
      dont: ["Ask five people for their opinion", "Agree just to keep the peace"]
    },
    Sco: {
      st: ["intensely, in a very short time window", "with a poker face", "all in or not at all"],
      do: ["Say the honest thing", "Go deep on one topic"],
      dont: ["Keep score", "Check your ex’s profile"]
    },
    Oph: {
      st: ["off-script, like the thirteenth guest who brought the best gift", "with a healer’s hands and a rebel’s timing", "calmly, like a snake charmer"],
      do: ["Help someone who didn’t ask", "Break one small rule"],
      dont: ["Explain your sign at every party", "Try to fix everyone"]
    },
    Sgr: {
      st: ["aiming far, often at the centre of the galaxy", "with a backpack always half-packed", "optimistically, with arrows to spare"],
      do: ["Book the trip", "Find the Milky Way tonight"],
      dont: ["Promise what you can’t deliver", "Narrate the whole itinerary"]
    },
    Cap: {
      st: ["step by step, uphill, never skipping leg day", "like a long-term investment", "with a five-year plan"],
      do: ["Do the boring task first", "Buy good shoes"],
      dont: ["Schedule your feelings", "Answer work email on Sunday"]
    },
    Aqr: {
      st: ["in ways people will understand in about ten years", "on your own frequency", "for the good of humanity, mostly"],
      do: ["Share the weird idea", "Join a club"],
      dont: ["Explain it as if they’re behind", "Disappear for a week"]
    },
    Psc: {
      st: ["in watercolour, following the current", "by feel, not by map", "like a song you can’t stop humming"],
      do: ["Listen to an album start to finish", "Go for a swim"],
      dont: ["Ignore the alarm clock", "Absorb everyone’s mood"]
    }
  },
  os: {
    Cet: "like a whale: rarely, but enormously",
    Ori: "like a hunter with excellent posture",
    Sex: "precisely, with measuring instruments",
    Aur: "from the driver’s seat",
    Peg: "on wings, occasionally overshooting",
    Sct: "from behind a very good shield",
    Crv: "cleverly, like a crow with a plan",
    Crt: "from a cup that is always half full",
    Hya: "persistently; cut off one problem and two grow back",
    Ser: "smoothly, around every obstacle",
    Her: "as if it were one of twelve labours",
    Aql: "from great altitude",
    Boo: "steadily, herding everything toward the goal",
    CMi: "loyally, like a small dog"
  },
  lead: {
    Mercury: "You think and talk",
    Venus: "You love",
    Mars: "You go after what you want,",
    Jupiter: "You grow",
    Saturn: "You carry responsibility",
    Uranus: "You break rules",
    Neptune: "You daydream",
    Pluto: "You reinvent yourself"
  },
  gen: {
    do: "Look up tonight",
    dont: "Forget to look up"
  },
  phases: ["New Moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full Moon", "Waning gibbous", "Last quarter", "Waning crescent"],
  why: [["Precession", "Signs are counted from the March equinox, a convention fixed about two thousand years ago when the equinox Sun stood in Aries. Earth’s axis wobbles like a slowing top, one full circle every ~25 800 years, and that has carried the equinox about 30° along the zodiac into Pisces. The signs moved with the equinox; the stars stayed put."], ["Unequal constellations", "In 1930 the International Astronomical Union adopted official boundaries, drawn by Eugène Delporte, that tile the sky into 88 regions. Along the Sun’s path they vary a lot: Virgo spans about 44° of ecliptic, Scorpius under 7°. The Sun lingers in Virgo for about 45 days and crosses Scorpius in about a week."], ["Ophiuchus", "Between Scorpius and Sagittarius the Sun’s path crosses Ophiuchus, the Serpent-bearer, for about 18 days around 30 November to 18 December. The twelve-sign zodiac, inherited from Babylonian astronomy, needed twelve equal 30° steps to match the months, so a thirteenth never fit."], ["Off the band", "The Moon’s orbit is tilted about 5° to the ecliptic and Pluto’s about 17°, so the Moon regularly passes through Orion and Cetus, and Pluto strays much further. The sky map tags these with “off the zodiac”."]],
  how: ["Positions come from Astronomy Engine (Don Cross), an open-source library tested against NOVAS and JPL ephemerides to about an arcminute. Everything runs in your browser; nothing you enter leaves this page.", "For each object the app takes its apparent position as seen from your birthplace at that instant, then looks up the official constellation using Roman’s (1987) method: the position is precessed to epoch B1875, the epoch in which Delporte’s boundaries are drawn as lines of constant RA and Dec.", "“Astrology says” uses the conventional tropical zodiac: the geocentric ecliptic longitude of date, cut into twelve 30° signs from the equinox. The rising constellation is the constellation of the ecliptic point on the eastern horizon, the astronomical counterpart of the astrological ascendant. Birth time is converted to UTC with your browser’s historical time-zone database, daylight saving included."],
  dom: {
    Sun: "attention and energy",
    Moon: "mood and instincts",
    Mercury: "messages, plans and conversations",
    Venus: "love, taste and money",
    Mars: "drive and temper",
    Jupiter: "luck and growth",
    Saturn: "duties and limits"
  },
  aspn: ["meets", "is sextile", "squares", "trines", "opposes"],
  aspv: [d=>`In focus: ${d}.`, d=>`A small opening: ${d}. Take it.`, d=>`Friction: ${d}. Breathe before you reply.`, d=>`Flowing easily: ${d}.`, d=>`Pulled two ways: ${d}. Look for the middle.`],
  nat: {
    Sun: "your Sun",
    Moon: "your Moon",
    Asc: "your rising point"
  },
  pdom: {
    SunSun: "identity",
    MoonMoon: "emotional rhythm",
    SunMoon: "care and comfort",
    MoonSun: "care and comfort",
    VenusMars: "chemistry",
    MarsVenus: "chemistry",
    VenusVenus: "taste and affection",
    MercuryMercury: "how you talk"
  },
  pvibe: ["fused, same wavelength", "a friendly spark", "friction that keeps it interesting", "easy flow", "opposites attract"],
  verd: ["Written in the (actual) stars.", "Strong signal, very little noise.", "Interesting. Proceed with curiosity.", "Opposites, with homework."],
  dir8: ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"]
};

Object.assign(I18N.en.t, {
  // "in" phrases now arrive complete (preposition + glyph + name), e.g. "in ⛎ Ophiuchus"
  hSame: o => `Lucky you: the sky agrees. The Sun really was <span class="real">${o}</span>.`,
  hDiff: (o, r) => `You were told <span class="old">${o}</span>. The Sun was <span class="real">${r}</span>.`,
  dHead: (d, m) => `${d}. The Moon is ${m}.`,
  dSun: (c, i, n) => `The Sun is ${c}, day ${i} of ${n}.`,
  dMoonHi: (tm, a, dn, c) => `Highest at ${tm}, ${a}° above the ${dn ? 'northern' : 'southern'} horizon, ${c}.`,
  pHead: (dm, c, ts) => [`On ${dm} the Sun stood ${c}.`, `On ${dm} the Sun stands ${c}.`, `On ${dm} the Sun will stand ${c}.`][ts],
  share: (r, m, a) => `My real sky: Sun ${r}, Moon ${m}${a ? `, rising ${a}` : ''}.`,
  cRise: 'Rising',
  cRiseAt: x => `Rises around ${x}.`,
  inC: (s, n) => ['in', n],
  yBCE: n => `${n} BCE`, yCE: y => `${y} CE`,
  langL: 'Language',
  fPlaceHint: 'Start typing a town or city…', fSearching: 'Searching…', fNoRes: 'No places found',
  errPlace: 'Pick a place from the suggestions, or enter coordinates.',
  tabEvents: 'Sky events',
  exBtn: 'Save chart image', exTitle: 'My real birth sky',
  evPlT: 'Planets tonight', evPlSub: p => `Seen from ${p}. Times are for tonight's dark hours.`,
  evBest: (tm, dir, a) => `Best around ${tm}, ${a}° up in the ${dir}.`,
  evNot: 'Not visible tonight: too close to the Sun or below the horizon.',
  evEve: 'Evening sky', evMorn: 'Morning sky', evAll: 'Up most of the night',
  evEye: 'Naked eye', evBino: 'Binoculars needed', evScope: 'Telescope needed',
  evMag: m => `magnitude ${m}`, evFact: 'Another fact', evDyk: 'Did you know?',
  ecT: 'Eclipses', ecSub: 'The next eclipses you can see from your location.',
  ecName: (body, kind) => `${{ partial: 'Partial', annular: 'Annular', total: 'Total', penumbral: 'Penumbral' }[kind]} ${body === 'sun' ? 'solar' : 'lunar'} eclipse`,
  ecSol: (p, tm) => `Up to ${p}% of the Sun covered, maximum at ${tm}.`,
  ecLun: (tm, a) => `Maximum at ${tm}, with the Moon ${a}° above the horizon.`,
  ecIn: d => d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`,
  ecWarn: 'Never look at the Sun without certified eclipse glasses, even when it is mostly covered.',
  ecNone: 'No eclipse visible from here in the next three years.',
  ecBirthT: 'Your birth eclipse',
  ecBirth: (name, date, d) => d === 0 ? `There was an eclipse on the very day you were born: ${name}, ${date}.` : `The eclipse closest to your birth: ${name} on ${date}, ${Math.abs(d)} days ${d < 0 ? 'before' : 'after'} you were born.`,
  ecWhere: (lat, lon) => `Its path centred near ${lat}, ${lon}.`,
  enT: 'Close encounters', enSub: 'When the Moon, the Sun or a planet passes a deep-sky treasure.',
  enBirthT: 'At your birth', enNextT: 'Coming up in the next 60 days',
  enNone: 'No close encounters at your birth: the sky kept a polite distance.', enNoneSoon: 'Nothing passes close in the next 60 days.',
  enOcc: (b, o) => `${b} covers ${o}`, enNear: (b, o, d) => `${b} passes ${d}° from ${o}`, enTow: (b, o, d) => `${b} points towards ${o}, ${d}° away`,
  enMeans: 'For you', enImg: 'Image', enChart: 'Sky chart', enOn: d => `on ${d}`,
  pgLink: 'Constellation guides', pgLinkSub: 'Real dates, facts and the horoscope for all 13 constellations on the Sun’s path.',
  pgTitle: n => `${n}: real Sun dates, facts and horoscope`,
  pgDesc: (n, a, b) => `The Sun is really in ${n} from ${a} to ${b}. Real dates from IAU boundaries, myths, stars, deep-sky objects and a recalculated horoscope.`,
  pgDates: y => `When the Sun is really here (${y})`, pgSign: 'Horoscope sign dates',
  pgNoSign: 'Not in the horoscope at all: the twelve-sign zodiac skips it.',
  pgWidth: (w, d) => `${w}° of the Sun’s path, about ${d} days.`, pgArea: a => `${a} square degrees of sky`,
  pgStars: 'Brightest stars', pgObjs: 'Worth a look', pgMyth: 'The story', pgFact: 'A real fact',
  pgHoro: 'The horoscope', pgSunL: 'Sun here', pgMoonL: 'Moon here', pgRiseL: 'Rising here', pgStyle: 'Planets here act',
  pgCta: 'Find your real sign', pgOthers: 'The other constellations', pgHome: 'Calculator'
});

const EN_MYTH = {
  Ari: 'The golden-fleeced ram that carried Phrixus to safety across the sea. Its fleece became the prize Jason and the Argonauts sailed to find.',
  Tau: 'Zeus in disguise as a white bull, carrying the princess Europa across the sea to Crete. Only the front half of the bull is drawn in the sky.',
  Gem: 'The twins Castor and Pollux. When mortal Castor died, immortal Pollux asked to share his immortality, so the brothers alternate between the underworld and Olympus.',
  Cnc: 'The crab Hera sent to distract Heracles while he fought the Hydra. He crushed it underfoot, and Hera placed it among the stars for its loyalty.',
  Leo: 'The Nemean lion, whose hide no weapon could pierce. Heracles strangled it as his first labour and wore its skin as armour ever after.',
  Vir: 'A harvest goddess, often Astraea or Persephone, holding an ear of wheat. The name of her brightest star, Spica, means exactly that: ear of grain.',
  Lib: 'The only zodiac figure that is an object rather than a creature: the scales of justice, held by Astraea next door in Virgo. Its stars were once the Scorpion’s claws.',
  Sco: 'The scorpion that killed the great hunter Orion. The gods placed the two on opposite sides of the sky, so Orion sets as Scorpius rises.',
  Oph: 'Asclepius, a healer so skilled he could bring back the dead. Zeus struck him down to keep mortals mortal, then set him in the sky holding a serpent, still a symbol of medicine.',
  Sgr: 'A centaur archer, often Crotus, the inventor of archery, aiming at the heart of the Scorpion. For astronomers, his arrow points at the centre of our galaxy.',
  Cap: 'A sea-goat, half goat and half fish, inherited from Babylonian sky lore. The Greeks told of Pan leaping into the Nile and turning half fish to escape the monster Typhon.',
  Aqr: 'Ganymede, the Trojan youth Zeus carried to Olympus to pour drinks for the gods. In the sky he tips a jar of water that streams towards the Southern Fish.',
  Psc: 'Aphrodite and her son Eros, who turned into fish and tied themselves together with a cord so they would not lose each other while fleeing Typhon.'
};
for (const s in EN_MYTH) I18N.en.con[s].myth = EN_MYTH[s];

I18N.en.facts = {
  Mercury: ['A year on Mercury lasts 88 Earth days, but one sunrise-to-sunrise day lasts 176.', 'Temperatures swing from about 430 °C in the day to −180 °C at night.', 'It has no moons and almost no atmosphere.', 'Its iron core reaches out to about 85% of the planet’s radius.', 'It is the closest planet to the Sun but not the hottest: Venus is.', 'Craters near its poles that never see sunlight hold water ice.', 'The slow drift of its orbit was one of the first confirmations of Einstein’s general relativity.', 'It is a little bigger than our Moon and smaller than Jupiter’s moon Ganymede.', 'It never strays more than about 28° from the Sun, so look for it low in twilight.', 'NASA’s MESSENGER orbited it from 2011 to 2015; ESA and JAXA’s BepiColombo is the next visitor.'],
  Venus: ['A day on Venus (243 Earth days) is longer than its year (225 days).', 'It spins backwards, so the Sun rises in the west there.', 'Its surface is about 465 °C, hot enough to melt lead.', 'Surface pressure is about 92 times Earth’s, like being 900 m under the sea.', 'Its clouds are made of droplets of sulfuric acid.', 'After the Moon, it is the brightest natural object in the night sky.', 'It is almost Earth’s twin in size, at 95% of our diameter.', 'It shows phases like the Moon; Galileo’s sighting of them backed the Sun-centred model.', 'The Soviet lander Venera 13 survived 127 minutes on its surface in 1982.', 'It has no moons and no global magnetic field.'],
  Mars: ['Olympus Mons rises about 22 km, roughly two and a half times the height of Everest.', 'The canyon Valles Marineris is about 4,000 km long.', 'Its red colour comes from iron oxide, rust, in the dust.', 'A Martian day lasts about 24 hours and 40 minutes.', 'Its two small moons, Phobos and Deimos, may be captured asteroids or debris from an impact.', 'Phobos is slowly spiralling inwards and will break apart within tens of millions of years.', 'Dust storms can cover the whole planet for weeks.', 'Its gravity is about 38% of Earth’s.', 'Water ice lies in its polar caps and beneath the surface.', 'Every 26 months Earth overtakes Mars and it shines at its brightest.'],
  Jupiter: ['It is more than twice as massive as all the other planets combined.', 'The Great Red Spot is a storm wider than Earth, watched since at least the 1830s.', 'A day lasts under 10 hours, the shortest of any planet.', 'Its four largest moons were discovered by Galileo in 1610.', 'Ganymede is the largest moon in the Solar System, bigger than Mercury.', 'Io is the most volcanically active world known.', 'Europa hides a salty ocean under its icy crust.', 'It has faint rings, discovered by Voyager 1 in 1979.', 'Its magnetic field is the strongest of any planet.', 'Sunlight takes about 43 minutes to reach it.'],
  Saturn: ['It is less dense than water: it would float in a big enough bathtub.', 'Its rings span more than 270,000 km but are mostly only about 10 m thick.', 'The rings are made mostly of water ice.', 'A hexagon-shaped jet stream circles its north pole.', 'Its moon Titan has a thick atmosphere and lakes of liquid methane.', 'Its moon Enceladus sprays water into space from a hidden ocean.', 'It has more known moons than any other planet.', 'Winds near its equator reach about 1,800 km/h.', 'Galileo saw the rings in 1610 but thought they were “ears”; Huygens explained them decades later.', 'Every 13 to 15 years the rings turn edge-on to us and almost vanish.'],
  Uranus: ['It is tipped 98° on its side, so it rolls around the Sun.', 'Each pole gets about 42 years of sunlight, then 42 years of darkness.', 'It was the first planet discovered with a telescope, by William Herschel in 1781.', 'Herschel wanted to call it “George’s Star” after King George III.', 'Its blue-green colour comes from methane absorbing red light.', 'It has the coldest planetary atmosphere, down to about −224 °C.', 'Its moons are named after characters from Shakespeare and Alexander Pope.', 'Its 13 known rings were found in 1977 when they blocked the light of a star.', 'Only one spacecraft has visited: Voyager 2, in 1986.', 'At about magnitude 5.7 it is just visible to the naked eye under very dark skies.'],
  Neptune: ['It was found with mathematics first: predicted by Le Verrier and spotted by Galle in 1846.', 'Galileo probably saw it in 1612 and noted it as a star.', 'It has the fastest winds in the Solar System, over 2,000 km/h.', 'One Neptunian year lasts about 165 Earth years.', 'Its largest moon, Triton, orbits backwards and was probably captured from the Kuiper Belt.', 'Triton has geysers of nitrogen.', 'Only Voyager 2 has visited it, in 1989.', 'It gives off about 2.6 times more energy than it receives from the Sun.', 'Sunlight takes about four hours to reach it.', 'It is too faint for the naked eye; you need binoculars or a telescope.']
};

I18N.en.dso = {
  pleiades: { n: 'The Pleiades (M45)', ty: 'Open star cluster · 444 light-years', f: ['One of the nearest star clusters, born about 100 million years ago.', 'Most people see six stars; dark skies reveal more than a dozen. In Japan it is called Subaru.'], hs: 'You draw a crowd: a planet here lights up your social circle and your knack for bringing people together.' },
  hyades: { n: 'The Hyades & Aldebaran', ty: 'Open star cluster · 153 light-years', f: ['The closest open cluster to Earth, shaping the V of the Bull’s face.', 'Aldebaran is not a member: it sits in front, at less than half the distance.'], hs: 'You belong to your crowd and still stand out from it.' },
  crab: { n: 'Crab Nebula (M1)', ty: 'Supernova remnant · 6,500 light-years', f: ['The debris of a star whose explosion Chinese astronomers recorded in 1054.', 'At its heart a pulsar spins 30 times a second.'], hs: 'Transformation after a big bang: you rebuild faster and brighter than anyone expects.' },
  m35: { n: 'M35', ty: 'Open star cluster · 2,800 light-years', f: ['A rich cluster of hundreds of stars at the feet of Gemini.', 'In the same telescope view sits NGC 2158, a far older and more distant cluster.'], hs: 'You see the detail and the big picture in the same glance.' },
  beehive: { n: 'Beehive Cluster (M44)', ty: 'Open star cluster · 577 light-years', f: ['A misty patch to the naked eye; Galileo’s telescope split it into about 40 stars.', 'Planets have been found orbiting several of its stars.'], hs: 'Busy, productive, sweet: a planet here turns your energy into teamwork.' },
  regulus: { n: 'Regulus', ty: 'Star · 79 light-years', f: ['“The little king” spins so fast it bulges at the equator.', 'It sits almost on the ecliptic, so the Moon and planets often pass it.'], hs: 'A royal touch: leadership comes naturally when this star is lit up.' },
  leo1: { n: 'Leo I Group (M95, M96, M105)', ty: 'Galaxy group · 35 million light-years', f: ['Three bright galaxies within a few degrees of each other under the Lion’s belly.', 'A giant ring of hydrogen gas, the Leo Ring, loops around part of the group.'], hs: 'Strength in numbers: your best ideas grow when you share them with a small, trusted group.' },
  leotrio: { n: 'Leo Triplet', ty: 'Interacting galaxies · 35 million light-years', f: ['M65, M66 and NGC 3628 tug on each other with gravity.', 'NGC 3628, the “Hamburger Galaxy”, trails a tidal tail pulled out by the encounter.'], hs: 'You thrive on lively friendships and a bit of friendly rivalry.' },
  virgo: { n: 'Virgo Cluster & M87', ty: 'Galaxy cluster · 54 million light-years', f: ['More than a thousand galaxies, the heart of our Local Supercluster.', 'The black hole in M87 was the first ever imaged, by the Event Horizon Telescope in 2019.'], hs: 'You look deep: you sense the larger structure behind everyday chaos.' },
  sombrero: { n: 'Sombrero Galaxy (M104)', ty: 'Spiral galaxy · 30 million light-years', f: ['Seen almost edge-on, its dust lane looks like the brim of a hat.', 'Its central black hole weighs about a billion Suns.'], hs: 'Style with substance: a calm, elegant surface that hides real depth.' },
  spica: { n: 'Spica', ty: 'Double star · 250 light-years', f: ['Two hot stars circle each other every four days, so close that both are egg-shaped.', 'Hipparchus discovered precession partly by comparing Spica’s position with older records.'], hs: 'Harvest time: effort you planted earlier is ready to pay off.' },
  antares: { n: 'Antares & the Rho Ophiuchi clouds', ty: 'Red supergiant · 550 light-years', f: ['Put in place of the Sun, Antares would swallow the orbit of Mars.', 'Next to it, the Rho Ophiuchi clouds are one of the closest star nurseries, about 400 light-years away.'], hs: 'Big heart, big feelings: intensity becomes your fuel instead of your storm.' },
  lagoon: { n: 'Lagoon Nebula (M8)', ty: 'Star-forming nebula · about 5,000 light-years', f: ['A glowing cloud of hydrogen where new stars are being born right now.', 'From dark sites it is visible to the naked eye as a faint grey patch.'], hs: 'Creative incubation: something new is forming; give it space before you show it.' },
  trifid: { n: 'Trifid Nebula (M20)', ty: 'Nebula · about 5,000 light-years', f: ['Three kinds of nebula in one: glowing, reflecting and dark.', 'Dark lanes of dust split it into three lobes, hence the name.'], hs: 'Many sides of you: fiery, gentle and mysterious in the same day.' },
  gc: { n: 'Galactic Centre (Sgr A*)', ty: 'Supermassive black hole · 26,000 light-years', f: ['A black hole of about four million Suns sits at the centre of the Milky Way.', 'Stars orbiting it revealed its mass, work that won the 2020 Nobel Prize in Physics.'], hs: 'Gravity: people orbit you; use that pull wisely.' },
  m22: { n: 'M22', ty: 'Globular cluster · 10,600 light-years', f: ['One of the first globular clusters ever discovered, in 1665.', 'It even contains a planetary nebula, a rarity in a globular cluster.'], hs: 'Old wisdom: ask someone older; their answer will be better than you expect.' },
  saturnneb: { n: 'Saturn Nebula (NGC 7009)', ty: 'Planetary nebula', f: ['The glowing shell of a dying Sun-like star, named for its ring-like shape.', 'William Herschel discovered it in 1782.'], hs: 'Graceful endings: letting something old go makes room for your next chapter.' },
  helix: { n: 'Helix Nebula (NGC 7293)', ty: 'Planetary nebula · 700 light-years', f: ['One of the closest planetary nebulae, nicknamed the “Eye of God”.', 'Its main ring is about two light-years across.'], hs: 'Being seen: someone is paying more attention to you than you think.' },
  phantom: { n: 'Phantom Galaxy (M74)', ty: 'Spiral galaxy · 32 million light-years', f: ['An almost perfectly face-on “grand design” spiral.', 'It is famously faint for its size, hence the name.'], hs: 'Quiet presence: your influence works best behind the scenes.' }
};
Object.assign(I18N.en.t, {
  stWas: 'The Sun was',
  card: ['N', 'E', 'S', 'W'],
  mapQ: ['planetarium', 'observatory', 'astronomy club'],
  mLabel: (a, b, pa, pb, name) => `Your ${a} and ${name ? name + '’s' : 'their'} ${b}`
});

Object.assign(I18N.en.t, {
  cRise: 'Rising constellation', riseLbl: 'Rising', riseSub: 'your true ascendant',
  riseExp: 'The constellation on the eastern horizon, along the Sun’s path, at the moment you were born: the real-sky version of the astrological ascendant.',
  fRemember: 'Remember my details on this device', fNew: 'New chart',
  fCoordHint: 'Use decimal degrees. North and east are positive, south and west negative. Example: Đakovo 45.31, 18.41 · New York 40.71, −74.01. You can paste both numbers into the first box.',
  tabEvents: 'Sky tonight', genT: 'Planets of your generation', genSub: 'These planets move slowly, so most people born in the same period share their positions.', exT1: 'Tropical sign (classical horoscope)', exD1: 'Twelve equal 30° slices, counted from the March equinox. A calendar, not the sky.',
  exT2: 'Constellation (real horoscope)', lgOld: 'Tropical signs, equal 30° (classical horoscope)', lgReal: 'IAU constellations, true widths (real horoscope)', domePlay: '▶ Play the sky', domePause: '❚❚ Pause', exD2: 'The actual stars behind the Sun: thirteen regions of different widths, with official IAU boundaries.',
  readT: 'How to read the chart',
  readL: ['Outer ring: the 12 tropical signs, each exactly 30°.', 'Inner ring: the 13 real constellations, each as wide as it really is.', 'Coloured segment: the constellation the Sun was in when you were born.', 'Shaded lower half: the sky below the horizon when you were born. The orange dot on the left is east, where your rising constellation was coming up. Both appear only if you enter a birth time.', 'Circles: the Sun, Moon and planets at their true positions. Tap or hover for details. The year is in the middle.']
});
// Daily horoscope banks. A leading '+' marks a high-energy line, '-' a low-energy line; the generator never mixes the two.
I18N.en.hz = {
  moonIn: (s, name) => `in ${name}`,
  rel: (moonIn, s) => {
    const n = ['', 'one constellation', 'two constellations', 'three constellations', 'four constellations', 'five constellations'];
    if (s === 0) return `The Moon is ${moonIn} today, the same constellation your Sun was in.`;
    if (s === 6 || s === 7) return `The Moon is ${moonIn} today, on the far side of the sky from your Sun.`;
    return s < 6 ? `The Moon is ${moonIn} today, ${n[s]} ahead of your Sun.` : `The Moon is ${moonIn} today, ${n[13 - s]} behind your Sun.`;
  },
  lead: (P, k, np, short) => {
    const pt = { Sun: 'Sun', Moon: 'Moon', Asc: 'rising point' }[np], dn = '';
    return [`${P} is passing over your ${pt}${dn}`, `${P} gives your ${pt} a gentle nudge${dn}`, `${P} is creating tension with your ${pt}${dn}`, `${P} is working smoothly with your ${pt}${dn}`, `${P} stands opposite your ${pt}${dn}`][k] + (short ? '' : '.');
  },
  aspName: ['conjunction', 'sextile', 'square', 'trine', 'opposition'],
  zone: [
    ['The energy is on your side; today is about you and your plans.', 'You feel more like yourself than usual, so show it.', 'The right moment to put yourself first.', 'New beginnings have extra strength today.', 'Your presence is felt today.'],
    ['The focus is on money, things and comfort.', 'The right moment to sort your finances or treat yourself to something small.', '-Your body wants some calm and good food.', 'Think about what is really worth it, in money and in time.', 'A small purchase could bring you a lot of joy.'],
    ['A day for messages, calls and short trips.', 'Conversations with people around you are worth it today.', 'Curiosity leads, so learn something new.', 'Someone from work or the neighbourhood could make you laugh.', 'A short walk clears your head today.'],
    ['Home and family want your attention.', '-The right moment to tidy up or spend a quiet evening in.', 'Get in touch with someone in your family.', 'Roots and memories matter more than usual today.', 'Make your space a little cosier.'],
    ['+A day for fun, play and creativity.', '+Flirting and socialising come easily today.', '+Do something just because it is fun.', 'A creative idea is asking to be tried today.', '+Go out and laugh; it counts as productive today.'],
    ['The focus is on work, routine and health.', 'The right moment to clear your to-do list.', 'A little order today brings a lot of calm.', 'Small habits do big things today.', 'Look after your body: water, food, movement.'],
    ['Today belongs to other people: partners, friends and colleagues.', 'Relationships are in focus, so listen more than you talk.', 'Someone close needs your attention.', 'Working together gets you further than going solo today.', 'What other people mirror back to you today says a lot about you.'],
    ['A day for deeper conversations and shared money.', 'Things below the surface come to light.', 'The right moment to let go of something that holds you back.', 'An honest talk today could change a relationship for the better.', 'Check shared bills and obligations.'],
    ['Your view reaches far: travel, learning, the big picture.', 'The right moment to plan a trip or sign up for a course.', 'An idea from an unexpected source is worth gold today.', 'Read something that widens your view.', 'A talk with someone from another culture enriches you today.'],
    ['Career and reputation are in focus.', 'The right moment to show yourself to the people who decide.', 'Work on a long-term goal, even with a small step.', 'Your effort at work is more visible than usual today.', 'Think about where you want to be a year from now.'],
    ['+Friends and groups bring good energy.', '+The right moment to meet up or work on a shared project.', 'The whole group might like your idea.', 'Get in touch with someone you have not seen in a while.', 'Shared wishes come true more easily today.'],
    ['-A day for rest, retreat and dreams.', '-You need some time alone to recharge.', '-Your intuition is strong; write down your dreams.', '-Quiet and slow is the right pace today.', '-The right moment for meditation, a walk or an early night.'],
    ['A cycle is coming to an end, so finish what is still open.', '-Slowing down is smart today, not lazy.', 'Prepare the ground for a fresh start.', 'Tidy up, write off and close old topics.', '-Give yourself time before starting something new.']
  ],
  tr: {
    Sun: {
      conj: ['+The spotlight is on you today, like it or not.', '+You have more energy than usual; spend it on something of your own.', 'The right moment to say what you want, clearly and out loud.', 'A day to be who you are, without apologising.', '+People notice you more easily today, so use it.', 'Your goals have the wind at their back today.'],
      good: ['Things move your way without much pushing.', 'People notice what you do well more easily today.', 'Your confidence is high; use it on something you have been putting off.', 'Being yourself comes easily, and people like it.', 'A small win today could lift your whole week.', 'A good time to show someone what you are working on.'],
      hard: ['You may clash with someone’s ego, or your own.', '-You tire faster than usual, so do not spend yourself on other people’s drama.', 'What you want and what is expected of you do not match today. Pick one.', 'You do not have to prove you are right to everyone today.', '-If everything feels slow, do not force it.', 'Someone may question your plan; listen, then decide.']
    },
    Moon: {
      conj: ['Feelings are close to the surface today, and that is fine.', 'Your intuition is sharp, so trust your first impression.', '-You need some warmth and familiarity, so give yourself that.', 'Today it is easier to feel what you really need.', 'Your mood depends a lot on the people around you today, so choose your company.', '-An evening at home sounds better than usual today.'],
      good: ['Your mood is calm and you get along easily with people.', 'The right moment for a talk with someone close.', 'Small things easily make the day better.', 'Understanding others comes easily today, so show it.', 'You feel at home in your own skin today.', 'Someone may surprise you in a nice way today.'],
      hard: ['Your mood may jump around, so do not make big decisions in a hurry.', 'Little things irritate you more easily than usual.', 'If something bothers you, say it calmly instead of stewing.', '-You need more rest today than you think.', 'Do not take other people’s moods to heart.', 'Emotions are loud, but you do not have to obey every one.']
    },
    Mercury: {
      conj: ['Your mind is quick: write ideas down before they escape.', 'The right moment for an important message, call or agreement.', 'Lots of talk and information, so pick out what matters.', 'You will find the right words easily today.', 'Your curiosity is strong; ask what you want to know.', 'A good moment to study or read something new.'],
      good: ['Your words land in the right place today.', 'Studying, planning and paperwork come easily.', 'One conversation could settle something that has been hanging for a while.', 'Negotiations and agreements go smoothly today.', 'People easily follow your explanations today.', 'A small idea from a conversation could grow into something bigger.'],
      hard: ['Read your message twice before you send it.', 'It is easy to misunderstand or be misunderstood today.', 'Do not sign anything without checking, and do not argue over chat.', 'Double-check times and addresses; small mistakes are lurking.', 'If an argument goes in circles, stop and pick it up tomorrow.', 'Tech may act up, so save what you are working on.']
    },
    Venus: {
      conj: ['+Your charm peaks today and someone will notice.', '+The right day for something lovely: friends, music, good food.', '+You attract people without trying, so say yes to the invitation.', 'Beauty in small things is easy to see today.', 'A good moment to tell someone what they mean to you.', 'Your taste is especially good today; trust it.'],
      good: ['Relationships run smoothly, so it is a good moment for a date or making up.', 'Your taste is spot on today, in things and in people.', 'A small kind gesture is worth more than usual today.', 'A compliment you give today will come back to you.', 'Money and pleasure are in balance today.', 'Someone wants to do something nice for you today; let them.'],
      hard: ['Watch out for impulse buys; your wallet will thank you.', 'A little jealousy or a misunderstanding may come up in a relationship.', 'Do not expect others to guess what you want; say it.', 'Do not measure love by small things today; everyone has off days.', 'The wish for comfort could pull you away from your duties.', 'If you feel ignored, ask before you assume.']
    },
    Mars: {
      conj: ['+You have energy for three; aim it before it aims you.', '+The right day for training, moving furniture or a hard task.', '+The courage is there, so use it for the first step.', '+You get moving easily today; just watch your pace.', 'Your patience is shorter than usual, so pick your battles.', '+Something you have put off for ages could be done in one go today.'],
      good: ['+Whatever you start today has good momentum.', '+You can break through resistance that has held you back.', '+A good moment for sport and anything that needs decisiveness.', 'Your decisiveness gives other people confidence today.', '+Your body is in good shape today; use it.', 'You finish what you start easily today.'],
      hard: ['Your fuse is short, so count to ten before you reply.', 'Do not rush, in traffic or in arguments.', 'Turn anger into movement, not into a message.', 'Watch out for injuries during sport and warm up well.', 'Someone may challenge you; you do not have to accept.', 'Impatience costs more than it gains today.']
    },
    Jupiter: {
      conj: ['Opportunities show up on their own today, so say yes.', 'Optimism peaks; dream big, but write down a plan.', 'A good moment to learn something new or plan a trip.', 'Doors that were closed could open a crack.', 'The feeling that things can get better is justified today.', 'A big plan gets a solid foundation today.', 'Someone more experienced could open a door for you.', 'Believing in yourself opens new options today.', 'A good period to think about where to go next.', 'You see the big picture more easily today, and it looks good.'],
      good: ['Luck gives you a small push today.', 'Someone may offer help or bring good news.', 'Generosity comes back to you with interest today.', 'Whatever you start in this period grows easily.', 'A good moment to ask for a raise, a chance or a recommendation.', 'People are more willing to say yes to your ideas today.', 'A small investment in yourself pays off now.', 'Your optimism is contagious today.', 'A trip or a course could give you more than you expect.', 'You find allies easily today.'],
      hard: ['Be careful not to promise more than you can deliver.', 'It is easy to overdo it, with food, money or plans.', 'Good idea, too big a bite; split it into smaller steps.', 'Do not buy something just because it is on sale.', 'Too much confidence could hide the details today.', 'Do not say yes to everything; pick what you really want.', 'Optimism is good, but check the numbers.', 'If something sounds too good, ask twice.', 'Big plans need small, boring work too.', 'Make sure other people’s expectations do not outgrow what you can do.']
    },
    Saturn: {
      conj: ['A day for serious matters and long-term decisions.', 'Responsibility feels heavier than usual, but you are building something that lasts.', 'Structure helps today; make a schedule and stick to it.', 'This period asks for patience, but rewards persistence.', 'Boundaries you set now will protect you for a long time.', 'Time to clear up what you keep putting off.', 'Results come slowly, but they stay.', '-Less is more today; focus on one thing.', 'A serious talk today could clear a lot up.', 'Set yourself one clear goal for this month.'],
      good: ['Patience pays off today: slow steps, solid foundations.', 'A good moment to sort out obligations and deadlines.', 'Someone more experienced may give you useful advice.', 'The effort you put in now will show later.', 'Discipline comes more easily than usual today.', 'Agreements you make today will hold.', 'A good period for saving and planning.', 'People value your reliability today.', 'An old obligation could finally be closed.', 'Calm and steady gets you far today.'],
      hard: ['Obstacles are slow today, but not permanent.', 'The feeling that everything is harder will pass, so do not give up.', 'Do not take on other people’s duties just because nobody else will.', 'Deadlines press; start with the most important thing.', '-Do not be too hard on yourself; rest is part of the work.', 'Criticism may sting today, but there is truth in it.', 'If something is late, it is not necessarily your fault.', 'The rules are not on your side today, so be patient.', 'A decision you keep postponing will not get easier with waiting.', 'Stubbornness only slows things down today.']
    }
  },
  phase: { 0: 'It is a new Moon, a good moment for a fresh start or a new habit.', 4: 'It is a full Moon: things come to the surface and energy runs high.' },
  quiet: ['No strong planetary influences on your chart today, so the day is yours to shape.', '-The sky pushes nothing on you today; time for routine and rest.', 'A quiet day without strong influences, so use it for what you love.', 'The planets leave you a free hand today.', 'With no big influences today, it all depends on you.'],
  todayBody: { Sun: 'The Sun', Moon: 'The Moon' }
};
Object.assign(I18N.en.t, {
  profT: n => `Your profile: ${n}`, strT: 'Strengths', wkT: 'Watch out for', loveT: 'Love', workT: 'Work',
  needTime: 'For a more detailed horoscope, add your birth time. Without it we can’t find your rising constellation, and the Moon could be off by up to one constellation.'
});
I18N.en.life = {
  Ari: { p: 'Aries is the starter of the sky. You move first and think on the way, and your enthusiasm gets other people moving too. You like challenges, quick results and honest answers. Waiting is your least favourite activity.', s: ['courage', 'initiative', 'honesty'], w: ['impatience', 'a quick temper', 'unfinished projects'], l: 'You fall fast and show it openly. You need someone who keeps up and does not play games.', k: 'You are at your best when something needs to get started. New projects, sales and sport suit you, and so does anything with a clear beginning.' },
  Tau: { p: 'Taurus is steady and sensual. You build slowly and keep what you build. Comfort, good food, beauty and reliability matter to you, and people trust you because you do not change your mind every week.', s: ['patience', 'loyalty', 'practical sense'], w: ['stubbornness', 'resisting change', 'possessiveness'], l: 'You are slow to start and loyal for good. You show love with care, presence and small comforts.', k: 'You have a good hand for money, materials and long projects, so finance, crafts, food and design all come easily.' },
  Gem: { p: 'Gemini is curious and quick. You collect ideas, people and facts, and connect them faster than most. Boredom is your enemy, conversation your fuel, and you can see both sides of almost anything.', s: ['curiosity', 'wit', 'adaptability'], w: ['restlessness', 'scattered focus', 'indecision'], l: 'You need a partner who is also a friend and a good conversation. The spark in the mind comes first.', k: 'You need work with plenty of conversation and change. Media, teaching and sales hold your attention longer than routine does.' },
  Cnc: { p: 'Cancer is the protector. You sense the mood before anyone speaks and you remember everything. Home, family and your people come first, and behind the shell there is a lot of tenderness.', s: ['empathy', 'loyalty', 'care'], w: ['changing moods', 'holding grudges', 'hiding in your shell'], l: 'Once you feel safe, you give yourself fully. You need warmth, reliability and a real home.', k: 'You do well where people are cared for or memories are kept: in health, education, hospitality or history.' },
  Leo: { p: 'Leo is warm and big-hearted. You light up a room and like it when the room notices. Pride, generosity and loyalty run in your blood; you lead naturally and protect your people fiercely.', s: ['generosity', 'confidence', 'warmth'], w: ['pride', 'needing attention', 'stubbornness'], l: 'Romance and generosity come naturally. You want admiration and give it back in full.', k: 'A visible role suits you, whether you lead a team, perform, teach or set the creative direction.' },
  Vir: { p: 'Virgo is the analyst. You notice details others miss and like things done properly. You help gladly, do not show off and work precisely, and you show love by fixing, improving and caring.', s: ['precision', 'helpfulness', 'reliability'], w: ['perfectionism', 'worry', 'self-criticism'], l: 'You show love through acts, not speeches. You need someone who notices the small things you do.', k: 'People value you where accuracy matters. Science, health, editing and analysis all need your careful eye.' },
  Lib: { p: 'Libra is the diplomat. You see every side, value fairness and beauty, and know how to put people at ease. Harmony matters to you, sometimes more than getting your own way.', s: ['fairness', 'charm', 'a sense of beauty'], w: ['indecision', 'avoiding conflict', 'people-pleasing'], l: 'Partnership is central for you. You want equality, elegance and mutual respect.', k: 'You can reconcile different wishes and still care how things look. That helps in law, design, mediation and client work.' },
  Sco: { p: 'Scorpius is intense and focused. You go deep or not at all, see through pretence and keep your own secrets well. Your loyalty runs to the end, and after every crisis you transform instead of breaking.', s: ['depth', 'determination', 'loyalty'], w: ['jealousy', 'secrecy', 'all-or-nothing thinking'], l: 'You love totally and passionately. Trust comes above everything, and you never forget a betrayal.', k: 'You are drawn to what others miss. Investigation, psychology, medicine and finance offer enough depth, and you stay steady in a crisis.' },
  Oph: { p: 'Ophiuchus is the healer and the outsider. Astrology’s zodiac left this constellation out, and you often feel a little outside the usual boxes too. You are drawn to knowledge, to fixing what is broken and to breaking rules that make no sense.', s: ['a healing instinct', 'curiosity', 'independence'], w: ['restlessness', 'secrecy', 'trying to fix everyone around you'], l: 'You look for someone who accepts all your sides. You protect fiercely and expect honesty.', k: 'You like finding out what is broken and how to mend it, which makes medicine, science, therapy and research a natural fit.' },
  Sgr: { p: 'Sagittarius is the explorer. You aim far, literally at the centre of the galaxy, and you love freedom, travel and big ideas. Your honesty can be blunt, and your optimism keeps other people going.', s: ['optimism', 'honesty', 'a love of learning'], w: ['restlessness', 'bluntness', 'promising too much'], l: 'You need freedom and a partner who is also a fellow adventurer.', k: 'Your work has to leave you room to grow. Travel, teaching, publishing and science give you the breadth you look for.' },
  Cap: { p: 'Capricornus is the climber. You set distant goals and reach them step by step, with a dry sense of humour along the way. Responsibility and ambition are strong in you; you earn trust slowly and keep it.', s: ['discipline', 'responsibility', 'endurance'], w: ['workaholism', 'pessimism', 'coldness under stress'], l: 'You take commitment seriously. You show love with stability and long-term plans.', k: 'You patiently build things that take years. Management, engineering and law reward that persistence.' },
  Aqr: { p: 'Aquarius is the original. You think ahead of your time, care about fairness for everyone and guard your independence. You get on well with many people but open up to few.', s: ['originality', 'idealism', 'independence'], w: ['emotional distance', 'stubbornness', 'rebelling for its own sake'], l: 'For you, love usually starts as friendship. You need space, honesty and a partner who is not bothered by your independence.', k: 'You care about what is coming next and what helps many people. Technology, science and activism suit you well.' },
  Psc: { p: 'Pisces is the dreamer. You feel what others feel, live half in your imagination and find meaning in music, art and small kindnesses. Tenderness and intuition are your strengths, and you adapt to almost any current.', s: ['empathy', 'imagination', 'intuition'], w: ['escaping reality', 'weak boundaries', 'absorbing other people’s moods'], l: 'You love romantically and without holding back. You need tenderness and someone who protects your sensitivity.', k: 'You give the most where imagination meets care for others: in art, music, healing or social work.' }
};

// Full sentences instead of assembled fragments. Lists follow ZOD order: Ari … Psc, Ophiuchus after Scorpius.
Object.assign(I18N.en.t, {
  dSun: (c, i, n) => `The Sun is ${c}: day ${i} of the ${n} it spends there.`,
  hSame: o => `The sky agrees with your horoscope: the Sun really was <span class="real">${o}</span>.`,
  hDiff: (o, r) => `Your horoscope says <span class="old">${o}</span>. The Sun was actually <span class="real">${r}</span>.`,
  cHead: c => `Where to find ${c} tonight`, cHide: c => `${c} can’t be seen tonight.`,
  cNear: 'It is up in the daytime, too close to the Sun to see.',
  cPlug: c => `Clouds, city lights or the wrong season? Your nearest planetarium, observatory or astronomy club will happily show you ${c}.`,
  dQuiet: 'No planet makes a close angle with your Sun, Moon or rising point today.',
  dNote: 'A transit is the angle between a planet today and your Sun, Moon or rising point at birth.',
  sDay: 'Daytime. The stars are in place, but sunlight hides them.',
  noon: 'birth time unknown, calculated for noon',
  moonUnc: 'Without a birth time, the Moon could be up to about 7° away from this position.',
  riseExp: 'This constellation was rising on the eastern horizon when you were born.',
  core: 'Your Sun', moonL: 'Your Moon', riseL: 'First impression',
  mTitle: 'How you match under the real sky', mEmpty: 'Enter someone’s birth details to compare your skies.',
  mNone: 'Your planets make no close angles. There is no built-in friction and no ready-made roles, so this one is up to you.',
  mHow: 'The percentage comes from the angles between your Suns, Moons, Mercuries, Venuses and Marses, plus how your two Sun constellations get along. It is for fun and says nothing about a real relationship.',
  mWho: 'What each of you brings', mBoth: 'What you share', mDyn: 'How you get along', mLinks: 'Links between your charts',
  mNoT: 'A birth time is missing, so that person’s Moon was left out of the score.',
  enNear: (b, o, d) => `${b}, ${d}° from ${o}`, enTow: (b, o, d) => `${b} in the direction of ${o} (${d}° away)`,
  foot: 'The positions are calculated. The horoscopes are just for fun.', privT: 'Privacy'
});
I18N.en.how[0] = 'Positions come from Astronomy Engine (Don Cross), an open-source library tested against NOVAS and JPL ephemerides to about an arcminute. Everything is calculated in your browser.';
I18N.en.priv = 'Birth dates and times stay on your device and are erased when you close the tab, unless you tick “Remember my details”. If a place isn’t in our list, the text you type is sent to Photon (komoot), which looks it up. Photos load directly from ESO, ESA, NASA and NOIRLab. There are no cookies and no tracking.';
I18N.en.v4 = {
  near: n => `This constellation is off the Sun’s path, so we read the nearest one on it: ${n}.`,
  big: [
    ['You start while everyone else is still discussing it. Finishing is another matter.', 'Your feelings arrive fast and pass fast. You need room to show them right away.', 'You come across as direct and energetic, as if you were already on your way somewhere.'],
    ['You choose what lasts: people you trust, good food and your own pace.', 'Routine and familiar places calm you. When someone rushes you, you slow down.', 'You come across as calm and reliable, and clearly not easy to move.'],
    ['You are curious about a bit of everything, and you think best out loud.', 'You only understand a feeling once you have talked about it. Long silences make you restless.', 'You come across as lively and talkative, and you change the subject before others catch up.'],
    ['You look after your people and remember small things others forgot long ago.', 'You feel safest at home with your own. When something hurts, you withdraw instead of saying so.', 'You come across as gentle and careful, and you open up once you know who you are dealing with.'],
    ['You bring warmth to a group and like it when your effort is noticed.', 'You need people to tell you they value you, in words and not only by assumption.', 'You come across as confident, and people notice you when you walk in.'],
    ['You see what is slightly off, and it bothers you until you fix it.', 'Order calms you. When something is on your mind, you start tidying and making lists.', 'You come across as composed and attentive, like someone who read the instructions.'],
    ['Fairness and good taste matter to you, and you decide only after hearing every side.', 'Arguments wear you out, so you sometimes give in just to keep the peace.', 'You come across as charming and polite. What you really think, people learn later.'],
    ['You have no interest in the surface. Once you choose something, you go all the way in.', 'You feel strongly and show little. You give trust rarely, and it is hard to win back.', 'You come across as calm and a little mysterious, and people sense there is more.'],
    ['Curiosity takes you outside the usual boxes, towards anything that needs understanding or fixing.', 'Being able to help calms you. Just don’t forget yourself while doing it.', 'You come across as unusual and a little secretive, so people struggle to place you.'],
    ['You are always looking at the next trip, idea or plan, and you expect it to turn out well.', 'You need freedom. As soon as someone holds on too tightly, you look for the door.', 'You come across as open and cheerful, and you talk easily with strangers.'],
    ['You pick the harder goals and reach them patiently, one step at a time.', 'You would rather not discuss feelings. You show you care by doing something useful.', 'You come across as serious at first. Your sense of humour is for those who stay.'],
    ['You think differently from the people around you, and it doesn’t bother you if they need time to catch up.', 'You need your own space, and you think a feeling through before you show it.', 'You come across as friendly, with a little distance.'],
    ['You pick up moods and nuances others miss, and your imagination is always on.', 'You absorb other people’s moods easily, so you need regular time alone.', 'You come across as gentle and slightly elsewhere, as if half listening to your own music.']
  ],
  pl3: [
    ['You decide quickly and say what you think, sometimes before the thought is finished.', 'When you like someone, you show it at once and without games.', 'You work best in short, strong bursts. Waiting irritates you.'],
    ['You think slowly and thoroughly, and you rarely change an opinion once you have it.', 'You love steadily. Reliable people and well-made things attract you.', 'You are slow to start, but you don’t give up. Your anger comes slowly and lasts.'],
    ['You learn fast, jump between topics and always have one more question.', 'Good conversation wins you over. Boredom cools you faster than an argument.', 'You do several things at once and settle disputes with words.'],
    ['You remember conversations by the feeling they left, not only by the words.', 'You show love through care: you cook, you call, you remember the date.', 'You approach goals sideways, and you fight hardest when protecting your own.'],
    ['You speak with conviction and easily get others excited about your idea.', 'You love generously and visibly, and you expect attention in return.', 'Pride drives you. You give most when the result is yours and someone sees it.'],
    ['You notice mistakes and details, and you like information to be right.', 'You show love in small things that make someone’s day easier.', 'You work neatly and persistently. Half-done jobs bother you.'],
    ['You weigh both sides before you speak, so decisions sometimes arrive late.', 'In love you look for balance, good manners and someone who is easy to be with.', 'You would rather negotiate than attack, but injustice gets you moving.'],
    ['You keep asking until you reach the real answer.', 'You love completely or not at all, and trust matters more to you than romance.', 'You have enormous stamina and keep plans to yourself until they are done.'],
    ['You connect knowledge from different fields and never accept “that’s how it’s done”.', 'Unusual people attract you, and relationships you can learn from.', 'You act when something needs fixing, even if nobody asked.'],
    ['You see the big picture and speak honestly, sometimes more honestly than is comfortable.', 'You love lightly and with humour. You need someone who will come along on the trip.', 'You get excited easily and leave at once. Small details slow you down.'],
    ['You think practically: what needs doing, in what order and by when.', 'You are careful in love, but once you commit, you think long-term.', 'You pace yourself for the long run, and get where others gave up.'],
    ['You reach solutions by unusual routes and like subjects nobody is discussing yet.', 'Love starts as friendship for you, and cools quickly without freedom.', 'An idea moves you, an order doesn’t.'],
    ['You think in images and impressions, so sensing something is easier than explaining it.', 'You love tenderly and romantically, and sometimes prefer not to see the flaws.', 'You work in waves: far when inspired, barely at all when not.']
  ],
  gp: {
    Jupiter: 'In a horoscope, Jupiter shows where things come to you more easily.', Saturn: 'Saturn shows where you learn patience and responsibility.',
    Uranus: 'Uranus describes what your generation changed and rebelled against.', Neptune: 'Neptune describes what your generation dreamed about.', Pluto: 'Pluto describes the big upheavals your generation went through.'
  },
  span: (p, c, a, b) => `It moved through this constellation from ${a} to ${b}, so you share this position with most people born in that period.`,
  rel: [
    'Aries brings initiative and honesty. It needs someone who won’t take a quick remark to heart.',
    'Taurus brings stability and everyday tenderness. It needs time and dislikes sudden changes.',
    'Gemini brings conversation, humour and new ideas. It needs company that can keep up.',
    'Cancer brings care and a sense of home. It needs to know its sensitivity won’t be laughed at.',
    'Leo brings warmth, fun and generosity. It needs its effort to be noticed.',
    'Virgo brings attention and practical help. It needs someone who knows its remarks are not attacks.',
    'Libra brings tact and a feel for others. It needs a partner who asks what it really wants.',
    'Scorpius brings loyalty and depth. It needs complete honesty, from the start.',
    'Ophiuchus brings curiosity and a wish to help. It needs someone who looks after it, too.',
    'Sagittarius brings cheerfulness and adventure. It needs the freedom to go off alone sometimes.',
    'Capricornus brings reliability and a long-term plan. It needs patience until it relaxes.',
    'Aquarius brings a fresh view and respect for other people’s freedom. It needs space even when all is well.',
    'Pisces brings tenderness and imagination. It needs someone who won’t call it oversensitive.'
  ],
  same: 'Your Suns are in the same constellation, so you recognise each other quickly. You share the same weak spots too, so it helps if at least one of you knows when to stop.',
  dyn: {
    FF: 'You both catch fire quickly over something new, so you are never bored together. Agree on who leads when, or you will end up competing.',
    FE: 'One of you accelerates, the other checks the fuel. It works well once you see that as sharing the work and not as holding each other back.',
    FA: 'One of you has the idea, the other starts it at once. You have plenty of energy. What’s missing is someone to finish things.',
    FW: 'One of you reacts at once, the other first needs to feel what is going on. A slower tone from one and clearer words from the other help a lot.',
    EE: 'You both value agreements, routine and security, so building something together comes easily. Now and then, do something unplanned on purpose.',
    EA: 'One of you wants to talk about possibilities, the other wants to know what exactly is happening. It goes best when an idea gets a deadline straight away.',
    EW: 'One of you gives security, the other warmth. It is a calm and lasting combination, as long as you don’t keep quiet when unhappy.',
    AA: 'Conversation flows and you rarely run out of topics. Admitting that something is personal and hurts is harder for you.',
    AW: 'One of you explains feelings, the other lives them. Before giving advice, ask whether a solution is wanted or just someone to listen.',
    WW: 'You understand each other without many words. You catch each other’s bad moods just as easily, so some time apart helps.'
  },
  link: {
    SunSun: ['Similar things matter to you, so you quickly feel understood.', 'You support each other without much effort and easily find a common direction.', 'You want different things and you both like the last word. Say your agreements out loud.'],
    MoonMoon: ['You react alike and calm down alike, so everyday life together is pleasant.', 'You easily sense how the other one feels and know when to leave them in peace.', 'When times are hard you need opposite things: one wants to talk, the other wants quiet. It helps to know that in advance.'],
    SunMoon: ['Your presence makes the other person feel safe.', 'What you do naturally does them good. They relax around you.', 'Your goals and their mood sometimes collide. Ask before you draw a conclusion.'],
    MoonSun: ['You feel at home with them, even after a long time apart.', 'They cheer you up easily, without trying.', 'They don’t always notice when something has hurt you. Tell them, don’t wait for them to guess.'],
    VenusMars: ['The attraction is strong and mutual, and you both feel it quickly.', 'They take the initiative just when it suits you, so flirting is easy.', 'The attraction is there, but your pace differs. What is passion for one can be pressure for the other.'],
    MarsVenus: ['They find your directness attractive, and it shows.', 'Your initiative is welcome, so you don’t have to prove anything.', 'Your enthusiasm is sometimes too much for them. A little patience goes a long way here.'],
    VenusVenus: ['You like the same things and show affection in similar ways.', 'Your tastes complement each other, from music to how to spend a weekend.', 'You show love differently. It is worth asking what attention really means to the other.'],
    MercuryMercury: ['You think alike and often finish the same thought.', 'Talking is easy for you and so is agreeing on things.', 'You can take the same sentence in completely different ways. Repeat important things in your own words.']
  },
  verd: ['A lot comes easily to you. Look after it and don’t take it for granted.', 'You have a good foundation, and a few differences that keep it interesting.', 'Some things work by themselves, others take effort.', 'You are very different. That can be a strength if you talk openly.']
};

// More everyday advice per constellation (6 + 6), added to the two of each in rd.
{ const A = {
  Ari: [["Be the first to get in touch", "Suggest a plan and don’t wait for one", "Run or walk off the extra energy", "Finish one small thing from yesterday", "Say what you want in one sentence", "Try something you can’t do yet"],
        ["Interrupt people", "Give up after the first setback", "Decide while you’re angry", "Promise a deadline you won’t make", "Take a joke as an attack", "Skip the warm-up"]],
  Tau: [["Cook something that takes over half an hour", "Take a walk without headphones", "Check what your subscriptions cost", "Water the plants", "Sleep an hour longer", "Repair something you were about to replace"],
        ["Refuse an idea only because it’s new", "Shop out of boredom", "Keep quiet when something bothers you", "Stick to a plan that clearly isn’t working", "Put off that appointment", "Eat in front of a screen"]],
  Gem: [["Ask a question you don’t know the answer to", "Call and leave the typing for later", "Write the idea down before it’s gone", "Read the whole article, not just the headline", "Introduce two people to each other", "Clear out the notes on your phone"],
        ["Pass on someone else’s secret", "Promise two things for the same hour", "Answer while the other person is talking", "Argue in the comments", "Change the subject when it gets serious", "Take your phone to bed"]],
  Cnc: [["Look through old photos", "Invite someone for coffee or lunch", "Say what hurt you", "Make a corner that is only yours", "Write down a family story or recipe", "Hug someone"],
        ["Guess what others think when you could ask", "Reopen an old argument", "Take care of everyone but yourself", "Say “it’s nothing” when it’s something", "Keep things that make you sad", "Cancel plans for no reason"]],
  Leo: [["Celebrate someone else’s success", "Show someone what you’re working on", "Dance while you tidy up", "Organise a get-together", "Share the credit", "Make something beautiful just for you"],
        ["Compare yourself with other people’s posts", "Hear advice as an insult", "Take over a conversation that isn’t about you", "Pretend everything is fine", "Spend money to impress", "Sulk when nobody replies"]],
  Vir: [["Send the thing that’s already good enough", "Cross one task off without doing it", "Thank someone for something small", "Take a break before you need one", "Ask if help is wanted, then help", "Mention one of your own successes"],
        ["Check the same thing a third time", "Answer a compliment with “it was nothing”", "Fix what works", "Take over a job because you’d do it faster", "Worry in advance", "Skip lunch for work"]],
  Lib: [["Decide something in five minutes", "Say no without explaining", "Move one thing to make the room nicer", "Help two people make up", "Go to an exhibition or a concert", "Ask yourself before you ask others"],
        ["Say “I don’t mind” when you do", "Put off an awkward conversation", "Change your opinion to suit the company", "Apologise for someone else’s mistake", "Compare twenty options", "Wait for the perfect moment"]],
  Sco: [["Close a chapter you know is over", "Ask what you really want to know", "Tell someone you trust them", "Find out how something works inside", "Spend an evening offline", "Forgive something small"],
        ["Test people when you could ask them", "Punish anyone with silence", "Dig through old messages", "Assume the worst", "Carry a secret that weighs on you", "Keep the anger until tomorrow"]],
  Oph: [["Ask “how are you?” and wait for the answer", "Fix one thing at home", "Read something outside your field", "Ask for help for yourself, too", "Spend an hour on something pointless", "Check the source before you share"],
        ["Give advice nobody asked for", "Adopt someone else’s problem", "Break a rule that protects you", "Ignore how tired you are", "Hide what’s bothering you", "Diagnose yourself online"]],
  Sgr: [["Take a different way home", "Learn to say hello in a new language", "Leave town for a few hours", "Finish the book you’re reading", "Make someone laugh", "Look up a ticket price, just out of curiosity"],
        ["Tell the truth in the harshest way possible", "Say yes to every invitation", "Be late because “there’s time”", "Run from the boring part", "Convince someone who doesn’t want to be", "Spend your savings on a whim"]],
  Cap: [["Close the laptop when you said you would", "Celebrate something you’ve finished", "Call someone for no reason", "Hand one task to someone else", "Look over next month’s plan", "Say what you feel, even briefly"],
        ["Measure the day by output", "Turn down help out of pride", "Work through a headache", "See only what’s missing", "Postpone rest until “things calm down”", "Joke when you could answer"]],
  Aqr: [["Support a local group or cause", "Turn off notifications for an hour", "Hear out an opinion you disagree with", "Try a new tool or method", "Write to a friend you haven’t heard from", "Change one habit for a week"],
        ["Object on principle alone", "Explain feelings as if they were a theory", "Vanish from the group chat", "Drop something only because it’s old", "Assume nobody will understand", "Leave worried friends without an answer"]],
  Psc: [["Write down your dream when you wake up", "Draw or play something badly and enjoy it", "Set one clear boundary", "Spend time near water", "Do a stranger a small favour", "Pay a bill before it’s due"],
        ["Say yes when you mean no", "Watch one more episode when you need sleep", "Rescue someone who doesn’t want it", "Hope the problem solves itself", "Forget to eat because you’re having fun", "Take someone’s silence as your fault"]]
};
for (const s in A) { I18N.en.rd[s].do.push(...A[s][0]); I18N.en.rd[s].dont.push(...A[s][1]); } }

I18N.hr = {
  t: {
    brand: "Pravo nebo",
    lgOld: "Tropski znakovi, jednakih 30°",
    lgReal: "IAU zviježđa, stvarne širine",
    lgSun: "Sunčevo zviježđe",
    fDate: "Datum rođenja",
    fTime: "Vrijeme rođenja (lokalno)",
    fUnk: "Ne znam vrijeme rođenja",
    fPlace: "Mjesto rođenja",
    fCust: "Mjesto nije na popisu: unesi koordinate",
    fLat: "Geografska širina °N",
    fLon: "Geografska dužina °E",
    fTz: "Vremenska zona",
    fGo: "Pokaži moje nebo",
    tabSky: "Karta",
    tabDome: "Nebo",
    tabRead: "Čitanje",
    tabToday: "Danas",
    tabMatch: "Par",
    tabLearn: "Saznaj više",
    domeTitle: "Nebo iznad tebe",
    domeNote: "Gledaš ravno gore: sjever je gore, istok lijevo. Isprekidana linija je ekliptika, Sunčeva putanja. Zviježđe tvog Sunca je istaknuto.",
    domeReset: "Natrag na vrijeme rođenja",
    sDay: "Dan: zvijezde su bile tu, samo ih je Sunce zasjenilo.",
    sTwi: "Sumrak.",
    sNight: "Noć.",
    sBirth: "U trenutku rođenja",
    sAfter: x=>`${x} nakon rođenja`,
    sBefore: x=>`${x} prije rođenja`,
    sUp: "Iznad horizonta",
    dHead: (d,m)=>`${d}. Mjesec je u zviježđu ${m}.`,
    dSun: (c,i,n)=>`Sunce je u zviježđu ${c}, ${i}. dan od ${n}.`,
    dMood: x=>`Danas sve funkcionira na ${x}.`,
    dMood2: x=>`Danas se sve kreće ${x}.`,
    dQuiet: "Danas mirno nebo za tebe: nema bliskih aspekata s tvojim Suncem, Mjesecom ni podznakom.",
    dTransits: "Tvoji tranziti",
    dSkyNow: "Gdje je što",
    dToday: "Danas",
    dNote: "Tranziti su kutovi između današnjih planeta i tvoje karte rođenja.",
    mTitle: "Kompatibilnost prema pravom nebu",
    mName: "Ime (neobavezno)",
    mGo: "Usporedi",
    mEmpty: "Unesi nečije podatke o rođenju i usporedi vaša neba.",
    mThem: "Druga osoba",
    mYou: "Ti",
    mNone: "Malo bliskih veza između vaših karata: puno prostora za iznenađenja.",
    mHow: "Rezultat iz kutova između vaših Sunaca, Mjeseca, Merkura, Venera i Marsa. Za zabavu.",
    errCity: "Odaberi mjesto s popisa.",
    cHead: c=>`Gdje je ${c} večeras?`,
    cFrom: "Gledano iz",
    cGeo: "Koristi moju lokaciju",
    cGeoOk: "Koristim tvoju lokaciju",
    cGeoErr: "Lokacija ovdje nije dostupna. Odaberi grad.",
    cAlt: "Visina tijekom noći",
    cBest: (tm,dir,h)=>`Najbolje oko ${tm}: okreni se prema ${dir}, ${h}.`,
    cHeight: a=>{ const n = Math.max(1, Math.round(a / 10)); return a >= 70 ? 'gotovo ravno iznad glave' : `oko ${n} ${n === 1 ? 'šaku' : n < 5 ? 'šake' : 'šaka'} (${a}°) iznad horizonta`; },
    cRise: "Podznak",
    cSet: x=>`Zalazi oko ${x}.`,
    cUpDusk: "Već je gore kad padne mrak.",
    cUpDawn: "Još je gore u zoru.",
    cDark: (a,b)=>`Tamno nebo od ${a} do ${b}.`,
    cPartly: "Dio lika ostaje ispod horizonta.",
    cLow: "Ostaje nisko, pa ti treba čist pogled na horizont.",
    cTwi: "Večeras na ovoj širini nema pune tame; vremena su za sumrak.",
    cHide: c=>`${c} se večeras skriva.`,
    cNear: "Gore je danju, preblizu Suncu da bi se vidio.",
    cMonths: m=>`Najbolje se vidi: ${m}.`,
    cNoNight: "Sunce ovdje večeras ne zalazi, pa nema zvijezda.",
    cNever: "S ovog mjesta nikad se ne podigne dovoljno visoko. Probaj putovanje na jug ili planetarij.",
    cLowAll: "I tada ostaje nisko, pa potraži čist, otvoren horizont.",
    cMoonNear: (p,s)=>`Mjesec (osvijetljen ${p} %) udaljen je ${s}° i zasjenit će slabije zvijezde.`,
    cPlugT: "Ne vidiš ga?",
    cPlug: c=>`Oblaci, gradska svjetla ili pogrešno godišnje doba: posjeti najbliži planetarij, zvjezdarnicu ili astronomsko društvo. Pokazat će ti zviježđe ${c} pod kupolom ili kroz teleskop, a ovo pitanje obožavaju.`,
    cL1: "Planetariji u blizini",
    cL2: "Zvjezdarnice u blizini",
    cL3: "Astronomska društva u blizini",
    dMoonT: "Mjesec večeras",
    dMoonNote: "Nacrtan kako izgleda s tvog mjesta, s nagibom.",
    dMoonHi: (tm,a,dn,c)=>`Najviše u ${tm}, ${a}° iznad ${dn ? 'sjevernog' : 'južnog'} horizonta, u zviježđu ${c}.`,
    dMoonLow: "Taj dan s ovog mjesta ne izlazi iznad horizonta.",
    pTitle: "Tvoj rođendan kroz 7000 godina",
    pSub: "Isti datum, isto godišnje doba. Povuci kroz vrijeme i gledaj kako Sunce klizi pokraj zviježđa.",
    pM1: "500. pr. Kr.",
    pM2: "Danas",
    pM3: "2600.",
    pHead: (dm,c,ts)=>[`Na dan ${dm} Sunce je bilo u zviježđu ${c}.`,`Na dan ${dm} Sunce je u zviježđu ${c}.`,`Na dan ${dm} Sunce će biti u zviježđu ${c}.`][ts],
    pSign: s=>`Horoskopski znak za taj datum: ${s}.`,
    pN1: "Otprilike u to vrijeme babilonski astronomi postavljaju dvanaest jednakih znakova.",
    pN3: "Otprilike tada proljetna ravnodnevnica prelazi iz Riba u Vodenjaka.",
    pCal: "Datumi koriste proleptički gregorijanski kalendar, pa tvoj rođendan ostaje u istom godišnjem dobu.",
    stBtn: "Podijeli kao story",
    stShare: "Podijeli",
    stDl: "Preuzmi",
    stClose: "Zatvori",
    stNote: "Na mobitelu: Podijeli, pa odaberi Instagram i Story. Na računalu: preuzmi sliku i pošalji je na mobitel.",
    stOld: o=>`Nisam ${o}.`,
    stWas: "Sunce je bilo u zviježđu",
    stSame: "Nebo se slaže.",
    stCta: "Pronađi svoj pravi znak na",
    stMatch: n=>`Ja × ${n}`,
    tblTitle: "Cijelo nebo u trenutku rođenja",
    thBody: "Objekt",
    thOld: "Tropski znak",
    thReal: "Zviježđe",
    thSky: "Na tvom nebu",
    tblNote: "Zviježđe gledano s mjesta rođenja, prema službenim IAU granicama.",
    plTitle: "Tvoji planeti",
    copy: "Kopiraj moje čitanje",
    copied: "Kopirano.",
    copyFail: "Kopiranje ovdje ne radi.",
    calSub: "Kada je Sunce te godine bilo u kojem zviježđu, iznad kalendara jednakih znakova. Crvena crta je tvoj rođendan.",
    calTrop: "Tropski znakovi",
    calReal: "Zviježđa",
    calSpan: "sij → pro",
    whyTitle: "Nebo iza znakova",
    howTitle: "Kako se računa",
    foot: "Za zabavu. Položaji su izračunati; čitanja su samo za zabavu.",
    hSame: o=>`Imaš sreće: nebo se slaže. Sunce je stvarno bilo u zviježđu <span class="real">${o}</span>.`,
    hDiff: (o,r)=>`Rekli su ti <span class="old">${o}</span>. Sunce je bilo u zviježđu <span class="real">${r}</span>.`,
    example: "Primjer:",
    noon: "vrijeme nepoznato, uzeto podne",
    above: a=>`gore, ${a}° visoko`,
    below: "ispod horizonta",
    offZ: "izvan zodijaka",
    cSun: "Sunce",
    cMoon: "Mjesec",
    core: "Tvoja srž",
    moonL: "Emocionalno funkcioniraš na",
    riseL: "Prvi dojam",
    riseNA: "Dodaj vrijeme rođenja za podznak.",
    moonUnc: "Bez vremena rođenja Mjesec može biti i do ~7° dalje.",
    phase: (n,p)=>`${n}, osvijetljen ${p} %.`,
    doT: "Da",
    dontT: "Ne",
    styleGen: c=>`kao nitko drugi; za zviježđe ${c} još nitko nije napisao horoskop`,
    calTitle: y=>`Sunčev put kroz ${y}.`,
    days: n=>`${n} d`,
    tz: (o,z)=>`${z}, UTC${o} na taj datum`,
    errDate: "Unesi ispravan datum rođenja.",
    errPlace: "Odaberi mjesto s popisa ili unesi koordinate.",
    share: (r,m,a)=>`Moje pravo nebo: Sunce u zviježđu ${r}, Mjesec u zviježđu ${m}${a ? `, podznak ${a}` : ''}.`,
    riseLbl: "Podznak",
    unkLbl: "vrijeme nepoznato"
  },
  con: {
    Ari: {
      n: "Ovan",
      ess: "započinješ stvari, a završiš otprilike 40 % njih",
      moon: "impulsu i čvrstom mišljenju o tom impulsu",
      rise: "kao da si već na pola puta prema izlazu",
      fact: "Malo i slabo zviježđe. Zodijak „počinje” ovdje jer je proljetna ravnodnevnica prije oko 2000 godina bila u Ovnu. Otad je otklizala u Ribe."
    },
    Tau: {
      n: "Bik",
      ess: "komfor, strpljenje i grickalica u svakoj torbi",
      moon: "rutini, mekanim dekama i tome da te nitko ne požuruje",
      rise: "smireno, čvrsto, možda nepomično",
      fact: "Dom skupova Plejade i Hijade te crvenog diva Aldebarana, Bikova oka."
    },
    Gem: {
      n: "Blizanci",
      ess: "uvijek dvije kartice otvorene u glavi",
      moon: "razgovoru; tišina te svrbi",
      rise: "brzo pričaš, još brže mijenjaš temu",
      fact: "Kastor i Poluks su glave blizanaca. Pluton je otkriven upravo ovdje 1930."
    },
    Cnc: {
      n: "Rak",
      ess: "tiho zaštitnički, glasno nostalgično",
      moon: "domu, sjećanjima i obiteljskoj grupi na WhatsAppu",
      rise: "mekano, ali s oklopom",
      fact: "Najslabije zodijačko zviježđe. Njegov dragulj je skup Jaslice (M44), vidljiv golim okom."
    },
    Leo: {
      n: "Lav",
      ess: "toplina s ugrađenim reflektorom",
      moon: "tome da te netko cijeni, naglas",
      rise: "uđeš u sobu i soba to primijeti",
      fact: "Regul leži gotovo točno na ekliptici, pa ga Mjesec redovito prekriva."
    },
    Vir: {
      n: "Djevica",
      ess: "velik komad neba i još veći popis obveza",
      moon: "redu; uredan stol je tvoj jezik ljubavi",
      rise: "sabrano, pažljivo, tipfeler je već uočen",
      fact: "Najveće zodijačko zviježđe: Sunce ovdje provede oko 45 dana. Iza Spike leži Virgin skup galaktika."
    },
    Lib: {
      n: "Vaga",
      ess: "ravnoteža, nakon tri radna dana vaganja",
      moon: "skladu; sukobi ti prazne bateriju",
      rise: "šarmantno, diplomatski, teško te pročitati",
      fact: "Njegove zvijezde nekoć su bile Škorpionova kliješta: Zubenelgenubi znači „južno kliješte”."
    },
    Sco: {
      n: "Škorpion",
      ess: "intenzitet u kompaktnom pakiranju",
      moon: "dubini ili ničemu",
      rise: "mirna površina iznad vrlo dubokog jezera",
      fact: "Sunce ga prijeđe za otprilike tjedan dana. Srce mu je Antares, crveni superdiv stotinama puta širi od Sunca."
    },
    Oph: {
      n: "Zmijonosac",
      ess: "energija iscjelitelja, duh buntovnika; oduvijek si 13. gost za stolom",
      moon: "popravljanju stvari, i ljudi, tražili oni to ili ne",
      rise: "misteriozno; nitko te ne može naći u svojoj aplikaciji za horoskop",
      fact: "Nositelj zmije, povezan s iscjeliteljem Asklepijem. Ovdje su Keplerova supernova iz 1604. i Barnardova zvijezda."
    },
    Sgr: {
      n: "Strijelac",
      ess: "ciljaš u središte galaksije, doslovno",
      moon: "slobodi i avionskoj karti",
      rise: "optimistično, glasno, već planiraš sljedeće putovanje",
      fact: "Strijelac cilja prema središtu Mliječne staze i Sgr A*, crnoj rupi koju je EHT snimio 2022."
    },
    Cap: {
      n: "Jarac",
      ess: "penješ se polako, sigurno, u dobrim cipelama",
      moon: "ciljevima; osjećaji su na rasporedu u četvrtak",
      rise: "ozbiljno na prvu, duhovito kad te upoznaju",
      fact: "Morski jarac naslijeđen iz babilonske astronomije i drugo najslabije zodijačko zviježđe, odmah iza Raka."
    },
    Aqr: {
      n: "Vodenjak",
      ess: "originalne ideje, isporučene malo prerano",
      moon: "neovisnosti; čovječanstvo voliš, ljude malo teže",
      rise: "prijateljski, malo vanzemaljski",
      fact: "Sadrži maglicu Helix, jednu od najbližih planetarnih maglica. „Doba Vodenjaka” počinje kad ravnodnevnica stigne ovamo, oko 2600. godine."
    },
    Psc: {
      n: "Ribe",
      ess: "sanjaš u akvarelu; ravnodnevnica danas živi ovdje",
      moon: "intuiciji, glazbi i dugim tuševima",
      rise: "nježno, neuhvatljivo, pomalo negdje drugdje",
      fact: "Točka proljetne ravnodnevnice, gdje počinje „znak Ovna”, danas je zapravo u Ribama."
    }
  },
  cn: {
    Cet: "Kit",
    Ori: "Orion",
    Sex: "Sekstant",
    Aur: "Kočijaš",
    Peg: "Pegaz",
    Sct: "Štit",
    Crv: "Gavran",
    Crt: "Pehar",
    Hya: "Vodena zmija",
    Ser: "Zmija",
    Her: "Herkul",
    Boo: "Volar",
    CMi: "Mali pas",
    Aql: "Orao",
    Eri: "Eridan",
    Mon: "Jednorog",
    PsA: "Južna riba",
    Lup: "Vuk",
    CrA: "Južna kruna",
    Com: "Berenikina kosa",
    LMi: "Mali lav",
    Lyn: "Ris",
    Tri: "Trokut",
    And: "Andromeda",
    Per: "Perzej",
    Cen: "Kentaur",
    Mic: "Mikroskop",
    Sge: "Strijela",
    Equ: "Ždrijebe",
    Del: "Dupin",
    Vul: "Lisica",
    CrB: "Sjeverna kruna",
    Lyr: "Lira",
    Cyg: "Labud",
    Lac: "Gušter",
    UMa: "Veliki medvjed",
    UMi: "Mali medvjed",
    Cas: "Kasiopeja",
    Cep: "Cefej",
    Dra: "Zmaj",
    CMa: "Veliki pas",
    Lep: "Zec",
    Col: "Golubica",
    Pup: "Krma",
    Vel: "Jedra",
    Car: "Kobilica",
    Cru: "Južni križ",
    Gru: "Ždral",
    Phe: "Feniks",
    Scl: "Kipar",
    For: "Peć",
    Cae: "Dlijeto",
    Hor: "Ura",
    CVn: "Lovački psi",
    Cam: "Žirafa",
    Ant: "Zračna pumpa",
    Pyx: "Kompas",
    Ara: "Žrtvenik",
    Nor: "Kutomjer",
    Tel: "Teleskop",
    Ind: "Indijanac",
    Pav: "Paun",
    Tuc: "Tukan",
    Hyi: "Mala vodena zmija",
    Oct: "Oktant",
    Men: "Stolna planina",
    Cha: "Kameleon",
    Aps: "Rajska ptica",
    Mus: "Muha",
    Cir: "Šestar",
    TrA: "Južni trokut",
    Vol: "Leteća riba",
    Dor: "Zlatna riba",
    Pic: "Slikar",
    Ret: "Mreža"
  },
  pl: {
    Sun: ["Sunce", "srž"],
    Moon: ["Mjesec", "emocije"],
    Mercury: ["Merkur", "um"],
    Venus: ["Venera", "ljubav"],
    Mars: ["Mars", "pokretač"],
    Jupiter: ["Jupiter", "sreća"],
    Saturn: ["Saturn", "disciplina"],
    Uranus: ["Uran", "bunt"],
    Neptune: ["Neptun", "snovi"],
    Pluto: ["Pluton", "transformacija"]
  },
  rd: {
    Ari: {
      st: ["glavom naprijed, prije nego što su drugi stigli razmisliti", "kao prva domina", "punom snagom, bez zagrijavanja"],
      do: ["Započni tu stvar", "Penji se stubama po dvije"],
      dont: ["Slati ljutu poruku", "Ostavljati dvanaest projekata na 40 %"]
    },
    Tau: {
      st: ["polako, temeljito i uz grickalice", "sa strpljenjem ledenjaka", "samo punog želuca"],
      do: ["Kupi dobro maslinovo ulje", "Uzmi dugu pauzu za ručak"],
      dont: ["Dopustiti da te itko požuruje", "Preskočiti desert"]
    },
    Gem: {
      st: ["u dva smjera odjednom", "uz neprestani komentar", "preko tri grupna chata odjednom"],
      do: ["Odgovori na poruku", "Nauči jednu čudnu činjenicu"],
      dont: ["Otvoriti 47. karticu", "Dovršavati tuđe rečenice"]
    },
    Cnc: {
      st: ["iz unutrašnjosti vrlo udobnog oklopa", "kao da je obiteljski recept", "s vrlo dugim pamćenjem"],
      do: ["Nazovi mamu", "Skuhaj juhu"],
      dont: ["Čitati stare poruke u 2 ujutro", "Skrivati se u oklopu cijeli tjedan"]
    },
    Leo: {
      st: ["glasno, toplo i pred publikom", "kao da kamera snima", "s velikim zlatnim srcem"],
      do: ["Odjeni ono sjajno", "Glasno nekoga pohvali"],
      dont: ["Čekati pljesak", "Prisvajati glazbu na zabavi"]
    },
    Vir: {
      st: ["s popisom i rezervnim popisom", "s preciznošću označenom bojama", "nakon što pročitaš upute, dvaput"],
      do: ["Očisti jednu ladicu", "Napravi tablicu"],
      dont: ["Ispravljati tuđe tipfelere", "Planirati plan iznova"]
    },
    Lib: {
      st: ["nakon vaganja obje strane, dvaput", "besprijekorno pristojno", "tek kad je sve estetski usklađeno"],
      do: ["Odaberi restoran", "Kupi cvijeće"],
      dont: ["Pitati pet ljudi za mišljenje", "Slagati se samo radi mira"]
    },
    Sco: {
      st: ["intenzivno, u vrlo kratkom vremenskom prozoru", "s pokeraškim licem", "sve ili ništa"],
      do: ["Reci iskrenu stvar", "Zaroni duboko u jednu temu"],
      dont: ["Voditi evidenciju tuđih grešaka", "Provjeravati profil bivše osobe"]
    },
    Oph: {
      st: ["izvan scenarija, kao trinaesti gost koji je donio najbolji poklon", "rukama iscjelitelja i tajmingom buntovnika", "mirno, poput krotitelja zmija"],
      do: ["Pomozi nekome tko nije tražio", "Prekrši jedno malo pravilo"],
      dont: ["Objašnjavati svoj znak na svakoj zabavi", "Pokušavati popraviti sve"]
    },
    Sgr: {
      st: ["ciljajući daleko, često u središte galaksije", "s ruksakom uvijek dopola spakiranim", "optimistično, s rezervnim strijelama"],
      do: ["Rezerviraj putovanje", "Večeras pronađi Mliječnu stazu"],
      dont: ["Obećavati što ne možeš ispuniti", "Prepričavati cijeli plan puta"]
    },
    Cap: {
      st: ["korak po korak, uzbrdo, bez preskakanja treninga nogu", "kao dugoročna investicija", "s petogodišnjim planom"],
      do: ["Prvo napravi dosadan zadatak", "Kupi dobre cipele"],
      dont: ["Zakazivati osjećaje", "Odgovarati na poslovne mailove nedjeljom"]
    },
    Aqr: {
      st: ["na načine koje će ljudi shvatiti za desetak godina", "na vlastitoj frekvenciji", "za dobrobit čovječanstva, uglavnom"],
      do: ["Podijeli čudnu ideju", "Učlani se u neki klub"],
      dont: ["Objašnjavati kao da drugi kasne", "Nestati na tjedan dana"]
    },
    Psc: {
      st: ["u akvarelu, prateći struju", "po osjećaju, ne po karti", "kao pjesma koju ne možeš prestati pjevušiti"],
      do: ["Preslušaj album od početka do kraja", "Idi plivati"],
      dont: ["Ignorirati budilicu", "Upijati tuđa raspoloženja"]
    }
  },
  os: {
    Cet: "poput kita: rijetko, ali golemo",
    Ori: "poput lovca savršenog držanja",
    Sex: "precizno, s mjernim instrumentima",
    Aur: "s vozačkog mjesta",
    Peg: "na krilima, ponekad preletiš cilj",
    Sct: "iza vrlo dobrog štita",
    Crv: "lukavo, kao vrana s planom",
    Crt: "iz pehara koji je uvijek dopola pun",
    Hya: "uporno; odsiječeš jedan problem, izrastu dva",
    Ser: "glatko, oko svake prepreke",
    Her: "kao da je jedan od dvanaest junačkih zadataka",
    Aql: "s velike visine",
    Boo: "postojano, tjerajući sve prema cilju",
    CMi: "odano, poput malog psa"
  },
  lead: {
    Mercury: "Misliš i pričaš",
    Venus: "Voliš",
    Mars: "Ideš za onim što želiš,",
    Jupiter: "Rasteš",
    Saturn: "Odgovornost nosiš",
    Uranus: "Kršiš pravila",
    Neptune: "Maštaš",
    Pluto: "Mijenjaš se iz temelja"
  },
  gen: {
    do: "Pogledaj večeras u nebo",
    dont: "Zaboraviti pogledati gore"
  },
  phases: ["Mlađak", "Rastući srp", "Prva četvrt", "Rastući Mjesec", "Uštap", "Padajući Mjesec", "Zadnja četvrt", "Padajući srp"],
  why: [["Precesija", "Znakovi se broje od proljetne ravnodnevnice, dogovora starog oko dvije tisuće godina, kada je Sunce u ravnodnevnici stajalo u Ovnu. Zemljina os njiše se poput zvrka koji usporava, jedan puni krug svakih ~25 800 godina, i to je ravnodnevnicu odnijelo oko 30° duž zodijaka, u Ribe. Znakovi su se pomaknuli s ravnodnevnicom; zvijezde su ostale gdje jesu."], ["Nejednaka zviježđa", "Međunarodna astronomska unija 1930. usvojila je službene granice, koje je iscrtao Eugène Delporte, i podijelila nebo na 88 područja. Duž Sunčeve putanje jako se razlikuju: Djevica obuhvaća oko 44° ekliptike, Škorpion manje od 7°. Sunce se u Djevici zadrži oko 45 dana, a Škorpion prijeđe za tjedan dana."], ["Zmijonosac", "Između Škorpiona i Strijelca Sunčeva putanja prolazi kroz Zmijonosca, otprilike 18 dana, od oko 30. studenog do 18. prosinca. Zodijak s dvanaest znakova, naslijeđen iz babilonske astronomije, trebao je dvanaest jednakih koraka od 30° da se poklopi s mjesecima, pa trinaesti nikad nije stao."], ["Izvan pojasa", "Mjesečeva putanja nagnuta je oko 5° prema ekliptici, a Plutonova oko 17°, pa Mjesec redovito prolazi kroz Orion i Kita, a Pluton zaluta i puno dalje. Karta neba to označava oznakom „izvan zodijaka”."]],
  how: ["Položaji dolaze iz biblioteke Astronomy Engine (Don Cross), otvorenog koda, provjerene prema NOVAS-u i JPL efemeridama na razini kutne minute. Sve se računa u tvom pregledniku; ništa što uneseš ne napušta ovu stranicu.", "Za svaki objekt aplikacija uzima prividni položaj gledan s mjesta rođenja u tom trenutku, a zatim pronalazi službeno zviježđe Romaninom (1987) metodom: položaj se precesijom prenosi na epohu B1875, u kojoj su Delporteove granice zadane kao linije stalne rektascenzije i deklinacije.", "„Astrologija kaže” koristi uobičajeni tropski zodijak: geocentričnu ekliptičku dužinu za taj datum, podijeljenu na dvanaest znakova od 30° počevši od ravnodnevnice. Podznak je zviježđe točke ekliptike na istočnom horizontu, astronomski pandan astrološkom ascendentu. Vrijeme rođenja pretvara se u UTC pomoću povijesne baze vremenskih zona tvog preglednika, uključujući ljetno računanje vremena."],
  dom: {
    Sun: "pažnja i energija",
    Moon: "raspoloženje i instinkti",
    Mercury: "poruke, planovi i razgovori",
    Venus: "ljubav, ukus i novac",
    Mars: "pogon i temperament",
    Jupiter: "sreća i rast",
    Saturn: "obveze i granice"
  },
  aspn: ["se spaja s", "je u sekstilu s", "je u kvadratu s", "je u trigonu s", "je u opoziciji s"],
  aspv: [d=>`U fokusu: ${d}.`, d=>`Mala prilika: ${d}. Iskoristi je.`, d=>`Trenje: ${d}. Udahni prije nego odgovoriš.`, d=>`Teče lako: ${d}.`, d=>`Vuče te na dvije strane: ${d}. Traži sredinu.`],
  nat: {
    Sun: "tvojim Suncem",
    Moon: "tvojim Mjesecom",
    Asc: "tvojim podznakom"
  },
  pdom: {
    SunSun: "identitet",
    MoonMoon: "emocionalni ritam",
    SunMoon: "briga i utjeha",
    MoonSun: "briga i utjeha",
    VenusMars: "kemija",
    MarsVenus: "kemija",
    VenusVenus: "ukus i nježnost",
    MercuryMercury: "kako razgovarate"
  },
  pvibe: ["stopljeni, ista valna duljina", "prijateljska iskra", "trenje koje drži stvari zanimljivima", "lak protok", "suprotnosti se privlače"],
  verd: ["Zapisano u (pravim) zvijezdama.", "Jak signal, vrlo malo šuma.", "Zanimljivo. Nastavi sa znatiželjom.", "Suprotnosti, uz domaću zadaću."],
  dir8: ["sjeveru", "sjeveroistoku", "istoku", "jugoistoku", "jugu", "jugozapadu", "zapadu", "sjeverozapadu"]
};

Object.assign(I18N.hr.t, {
  hSame: o => `Imaš sreće: nebo se slaže. Sunce je stvarno bilo <span class="real">${o}</span>.`,
  hDiff: (o, r) => `Rekli su ti <span class="old">${o}</span>. Sunce je bilo <span class="real">${r}</span>.`,
  dHead: (d, m) => `${d}. Mjesec je ${m}.`,
  dSun: (c, i, n) => `Sunce je ${c}, ${i}. dan od ${n}.`,
  dMoonHi: (tm, a, dn, c) => `Najviše u ${tm}, ${a}° iznad ${dn ? 'sjevernog' : 'južnog'} horizonta, ${c}.`,
  pHead: (dm, c, ts) => [`Na dan ${dm} Sunce je bilo ${c}.`, `Na dan ${dm} Sunce je ${c}.`, `Na dan ${dm} Sunce će biti ${c}.`][ts],
  share: (r, m, a) => `Moje pravo nebo: Sunce ${r}, Mjesec ${m}${a ? `, podznak ${a}` : ''}.`,
  cRise: 'Podznak',
  cRiseAt: x => `Izlazi oko ${x}.`,
  inC: (s, n) => ['u zviježđu', n],
  yBCE: n => `${n}. pr. Kr.`, yCE: y => `${y}.`,
  langL: 'Jezik',
  fPlaceHint: 'Počni upisivati mjesto ili grad…', fSearching: 'Tražim…', fNoRes: 'Nema pronađenih mjesta',
  errPlace: 'Odaberi mjesto s popisa prijedloga ili unesi koordinate.',
  tabEvents: 'Događaji na nebu',
  exBtn: 'Spremi sliku karte', exTitle: 'Moje pravo nebo rođenja',
  evPlT: 'Planeti večeras', evPlSub: p => `Gledano iz: ${p}. Vremena vrijede za večerašnje tamne sate.`,
  evBest: (tm, dir, a) => `Najbolje oko ${tm}, ${a}° iznad horizonta na ${dir}.`,
  evNot: 'Večeras se ne vidi: preblizu je Suncu ili ispod horizonta.',
  evEve: 'Večernje nebo', evMorn: 'Jutarnje nebo', evAll: 'Gore većinu noći',
  evEye: 'Golim okom', evBino: 'Treba dalekozor', evScope: 'Treba teleskop',
  evMag: m => `magnituda ${m}`, evFact: 'Još jedna činjenica', evDyk: 'Jesi li znao?',
  ecT: 'Pomrčine', ecSub: 'Sljedeće pomrčine vidljive s tvoje lokacije.',
  ecName: (body, kind) => body === 'sun' ? `${{ partial: 'Djelomična', annular: 'Prstenasta', total: 'Potpuna' }[kind]} pomrčina Sunca` : `${{ partial: 'Djelomična', total: 'Potpuna', penumbral: 'Polusjena' }[kind] === 'Polusjena' ? 'Polusjena pomrčina Mjeseca' : { partial: 'Djelomična', total: 'Potpuna' }[kind] + ' pomrčina Mjeseca'}`,
  ecSol: (p, tm) => `Do ${p} % Sunca prekriveno, maksimum u ${tm}.`,
  ecLun: (tm, a) => `Maksimum u ${tm}, Mjesec ${a}° iznad horizonta.`,
  ecIn: d => d === 0 ? 'danas' : d === 1 ? 'sutra' : `za ${d} dana`,
  ecWarn: 'Nikad ne gledaj u Sunce bez certificiranih naočala za pomrčinu, čak ni kad je većinom prekriveno.',
  ecNone: 'U sljedeće tri godine s ovog mjesta nema vidljive pomrčine.',
  ecBirthT: 'Tvoja pomrčina rođenja',
  ecBirth: (name, date, d) => d === 0 ? `Na sam dan tvog rođenja bila je pomrčina: ${name}, ${date}.` : `Pomrčina najbliža tvom rođenju: ${name}, ${date}, ${Math.abs(d)} dana ${d < 0 ? 'prije' : 'nakon'} rođenja.`,
  ecWhere: (lat, lon) => `Središte njezina puta bilo je blizu ${lat}, ${lon}.`,
  enT: 'Bliski susreti', enSub: 'Kad Mjesec, Sunce ili planet prolazi pokraj nekog blaga dubokog neba.',
  enBirthT: 'U trenutku rođenja', enNextT: 'U sljedećih 60 dana',
  enNone: 'U trenutku tvog rođenja nije bilo bliskih susreta: nebo je držalo pristojnu udaljenost.', enNoneSoon: 'U sljedećih 60 dana ništa ne prolazi blizu.',
  enOcc: (b, o) => `${b} prekriva: ${o}`, enNear: (b, o, d) => `${b} prolazi ${d}° od objekta ${o}`, enTow: (b, o, d) => `${b} gleda prema objektu ${o}, ${d}° dalje`,
  enMeans: 'Za tebe', enImg: 'Slika', enChart: 'Karta neba', enOn: d => d,
  pgLink: 'Vodiči kroz zviježđa', pgLinkSub: 'Pravi datumi, činjenice i horoskop za svih 13 zviježđa na Sunčevoj putanji.',
  pgTitle: n => `${n}: pravi datumi Sunca, činjenice i horoskop`,
  pgDesc: (n, a, b) => `Sunce je stvarno u zviježđu ${n} od ${a} do ${b}. Pravi datumi prema IAU granicama, mitovi, zvijezde, objekti dubokog neba i preračunati horoskop.`,
  pgDates: y => `Kada je Sunce stvarno ovdje (${y}.)`, pgSign: 'Datumi horoskopskog znaka',
  pgNoSign: 'Uopće ga nema u horoskopu: zodijak s dvanaest znakova ga preskače.',
  pgWidth: (w, d) => `${w}° Sunčeve putanje, otprilike ${d} dana.`, pgArea: a => `${a} kvadratnih stupnjeva neba`,
  pgStars: 'Najsjajnije zvijezde', pgObjs: 'Vrijedi pogledati', pgMyth: 'Priča', pgFact: 'Stvarna činjenica',
  pgHoro: 'Horoskop', pgSunL: 'Sunce ovdje', pgMoonL: 'Mjesec ovdje', pgRiseL: 'Podznak ovdje', pgStyle: 'Planeti ovdje djeluju',
  pgCta: 'Pronađi svoj pravi znak', pgOthers: 'Ostala zviježđa', pgHome: 'Kalkulator'
});

const HR_MYTH = {
  Ari: 'Ovan sa zlatnim runom koji je Friksa prenio preko mora na sigurno. Njegovo runo postalo je nagrada po koju su isplovili Jazon i Argonauti.',
  Tau: 'Zeus prerušen u bijelog bika, koji je princezu Europu prenio preko mora na Kretu. Na nebu je nacrtana samo prednja polovica bika.',
  Gem: 'Blizanci Kastor i Poluks. Kad je smrtni Kastor umro, besmrtni Poluks zatražio je da s njim podijeli besmrtnost, pa braća izmjenično borave u podzemlju i na Olimpu.',
  Cnc: 'Rak kojeg je Hera poslala da ometa Herakla dok se borio s Hidrom. Heraklo ga je zgazio, a Hera ga je zbog odanosti postavila među zvijezde.',
  Leo: 'Nemejski lav, čiju kožu nije moglo probiti nikakvo oružje. Heraklo ga je zadavio u svom prvom junačkom zadatku i otada nosio njegovu kožu kao oklop.',
  Vir: 'Božica žetve, najčešće Astreja ili Perzefona, s klasom žita u ruci. Ime njezine najsjajnije zvijezde, Spika, znači upravo to: klas.',
  Lib: 'Jedini lik u zodijaku koji je predmet, a ne biće: vaga pravde koju drži Astreja iz susjedne Djevice. Njezine su zvijezde nekoć bile Škorpionova kliješta.',
  Sco: 'Škorpion koji je ubio velikog lovca Oriona. Bogovi su ih postavili na suprotne strane neba, pa Orion zalazi kad Škorpion izlazi.',
  Oph: 'Asklepije, iscjelitelj toliko vješt da je mogao oživjeti mrtve. Zeus ga je ubio da smrtnici ostanu smrtni, a zatim ga postavio na nebo sa zmijom u rukama, koja je i danas simbol medicine.',
  Sgr: 'Kentaur strijelac, najčešće Krot, izumitelj streličarstva, koji cilja u srce Škorpiona. Za astronome njegova strijela pokazuje prema središtu naše galaksije.',
  Cap: 'Morski jarac, pola jarac, pola riba, naslijeđen iz babilonske astronomije. Grci su pričali kako je Pan skočio u Nil i napola se pretvorio u ribu da pobjegne čudovištu Tifonu.',
  Aqr: 'Ganimed, trojanski mladić kojeg je Zeus odnio na Olimp da bogovima toči piće. Na nebu izlijeva vrč vode koja teče prema Južnoj ribi.',
  Psc: 'Afrodita i njezin sin Eros, koji su se pretvorili u ribe i povezali uzicom kako se ne bi izgubili dok su bježali od Tifona.'
};
for (const s in HR_MYTH) I18N.hr.con[s].myth = HR_MYTH[s];

I18N.hr.facts = {
  Mercury: ['Godina na Merkuru traje 88 zemaljskih dana, a jedan dan od izlaska do izlaska Sunca traje 176.', 'Temperatura se kreće od oko 430 °C danju do −180 °C noću.', 'Nema mjesece i gotovo nema atmosferu.', 'Njegova željezna jezgra seže do oko 85 % polumjera planeta.', 'Najbliži je Suncu, ali nije najtopliji planet: to je Venera.', 'Krateri blizu polova, u koje Sunce nikad ne dopire, skrivaju vodeni led.', 'Polagano zakretanje njegove putanje bilo je jedna od prvih potvrda Einsteinove opće teorije relativnosti.', 'Malo je veći od našeg Mjeseca i manji od Jupiterova mjeseca Ganimeda.', 'Nikad se ne udalji više od oko 28° od Sunca, pa ga traži nisko u sumraku.', 'NASA-ina letjelica MESSENGER kružila je oko njega od 2011. do 2015.; sljedeći posjetitelj je BepiColombo agencija ESA i JAXA.'],
  Venus: ['Dan na Veneri (243 zemaljska dana) dulji je od njezine godine (225 dana).', 'Vrti se unatrag, pa tamo Sunce izlazi na zapadu.', 'Površina joj je oko 465 °C, dovoljno vruća da rastali olovo.', 'Tlak na površini oko 92 puta je veći od zemaljskog, kao 900 m ispod mora.', 'Njezini oblaci sastoje se od kapljica sumporne kiseline.', 'Nakon Mjeseca, najsjajniji je prirodni objekt na noćnom nebu.', 'Gotovo je Zemljin blizanac po veličini, s 95 % našeg promjera.', 'Ima mijene kao Mjesec; Galilejevo opažanje mijena poduprlo je heliocentrični model.', 'Sovjetski lender Venera 13 izdržao je 127 minuta na njezinoj površini 1982.', 'Nema mjesece ni globalno magnetsko polje.'],
  Mars: ['Olympus Mons visok je oko 22 km, otprilike dva i pol puta više od Everesta.', 'Kanjon Valles Marineris dug je oko 4000 km.', 'Crvenu boju daje mu željezni oksid, hrđa, u prašini.', 'Marsovski dan traje oko 24 sata i 40 minuta.', 'Njegova dva mala mjeseca, Fobos i Deimos, možda su uhvaćeni asteroidi ili ostaci nekog sudara.', 'Fobos se polako spiralno približava Marsu i raspast će se za nekoliko desetaka milijuna godina.', 'Prašinske oluje mogu tjednima prekrivati cijeli planet.', 'Gravitacija mu je oko 38 % zemaljske.', 'Vodeni led nalazi se u polarnim kapama i ispod površine.', 'Svakih 26 mjeseci Zemlja prestigne Mars i tada je najsjajniji.'],
  Jupiter: ['Više je nego dvostruko masivniji od svih ostalih planeta zajedno.', 'Velika crvena pjega je oluja šira od Zemlje, koja se prati barem od 1830-ih.', 'Dan traje manje od 10 sati, najkraće od svih planeta.', 'Njegova četiri najveća mjeseca otkrio je Galileo 1610.', 'Ganimed je najveći mjesec u Sunčevu sustavu, veći od Merkura.', 'Io je vulkanski najaktivniji poznati svijet.', 'Europa ispod ledene kore skriva slani ocean.', 'Ima slabe prstenove, koje je 1979. otkrio Voyager 1.', 'Ima najjače magnetsko polje od svih planeta.', 'Sunčevoj svjetlosti treba oko 43 minute da stigne do njega.'],
  Saturn: ['Gustoća mu je manja od gustoće vode: plutao bi u dovoljno velikoj kadi.', 'Prstenovi su široki više od 270 000 km, a većinom debeli samo desetak metara.', 'Prstenovi su većinom od vodenog leda.', 'Oko njegova sjevernog pola kruži mlazna struja u obliku šesterokuta.', 'Njegov mjesec Titan ima gustu atmosferu i jezera tekućeg metana.', 'Njegov mjesec Enceladus izbacuje vodu u svemir iz skrivenog oceana.', 'Ima više poznatih mjeseca od bilo kojeg drugog planeta.', 'Vjetrovi blizu ekvatora dosežu oko 1800 km/h.', 'Galileo je prstenove vidio 1610., ali mislio je da su „uši”; Huygens ih je objasnio desetljećima kasnije.', 'Svakih 13 do 15 godina prstenovi su nam okrenuti bridom i gotovo nestanu.'],
  Uranus: ['Nagnut je 98° na bok, pa se kotrlja oko Sunca.', 'Svaki pol ima oko 42 godine sunčeve svjetlosti, a zatim 42 godine tame.', 'Prvi je planet otkriven teleskopom, a otkrio ga je William Herschel 1781.', 'Herschel ga je htio nazvati „Georgeova zvijezda”, po kralju Georgeu III.', 'Plavozelenu boju daje mu metan koji upija crvenu svjetlost.', 'Ima najhladniju atmosferu od svih planeta, do oko −224 °C.', 'Njegovi mjeseci nose imena likova iz djela Shakespearea i Alexandera Popea.', 'Njegovih 13 poznatih prstenova otkriveno je 1977., kad su zaklonili svjetlost jedne zvijezde.', 'Posjetila ga je samo jedna letjelica: Voyager 2, 1986.', 'S magnitudom oko 5,7 jedva se vidi golim okom pod vrlo tamnim nebom.'],
  Neptune: ['Najprije je pronađen matematikom: predvidio ga je Le Verrier, a uočio Galle 1846.', 'Galileo ga je vjerojatno vidio 1612. i zabilježio kao zvijezdu.', 'Ima najbrže vjetrove u Sunčevu sustavu, preko 2000 km/h.', 'Jedna neptunska godina traje oko 165 zemaljskih godina.', 'Njegov najveći mjesec, Triton, kruži unatrag i vjerojatno je uhvaćen iz Kuiperova pojasa.', 'Na Tritonu postoje gejziri dušika.', 'Posjetio ga je samo Voyager 2, 1989.', 'Isijava oko 2,6 puta više energije nego što prima od Sunca.', 'Sunčevoj svjetlosti treba oko četiri sata da stigne do njega.', 'Preslab je za golo oko; treba ti dalekozor ili teleskop.']
};

I18N.hr.dso = {
  pleiades: { n: 'Plejade (M45)', ty: 'Otvoreni zvjezdani skup · 444 svjetlosne godine', f: ['Jedan od najbližih zvjezdanih skupova, nastao prije oko 100 milijuna godina.', 'Većina ljudi vidi šest zvijezda, a pod tamnim nebom vidi se više od desetak. U Japanu se zove Subaru.'], hs: 'Privlačiš ljude: planet ovdje osvjetljava tvoje društvo i tvoj dar da okupiš ekipu.' },
  hyades: { n: 'Hijade i Aldebaran', ty: 'Otvoreni zvjezdani skup · 153 svjetlosne godine', f: ['Najbliži otvoreni skup Zemlji, koji oblikuje slovo V na Bikovoj glavi.', 'Aldebaran nije član skupa: nalazi se ispred njega, na manje od pola udaljenosti.'], hs: 'Pripadaš svojoj ekipi, a opet se ističeš.' },
  crab: { n: 'Rakovica (M1)', ty: 'Ostatak supernove · 6500 svjetlosnih godina', f: ['Ostaci zvijezde čiju su eksploziju kineski astronomi zabilježili 1054.', 'U njezinu središtu pulsar se okrene 30 puta u sekundi.'], hs: 'Preobrazba nakon velikog praska: obnoviš se brže i sjajnije nego što itko očekuje.' },
  m35: { n: 'M35', ty: 'Otvoreni zvjezdani skup · 2800 svjetlosnih godina', f: ['Bogat skup od nekoliko stotina zvijezda kod stopala Blizanaca.', 'U istom vidnom polju teleskopa nalazi se NGC 2158, puno stariji i udaljeniji skup.'], hs: 'Istim pogledom vidiš i detalje i širu sliku.' },
  beehive: { n: 'Jaslice (M44)', ty: 'Otvoreni zvjezdani skup · 577 svjetlosnih godina', f: ['Golim okom maglovita mrlja; Galilejev teleskop razlučio ju je na četrdesetak zvijezda.', 'Oko nekoliko njegovih zvijezda pronađeni su planeti.'], hs: 'Užurbano, produktivno, slatko: planet ovdje pretvara tvoju energiju u timski rad.' },
  regulus: { n: 'Regul', ty: 'Zvijezda · 79 svjetlosnih godina', f: ['„Mali kralj” vrti se toliko brzo da je na ekvatoru ispupčen.', 'Leži gotovo na ekliptici, pa pokraj njega često prolaze Mjesec i planeti.'], hs: 'Kraljevski dodir: vodstvo ti dolazi prirodno kad je ova zvijezda osvijetljena.' },
  leo1: { n: 'Skupina Lav I (M95, M96, M105)', ty: 'Skupina galaktika · 35 milijuna svjetlosnih godina', f: ['Tri sjajne galaktike unutar nekoliko stupnjeva, ispod Lavova trbuha.', 'Divovski prsten vodika, Lavov prsten, obavija dio skupine.'], hs: 'Snaga u broju: najbolje ideje rastu kad ih podijeliš s malom, provjerenom ekipom.' },
  leotrio: { n: 'Lavov trio', ty: 'Galaktike u međudjelovanju · 35 milijuna svjetlosnih godina', f: ['M65, M66 i NGC 3628 gravitacijski vuku jedna drugu.', 'NGC 3628, „galaktika hamburger”, vuče za sobom plimni rep nastao u tom susretu.'], hs: 'Cvjetaš u živim prijateljstvima, uz malo prijateljskog rivalstva.' },
  virgo: { n: 'Virgin skup i M87', ty: 'Skup galaktika · 54 milijuna svjetlosnih godina', f: ['Više od tisuću galaktika, srce našeg Lokalnog superskupa.', 'Crna rupa u M87 prva je ikad snimljena, teleskopom Event Horizon 2019.'], hs: 'Gledaš duboko: iza svakodnevnog kaosa osjećaš veću strukturu.' },
  sombrero: { n: 'Galaktika Sombrero (M104)', ty: 'Spiralna galaktika · 30 milijuna svjetlosnih godina', f: ['Vidimo je gotovo bočno, pa njezina prašinska pruga izgleda kao obod šešira.', 'Njezina središnja crna rupa teška je oko milijardu Sunaca.'], hs: 'Stil sa sadržajem: mirna, elegantna površina koja skriva pravu dubinu.' },
  spica: { n: 'Spika', ty: 'Dvojna zvijezda · 250 svjetlosnih godina', f: ['Dvije vruće zvijezde kruže jedna oko druge svaka četiri dana, toliko blizu da su obje jajolike.', 'Hiparh je otkrio precesiju djelomično uspoređujući Spikin položaj sa starijim zapisima.'], hs: 'Vrijeme žetve: trud koji si ranije posadio sada se isplaćuje.' },
  antares: { n: 'Antares i oblaci Rho Ophiuchi', ty: 'Crveni superdiv · 550 svjetlosnih godina', f: ['Kad bi bio na mjestu Sunca, Antares bi progutao Marsovu putanju.', 'Pokraj njega su oblaci Rho Ophiuchi, jedno od najbližih zvjezdanih rodilišta, udaljeno oko 400 svjetlosnih godina.'], hs: 'Veliko srce, veliki osjećaji: intenzitet postaje tvoje gorivo, a ne tvoja oluja.' },
  lagoon: { n: 'Maglica Laguna (M8)', ty: 'Maglica u kojoj nastaju zvijezde · oko 5000 svjetlosnih godina', f: ['Užareni oblak vodika u kojem se upravo sada rađaju nove zvijezde.', 'S tamnih mjesta vidi se golim okom kao slaba siva mrlja.'], hs: 'Kreativno sazrijevanje: nešto novo nastaje; daj mu prostora prije nego što ga pokažeš.' },
  trifid: { n: 'Maglica Trifid (M20)', ty: 'Maglica · oko 5000 svjetlosnih godina', f: ['Tri vrste maglica u jednoj: emisijska, refleksijska i tamna.', 'Tamne pruge prašine dijele je na tri dijela, otud i ime.'], hs: 'Mnogo tvojih strana: vatren, nježan i tajanstven u istom danu.' },
  gc: { n: 'Središte galaksije (Sgr A*)', ty: 'Supermasivna crna rupa · 26 000 svjetlosnih godina', f: ['U središtu Mliječne staze nalazi se crna rupa od oko četiri milijuna Sunaca.', 'Zvijezde koje kruže oko nje otkrile su njezinu masu, za što je dodijeljena Nobelova nagrada za fiziku 2020.'], hs: 'Gravitacija: ljudi kruže oko tebe; mudro koristi tu privlačnost.' },
  m22: { n: 'M22', ty: 'Kuglasti skup · 10 600 svjetlosnih godina', f: ['Jedan od prvih ikad otkrivenih kuglastih skupova, 1665.', 'Sadrži čak i planetarnu maglicu, što je rijetkost u kuglastom skupu.'], hs: 'Stara mudrost: pitaj nekog starijeg; odgovor će biti bolji nego što očekuješ.' },
  saturnneb: { n: 'Maglica Saturn (NGC 7009)', ty: 'Planetarna maglica', f: ['Užarena ljuska umiruće zvijezde slične Suncu, nazvana po obliku nalik prstenu.', 'Otkrio ju je William Herschel 1782.'], hs: 'Elegantni krajevi: kad pustiš nešto staro, otvaraš prostor za novo poglavlje.' },
  helix: { n: 'Maglica Helix (NGC 7293)', ty: 'Planetarna maglica · 700 svjetlosnih godina', f: ['Jedna od najbližih planetarnih maglica, prozvana „Božje oko”.', 'Njezin glavni prsten širok je oko dvije svjetlosne godine.'], hs: 'Netko te gleda: netko ti posvećuje više pažnje nego što misliš.' },
  phantom: { n: 'Galaktika Fantom (M74)', ty: 'Spiralna galaktika · 32 milijuna svjetlosnih godina', f: ['Gotovo savršeno licem okrenuta spiralna galaktika „velikog dizajna”.', 'Poznata je po tome što je slaba za svoju veličinu, otud i ime.'], hs: 'Tiha prisutnost: tvoj utjecaj najbolje djeluje iza kulisa.' }
};
const HR_POSS = { Sun: ['Tvoje', 'njihovo'], Moon: ['Tvoj', 'njihov'], Mercury: ['Tvoj', 'njihov'], Venus: ['Tvoja', 'njihova'], Mars: ['Tvoj', 'njihov'] };
Object.assign(I18N.hr.t, {
  stWas: 'Sunce je bilo',
  card: ['S', 'I', 'J', 'Z'],
  mapQ: ['planetarij', 'zvjezdarnica', 'astronomsko društvo'],
  mLabel: (a, b, pa, pb, name) => `${HR_POSS[pa][0]} ${a} i ${HR_POSS[pb][1]} ${b}${name ? ` (${name})` : ''}`
});

Object.assign(I18N.hr.t, {
  cRise: 'Pravi podznak', riseLbl: 'Podznak', riseSub: 'izlazno zviježđe',
  riseExp: 'Zviježđe koje je, na putanji Sunca, izlazilo na istočnom horizontu u trenutku tvog rođenja: astronomska inačica astrološkog podznaka.',
  fRemember: 'Zapamti moje podatke na ovom uređaju', fNew: 'Novi horoskop',
  fCoordHint: 'Koristi decimalne stupnjeve. Sjever i istok su pozitivni, jug i zapad negativni. Primjer: Đakovo 45.31, 18.41 · New York 40.71, −74.01. Oba broja možeš zalijepiti u prvo polje.',
  tabEvents: 'Nebo večeras', genT: 'Planeti tvoje generacije', genSub: 'Ovi planeti putuju sporo, pa njihove položaje dijeliš s većinom ljudi rođenih u istom razdoblju.', exT1: 'Tropski znak (klasični horoskop)', exD1: 'Dvanaest jednakih dijelova od 30°, brojeno od proljetne ravnodnevice. Kalendar, ne nebo.',
  exT2: 'Zviježđe (pravi horoskop)', lgOld: 'Tropski znakovi, jednakih 30° (klasični horoskop)', lgReal: 'IAU zviježđa, stvarne širine (pravi horoskop)', domePlay: '▶ Pokreni nebo', domePause: '❚❚ Pauza', exD2: 'Stvarne zvijezde iza Sunca: trinaest područja različite širine, sa službenim granicama IAU.',
  readT: 'Kako čitati kartu',
  readL: ['Vanjski prsten: 12 tropskih znakova, svaki točno 30°.', 'Unutarnji prsten: 13 pravih zviježđa, svako široko koliko stvarno jest.', 'Obojeni dio: zviježđe u kojem je bilo Sunce kad si se rodio.', 'Zatamnjena donja polovica: nebo ispod horizonta u trenutku tvog rođenja. Narančasta točka lijevo je istok, gdje je izlazio tvoj pravi podznak. Oboje se vidi samo ako upišeš vrijeme rođenja.', 'Krugići: Sunce, Mjesec i planeti na stvarnim položajima. Dodirni ili prijeđi mišem za detalje. U sredini je godina.']
});
// Daily horoscope banks. A leading '+' marks a high-energy line, '-' a low-energy line; the generator never mixes the two.
I18N.hr.hz = {
  moonIn: (s, name) => ({ Ari: 'u Ovnu', Tau: 'u Biku', Gem: 'u Blizancima', Cnc: 'u Raku', Leo: 'u Lavu', Vir: 'u Djevici', Lib: 'u Vagi', Sco: 'u Škorpionu', Oph: 'u Zmijonoscu', Sgr: 'u Strijelcu', Cap: 'u Jarcu', Aqr: 'u Vodenjaku', Psc: 'u Ribama' })[s] || `u zviježđu ${name}`,
  rel: (moonIn, s) => {
    const zv = n => ['', 'jedno zviježđe', 'dva zviježđa', 'tri zviježđa', 'četiri zviježđa', 'pet zviježđa'][n];
    if (s === 0) return `Mjesec je danas ${moonIn}, istom zviježđu u kojem je bilo tvoje Sunce.`;
    if (s === 6 || s === 7) return `Mjesec je danas ${moonIn}, na suprotnoj strani neba od tvog Sunca.`;
    return s < 6 ? `Mjesec je danas ${moonIn}, ${zv(s)} ispred tvog Sunca.` : `Mjesec je danas ${moonIn}, ${zv(13 - s)} iza tvog Sunca.`;
  },
  lead: (P, k, np, short) => {
    const g = { Sun: 'tvog Sunca', Moon: 'tvog Mjeseca', Asc: 'tvog podznaka' }[np], d = { Sun: 'tvom Suncu', Moon: 'tvom Mjesecu', Asc: 'tvom podznaku' }[np], i = { Sun: 'tvojim Suncem', Moon: 'tvojim Mjesecom', Asc: 'tvojim podznakom' }[np];
    const dn = '';
    return [`${P}${dn} prolazi preko ${g}`, `${P}${dn} daje blagi poticaj ${d}`, `${P}${dn} stvara napetost s ${i}`, `${P}${dn} lijepo surađuje s ${i}`, `${P}${dn} stoji nasuprot ${d}`][k] + (short ? '' : '.');
  },
  aspName: ['spoj', 'sekstil', 'kvadrat', 'trigon', 'opozicija'],
  zone: [
    ['Energija je na tvojoj strani; dan je za tebe i tvoje planove.', 'Osjećaš se više kao ti nego inače, pa to i pokaži.', 'Pravi trenutak da sebe staviš na prvo mjesto.', 'Novi počeci danas imaju posebnu snagu.', 'Tvoja prisutnost danas se osjeća.'],
    ['Fokus je na novcu, stvarima i udobnosti.', 'Pravi trenutak da središ financije ili se počastiš nečim sitnim.', '-Tijelo traži malo mira i dobru hranu.', 'Razmisli što ti stvarno vrijedi, i u novcu i u vremenu.', 'Mala kupnja mogla bi ti donijeti veliko zadovoljstvo.'],
    ['Dan je za poruke, pozive i kratke izlete.', 'Razgovori s ljudima iz tvoje okoline danas vrijede.', 'Radoznalost vodi, pa nauči nešto novo.', 'Netko s posla ili iz susjedstva mogao bi te nasmijati.', 'Kratka šetnja danas razbistri glavu.'],
    ['Dom i obitelj traže tvoju pažnju.', '-Pravi trenutak za sređivanje stana ili mirnu večer kod kuće.', 'Javi se nekome iz obitelji.', 'Korijeni i uspomene danas su ti važniji nego inače.', 'Napravi svoj prostor malo ugodnijim.'],
    ['+Dan je za zabavu, igru i kreativnost.', '+Flert i druženje danas idu lako.', '+Napravi nešto samo zato što ti je zabavno.', 'Kreativna ideja danas traži da je isprobaš.', '+Izađi i smij se; to je danas produktivno.'],
    ['Fokus je na poslu, rutini i zdravlju.', 'Pravi trenutak da očistiš popis obaveza.', 'Malo reda danas donosi puno mira.', 'Male navike danas rade velike stvari.', 'Pobrini se za tijelo: voda, hrana, kretanje.'],
    ['Dan pripada drugima: partnerima, prijateljima i suradnicima.', 'Odnosi su u fokusu, pa slušaj više nego što govoriš.', 'Netko blizak treba tvoju pažnju.', 'Suradnja danas donosi više od samostalne akcije.', 'Ono što ti drugi danas zrcale govori puno o tebi.'],
    ['Dan je za dublje razgovore i zajedničke financije.', 'Stvari ispod površine izlaze na vidjelo.', 'Pravi trenutak da pustiš nešto što te koči.', 'Iskren razgovor danas može promijeniti odnos nabolje.', 'Pogledaj zajedničke račune i obaveze.'],
    ['Pogled seže daleko: putovanja, učenje, velika slika.', 'Pravi trenutak za planiranje puta ili upis tečaja.', 'Ideja iz neočekivanog izvora danas vrijedi zlata.', 'Pročitaj nešto što ti širi pogled.', 'Razgovor s nekim iz druge kulture danas te obogaćuje.'],
    ['Karijera i ugled su u fokusu.', 'Pravi trenutak da se pokažeš onima koji odlučuju.', 'Radi na dugoročnom cilju, makar i malim korakom.', 'Tvoj trud na poslu danas je vidljiviji nego inače.', 'Razmisli gdje želiš biti za godinu dana.'],
    ['+Prijatelji i ekipa donose dobru energiju.', '+Pravi trenutak za druženje ili zajednički projekt.', 'Tvoja ideja mogla bi se svidjeti cijeloj ekipi.', 'Javi se nekome koga dugo ne viđaš.', 'Zajedničke želje danas se lakše ostvaruju.'],
    ['-Dan je za odmor, povlačenje i snove.', '-Treba ti malo samoće da napuniš baterije.', '-Intuicija je jaka; zapiši što sanjaš.', '-Tiho i polako danas je pravi tempo.', '-Pravi trenutak za meditaciju, šetnju ili rani odlazak na spavanje.'],
    ['Jedan se ciklus bliži kraju, pa završi ono što je ostalo otvoreno.', '-Usporiti je danas pametno, a ne lijeno.', 'Pripremi teren za novi početak.', 'Pospremi, otpiši i zatvori stare teme.', '-Daj si vremena prije nego kreneš u novo.']
  ],
  tr: {
    Sun: {
      conj: ['+Danas su reflektori na tebi, sviđalo ti se to ili ne.', '+Energije imaš više nego inače; potroši je na nešto svoje.', 'Pravi trenutak da kažeš što želiš, jasno i naglas.', 'Dan je da budeš ono što jesi, bez isprike.', '+Ljudi te danas lakše primjećuju, pa to iskoristi.', 'Tvoji ciljevi danas imaju vjetar u leđa.'],
      good: ['Stvari idu u tvom smjeru bez puno guranja.', 'Ljudi danas lakše primjećuju ono što radiš dobro.', 'Samopouzdanje je na dobroj razini; iskoristi ga za nešto što odgađaš.', 'Lako ti je biti ono što jesi, a to se drugima sviđa.', 'Mali uspjeh danas mogao bi ti popraviti cijeli tjedan.', 'Dobro je vrijeme da nekome pokažeš na čemu radiš.'],
      hard: ['Možeš se sudariti s nečijim egom, ili s vlastitim.', '-Umor dolazi brže nego inače, pa se ne troši na tuđe drame.', 'Ono što želiš i ono što se od tebe očekuje danas se ne poklapaju. Izaberi jedno.', 'Ne moraš danas svima dokazivati da si u pravu.', '-Ako ti se čini da sve ide sporo, ne forsiraj.', 'Netko bi ti mogao osporiti plan; saslušaj, pa odluči.']
    },
    Moon: {
      conj: ['Osjećaji su danas blizu površine, i to je u redu.', 'Intuicija ti je oštra, pa vjeruj prvom dojmu.', '-Treba ti malo topline i poznatog, pa si to i priušti.', 'Danas ćeš lakše osjetiti što ti stvarno treba.', 'Raspoloženje ti danas jako ovisi o ljudima oko tebe, pa biraj društvo.', '-Večer kod kuće danas zvuči bolje nego inače.'],
      good: ['Raspoloženje je mirno i lako se slažeš s ljudima.', 'Pravi trenutak za razgovor s nekim bliskim.', 'Sitnice danas lako popravljaju dan.', 'Lako ti je danas razumjeti druge, pa im to i pokaži.', 'Danas ti je ugodno u vlastitoj koži.', 'Netko bi te danas mogao lijepo iznenaditi.'],
      hard: ['Raspoloženje ti može skakati, pa ne donosi velike odluke na brzinu.', 'Sitnice te danas lakše iziritiraju nego inače.', 'Ako ti nešto smeta, reci to mirno umjesto da kuhaš u sebi.', '-Danas ti treba više odmora nego što misliš.', 'Ne uzimaj tuđe raspoloženje k srcu.', 'Emocije su glasne, ali ne moraš svaku poslušati.']
    },
    Mercury: {
      conj: ['Glava radi brzo: zapiši ideje prije nego pobjegnu.', 'Pravi trenutak za važnu poruku, poziv ili dogovor.', 'Puno je razgovora i informacija, pa izdvoji ono bitno.', 'Danas ćeš lako pronaći prave riječi.', 'Radoznalost ti je jaka; pitaj ono što te zanima.', 'Dobar je trenutak za učenje ili čitanje nečeg novog.'],
      good: ['Riječi ti danas sjedaju na pravo mjesto.', 'Lako ti idu učenje, planiranje i papirologija.', 'Jedan razgovor mogao bi riješiti nešto što dugo visi.', 'Pregovori i dogovori danas idu glatko.', 'Ljudi danas lako shvaćaju tvoja objašnjenja.', 'Mala ideja iz razgovora mogla bi narasti u nešto veće.'],
      hard: ['Pročitaj poruku dvaput prije nego je pošalješ.', 'Danas je lako krivo shvatiti ili biti krivo shvaćen.', 'Ne potpisuj ništa bez provjere i ne svađaj se preko chata.', 'Provjeri termine i adrese; sitne greške danas vrebaju.', 'Ako rasprava krene u krug, stani i nastavi sutra.', 'Tehnika bi mogla zezati, pa spremi ono na čemu radiš.']
    },
    Venus: {
      conj: ['+Šarm ti je danas na vrhuncu i netko će to primijetiti.', '+Pravi dan za nešto lijepo: druženje, glazbu, dobru hranu.', '+Privlačiš ljude bez truda, pa reci da pozivu.', 'Danas je lako vidjeti ljepotu u malim stvarima.', 'Dobar je trenutak da nekome kažeš što ti znači.', 'Ukus ti je danas posebno dobar; vjeruj mu.'],
      good: ['Odnosi teku glatko, pa je ovo dobar trenutak za izlazak ili pomirenje.', 'Ukus ti je danas nepogrešiv, i za stvari i za ljude.', 'Mala gesta pažnje danas vrijedi više nego inače.', 'Kompliment koji danas daš vratit će ti se.', 'Novac i užitak danas su u ravnoteži.', 'Netko ti danas želi učiniti nešto lijepo; dopusti to.'],
      hard: ['Pazi na kupnju iz hira; novčanik će ti zahvaliti.', 'U odnosima se može pojaviti mala ljubomora ili nesporazum.', 'Ne očekuj da drugi pogode što želiš, nego to reci.', 'Ne mjeri danas ljubav sitnicama; svi ponekad imaju lošiji dan.', 'Želja za ugodom mogla bi te odvući od obaveza.', 'Ako ti se čini da te netko zanemaruje, prvo pitaj.']
    },
    Mars: {
      conj: ['+Energije imaš za troje; usmjeri je prije nego ona usmjeri tebe.', '+Pravi dan za trening, selidbu namještaja ili težak zadatak.', '+Hrabrost je tu, pa je iskoristi za prvi korak.', '+Danas lako kreneš u akciju; samo pazi na tempo.', 'Strpljenje ti je kraće nego inače, pa biraj bitke.', '+Ono što dugo odgađaš danas se može riješiti u jednom potezu.'],
      good: ['+Ono što danas započneš ima dobar zalet.', '+Lako ćeš probiti otpor koji te dugo koči.', '+Dobar je trenutak za sport i sve što traži odlučnost.', 'Tvoja odlučnost danas drugima ulijeva povjerenje.', '+Tijelo ti je danas u dobroj formi; iskoristi to.', 'Danas lako završavaš ono što započneš.'],
      hard: ['Fitilj je kratak, pa broji do deset prije nego odgovoriš.', 'Ne žuri ni u prometu ni u raspravama.', 'Ljutnju pretvori u kretanje, a ne u poruku.', 'Pazi na ozljede pri sportu i dobro se zagrij.', 'Netko bi te mogao izazvati; ne moraš prihvatiti.', 'Nestrpljenje danas košta više nego što donosi.']
    },
    Jupiter: {
      conj: ['Prilike se danas same pojavljuju, pa im reci da.', 'Optimizam je na vrhuncu; sanjaj veliko, ali zapiši plan.', 'Dobar je trenutak za učenje nečeg novog ili planiranje puta.', 'Vrata koja su bila zatvorena mogla bi se odškrinuti.', 'Osjećaj da sve može biti bolje danas je opravdan.', 'Velik plan danas dobiva čvrst temelj.', 'Netko iskusniji mogao bi ti otvoriti put.', 'Vjera u sebe danas ti otvara nove mogućnosti.', 'Ovo je dobro razdoblje da razmisliš kamo dalje.', 'Danas lakše vidiš veliku sliku, i ona izgleda dobro.'],
      good: ['Sreća ti danas malo gura leđa.', 'Netko bi ti mogao ponuditi pomoć ili javiti dobru vijest.', 'Velikodušnost ti se danas vraća s kamatama.', 'Ono što pokreneš u ovom razdoblju lako raste.', 'Dobar je trenutak da tražiš povišicu, priliku ili preporuku.', 'Ljudi su danas skloniji reći da tvojim idejama.', 'Mala investicija u sebe sada se isplati.', 'Tvoj optimizam danas je zarazan.', 'Putovanje ili tečaj mogli bi ti donijeti više nego što očekuješ.', 'Danas lako pronalaziš saveznike.'],
      hard: ['Pazi da ne obećaš više nego što možeš.', 'Lako je pretjerati, s hranom, novcem ili planovima.', 'Ideja je dobra, ali zalogaj prevelik; podijeli je na manje korake.', 'Ne kupuj nešto samo zato što je na popustu.', 'Previše samopouzdanja danas može zasjeniti detalje.', 'Ne govori da svemu; odaberi ono što stvarno želiš.', 'Optimizam je dobar, ali provjeri brojke.', 'Ako nešto zvuči predobro, pitaj dvaput.', 'Veliki planovi traže i mali, dosadni rad.', 'Pazi da tuđa očekivanja ne narastu iznad tvojih mogućnosti.']
    },
    Saturn: {
      conj: ['Dan je za ozbiljne stvari i dugoročne odluke.', 'Odgovornost je teža nego inače, ali gradiš nešto što traje.', 'Struktura ti danas pomaže; napravi raspored i drži ga se.', 'Ovo razdoblje traži strpljenje, ali nagrađuje upornost.', 'Granice koje sada postaviš dugo će te štititi.', 'Vrijeme je da pospremiš ono što dugo odgađaš.', 'Rezultati dolaze sporo, ali ostaju.', '-Manje je danas više; fokusiraj se na jedno.', 'Ozbiljan razgovor danas može puno toga raščistiti.', 'Postavi si jedan jasan cilj za ovaj mjesec.'],
      good: ['Strpljenje se danas isplati: spori koraci, čvrsti temelji.', 'Dobar je trenutak za sređivanje obaveza i rokova.', 'Netko iskusniji mogao bi ti dati koristan savjet.', 'Trud koji sada ulažeš vidjet će se kasnije.', 'Disciplina ti danas ide lakše nego inače.', 'Dogovori koje danas sklopiš bit će čvrsti.', 'Ovo je dobro razdoblje za štednju i planiranje.', 'Ljudi danas cijene tvoju pouzdanost.', 'Stara obaveza mogla bi se konačno zatvoriti.', 'Mirno i sustavno danas dolaziš daleko.'],
      hard: ['Prepreke su danas spore, ali nisu trajne.', 'Osjećaj da sve ide teže je prolazan, pa nemoj odustati.', 'Ne preuzimaj tuđe obaveze samo zato što ih nitko drugi neće.', 'Rokovi pritišću; počni od najvažnijeg.', '-Ne budi prestrog prema sebi; odmor je dio posla.', 'Kritika danas može boljeti, ali u njoj ima istine.', 'Ako nešto kasni, to nije nužno tvoja krivnja.', 'Pravila danas nisu na tvojoj strani, pa se strpi.', 'Odluka koju odgađaš neće postati lakša čekanjem.', 'Tvrdoglavost danas samo usporava stvari.']
    }
  },
  phase: { 0: 'Mlađak je, dobar trenutak za novi početak ili novu naviku.', 4: 'Pun je Mjesec: stvari izlaze na površinu, a energija je visoka.' },
  quiet: ['Danas nema jakih planetarnih utjecaja na tvoj horoskop, pa je dan tvoj da ga oblikuješ.', '-Nebo ti danas ništa ne nameće; vrijeme je za rutinu i odmor.', 'Miran dan bez jakih utjecaja, iskoristi ga za ono što voliš.', 'Planeti ti danas ostavljaju slobodne ruke.', 'Bez velikih utjecaja danas sve ovisi o tebi.'],
  todayBody: { Moon: 'Mjesec' }
};
Object.assign(I18N.hr.t, {
  profT: n => `Tvoj profil: ${n}`, strT: 'Jake strane', wkT: 'Pazi na', loveT: 'Ljubav', workT: 'Posao',
  needTime: 'Za detaljniji horoskop upiši vrijeme rođenja. Bez njega ne možemo odrediti tvoj pravi podznak, a Mjesec može biti pomaknut i do jednog zviježđa.'
});
I18N.hr.life = {
  Ari: { p: 'Ovan je pokretač neba. Krećeš prvi i razmišljaš usput, a tvoj zanos pokreće i druge. Voliš izazove, brze rezultate i iskrene odgovore. Čekanje ti je najmrža aktivnost.', s: ['hrabrost', 'inicijativa', 'iskrenost'], w: ['nestrpljivost', 'brza ljutnja', 'nedovršeni projekti'], l: 'Zaljubljuješ se brzo i to otvoreno pokazuješ. Treba ti netko tko drži tempo i ne igra igrice.', k: 'Najbolje ti ide kad nešto treba pokrenuti. Dobro ti leže novi projekti, prodaja, sport i sve što ima jasan početak.' },
  Tau: { p: 'Bik je postojan i osjetilan. Gradiš polako i čuvaš ono što izgradiš. Važni su ti udobnost, dobra hrana, ljepota i pouzdanost, a ljudi ti vjeruju jer ne mijenjaš mišljenje svaki tjedan.', s: ['strpljenje', 'odanost', 'praktičnost'], w: ['tvrdoglavost', 'otpor promjenama', 'posesivnost'], l: 'Sporo kreneš, ali ostaješ zauvijek. Ljubav pokazuješ brigom, prisutnošću i malim udobnostima.', k: 'Dobro ti ide rad s novcem, materijalima i dugim projektima, pa se lako nađeš u financijama, zanatima, kuhinji ili dizajnu.' },
  Gem: { p: 'Blizanci su znatiželjni i brzi. Skupljaš ideje, ljude i činjenice i povezuješ ih brže od većine. Dosada ti je neprijatelj, razgovor gorivo, a gotovo svaku stvar vidiš s dvije strane.', s: ['znatiželja', 'duhovitost', 'prilagodljivost'], w: ['nemir', 'raspršena pažnja', 'neodlučnost'], l: 'Trebaš partnera koji je ujedno prijatelj i dobar sugovornik. Iskra u glavi dolazi prva.', k: 'Trebaš posao s puno razgovora i promjena. Mediji, poučavanje i prodaja drže ti pažnju dulje od rutine.' },
  Cnc: { p: 'Rak je zaštitnik. Raspoloženje osjetiš prije nego itko progovori i pamtiš sve. Dom, obitelj i tvoji ljudi dolaze prvi, a iza oklopa krije se puno nježnosti.', s: ['empatija', 'odanost', 'brižnost'], w: ['promjenjivo raspoloženje', 'pamćenje uvreda', 'povlačenje u oklop'], l: 'Kad se osjećaš sigurno, potpuno se predaješ. Trebaš toplinu, pouzdanost i pravi dom.', k: 'Snalaziš se ondje gdje se brine o ljudima ili čuva sjećanje: u zdravstvu, obrazovanju, ugostiteljstvu ili povijesti.' },
  Leo: { p: 'Lav je topao i velikodušan. Osvjetljavaš prostoriju i voliš kad prostorija to primijeti. Ponos, velikodušnost i odanost su ti u krvi; prirodno vodiš i žestoko štitiš svoje.', s: ['velikodušnost', 'samopouzdanje', 'toplina'], w: ['ponos', 'potreba za pažnjom', 'tvrdoglavost'], l: 'Romantika i velikodušnost su ti prirodne. Voliš kad ti se dive i to divljenje rado uzvraćaš.', k: 'Dobro ti stoji uloga u kojoj te se vidi, bilo da vodiš tim, nastupaš, poučavaš ili smišljaš kreativni smjer.' },
  Vir: { p: 'Djevica je analitičar. Primjećuješ detalje koje drugi propuste i voliš kad je nešto napravljeno kako treba. Rado pomažeš, ne hvališ se i radiš precizno, a ljubav pokazuješ tako da popravljaš, poboljšavaš i brineš.', s: ['preciznost', 'spremnost na pomoć', 'pouzdanost'], w: ['perfekcionizam', 'brige', 'samokritičnost'], l: 'Ljubav pokazuješ djelima, a ne govorima. Trebaš nekoga tko primijeti sitnice koje radiš.', k: 'Cijene te tamo gdje je točnost važna. Znanost, zdravstvo, uređivanje i analiza traže upravo tvoje pažljivo oko.' },
  Lib: { p: 'Vaga je diplomat. Vidiš svaku stranu, cijeniš pravednost i ljepotu i znaš ljude opustiti. Sklad ti je važan, ponekad i važniji od toga da bude po tvome.', s: ['pravednost', 'šarm', 'osjećaj za lijepo'], w: ['neodlučnost', 'izbjegavanje sukoba', 'ugađanje drugima'], l: 'Partnerstvo ti je u središtu. Želiš ravnopravnost, eleganciju i međusobno poštovanje.', k: 'Znaš pomiriti različite želje i pritom paziti na izgled. To ti pomaže u pravu, dizajnu, posredovanju i radu s klijentima.' },
  Sco: { p: 'Škorpion je intenzivan i fokusiran. Ideš u dubinu ili nikako, prozireš pretvaranje i dobro čuvaš svoje tajne. Odanost ti je do kraja, a nakon svake krize se preobraziš umjesto da pukneš.', s: ['dubina', 'odlučnost', 'odanost'], w: ['ljubomora', 'tajnovitost', 'razmišljanje „sve ili ništa“'], l: 'Voliš potpuno i strastveno. Povjerenje ti je iznad svega, a izdaju ne zaboravljaš.', k: 'Privlači te ono što drugi ne vide. Istrage, psihologija, medicina i financije daju ti dovoljno dubine, a u krizi ostaješ na nogama.' },
  Oph: { p: 'Zmijonosac je iscjelitelj i autsajder. Astrološki zodijak je ovo zviježđe izostavio, a i ti se često osjećaš malo izvan uobičajenih okvira. Privlače te znanje, popravljanje onoga što je slomljeno i kršenje pravila koja nemaju smisla.', s: ['iscjeliteljski instinkt', 'znatiželja', 'neovisnost'], w: ['nemir', 'tajnovitost', 'želja da popraviš sve oko sebe'], l: 'Tražiš nekoga tko prihvaća sve tvoje strane. Žestoko štitiš i očekuješ iskrenost.', k: 'Voliš otkriti što ne radi i kako to popraviti. Medicina, znanost, terapija i istraživanje zato su ti prirodan izbor.' },
  Sgr: { p: 'Strijelac je istraživač. Ciljaš daleko, doslovno u središte galaksije, i voliš slobodu, putovanja i velike ideje. Tvoja iskrenost zna biti i gruba, a tvoj optimizam drži druge na nogama.', s: ['optimizam', 'iskrenost', 'ljubav prema učenju'], w: ['nemir', 'grubost', 'obećavanje previše'], l: 'Trebaš slobodu i partnera koji je ujedno suputnik u avanturama.', k: 'Posao ti mora ostaviti prostora za rast. Putovanja, poučavanje, izdavaštvo i znanost daju ti širinu koju tražiš.' },
  Cap: { p: 'Jarac je penjač. Postavljaš daleke ciljeve i dosežeš ih korak po korak, uz suhi humor usput. Odgovornost i ambicija su ti jake, a povjerenje stječeš polako i zadržavaš ga.', s: ['disciplina', 'odgovornost', 'izdržljivost'], w: ['radoholizam', 'pesimizam', 'hladnoća pod stresom'], l: 'Obvezu shvaćaš ozbiljno. Ljubav pokazuješ stabilnošću i dugoročnim planovima.', k: 'Strpljivo gradiš ono što traje godinama. Vođenje, inženjerstvo i pravo nagrađuju tvoju ustrajnost.' },
  Aqr: { p: 'Vodenjak je originalac. Razmišljaš ispred svog vremena, brineš o pravednosti za sve i čuvaš svoju neovisnost. S mnogima si u dobrim odnosima, ali se otvaraš rijetkima.', s: ['originalnost', 'idealizam', 'neovisnost'], w: ['emocionalna distanca', 'tvrdoglavost', 'bunt radi bunta'], l: 'Kod tebe ljubav najčešće počinje prijateljstvom. Trebaš prostor, iskrenost i partnera kojem tvoja neovisnost ne smeta.', k: 'Zanima te ono što tek dolazi i što koristi mnogima. Tehnologija, znanost i aktivizam dobro ti odgovaraju.' },
  Psc: { p: 'Ribe su sanjar. Osjećaš ono što osjećaju drugi, napola živiš u mašti i smisao pronalaziš u glazbi, umjetnosti i malim dobrim djelima. Nježnost i intuicija su ti jake strane, a prilagođavaš se gotovo svakoj struji.', s: ['empatija', 'mašta', 'intuicija'], w: ['bijeg od stvarnosti', 'slabe granice', 'upijanje tuđeg raspoloženja'], l: 'U ljubavi se predaješ romantično i bez zadrške. Trebaš nježnost i nekoga tko čuva tvoju osjetljivost.', k: 'Najviše daješ ondje gdje se spajaju mašta i briga za druge: u umjetnosti, glazbi, liječenju ili socijalnom radu.' }
};

// Full sentences written for Croatian (not assembled from fragments). Lists follow ZOD order: Ari … Psc, Ophiuchus after Scorpius.
Object.assign(I18N.hr.t, {
  inC: (s, n) => ({ Ari: ['u', 'Ovnu'], Tau: ['u', 'Biku'], Gem: ['u', 'Blizancima'], Cnc: ['u', 'Raku'], Leo: ['u', 'Lavu'], Vir: ['u', 'Djevici'], Lib: ['u', 'Vagi'], Sco: ['u', 'Škorpionu'], Oph: ['u', 'Zmijonoscu'], Sgr: ['u', 'Strijelcu'], Cap: ['u', 'Jarcu'], Aqr: ['u', 'Vodenjaku'], Psc: ['u', 'Ribama'] })[s] || ['u zviježđu', n],
  dSun: (c, i, n) => `Sunce je ${c}. Ondje provodi ${n} dana, a danas je ${i}. dan.`,
  hSame: o => `Nebo se slaže s horoskopom: Sunce je stvarno bilo <span class="real">${o}</span>.`,
  hDiff: (o, r) => `Horoskop kaže <span class="old">${o}</span>. Sunce je zapravo bilo <span class="real">${r}</span>.`,
  cHead: c => `Gdje večeras potražiti zviježđe ${c}?`,
  cHide: c => `Zviježđe ${c} večeras se ne vidi.`,
  cNear: 'Na nebu je danju, preblizu Suncu da bi se vidjelo.',
  cPlugT: 'Ne možeš ga pronaći?',
  cPlug: c => `Smetaju oblaci, gradska svjetla ili godišnje doba? U najbližem planetariju, zvjezdarnici ili astronomskom društvu rado će ti pokazati zviježđe ${c}.`,
  dQuiet: 'Danas nijedan planet nije u bliskom kutu s tvojim Suncem, Mjesecom ili podznakom.',
  dNote: 'Tranzit je kut između današnjeg položaja planeta i položaja Sunca, Mjeseca ili podznaka u trenutku tvog rođenja.',
  dMoonNote: 'Mjesec je nacrtan pod nagibom pod kojim se vidi iz tvog mjesta.',
  sDay: 'Dan je. Zvijezde su na svojim mjestima, ali ih zaklanja Sunčeva svjetlost.',
  noon: 'vrijeme rođenja nepoznato, računato za podne',
  moonUnc: 'Bez vremena rođenja položaj Mjeseca može odstupati do oko 7°.',
  riseNA: 'Upiši vrijeme rođenja da izračunamo podznak.',
  needTime: 'Upiši vrijeme rođenja za potpuniji horoskop. Bez njega ne možemo odrediti pravi podznak, a Mjesec može biti i u susjednom zviježđu.',
  riseExp: 'To zviježđe izlazilo je na istočnom horizontu u trenutku tvog rođenja.',
  core: 'Tvoje Sunce', moonL: 'Tvoj Mjesec', riseL: 'Prvi dojam', doT: 'Probaj ovo', dontT: 'Nemoj',
  readL: ['Vanjski prsten: 12 tropskih znakova, svaki točno 30°.', 'Unutarnji prsten: 13 pravih zviježđa, svako široko koliko stvarno jest.', 'Obojeni dio: zviježđe u kojem je bilo Sunce na dan tvog rođenja.', 'Zatamnjena donja polovica: nebo ispod horizonta u trenutku tvog rođenja. Narančasta točka lijevo je istok, gdje je izlazio tvoj pravi podznak. Oboje se vidi samo ako upišeš vrijeme rođenja.', 'Krugići: Sunce, Mjesec i planeti na stvarnim položajima. Dodirni ih ili prijeđi mišem za detalje.'],
  mTitle: 'Kako se slažete prema pravom nebu', mEmpty: 'Upiši podatke o rođenju druge osobe i usporedi vaša neba.',
  mNone: 'Vaši planeti nisu ni u jednom bliskom kutu. Nema velikih trenja ni unaprijed zadanih uloga, pa odnos ovisi o vama.',
  mHow: 'Postotak se računa iz kutova između vaših Sunaca, Mjeseca, Merkura, Venera i Marsova te iz toga kako se slažu vaša Sunčeva zviježđa. Služi za zabavu i ne govori ništa o stvarnom odnosu.',
  mWho: 'Što svatko od vas donosi', mBoth: 'Što vam je zajedničko', mDyn: 'Kako se slažete', mLinks: 'Veze između vaših karata',
  mNoT: 'Nedostaje vrijeme rođenja, pa Mjesec te osobe nije uračunat u rezultat.',
  evNot: 'Večeras se ne vidi jer je preblizu Suncu ili ispod horizonta.',
  enNear: (b, o, d) => `${b}, ${d}° od objekta: ${o}`, enTow: (b, o, d) => `${b} u smjeru objekta: ${o} (${d}°)`,
  share: (r, m, a) => `Moje pravo nebo: Sunce ${r}, Mjesec ${m}${a ? `, podznak ${a}` : ''}.`,
  cUpDusk: 'Vidi se čim padne mrak.', cUpDawn: 'Vidi se i u zoru.', evAll: 'Vidi se većinu noći',
  foot: 'Položaji nebeskih tijela su izračunati, a horoskopi služe samo za zabavu.',
  privT: 'Privatnost'
});
I18N.hr.how[0] = 'Položaje računa Astronomy Engine (Don Cross), biblioteka otvorenog koda provjerena prema NOVAS-u i JPL-ovim efemeridama na razini kutne minute. Sve se računa u tvom pregledniku.';
I18N.hr.priv = 'Datum i vrijeme rođenja ne napuštaju tvoj uređaj i brišu se kad zatvoriš karticu, osim ako uključiš „Zapamti moje podatke”. Ako upisano mjesto nije na našem popisu, upisani tekst šalje se servisu Photon (komoot) koji ga pretražuje. Fotografije se učitavaju izravno sa stranica ESO-a, ESA-e, NASA-e i NOIRLaba. Nema kolačića ni praćenja.';
I18N.hr.v4 = {
  near: n => `Ovo zviježđe nije na Sunčevoj putanji, pa čitamo najbliže koje jest: ${n}.`,
  big: [
    ['Ti si osoba koja krene dok drugi još raspravljaju. Završavanje je druga priča.', 'Emocije ti dođu naglo i brzo prođu. Treba ti prostor da ih odmah pokažeš.', 'Djeluješ izravno i energično, kao da već nekamo žuriš.'],
    ['Biraš ono što traje: provjerene ljude, dobru hranu i vlastiti tempo.', 'Mir ti daju rutina i poznato okruženje. Kad te netko požuruje, samo usporiš.', 'Djeluješ mirno i pouzdano, i odmah se vidi da te nije lako pomaknuti s mjesta.'],
    ['Zanima te sve pomalo i najbolje razmišljaš naglas, u razgovoru.', 'Osjećaje razumiješ tek kad ih ispričaš. Duga tišina u tebi budi nemir.', 'Djeluješ živahno i pričljivo, a temu mijenjaš prije nego što je drugi pohvataju.'],
    ['Čuvaš svoje ljude i pamtiš sitnice koje su drugi odavno zaboravili.', 'Najsigurnije ti je doma, među svojima. Kad te nešto povrijedi, povučeš se umjesto da kažeš.', 'Djeluješ blago i oprezno, a otvaraš se tek kad procijeniš s kim imaš posla.'],
    ['Unosiš toplinu u društvo i voliš kad se tvoj trud primijeti.', 'Treba ti da ti ljudi kažu da te cijene, i to riječima, ne samo podrazumijevanjem.', 'Djeluješ samouvjereno, pa te ljudi primijete čim uđeš.'],
    ['Vidiš što ne štima i ne da ti mira dok to ne popraviš.', 'Smiruje te red. Kad te nešto muči, počneš čistiti, slagati i praviti popise.', 'Djeluješ sabrano i pažljivo, kao netko tko je pročitao upute.'],
    ['Važni su ti pravednost i dobar ukus, a odluku doneseš tek kad saslušaš sve strane.', 'Svađe te iscrpljuju, pa ponekad popustiš samo da bude mir.', 'Djeluješ šarmantno i pristojno, a što stvarno misliš, ljudi saznaju tek kasnije.'],
    ['Ne zanima te površno. U ono što izabereš ideš do kraja.', 'Osjećaš snažno, a pokazuješ malo. Povjerenje daješ rijetko i teško ga vraćaš.', 'Djeluješ mirno i pomalo zagonetno, a ljudi naslute da ne govoriš sve.'],
    ['Radoznalost te vodi izvan uobičajenih okvira i privlači te sve što treba razumjeti ili popraviti.', 'Smiruje te kad možeš pomoći. Pazi samo da pritom ne zaboraviš na sebe.', 'Djeluješ neobično i pomalo tajanstveno, pa te ljudi teško svrstaju.'],
    ['Uvijek gledaš prema sljedećem putu, ideji ili planu, i vjeruješ da će ispasti dobro.', 'Treba ti sloboda. Čim osjetiš da te netko steže, počneš gledati prema izlazu.', 'Djeluješ otvoreno i vedro i lako razgovaraš s nepoznatima.'],
    ['Biraš teže ciljeve i dolaziš do njih strpljivo, korak po korak.', 'O osjećajima radije šutiš nego pričaš, a brigu pokazuješ tako da nešto napraviš.', 'Djeluješ ozbiljno na prvu, a smisao za humor otkriju tek oni koji ostanu.'],
    ['Razmišljaš drukčije od okoline i ne smeta ti kad te u početku ne razumiju.', 'Treba ti vlastiti prostor. O osjećajima radije razmisliš nego što ih odmah pokažeš.', 'Djeluješ prijateljski, ali s malim odmakom.'],
    ['Primjećuješ raspoloženja i nijanse koje drugima promaknu, a mašta ti je uvijek uključena.', 'Lako upiješ tuđe raspoloženje, pa ti redovito treba vrijeme nasamo.', 'Djeluješ blago i pomalo odsutno, kao da napola slušaš neku svoju glazbu.']
  ],
  pl3: [ // Mercury, Venus, Mars
    ['Odlučuješ brzo i kažeš što misliš, ponekad i prije nego što dovršiš misao.', 'Kad ti se netko sviđa, to pokažeš odmah i bez igrica.', 'Najbolje radiš u kratkim, snažnim naletima. Čekanje te živcira.'],
    ['Razmišljaš polako i temeljito, a jednom doneseno mišljenje rijetko mijenjaš.', 'Voliš postojano. Privlače te pouzdani ljudi i lijepe, kvalitetne stvari.', 'Teško kreneš, ali kad kreneš, ne odustaješ. Ljutnja ti dolazi sporo i dugo traje.'],
    ['Učiš brzo, preskačeš s teme na temu i uvijek imaš još jedno pitanje.', 'Osvaja te dobar razgovor. Dosada ti ubija zaljubljenost brže od svađe.', 'Radiš više stvari odjednom i prepirku rješavaš riječima.'],
    ['Razgovore pamtiš po osjećaju koji su ostavili, a ne samo po riječima.', 'Ljubav pokazuješ brigom: skuhaš, nazoveš, zapamtiš važan datum.', 'Do cilja ideš zaobilazno, a najodlučnije se boriš kad braniš svoje.'],
    ['Govoriš uvjerljivo i lako zapališ druge za svoju ideju.', 'Voliš velikodušno i vidljivo, a pažnju očekuješ i zauzvrat.', 'Pokreće te ponos. Daješ najviše kad je rezultat tvoj i kad ga netko vidi.'],
    ['Primjećuješ greške i detalje i voliš kad je informacija točna.', 'Ljubav pokazuješ sitnicama koje nekome olakšaju dan.', 'Radiš uredno i ustrajno. Smeta ti kad drugi rade napola.'],
    ['Odvažeš obje strane prije nego što nešto kažeš, pa odluka ponekad kasni.', 'U ljubavi tražiš ravnotežu, lijepe manire i nekoga s kim je ugodno.', 'Radije pregovaraš nego napadaš, ali nepravda te zna pokrenuti.'],
    ['Pitaš dok ne dođeš do pravog odgovora i teško ti je nešto prešutjeti.', 'Voliš potpuno ili nikako, a povjerenje ti je važnije od romantike.', 'Imaš golemu izdržljivost i ne otkrivaš planove dok nisu gotovi.'],
    ['Povezuješ znanja iz različitih područja i ne prihvaćaš odgovor „tako se to radi”.', 'Privlače te neobični ljudi i odnosi iz kojih se može nešto naučiti.', 'Djeluješ kad nešto treba popraviti, čak i ako nitko nije pitao.'],
    ['Vidiš širu sliku i govoriš iskreno, ponekad iskrenije nego što je drugima ugodno.', 'Voliš opušteno i sa smislom za humor. Treba ti netko tko će s tobom na put.', 'Oduševiš se lako i kreneš odmah, a sitni detalji te uspore.'],
    ['Razmišljaš praktično: što treba napraviti, kojim redom i do kada.', 'U ljubavi si na oprezu, ali kad se vežeš, misliš dugoročno.', 'Trud raspoređuješ na duge staze i zato stigneš tamo gdje drugi odustanu.'],
    ['Do rješenja dolaziš neuobičajenim putem i voliš teme o kojima drugi još ne pričaju.', 'Ljubav ti počinje prijateljstvom, a bez slobode brzo zahladi.', 'Pokreće te ideja, a ne naredba. Pod prisilom ne radiš ništa.'],
    ['Misliš u slikama i dojmovima, pa ti je nešto lakše osjetiti nego objasniti.', 'Voliš nježno i romantično, a mane drugih ponekad ne želiš vidjeti.', 'Radiš u valovima: kad te nešto nadahne, ideš daleko, a bez toga teško kreneš.']
  ],
  gp: { // slow planets: shared by everyone born around the same time
    Jupiter: 'Jupiter u horoskopu pokazuje gdje ti stvari lakše idu od ruke.', Saturn: 'Saturn pokazuje gdje učiš strpljenje i odgovornost.',
    Uranus: 'Uran opisuje što je tvoja generacija mijenjala i protiv čega se bunila.', Neptune: 'Neptun opisuje o čemu je tvoja generacija sanjala.', Pluto: 'Pluton opisuje velike promjene kroz koje je tvoja generacija prošla.'
  },
  span: (p, c, a, b) => `Kroz ovo je zviježđe prolazio od ${a} do ${b}, pa taj položaj dijeliš s većinom ljudi rođenih u tom razdoblju.`,
  rel: [
    'Ovan u odnos unosi inicijativu i iskrenost. Treba mu netko tko se ne uvrijedi na brzu riječ.',
    'Bik donosi stabilnost i nježnost u svakodnevici. Treba mu vremena i ne voli nagle promjene.',
    'Blizanci donose razgovor, humor i nove ideje. Trebaju društvo koje može pratiti njihov tempo.',
    'Rak donosi brigu i osjećaj doma. Treba mu sigurnost da njegova osjetljivost neće biti ismijana.',
    'Lav donosi toplinu, zabavu i velikodušnost. Treba mu da se njegov trud primijeti.',
    'Djevica donosi pažnju i praktičnu pomoć. Treba joj netko tko zna da njezine primjedbe nisu napad.',
    'Vaga donosi takt i osjećaj za druge. Treba joj partner koji pita što ona stvarno želi.',
    'Škorpion donosi odanost i dubinu. Treba mu potpuna iskrenost, i to od početka.',
    'Zmijonosac donosi znatiželju i želju da pomogne. Treba mu netko tko će se pobrinuti i za njega.',
    'Strijelac donosi vedrinu i pustolovinu. Treba mu sloboda da ponekad ode i sam.',
    'Jarac donosi pouzdanost i dugoročan plan. Treba mu strpljenje dok se ne opusti.',
    'Vodenjak donosi svjež pogled i poštovanje tuđe slobode. Treba mu prostor i kad je sve u redu.',
    'Ribe donose nježnost i maštu. Trebaju nekoga tko im ne kaže da su preosjetljive.'
  ],
  same: 'Sunce vam je u istom zviježđu, pa se brzo prepoznajete. Dijelite i iste slabosti, zato je dobro da barem jedna strana zna stati.',
  dyn: {
    FF: 'Brzo se zapalite za nešto novo, pa vam zajedno nije dosadno. Dogovorite se tko kada vodi, inače ćete se natjecati.',
    FE: 'Jedna strana ubrzava, druga provjerava ima li goriva. Kad to shvatite kao podjelu posla, a ne kao kočenje, dobro funkcionirate.',
    FA: 'Jedna strana smišlja, druga odmah pokreće. Ideja i energije imate dovoljno, a manjka vam netko tko će stvar dovršiti.',
    FW: 'Jedna strana reagira odmah, druga prvo mora osjetiti što se događa. Pomaže malo sporiji ton s jedne i malo jasnije riječi s druge strane.',
    EE: 'Cijenite dogovor, rutinu i sigurnost, pa lako gradite nešto zajedničko. Povremeno namjerno napravite nešto neplanirano.',
    EA: 'Jedna strana želi razgovarati o mogućnostima, druga želi znati što se konkretno radi. Najbolje ide kad ideja odmah dobije rok.',
    EW: 'Jedna strana daje sigurnost, druga toplinu. To je mirna i izdržljiva kombinacija, sve dok nezadovoljstvo ne prešućujete.',
    AA: 'Razgovor vam ide sam od sebe i rijetko ostajete bez tema. Teže vam je priznati kad je nešto osobno i kad boli.',
    AW: 'Jedna strana osjećaje objašnjava, druga ih proživljava. Prije savjeta pitajte treba li druga strana rješenje ili samo slušanje.',
    WW: 'Razumijete se i bez puno riječi. Isto tako lako se zarazite lošim raspoloženjem druge strane, pa vam treba i malo vremena odvojeno.'
  },
  link: { // [conjunction, easy angle, hard angle]
    SunSun: ['Slične stvari su vam važne, pa brzo osjetite da vas druga strana razumije.', 'Podržavate se bez puno truda i lako pronalazite zajednički smjer.', 'Želite različite stvari i svatko voli imati zadnju riječ. Dogovor treba izgovoriti naglas.'],
    MoonMoon: ['Slično reagirate i slično se smirujete, pa je zajednička svakodnevica ugodna.', 'Lako osjetite kako je drugoj strani i znate kad treba pustiti na miru.', 'Kad je teško, trebaju vam suprotne stvari: jednoj strani razgovor, drugoj mir. Pomaže da to znate unaprijed.'],
    SunMoon: ['Tvoja prisutnost drugoj strani daje osjećaj sigurnosti.', 'Ono što radiš prirodno, drugoj strani prija. Uz tebe se lako opusti.', 'Tvoji ciljevi i raspoloženje druge strane ponekad se sudare. Pitaj prije nego što zaključiš.'],
    MoonSun: ['Uz drugu stranu osjećaš se kao doma, čak i kad se dugo ne vidite.', 'Druga strana te lako razvedri i ne mora se za to truditi.', 'Druga strana ponekad ne primijeti da te nešto pogodilo. Reci to, nemoj čekati da se sjeti.'],
    VenusMars: ['Privlačnost je jaka i uzajamna, i to se brzo osjeti.', 'Druga strana pokaže inicijativu baš kad ti to odgovara, pa flert ide lako.', 'Privlačnost postoji, ali tempo vam se razlikuje. Ono što je jednoj strani strast, drugoj može biti pritisak.'],
    MarsVenus: ['Tvoja izravnost drugoj strani je privlačna, i to se vidi.', 'Tvoje inicijative nailaze na dobar prijem, pa se ne moraš posebno dokazivati.', 'Tvoj zanos drugoj strani ponekad je previše. Malo strpljenja ovdje puno znači.'],
    VenusVenus: ['Volite iste stvari i slično pokazujete nježnost.', 'Ukus vam se dobro nadopunjuje, od glazbe do toga kako provesti vikend.', 'Ljubav pokazujete na različite načine. Vrijedi pitati što drugoj strani zapravo znači pažnja.'],
    MercuryMercury: ['Razmišljate slično, pa često dovršavate istu misao.', 'Razgovor vam ide glatko i dogovori su jednostavni.', 'Istu rečenicu znate shvatiti sasvim različito. Važne stvari ponovite svojim riječima.']
  },
  verd: ['Puno toga vam ide lako. Čuvajte to i ne uzimajte ga zdravo za gotovo.', 'Imate dobru podlogu i pokoju razliku koja odnos drži zanimljivim.', 'Dio stvari vam ide sam od sebe, a oko dijela se treba potruditi.', 'Vrlo ste različiti. To može biti i prednost, ako razgovarate otvoreno.']
};
(b => { // small corrections in the daily banks
  b.Moon.hard[1] = 'Sitnice te danas lakše izbace iz takta nego inače.';
  b.Mercury.hard[5] = 'Tehnika danas zna zakazati, pa spremi ono na čemu radiš.';
  b.Mars.conj[0] = '+Energije danas imaš i previše; usmjeri je u jednu stvar.';
  b.Mars.conj[1] = '+Dobar je dan za trening, selidbu namještaja ili težak zadatak.';
  b.Jupiter.good[7] = 'Tvoj optimizam danas prelazi i na druge.';
  b.Venus.conj[2] = '+Ljudi danas rado traže tvoje društvo, pa prihvati poziv.';
})(I18N.hr.hz.tr);
I18N.hr.dso.spica.hs = 'Vrijeme žetve: raniji trud sada se isplaćuje.';
I18N.hr.dso.phantom.hs = 'Tiha prisutnost: najviše utječeš iza kulisa.';
I18N.hr.dso.saturnneb.hs = 'Lijep završetak: kad pustiš nešto staro, otvara se mjesto za novo.';
I18N.hr.dso.helix.hs = 'Netko te gleda: posvećuje ti više pažnje nego što misliš.';
I18N.hr.dso.lagoon.hs = 'Nešto novo tek nastaje. Daj mu vremena prije nego što ga pokažeš.';
I18N.hr.life.Psc.p = 'Ribe su sanjari. Osjećaš ono što osjećaju drugi, puno vremena provodiš u mašti, a smisao pronalaziš u glazbi, umjetnosti i malim dobrim djelima. Snaga su ti nježnost i intuicija, a prilagodiš se gotovo svakoj situaciji.';

// More everyday advice per constellation (6 + 6), added to the two of each in rd.
{ const A = {
  Ari: [["Napravi prvi korak i javi se", "Predloži plan umjesto da čekaš tuđi", "Istrči ili ishodaj višak energije", "Završi jednu sitnicu od jučer", "Reci što želiš u jednoj rečenici", "Isprobaj nešto što još ne znaš"],
        ["Upadati drugima u riječ", "Odustati nakon prvog zastoja", "Donositi odluku u ljutnji", "Obećati rok koji nećeš stići", "Shvatiti šalu kao napad", "Preskočiti zagrijavanje"]],
  Tau: [["Skuhaj nešto što traje dulje od pola sata", "Prošeći bez slušalica", "Provjeri koliko trošiš na pretplate", "Zalij biljke", "Odspavaj sat dulje", "Popravi nešto umjesto da kupiš novo"],
        ["Odbiti prijedlog samo zato što je nov", "Kupovati iz dosade", "Prešutjeti da ti nešto smeta", "Držati se plana koji očito ne radi", "Odgađati pregled ili termin", "Jesti pred ekranom"]],
  Gem: [["Postavi pitanje na koje ne znaš odgovor", "Nazovi umjesto da tipkaš", "Zapiši ideju prije nego što je zaboraviš", "Pročitaj cijeli članak, ne samo naslov", "Upoznaj nekoga s nekim", "Isprazni bilješke na mobitelu"],
        ["Prepričavati tuđe tajne", "Obećati dvije stvari u isto vrijeme", "Odgovarati dok drugi još govori", "Raspravljati u komentarima", "Mijenjati temu kad postane ozbiljno", "Uzeti mobitel u krevet"]],
  Cnc: [["Prelistaj stare fotografije", "Pozovi nekoga na kavu ili ručak", "Reci što te povrijedilo", "Napravi kutak samo za sebe", "Zapiši obiteljsku priču ili recept", "Zagrli nekoga"],
        ["Pogađati što drugi misle umjesto da pitaš", "Vraćati se na staru svađu", "Brinuti se o svima osim o sebi", "Reći „nije ništa” kad jest", "Čuvati stvari koje te rastužuju", "Otkazati dogovor bez razloga"]],
  Leo: [["Pohvali tuđi uspjeh", "Pokaži nekome na čemu radiš", "Pleši dok pospremaš", "Organiziraj druženje", "Podijeli zasluge s ekipom", "Napravi nešto lijepo samo zbog sebe"],
        ["Uspoređivati se s tuđim objavama", "Shvatiti savjet kao uvredu", "Preuzeti razgovor koji nije o tebi", "Glumiti da je sve u redu", "Trošiti da ostaviš dojam", "Uvrijediti se na šutnju"]],
  Vir: [["Pošalji ono što je već dovoljno dobro", "Prekriži jednu obavezu s popisa", "Zahvali nekome za sitnicu", "Napravi stanku prije nego što ti zatreba", "Pitaj treba li pomoć, pa tek onda pomozi", "Pohvali se jednim svojim uspjehom"],
        ["Provjeravati isto treći put", "Reći „bilo je i gore” umjesto „hvala”", "Popravljati ono što radi", "Uzeti tuđi posao jer ćeš ga ti brže", "Brinuti se unaprijed", "Preskočiti ručak zbog posla"]],
  Lib: [["Odluči nešto u pet minuta", "Reci „ne” bez objašnjavanja", "Premjesti jednu stvar da prostor bude ljepši", "Pomiri dvoje ljudi", "Posjeti izložbu ili koncert", "Pitaj sebe prije nego što pitaš druge"],
        ["Reći „svejedno mi je” kad nije", "Odgađati neugodan razgovor", "Mijenjati mišljenje ovisno o društvu", "Ispričavati se za tuđu pogrešku", "Birati među previše opcija", "Čekati savršen trenutak"]],
  Sco: [["Zatvori jednu temu za koju znaš da je gotova", "Pitaj ono što te stvarno zanima", "Reci nekome da mu vjeruješ", "Nauči kako nešto radi iznutra", "Provedi večer bez interneta", "Oprosti sitnicu"],
        ["Testirati ljude umjesto da pitaš", "Kažnjavati šutnjom", "Prekapati po starim porukama", "Pretpostaviti najgore", "Čuvati tajnu koja te opterećuje", "Zadržati ljutnju do sutra"]],
  Oph: [["Pitaj „kako si?” i pričekaj odgovor", "Popravi jednu stvar u stanu", "Pročitaj nešto izvan svoje struke", "Zatraži pomoć i za sebe", "Iskoristi sat za nešto što nema svrhu", "Provjeri izvor prije nego što podijeliš"],
        ["Davati savjet koji nitko nije tražio", "Prihvatiti tuđi problem kao svoj", "Kršiti pravilo koje te štiti", "Zanemariti vlastiti umor", "Skrivati što te muči", "Tražiti dijagnozu na internetu"]],
  Sgr: [["Izaberi drugi put do kuće", "Nauči pozdrav na novom jeziku", "Izađi iz grada na nekoliko sati", "Dovrši knjigu koju čitaš", "Nasmij nekoga", "Pogledaj cijenu karte, samo iz znatiželje"],
        ["Reći istinu na najgrublji mogući način", "Pristati na sve pozive", "Kasniti jer „ima vremena”", "Bježati od dosadnog posla", "Uvjeravati nekoga tko ne želi", "Trošiti ušteđevinu na hir"]],
  Cap: [["Zatvori laptop u dogovoreno vrijeme", "Proslavi nešto što je završeno", "Zovi nekoga bez povoda", "Prepusti jedan zadatak drugome", "Pregledaj plan za sljedeći mjesec", "Reci što osjećaš, makar kratko"],
        ["Mjeriti dan po učinku", "Odbiti pomoć iz ponosa", "Raditi i kad te boli glava", "Gledati samo ono što nedostaje", "Odgađati odmor do „kad bude mirnije”", "Šaliti se umjesto odgovoriti"]],
  Aqr: [["Podrži udrugu ili akciju u svom gradu", "Isključi obavijesti na sat vremena", "Saslušaj mišljenje s kojim se ne slažeš", "Isprobaj novi alat ili metodu", "Javi se prijatelju kojeg dugo nema", "Promijeni jednu naviku na tjedan dana"],
        ["Suprotstavljati se samo iz principa", "Objašnjavati osjećaje kao da su teorija", "Nestati iz grupnog razgovora", "Odbaciti staro samo zato što je staro", "Pretpostaviti da te nitko neće razumjeti", "Zaboraviti odgovoriti onima koji brinu"]],
  Psc: [["Zapiši san čim se probudiš", "Nacrtaj ili odsviraj nešto loše i uživaj", "Postavi jednu jasnu granicu", "Provedi vrijeme uz vodu", "Učini malu uslugu nepoznatoj osobi", "Plati račun prije roka"],
        ["Reći „da” kad misliš „ne”", "Pobjeći u seriju umjesto na spavanje", "Spašavati nekoga tko to ne želi", "Nadati se da će se problem sam riješiti", "Zaboraviti jesti jer ti je lijepo", "Shvatiti tuđu šutnju kao krivnju"]]
};
for (const s in A) { I18N.hr.rd[s].do.push(...A[s][0]); I18N.hr.rd[s].dont.push(...A[s][1]); } }

I18N.de = (() => {
const DE_DAT = { Ari: ['im', 'Widder'], Tau: ['im', 'Stier'], Gem: ['in den', 'Zwillingen'], Cnc: ['im', 'Krebs'], Leo: ['im', 'Löwen'], Vir: ['in der', 'Jungfrau'], Lib: ['in der', 'Waage'], Sco: ['im', 'Skorpion'], Oph: ['im', 'Schlangenträger'], Sgr: ['im', 'Schützen'], Cap: ['im', 'Steinbock'], Aqr: ['im', 'Wassermann'], Psc: ['in den', 'Fischen'] };
const FEM = { Sun: 1, Venus: 1 };
const poss = b => FEM[b] ? 'deine' : 'dein';
const art = b => FEM[b] ? 'die' : 'der';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
return {
  t: {
    brand: 'Echter Himmel',
    lgOld: 'Tierkreiszeichen, gleich 30°',
    lgReal: 'IAU-Sternbilder, echte Breite',
    lgSun: 'Das Sternbild der Sonne',
    fDate: 'Geburtsdatum',
    fTime: 'Geburtszeit (Ortszeit)',
    fUnk: 'Ich kenne meine Geburtszeit nicht',
    fPlace: 'Geburtsort',
    fCust: 'Ort fehlt: Koordinaten eingeben',
    fLat: 'Breite °N',
    fLon: 'Länge °O',
    fTz: 'Zeitzone',
    fGo: 'Zeig mir meinen Himmel',
    tabSky: 'Karte',
    tabDome: 'Himmelsansicht',
    tabRead: 'Deutung',
    tabToday: 'Heute',
    tabMatch: 'Partner',
    tabLearn: 'Wissen',
    domeTitle: 'Der Himmel über dir',
    domeNote: 'Blick senkrecht nach oben: Norden oben, Osten links. Die gestrichelte Linie ist die Ekliptik, die Bahn der Sonne. Das Sternbild deiner Sonne ist hervorgehoben.',
    domeReset: 'Zurück zur Geburtszeit',
    sDay: 'Tag: Die Sterne waren da, nur von der Sonne überstrahlt.',
    sTwi: 'Dämmerung.',
    sNight: 'Nacht.',
    sBirth: 'Bei deiner Geburt',
    sAfter: x => `${x} nach der Geburt`,
    sBefore: x => `${x} vor der Geburt`,
    sUp: 'Über dem Horizont',
    dMood: x => `Heute dreht sich alles um ${x}.`,
    dMood2: x => `Heute läuft es ${x}.`,
    dQuiet: 'Ein ruhiger Himmel für dich heute: keine engen Aspekte zu Sonne, Mond oder Aszendent.',
    dTransits: 'Deine Transite',
    dSkyNow: 'Wo alles steht',
    dToday: 'Heute',
    dNote: 'Transite sind Winkel zwischen den heutigen Planeten und deinem Geburtshoroskop.',
    mTitle: 'Kompatibilität nach dem echten Himmel',
    mName: 'Name der Person (optional)',
    mGo: 'Vergleichen',
    mEmpty: 'Gib die Geburtsdaten einer Person ein, um eure Himmel zu vergleichen.',
    mThem: 'Die andere Person',
    mYou: 'Du',
    mNone: 'Wenige enge Verbindungen zwischen euren Horoskopen: viel Raum, einander zu überraschen.',
    mHow: 'Punktzahl aus den Winkeln zwischen euren Sonnen, Monden, Merkuren, Venussen und Marsen. Zur Unterhaltung.',
    errCity: 'Wähle einen Ort aus der Liste.',
    cHead: c => `Wo steht ${c} heute Nacht?`,
    cFrom: 'Gesehen von',
    cGeo: 'Meinen Standort verwenden',
    cGeoOk: 'Dein Standort wird verwendet',
    cGeoErr: 'Der Standort ist hier nicht verfügbar. Wähle stattdessen eine Stadt.',
    cAlt: 'Höhe im Lauf der Nacht',
    cBest: (tm, dir, h) => `Am besten gegen ${tm}: Blick nach ${dir}, ${h}.`,
    cHeight: a => { const n = Math.max(1, Math.round(a / 10)); return a >= 70 ? 'fast genau über dir' : `etwa ${n} ${n > 1 ? 'Faustbreiten' : 'Faustbreite'} (${a}°) über dem Horizont`; },
    cSet: x => `Geht gegen ${x} unter.`,
    cUpDusk: 'Schon am Himmel, wenn es dunkel wird.',
    cUpDawn: 'Bei der Morgendämmerung noch zu sehen.',
    cDark: (a, b) => `Dunkler Himmel von ${a} bis ${b}.`,
    cPartly: 'Ein Teil der Figur bleibt unter dem Horizont.',
    cLow: 'Es steht tief, du brauchst freie Sicht auf den Horizont.',
    cTwi: 'Heute Nacht wird es in dieser Breite nicht ganz dunkel; die Zeiten beziehen sich auf die Dämmerung.',
    cHide: c => `${c} versteckt sich heute Nacht.`,
    cNear: 'Es steht tagsüber am Himmel, zu nah an der Sonne, um es zu sehen.',
    cMonths: m => `Am besten zu sehen: ${m}.`,
    cNoNight: 'Die Sonne geht hier heute Nacht nicht unter, also sind keine Sterne zu sehen.',
    cNever: 'Von hier steigt es nie hoch genug, um es gut zu sehen. Versuch es weiter im Süden oder in einem Planetarium.',
    cLowAll: 'Auch dann bleibt es tief, such dir einen freien, offenen Horizont.',
    cMoonNear: (p, s) => `Der Mond (${p} % beleuchtet) steht ${s}° entfernt und überstrahlt die schwächeren Sterne.`,
    cPlugT: 'Nichts zu sehen?',
    cPlug: c => `Wolken, Stadtlicht oder die falsche Jahreszeit: Besuch das Planetarium, die Sternwarte oder den Astronomieverein in deiner Nähe. Dort zeigt man dir ${c} unter der Kuppel oder im Teleskop, und man liebt diese Frage.`,
    cL1: 'Planetarien in der Nähe',
    cL2: 'Sternwarten in der Nähe',
    cL3: 'Astronomievereine in der Nähe',
    dMoonT: 'Der Mond heute Nacht',
    dMoonNote: 'So gezeichnet, wie er von deinem Ort aus aussieht, mit Neigung.',
    dMoonLow: 'Von hier bleibt er an diesem Tag unter dem Horizont.',
    pTitle: 'Dein Geburtstag über 7000 Jahre',
    pSub: 'Gleiches Kalenderdatum, gleiche Jahreszeit. Zieh durch die Zeit und sieh zu, wie die Sonne an den Sternbildern vorbeigleitet.',
    pM1: '500 v. Chr.',
    pM2: 'Jetzt',
    pM3: '2600 n. Chr.',
    pSign: s => `Tierkreiszeichen für dieses Datum: ${s}.`,
    pN1: 'Um diese Zeit legten babylonische Astronomen die zwölf gleichen Zeichen fest.',
    pN3: 'Um diese Zeit wandert der Frühlingspunkt von den Fischen in den Wassermann.',
    pCal: 'Die Daten verwenden den proleptischen gregorianischen Kalender, dein Geburtstag bleibt also in derselben Jahreszeit.',
    stBtn: 'Als Story teilen',
    stShare: 'Teilen',
    stDl: 'Herunterladen',
    stClose: 'Schließen',
    stNote: 'Am Handy: Teilen, dann Instagram und Story wählen. Am Computer: herunterladen und aufs Handy schicken.',
    stOld: o => `Nicht ${o}.`,
    stSame: 'Der Himmel stimmt zu.',
    stCta: 'Finde dein echtes Zeichen auf',
    stMatch: n => `Ich × ${n}`,
    tblTitle: 'Der ganze Himmel bei deiner Geburt',
    thBody: 'Objekt',
    thOld: 'Tierkreiszeichen',
    thReal: 'Sternbild',
    thSky: 'An deinem Himmel',
    tblNote: 'Sternbild, gesehen von deinem Geburtsort, nach den offiziellen IAU-Grenzen.',
    plTitle: 'Deine Planeten',
    copy: 'Meine Deutung kopieren',
    copied: 'Kopiert.',
    copyFail: 'Kopieren geht hier nicht.',
    calSub: 'Wann die Sonne in jenem Jahr in welchem Sternbild stand, über dem Kalender der gleichen Zeichen. Die rote Linie ist dein Geburtstag.',
    calTrop: 'Tierkreiszeichen',
    calReal: 'Sternbilder',
    calSpan: 'Jan → Dez',
    whyTitle: 'Der Himmel hinter den Zeichen',
    howTitle: 'Wie gerechnet wird',
    foot: 'Zur Unterhaltung. Die Positionen sind berechnet, die Deutungen sind nur zum Spaß.',
    example: 'Beispielhoroskop:',
    noon: 'Zeit unbekannt, Mittag verwendet',
    above: a => `sichtbar, ${a}° hoch`,
    below: 'unter dem Horizont',
    offZ: 'außerhalb des Tierkreises',
    cSun: 'Sonne',
    cMoon: 'Mond',
    core: 'Dein Kern',
    moonL: 'Gefühlsmäßig läufst du mit',
    riseL: 'Erster Eindruck',
    riseNA: 'Gib eine Geburtszeit ein, um dein aufgehendes Sternbild zu erfahren.',
    moonUnc: 'Ohne Geburtszeit kann der Mond bis zu ~7° von hier entfernt sein.',
    phase: (n, p) => `${n}, ${p} % beleuchtet.`,
    doT: 'Tu es',
    dontT: 'Lass es',
    styleGen: c => `wie niemand sonst; für ${c} hat noch niemand ein Horoskop geschrieben`,
    calTitle: y => `Der Weg der Sonne durch ${y}`,
    days: n => `${n} T`,
    tz: (o, z) => `${z}, UTC${o} an diesem Tag`,
    errDate: 'Bitte gib ein gültiges Geburtsdatum ein.',
    riseLbl: 'Aszendent',
    unkLbl: 'Zeit unbekannt',
    hSame: o => `Glück gehabt: Der Himmel stimmt zu. Die Sonne stand wirklich <span class="real">${o}</span>.`,
    hDiff: (o, r) => `Man sagte dir <span class="old">${o}</span>. Die Sonne stand <span class="real">${r}</span>.`,
    dHead: (d, m) => `${d}. Der Mond steht ${m}.`,
    dSun: (c, i, n) => `Die Sonne steht ${c}, Tag ${i} von ${n}.`,
    dMoonHi: (tm, a, dn, c) => `Am höchsten um ${tm}, ${a}° über dem ${dn ? 'nördlichen' : 'südlichen'} Horizont, ${c}.`,
    pHead: (dm, c, ts) => [`Am ${dm} stand die Sonne ${c}.`, `Am ${dm} steht die Sonne ${c}.`, `Am ${dm} wird die Sonne ${c} stehen.`][ts],
    share: (r, m, a) => `Mein echter Himmel: Sonne ${r}, Mond ${m}${a ? `, Aszendent ${a}` : ''}.`,
    cRise: 'Aszendent',
    cRiseAt: x => `Geht gegen ${x} auf.`,
    inC: (s, n) => DE_DAT[s] || ['im Sternbild', n],
    yBCE: n => `${n} v. Chr.`, yCE: y => `${y} n. Chr.`,
    langL: 'Sprache',
    fPlaceHint: 'Ort oder Stadt eintippen…', fSearching: 'Suche…', fNoRes: 'Keine Orte gefunden',
    errPlace: 'Wähle einen Ort aus den Vorschlägen oder gib Koordinaten ein.',
    tabEvents: 'Himmelsereignisse',
    exBtn: 'Karte als Bild speichern', exTitle: 'Mein echter Geburtshimmel',
    evPlT: 'Planeten heute Nacht', evPlSub: p => `Gesehen von ${p}. Die Zeiten gelten für die dunklen Stunden heute Nacht.`,
    evBest: (tm, dir, a) => `Am besten gegen ${tm}, ${a}° hoch im ${dir}.`,
    evNot: 'Heute Nacht nicht zu sehen: zu nah an der Sonne oder unter dem Horizont.',
    evEve: 'Abendhimmel', evMorn: 'Morgenhimmel', evAll: 'Fast die ganze Nacht sichtbar',
    evEye: 'Mit bloßem Auge', evBino: 'Fernglas nötig', evScope: 'Teleskop nötig',
    evMag: m => `Helligkeit ${m} mag`, evFact: 'Noch ein Fakt', evDyk: 'Schon gewusst?',
    ecT: 'Finsternisse', ecSub: 'Die nächsten Finsternisse, die du von deinem Ort aus sehen kannst.',
    ecName: (body, kind) => body === 'sun'
      ? { partial: 'Partielle Sonnenfinsternis', annular: 'Ringförmige Sonnenfinsternis', total: 'Totale Sonnenfinsternis' }[kind]
      : { partial: 'Partielle Mondfinsternis', penumbral: 'Halbschatten-Mondfinsternis', total: 'Totale Mondfinsternis' }[kind],
    ecSol: (p, tm) => `Bis zu ${p} % der Sonne bedeckt, Maximum um ${tm}.`,
    ecLun: (tm, a) => `Maximum um ${tm}, der Mond steht dann ${a}° über dem Horizont.`,
    ecIn: d => d === 0 ? 'heute' : d === 1 ? 'morgen' : `in ${d} Tagen`,
    ecWarn: 'Schau nie ohne zertifizierte Finsternisbrille in die Sonne, auch wenn sie fast ganz bedeckt ist.',
    ecNone: 'In den nächsten drei Jahren ist von hier keine Finsternis zu sehen.',
    ecBirthT: 'Deine Geburtsfinsternis',
    ecBirth: (name, date, d) => d === 0 ? `Genau an deinem Geburtstag gab es eine Finsternis: ${name}, ${date}.` : `Die Finsternis, die deiner Geburt am nächsten lag: ${name} am ${date}, ${Math.abs(d)} Tage ${d < 0 ? 'vor' : 'nach'} deiner Geburt.`,
    ecWhere: (lat, lon) => `Ihr Pfad lag um ${lat}, ${lon}.`,
    enT: 'Nahe Begegnungen', enSub: 'Wenn Mond, Sonne oder ein Planet an einem Deep-Sky-Schatz vorbeiziehen.',
    enBirthT: 'Bei deiner Geburt', enNextT: 'In den nächsten 60 Tagen',
    enNone: 'Keine nahen Begegnungen bei deiner Geburt: Der Himmel hielt höflich Abstand.', enNoneSoon: 'In den nächsten 60 Tagen zieht nichts nah vorbei.',
    enOcc: (b, o) => `${b} bedeckt ${o}`, enNear: (b, o, d) => `${b} zieht ${d}° an ${o} vorbei`, enTow: (b, o, d) => `${b} zeigt in Richtung ${o}, ${d}° entfernt`,
    enMeans: 'Für dich', enImg: 'Bild', enChart: 'Sternkarte', enOn: d => `am ${d}`,
    pgLink: 'Sternbild-Guides', pgLinkSub: 'Echte Daten, Fakten und das Horoskop für alle 13 Sternbilder auf der Bahn der Sonne.',
    pgTitle: n => `${n}: echte Sonnendaten, Fakten und Horoskop`,
    pgDesc: (n, a, b) => `${n}: Die Sonne steht hier wirklich vom ${a} bis ${b}. Echte Daten nach den IAU-Grenzen, Mythen, Sterne, Deep-Sky-Objekte und ein neu berechnetes Horoskop.`,
    pgDates: y => `Wann die Sonne wirklich hier steht (${y})`, pgSign: 'Daten des Tierkreiszeichens',
    pgNoSign: 'Im Horoskop gar nicht vorhanden: Der Tierkreis mit zwölf Zeichen lässt es aus.',
    pgWidth: (w, d) => `${w}° der Sonnenbahn, etwa ${d} Tage.`, pgArea: a => `${a} Quadratgrad Himmel`,
    pgStars: 'Hellste Sterne', pgObjs: 'Sehenswert', pgMyth: 'Die Geschichte', pgFact: 'Ein echter Fakt',
    pgHoro: 'Das Horoskop', pgSunL: 'Sonne hier', pgMoonL: 'Mond hier', pgRiseL: 'Aszendent hier', pgStyle: 'Planeten hier wirken',
    pgCta: 'Finde dein echtes Zeichen', pgOthers: 'Die anderen Sternbilder', pgHome: 'Rechner',
    stWas: 'Die Sonne stand',
    card: ['N', 'O', 'S', 'W'],
    mapQ: ['Planetarium', 'Sternwarte', 'Astronomieverein'],
    mLabel: (a, b, pa, pb, name) => `${cap(poss(pa))} ${a} und ${name ? `${name}${/[sxzß]$/i.test(name) ? '’' : 's'} ${b}` : `${art(pb)} ${b} der anderen Person`}`
  },
  con: {
    Ari: { n: 'Widder', ess: 'Dinge anfangen und etwa 40 % davon beenden', moon: 'Impuls, plus eine starke Meinung zu diesem Impuls', rise: 'schon halb aus der Tür', fact: 'Klein und lichtschwach. Der Tierkreis „beginnt“ hier, weil der Frühlingspunkt vor etwa 2000 Jahren im Widder lag. Inzwischen ist er in die Fische gewandert.', myth: 'Der Widder mit dem goldenen Fell, der Phrixos übers Meer in Sicherheit trug. Sein Vlies wurde der Preis, den Jason und die Argonauten suchten.' },
    Tau: { n: 'Stier', ess: 'Geduld, Gemütlichkeit und ein Snack in jeder Tasche', moon: 'Routine, weiche Decken und keine Eile', rise: 'ruhig, solide, womöglich unverrückbar', fact: 'Heimat der Sternhaufen Plejaden und Hyaden und des Roten Riesen Aldebaran, des Stierauges.', myth: 'Zeus, als weißer Stier verkleidet, trägt die Prinzessin Europa übers Meer nach Kreta. Am Himmel ist nur die vordere Hälfte des Stiers gezeichnet.' },
    Gem: { n: 'Zwillinge', ess: 'immer zwei Tabs gleichzeitig im Kopf offen', moon: 'Gespräche; Stille macht dich kribbelig', rise: 'schnell im Reden, noch schneller beim Themenwechsel', fact: 'Kastor und Pollux markieren die Köpfe der Zwillinge. Pluto wurde hier 1930 entdeckt.', myth: 'Die Zwillinge Kastor und Pollux. Als der sterbliche Kastor starb, bat der unsterbliche Pollux darum, seine Unsterblichkeit zu teilen, und so wechseln die Brüder zwischen Unterwelt und Olymp.' },
    Cnc: { n: 'Krebs', ess: 'still beschützend, laut nostalgisch', moon: 'Zuhause, Erinnerungen und der Familienchat', rise: 'weich, aber mit Panzer', fact: 'Das lichtschwächste Tierkreissternbild. Sein Juwel ist der Sternhaufen Praesepe, M44, mit bloßem Auge sichtbar.', myth: 'Der Krebs, den Hera schickte, um Herakles im Kampf mit der Hydra abzulenken. Er zertrat ihn, und Hera setzte ihn zum Dank für seine Treue an den Himmel.' },
    Leo: { n: 'Löwe', ess: 'Wärme mit eingebautem Scheinwerfer', moon: 'Anerkennung, und zwar laut', rise: 'du betrittst Räume, und Räume merken es', fact: 'Regulus liegt fast genau auf der Ekliptik, deshalb zieht der Mond regelmäßig vor ihm vorbei.', myth: 'Der Nemeische Löwe, dessen Fell keine Waffe durchdringen konnte. Herakles erwürgte ihn als erste Arbeit und trug sein Fell fortan als Rüstung.' },
    Vir: { n: 'Jungfrau', ess: 'ein großes Stück Himmel und eine noch größere To-do-Liste', moon: 'Ordnung; ein aufgeräumter Schreibtisch ist deine Liebessprache', rise: 'gefasst, aufmerksam, hat den Tippfehler schon gesehen', fact: 'Das größte Tierkreissternbild: Die Sonne verbringt hier etwa 45 Tage. Hinter Spica liegt der Virgo-Galaxienhaufen.', myth: 'Eine Erntegöttin, oft Astraia oder Persephone, mit einer Weizenähre in der Hand. Der Name ihres hellsten Sterns, Spica, bedeutet genau das: Ähre.' },
    Lib: { n: 'Waage', ess: 'Gleichgewicht, nach drei Werktagen Abwägen', moon: 'Harmonie; Streit leert deinen Akku', rise: 'charmant, diplomatisch, schwer zu lesen', fact: 'Ihre Sterne waren einst die Scheren des Skorpions: Zuben el Genubi heißt „die südliche Schere“.', myth: 'Die einzige Tierkreisfigur, die ein Gegenstand ist und kein Lebewesen: die Waage der Gerechtigkeit, gehalten von Astraia nebenan in der Jungfrau. Ihre Sterne waren einst die Scheren des Skorpions.' },
    Sco: { n: 'Skorpion', ess: 'Intensität im Kompaktformat', moon: 'Tiefe oder gar nichts', rise: 'eine ruhige Oberfläche über einem sehr tiefen See', fact: 'Die Sonne durchquert ihn in etwa einer Woche. Sein Herz ist Antares, ein Roter Überriese, hunderte Male breiter als die Sonne.', myth: 'Der Skorpion, der den großen Jäger Orion tötete. Die Götter setzten beide an gegenüberliegende Seiten des Himmels, darum geht Orion unter, wenn der Skorpion aufgeht.' },
    Oph: { n: 'Schlangenträger', ess: 'Heiler-Energie, Regelbrecher-Vibes; du warst immer der 13. Gast', moon: 'Dinge reparieren, und Menschen, ob sie wollen oder nicht', rise: 'geheimnisvoll; niemand findet dich in seiner Horoskop-App', fact: 'Der Schlangenträger, verbunden mit dem Heiler Asklepios. Keplers Supernova von 1604 und Barnards Pfeilstern liegen beide hier.', myth: 'Asklepios, ein Heiler, so begabt, dass er Tote zurückholen konnte. Zeus erschlug ihn, damit Sterbliche sterblich blieben, und setzte ihn dann mit einer Schlange an den Himmel, bis heute ein Symbol der Medizin.' },
    Sgr: { n: 'Schütze', ess: 'Zielen aufs Zentrum der Galaxis, ganz wörtlich', moon: 'Freiheit und ein Flugticket', rise: 'optimistisch, laut, plant schon die nächste Reise', fact: 'Der Schütze zeigt zum Zentrum der Milchstraße und zu Sgr A*, dem Schwarzen Loch, das das EHT 2022 abgebildet hat.', myth: 'Ein Kentaur mit Bogen, oft Krotos, der Erfinder des Bogenschießens, der aufs Herz des Skorpions zielt. Für Astronomen zeigt sein Pfeil zum Zentrum unserer Galaxis.' },
    Cap: { n: 'Steinbock', ess: 'langsam klettern, stetig, in guten Schuhen', moon: 'Ziele; Gefühle sind für Donnerstag eingeplant', rise: 'erst ernst, lustig, sobald man dich kennt', fact: 'Eine Ziege mit Fischschwanz aus der babylonischen Himmelskunde und nach dem Krebs das zweitlichtschwächste Tierkreissternbild.', myth: 'Eine Meerziege, halb Ziege, halb Fisch, geerbt aus der babylonischen Himmelskunde. Die Griechen erzählten, Pan sei in den Nil gesprungen und habe sich halb in einen Fisch verwandelt, um dem Ungeheuer Typhon zu entkommen.' },
    Aqr: { n: 'Wassermann', ess: 'originelle Ideen, etwas zu früh geliefert', moon: 'Unabhängigkeit; du liebst die Menschheit, mit Menschen ist es schwieriger', rise: 'freundlich, ein bisschen außerirdisch', fact: 'Hier liegt der Helixnebel, einer der nächsten Planetarischen Nebel. Das „Zeitalter des Wassermanns“ beginnt, wenn der Frühlingspunkt hier ankommt, um 2600 n. Chr.', myth: 'Ganymed, der trojanische Jüngling, den Zeus auf den Olymp holte, damit er den Göttern einschenkt. Am Himmel kippt er einen Krug, dessen Wasser zum Südlichen Fisch strömt.' },
    Psc: { n: 'Fische', ess: 'Träumen in Aquarell; der Frühlingspunkt wohnt jetzt hier', moon: 'Intuition, Musik und lange Duschen', rise: 'sanft, schwer zu greifen, ein bisschen woanders', fact: 'Der Frühlingspunkt, an dem das „Zeichen Widder“ beginnt, liegt heute tatsächlich in den Fischen.', myth: 'Aphrodite und ihr Sohn Eros verwandelten sich in Fische und banden sich mit einer Schnur zusammen, um einander auf der Flucht vor Typhon nicht zu verlieren.' }
  },
  cn: { Cet: 'Walfisch', Ori: 'Orion', Sex: 'Sextant', Aur: 'Fuhrmann', Peg: 'Pegasus', Sct: 'Schild', Crv: 'Rabe', Crt: 'Becher', Hya: 'Wasserschlange', Ser: 'Schlange', Her: 'Herkules', Boo: 'Bärenhüter', CMi: 'Kleiner Hund', Aql: 'Adler', Eri: 'Eridanus', Mon: 'Einhorn', PsA: 'Südlicher Fisch', Lup: 'Wolf', CrA: 'Südliche Krone', Com: 'Haar der Berenike', LMi: 'Kleiner Löwe', Lyn: 'Luchs', Tri: 'Dreieck', And: 'Andromeda', Per: 'Perseus', Cen: 'Zentaur', Mic: 'Mikroskop', Sge: 'Pfeil', Equ: 'Füllen', Del: 'Delfin', Vul: 'Fuchs', CrB: 'Nördliche Krone', Lyr: 'Leier', Cyg: 'Schwan', Lac: 'Eidechse' },
  pl: { Sun: ['Sonne', 'Kern'], Moon: ['Mond', 'Gefühle'], Mercury: ['Merkur', 'Verstand'], Venus: ['Venus', 'Liebe'], Mars: ['Mars', 'Antrieb'], Jupiter: ['Jupiter', 'Glück'], Saturn: ['Saturn', 'Disziplin'], Uranus: ['Uranus', 'Rebellion'], Neptune: ['Neptun', 'Träume'], Pluto: ['Pluto', 'Wandlung'] },
  rd: {
    Ari: { st: ['kopfüber, bevor alle anderen zu Ende gedacht haben', 'wie der erste Dominostein', 'mit voller Lautstärke, ohne Aufwärmen'], do: ['Fang die Sache an', 'Nimm zwei Stufen auf einmal'], dont: ['Die wütende Nachricht abschicken', 'Zwölf Projekte bei 40 % liegen lassen'] },
    Tau: { st: ['langsam, gründlich und mit Snacks', 'mit der Geduld eines Gletschers', 'nur mit vollem Magen'], do: ['Kauf das gute Olivenöl', 'Gönn dir eine lange Mittagspause'], dont: ['Dich hetzen lassen', 'Den Nachtisch auslassen'] },
    Gem: { st: ['in zwei Richtungen zugleich', 'mit laufendem Kommentar', 'über drei Gruppenchats gleichzeitig'], do: ['Antworte zurück', 'Lern einen schrägen Fakt'], dont: ['Den 47. Tab öffnen', 'Anderen die Sätze beenden'] },
    Cnc: { st: ['aus einem sehr gemütlichen Panzer heraus', 'als wäre es ein Familienrezept', 'mit sehr langem Gedächtnis'], do: ['Ruf deine Mutter an', 'Koch eine Suppe'], dont: ['Um 2 Uhr nachts alte Nachrichten lesen', 'Dich die ganze Woche im Panzer verstecken'] },
    Leo: { st: ['laut, warm und mit Publikum', 'als liefe eine Kamera mit', 'mit einem großen goldenen Herzen'], do: ['Zieh das glänzende Teil an', 'Mach jemandem laut ein Kompliment'], dont: ['Auf Applaus warten', 'Die Musikauswahl an dich reißen'] },
    Vir: { st: ['mit Checkliste und Ersatz-Checkliste', 'mit farbcodierter Präzision', 'nachdem du die Anleitung zweimal gelesen hast'], do: ['Räum eine Schublade auf', 'Mach die Tabelle'], dont: ['Die Tippfehler anderer korrigieren', 'Den Plan neu planen'] },
    Lib: { st: ['nachdem du beide Seiten zweimal abgewogen hast', 'mit tadellosen Manieren', 'erst, wenn alles ästhetisch stimmt'], do: ['Such das Restaurant aus', 'Kauf Blumen'], dont: ['Fünf Leute nach ihrer Meinung fragen', 'Zustimmen, nur um des Friedens willen'] },
    Sco: { st: ['intensiv, in einem sehr kurzen Zeitfenster', 'mit Pokerface', 'ganz oder gar nicht'], do: ['Sag das Ehrliche', 'Geh bei einem Thema in die Tiefe'], dont: ['Buch führen, wer was schuldet', 'Das Profil deines Ex checken'] },
    Oph: { st: ['ohne Drehbuch, wie der 13. Gast mit dem besten Geschenk', 'mit Heilerhänden und dem Timing eines Rebellen', 'ruhig, wie ein Schlangenbeschwörer'], do: ['Hilf jemandem, der nicht gefragt hat', 'Brich eine kleine Regel'], dont: ['Auf jeder Party dein Zeichen erklären', 'Versuchen, alle zu reparieren'] },
    Sgr: { st: ['weit zielend, oft aufs Zentrum der Galaxis', 'mit immer halb gepacktem Rucksack', 'optimistisch, mit Pfeilen in Reserve'], do: ['Buch die Reise', 'Such heute Nacht die Milchstraße'], dont: ['Versprechen, was du nicht halten kannst', 'Den ganzen Reiseplan erzählen'] },
    Cap: { st: ['Schritt für Schritt, bergauf, ohne einen Beintag auszulassen', 'wie eine langfristige Geldanlage', 'mit einem Fünfjahresplan'], do: ['Erledige zuerst die langweilige Aufgabe', 'Kauf gute Schuhe'], dont: ['Deine Gefühle in den Kalender eintragen', 'Am Sonntag Arbeitsmails beantworten'] },
    Aqr: { st: ['so, dass die Leute es in etwa zehn Jahren verstehen', 'auf deiner eigenen Frequenz', 'zum Wohl der Menschheit, meistens'], do: ['Teil die schräge Idee', 'Tritt einem Verein bei'], dont: ['Es erklären, als wären die anderen hinterher', 'Eine Woche lang verschwinden'] },
    Psc: { st: ['in Aquarell, mit der Strömung', 'nach Gefühl, nicht nach Karte', 'wie ein Lied, das du nicht aus dem Kopf bekommst'], do: ['Hör ein Album von Anfang bis Ende', 'Geh schwimmen'], dont: ['Den Wecker ignorieren', 'Die Laune aller aufsaugen'] }
  },
  os: { Cet: 'wie ein Wal: selten, aber gewaltig', Ori: 'wie ein Jäger mit hervorragender Haltung', Sex: 'präzise, mit Messinstrumenten', Aur: 'vom Fahrersitz aus', Peg: 'auf Flügeln, manchmal übers Ziel hinaus', Sct: 'hinter einem sehr guten Schild', Crv: 'clever, wie ein Rabe mit Plan', Crt: 'aus einem Becher, der immer halb voll ist', Hya: 'beharrlich; schlag ein Problem ab und zwei wachsen nach', Ser: 'geschmeidig, um jedes Hindernis herum', Her: 'als wäre es eine von zwölf Arbeiten', Aql: 'aus großer Höhe', Boo: 'stetig, alles aufs Ziel zutreibend', CMi: 'treu, wie ein kleiner Hund' },
  lead: { Mercury: 'Du denkst und sprichst', Venus: 'Du liebst', Mars: 'Du gehst auf das los, was du willst,', Jupiter: 'Du wächst', Saturn: 'Du trägst Verantwortung', Uranus: 'Du brichst Regeln', Neptune: 'Du träumst', Pluto: 'Du erfindest dich neu' },
  gen: { do: 'Schau heute Nacht nach oben', dont: 'Vergessen, nach oben zu schauen' },
  phases: ['Neumond', 'Zunehmende Sichel', 'Erstes Viertel', 'Zunehmender Mond', 'Vollmond', 'Abnehmender Mond', 'Letztes Viertel', 'Abnehmende Sichel'],
  why: [['Präzession', 'Die Zeichen werden vom Frühlingspunkt aus gezählt, eine Konvention, die vor etwa zweitausend Jahren festgelegt wurde, als die Sonne zur Tagundnachtgleiche im Widder stand. Die Erdachse taumelt wie ein langsamer werdender Kreisel, eine volle Runde in ~25 800 Jahren, und das hat den Frühlingspunkt etwa 30° entlang des Tierkreises in die Fische getragen. Die Zeichen wanderten mit dem Frühlingspunkt; die Sterne blieben, wo sie waren.'], ['Ungleiche Sternbilder', '1930 übernahm die Internationale Astronomische Union offizielle Grenzen, gezogen von Eugène Delporte, die den Himmel in 88 Felder aufteilen. Entlang der Sonnenbahn sind sie sehr unterschiedlich: Die Jungfrau überspannt etwa 44° der Ekliptik, der Skorpion keine 7°. Die Sonne verweilt rund 45 Tage in der Jungfrau und durchquert den Skorpion in etwa einer Woche.'], ['Schlangenträger', 'Zwischen Skorpion und Schütze durchquert die Sonnenbahn den Schlangenträger (Ophiuchus), etwa 18 Tage lang, ungefähr vom 30. November bis 18. Dezember. Der aus der babylonischen Astronomie geerbte Tierkreis mit zwölf Zeichen brauchte zwölf gleiche Schritte von 30°, passend zu den Monaten, also war für ein dreizehntes kein Platz.'], ['Abseits des Bandes', 'Die Mondbahn ist etwa 5° gegen die Ekliptik geneigt, die Plutobahn etwa 17°, deshalb zieht der Mond regelmäßig durch Orion und Walfisch, und Pluto weicht noch viel weiter ab. Die Himmelskarte markiert sie mit „außerhalb des Tierkreises“.']],
  how: ['Die Positionen stammen aus Astronomy Engine (Don Cross), einer Open-Source-Bibliothek, die gegen NOVAS und JPL-Ephemeriden auf etwa eine Bogenminute geprüft ist. Alles läuft in deinem Browser; nichts, was du eingibst, verlässt diese Seite.', 'Für jedes Objekt nimmt die App seine scheinbare Position, gesehen von deinem Geburtsort in diesem Moment, und bestimmt das offizielle Sternbild mit der Methode von Roman (1987): Die Position wird auf die Epoche B1875 präzediert, in der Delportes Grenzen als Linien konstanter Rektaszension und Deklination gezogen sind.', '„Laut Astrologie“ verwendet den üblichen tropischen Tierkreis: die geozentrische ekliptikale Länge zum Datum, vom Frühlingspunkt an in zwölf Zeichen zu 30° geteilt. Das aufgehende Sternbild ist das Sternbild des Ekliptikpunkts am Osthorizont, das astronomische Gegenstück zum astrologischen Aszendenten. Die Geburtszeit wird mit der historischen Zeitzonen-Datenbank deines Browsers in UTC umgerechnet, Sommerzeit inklusive.'],
  dom: { Sun: 'Aufmerksamkeit und Energie', Moon: 'Stimmung und Instinkt', Mercury: 'Nachrichten, Pläne und Gespräche', Venus: 'Liebe, Geschmack und Geld', Mars: 'Antrieb und Temperament', Jupiter: 'Glück und Wachstum', Saturn: 'Pflichten und Grenzen' },
  aspn: ['in Konjunktion mit', 'im Sextil zu', 'im Quadrat zu', 'im Trigon zu', 'in Opposition zu'],
  aspv: [d => `Im Fokus: ${d}.`, d => `Eine kleine Chance: ${d}. Nutze sie.`, d => `Reibung: ${d}. Erst durchatmen, dann antworten.`, d => `Es fließt leicht: ${d}.`, d => `In zwei Richtungen gezogen: ${d}. Such die Mitte.`],
  nat: { Sun: 'deiner Sonne', Moon: 'deinem Mond', Asc: 'deinem Aszendenten' },
  pdom: { SunSun: 'Identität', MoonMoon: 'emotionaler Rhythmus', SunMoon: 'Fürsorge und Geborgenheit', MoonSun: 'Fürsorge und Geborgenheit', VenusMars: 'Chemie', MarsVenus: 'Chemie', VenusVenus: 'Geschmack und Zuneigung', MercuryMercury: 'wie ihr redet' },
  pvibe: ['verschmolzen, gleiche Wellenlänge', 'ein freundlicher Funke', 'Reibung, die es spannend hält', 'leichter Fluss', 'Gegensätze ziehen sich an'],
  verd: ['Steht in den (echten) Sternen.', 'Starkes Signal, sehr wenig Rauschen.', 'Interessant. Mit Neugier weitermachen.', 'Gegensätze, mit Hausaufgaben.'],
  dir8: ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'],
  facts: {
    Mercury: ['Ein Jahr auf Merkur dauert 88 Erdtage, ein Tag von Sonnenaufgang zu Sonnenaufgang aber 176.', 'Die Temperatur schwankt von etwa 430 °C am Tag bis −180 °C in der Nacht.', 'Er hat keine Monde und fast keine Atmosphäre.', 'Sein Eisenkern reicht bis etwa 85 % des Planetenradius.', 'Er ist der sonnennächste Planet, aber nicht der heißeste: Das ist die Venus.', 'In Kratern an seinen Polen, die nie Sonnenlicht sehen, liegt Wassereis.', 'Die langsame Drehung seiner Bahn war eine der ersten Bestätigungen von Einsteins Allgemeiner Relativitätstheorie.', 'Er ist etwas größer als unser Mond und kleiner als der Jupitermond Ganymed.', 'Er entfernt sich nie mehr als etwa 28° von der Sonne, such ihn also tief in der Dämmerung.', 'Die NASA-Sonde MESSENGER umkreiste ihn von 2011 bis 2015; BepiColombo von ESA und JAXA ist der nächste Besucher.'],
    Venus: ['Ein Tag auf der Venus (243 Erdtage) ist länger als ihr Jahr (225 Tage).', 'Sie dreht sich rückwärts, dort geht die Sonne also im Westen auf.', 'Ihre Oberfläche hat etwa 465 °C, heiß genug, um Blei zu schmelzen.', 'Der Druck am Boden ist etwa 92-mal so hoch wie auf der Erde, wie in 900 m Meerestiefe.', 'Ihre Wolken bestehen aus Tröpfchen von Schwefelsäure.', 'Nach dem Mond ist sie das hellste natürliche Objekt am Nachthimmel.', 'Sie ist fast ein Zwilling der Erde: 95 % unseres Durchmessers.', 'Sie zeigt Phasen wie der Mond; Galileis Beobachtung stützte das heliozentrische Weltbild.', 'Die sowjetische Sonde Venera 13 überlebte 1982 127 Minuten auf ihrer Oberfläche.', 'Sie hat keine Monde und kein globales Magnetfeld.'],
    Mars: ['Olympus Mons ist etwa 22 km hoch, rund zweieinhalbmal so hoch wie der Everest.', 'Der Canyon Valles Marineris ist etwa 4000 km lang.', 'Seine rote Farbe kommt von Eisenoxid, also Rost, im Staub.', 'Ein Marstag dauert etwa 24 Stunden und 40 Minuten.', 'Seine beiden kleinen Monde Phobos und Deimos sind vielleicht eingefangene Asteroiden oder Trümmer eines Einschlags.', 'Phobos nähert sich langsam spiralförmig und wird in einigen zehn Millionen Jahren zerbrechen.', 'Staubstürme können den ganzen Planeten wochenlang einhüllen.', 'Seine Schwerkraft beträgt etwa 38 % der irdischen.', 'Wassereis gibt es in seinen Polkappen und unter der Oberfläche.', 'Alle 26 Monate überholt die Erde den Mars, und er leuchtet am hellsten.'],
    Jupiter: ['Er hat mehr als die doppelte Masse aller anderen Planeten zusammen.', 'Der Große Rote Fleck ist ein Sturm, breiter als die Erde, beobachtet mindestens seit den 1830er-Jahren.', 'Ein Tag dauert weniger als 10 Stunden, so kurz wie bei keinem anderen Planeten.', 'Seine vier größten Monde entdeckte Galilei 1610.', 'Ganymed ist der größte Mond im Sonnensystem, größer als Merkur.', 'Io ist die vulkanisch aktivste bekannte Welt.', 'Europa verbirgt einen salzigen Ozean unter ihrer Eiskruste.', 'Er hat schwache Ringe, entdeckt 1979 von Voyager 1.', 'Sein Magnetfeld ist das stärkste aller Planeten.', 'Sonnenlicht braucht etwa 43 Minuten bis zu ihm.'],
    Saturn: ['Er hat eine geringere Dichte als Wasser: In einer ausreichend großen Badewanne würde er schwimmen.', 'Seine Ringe sind über 270 000 km breit, meist aber nur etwa 10 m dick.', 'Die Ringe bestehen größtenteils aus Wassereis.', 'Ein sechseckiger Jetstream umkreist seinen Nordpol.', 'Sein Mond Titan hat eine dichte Atmosphäre und Seen aus flüssigem Methan.', 'Sein Mond Enceladus sprüht Wasser aus einem verborgenen Ozean ins All.', 'Er hat mehr bekannte Monde als jeder andere Planet.', 'Winde nahe seinem Äquator erreichen etwa 1800 km/h.', 'Galilei sah die Ringe 1610, hielt sie aber für „Ohren“; Huygens erklärte sie Jahrzehnte später.', 'Alle 13 bis 15 Jahre stehen die Ringe für uns genau auf der Kante und verschwinden fast.'],
    Uranus: ['Er ist um 98° gekippt und rollt so um die Sonne.', 'Jeder Pol bekommt etwa 42 Jahre Sonnenlicht, dann 42 Jahre Dunkelheit.', 'Er war der erste mit dem Teleskop entdeckte Planet, 1781 von William Herschel.', 'Herschel wollte ihn nach König Georg III. „Georgs Stern“ nennen.', 'Seine blaugrüne Farbe kommt von Methan, das rotes Licht verschluckt.', 'Er hat die kälteste Planetenatmosphäre, bis etwa −224 °C.', 'Seine Monde sind nach Figuren von Shakespeare und Alexander Pope benannt.', 'Seine 13 bekannten Ringe wurden 1977 gefunden, als sie das Licht eines Sterns verdeckten.', 'Nur eine Raumsonde war dort: Voyager 2, 1986.', 'Mit etwa 5,7 mag ist er unter sehr dunklem Himmel gerade noch mit bloßem Auge sichtbar.'],
    Neptune: ['Er wurde zuerst mit Mathematik gefunden: vorhergesagt von Le Verrier und 1846 von Galle entdeckt.', 'Galilei sah ihn vermutlich schon 1612 und notierte ihn als Stern.', 'Er hat die schnellsten Winde im Sonnensystem, über 2000 km/h.', 'Ein Neptunjahr dauert etwa 165 Erdjahre.', 'Sein größter Mond Triton umläuft ihn rückwärts und wurde wohl aus dem Kuipergürtel eingefangen.', 'Auf Triton gibt es Stickstoff-Geysire.', 'Nur Voyager 2 hat ihn besucht, 1989.', 'Er strahlt etwa 2,6-mal mehr Energie ab, als er von der Sonne bekommt.', 'Sonnenlicht braucht etwa vier Stunden bis zu ihm.', 'Für das bloße Auge ist er zu schwach; du brauchst ein Fernglas oder Teleskop.']
  },
  dso: {
    pleiades: { n: 'Die Plejaden (M45)', ty: 'Offener Sternhaufen · 444 Lichtjahre', f: ['Einer der nächsten Sternhaufen, entstanden vor etwa 100 Millionen Jahren.', 'Die meisten sehen sechs Sterne; unter dunklem Himmel sind es über ein Dutzend. In Japan heißt er Subaru.'], hs: 'Du ziehst Menschen an: Ein Planet hier bringt deinen Freundeskreis und dein Talent, Leute zusammenzubringen, zum Leuchten.' },
    hyades: { n: 'Die Hyaden & Aldebaran', ty: 'Offener Sternhaufen · 153 Lichtjahre', f: ['Der erdnächste offene Sternhaufen, er bildet das V im Gesicht des Stiers.', 'Aldebaran gehört nicht dazu: Er steht davor, in weniger als halber Entfernung.'], hs: 'Du gehörst zu deinen Leuten und stichst trotzdem heraus.' },
    crab: { n: 'Krebsnebel (M1)', ty: 'Supernovaüberrest · 6500 Lichtjahre', f: ['Die Trümmer eines Sterns, dessen Explosion chinesische Astronomen 1054 aufzeichneten.', 'In seinem Herzen dreht sich ein Pulsar 30-mal pro Sekunde.'], hs: 'Wandlung nach einem großen Knall: Du baust dich schneller und strahlender wieder auf, als alle erwarten.' },
    m35: { n: 'M35', ty: 'Offener Sternhaufen · 2800 Lichtjahre', f: ['Ein reicher Haufen aus Hunderten Sternen zu Füßen der Zwillinge.', 'Im selben Teleskopfeld liegt NGC 2158, ein viel älterer und fernerer Haufen.'], hs: 'Du siehst Detail und großes Bild mit einem Blick.' },
    beehive: { n: 'Praesepe, der Krippenhaufen (M44)', ty: 'Offener Sternhaufen · 577 Lichtjahre', f: ['Mit bloßem Auge ein nebliger Fleck; Galileis Teleskop löste ihn in etwa 40 Sterne auf.', 'Um mehrere seiner Sterne wurden Planeten gefunden.'], hs: 'Fleißig, produktiv, süß: Ein Planet hier macht aus deiner Energie Teamarbeit.' },
    regulus: { n: 'Regulus', ty: 'Stern · 79 Lichtjahre', f: ['„Der kleine König“ dreht sich so schnell, dass er am Äquator ausbeult.', 'Er liegt fast auf der Ekliptik, deshalb ziehen Mond und Planeten oft an ihm vorbei.'], hs: 'Ein königlicher Hauch: Führung fällt dir leicht, wenn dieser Stern aufleuchtet.' },
    leo1: { n: 'Leo-I-Gruppe (M95, M96, M105)', ty: 'Galaxiengruppe · 35 Millionen Lichtjahre', f: ['Drei helle Galaxien innerhalb weniger Grad unter dem Bauch des Löwen.', 'Ein riesiger Ring aus Wasserstoffgas, der Leo-Ring, umschlingt einen Teil der Gruppe.'], hs: 'Gemeinsam stark: Deine besten Ideen wachsen, wenn du sie mit einer kleinen, vertrauten Gruppe teilst.' },
    leotrio: { n: 'Leo-Triplett', ty: 'Wechselwirkende Galaxien · 35 Millionen Lichtjahre', f: ['M65, M66 und NGC 3628 zerren mit ihrer Schwerkraft aneinander.', 'NGC 3628, die „Hamburger-Galaxie“, zieht einen Gezeitenschweif hinter sich her, herausgerissen bei der Begegnung.'], hs: 'Du blühst auf in lebhaften Freundschaften und ein bisschen freundlichem Wettstreit.' },
    virgo: { n: 'Virgo-Haufen & M87', ty: 'Galaxienhaufen · 54 Millionen Lichtjahre', f: ['Mehr als tausend Galaxien, das Herz unseres Lokalen Superhaufens.', 'Das Schwarze Loch in M87 war das erste, das je abgebildet wurde, 2019 vom Event Horizon Telescope.'], hs: 'Du schaust tief: Du spürst die größere Struktur hinter dem Alltagschaos.' },
    sombrero: { n: 'Sombrerogalaxie (M104)', ty: 'Spiralgalaxie · 30 Millionen Lichtjahre', f: ['Fast von der Kante gesehen wirkt ihr Staubband wie eine Hutkrempe.', 'Ihr zentrales Schwarzes Loch wiegt etwa eine Milliarde Sonnen.'], hs: 'Stil mit Substanz: eine ruhige, elegante Oberfläche, die echte Tiefe verbirgt.' },
    spica: { n: 'Spica', ty: 'Doppelstern · 250 Lichtjahre', f: ['Zwei heiße Sterne umkreisen einander alle vier Tage, so eng, dass beide eiförmig sind.', 'Hipparch entdeckte die Präzession unter anderem, indem er Spicas Position mit älteren Aufzeichnungen verglich.'], hs: 'Erntezeit: Was du früher gesät hast, zahlt sich jetzt aus.' },
    antares: { n: 'Antares & die Rho-Ophiuchi-Wolken', ty: 'Roter Überriese · 550 Lichtjahre', f: ['An die Stelle der Sonne gesetzt, würde Antares die Marsbahn verschlucken.', 'Daneben sind die Rho-Ophiuchi-Wolken eine der nächsten Sternentstehungsregionen, etwa 400 Lichtjahre entfernt.'], hs: 'Großes Herz, große Gefühle: Intensität wird dein Treibstoff statt dein Sturm.' },
    lagoon: { n: 'Lagunennebel (M8)', ty: 'Sternentstehungsnebel · etwa 5000 Lichtjahre', f: ['Eine leuchtende Wasserstoffwolke, in der gerade jetzt neue Sterne entstehen.', 'Unter dunklem Himmel ist er mit bloßem Auge als schwacher grauer Fleck sichtbar.'], hs: 'Kreative Brutzeit: Etwas Neues entsteht; gib ihm Raum, bevor du es zeigst.' },
    trifid: { n: 'Trifidnebel (M20)', ty: 'Nebel · etwa 5000 Lichtjahre', f: ['Drei Nebelarten in einem: Emissions-, Reflexions- und Dunkelnebel.', 'Dunkle Staubbänder teilen ihn in drei Lappen, daher der Name.'], hs: 'Viele Seiten von dir: feurig, sanft und geheimnisvoll am selben Tag.' },
    gc: { n: 'Galaktisches Zentrum (Sgr A*)', ty: 'Supermassereiches Schwarzes Loch · 26 000 Lichtjahre', f: ['Ein Schwarzes Loch von etwa vier Millionen Sonnenmassen sitzt im Zentrum der Milchstraße.', 'Sterne, die es umkreisen, verrieten seine Masse, eine Arbeit, die 2020 den Physik-Nobelpreis erhielt.'], hs: 'Schwerkraft: Menschen kreisen um dich; nutze diese Anziehung weise.' },
    m22: { n: 'M22', ty: 'Kugelsternhaufen · 10 600 Lichtjahre', f: ['Einer der ersten je entdeckten Kugelsternhaufen, 1665.', 'Er enthält sogar einen Planetarischen Nebel, eine Seltenheit in Kugelsternhaufen.'], hs: 'Alte Weisheit: Frag jemand Älteren; die Antwort wird besser sein, als du denkst.' },
    saturnneb: { n: 'Saturnnebel (NGC 7009)', ty: 'Planetarischer Nebel', f: ['Die leuchtende Hülle eines sterbenden sonnenähnlichen Sterns, benannt nach seiner ringartigen Form.', 'William Herschel entdeckte ihn 1782.'], hs: 'Elegante Abschlüsse: Etwas Altes loszulassen schafft Platz für dein nächstes Kapitel.' },
    helix: { n: 'Helixnebel (NGC 7293)', ty: 'Planetarischer Nebel · 700 Lichtjahre', f: ['Einer der nächsten Planetarischen Nebel, Spitzname „Auge Gottes“.', 'Sein Hauptring ist etwa zwei Lichtjahre breit.'], hs: 'Gesehen werden: Jemand schenkt dir mehr Aufmerksamkeit, als du glaubst.' },
    phantom: { n: 'Phantomgalaxie (M74)', ty: 'Spiralgalaxie · 32 Millionen Lichtjahre', f: ['Eine fast perfekt von oben gesehene „Grand-Design“-Spirale.', 'Für ihre Größe ist sie berüchtigt lichtschwach, daher der Name.'], hs: 'Stille Präsenz: Dein Einfluss wirkt am besten hinter den Kulissen.' }
  }
};
})();

Object.assign(I18N.de.t, {
  cRise: 'Wahrer Aszendent', riseLbl: 'Aszendent', riseSub: 'aufgehendes Sternbild',
  riseExp: 'Das Sternbild, das im Moment deiner Geburt entlang der Sonnenbahn am Osthorizont aufging: die echte Version des astrologischen Aszendenten.',
  fRemember: 'Meine Daten auf diesem Gerät speichern', fNew: 'Neues Horoskop',
  fCoordHint: 'Dezimalgrad verwenden. Norden und Osten sind positiv, Süden und Westen negativ. Beispiel: Đakovo 45.31, 18.41 · New York 40.71, −74.01. Du kannst beide Zahlen ins erste Feld einfügen.',
  tabEvents: 'Himmel heute Nacht', genT: 'Planeten deiner Generation', genSub: 'Diese Planeten wandern langsam. Ihre Stellung teilst du mit den meisten Menschen, die im selben Zeitraum geboren wurden.', exT1: 'Tierkreiszeichen (klassisches Horoskop)', exD1: 'Zwölf gleiche Abschnitte zu 30°, gezählt vom Frühlingspunkt. Ein Kalender, nicht der Himmel.',
  exT2: 'Sternbild (echtes Horoskop)', lgOld: 'Tierkreiszeichen, gleich 30° (klassisches Horoskop)', lgReal: 'IAU-Sternbilder, echte Breite (echtes Horoskop)', domePlay: '▶ Himmel abspielen', domePause: '❚❚ Pause', exD2: 'Die echten Sterne hinter der Sonne: dreizehn unterschiedlich breite Felder mit offiziellen IAU-Grenzen.',
  readT: 'So liest du die Karte',
  readL: ['Äußerer Ring: die 12 Tierkreiszeichen, jedes genau 30°.', 'Innerer Ring: die 13 echten Sternbilder, jedes so breit, wie es wirklich ist.', 'Farbiger Abschnitt: das Sternbild, in dem die Sonne bei deiner Geburt stand.', 'Schattierte untere Hälfte: der Himmel unter dem Horizont bei deiner Geburt. Der orange Punkt links ist Osten, wo dein wahrer Aszendent aufging. Beides erscheint nur mit Geburtszeit.', 'Kreise: Sonne, Mond und Planeten an ihren echten Positionen. Tippen oder darüberfahren für Details. In der Mitte steht das Jahr.']
});
I18N.de.hz = {
  rel: (mi, s) => {
    const n = ['', 'ein Sternbild', 'zwei Sternbilder', 'drei Sternbilder', 'vier Sternbilder', 'fünf Sternbilder'];
    if (s === 0) return `Der Mond steht heute ${mi}, im selben Sternbild wie deine Sonne bei deiner Geburt.`;
    if (s === 6 || s === 7) return `Der Mond steht heute ${mi}, auf der anderen Seite des Himmels, gegenüber deiner Sonne.`;
    return s < 6 ? `Der Mond steht heute ${mi}, ${n[s]} vor deiner Sonne.` : `Der Mond steht heute ${mi}, ${n[13 - s]} hinter deiner Sonne.`;
  },
  lead: (P, k, np, short) => {
    const a = { Sun: 'deine Sonne', Moon: 'deinen Mond', Asc: 'deinen Aszendenten' }[np], d = { Sun: 'deiner Sonne', Moon: 'deinem Mond', Asc: 'deinem Aszendenten' }[np];
    return [`${P} zieht über ${a}`, `${P} gibt ${d} einen sanften Schub`, `${P} erzeugt Spannung mit ${d}`, `${P} arbeitet harmonisch mit ${d}`, `${P} steht ${d} gegenüber`][k] + (short ? '' : '.');
  },
  aspName: ['Konjunktion', 'Sextil', 'Quadrat', 'Trigon', 'Opposition'],
  zone: [
    ['Die Energie ist auf deiner Seite; heute geht es um dich und deine Pläne.', 'Du fühlst dich mehr wie du selbst als sonst, also zeig es.', 'Der richtige Moment, dich selbst an erste Stelle zu setzen.', 'Neuanfänge haben heute besondere Kraft.', 'Deine Präsenz ist heute spürbar.'],
    ['Im Fokus stehen Geld, Dinge und Komfort.', 'Der richtige Moment, deine Finanzen zu ordnen oder dir etwas Kleines zu gönnen.', '-Dein Körper wünscht sich Ruhe und gutes Essen.', 'Überleg, was dir wirklich etwas wert ist, an Geld und an Zeit.', 'Ein kleiner Kauf könnte dir große Freude machen.'],
    ['Ein Tag für Nachrichten, Anrufe und kurze Ausflüge.', 'Gespräche mit Menschen in deiner Nähe lohnen sich heute.', 'Die Neugier führt, also lerne etwas Neues.', 'Jemand aus der Arbeit oder der Nachbarschaft könnte dich zum Lachen bringen.', 'Ein kurzer Spaziergang macht heute den Kopf frei.'],
    ['Zuhause und Familie wollen deine Aufmerksamkeit.', '-Der richtige Moment zum Aufräumen oder für einen ruhigen Abend daheim.', 'Melde dich bei jemandem aus der Familie.', 'Wurzeln und Erinnerungen sind dir heute wichtiger als sonst.', 'Mach deinen Raum ein bisschen gemütlicher.'],
    ['+Ein Tag für Spaß, Spiel und Kreativität.', '+Flirten und Ausgehen fallen heute leicht.', '+Tu etwas nur, weil es Spaß macht.', 'Eine kreative Idee will heute ausprobiert werden.', '+Geh raus und lach; das zählt heute als produktiv.'],
    ['Im Fokus stehen Arbeit, Routine und Gesundheit.', 'Der richtige Moment, deine To-do-Liste abzuarbeiten.', 'Ein bisschen Ordnung bringt heute viel Ruhe.', 'Kleine Gewohnheiten bewirken heute Großes.', 'Kümmere dich um deinen Körper: Wasser, Essen, Bewegung.'],
    ['Der Tag gehört den anderen: Partnern, Freunden und Kollegen.', 'Beziehungen stehen im Fokus, also hör mehr zu, als du redest.', 'Jemand, der dir nahesteht, braucht deine Aufmerksamkeit.', 'Zusammenarbeit bringt dich heute weiter als ein Alleingang.', 'Was andere dir heute spiegeln, sagt viel über dich.'],
    ['Ein Tag für tiefere Gespräche und gemeinsames Geld.', 'Was unter der Oberfläche liegt, kommt ans Licht.', 'Der richtige Moment, etwas loszulassen, das dich bremst.', 'Ein ehrliches Gespräch kann heute eine Beziehung verbessern.', 'Sieh dir gemeinsame Rechnungen und Pflichten an.'],
    ['Dein Blick reicht weit: Reisen, Lernen, das große Ganze.', 'Der richtige Moment, eine Reise zu planen oder einen Kurs zu buchen.', 'Eine Idee aus unerwarteter Quelle ist heute Gold wert.', 'Lies etwas, das deinen Horizont erweitert.', 'Ein Gespräch mit jemandem aus einer anderen Kultur bereichert dich heute.'],
    ['Karriere und Ansehen stehen im Fokus.', 'Der richtige Moment, dich denen zu zeigen, die entscheiden.', 'Arbeite an einem langfristigen Ziel, auch mit einem kleinen Schritt.', 'Dein Einsatz bei der Arbeit ist heute sichtbarer als sonst.', 'Überleg, wo du in einem Jahr sein willst.'],
    ['+Freunde und Gruppen bringen gute Energie.', '+Der richtige Moment für ein Treffen oder ein gemeinsames Projekt.', 'Deine Idee könnte der ganzen Gruppe gefallen.', 'Melde dich bei jemandem, den du lange nicht gesehen hast.', 'Gemeinsame Wünsche erfüllen sich heute leichter.'],
    ['-Ein Tag für Ruhe, Rückzug und Träume.', '-Du brauchst etwas Zeit für dich, um aufzutanken.', '-Deine Intuition ist stark; schreib deine Träume auf.', '-Leise und langsam ist heute das richtige Tempo.', '-Der richtige Moment für Meditation, einen Spaziergang oder frühes Schlafengehen.'],
    ['Ein Zyklus geht zu Ende, also schließ ab, was noch offen ist.', '-Langsamer machen ist heute klug, nicht faul.', 'Bereite den Boden für einen Neuanfang.', 'Räum auf, hak ab und schließ alte Themen.', '-Gib dir Zeit, bevor du etwas Neues beginnst.']
  ],
  tr: {
    Sun: {
      conj: ['+Heute stehst du im Rampenlicht, ob es dir gefällt oder nicht.', '+Du hast mehr Energie als sonst; steck sie in etwas Eigenes.', 'Der richtige Moment, klar und laut zu sagen, was du willst.', 'Ein Tag, um zu sein, wer du bist, ohne dich zu entschuldigen.', '+Die Leute bemerken dich heute leichter, also nutz das.', 'Deine Ziele haben heute Rückenwind.'],
      good: ['Die Dinge laufen ohne viel Druck in deine Richtung.', 'Die Leute bemerken heute leichter, was du gut machst.', 'Dein Selbstvertrauen ist hoch; nutz es für etwas, das du aufschiebst.', 'Du selbst zu sein fällt leicht, und das kommt gut an.', 'Ein kleiner Erfolg heute könnte deine ganze Woche heben.', 'Eine gute Zeit, jemandem zu zeigen, woran du arbeitest.'],
      hard: ['Du könntest mit dem Ego eines anderen zusammenstoßen, oder mit deinem eigenen.', '-Du wirst schneller müde als sonst, also verschwende dich nicht an fremde Dramen.', 'Was du willst und was von dir erwartet wird, passt heute nicht zusammen. Entscheide dich.', 'Du musst heute nicht allen beweisen, dass du recht hast.', '-Wenn alles langsam wirkt, erzwing nichts.', 'Jemand könnte deinen Plan in Frage stellen; hör zu und entscheide dann.']
    },
    Moon: {
      conj: ['Gefühle liegen heute dicht unter der Oberfläche, und das ist in Ordnung.', 'Deine Intuition ist scharf, also vertrau dem ersten Eindruck.', '-Du brauchst Wärme und Vertrautes, also gönn dir das.', 'Heute spürst du leichter, was du wirklich brauchst.', 'Deine Stimmung hängt heute stark von den Menschen um dich ab, also wähl deine Gesellschaft.', '-Ein Abend zu Hause klingt heute besser als sonst.'],
      good: ['Deine Stimmung ist ruhig und du kommst leicht mit Menschen aus.', 'Der richtige Moment für ein Gespräch mit jemandem, der dir nahesteht.', 'Kleinigkeiten machen den Tag heute leicht besser.', 'Andere zu verstehen fällt dir heute leicht, also zeig es.', 'Heute fühlst du dich wohl in deiner Haut.', 'Jemand könnte dich heute angenehm überraschen.'],
      hard: ['Deine Stimmung kann schwanken, also triff keine großen Entscheidungen überstürzt.', 'Kleinigkeiten reizen dich heute leichter als sonst.', 'Wenn dich etwas stört, sag es ruhig, statt in dich hineinzubrodeln.', '-Du brauchst heute mehr Ruhe, als du denkst.', 'Nimm dir die Launen anderer nicht zu Herzen.', 'Gefühle sind laut, aber du musst nicht jedem folgen.']
    },
    Mercury: {
      conj: ['Dein Kopf ist schnell: schreib Ideen auf, bevor sie entwischen.', 'Der richtige Moment für eine wichtige Nachricht, einen Anruf oder eine Absprache.', 'Viel Gerede und viele Informationen, also filtere das Wichtige heraus.', 'Heute findest du leicht die richtigen Worte.', 'Deine Neugier ist groß; frag, was du wissen willst.', 'Ein guter Moment, um zu lernen oder etwas Neues zu lesen.'],
      good: ['Deine Worte treffen heute genau.', 'Lernen, Planen und Papierkram gehen dir leicht von der Hand.', 'Ein Gespräch könnte etwas klären, das schon lange in der Luft hängt.', 'Verhandlungen und Absprachen laufen heute glatt.', 'Die Leute folgen deinen Erklärungen heute leicht.', 'Eine kleine Idee aus einem Gespräch könnte zu etwas Größerem wachsen.'],
      hard: ['Lies deine Nachricht zweimal, bevor du sie abschickst.', 'Heute ist es leicht, falsch zu verstehen oder falsch verstanden zu werden.', 'Unterschreib nichts ungeprüft und streite nicht im Chat.', 'Prüf Uhrzeiten und Adressen doppelt; kleine Fehler lauern.', 'Wenn eine Diskussion sich im Kreis dreht, hör auf und mach morgen weiter.', 'Die Technik könnte zicken, also speicher, woran du arbeitest.']
    },
    Venus: {
      conj: ['+Dein Charme ist heute auf dem Höhepunkt, und jemand wird es bemerken.', '+Der richtige Tag für etwas Schönes: Freunde, Musik, gutes Essen.', '+Du ziehst Menschen mühelos an, also sag ja zur Einladung.', 'Die Schönheit in kleinen Dingen ist heute leicht zu sehen.', 'Ein guter Moment, jemandem zu sagen, was er dir bedeutet.', 'Dein Geschmack ist heute besonders gut; vertrau ihm.'],
      good: ['Beziehungen laufen glatt, also ein guter Moment für ein Date oder eine Versöhnung.', 'Dein Geschmack ist heute treffsicher, bei Dingen und bei Menschen.', 'Eine kleine Aufmerksamkeit ist heute mehr wert als sonst.', 'Ein Kompliment, das du heute machst, kommt zu dir zurück.', 'Geld und Genuss sind heute im Gleichgewicht.', 'Jemand möchte dir heute etwas Gutes tun; lass es zu.'],
      hard: ['Vorsicht bei Spontankäufen; dein Geldbeutel wird es dir danken.', 'In einer Beziehung könnte etwas Eifersucht oder ein Missverständnis aufkommen.', 'Erwarte nicht, dass andere erraten, was du willst; sag es.', 'Miss Liebe heute nicht an Kleinigkeiten; jeder hat mal schlechte Tage.', 'Der Wunsch nach Bequemlichkeit könnte dich von deinen Pflichten ablenken.', 'Wenn du dich übergangen fühlst, frag nach, bevor du etwas annimmst.']
    },
    Mars: {
      conj: ['+Du hast Energie für drei; richte sie aus, bevor sie dich ausrichtet.', '+Der richtige Tag für Training, Möbelrücken oder eine schwere Aufgabe.', '+Der Mut ist da, also nutz ihn für den ersten Schritt.', '+Heute kommst du leicht in Gang; achte nur auf dein Tempo.', 'Deine Geduld ist kürzer als sonst, also wähl deine Kämpfe.', '+Etwas, das du ewig aufschiebst, lässt sich heute in einem Zug erledigen.'],
      good: ['+Was du heute anfängst, hat guten Schwung.', '+Du kannst Widerstand durchbrechen, der dich lange gebremst hat.', '+Ein guter Moment für Sport und alles, was Entschlossenheit braucht.', 'Deine Entschlossenheit gibt anderen heute Vertrauen.', '+Dein Körper ist heute in guter Form; nutz das.', 'Heute bringst du leicht zu Ende, was du anfängst.'],
      hard: ['Deine Zündschnur ist kurz, also zähl bis zehn, bevor du antwortest.', 'Hetz dich nicht, weder im Verkehr noch in Diskussionen.', 'Verwandle Ärger in Bewegung, nicht in eine Nachricht.', 'Pass beim Sport auf Verletzungen auf und wärm dich gut auf.', 'Jemand könnte dich herausfordern; du musst nicht annehmen.', 'Ungeduld kostet heute mehr, als sie bringt.']
    },
    Jupiter: {
      conj: ['Chancen tauchen heute von allein auf, also sag ja.', 'Der Optimismus ist auf dem Höhepunkt; träum groß, aber schreib einen Plan auf.', 'Ein guter Moment, etwas Neues zu lernen oder eine Reise zu planen.', 'Türen, die verschlossen waren, könnten sich einen Spalt öffnen.', 'Das Gefühl, dass alles besser werden kann, ist heute berechtigt.', 'Ein großer Plan bekommt heute ein festes Fundament.', 'Jemand mit mehr Erfahrung könnte dir eine Tür öffnen.', 'Der Glaube an dich selbst öffnet heute neue Möglichkeiten.', 'Eine gute Zeit, darüber nachzudenken, wohin es weitergeht.', 'Du siehst heute leichter das große Ganze, und es sieht gut aus.'],
      good: ['Das Glück gibt dir heute einen kleinen Schubs.', 'Jemand könnte dir Hilfe anbieten oder gute Nachrichten bringen.', 'Großzügigkeit kommt heute mit Zinsen zu dir zurück.', 'Was du in dieser Zeit anstößt, wächst leicht.', 'Ein guter Moment, um eine Gehaltserhöhung, eine Chance oder eine Empfehlung zu bitten.', 'Die Leute sagen heute eher ja zu deinen Ideen.', 'Eine kleine Investition in dich selbst zahlt sich jetzt aus.', 'Dein Optimismus ist heute ansteckend.', 'Eine Reise oder ein Kurs könnte dir mehr bringen, als du erwartest.', 'Du findest heute leicht Verbündete.'],
      hard: ['Pass auf, dass du nicht mehr versprichst, als du halten kannst.', 'Man übertreibt heute leicht, beim Essen, beim Geld oder bei Plänen.', 'Gute Idee, zu großer Bissen; teil sie in kleinere Schritte.', 'Kauf nichts, nur weil es im Angebot ist.', 'Zu viel Selbstvertrauen könnte heute die Details verdecken.', 'Sag nicht zu allem ja; wähl, was du wirklich willst.', 'Optimismus ist gut, aber prüf die Zahlen.', 'Wenn etwas zu gut klingt, frag zweimal nach.', 'Große Pläne brauchen auch kleine, langweilige Arbeit.', 'Achte darauf, dass die Erwartungen anderer nicht über das wachsen, was du leisten kannst.']
    },
    Saturn: {
      conj: ['Ein Tag für ernste Dinge und langfristige Entscheidungen.', 'Verantwortung wiegt schwerer als sonst, aber du baust etwas, das bleibt.', 'Struktur hilft heute; mach einen Plan und halte dich daran.', 'Diese Zeit verlangt Geduld, belohnt aber Ausdauer.', 'Grenzen, die du jetzt ziehst, schützen dich lange.', 'Zeit, das zu erledigen, was du ständig aufschiebst.', 'Ergebnisse kommen langsam, aber sie bleiben.', '-Weniger ist heute mehr; konzentrier dich auf eine Sache.', 'Ein ernstes Gespräch kann heute vieles klären.', 'Setz dir ein klares Ziel für diesen Monat.'],
      good: ['Geduld zahlt sich heute aus: langsame Schritte, solides Fundament.', 'Ein guter Moment, Pflichten und Fristen zu ordnen.', 'Jemand mit mehr Erfahrung könnte dir einen nützlichen Rat geben.', 'Die Mühe, die du jetzt investierst, zeigt sich später.', 'Disziplin fällt dir heute leichter als sonst.', 'Absprachen, die du heute triffst, halten.', 'Eine gute Zeit zum Sparen und Planen.', 'Die Leute schätzen heute deine Zuverlässigkeit.', 'Eine alte Verpflichtung könnte endlich abgeschlossen werden.', 'Ruhig und beständig kommst du heute weit.'],
      hard: ['Hindernisse sind heute zäh, aber nicht von Dauer.', 'Das Gefühl, dass alles schwerer geht, vergeht, also gib nicht auf.', 'Übernimm nicht die Pflichten anderer, nur weil es sonst keiner tut.', 'Fristen drücken; fang mit dem Wichtigsten an.', '-Sei nicht zu streng mit dir; Pausen gehören zur Arbeit.', 'Kritik kann heute wehtun, aber es steckt Wahrheit darin.', 'Wenn sich etwas verzögert, ist das nicht unbedingt deine Schuld.', 'Die Regeln sind heute nicht auf deiner Seite, also hab Geduld.', 'Eine Entscheidung, die du aufschiebst, wird durch Warten nicht leichter.', 'Sturheit bremst heute nur.']
    }
  },
  phase: { 0: 'Es ist Neumond, ein guter Moment für einen Neuanfang oder eine neue Gewohnheit.', 4: 'Es ist Vollmond: Dinge kommen an die Oberfläche und die Energie ist hoch.' },
  quiet: ['Heute wirken keine starken Planeteneinflüsse auf dein Horoskop, also gestaltest du den Tag selbst.', '-Der Himmel drängt dir heute nichts auf; Zeit für Routine und Erholung.', 'Ein ruhiger Tag ohne starke Einflüsse, also nutz ihn für das, was du liebst.', 'Die Planeten lassen dir heute freie Hand.', 'Ohne große Einflüsse hängt heute alles von dir ab.'],
  todayBody: { Sun: 'Die Sonne', Moon: 'Der Mond' }
};
Object.assign(I18N.de.t, {
  profT: n => `Dein Profil: ${n}`, strT: 'Stärken', wkT: 'Achte auf', loveT: 'Liebe', workT: 'Beruf',
  needTime: 'Für ein genaueres Horoskop gib deine Geburtszeit ein. Ohne sie können wir deinen wahren Aszendenten nicht bestimmen, und der Mond kann um bis zu ein Sternbild danebenliegen.'
});
I18N.de.life = {
  Ari: { p: 'Der Widder ist der Starter des Himmels. Du gehst als Erstes los und denkst unterwegs nach, und deine Begeisterung bringt auch andere in Bewegung. Du magst Herausforderungen, schnelle Ergebnisse und ehrliche Antworten. Warten ist deine unliebste Beschäftigung.', s: ['Mut', 'Initiative', 'Ehrlichkeit'], w: ['Ungeduld', 'schneller Ärger', 'unfertige Projekte'], l: 'Du verliebst dich schnell und zeigst es offen. Du brauchst jemanden, der Schritt hält und keine Spielchen spielt.', k: 'Du bist am besten, wenn etwas ins Rollen kommen soll. Neue Projekte, Verkauf und Sport liegen dir, ebenso alles mit einem klaren Anfang.' },
  Tau: { p: 'Der Stier ist beständig und sinnlich. Du baust langsam und behältst, was du gebaut hast. Komfort, gutes Essen, Schönheit und Verlässlichkeit sind dir wichtig, und man vertraut dir, weil du deine Meinung nicht jede Woche änderst.', s: ['Geduld', 'Treue', 'praktischer Sinn'], w: ['Sturheit', 'Widerstand gegen Veränderung', 'Besitzdenken'], l: 'Du brauchst Zeit für den Anfang, bleibst dann aber treu. Du zeigst Liebe durch Fürsorge, Nähe und kleine Annehmlichkeiten.', k: 'Du hast ein gutes Händchen für Geld, Materialien und lange Projekte. Finanzen, Handwerk, Küche und Design fallen dir leicht.' },
  Gem: { p: 'Die Zwillinge sind neugierig und schnell. Du sammelst Ideen, Menschen und Fakten und verknüpfst sie schneller als die meisten. Langeweile ist dein Feind, Gespräche sind dein Treibstoff, und fast alles siehst du von zwei Seiten.', s: ['Neugier', 'Witz', 'Anpassungsfähigkeit'], w: ['Unruhe', 'zerstreute Aufmerksamkeit', 'Unentschlossenheit'], l: 'Du brauchst einen Partner, der auch Freund und guter Gesprächspartner ist. Der Funke im Kopf kommt zuerst.', k: 'Du brauchst eine Arbeit mit vielen Gesprächen und Abwechslung. Medien, Lehre und Verkauf fesseln dich länger als Routine.' },
  Cnc: { p: 'Der Krebs ist der Beschützer. Du spürst die Stimmung, bevor jemand etwas sagt, und vergisst nichts. Zuhause, Familie und deine Leute kommen zuerst, und hinter dem Panzer steckt viel Zärtlichkeit.', s: ['Einfühlungsvermögen', 'Treue', 'Fürsorge'], w: ['wechselnde Launen', 'Nachtragen', 'Rückzug in den Panzer'], l: 'Wenn du dich sicher fühlst, gibst du dich ganz. Du brauchst Wärme, Verlässlichkeit und ein echtes Zuhause.', k: 'Du bist dort gut, wo man sich um Menschen kümmert oder Erinnerungen bewahrt: im Gesundheitswesen, in der Bildung, im Gastgewerbe oder in der Geschichte.' },
  Leo: { p: 'Der Löwe ist warm und großherzig. Du bringst einen Raum zum Leuchten und magst es, wenn der Raum es bemerkt. Stolz, Großzügigkeit und Treue liegen dir im Blut; du führst ganz natürlich und beschützt deine Leute entschlossen.', s: ['Großzügigkeit', 'Selbstvertrauen', 'Wärme'], w: ['Stolz', 'Bedürfnis nach Aufmerksamkeit', 'Sturheit'], l: 'Romantik und Großzügigkeit liegen dir. Du willst Bewunderung und gibst sie voll zurück.', k: 'Dir steht eine sichtbare Rolle, ob du ein Team leitest, auftrittst, unterrichtest oder die kreative Richtung vorgibst.' },
  Vir: { p: 'Die Jungfrau ist die Analytikerin. Du siehst Details, die anderen entgehen, und magst es, wenn etwas ordentlich gemacht ist. Du hilfst gern, gibst nicht an und arbeitest genau, und Liebe zeigst du, indem du reparierst, verbesserst und sorgst.', s: ['Genauigkeit', 'Hilfsbereitschaft', 'Zuverlässigkeit'], w: ['Perfektionismus', 'Sorgen', 'Selbstkritik'], l: 'Du zeigst Liebe durch Taten, nicht durch Reden. Du brauchst jemanden, der die kleinen Dinge bemerkt, die du tust.', k: 'Man schätzt dich dort, wo Genauigkeit zählt. Wissenschaft, Gesundheit, Lektorat und Analyse brauchen dein sorgfältiges Auge.' },
  Lib: { p: 'Die Waage ist die Diplomatin. Du siehst jede Seite, schätzt Gerechtigkeit und Schönheit und weißt, wie man Menschen entspannt. Harmonie ist dir wichtig, manchmal wichtiger, als recht zu bekommen.', s: ['Gerechtigkeitssinn', 'Charme', 'Sinn für Schönheit'], w: ['Unentschlossenheit', 'Konflikte meiden', 'es allen recht machen wollen'], l: 'Partnerschaft steht für dich im Mittelpunkt. Du willst Gleichberechtigung, Eleganz und gegenseitigen Respekt.', k: 'Du kannst verschiedene Wünsche vereinen und achtest dabei auf die Form. Das hilft dir in Recht, Design, Vermittlung und Kundenarbeit.' },
  Sco: { p: 'Der Skorpion ist intensiv und fokussiert. Du gehst in die Tiefe oder gar nicht, durchschaust Fassaden und hütest deine eigenen Geheimnisse gut. Deine Treue reicht bis zum Ende, und nach jeder Krise verwandelst du dich, statt zu zerbrechen.', s: ['Tiefe', 'Entschlossenheit', 'Treue'], w: ['Eifersucht', 'Verschlossenheit', 'Alles-oder-nichts-Denken'], l: 'Du liebst ganz und leidenschaftlich. Vertrauen steht über allem, und Verrat vergisst du nie.', k: 'Dich zieht an, was andere übersehen. Ermittlungen, Psychologie, Medizin und Finanzen bieten dir genug Tiefe, und in Krisen bleibst du ruhig.' },
  Oph: { p: 'Der Schlangenträger ist Heiler und Außenseiter. Der astrologische Tierkreis hat dieses Sternbild ausgelassen, und auch du fühlst dich oft ein wenig außerhalb der üblichen Schubladen. Dich ziehen Wissen an, das Reparieren von Kaputtem und das Brechen von Regeln, die keinen Sinn ergeben.', s: ['heilender Instinkt', 'Neugier', 'Unabhängigkeit'], w: ['Unruhe', 'Verschlossenheit', 'alle um dich herum reparieren wollen'], l: 'Du suchst jemanden, der all deine Seiten annimmt. Du beschützt entschlossen und erwartest Ehrlichkeit.', k: 'Du findest gern heraus, was nicht funktioniert und wie man es heilt. Medizin, Wissenschaft, Therapie und Forschung passen deshalb gut zu dir.' },
  Sgr: { p: 'Der Schütze ist der Entdecker. Du zielst weit, wörtlich auf das Zentrum der Galaxis, und liebst Freiheit, Reisen und große Ideen. Deine Ehrlichkeit kann schroff sein, und dein Optimismus hält andere auf den Beinen.', s: ['Optimismus', 'Ehrlichkeit', 'Freude am Lernen'], w: ['Unruhe', 'Schroffheit', 'zu viel versprechen'], l: 'Du brauchst Freiheit und einen Partner, der zugleich Abenteuergefährte ist.', k: 'Deine Arbeit muss dir Raum zum Wachsen lassen. Reisen, Lehre, Verlagswesen und Wissenschaft geben dir die Weite, die du suchst.' },
  Cap: { p: 'Der Steinbock ist der Kletterer. Du setzt dir ferne Ziele und erreichst sie Schritt für Schritt, mit trockenem Humor unterwegs. Verantwortung und Ehrgeiz sind bei dir stark; Vertrauen gewinnst du langsam und behältst es.', s: ['Disziplin', 'Verantwortung', 'Ausdauer'], w: ['Arbeitssucht', 'Pessimismus', 'Kälte unter Stress'], l: 'Du nimmst Bindung ernst. Liebe zeigst du durch Stabilität und langfristige Pläne.', k: 'Du baust geduldig auf, was Jahre braucht. Management, Ingenieurwesen und Recht belohnen deine Ausdauer.' },
  Aqr: { p: 'Der Wassermann ist das Original. Du denkst deiner Zeit voraus, setzt dich für Gerechtigkeit für alle ein und hütest deine Unabhängigkeit. Mit vielen verstehst du dich gut, öffnen tust du dich nur wenigen.', s: ['Originalität', 'Idealismus', 'Unabhängigkeit'], w: ['emotionale Distanz', 'Sturheit', 'Rebellion um der Rebellion willen'], l: 'Bei dir beginnt Liebe meist als Freundschaft. Du brauchst Raum, Ehrlichkeit und einen Menschen, den deine Unabhängigkeit nicht stört.', k: 'Dich interessiert, was als Nächstes kommt und vielen nützt. Technik, Wissenschaft und Aktivismus passen gut zu dir.' },
  Psc: { p: 'Die Fische sind die Träumer. Du fühlst, was andere fühlen, lebst halb in deiner Fantasie und findest Sinn in Musik, Kunst und kleinen Freundlichkeiten. Zartheit und Intuition sind deine Stärken, und du passt dich fast jeder Strömung an.', s: ['Einfühlungsvermögen', 'Fantasie', 'Intuition'], w: ['Flucht aus der Realität', 'schwache Grenzen', 'fremde Stimmungen aufsaugen'], l: 'Du liebst romantisch und ohne Vorbehalt. Du brauchst Zärtlichkeit und jemanden, der deine Empfindsamkeit schützt.', k: 'Am meisten gibst du dort, wo Fantasie und Fürsorge zusammenkommen: in Kunst, Musik, Heilberufen oder Sozialarbeit.' }
};

Object.assign(I18N.de.t, {
  mTitle: 'Wie ihr unter dem echten Himmel zusammenpasst',
  mNone: 'Eure Planeten bilden keine engen Winkel. Es gibt weder große Reibung noch fertige Rollen, es liegt also an euch.',
  mHow: 'Der Prozentwert ergibt sich aus den Winkeln zwischen Sonne, Mond, Merkur, Venus und Mars in beiden Horoskopen und daraus, wie gut eure Sonnen-Sternbilder zusammenpassen. Er dient der Unterhaltung und sagt nichts über eine echte Beziehung aus.',
  mWho: 'Was ihr jeweils mitbringt', mBoth: 'Was ihr gemeinsam habt', mDyn: 'Wie ihr miteinander auskommt', mLinks: 'Verbindungen zwischen euren Horoskopen',
  mNoT: 'Eine Geburtszeit fehlt, deshalb wurde der Mond dieser Person nicht mitgerechnet.',
  core: 'Deine Sonne', moonL: 'Dein Mond', riseL: 'Erster Eindruck', doT: 'Probier das', dontT: 'Lass das lieber',
  riseExp: 'Dieses Sternbild ging bei deiner Geburt am östlichen Horizont auf.',
  noon: 'Geburtszeit unbekannt, für 12 Uhr berechnet',
  dQuiet: 'Heute steht kein Planet in engem Winkel zu deiner Sonne, deinem Mond oder deinem Aszendenten.',
  dNote: 'Ein Transit ist der Winkel zwischen einem Planeten heute und Sonne, Mond oder Aszendent bei deiner Geburt.',
  foot: 'Die Positionen sind berechnet. Die Horoskope dienen nur der Unterhaltung.', privT: 'Datenschutz'
});
I18N.de.how[0] = 'Die Positionen stammen aus Astronomy Engine (Don Cross), einer Open-Source-Bibliothek, die gegen NOVAS und JPL-Ephemeriden auf etwa eine Bogenminute geprüft ist. Alles wird in deinem Browser berechnet.';
I18N.de.priv = 'Geburtsdatum und Geburtszeit bleiben auf deinem Gerät und werden gelöscht, wenn du den Tab schließt, außer du aktivierst „Meine Daten auf diesem Gerät speichern“. Steht ein Ort nicht in unserer Liste, wird der eingegebene Text zur Suche an Photon (komoot) gesendet. Fotos werden direkt von ESO, ESA, NASA und NOIRLab geladen. Es gibt keine Cookies und kein Tracking.';
I18N.de.v4 = {
  near: n => `Dieses Sternbild liegt nicht auf der Sonnenbahn, deshalb lesen wir das nächstgelegene, das darauf liegt: ${n}.`,
  big: [
    ['Du legst los, während andere noch diskutieren. Das Fertigmachen ist ein anderes Thema.', 'Deine Gefühle kommen schnell und gehen schnell. Du brauchst Raum, sie sofort zu zeigen.', 'Du wirkst direkt und energisch, als wärst du schon auf dem Sprung.'],
    ['Du entscheidest dich für das, was hält: vertraute Menschen, gutes Essen und dein eigenes Tempo.', 'Routine und vertraute Orte beruhigen dich. Wer dich drängt, macht dich nur langsamer.', 'Du wirkst ruhig und verlässlich, und man merkt gleich, dass du dich nicht leicht umstimmen lässt.'],
    ['Dich interessiert von allem ein bisschen, und du denkst am besten laut, im Gespräch.', 'Ein Gefühl verstehst du erst, wenn du darüber gesprochen hast. Lange Stille macht dich unruhig.', 'Du wirkst lebhaft und gesprächig und wechselst das Thema, bevor andere hinterherkommen.'],
    ['Du passt auf deine Leute auf und merkst dir Kleinigkeiten, die andere längst vergessen haben.', 'Am sichersten fühlst du dich zu Hause. Wenn dich etwas verletzt, ziehst du dich zurück, statt es zu sagen.', 'Du wirkst sanft und vorsichtig und öffnest dich erst, wenn du dein Gegenüber einschätzen kannst.'],
    ['Du bringst Wärme in jede Runde und freust dich, wenn man deine Mühe bemerkt.', 'Du möchtest hören, dass man dich schätzt. Stillschweigend vorausgesetzt reicht dir nicht.', 'Du wirkst selbstbewusst und fällst auf, sobald du den Raum betrittst.'],
    ['Du siehst, was nicht ganz stimmt, und es lässt dir keine Ruhe, bis es behoben ist.', 'Ordnung beruhigt dich. Wenn dich etwas beschäftigt, fängst du an aufzuräumen und Listen zu schreiben.', 'Du wirkst gefasst und aufmerksam, wie jemand, der die Anleitung gelesen hat.'],
    ['Fairness und guter Geschmack sind dir wichtig, und du entscheidest erst, wenn du alle Seiten gehört hast.', 'Streit kostet dich Kraft, deshalb gibst du manchmal nur um des Friedens willen nach.', 'Du wirkst charmant und höflich. Was du wirklich denkst, erfährt man erst später.'],
    ['Oberflächliches interessiert dich nicht. Wofür du dich entscheidest, das ziehst du ganz durch.', 'Du fühlst stark und zeigst wenig. Vertrauen schenkst du selten, und es ist schwer zurückzugewinnen.', 'Du wirkst ruhig und etwas geheimnisvoll, und man ahnt, dass da mehr ist.'],
    ['Deine Neugier führt dich über die üblichen Grenzen hinaus, zu allem, was man verstehen oder reparieren kann.', 'Es beruhigt dich, helfen zu können. Vergiss dich dabei nur nicht selbst.', 'Du wirkst ungewöhnlich und etwas verschlossen, deshalb können andere dich schwer einordnen.'],
    ['Du denkst immer schon an die nächste Reise, Idee oder den nächsten Plan und rechnest damit, dass es gut ausgeht.', 'Du brauchst Freiheit. Sobald dich jemand zu fest hält, suchst du den Ausgang.', 'Du wirkst offen und fröhlich und kommst leicht mit Fremden ins Gespräch.'],
    ['Du wählst die schwierigeren Ziele und erreichst sie geduldig, Schritt für Schritt.', 'Über Gefühle sprichst du ungern. Dass dir jemand wichtig ist, zeigst du durch Taten.', 'Du wirkst zunächst ernst. Deinen Humor entdeckt, wer bleibt.'],
    ['Du denkst anders als dein Umfeld, und es stört dich nicht, wenn andere dafür etwas Zeit brauchen.', 'Du brauchst deinen eigenen Raum und denkst über ein Gefühl nach, bevor du es zeigst.', 'Du wirkst freundlich, mit ein wenig Abstand.'],
    ['Du spürst Stimmungen und Zwischentöne, die anderen entgehen, und deine Fantasie macht nie Pause.', 'Du nimmst die Stimmung anderer leicht an, deshalb brauchst du regelmäßig Zeit für dich.', 'Du wirkst sanft und ein wenig abwesend, als würdest du nebenbei deiner eigenen Musik lauschen.']
  ],
  pl3: [
    ['Du entscheidest schnell und sagst, was du denkst, manchmal bevor der Gedanke fertig ist.', 'Wenn dir jemand gefällt, zeigst du es sofort und ohne Spielchen.', 'Am besten arbeitest du in kurzen, kräftigen Schüben. Warten nervt dich.'],
    ['Du denkst langsam und gründlich und änderst eine Meinung nur selten.', 'Du liebst beständig. Verlässliche Menschen und gut gemachte Dinge ziehen dich an.', 'Du kommst langsam in Gang, gibst dann aber nicht auf. Dein Ärger kommt spät und hält lange an.'],
    ['Du lernst schnell, springst zwischen Themen und hast immer noch eine Frage.', 'Ein gutes Gespräch gewinnt dich. Langeweile kühlt dich schneller ab als ein Streit.', 'Du machst mehreres gleichzeitig und klärst Konflikte mit Worten.'],
    ['Von Gesprächen bleibt dir vor allem das Gefühl in Erinnerung, nicht nur der Wortlaut.', 'Liebe zeigst du durch Fürsorge: Du kochst, rufst an und vergisst kein wichtiges Datum.', 'Du näherst dich Zielen auf Umwegen und kämpfst am stärksten, wenn du deine Leute schützt.'],
    ['Du sprichst überzeugend und begeisterst andere leicht für deine Idee.', 'Du liebst großzügig und sichtbar und wünschst dir ebenso viel Aufmerksamkeit.', 'Dein Stolz treibt dich an. Am meisten gibst du, wenn das Ergebnis deins ist und jemand es sieht.'],
    ['Dir fallen Fehler und Details auf, und Informationen sollen für dich stimmen.', 'Liebe zeigst du in Kleinigkeiten, die jemandem den Tag erleichtern.', 'Du arbeitest ordentlich und ausdauernd. Halbe Sachen stören dich.'],
    ['Du wägst beide Seiten ab, bevor du etwas sagst, deshalb kommen Entscheidungen manchmal spät.', 'In der Liebe suchst du Gleichgewicht, gute Umgangsformen und jemanden, mit dem es leicht ist.', 'Du verhandelst lieber, als anzugreifen, aber Ungerechtigkeit bringt dich in Bewegung.'],
    ['Du fragst weiter, bis du die eigentliche Antwort hast.', 'Du liebst ganz oder gar nicht, und Vertrauen ist dir wichtiger als Romantik.', 'Du hast enorme Ausdauer und verrätst Pläne erst, wenn sie fertig sind.'],
    ['Du verbindest Wissen aus verschiedenen Gebieten und gibst dich nie mit „das macht man eben so“ zufrieden.', 'Dich ziehen ungewöhnliche Menschen an und Beziehungen, aus denen man etwas lernt.', 'Du handelst, wenn etwas repariert werden muss, auch wenn niemand gefragt hat.'],
    ['Du siehst das große Ganze und sprichst ehrlich, manchmal ehrlicher, als es angenehm ist.', 'Du liebst unbeschwert und mit Humor. Du brauchst jemanden, der mit dir auf Reisen geht.', 'Du bist schnell begeistert und sofort unterwegs. Kleine Details bremsen dich.'],
    ['Du denkst praktisch: was zu tun ist, in welcher Reihenfolge und bis wann.', 'In der Liebe bist du vorsichtig, aber wenn du dich bindest, denkst du langfristig.', 'Du teilst dir die Kraft für lange Strecken ein und kommst an, wo andere aufgegeben haben.'],
    ['Du findest Lösungen auf ungewohnten Wegen und magst Themen, über die noch niemand spricht.', 'Liebe beginnt bei dir als Freundschaft und kühlt ohne Freiheit schnell ab.', 'Dich bewegt eine Idee, kein Befehl.'],
    ['Du denkst in Bildern und Eindrücken, deshalb spürst du manches leichter, als du es erklären kannst.', 'Du liebst zärtlich und romantisch und übersiehst Schwächen manchmal lieber.', 'Du arbeitest in Wellen: Mit Inspiration kommst du weit, ohne sie kaum vom Fleck.']
  ],
  gp: {
    Jupiter: 'Jupiter zeigt im Horoskop, wo dir Dinge leichter gelingen.', Saturn: 'Saturn zeigt, wo du Geduld und Verantwortung lernst.',
    Uranus: 'Uranus beschreibt, was deine Generation verändert hat und wogegen sie sich aufgelehnt hat.', Neptune: 'Neptun beschreibt, wovon deine Generation geträumt hat.', Pluto: 'Pluto beschreibt die großen Umbrüche, die deine Generation erlebt hat.'
  },
  span: (p, c, a, b) => `Dieses Sternbild durchquerte er vom ${a} bis zum ${b}. Diese Position teilst du mit den meisten, die in dieser Zeit geboren wurden.`,
  rel: [
    'Der Widder bringt Initiative und Ehrlichkeit mit. Er braucht jemanden, der ein schnelles Wort nicht übel nimmt.',
    'Der Stier bringt Beständigkeit und Zärtlichkeit im Alltag mit. Er braucht Zeit und mag keine plötzlichen Änderungen.',
    'Die Zwillinge bringen Gespräche, Humor und neue Ideen mit. Sie brauchen Gesellschaft, die ihr Tempo mithält.',
    'Der Krebs bringt Fürsorge und ein Gefühl von Zuhause mit. Er muss wissen, dass niemand über seine Empfindsamkeit lacht.',
    'Der Löwe bringt Wärme, Spaß und Großzügigkeit mit. Er braucht jemanden, der seine Mühe bemerkt.',
    'Die Jungfrau bringt Aufmerksamkeit und praktische Hilfe mit. Sie braucht jemanden, der ihre Hinweise nicht als Angriff versteht.',
    'Die Waage bringt Takt und Gespür für andere mit. Sie braucht jemanden, der fragt, was sie selbst eigentlich möchte.',
    'Der Skorpion bringt Treue und Tiefe mit. Er braucht völlige Ehrlichkeit, und zwar von Anfang an.',
    'Der Schlangenträger bringt Neugier und Hilfsbereitschaft mit. Er braucht jemanden, der sich auch um ihn kümmert.',
    'Der Schütze bringt gute Laune und Abenteuer mit. Er braucht die Freiheit, manchmal allein loszuziehen.',
    'Der Steinbock bringt Verlässlichkeit und einen langfristigen Plan mit. Er braucht Geduld, bis er sich entspannt.',
    'Der Wassermann bringt einen frischen Blick und Respekt vor der Freiheit anderer mit. Er braucht Raum, auch wenn alles gut läuft.',
    'Die Fische bringen Zärtlichkeit und Fantasie mit. Sie brauchen jemanden, der sie nicht für überempfindlich hält.'
  ],
  same: 'Eure Sonne steht im selben Sternbild, deshalb erkennt ihr euch schnell ineinander wieder. Ihr teilt auch dieselben Schwächen, also ist es gut, wenn wenigstens eine Seite aufhören kann.',
  dyn: {
    FF: 'Ihr seid beide schnell Feuer und Flamme, langweilig wird es also nicht. Sprecht ab, wer wann führt, sonst wird es ein Wettkampf.',
    FE: 'Eine Seite gibt Gas, die andere schaut auf die Tankanzeige. Das klappt gut, sobald ihr es als Arbeitsteilung seht und nicht als Bremse.',
    FA: 'Eine Seite hat die Idee, die andere fängt sofort an. An Energie fehlt es euch nicht, eher an jemandem, der die Sache zu Ende bringt.',
    FW: 'Eine Seite reagiert sofort, die andere muss erst spüren, was los ist. Ein ruhigerer Ton hier und klarere Worte dort helfen viel.',
    EE: 'Euch beiden sind Absprachen, Routine und Sicherheit wichtig, deshalb baut ihr leicht etwas Gemeinsames auf. Macht ab und zu absichtlich etwas Ungeplantes.',
    EA: 'Eine Seite möchte über Möglichkeiten reden, die andere wissen, was konkret passiert. Am besten bekommt jede Idee gleich einen Termin.',
    EW: 'Eine Seite gibt Sicherheit, die andere Wärme. Das ist eine ruhige und haltbare Mischung, solange ihr Unzufriedenheit nicht verschweigt.',
    AA: 'Das Gespräch läuft von selbst, und die Themen gehen euch selten aus. Schwerer fällt es euch zuzugeben, dass etwas persönlich ist und wehtut.',
    AW: 'Eine Seite erklärt Gefühle, die andere lebt sie. Fragt vor einem Rat, ob eine Lösung gewünscht ist oder nur jemand, der zuhört.',
    WW: 'Ihr versteht euch ohne viele Worte. Genauso leicht steckt ihr euch mit schlechter Laune an, deshalb tut etwas Zeit getrennt gut.'
  },
  link: {
    SunSun: ['Euch sind ähnliche Dinge wichtig, deshalb fühlt ihr euch schnell verstanden.', 'Ihr unterstützt euch ohne große Mühe und findet leicht eine gemeinsame Richtung.', 'Ihr wollt Verschiedenes und habt beide gern das letzte Wort. Sprecht Absprachen laut aus.'],
    MoonMoon: ['Ihr reagiert ähnlich und beruhigt euch ähnlich, das macht den Alltag angenehm.', 'Ihr spürt leicht, wie es der anderen Person geht, und wisst, wann sie Ruhe braucht.', 'In schweren Zeiten braucht ihr Gegensätzliches: Eine Seite will reden, die andere Ruhe. Gut, wenn ihr das vorher wisst.'],
    SunMoon: ['Deine Gegenwart gibt der anderen Person Sicherheit.', 'Was du ganz selbstverständlich tust, tut der anderen Person gut. Bei dir kann sie sich entspannen.', 'Deine Ziele und die Stimmung der anderen Person geraten manchmal aneinander. Frag nach, bevor du Schlüsse ziehst.'],
    MoonSun: ['Bei der anderen Person fühlst du dich zu Hause, auch nach langer Pause.', 'Die andere Person muntert dich leicht auf, ohne sich anzustrengen.', 'Die andere Person merkt nicht immer, wenn dich etwas getroffen hat. Sag es, statt darauf zu warten.'],
    VenusMars: ['Die Anziehung ist stark und gegenseitig, und ihr spürt sie beide schnell.', 'Die andere Person ergreift die Initiative genau dann, wenn es dir passt. Flirten fällt euch leicht.', 'Die Anziehung ist da, aber euer Tempo ist verschieden. Was für eine Seite Leidenschaft ist, kann für die andere Druck sein.'],
    MarsVenus: ['Deine direkte Art wirkt anziehend, und das merkt man.', 'Deine Initiative kommt gut an, du musst also nichts beweisen.', 'Deine Begeisterung ist der anderen Person manchmal zu viel. Etwas Geduld bewirkt hier viel.'],
    VenusVenus: ['Ihr mögt dieselben Dinge und zeigt Zuneigung auf ähnliche Weise.', 'Eure Vorlieben ergänzen sich gut, von der Musik bis zum Wochenende.', 'Ihr zeigt Liebe unterschiedlich. Fragt ruhig nach, was Aufmerksamkeit für die andere Person bedeutet.'],
    MercuryMercury: ['Ihr denkt ähnlich und führt oft denselben Gedanken zu Ende.', 'Reden fällt euch leicht, und Absprachen sind schnell getroffen.', 'Denselben Satz könnt ihr völlig verschieden verstehen. Wiederholt Wichtiges in eigenen Worten.']
  },
  verd: ['Vieles fällt euch leicht. Pflegt das und nehmt es nicht als selbstverständlich hin.', 'Ihr habt eine gute Grundlage und ein paar Unterschiede, die es spannend halten.', 'Manches läuft von selbst, für anderes müsst ihr etwas tun.', 'Ihr seid sehr verschieden. Das kann eine Stärke sein, wenn ihr offen redet.']
};

// More everyday advice per constellation (6 + 6), added to the two of each in rd.
{ const A = {
  Ari: [["Melde dich als Erstes", "Schlag selbst einen Plan vor", "Lauf überschüssige Energie ab", "Bring eine Kleinigkeit von gestern zu Ende", "Sag in einem Satz, was du willst", "Probier etwas, das du noch nicht kannst"],
        ["Anderen ins Wort fallen", "Nach dem ersten Rückschlag aufgeben", "Im Ärger entscheiden", "Einen Termin zusagen, den du nicht schaffst", "Einen Witz als Angriff verstehen", "Das Aufwärmen auslassen"]],
  Tau: [["Koch etwas, das länger als eine halbe Stunde braucht", "Geh ohne Kopfhörer spazieren", "Prüf, was deine Abos kosten", "Gieß die Pflanzen", "Schlaf eine Stunde länger", "Reparier etwas, statt es neu zu kaufen"],
        ["Eine Idee ablehnen, nur weil sie neu ist", "Aus Langeweile einkaufen", "Schweigen, wenn dich etwas stört", "An einem Plan festhalten, der nicht funktioniert", "Den Arzttermin aufschieben", "Vor dem Bildschirm essen"]],
  Gem: [["Stell eine Frage, deren Antwort du nicht kennst", "Ruf an, statt zu tippen", "Schreib die Idee auf, bevor sie weg ist", "Lies den ganzen Artikel, nicht nur die Überschrift", "Mach zwei Leute miteinander bekannt", "Räum die Notizen auf dem Handy auf"],
        ["Fremde Geheimnisse weitererzählen", "Zwei Dinge für dieselbe Stunde zusagen", "Antworten, während andere noch reden", "In Kommentaren streiten", "Das Thema wechseln, wenn es ernst wird", "Das Handy mit ins Bett nehmen"]],
  Cnc: [["Schau alte Fotos an", "Lad jemanden zum Kaffee oder Essen ein", "Sag, was dich verletzt hat", "Richte dir eine eigene Ecke ein", "Schreib eine Familiengeschichte oder ein Rezept auf", "Umarme jemanden"],
        ["Raten, was andere denken, statt zu fragen", "Einen alten Streit aufwärmen", "Dich um alle kümmern außer um dich", "„Ist nichts“ sagen, wenn doch etwas ist", "Dinge aufheben, die dich traurig machen", "Grundlos absagen"]],
  Leo: [["Freu dich über den Erfolg anderer", "Zeig jemandem, woran du arbeitest", "Tanz beim Aufräumen", "Organisier ein Treffen", "Teile das Lob mit dem Team", "Mach etwas Schönes nur für dich"],
        ["Dich mit den Posts anderer vergleichen", "Einen Rat als Beleidigung hören", "Ein Gespräch übernehmen, in dem es nicht um dich geht", "So tun, als wäre alles gut", "Geld ausgeben, um Eindruck zu machen", "Schmollen, wenn niemand antwortet"]],
  Vir: [["Schick ab, was schon gut genug ist", "Streich eine Aufgabe von der Liste", "Bedank dich für eine Kleinigkeit", "Mach Pause, bevor du sie brauchst", "Frag erst, ob Hilfe erwünscht ist", "Erzähl von einem eigenen Erfolg"],
        ["Dasselbe zum dritten Mal prüfen", "Ein Kompliment mit „war doch nichts“ abtun", "Reparieren, was funktioniert", "Eine Aufgabe übernehmen, weil du schneller bist", "Dir im Voraus Sorgen machen", "Das Mittagessen wegen der Arbeit auslassen"]],
  Lib: [["Entscheide etwas in fünf Minuten", "Sag Nein, ohne es zu erklären", "Stell eine Sache um, damit der Raum schöner wird", "Hilf zweien, sich zu versöhnen", "Besuch eine Ausstellung oder ein Konzert", "Frag erst dich, dann die anderen"],
        ["„Mir egal“ sagen, wenn es das nicht ist", "Ein unangenehmes Gespräch aufschieben", "Deine Meinung der Runde anpassen", "Dich für fremde Fehler entschuldigen", "Zwanzig Optionen vergleichen", "Auf den perfekten Moment warten"]],
  Sco: [["Schließ ein Kapitel, das längst vorbei ist", "Frag, was du wirklich wissen willst", "Sag jemandem, dass du ihm vertraust", "Finde heraus, wie etwas innen funktioniert", "Verbring einen Abend offline", "Verzeih eine Kleinigkeit"],
        ["Menschen testen, statt zu fragen", "Mit Schweigen strafen", "In alten Nachrichten wühlen", "Vom Schlimmsten ausgehen", "Ein Geheimnis tragen, das dich belastet", "Den Ärger bis morgen aufheben"]],
  Oph: [["Frag „Wie geht’s?“ und warte die Antwort ab", "Reparier eine Sache zu Hause", "Lies etwas außerhalb deines Fachs", "Bitte auch für dich um Hilfe", "Verbring eine Stunde mit etwas Zwecklosem", "Prüf die Quelle, bevor du etwas teilst"],
        ["Ungefragt Rat geben", "Fremde Probleme zu deinen machen", "Eine Regel brechen, die dich schützt", "Deine Müdigkeit übergehen", "Verbergen, was dich beschäftigt", "Dir online selbst Diagnosen stellen"]],
  Sgr: [["Nimm einen anderen Heimweg", "Lern „Hallo“ in einer neuen Sprache", "Fahr für ein paar Stunden raus", "Lies dein Buch zu Ende", "Bring jemanden zum Lachen", "Schau nach einem Ticketpreis, nur aus Neugier"],
        ["Die Wahrheit so hart wie möglich sagen", "Jede Einladung annehmen", "Zu spät kommen, weil „noch Zeit ist“", "Vor dem langweiligen Teil weglaufen", "Jemanden überreden, der nicht will", "Dein Erspartes für eine Laune ausgeben"]],
  Cap: [["Klapp den Laptop zur vereinbarten Zeit zu", "Feier etwas, das du geschafft hast", "Ruf jemanden ohne Anlass an", "Gib eine Aufgabe ab", "Geh den Plan für nächsten Monat durch", "Sag, was du fühlst, auch wenn es kurz ist"],
        ["Den Tag nur an der Leistung messen", "Hilfe aus Stolz ablehnen", "Mit Kopfschmerzen weiterarbeiten", "Nur sehen, was fehlt", "Erholung aufschieben, „bis es ruhiger wird“", "Einen Witz machen, statt zu antworten"]],
  Aqr: [["Unterstütz einen Verein oder eine Aktion vor Ort", "Schalte eine Stunde lang Benachrichtigungen aus", "Hör dir eine Meinung an, die du nicht teilst", "Probier ein neues Werkzeug oder eine neue Methode", "Schreib einem Freund, von dem du lange nichts gehört hast", "Ändere eine Woche lang eine Gewohnheit"],
        ["Nur aus Prinzip widersprechen", "Gefühle wie eine Theorie erklären", "Aus dem Gruppenchat verschwinden", "Etwas verwerfen, nur weil es alt ist", "Annehmen, dass dich niemand versteht", "Besorgte Freunde ohne Antwort lassen"]],
  Psc: [["Schreib deinen Traum gleich nach dem Aufwachen auf", "Mal oder spiel etwas schlecht und hab Spaß daran", "Setz eine klare Grenze", "Verbring Zeit am Wasser", "Tu einer fremden Person einen kleinen Gefallen", "Bezahl eine Rechnung vor der Frist"],
        ["Ja sagen, wenn du Nein meinst", "Noch eine Folge schauen, statt zu schlafen", "Jemanden retten, der das nicht will", "Hoffen, dass sich das Problem von selbst löst", "Vor lauter Freude das Essen vergessen", "Das Schweigen anderer als deine Schuld sehen"]]
};
for (const s in A) { I18N.de.rd[s].do.push(...A[s][0]); I18N.de.rd[s].dont.push(...A[s][1]); } }

I18N.it = (() => {
const FEM = { Moon: 1, Venus: 1 };
const poss = b => FEM[b] ? 'la tua' : 'il tuo';
const art = b => FEM[b] ? 'la' : 'il';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const ZOD_S = { Ari: 1, Tau: 1, Gem: 1, Cnc: 1, Leo: 1, Vir: 1, Lib: 1, Sco: 1, Oph: 1, Sgr: 1, Cap: 1, Aqr: 1, Psc: 1 };
return {
  t: {
    brand: 'Cielo vero',
    lgOld: 'Segni tropicali, tutti di 30°',
    lgReal: 'Costellazioni IAU, ampiezze reali',
    lgSun: 'La costellazione del Sole',
    fDate: 'Data di nascita',
    fTime: 'Ora di nascita (locale)',
    fUnk: 'Non conosco l’ora di nascita',
    fPlace: 'Luogo di nascita',
    fCust: 'Luogo non in elenco: inserisci le coordinate',
    fLat: 'Latitudine °N',
    fLon: 'Longitudine °E',
    fTz: 'Fuso orario',
    fGo: 'Mostrami il mio cielo',
    tabSky: 'Carta',
    tabDome: 'Vista del cielo',
    tabRead: 'Lettura',
    tabToday: 'Oggi',
    tabMatch: 'Affinità',
    tabLearn: 'Scopri',
    domeTitle: 'Il cielo sopra di te',
    domeNote: 'Guardando dritto in alto: nord in alto, est a sinistra. La linea tratteggiata è l’eclittica, il percorso del Sole. La costellazione del tuo Sole è evidenziata.',
    domeReset: 'Torna all’ora di nascita',
    sDay: 'Giorno: le stelle c’erano, solo oscurate dal Sole.',
    sTwi: 'Crepuscolo.',
    sNight: 'Notte.',
    sBirth: 'Alla tua nascita',
    sAfter: x => `${x} dopo la nascita`,
    sBefore: x => `${x} prima della nascita`,
    sUp: 'Sopra l’orizzonte',
    dMood: x => `Oggi tutto ruota intorno a ${x}.`,
    dMood2: x => `Oggi si va avanti ${x}.`,
    dQuiet: 'Un cielo tranquillo per te oggi: nessun aspetto stretto con Sole, Luna o Ascendente.',
    dTransits: 'I tuoi transiti',
    dSkyNow: 'Dove si trova tutto',
    dToday: 'Oggi',
    dNote: 'I transiti sono gli angoli tra i pianeti di oggi e il tuo tema natale.',
    mTitle: 'Affinità secondo il cielo vero',
    mName: 'Il suo nome (facoltativo)',
    mGo: 'Confronta',
    mEmpty: 'Inserisci i dati di nascita di qualcuno per confrontare i vostri cieli.',
    mThem: 'L’altra persona',
    mYou: 'Tu',
    mNone: 'Pochi legami stretti tra i vostri temi: tanto spazio per sorprendervi a vicenda.',
    mHow: 'Punteggio calcolato dagli angoli tra i vostri Soli, Lune, Mercuri, Veneri e Marti. Per divertimento.',
    errCity: 'Scegli un luogo dall’elenco.',
    cHead: c => `Dov’è ${c} stanotte?`,
    cFrom: 'Visto da',
    cGeo: 'Usa la mia posizione',
    cGeoOk: 'Sto usando la tua posizione',
    cGeoErr: 'La posizione non è disponibile qui. Scegli una città.',
    cAlt: 'Altezza durante la notte',
    cBest: (tm, dir, h) => `Il momento migliore è verso le ${tm}: guarda verso ${dir}, ${h}.`,
    cHeight: a => { const n = Math.max(1, Math.round(a / 10)); return a >= 70 ? 'quasi a picco sopra di te' : `circa ${n} ${n > 1 ? 'pugni' : 'pugno'} (${a}°) sopra l’orizzonte`; },
    cSet: x => `Tramonta verso le ${x}.`,
    cUpDusk: 'È già alta quando fa buio.',
    cUpDawn: 'È ancora visibile all’alba.',
    cDark: (a, b) => `Cielo buio dalle ${a} alle ${b}.`,
    cPartly: 'Parte della figura resta sotto l’orizzonte.',
    cLow: 'Resta bassa, quindi ti serve una vista libera sull’orizzonte.',
    cTwi: 'Stanotte a questa latitudine non fa del tutto buio; gli orari si riferiscono al crepuscolo.',
    cHide: c => `Stanotte ${c} si nasconde.`,
    cNear: 'È in cielo di giorno, troppo vicina al Sole per vederla.',
    cMonths: m => `Si vede meglio in: ${m}.`,
    cNoNight: 'Qui stanotte il Sole non tramonta, quindi non ci sono stelle da vedere.',
    cNever: 'Da qui non sale mai abbastanza da vederla bene. Prova più a sud, o in un planetario.',
    cLowAll: 'Anche allora resta bassa, quindi cerca un orizzonte libero e aperto.',
    cMoonNear: (p, s) => `La Luna (illuminata al ${p}%) è a ${s}° e coprirà le stelle più deboli.`,
    cPlugT: 'Non la vedi?',
    cPlug: c => `Nuvole, luci della città o stagione sbagliata: visita il planetario, l’osservatorio o il gruppo astrofili più vicino. Ti mostreranno ${c} sotto la cupola o al telescopio, e adorano questa domanda.`,
    cL1: 'Planetari vicino a me',
    cL2: 'Osservatori vicino a me',
    cL3: 'Gruppi astrofili vicino a me',
    dMoonT: 'La Luna di stanotte',
    dMoonNote: 'Disegnata come appare dal tuo luogo, inclinazione compresa.',
    dMoonLow: 'Da qui quel giorno resta sotto l’orizzonte.',
    pTitle: 'Il tuo compleanno in 7000 anni',
    pSub: 'Stessa data, stessa stagione. Scorri nel tempo e guarda il Sole scivolare tra le costellazioni.',
    pM1: '500 a.C.',
    pM2: 'Oggi',
    pM3: '2600 d.C.',
    pSign: s => `Segno zodiacale per quella data: ${s}.`,
    pN1: 'In quest’epoca gli astronomi babilonesi stavano definendo i dodici segni uguali.',
    pN3: 'In quest’epoca l’equinozio di marzo passa dai Pesci all’Acquario.',
    pCal: 'Le date usano il calendario gregoriano prolettico, così il tuo compleanno resta nella stessa stagione.',
    stBtn: 'Condividi nelle storie',
    stShare: 'Condividi',
    stDl: 'Scarica',
    stClose: 'Chiudi',
    stNote: 'Sul telefono: Condividi, poi scegli Instagram e Storia. Sul computer: scaricala e mandala al telefono.',
    stOld: o => `Non ${o}.`,
    stSame: 'Il cielo è d’accordo.',
    stCta: 'Scopri il tuo vero segno su',
    stMatch: n => `Io × ${n}`,
    tblTitle: 'Tutto il cielo alla tua nascita',
    thBody: 'Oggetto',
    thOld: 'Segno tropicale',
    thReal: 'Costellazione',
    thSky: 'Nel tuo cielo',
    tblNote: 'Costellazione vista dal tuo luogo di nascita, secondo i confini ufficiali IAU.',
    plTitle: 'I tuoi pianeti',
    copy: 'Copia la mia lettura',
    copied: 'Copiato.',
    copyFail: 'Qui non si riesce a copiare.',
    calSub: 'Quando il Sole era in ciascuna costellazione quell’anno, sopra il calendario dei segni uguali. La linea rossa è il tuo compleanno.',
    calTrop: 'Segni tropicali',
    calReal: 'Costellazioni',
    calSpan: 'gen → dic',
    whyTitle: 'Il cielo dietro i segni',
    howTitle: 'Come si calcola',
    foot: 'Per divertimento. Le posizioni sono calcolate; le letture sono solo un gioco.',
    example: 'Tema di esempio:',
    noon: 'ora sconosciuta, usato mezzogiorno',
    above: a => `visibile, alto ${a}°`,
    below: 'sotto l’orizzonte',
    offZ: 'fuori dallo zodiaco',
    cSun: 'Sole',
    cMoon: 'Luna',
    core: 'Il tuo nucleo',
    moonL: 'Emotivamente funzioni a',
    riseL: 'Prima impressione',
    riseNA: 'Aggiungi l’ora di nascita per conoscere la tua costellazione ascendente.',
    moonUnc: 'Senza l’ora di nascita la Luna potrebbe essere fino a ~7° da qui.',
    phase: (n, p) => `${n}, illuminata al ${p}%.`,
    doT: 'Sì',
    dontT: 'No',
    styleGen: c => `come nessun altro; nessuno ha mai scritto un oroscopo per ${c}`,
    calTitle: y => `Il percorso del Sole nel ${y}`,
    days: n => `${n} g`,
    tz: (o, z) => `${z}, UTC${o} in quella data`,
    errDate: 'Inserisci una data di nascita valida.',
    riseLbl: 'Ascendente',
    unkLbl: 'ora sconosciuta',
    hSame: o => `Che fortuna: il cielo è d’accordo. Il Sole era davvero <span class="real">${o}</span>.`,
    hDiff: (o, r) => `Ti hanno detto <span class="old">${o}</span>. Il Sole era <span class="real">${r}</span>.`,
    dHead: (d, m) => `${d}. La Luna è ${m}.`,
    dSun: (c, i, n) => `Il Sole è ${c}, giorno ${i} di ${n}.`,
    dMoonHi: (tm, a, dn, c) => `Al punto più alto alle ${tm}, ${a}° sopra l’orizzonte ${dn ? 'nord' : 'sud'}, ${c}.`,
    pHead: (dm, c, ts) => [`Il ${dm} il Sole si trovava ${c}.`, `Il ${dm} il Sole si trova ${c}.`, `Il ${dm} il Sole si troverà ${c}.`][ts],
    share: (r, m, a) => `Il mio cielo vero: Sole ${r}, Luna ${m}${a ? `, ascendente ${a}` : ''}.`,
    cRise: 'Ascendente',
    cRiseAt: x => `Sorge verso le ${x}.`,
    inC: (s, n) => ZOD_S[s] ? ['in', n] : ['nella costellazione di', n],
    yBCE: n => `${n} a.C.`, yCE: y => `${y} d.C.`,
    langL: 'Lingua',
    fPlaceHint: 'Inizia a scrivere un paese o una città…', fSearching: 'Ricerca…', fNoRes: 'Nessun luogo trovato',
    errPlace: 'Scegli un luogo tra i suggerimenti o inserisci le coordinate.',
    tabEvents: 'Eventi celesti',
    exBtn: 'Salva l’immagine della carta', exTitle: 'Il mio vero cielo di nascita',
    evPlT: 'Pianeti stanotte', evPlSub: p => `Visti da ${p}. Gli orari sono per le ore buie di stanotte.`,
    evBest: (tm, dir, a) => `Il momento migliore è verso le ${tm}, alto ${a}° verso ${dir}.`,
    evNot: 'Non visibile stanotte: troppo vicino al Sole o sotto l’orizzonte.',
    evEve: 'Cielo della sera', evMorn: 'Cielo del mattino', evAll: 'Visibile quasi tutta la notte',
    evEye: 'A occhio nudo', evBino: 'Serve un binocolo', evScope: 'Serve un telescopio',
    evMag: m => `magnitudine ${m}`, evFact: 'Un’altra curiosità', evDyk: 'Lo sapevi?',
    ecT: 'Eclissi', ecSub: 'Le prossime eclissi visibili dal tuo luogo.',
    ecName: (body, kind) => `Eclissi ${body === 'sun' ? 'solare' : 'lunare'} ${{ partial: 'parziale', annular: 'anulare', total: 'totale', penumbral: 'di penombra' }[kind]}`,
    ecSol: (p, tm) => `Fino al ${p}% del Sole coperto, massimo alle ${tm}.`,
    ecLun: (tm, a) => `Massimo alle ${tm}, con la Luna a ${a}° sopra l’orizzonte.`,
    ecIn: d => d === 0 ? 'oggi' : d === 1 ? 'domani' : `tra ${d} giorni`,
    ecWarn: 'Non guardare mai il Sole senza occhiali per eclissi certificati, anche quando è quasi tutto coperto.',
    ecNone: 'Nessuna eclissi visibile da qui nei prossimi tre anni.',
    ecBirthT: 'La tua eclissi di nascita',
    ecBirth: (name, date, d) => d === 0 ? `Proprio il giorno della tua nascita c’è stata un’eclissi: ${name}, ${date}.` : `L’eclissi più vicina alla tua nascita: ${name.charAt(0).toLowerCase() + name.slice(1)} del ${date}, ${Math.abs(d)} giorni ${d < 0 ? 'prima' : 'dopo'} la tua nascita.`,
    ecWhere: (lat, lon) => `Il suo percorso era centrato vicino a ${lat}, ${lon}.`,
    enT: 'Incontri ravvicinati', enSub: 'Quando la Luna, il Sole o un pianeta passa accanto a un tesoro del cielo profondo.',
    enBirthT: 'Alla tua nascita', enNextT: 'Nei prossimi 60 giorni',
    enNone: 'Nessun incontro ravvicinato alla tua nascita: il cielo ha mantenuto una cortese distanza.', enNoneSoon: 'Nei prossimi 60 giorni non passa nulla di vicino.',
    enOcc: (b, o) => `${b} copre ${o}`, enNear: (b, o, d) => `${b} passa a ${d}° da ${o}`, enTow: (b, o, d) => `${b} è in direzione di ${o}, a ${d}°`,
    enMeans: 'Per te', enImg: 'Immagine', enChart: 'Mappa stellare', enOn: d => `il ${d}`,
    pgLink: 'Guide alle costellazioni', pgLinkSub: 'Date reali, curiosità e l’oroscopo di tutte le 13 costellazioni sul percorso del Sole.',
    pgTitle: n => `${n}: date reali del Sole, curiosità e oroscopo`,
    pgDesc: (n, a, b) => `Il Sole è davvero in ${n} dal ${a} al ${b}. Date reali dai confini IAU, miti, stelle, oggetti del cielo profondo e un oroscopo ricalcolato.`,
    pgDates: y => `Quando il Sole è davvero qui (${y})`, pgSign: 'Date del segno zodiacale',
    pgNoSign: 'Non compare affatto nell’oroscopo: lo zodiaco a dodici segni lo salta.',
    pgWidth: (w, d) => `${w}° del percorso del Sole, circa ${d} giorni.`, pgArea: a => `${a} gradi quadrati di cielo`,
    pgStars: 'Stelle più luminose', pgObjs: 'Da non perdere', pgMyth: 'La storia', pgFact: 'Una curiosità vera',
    pgHoro: 'L’oroscopo', pgSunL: 'Sole qui', pgMoonL: 'Luna qui', pgRiseL: 'Ascendente qui', pgStyle: 'I pianeti qui agiscono',
    pgCta: 'Scopri il tuo vero segno', pgOthers: 'Le altre costellazioni', pgHome: 'Calcolatore',
    stWas: 'Il Sole era',
    card: ['N', 'E', 'S', 'O'],
    mapQ: ['planetario', 'osservatorio astronomico', 'gruppo astrofili'],
    mLabel: (a, b, pa, pb, name) => `${cap(poss(pa))} ${a} e ${art(pb)} ${b} ${name ? (/^[AEIOU]/i.test(name) ? 'di ' : 'di ') + name : 'dell’altra persona'}`
  },
  con: {
    Ari: { n: 'Ariete', ess: 'iniziare le cose e finirne circa il 40%', moon: 'l’impulso, più un’opinione forte su quell’impulso', rise: 'già con un piede fuori dalla porta', fact: 'Piccola e debole. Lo zodiaco “comincia” qui perché circa 2000 anni fa l’equinozio di marzo cadeva in Ariete. Da allora è scivolato nei Pesci.', myth: 'L’ariete dal vello d’oro che portò in salvo Frisso attraverso il mare. Il suo vello divenne il premio che Giasone e gli Argonauti salparono a cercare.' },
    Tau: { n: 'Toro', ess: 'pazienza, comodità e uno snack in ogni borsa', moon: 'routine, coperte morbide e nessuna fretta', rise: 'calmo, solido, forse inamovibile', fact: 'Casa degli ammassi delle Pleiadi e delle Iadi e della gigante rossa Aldebaran, l’occhio del Toro.', myth: 'Zeus travestito da toro bianco porta la principessa Europa attraverso il mare fino a Creta. In cielo è disegnata solo la metà anteriore del toro.' },
    Gem: { n: 'Gemelli', ess: 'sempre due schede aperte in testa', moon: 'la conversazione; il silenzio ti mette a disagio', rise: 'parli veloce, cambi argomento ancora più in fretta', fact: 'Castore e Polluce segnano le teste dei gemelli. Plutone fu scoperto qui nel 1930.', myth: 'I gemelli Castore e Polluce. Quando morì il mortale Castore, l’immortale Polluce chiese di dividere con lui la propria immortalità, e così i fratelli si alternano tra l’Ade e l’Olimpo.' },
    Cnc: { n: 'Cancro', ess: 'protettivo in silenzio, nostalgico ad alta voce', moon: 'casa, ricordi e la chat di famiglia', rise: 'morbido, ma con il guscio', fact: 'La costellazione zodiacale più debole. Il suo gioiello è l’ammasso del Presepe, M44, visibile a occhio nudo.', myth: 'Il granchio che Era mandò a distrarre Eracle mentre combatteva l’Idra. Lui lo schiacciò, ed Era lo pose tra le stelle per la sua fedeltà.' },
    Leo: { n: 'Leone', ess: 'calore con il riflettore incluso', moon: 'essere apprezzato, ad alta voce', rise: 'entri in una stanza e la stanza se ne accorge', fact: 'Regolo si trova quasi esattamente sull’eclittica, così la Luna gli passa davanti regolarmente.', myth: 'Il leone di Nemea, la cui pelle nessuna arma poteva trafiggere. Eracle lo strangolò nella prima fatica e da allora ne indossò la pelle come armatura.' },
    Vir: { n: 'Vergine', ess: 'un grande pezzo di cielo e una lista di cose da fare ancora più grande', moon: 'l’ordine; una scrivania in ordine è il tuo linguaggio dell’amore', rise: 'composta, attenta, ha già visto il refuso', fact: 'La costellazione zodiacale più grande: il Sole ci resta circa 45 giorni. Dietro Spica si trova l’Ammasso della Vergine.', myth: 'Una dea del raccolto, spesso Astrea o Persefone, con in mano una spiga di grano. Il nome della sua stella più luminosa, Spica, significa proprio questo: spiga.' },
    Lib: { n: 'Bilancia', ess: 'equilibrio, dopo averci pensato tre giorni lavorativi', moon: 'l’armonia; i conflitti ti scaricano la batteria', rise: 'affascinante, diplomatica, difficile da leggere', fact: 'Le sue stelle erano un tempo le chele dello Scorpione: Zubenelgenubi significa “la chela meridionale”.', myth: 'L’unica figura dello zodiaco che è un oggetto e non una creatura: la bilancia della giustizia, tenuta da Astrea lì accanto nella Vergine. Le sue stelle erano un tempo le chele dello Scorpione.' },
    Sco: { n: 'Scorpione', ess: 'intensità in formato compatto', moon: 'profondità o niente', rise: 'una superficie calma sopra un lago molto profondo', fact: 'Il Sole lo attraversa in circa una settimana. Il suo cuore è Antares, una supergigante rossa centinaia di volte più larga del Sole.', myth: 'Lo scorpione che uccise il grande cacciatore Orione. Gli dei li posero ai lati opposti del cielo, così Orione tramonta quando sorge lo Scorpione.' },
    Oph: { n: 'Ofiuco', ess: 'energia da guaritore, vibrazioni da ribelle; sei sempre stato il tredicesimo ospite', moon: 'aggiustare le cose, e le persone, che lo chiedano o no', rise: 'misterioso; nessuno ti trova nella sua app dell’oroscopo', fact: 'Il Portatore di serpente, legato al guaritore Asclepio. Qui si trovano la supernova di Keplero del 1604 e la Stella di Barnard.', myth: 'Asclepio, un guaritore così abile da riportare in vita i morti. Zeus lo fulminò perché i mortali restassero mortali, poi lo pose in cielo con un serpente in mano, ancora oggi simbolo della medicina.' },
    Sgr: { n: 'Sagittario', ess: 'mirare al centro della galassia, letteralmente', moon: 'libertà e un biglietto aereo', rise: 'ottimista, rumoroso, sta già pianificando il prossimo viaggio', fact: 'L’Arciere punta verso il centro della Via Lattea e Sgr A*, il buco nero fotografato dall’EHT nel 2022.', myth: 'Un centauro arciere, spesso Croto, l’inventore del tiro con l’arco, che mira al cuore dello Scorpione. Per gli astronomi la sua freccia indica il centro della nostra galassia.' },
    Cap: { n: 'Capricorno', ess: 'salire piano, con costanza, con le scarpe giuste', moon: 'gli obiettivi; i sentimenti sono in agenda per giovedì', rise: 'serio all’inizio, divertente quando ti conoscono', fact: 'Una capra marina ereditata dalla tradizione celeste babilonese, e la seconda costellazione zodiacale più debole dopo il Cancro.', myth: 'Una capra marina, metà capra e metà pesce, ereditata dalla tradizione babilonese. I Greci raccontavano che Pan si tuffò nel Nilo e divenne per metà pesce per sfuggire al mostro Tifone.' },
    Aqr: { n: 'Acquario', ess: 'idee originali, consegnate un po’ troppo presto', moon: 'l’indipendenza; ami l’umanità, con le persone è più difficile', rise: 'cordiale, un po’ alieno', fact: 'Contiene la Nebulosa Elica, una delle nebulose planetarie più vicine. L’“Era dell’Acquario” inizia quando l’equinozio arriva qui, verso il 2600 d.C.', myth: 'Ganimede, il giovane troiano che Zeus portò sull’Olimpo a versare da bere agli dei. In cielo inclina una brocca d’acqua che scorre verso il Pesce Australe.' },
    Psc: { n: 'Pesci', ess: 'sognare ad acquerello; l’equinozio ora abita qui', moon: 'intuito, musica e docce lunghe', rise: 'gentile, sfuggente, un po’ altrove', fact: 'Il punto dell’equinozio di marzo, dove comincia il “segno dell’Ariete”, oggi si trova in realtà nei Pesci.', myth: 'Afrodite e suo figlio Eros si trasformarono in pesci e si legarono con una corda per non perdersi mentre fuggivano da Tifone.' }
  },
  cn: { Cet: 'Balena', Ori: 'Orione', Sex: 'Sestante', Aur: 'Auriga', Peg: 'Pegaso', Sct: 'Scudo', Crv: 'Corvo', Crt: 'Cratere', Hya: 'Idra', Ser: 'Serpente', Her: 'Ercole', Boo: 'Boote', CMi: 'Cane Minore', Aql: 'Aquila', Eri: 'Eridano', Mon: 'Unicorno', PsA: 'Pesce Australe', Lup: 'Lupo', CrA: 'Corona Australe', Com: 'Chioma di Berenice', LMi: 'Leone Minore', Lyn: 'Lince', Tri: 'Triangolo', And: 'Andromeda', Per: 'Perseo', Cen: 'Centauro', Mic: 'Microscopio', Sge: 'Freccia', Equ: 'Cavallino', Del: 'Delfino', Vul: 'Volpetta', CrB: 'Corona Boreale', Lyr: 'Lira', Cyg: 'Cigno', Lac: 'Lucertola' },
  pl: { Sun: ['Sole', 'nucleo'], Moon: ['Luna', 'emozioni'], Mercury: ['Mercurio', 'mente'], Venus: ['Venere', 'amore'], Mars: ['Marte', 'grinta'], Jupiter: ['Giove', 'fortuna'], Saturn: ['Saturno', 'disciplina'], Uranus: ['Urano', 'ribellione'], Neptune: ['Nettuno', 'sogni'], Pluto: ['Plutone', 'trasformazione'] },
  rd: {
    Ari: { st: ['a testa bassa, prima che gli altri abbiano finito di pensare', 'come la prima tessera del domino', 'a tutto volume, senza riscaldamento'], do: ['Comincia quella cosa', 'Fai le scale due gradini alla volta'], dont: ['Mandare il messaggio arrabbiato', 'Lasciare dodici progetti al 40%'] },
    Tau: { st: ['con calma, a fondo e con gli snack', 'con la pazienza di un ghiacciaio', 'solo a stomaco pieno'], do: ['Compra l’olio buono', 'Fai una lunga pausa pranzo'], dont: ['Farti mettere fretta', 'Saltare il dolce'] },
    Gem: { st: ['in due direzioni insieme', 'con la telecronaca', 'su tre chat di gruppo contemporaneamente'], do: ['Rispondi ai messaggi', 'Impara una curiosità strana'], dont: ['Aprire la 47ª scheda', 'Finire le frasi degli altri'] },
    Cnc: { st: ['da dentro un guscio molto accogliente', 'come una ricetta di famiglia', 'con una memoria lunghissima'], do: ['Chiama tua madre', 'Fai una minestra'], dont: ['Rileggere vecchi messaggi alle 2 di notte', 'Nasconderti nel guscio tutta la settimana'] },
    Leo: { st: ['ad alta voce, con calore e con pubblico', 'come se ci fosse una telecamera accesa', 'con un grande cuore d’oro'], do: ['Indossa la cosa che luccica', 'Fai un complimento ad alta voce'], dont: ['Aspettare l’applauso', 'Monopolizzare la musica'] },
    Vir: { st: ['con una checklist e una di riserva', 'con precisione a colori', 'dopo aver letto le istruzioni, due volte'], do: ['Riordina un cassetto', 'Fai il foglio di calcolo'], dont: ['Correggere i refusi degli altri', 'Ripianificare il piano'] },
    Lib: { st: ['dopo aver pesato entrambi i lati, due volte', 'con modi impeccabili', 'solo quando tutto è esteticamente allineato'], do: ['Scegli tu il ristorante', 'Compra dei fiori'], dont: ['Chiedere il parere a cinque persone', 'Dire di sì solo per evitare discussioni'] },
    Sco: { st: ['intensamente, in una finestra di tempo brevissima', 'con la faccia da poker', 'tutto o niente'], do: ['Di’ la cosa sincera', 'Approfondisci un solo argomento'], dont: ['Tenere il conto', 'Controllare il profilo del tuo ex'] },
    Oph: { st: ['fuori copione, come il tredicesimo ospite che ha portato il regalo migliore', 'con le mani di un guaritore e i tempi di un ribelle', 'con calma, come un incantatore di serpenti'], do: ['Aiuta qualcuno che non te l’ha chiesto', 'Infrangi una piccola regola'], dont: ['Spiegare il tuo segno a ogni festa', 'Cercare di aggiustare tutti'] },
    Sgr: { st: ['mirando lontano, spesso al centro della galassia', 'con lo zaino sempre mezzo pronto', 'con ottimismo e frecce di scorta'], do: ['Prenota il viaggio', 'Cerca la Via Lattea stanotte'], dont: ['Promettere quello che non puoi mantenere', 'Raccontare tutto l’itinerario'] },
    Cap: { st: ['passo dopo passo, in salita, senza mai saltare l’allenamento delle gambe', 'come un investimento a lungo termine', 'con un piano quinquennale'], do: ['Fai prima il compito noioso', 'Compra scarpe buone'], dont: ['Mettere in agenda i sentimenti', 'Rispondere alle mail di lavoro la domenica'] },
    Aqr: { st: ['in modi che la gente capirà tra una decina d’anni', 'sulla tua frequenza', 'per il bene dell’umanità, più o meno'], do: ['Condividi l’idea strana', 'Iscriviti a un club'], dont: ['Spiegarla come se gli altri fossero indietro', 'Sparire per una settimana'] },
    Psc: { st: ['ad acquerello, seguendo la corrente', 'a sensazione, non con la mappa', 'come una canzone che non riesci a smettere di canticchiare'], do: ['Ascolta un album dall’inizio alla fine', 'Vai a nuotare'], dont: ['Ignorare la sveglia', 'Assorbire l’umore di tutti'] }
  },
  os: { Cet: 'come una balena: di rado, ma in grande', Ori: 'come un cacciatore dalla postura perfetta', Sex: 'con precisione, strumenti di misura alla mano', Aur: 'dal posto di guida', Peg: 'con le ali, a volte andando oltre', Sct: 'dietro uno scudo ottimo', Crv: 'con astuzia, come un corvo con un piano', Crt: 'da una coppa sempre mezza piena', Hya: 'con ostinazione; tagli un problema e ne ricrescono due', Ser: 'con morbidezza, aggirando ogni ostacolo', Her: 'come se fosse una delle dodici fatiche', Aql: 'da grande altezza', Boo: 'con costanza, spingendo tutto verso la meta', CMi: 'con lealtà, come un cagnolino' },
  lead: { Mercury: 'Pensi e parli', Venus: 'Ami', Mars: 'Vai dritto verso ciò che vuoi,', Jupiter: 'Cresci', Saturn: 'Porti le responsabilità', Uranus: 'Infrangi le regole', Neptune: 'Sogni a occhi aperti', Pluto: 'Ti reinventi' },
  gen: { do: 'Guarda in alto stanotte', dont: 'Dimenticare di guardare in alto' },
  phases: ['Luna nuova', 'Falce crescente', 'Primo quarto', 'Gibbosa crescente', 'Luna piena', 'Gibbosa calante', 'Ultimo quarto', 'Falce calante'],
  why: [['Precessione', 'I segni si contano dall’equinozio di marzo, una convenzione fissata circa duemila anni fa, quando il Sole all’equinozio si trovava nell’Ariete. L’asse terrestre oscilla come una trottola che rallenta, un giro completo ogni ~25 800 anni, e questo ha portato l’equinozio circa 30° più in là lungo lo zodiaco, nei Pesci. I segni si sono spostati con l’equinozio; le stelle sono rimaste dov’erano.'], ['Costellazioni disuguali', 'Nel 1930 l’Unione Astronomica Internazionale adottò confini ufficiali, tracciati da Eugène Delporte, che dividono il cielo in 88 regioni. Lungo il percorso del Sole variano molto: la Vergine copre circa 44° di eclittica, lo Scorpione meno di 7°. Il Sole resta nella Vergine circa 45 giorni e attraversa lo Scorpione in circa una settimana.'], ['Ofiuco', 'Tra lo Scorpione e il Sagittario il percorso del Sole attraversa l’Ofiuco, il Portatore di serpente, per circa 18 giorni, più o meno dal 30 novembre al 18 dicembre. Lo zodiaco a dodici segni, ereditato dall’astronomia babilonese, aveva bisogno di dodici passi uguali da 30° per corrispondere ai mesi, quindi un tredicesimo non ci stava.'], ['Fuori dalla fascia', 'L’orbita della Luna è inclinata di circa 5° rispetto all’eclittica e quella di Plutone di circa 17°, perciò la Luna passa regolarmente per Orione e la Balena, e Plutone si allontana molto di più. La mappa del cielo li segna con “fuori dallo zodiaco”.']],
  how: ['Le posizioni vengono da Astronomy Engine (Don Cross), una libreria open source verificata con NOVAS e le effemeridi JPL fino a circa un primo d’arco. Tutto gira nel tuo browser; nulla di ciò che inserisci lascia questa pagina.', 'Per ogni oggetto l’app prende la sua posizione apparente vista dal tuo luogo di nascita in quell’istante e trova la costellazione ufficiale con il metodo di Roman (1987): la posizione viene precessa all’epoca B1875, l’epoca in cui i confini di Delporte sono tracciati come linee di ascensione retta e declinazione costanti.', '“L’astrologia dice” usa il consueto zodiaco tropicale: la longitudine eclittica geocentrica alla data, divisa in dodici segni da 30° a partire dall’equinozio. La costellazione ascendente è la costellazione del punto dell’eclittica sull’orizzonte est, la controparte astronomica dell’ascendente astrologico. L’ora di nascita viene convertita in UTC con il database storico dei fusi orari del tuo browser, ora legale compresa.'],
  dom: { Sun: 'l’attenzione e l’energia', Moon: 'l’umore e l’istinto', Mercury: 'i messaggi, i piani e le conversazioni', Venus: 'l’amore, il gusto e i soldi', Mars: 'la grinta e il carattere', Jupiter: 'la fortuna e la crescita', Saturn: 'i doveri e i limiti' },
  aspn: ['in congiunzione con', 'in sestile con', 'in quadratura con', 'in trigono con', 'in opposizione con'],
  aspv: [d => `In primo piano: ${d}.`, d => `Una piccola apertura: ${d}. Coglila.`, d => `Attrito: ${d}. Respira prima di rispondere.`, d => `Tutto scorre: ${d}.`, d => `Tirato in due direzioni: ${d}. Cerca il punto di mezzo.`],
  nat: { Sun: 'il tuo Sole', Moon: 'la tua Luna', Asc: 'il tuo Ascendente' },
  pdom: { SunSun: 'identità', MoonMoon: 'ritmo emotivo', SunMoon: 'cura e conforto', MoonSun: 'cura e conforto', VenusMars: 'chimica', MarsVenus: 'chimica', VenusVenus: 'gusti e affetto', MercuryMercury: 'come parlate' },
  pvibe: ['fusi, stessa lunghezza d’onda', 'una scintilla amichevole', 'un attrito che tiene vivo l’interesse', 'flusso facile', 'gli opposti si attraggono'],
  verd: ['Scritto nelle stelle (quelle vere).', 'Segnale forte, pochissimo rumore.', 'Interessante. Procedete con curiosità.', 'Opposti, con i compiti a casa.'],
  dir8: ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'],
  facts: {
    Mercury: ['Un anno su Mercurio dura 88 giorni terrestri, ma un giorno da un’alba all’altra ne dura 176.', 'La temperatura va da circa 430 °C di giorno a −180 °C di notte.', 'Non ha lune e quasi nessuna atmosfera.', 'Il suo nucleo di ferro arriva a circa l’85% del raggio del pianeta.', 'È il pianeta più vicino al Sole ma non il più caldo: lo è Venere.', 'Nei crateri vicino ai poli, dove il Sole non arriva mai, c’è ghiaccio d’acqua.', 'La lenta rotazione della sua orbita fu una delle prime conferme della relatività generale di Einstein.', 'È un po’ più grande della nostra Luna e più piccolo di Ganimede, la luna di Giove.', 'Non si allontana mai più di circa 28° dal Sole: cercalo basso nel crepuscolo.', 'La sonda MESSENGER della NASA lo ha orbitato dal 2011 al 2015; BepiColombo di ESA e JAXA è il prossimo visitatore.'],
    Venus: ['Un giorno su Venere (243 giorni terrestri) dura più del suo anno (225 giorni).', 'Ruota al contrario, quindi lì il Sole sorge a ovest.', 'La superficie è a circa 465 °C, abbastanza per fondere il piombo.', 'La pressione al suolo è circa 92 volte quella terrestre, come a 900 m sotto il mare.', 'Le sue nubi sono fatte di goccioline di acido solforico.', 'Dopo la Luna, è l’oggetto naturale più luminoso del cielo notturno.', 'È quasi gemella della Terra per dimensioni: il 95% del nostro diametro.', 'Mostra le fasi come la Luna; le osservazioni di Galileo sostennero il modello eliocentrico.', 'Il lander sovietico Venera 13 sopravvisse 127 minuti sulla sua superficie nel 1982.', 'Non ha lune né un campo magnetico globale.'],
    Mars: ['L’Olympus Mons è alto circa 22 km, quasi due volte e mezzo l’Everest.', 'Il canyon Valles Marineris è lungo circa 4000 km.', 'Il colore rosso viene dall’ossido di ferro, la ruggine, nella polvere.', 'Un giorno marziano dura circa 24 ore e 40 minuti.', 'Le sue due piccole lune, Phobos e Deimos, potrebbero essere asteroidi catturati o detriti di un impatto.', 'Phobos si avvicina lentamente a spirale e si frantumerà entro decine di milioni di anni.', 'Le tempeste di polvere possono coprire l’intero pianeta per settimane.', 'La sua gravità è circa il 38% di quella terrestre.', 'C’è ghiaccio d’acqua nelle calotte polari e sotto la superficie.', 'Ogni 26 mesi la Terra supera Marte, che allora brilla al massimo.'],
    Jupiter: ['Ha più del doppio della massa di tutti gli altri pianeti messi insieme.', 'La Grande Macchia Rossa è una tempesta più larga della Terra, osservata almeno dagli anni Trenta dell’Ottocento.', 'Un giorno dura meno di 10 ore, il più corto tra i pianeti.', 'Le sue quattro lune più grandi furono scoperte da Galileo nel 1610.', 'Ganimede è la luna più grande del Sistema solare, più grande di Mercurio.', 'Io è il mondo vulcanicamente più attivo che si conosca.', 'Europa nasconde un oceano salato sotto la crosta di ghiaccio.', 'Ha anelli deboli, scoperti dalla Voyager 1 nel 1979.', 'Il suo campo magnetico è il più forte tra i pianeti.', 'La luce del Sole impiega circa 43 minuti a raggiungerlo.'],
    Saturn: ['È meno denso dell’acqua: galleggerebbe in una vasca abbastanza grande.', 'I suoi anelli si estendono per oltre 270 000 km ma sono spessi in gran parte solo una decina di metri.', 'Gli anelli sono fatti soprattutto di ghiaccio d’acqua.', 'Una corrente a getto a forma di esagono circonda il suo polo nord.', 'La sua luna Titano ha un’atmosfera densa e laghi di metano liquido.', 'La sua luna Encelado spruzza acqua nello spazio da un oceano nascosto.', 'Ha più lune conosciute di qualsiasi altro pianeta.', 'I venti vicino all’equatore arrivano a circa 1800 km/h.', 'Galileo vide gli anelli nel 1610 ma li scambiò per “orecchie”; Huygens li spiegò decenni dopo.', 'Ogni 13-15 anni gli anelli ci appaiono di taglio e quasi spariscono.'],
    Uranus: ['È inclinato di 98°, quindi rotola intorno al Sole.', 'Ogni polo ha circa 42 anni di luce, poi 42 anni di buio.', 'Fu il primo pianeta scoperto con un telescopio, da William Herschel nel 1781.', 'Herschel voleva chiamarlo “Stella di Giorgio” in onore di re Giorgio III.', 'Il suo colore azzurro-verde viene dal metano, che assorbe la luce rossa.', 'Ha l’atmosfera planetaria più fredda, fino a circa −224 °C.', 'Le sue lune portano nomi di personaggi di Shakespeare e Alexander Pope.', 'I suoi 13 anelli noti furono scoperti nel 1977, quando oscurarono la luce di una stella.', 'Una sola sonda lo ha visitato: la Voyager 2, nel 1986.', 'Con una magnitudine di circa 5,7 è appena visibile a occhio nudo sotto cieli molto bui.'],
    Neptune: ['Fu trovato prima con la matematica: previsto da Le Verrier e avvistato da Galle nel 1846.', 'Probabilmente Galileo lo vide nel 1612 e lo annotò come una stella.', 'Ha i venti più veloci del Sistema solare, oltre 2000 km/h.', 'Un anno nettuniano dura circa 165 anni terrestri.', 'La sua luna più grande, Tritone, gira al contrario ed è stata probabilmente catturata dalla Fascia di Kuiper.', 'Su Tritone ci sono geyser di azoto.', 'Solo la Voyager 2 lo ha visitato, nel 1989.', 'Emette circa 2,6 volte più energia di quanta ne riceva dal Sole.', 'La luce del Sole impiega circa quattro ore a raggiungerlo.', 'È troppo debole per l’occhio nudo: serve un binocolo o un telescopio.']
  },
  dso: {
    pleiades: { n: 'Le Pleiadi (M45)', ty: 'Ammasso aperto · 444 anni luce', f: ['Uno degli ammassi stellari più vicini, nato circa 100 milioni di anni fa.', 'Quasi tutti vedono sei stelle; sotto cieli bui se ne contano più di una dozzina. In Giappone si chiama Subaru.'], hs: 'Attiri le persone: un pianeta qui accende la tua cerchia di amici e il tuo talento nel riunire la gente.' },
    hyades: { n: 'Le Iadi e Aldebaran', ty: 'Ammasso aperto · 153 anni luce', f: ['L’ammasso aperto più vicino alla Terra, forma la V del muso del Toro.', 'Aldebaran non ne fa parte: sta davanti, a meno della metà della distanza.'], hs: 'Appartieni al tuo gruppo e allo stesso tempo spicchi.' },
    crab: { n: 'Nebulosa del Granchio (M1)', ty: 'Resto di supernova · 6500 anni luce', f: ['I resti di una stella la cui esplosione fu registrata dagli astronomi cinesi nel 1054.', 'Al suo centro una pulsar ruota 30 volte al secondo.'], hs: 'Trasformazione dopo un grande botto: ti ricostruisci più in fretta e più brillante di quanto chiunque si aspetti.' },
    m35: { n: 'M35', ty: 'Ammasso aperto · 2800 anni luce', f: ['Un ricco ammasso di centinaia di stelle ai piedi dei Gemelli.', 'Nello stesso campo del telescopio c’è NGC 2158, un ammasso molto più vecchio e lontano.'], hs: 'Vedi il dettaglio e il quadro generale con un solo sguardo.' },
    beehive: { n: 'Ammasso del Presepe (M44)', ty: 'Ammasso aperto · 577 anni luce', f: ['A occhio nudo è una macchia nebbiosa; il telescopio di Galileo la risolse in circa 40 stelle.', 'Intorno a diverse delle sue stelle sono stati trovati pianeti.'], hs: 'Operoso, produttivo, dolce: un pianeta qui trasforma la tua energia in lavoro di squadra.' },
    regulus: { n: 'Regolo', ty: 'Stella · 79 anni luce', f: ['Il “piccolo re” ruota così in fretta da gonfiarsi all’equatore.', 'Si trova quasi sull’eclittica, quindi la Luna e i pianeti gli passano spesso accanto.'], hs: 'Un tocco regale: guidare ti viene naturale quando questa stella si accende.' },
    leo1: { n: 'Gruppo Leo I (M95, M96, M105)', ty: 'Gruppo di galassie · 35 milioni di anni luce', f: ['Tre galassie luminose a pochi gradi l’una dall’altra, sotto la pancia del Leone.', 'Un enorme anello di idrogeno, l’Anello del Leone, avvolge parte del gruppo.'], hs: 'L’unione fa la forza: le tue idee migliori crescono quando le condividi con un piccolo gruppo fidato.' },
    leotrio: { n: 'Tripletto del Leone', ty: 'Galassie interagenti · 35 milioni di anni luce', f: ['M65, M66 e NGC 3628 si tirano a vicenda con la gravità.', 'NGC 3628, la “Galassia Hamburger”, si trascina dietro una coda mareale strappata dall’incontro.'], hs: 'Dai il meglio in amicizie vivaci e con un po’ di sana rivalità.' },
    virgo: { n: 'Ammasso della Vergine e M87', ty: 'Ammasso di galassie · 54 milioni di anni luce', f: ['Più di mille galassie, il cuore del nostro Superammasso Locale.', 'Il buco nero di M87 è stato il primo mai fotografato, dall’Event Horizon Telescope nel 2019.'], hs: 'Guardi in profondità: intuisci la struttura più grande dietro il caos quotidiano.' },
    sombrero: { n: 'Galassia Sombrero (M104)', ty: 'Galassia a spirale · 30 milioni di anni luce', f: ['Vista quasi di taglio, la sua fascia di polvere sembra la tesa di un cappello.', 'Il suo buco nero centrale pesa circa un miliardo di Soli.'], hs: 'Stile e sostanza: una superficie calma ed elegante che nasconde una vera profondità.' },
    spica: { n: 'Spica', ty: 'Stella doppia · 250 anni luce', f: ['Due stelle caldissime si girano intorno ogni quattro giorni, così vicine che entrambe hanno forma d’uovo.', 'Ipparco scoprì la precessione anche confrontando la posizione di Spica con registrazioni più antiche.'], hs: 'Tempo di raccolto: l’impegno seminato prima è pronto a dare frutti.' },
    antares: { n: 'Antares e le nubi di Rho Ophiuchi', ty: 'Supergigante rossa · 550 anni luce', f: ['Messa al posto del Sole, Antares inghiottirebbe l’orbita di Marte.', 'Accanto, le nubi di Rho Ophiuchi sono uno dei vivai di stelle più vicini, a circa 400 anni luce.'], hs: 'Cuore grande, emozioni grandi: l’intensità diventa il tuo carburante invece della tua tempesta.' },
    lagoon: { n: 'Nebulosa Laguna (M8)', ty: 'Nebulosa di formazione stellare · circa 5000 anni luce', f: ['Una nube luminosa di idrogeno dove nascono nuove stelle proprio ora.', 'Da luoghi bui si vede a occhio nudo come una debole macchia grigia.'], hs: 'Incubazione creativa: qualcosa di nuovo sta nascendo; dagli spazio prima di mostrarlo.' },
    trifid: { n: 'Nebulosa Trifida (M20)', ty: 'Nebulosa · circa 5000 anni luce', f: ['Tre tipi di nebulosa in una: a emissione, a riflessione e oscura.', 'Strisce scure di polvere la dividono in tre lobi, da cui il nome.'], hs: 'Hai molte facce: focoso, dolce e misterioso nello stesso giorno.' },
    gc: { n: 'Centro galattico (Sgr A*)', ty: 'Buco nero supermassiccio · 26 000 anni luce', f: ['Un buco nero di circa quattro milioni di masse solari si trova al centro della Via Lattea.', 'Le stelle che gli orbitano intorno ne hanno rivelato la massa, un lavoro premiato con il Nobel per la fisica 2020.'], hs: 'Gravità: le persone ti orbitano intorno; usa bene questa attrazione.' },
    m22: { n: 'M22', ty: 'Ammasso globulare · 10 600 anni luce', f: ['Uno dei primi ammassi globulari mai scoperti, nel 1665.', 'Contiene perfino una nebulosa planetaria, una rarità in un ammasso globulare.'], hs: 'Antica saggezza: chiedi a qualcuno più grande; la risposta sarà migliore di quanto pensi.' },
    saturnneb: { n: 'Nebulosa Saturno (NGC 7009)', ty: 'Nebulosa planetaria', f: ['Il guscio luminoso di una stella simile al Sole che muore, chiamato così per la sua forma ad anello.', 'La scoprì William Herschel nel 1782.'], hs: 'Finali eleganti: lasciar andare qualcosa di vecchio fa spazio al tuo prossimo capitolo.' },
    helix: { n: 'Nebulosa Elica (NGC 7293)', ty: 'Nebulosa planetaria · 700 anni luce', f: ['Una delle nebulose planetarie più vicine, soprannominata “Occhio di Dio”.', 'Il suo anello principale misura circa due anni luce.'], hs: 'Essere visti: qualcuno ti presta più attenzione di quanto credi.' },
    phantom: { n: 'Galassia Fantasma (M74)', ty: 'Galassia a spirale · 32 milioni di anni luce', f: ['Una spirale “grand design” vista quasi perfettamente di faccia.', 'È notoriamente debole per le sue dimensioni, da cui il nome.'], hs: 'Presenza discreta: la tua influenza funziona meglio dietro le quinte.' }
  }
};
})();

Object.assign(I18N.it.t, {
  cRise: 'Vero ascendente', riseLbl: 'Ascendente', riseSub: 'costellazione che sorge',
  riseExp: 'La costellazione che, lungo il percorso del Sole, sorgeva all’orizzonte est nel momento della tua nascita: la versione reale dell’ascendente astrologico.',
  fRemember: 'Ricorda i miei dati su questo dispositivo', fNew: 'Nuovo tema',
  fCoordHint: 'Usa i gradi decimali. Nord ed est sono positivi, sud e ovest negativi. Esempio: Đakovo 45.31, 18.41 · New York 40.71, −74.01. Puoi incollare entrambi i numeri nel primo campo.',
  tabEvents: 'Il cielo stanotte', genT: 'I pianeti della tua generazione', genSub: 'Questi pianeti si muovono lentamente, quindi condividi la loro posizione con quasi tutti i nati nello stesso periodo.', exT1: 'Segno tropicale (oroscopo classico)', exD1: 'Dodici spicchi uguali da 30°, contati dall’equinozio di marzo. Un calendario, non il cielo.',
  exT2: 'Costellazione (oroscopo reale)', lgOld: 'Segni tropicali, tutti di 30° (oroscopo classico)', lgReal: 'Costellazioni IAU, ampiezze reali (oroscopo reale)', domePlay: '▶ Avvia il cielo', domePause: '❚❚ Pausa', exD2: 'Le vere stelle dietro il Sole: tredici regioni di ampiezza diversa, con i confini ufficiali IAU.',
  readT: 'Come leggere la carta',
  readL: ['Anello esterno: i 12 segni tropicali, ciascuno di 30° esatti.', 'Anello interno: le 13 costellazioni reali, ciascuna larga quanto è davvero.', 'Settore colorato: la costellazione in cui si trovava il Sole alla tua nascita.', 'Metà inferiore ombreggiata: il cielo sotto l’orizzonte alla tua nascita. Il punto arancione a sinistra è l’est, dove sorgeva il tuo vero ascendente. Entrambi compaiono solo se inserisci l’ora di nascita.', 'Cerchi: Sole, Luna e pianeti nelle loro posizioni reali. Tocca o passa sopra per i dettagli. Al centro c’è l’anno.']
});
I18N.it.hz = {
  rel: (mi, s) => {
    const n = ['', 'una costellazione', 'due costellazioni', 'tre costellazioni', 'quattro costellazioni', 'cinque costellazioni'];
    if (s === 0) return `Oggi la Luna è ${mi}, la stessa costellazione in cui era il tuo Sole.`;
    if (s === 6 || s === 7) return `Oggi la Luna è ${mi}, dall’altra parte del cielo rispetto al tuo Sole.`;
    return s < 6 ? `Oggi la Luna è ${mi}, ${n[s]} davanti al tuo Sole.` : `Oggi la Luna è ${mi}, ${n[13 - s]} dietro il tuo Sole.`;
  },
  lead: (P, k, np, short) => {
    const o = { Sun: 'il tuo Sole', Moon: 'la tua Luna', Asc: 'il tuo Ascendente' }[np], a = { Sun: 'al tuo Sole', Moon: 'alla tua Luna', Asc: 'al tuo Ascendente' }[np], c = { Sun: 'con il tuo Sole', Moon: 'con la tua Luna', Asc: 'con il tuo Ascendente' }[np];
    return [`${P} passa sopra ${o}`, `${P} dà una piccola spinta ${a}`, `${P} crea tensione ${c}`, `${P} lavora in armonia ${c}`, `${P} sta di fronte ${a}`][k] + (short ? '' : '.');
  },
  aspName: ['congiunzione', 'sestile', 'quadratura', 'trigono', 'opposizione'],
  zone: [
    ['L’energia è dalla tua parte; oggi si parla di te e dei tuoi piani.', 'Oggi ti riconosci più del solito, quindi fallo vedere.', 'Il momento giusto per metterti al primo posto.', 'I nuovi inizi oggi hanno una forza speciale.', 'Oggi la tua presenza si fa sentire.'],
    ['Al centro ci sono soldi, cose e comodità.', 'Il momento giusto per sistemare le finanze o concederti qualcosa di piccolo.', '-Il corpo chiede un po’ di calma e buon cibo.', 'Pensa a cosa vale davvero, in soldi e in tempo.', 'Un piccolo acquisto potrebbe darti una grande gioia.'],
    ['Una giornata per messaggi, telefonate e brevi gite.', 'Oggi conviene parlare con le persone intorno a te.', 'La curiosità ti guida, quindi impara qualcosa di nuovo.', 'Qualcuno del lavoro o del vicinato potrebbe farti ridere.', 'Una breve passeggiata oggi schiarisce le idee.'],
    ['Casa e famiglia chiedono la tua attenzione.', '-Il momento giusto per riordinare casa o per una serata tranquilla.', 'Fatti sentire con qualcuno della famiglia.', 'Radici e ricordi oggi contano più del solito.', 'Rendi il tuo spazio un po’ più accogliente.'],
    ['+Una giornata per divertimento, gioco e creatività.', '+Flirt e vita sociale oggi vengono facili.', '+Fai qualcosa solo perché è divertente.', 'Un’idea creativa oggi chiede di essere provata.', '+Esci e ridi; oggi conta come produttivo.'],
    ['Al centro ci sono lavoro, routine e salute.', 'Il momento giusto per smaltire la lista delle cose da fare.', 'Un po’ di ordine oggi porta tanta calma.', 'Le piccole abitudini oggi fanno grandi cose.', 'Prenditi cura del corpo: acqua, cibo, movimento.'],
    ['La giornata appartiene agli altri: partner, amici e colleghi.', 'Le relazioni sono al centro, quindi ascolta più di quanto parli.', 'Qualcuno di vicino ha bisogno della tua attenzione.', 'Oggi la collaborazione porta più lontano dell’azione in solitaria.', 'Quello che gli altri ti rimandano oggi dice molto di te.'],
    ['Una giornata per conversazioni profonde e soldi condivisi.', 'Ciò che sta sotto la superficie viene alla luce.', 'Il momento giusto per lasciar andare qualcosa che ti frena.', 'Una conversazione sincera oggi può migliorare un rapporto.', 'Dai un’occhiata a conti e impegni in comune.'],
    ['Lo sguardo va lontano: viaggi, studio, il quadro generale.', 'Il momento giusto per pianificare un viaggio o iscriverti a un corso.', 'Un’idea da una fonte inattesa oggi vale oro.', 'Leggi qualcosa che allarghi i tuoi orizzonti.', 'Parlare con qualcuno di un’altra cultura oggi ti arricchisce.'],
    ['Carriera e reputazione sono al centro.', 'Il momento giusto per farti notare da chi decide.', 'Lavora a un obiettivo a lungo termine, anche con un piccolo passo.', 'Oggi il tuo impegno al lavoro è più visibile del solito.', 'Pensa a dove vuoi essere tra un anno.'],
    ['+Amici e gruppi portano buona energia.', '+Il momento giusto per vedersi o per un progetto comune.', 'La tua idea potrebbe piacere a tutto il gruppo.', 'Fatti sentire con qualcuno che non vedi da tempo.', 'I desideri condivisi oggi si realizzano più facilmente.'],
    ['-Una giornata per riposo, ritiro e sogni.', '-Ti serve un po’ di tempo per te per ricaricarti.', '-L’intuito è forte; scrivi i tuoi sogni.', '-Piano e in silenzio è il ritmo giusto di oggi.', '-Il momento giusto per meditare, passeggiare o andare a letto presto.'],
    ['Un ciclo sta per chiudersi, quindi finisci ciò che è rimasto aperto.', '-Rallentare oggi è intelligente, non pigro.', 'Prepara il terreno per un nuovo inizio.', 'Riordina, archivia e chiudi i vecchi discorsi.', '-Concediti tempo prima di iniziare qualcosa di nuovo.']
  ],
  tr: {
    Sun: {
      conj: ['+Oggi i riflettori sono su di te, che ti piaccia o no.', '+Hai più energia del solito; usala per qualcosa di tuo.', 'Il momento giusto per dire cosa vuoi, chiaro e forte.', 'Una giornata per essere ciò che sei, senza scusarti.', '+Oggi la gente ti nota più facilmente, quindi approfittane.', 'I tuoi obiettivi oggi hanno il vento in poppa.'],
      good: ['Le cose vanno nella tua direzione senza troppa fatica.', 'Oggi la gente nota più facilmente ciò che fai bene.', 'La fiducia in te è alta; usala per qualcosa che rimandi.', 'Mostrarti per come sei viene facile, e piace.', 'Un piccolo successo oggi potrebbe migliorarti tutta la settimana.', 'Un buon momento per mostrare a qualcuno a cosa lavori.'],
      hard: ['Potresti scontrarti con l’ego di qualcuno, o con il tuo.', '-Ti stanchi prima del solito, quindi non sprecarti nei drammi altrui.', 'Ciò che vuoi e ciò che ci si aspetta da te oggi non coincidono. Scegli.', 'Oggi non devi dimostrare a tutti di avere ragione.', '-Se tutto sembra lento, non forzare.', 'Qualcuno potrebbe mettere in dubbio il tuo piano; ascolta, poi decidi.']
    },
    Moon: {
      conj: ['Oggi le emozioni sono a fior di pelle, e va bene così.', 'L’intuito è acuto, quindi fidati della prima impressione.', '-Ti serve un po’ di calore e di familiarità, quindi concediteli.', 'Oggi senti più facilmente di cosa hai davvero bisogno.', 'Oggi l’umore dipende molto da chi ti sta intorno, quindi scegli la compagnia.', '-Una serata a casa oggi suona meglio del solito.'],
      good: ['L’umore è sereno e vai d’accordo facilmente con la gente.', 'Il momento giusto per parlare con qualcuno di vicino.', 'Oggi le piccole cose migliorano facilmente la giornata.', 'Oggi capire gli altri ti viene facile, quindi mostralo.', 'Oggi stai bene nella tua pelle.', 'Qualcuno oggi potrebbe farti una bella sorpresa.'],
      hard: ['L’umore può saltare, quindi niente grandi decisioni di fretta.', 'Oggi le piccolezze ti irritano più del solito.', 'Se qualcosa ti dà fastidio, dillo con calma invece di rimuginare.', '-Oggi ti serve più riposo di quanto pensi.', 'Non prendere a cuore l’umore degli altri.', 'Le emozioni sono forti, ma non devi seguirle tutte.']
    },
    Mercury: {
      conj: ['La mente è veloce: annota le idee prima che scappino.', 'Il momento giusto per un messaggio, una telefonata o un accordo importante.', 'Tante parole e tante informazioni, quindi tieni solo l’essenziale.', 'Oggi trovi facilmente le parole giuste.', 'La curiosità è forte; chiedi ciò che vuoi sapere.', 'Un buon momento per studiare o leggere qualcosa di nuovo.'],
      good: ['Oggi le tue parole arrivano dove devono.', 'Studio, pianificazione e burocrazia ti riescono facili.', 'Una conversazione potrebbe risolvere qualcosa in sospeso da tempo.', 'Oggi trattative e accordi filano lisci.', 'Oggi la gente segue facilmente le tue spiegazioni.', 'Una piccola idea nata parlando potrebbe diventare qualcosa di grande.'],
      hard: ['Rileggi il messaggio due volte prima di inviarlo.', 'Oggi è facile fraintendere o essere fraintesi.', 'Non firmare nulla senza controllare e non litigare in chat.', 'Controlla orari e indirizzi; i piccoli errori sono in agguato.', 'Se una discussione gira a vuoto, fermati e riprendi domani.', 'La tecnologia potrebbe fare i capricci, quindi salva ciò su cui lavori.']
    },
    Venus: {
      conj: ['+Oggi il tuo fascino è al massimo e qualcuno se ne accorgerà.', '+La giornata giusta per qualcosa di bello: amici, musica, buon cibo.', '+Attiri le persone senza sforzo, quindi di’ di sì all’invito.', 'Oggi è facile vedere la bellezza nelle piccole cose.', 'Un buon momento per dire a qualcuno quanto conta per te.', 'Oggi il tuo gusto è particolarmente buono; fidati.'],
      good: ['Le relazioni scorrono lisce: buon momento per un appuntamento o per fare pace.', 'Oggi il tuo gusto è infallibile, nelle cose e nelle persone.', 'Oggi un piccolo gesto di attenzione vale più del solito.', 'Un complimento che fai oggi ti tornerà indietro.', 'Oggi soldi e piacere sono in equilibrio.', 'Qualcuno oggi vuole farti un piacere; lascialo fare.'],
      hard: ['Attenzione agli acquisti d’impulso; il portafoglio ringrazierà.', 'In una relazione potrebbe spuntare un po’ di gelosia o un malinteso.', 'Non aspettarti che gli altri indovinino cosa vuoi; dillo.', 'Oggi non misurare l’amore dalle piccolezze; tutti hanno giornate storte.', 'La voglia di comodità potrebbe distrarti dai doveri.', 'Se hai l’impressione che qualcuno ti trascuri, chiedi prima di trarre conclusioni.']
    },
    Mars: {
      conj: ['+Hai energia per tre; dirigila prima che sia lei a dirigere te.', '+La giornata giusta per allenarti, spostare mobili o affrontare un compito duro.', '+Il coraggio c’è, quindi usalo per il primo passo.', '+Oggi parti facilmente; fai solo attenzione al ritmo.', 'La pazienza è più corta del solito, quindi scegli le tue battaglie.', '+Qualcosa che rimandi da tempo oggi si può risolvere in un colpo solo.'],
      good: ['+Ciò che inizi oggi ha un buono slancio.', '+Puoi superare una resistenza che ti frena da tempo.', '+Un buon momento per lo sport e per tutto ciò che richiede decisione.', 'Oggi la tua decisione dà fiducia agli altri.', '+Oggi il corpo è in buona forma; sfruttalo.', 'Oggi porti a termine facilmente ciò che inizi.'],
      hard: ['La miccia è corta, quindi conta fino a dieci prima di rispondere.', 'Non avere fretta, né nel traffico né nelle discussioni.', 'Trasforma la rabbia in movimento, non in un messaggio.', 'Attenzione agli infortuni nello sport; scaldati bene.', 'Qualcuno potrebbe provocarti; non devi accettare.', 'Oggi l’impazienza costa più di quanto porta.']
    },
    Jupiter: {
      conj: ['Oggi le occasioni arrivano da sole, quindi di’ di sì.', 'L’ottimismo è al massimo; sogna in grande, ma scrivi un piano.', 'Un buon momento per imparare qualcosa di nuovo o pianificare un viaggio.', 'Porte rimaste chiuse potrebbero socchiudersi.', 'Oggi la sensazione che tutto possa migliorare è fondata.', 'Oggi un grande progetto trova basi solide.', 'Qualcuno con più esperienza potrebbe aprirti una strada.', 'Oggi credere in te apre nuove possibilità.', 'Un buon periodo per pensare a dove andare dopo.', 'Oggi vedi più facilmente il quadro generale, e sembra buono.'],
      good: ['Oggi la fortuna ti dà una piccola spinta.', 'Qualcuno potrebbe offrirti aiuto o portarti una bella notizia.', 'Oggi la generosità ti torna indietro con gli interessi.', 'Ciò che avvii in questo periodo cresce facilmente.', 'Un buon momento per chiedere un aumento, un’occasione o una raccomandazione.', 'Oggi la gente dice sì più volentieri alle tue idee.', 'Un piccolo investimento su di te ora ripaga.', 'Oggi il tuo ottimismo è contagioso.', 'Un viaggio o un corso potrebbero darti più di quanto ti aspetti.', 'Oggi trovi alleati facilmente.'],
      hard: ['Attenzione a non promettere più di quanto puoi mantenere.', 'Oggi è facile esagerare, con il cibo, i soldi o i progetti.', 'Buona idea, boccone troppo grande; dividila in passi più piccoli.', 'Non comprare qualcosa solo perché è in saldo.', 'Oggi troppa sicurezza potrebbe nascondere i dettagli.', 'Non dire sì a tutto; scegli ciò che vuoi davvero.', 'L’ottimismo va bene, ma controlla i numeri.', 'Se qualcosa sembra troppo bello, chiedi due volte.', 'I grandi progetti richiedono anche piccolo lavoro noioso.', 'Fai in modo che le aspettative altrui non superino ciò che puoi fare.']
    },
    Saturn: {
      conj: ['Una giornata per cose serie e decisioni a lungo termine.', 'La responsabilità pesa più del solito, ma stai costruendo qualcosa che dura.', 'Oggi la struttura aiuta; fai un programma e rispettalo.', 'Questo periodo chiede pazienza, ma premia la costanza.', 'I limiti che fissi ora ti proteggeranno a lungo.', 'È ora di sistemare ciò che continui a rimandare.', 'I risultati arrivano piano, ma restano.', '-Oggi meno è meglio; concentrati su una cosa sola.', 'Oggi una conversazione seria può chiarire molto.', 'Fissa un obiettivo chiaro per questo mese.'],
      good: ['Oggi la pazienza ripaga: passi lenti, basi solide.', 'Un buon momento per sistemare impegni e scadenze.', 'Qualcuno con più esperienza potrebbe darti un consiglio utile.', 'L’impegno che metti ora si vedrà più avanti.', 'Oggi la disciplina ti riesce più facile del solito.', 'Gli accordi presi oggi saranno solidi.', 'Un buon periodo per risparmiare e pianificare.', 'Oggi la gente apprezza la tua affidabilità.', 'Un vecchio impegno potrebbe finalmente chiudersi.', 'Oggi con calma e metodo arrivi lontano.'],
      hard: ['Oggi gli ostacoli sono lenti, ma non permanenti.', 'La sensazione che tutto sia più difficile passerà, quindi non mollare.', 'Non prenderti i doveri altrui solo perché nessun altro lo fa.', 'Le scadenze premono; parti da ciò che conta di più.', '-Non pretendere troppo da te; il riposo fa parte del lavoro.', 'Oggi una critica può bruciare, ma contiene del vero.', 'Se qualcosa è in ritardo, non è per forza colpa tua.', 'Oggi le regole non sono dalla tua parte, quindi porta pazienza.', 'Una decisione che rimandi non diventerà più facile aspettando.', 'Oggi la testardaggine rallenta soltanto.']
    }
  },
  phase: { 0: 'È Luna nuova, un buon momento per un nuovo inizio o una nuova abitudine.', 4: 'È Luna piena: le cose vengono a galla e l’energia è alta.' },
  quiet: ['Oggi nessuna influenza planetaria forte sul tuo tema, quindi la giornata la modelli tu.', '-Oggi il cielo non ti impone nulla; tempo per routine e riposo.', 'Una giornata tranquilla senza influenze forti; usala per ciò che ami.', 'Oggi i pianeti ti lasciano mano libera.', 'Senza grandi influenze, oggi tutto dipende da te.'],
  todayBody: { Sun: 'Il Sole', Moon: 'La Luna' }
};
Object.assign(I18N.it.t, {
  profT: n => `Il tuo profilo: ${n}`, strT: 'Punti di forza', wkT: 'Attenzione a', loveT: 'Amore', workT: 'Lavoro',
  needTime: 'Per un oroscopo più dettagliato inserisci l’ora di nascita. Senza di essa non possiamo trovare il tuo vero ascendente, e la Luna potrebbe essere spostata fino a una costellazione.'
});
I18N.it.life = {
  Ari: { p: 'L’Ariete è chi dà il via nel cielo. Parti in testa e pensi strada facendo, e il tuo entusiasmo mette in moto anche gli altri. Ami le sfide, i risultati rapidi e le risposte sincere. Aspettare è la tua attività meno amata.', s: ['coraggio', 'iniziativa', 'sincerità'], w: ['impazienza', 'rabbia facile', 'progetti lasciati a metà'], l: 'Ti innamori in fretta e lo mostri apertamente. Ti serve qualcuno che tenga il passo e non faccia giochetti.', k: 'Dai il meglio quando c’è qualcosa da avviare. Nuovi progetti, vendite e sport fanno per te, come tutto ciò che ha un inizio chiaro.' },
  Tau: { p: 'Il Toro è costante e sensuale. Costruisci piano e conservi ciò che costruisci. Comodità, buon cibo, bellezza e affidabilità contano per te, e la gente si fida perché non cambi idea ogni settimana.', s: ['pazienza', 'lealtà', 'senso pratico'], w: ['testardaggine', 'resistenza al cambiamento', 'possessività'], l: 'Parti con calma, ma poi resti fedele. Mostri amore con cura, presenza e piccole comodità.', k: 'Te la cavi bene con i soldi, i materiali e i progetti lunghi: finanza, artigianato, cucina e design ti vengono facili.' },
  Gem: { p: 'I Gemelli sono curiosi e veloci. Raccogli idee, persone e fatti e li colleghi più in fretta di quasi tutti. La noia è la tua nemica, la conversazione il tuo carburante, e vedi quasi ogni cosa da due lati.', s: ['curiosità', 'spirito', 'adattabilità'], w: ['irrequietezza', 'attenzione dispersa', 'indecisione'], l: 'Ti serve un partner che sia anche amico e buon interlocutore. La scintilla nella testa viene prima.', k: 'Ti serve un lavoro pieno di conversazioni e cambiamenti. Media, insegnamento e vendite catturano la tua attenzione più della routine.' },
  Cnc: { p: 'Il Cancro è il protettore. Senti l’umore prima che qualcuno parli e ricordi tutto. Casa, famiglia e la tua gente vengono prima, e dietro il guscio c’è tanta tenerezza.', s: ['empatia', 'lealtà', 'premura'], w: ['umore variabile', 'rancori', 'chiusura nel guscio'], l: 'Quando ti senti al sicuro, ti doni completamente. Ti servono calore, affidabilità e una vera casa.', k: 'Lavori bene dove ci si prende cura delle persone o si custodisce la memoria: nella sanità, nell’istruzione, nell’ospitalità o nella storia.' },
  Leo: { p: 'Il Leone è caloroso e generoso. Illumini una stanza e ti piace quando la stanza se ne accorge. Orgoglio, generosità e lealtà ti scorrono nel sangue; guidi in modo naturale e proteggi i tuoi con forza.', s: ['generosità', 'fiducia in sé', 'calore'], w: ['orgoglio', 'bisogno di attenzione', 'testardaggine'], l: 'Romanticismo e generosità ti vengono naturali. Vuoi ammirazione e la restituisci per intero.', k: 'Ti si addice un ruolo visibile, che si tratti di guidare un gruppo, esibirti, insegnare o dare la direzione creativa.' },
  Vir: { p: 'La Vergine è l’analista. Noti dettagli che agli altri sfuggono e ti piace quando le cose sono fatte bene. Aiuti volentieri, non ti vanti e lavori con precisione, e mostri amore aggiustando, migliorando e prendendoti cura.', s: ['precisione', 'disponibilità', 'affidabilità'], w: ['perfezionismo', 'preoccupazioni', 'autocritica'], l: 'Mostri amore con i fatti, non con i discorsi. Ti serve qualcuno che noti le piccole cose che fai.', k: 'Ti apprezzano dove conta la precisione. Scienza, sanità, revisione e analisi hanno bisogno del tuo occhio attento.' },
  Lib: { p: 'La Bilancia è la diplomatica. Vedi ogni lato, apprezzi giustizia e bellezza e sai mettere la gente a proprio agio. L’armonia conta per te, a volte più dell’avere ragione.', s: ['senso di giustizia', 'fascino', 'senso del bello'], w: ['indecisione', 'evitare i conflitti', 'voler accontentare tutti'], l: 'La coppia per te è centrale. Vuoi parità, eleganza e rispetto reciproco.', k: 'Sai conciliare desideri diversi senza trascurare la forma. Questo ti aiuta nel diritto, nel design, nella mediazione e con i clienti.' },
  Sco: { p: 'Lo Scorpione è intenso e concentrato. Vai in profondità o per niente, vedi oltre le apparenze e custodisci bene i tuoi segreti. La tua lealtà arriva fino in fondo, e dopo ogni crisi ti trasformi invece di spezzarti.', s: ['profondità', 'determinazione', 'lealtà'], w: ['gelosia', 'riservatezza eccessiva', 'pensiero tutto o niente'], l: 'Ami in modo totale e appassionato. La fiducia viene prima di tutto, e un tradimento non lo dimentichi.', k: 'Ti attrae ciò che agli altri sfugge. Indagini, psicologia, medicina e finanza ti offrono profondità, e nelle crisi mantieni la calma.' },
  Oph: { p: 'L’Ofiuco è il guaritore e l’outsider. Lo zodiaco astrologico ha lasciato fuori questa costellazione, e anche tu spesso ti senti un po’ fuori dagli schemi. Ti attirano il sapere, aggiustare ciò che è rotto e infrangere le regole senza senso.', s: ['istinto di cura', 'curiosità', 'indipendenza'], w: ['irrequietezza', 'segretezza', 'voler aggiustare tutti intorno a te'], l: 'Cerchi qualcuno che accetti tutti i tuoi lati. Proteggi con forza e pretendi sincerità.', k: 'Ti piace capire che cosa non funziona e come rimediare. Per questo medicina, scienza, terapia e ricerca ti sono congeniali.' },
  Sgr: { p: 'Il Sagittario è l’esploratore. Miri lontano, letteralmente al centro della galassia, e ami libertà, viaggi e grandi idee. La tua sincerità può essere brusca, e il tuo ottimismo tiene in piedi gli altri.', s: ['ottimismo', 'sincerità', 'amore per lo studio'], w: ['irrequietezza', 'modi bruschi', 'promettere troppo'], l: 'Ti servono libertà e un partner che sia anche compagno d’avventura.', k: 'Il tuo lavoro deve lasciarti spazio per crescere. Viaggi, insegnamento, editoria e scienza ti danno l’ampiezza che cerchi.' },
  Cap: { p: 'Il Capricorno è lo scalatore. Ti dai obiettivi lontani e li raggiungi passo dopo passo, con un umorismo asciutto lungo la strada. Responsabilità e ambizione sono forti in te; la fiducia la conquisti piano e la mantieni.', s: ['disciplina', 'responsabilità', 'resistenza'], w: ['stacanovismo', 'pessimismo', 'freddezza sotto stress'], l: 'Prendi l’impegno sul serio. Mostri amore con stabilità e progetti a lungo termine.', k: 'Costruisci con pazienza ciò che richiede anni. Management, ingegneria e diritto premiano la tua costanza.' },
  Aqr: { p: 'L’Acquario è l’originale. Pensi in anticipo sui tempi, tieni alla giustizia per tutti e difendi la tua indipendenza. Vai d’accordo con molti, ma ti apri con pochi.', s: ['originalità', 'idealismo', 'indipendenza'], w: ['distanza emotiva', 'testardaggine', 'ribellione fine a sé stessa'], l: 'Per te l’amore nasce di solito dall’amicizia. Ti servono spazio, sincerità e un partner a cui la tua indipendenza non pesi.', k: 'Ti interessa ciò che sta per arrivare e che è utile a molti. Tecnologia, scienza e attivismo fanno per te.' },
  Psc: { p: 'I Pesci sono i sognatori. Senti ciò che sentono gli altri, vivi per metà nell’immaginazione e trovi senso nella musica, nell’arte e nelle piccole gentilezze. Tenerezza e intuito sono i tuoi punti di forza, e ti adatti a quasi ogni corrente.', s: ['empatia', 'immaginazione', 'intuito'], w: ['fuga dalla realtà', 'confini deboli', 'assorbire l’umore altrui'], l: 'Ami in modo romantico e senza riserve. Ti servono tenerezza e qualcuno che protegga la tua sensibilità.', k: 'Dai di più dove l’immaginazione incontra la cura degli altri: nell’arte, nella musica, nelle professioni di cura o nel sociale.' }
};

Object.assign(I18N.it.t, {
  mTitle: 'Come vi trovate secondo il cielo vero',
  mNone: 'I vostri pianeti non formano angoli stretti. Non ci sono grandi attriti né ruoli già scritti: dipende tutto da voi.',
  mHow: 'La percentuale nasce dagli angoli tra Sole, Luna, Mercurio, Venere e Marte nei due temi e da come vanno d’accordo le costellazioni dei vostri Soli. È un gioco e non dice nulla su una relazione reale.',
  mWho: 'Cosa porta ciascuno di voi', mBoth: 'Cosa avete in comune', mDyn: 'Come andate d’accordo', mLinks: 'I legami tra i vostri temi',
  mNoT: 'Manca un’ora di nascita, quindi la Luna di quella persona non è stata calcolata nel punteggio.',
  core: 'Il tuo Sole', moonL: 'La tua Luna', riseL: 'Prima impressione', doT: 'Da provare', dontT: 'Da evitare',
  noon: 'ora di nascita sconosciuta, calcolo fatto per mezzogiorno',
  dQuiet: 'Oggi nessun pianeta forma un angolo stretto con il tuo Sole, la tua Luna o il tuo ascendente.',
  dNote: 'Un transito è l’angolo tra un pianeta oggi e il Sole, la Luna o l’ascendente al momento della tua nascita.',
  foot: 'Le posizioni sono calcolate. Gli oroscopi sono solo per divertimento.', privT: 'Privacy'
});
I18N.it.t.riseExp = 'Questa costellazione sorgeva all’orizzonte est al momento della tua nascita.';
I18N.it.how[0] = 'Le posizioni vengono da Astronomy Engine (Don Cross), una libreria open source verificata con NOVAS e le effemeridi JPL fino a circa un primo d’arco. Tutto viene calcolato nel tuo browser.';
I18N.it.priv = 'Data e ora di nascita restano sul tuo dispositivo e si cancellano quando chiudi la scheda, a meno che tu non scelga di memorizzare i tuoi dati. Se un luogo non è nel nostro elenco, il testo che scrivi viene inviato a Photon (komoot) per la ricerca. Le foto si caricano direttamente da ESO, ESA, NASA e NOIRLab. Non ci sono cookie né tracciamento.';
I18N.it.v4 = {
  near: n => `Questa costellazione è fuori dal percorso del Sole, quindi leggiamo la più vicina che ne fa parte: ${n}.`,
  big: [
    ['Tu cominci mentre gli altri ne stanno ancora discutendo. Finire è un’altra storia.', 'Le tue emozioni arrivano in fretta e passano in fretta. Hai bisogno di poterle mostrare subito.', 'Fai un’impressione diretta ed energica, come se stessi già andando da qualche parte.'],
    ['Scegli ciò che dura: persone fidate, buon cibo e il tuo ritmo.', 'Ti calmano la routine e i luoghi familiari. Se qualcuno ti mette fretta, rallenti.', 'Trasmetti calma e affidabilità, e si capisce subito che non è facile farti cambiare idea.'],
    ['Ti incuriosisce un po’ di tutto e ragioni meglio ad alta voce, parlando.', 'Capisci un’emozione solo dopo averla raccontata. I lunghi silenzi ti mettono in agitazione.', 'Fai un’impressione vivace e loquace, e cambi argomento prima che gli altri ti raggiungano.'],
    ['Ti prendi cura della tua gente e ricordi piccole cose che gli altri hanno dimenticato da tempo.', 'A casa, tra i tuoi, ti senti al sicuro. Quando qualcosa ti ferisce, ti chiudi invece di dirlo.', 'Fai un’impressione dolce e prudente, e ti apri quando hai capito chi hai davanti.'],
    ['Porti calore in ogni gruppo e ti piace che il tuo impegno venga notato.', 'Hai bisogno di sentirti dire che ti apprezzano. Darlo per scontato non basta.', 'Trasmetti sicurezza e si nota subito quando entri in una stanza.'],
    ['Vedi ciò che non torna e non ti dai pace finché non è a posto.', 'L’ordine ti calma. Quando hai un pensiero in testa, cominci a riordinare e a fare liste.', 'Fai un’impressione composta e attenta, da persona che ha letto le istruzioni.'],
    ['Per te contano l’equità e il buon gusto, e decidi solo dopo aver ascoltato tutti.', 'Le liti ti sfiniscono, così a volte cedi solo per stare in pace.', 'Fai un’impressione gentile e piena di fascino. Quello che pensi davvero si scopre più tardi.'],
    ['Ciò che è superficiale non ti interessa. Quando scegli qualcosa, vai fino in fondo.', 'Senti molto e mostri poco. Dai fiducia di rado, e riconquistarla è difficile.', 'Trasmetti calma e un po’ di mistero, e si intuisce che c’è dell’altro.'],
    ['La curiosità ti porta fuori dagli schemi, verso tutto ciò che va capito o aggiustato.', 'Poter aiutare ti fa stare bene. Solo, non dimenticarti di te.', 'Fai un’impressione insolita e un po’ riservata, e gli altri faticano a inquadrarti.'],
    ['Guardi sempre al prossimo viaggio, idea o progetto, con la convinzione che andrà bene.', 'Hai bisogno di libertà. Appena qualcuno ti stringe troppo, cerchi l’uscita.', 'Fai un’impressione aperta e allegra, e parli volentieri con chi non conosci.'],
    ['Scegli gli obiettivi più difficili e li raggiungi con pazienza, un passo alla volta.', 'Parlare di emozioni non ti viene facile. Dimostri affetto facendo qualcosa di utile.', 'All’inizio fai un’impressione seria. Il tuo umorismo lo scopre chi resta.'],
    ['Pensi in modo diverso da chi ti sta intorno, e non ti pesa se gli altri ci mettono un po’ a capirti.', 'Hai bisogno del tuo spazio e rifletti su un’emozione prima di mostrarla.', 'Fai un’impressione amichevole, con un filo di distanza.'],
    ['Cogli umori e sfumature che ad altri sfuggono, e la tua fantasia è sempre accesa.', 'Assorbi facilmente l’umore altrui, perciò ti serve regolarmente del tempo per te.', 'Fai un’impressione dolce e un po’ assente, come se ascoltassi una musica tutta tua.']
  ],
  pl3: [
    ['Decidi in fretta e dici quello che pensi, a volte prima di aver finito il pensiero.', 'Quando qualcuno ti piace, lo mostri subito e senza giochetti.', 'Dai il meglio in sprint brevi e intensi. Aspettare ti innervosisce.'],
    ['Ragioni con calma e a fondo, e cambi idea di rado.', 'Ami con costanza. Ti attraggono le persone affidabili e le cose fatte bene.', 'Parti piano, ma poi non molli. La rabbia arriva tardi e dura a lungo.'],
    ['Impari in fretta, salti da un tema all’altro e hai sempre un’altra domanda.', 'Ti conquista una bella conversazione. La noia ti raffredda più di un litigio.', 'Fai più cose insieme e risolvi i contrasti con le parole.'],
    ['Delle conversazioni ricordi soprattutto la sensazione, non solo le parole.', 'Mostri amore prendendoti cura: cucini, telefoni, ricordi le date importanti.', 'Arrivi agli obiettivi per vie traverse, e lotti di più quando difendi i tuoi.'],
    ['Parli con convinzione e contagi facilmente gli altri con le tue idee.', 'Ami in modo generoso e visibile, e ti aspetti altrettanta attenzione.', 'Ti spinge l’orgoglio. Dai il massimo quando il risultato è tuo e qualcuno lo vede.'],
    ['Noti errori e dettagli, e vuoi che le informazioni siano esatte.', 'Mostri amore con piccoli gesti che alleggeriscono la giornata altrui.', 'Lavori con ordine e tenacia. Le cose fatte a metà ti danno fastidio.'],
    ['Pesi entrambe le parti prima di parlare, così le decisioni a volte arrivano tardi.', 'In amore cerchi equilibrio, buone maniere e una persona con cui sia facile stare.', 'Preferisci trattare che attaccare, ma l’ingiustizia ti mette in moto.'],
    ['Continui a chiedere finché non arrivi alla risposta vera.', 'Ami del tutto o per niente, e la fiducia per te conta più del romanticismo.', 'Hai una resistenza enorme e non riveli i piani finché non sono pronti.'],
    ['Colleghi conoscenze di campi diversi e non accetti mai un “si fa così”.', 'Ti attraggono le persone fuori dal comune e le relazioni da cui si impara.', 'Agisci quando c’è qualcosa da aggiustare, anche se nessuno te l’ha chiesto.'],
    ['Vedi il quadro generale e parli con sincerità, a volte più di quanto faccia piacere.', 'Ami con leggerezza e umorismo. Ti serve qualcuno che parta con te.', 'Ti entusiasmi facilmente e parti subito. I piccoli dettagli ti rallentano.'],
    ['Pensi in modo pratico: cosa fare, in che ordine ed entro quando.', 'In amore vai con prudenza, ma quando ti leghi pensi a lungo termine.', 'Dosi le forze sulla lunga distanza e arrivi dove altri hanno mollato.'],
    ['Trovi soluzioni per strade insolite e ami i temi di cui ancora nessuno parla.', 'Per te l’amore comincia come amicizia, e senza libertà si raffredda presto.', 'Ti muove un’idea, non un ordine.'],
    ['Pensi per immagini e impressioni, perciò certe cose le senti meglio di quanto le spieghi.', 'Ami con tenerezza e romanticismo, e a volte preferisci non vedere i difetti.', 'Lavori a ondate: con l’ispirazione vai lontano, senza fatichi a partire.']
  ],
  gp: {
    Jupiter: 'Nell’oroscopo Giove mostra dove le cose ti riescono più facili.', Saturn: 'Saturno mostra dove impari pazienza e responsabilità.',
    Uranus: 'Urano descrive ciò che la tua generazione ha cambiato e contro cui si è ribellata.', Neptune: 'Nettuno descrive ciò che la tua generazione ha sognato.', Pluto: 'Plutone descrive i grandi sconvolgimenti vissuti dalla tua generazione.'
  },
  span: (p, c, a, b) => `Ha attraversato questa costellazione dal ${a} al ${b}: condividi questa posizione con la maggior parte delle persone nate in quel periodo.`,
  rel: [
    'L’Ariete porta iniziativa e sincerità. Ha bisogno di qualcuno che non se la prenda per una parola detta in fretta.',
    'Il Toro porta stabilità e tenerezza quotidiana. Ha bisogno di tempo e non ama i cambiamenti improvvisi.',
    'I Gemelli portano conversazione, umorismo e idee nuove. Hanno bisogno di chi sappia tenere il loro ritmo.',
    'Il Cancro porta cura e senso di casa. Ha bisogno di sapere che nessuno riderà della sua sensibilità.',
    'Il Leone porta calore, allegria e generosità. Ha bisogno che il suo impegno venga notato.',
    'La Vergine porta attenzione e aiuto concreto. Ha bisogno di chi sappia che le sue osservazioni non sono attacchi.',
    'La Bilancia porta tatto e attenzione per gli altri. Ha bisogno di qualcuno che le chieda cosa vuole davvero.',
    'Lo Scorpione porta lealtà e profondità. Ha bisogno di sincerità totale, fin dall’inizio.',
    'L’Ofiuco porta curiosità e voglia di aiutare. Ha bisogno di qualcuno che si occupi anche di lui.',
    'Il Sagittario porta allegria e avventura. Ha bisogno della libertà di partire a volte per conto suo.',
    'Il Capricorno porta affidabilità e un progetto a lungo termine. Ha bisogno di pazienza finché non si rilassa.',
    'L’Acquario porta uno sguardo nuovo e rispetto per la libertà altrui. Ha bisogno di spazio anche quando va tutto bene.',
    'I Pesci portano tenerezza e fantasia. Hanno bisogno di qualcuno che non li accusi di essere troppo sensibili.'
  ],
  same: 'I vostri Soli sono nella stessa costellazione, quindi vi riconoscete in fretta. Avete anche gli stessi punti deboli: è utile che almeno uno dei due sappia quando fermarsi.',
  dyn: {
    FF: 'Vi accendete in fretta per ogni novità, quindi insieme non vi annoiate. Mettetevi d’accordo su chi guida e quando, o finirete per gareggiare.',
    FE: 'Una parte accelera, l’altra controlla il serbatoio. Funziona bene quando lo vedete come una divisione dei compiti e non come un freno.',
    FA: 'Una parte ha l’idea, l’altra la mette subito in moto. L’energia non vi manca; vi manca chi porti le cose a termine.',
    FW: 'Una parte reagisce subito, l’altra deve prima capire cosa sente. Aiutano un tono più calmo da un lato e parole più chiare dall’altro.',
    EE: 'Per entrambi contano gli accordi, la routine e la sicurezza, quindi costruite facilmente qualcosa insieme. Ogni tanto fate apposta qualcosa di non previsto.',
    EA: 'Una parte vuole parlare di possibilità, l’altra vuole sapere cosa si fa in concreto. Funziona meglio quando un’idea riceve subito una scadenza.',
    EW: 'Una parte dà sicurezza, l’altra calore. È una combinazione tranquilla e duratura, purché non nascondiate ciò che non va.',
    AA: 'La conversazione scorre da sola e raramente restate senza argomenti. Più difficile è ammettere che una cosa è personale e fa male.',
    AW: 'Una parte spiega le emozioni, l’altra le vive. Prima di dare un consiglio, chiedete se serve una soluzione o solo ascolto.',
    WW: 'Vi capite senza tante parole. Con la stessa facilità vi contagiate il cattivo umore, quindi un po’ di tempo separati fa bene.'
  },
  link: {
    SunSun: ['Vi stanno a cuore cose simili, quindi vi sentite presto capiti.', 'Vi sostenete senza sforzo e trovate facilmente una direzione comune.', 'Volete cose diverse e a entrambi piace avere l’ultima parola. Gli accordi vanno detti ad alta voce.'],
    MoonMoon: ['Reagite in modo simile e vi calmate in modo simile, così la vita quotidiana è piacevole.', 'Intuite facilmente come sta l’altra persona e sapete quando lasciarla in pace.', 'Nei momenti difficili vi servono cose opposte: a una parte parlare, all’altra il silenzio. Saperlo prima aiuta.'],
    SunMoon: ['La tua presenza dà sicurezza all’altra persona.', 'Quello che fai con naturalezza fa bene all’altra persona, che con te si rilassa.', 'I tuoi obiettivi e l’umore dell’altra persona a volte si scontrano. Chiedi prima di trarre conclusioni.'],
    MoonSun: ['Con l’altra persona ti senti a casa, anche dopo molto tempo.', 'L’altra persona ti tira su con facilità, senza sforzarsi.', 'L’altra persona non sempre si accorge se qualcosa ti ha ferito. Dillo, non aspettare che lo indovini.'],
    VenusMars: ['L’attrazione è forte e reciproca, e la sentite presto.', 'L’altra persona prende l’iniziativa proprio quando ti fa piacere, quindi flirtare è facile.', 'L’attrazione c’è, ma i vostri tempi sono diversi. Ciò che per uno è passione, per l’altro può essere pressione.'],
    MarsVenus: ['Il tuo modo diretto attrae l’altra persona, e si vede.', 'Le tue iniziative sono ben accolte, quindi non devi dimostrare nulla.', 'Il tuo slancio a volte è troppo per l’altra persona. Qui un po’ di pazienza vale molto.'],
    VenusVenus: ['Vi piacciono le stesse cose e mostrate affetto in modo simile.', 'I vostri gusti si completano, dalla musica a come passare il fine settimana.', 'Mostrate l’amore in modi diversi. Vale la pena chiedere cosa significhi davvero attenzione per l’altra persona.'],
    MercuryMercury: ['Pensate in modo simile e spesso finite lo stesso pensiero.', 'Parlare vi viene facile, e anche mettervi d’accordo.', 'Potete capire la stessa frase in modi del tutto diversi. Ripetete le cose importanti con parole vostre.']
  },
  verd: ['Molte cose vi vengono facili. Abbiatene cura e non datele per scontate.', 'Avete una buona base e qualche differenza che tiene vivo l’interesse.', 'Alcune cose vengono da sé, per altre serve impegno.', 'Siete molto diversi. Può essere un punto di forza, se vi parlate con franchezza.']
};

// More everyday advice per constellation (6 + 6), added to the two of each in rd.
{ const A = {
  Ari: [["Fai tu il primo passo e scrivi", "Proponi un piano senza aspettare quello degli altri", "Scarica l’energia in più con una corsa o una camminata", "Finisci una piccola cosa di ieri", "Di’ cosa vuoi in una frase", "Prova qualcosa che non sai ancora fare"],
        ["Interrompere gli altri", "Mollare al primo intoppo", "Decidere quando hai rabbia addosso", "Promettere una scadenza impossibile", "Prendere una battuta per un attacco", "Saltare il riscaldamento"]],
  Tau: [["Cucina qualcosa che richieda più di mezz’ora", "Fai una passeggiata senza cuffie", "Controlla quanto costano i tuoi abbonamenti", "Annaffia le piante", "Dormi un’ora in più", "Ripara qualcosa invece di ricomprarla"],
        ["Rifiutare un’idea solo perché è nuova", "Fare acquisti per noia", "Tacere quando qualcosa ti dà fastidio", "Insistere su un piano che non funziona", "Rimandare quella visita", "Mangiare davanti a uno schermo"]],
  Gem: [["Fai una domanda di cui non sai la risposta", "Telefona invece di scrivere", "Annota l’idea prima che scappi", "Leggi l’articolo intero, non solo il titolo", "Presenta due persone tra loro", "Fai pulizia tra le note del telefono"],
        ["Raccontare i segreti altrui", "Promettere due cose per la stessa ora", "Rispondere mentre l’altra persona parla", "Discutere nei commenti", "Cambiare argomento quando si fa serio", "Portare il telefono a letto"]],
  Cnc: [["Sfoglia vecchie foto", "Invita qualcuno a un caffè o a pranzo", "Di’ cosa ti ha fatto male", "Crea un angolo solo tuo", "Scrivi una storia o una ricetta di famiglia", "Abbraccia qualcuno"],
        ["Indovinare cosa pensano gli altri invece di chiedere", "Riaprire una vecchia lite", "Occuparti di tutti tranne che di te", "Dire “non è niente” quando non è vero", "Conservare cose che ti rattristano", "Annullare un impegno senza motivo"]],
  Leo: [["Festeggia il successo di qualcun altro", "Mostra a qualcuno a cosa stai lavorando", "Balla mentre riordini", "Organizza un ritrovo", "Condividi il merito con la squadra", "Fai qualcosa di bello solo per te"],
        ["Confrontarti con i post degli altri", "Prendere un consiglio per un’offesa", "Monopolizzare una conversazione che non parla di te", "Fingere che vada tutto bene", "Spendere per fare colpo", "Offenderti se nessuno risponde"]],
  Vir: [["Invia ciò che va già abbastanza bene", "Cancella un’attività dalla lista", "Ringrazia qualcuno per una piccola cosa", "Fai una pausa prima di averne bisogno", "Chiedi se serve aiuto, poi aiuta", "Racconta un tuo successo"],
        ["Controllare la stessa cosa per la terza volta", "Rispondere a un complimento con “figurati, non è niente”", "Aggiustare ciò che funziona", "Prenderti un lavoro altrui perché fai prima", "Preoccuparti in anticipo", "Saltare il pranzo per lavoro"]],
  Lib: [["Decidi qualcosa in cinque minuti", "Di’ di no senza spiegare", "Sposta un oggetto per rendere la stanza più bella", "Aiuta due persone a fare pace", "Vai a una mostra o a un concerto", "Chiedi a te prima che agli altri"],
        ["Dire “per me è uguale” quando non lo è", "Rimandare una conversazione scomoda", "Cambiare opinione secondo la compagnia", "Scusarti per gli errori altrui", "Confrontare venti opzioni", "Aspettare il momento perfetto"]],
  Sco: [["Chiudi un capitolo che sai già finito", "Chiedi ciò che vuoi davvero sapere", "Di’ a qualcuno che ti fidi", "Scopri come funziona qualcosa all’interno", "Passa una serata offline", "Perdona una piccola cosa"],
        ["Mettere alla prova le persone invece di chiedere", "Punire con il silenzio", "Frugare tra i vecchi messaggi", "Dare per scontato il peggio", "Tenere un segreto che ti pesa", "Conservare la rabbia fino a domani"]],
  Oph: [["Chiedi “come stai?” e aspetta la risposta", "Aggiusta una cosa in casa", "Leggi qualcosa fuori dal tuo campo", "Chiedi aiuto anche per te", "Dedica un’ora a qualcosa di inutile", "Controlla la fonte prima di condividere"],
        ["Dare consigli non richiesti", "Farti carico dei problemi altrui", "Infrangere una regola che ti protegge", "Ignorare la tua stanchezza", "Nascondere ciò che ti preoccupa", "Farti diagnosi su internet"]],
  Sgr: [["Torna a casa per un’altra strada", "Impara a dire ciao in una nuova lingua", "Esci dalla città per qualche ora", "Finisci il libro che stai leggendo", "Fai ridere qualcuno", "Guarda il prezzo di un biglietto, solo per curiosità"],
        ["Dire la verità nel modo più duro possibile", "Accettare ogni invito", "Arrivare tardi perché “c’è tempo”", "Scappare dalla parte noiosa", "Convincere chi non vuole", "Spendere i risparmi per un capriccio"]],
  Cap: [["Chiudi il portatile all’ora stabilita", "Festeggia qualcosa che hai finito", "Chiama qualcuno senza motivo", "Affida un compito a qualcun altro", "Rivedi il piano del prossimo mese", "Di’ cosa provi, anche in breve"],
        ["Misurare la giornata dal rendimento", "Rifiutare aiuto per orgoglio", "Lavorare con il mal di testa", "Vedere solo ciò che manca", "Rimandare il riposo a “quando sarà più tranquillo”", "Fare una battuta invece di rispondere"]],
  Aqr: [["Sostieni un’associazione o una causa locale", "Spegni le notifiche per un’ora", "Ascolta un’opinione che non condividi", "Prova uno strumento o un metodo nuovo", "Scrivi a un’amicizia che non senti da tempo", "Cambia un’abitudine per una settimana"],
        ["Opporti solo per principio", "Spiegare le emozioni come una teoria", "Sparire dalla chat di gruppo", "Scartare qualcosa solo perché è vecchio", "Dare per scontato che nessuno capirà", "Lasciare senza risposta chi si preoccupa"]],
  Psc: [["Scrivi il sogno appena ti svegli", "Disegna o suona qualcosa male e divertiti", "Metti un confine chiaro", "Passa del tempo vicino all’acqua", "Fai un piccolo favore a una persona sconosciuta", "Paga una bolletta prima della scadenza"],
        ["Dire sì quando pensi no", "Guardare un altro episodio invece di dormire", "Salvare chi non vuole essere salvato", "Sperare che il problema si risolva da solo", "Dimenticarti di mangiare perché ti diverti", "Prendere il silenzio altrui come colpa tua"]]
};
for (const s in A) { I18N.it.rd[s].do.push(...A[s][0]); I18N.it.rd[s].dont.push(...A[s][1]); } }

I18N.es = (() => {
const FEM = { Moon: 1, Venus: 1 };
const art = b => FEM[b] ? 'la' : 'el';
const ZOD_S = { Ari: 1, Tau: 1, Gem: 1, Cnc: 1, Leo: 1, Vir: 1, Lib: 1, Sco: 1, Oph: 1, Sgr: 1, Cap: 1, Aqr: 1, Psc: 1 };
return {
  t: {
    brand: 'Cielo real',
    lgOld: 'Signos tropicales, todos de 30°',
    lgReal: 'Constelaciones de la IAU, anchos reales',
    lgSun: 'La constelación del Sol',
    fDate: 'Fecha de nacimiento',
    fTime: 'Hora de nacimiento (local)',
    fUnk: 'No sé mi hora de nacimiento',
    fPlace: 'Lugar de nacimiento',
    fCust: 'Lugar no listado: introduce coordenadas',
    fLat: 'Latitud °N',
    fLon: 'Longitud °E',
    fTz: 'Zona horaria',
    fGo: 'Muéstrame mi cielo',
    tabSky: 'Carta',
    tabDome: 'Vista del cielo',
    tabRead: 'Lectura',
    tabToday: 'Hoy',
    tabMatch: 'Compatibilidad',
    tabLearn: 'Aprende',
    domeTitle: 'El cielo sobre ti',
    domeNote: 'Mirando justo hacia arriba: norte arriba, este a la izquierda. La línea discontinua es la eclíptica, el camino del Sol. La constelación de tu Sol aparece resaltada.',
    domeReset: 'Volver a la hora de nacimiento',
    sDay: 'De día: las estrellas estaban ahí, solo que el Sol las eclipsaba.',
    sTwi: 'Crepúsculo.',
    sNight: 'Noche.',
    sBirth: 'Al nacer',
    sAfter: x => `${x} después de nacer`,
    sBefore: x => `${x} antes de nacer`,
    sUp: 'Sobre el horizonte',
    dMood: x => `Hoy todo gira en torno a ${x}.`,
    dMood2: x => `Hoy todo avanza ${x}.`,
    dQuiet: 'Un cielo tranquilo para ti hoy: ningún aspecto cercano a tu Sol, tu Luna o tu ascendente.',
    dTransits: 'Tus tránsitos',
    dSkyNow: 'Dónde está todo',
    dToday: 'Hoy',
    dNote: 'Los tránsitos son los ángulos entre los planetas de hoy y tu carta natal.',
    mTitle: 'Compatibilidad según el cielo real',
    mName: 'Su nombre (opcional)',
    mGo: 'Comparar',
    mEmpty: 'Introduce los datos de nacimiento de alguien para comparar vuestros cielos.',
    mThem: 'La otra persona',
    mYou: 'Tú',
    mNone: 'Pocos vínculos cercanos entre vuestras cartas: mucho margen para sorprenderos.',
    mHow: 'Puntuación según los ángulos entre vuestros Soles, Lunas, Mercurios, Venus y Martes. Para entretenerse.',
    errCity: 'Elige un lugar de la lista.',
    cHead: c => `¿Dónde está ${c} esta noche?`,
    cFrom: 'Visto desde',
    cGeo: 'Usar mi ubicación',
    cGeoOk: 'Usando tu ubicación',
    cGeoErr: 'La ubicación no está disponible aquí. Elige una ciudad.',
    cAlt: 'Altura a lo largo de la noche',
    cBest: (tm, dir, h) => `Mejor hacia las ${tm}: mira hacia el ${dir}, ${h}.`,
    cHeight: a => { const n = Math.max(1, Math.round(a / 10)); return a >= 70 ? 'casi justo encima de ti' : `a unos ${n} ${n > 1 ? 'puños' : 'puño'} (${a}°) sobre el horizonte`; },
    cSet: x => `Se pone hacia las ${x}.`,
    cUpDusk: 'Ya está alta cuando oscurece.',
    cUpDawn: 'Sigue visible al amanecer.',
    cDark: (a, b) => `Cielo oscuro de ${a} a ${b}.`,
    cPartly: 'Parte de la figura queda bajo el horizonte.',
    cLow: 'Se queda baja, así que necesitas un horizonte despejado.',
    cTwi: 'Esta noche no llega a oscurecer del todo a esta latitud; las horas se refieren al crepúsculo.',
    cHide: c => `${c} se esconde esta noche.`,
    cNear: 'Está en el cielo de día, demasiado cerca del Sol para verla.',
    cMonths: m => `Se ve mejor en: ${m}.`,
    cNoNight: 'Aquí el Sol no se pone esta noche, así que no hay estrellas que ver.',
    cNever: 'Desde aquí nunca sube lo bastante para verla bien. Prueba más al sur, o en un planetario.',
    cLowAll: 'Aun así se queda baja, así que busca un horizonte despejado y abierto.',
    cMoonNear: (p, s) => `La Luna (iluminada al ${p} %) está a ${s}° y apagará las estrellas más débiles.`,
    cPlugT: '¿No la ves?',
    cPlug: c => `Nubes, luces de la ciudad o la estación equivocada: visita el planetario, el observatorio o la agrupación astronómica más cercana. Te enseñarán ${c} bajo la cúpula o por el telescopio, y les encanta esta pregunta.`,
    cL1: 'Planetarios cerca de mí',
    cL2: 'Observatorios cerca de mí',
    cL3: 'Agrupaciones astronómicas cerca de mí',
    dMoonT: 'La Luna de esta noche',
    dMoonNote: 'Dibujada tal como se ve desde tu lugar, con su inclinación.',
    dMoonLow: 'Desde aquí se queda bajo el horizonte ese día.',
    pTitle: 'Tu cumpleaños a lo largo de 7000 años',
    pSub: 'Misma fecha, misma estación. Desliza por el tiempo y mira cómo el Sol pasa por las constelaciones.',
    pM1: '500 a. C.',
    pM2: 'Hoy',
    pM3: '2600 d. C.',
    pSign: s => `Signo del horóscopo para esa fecha: ${s}.`,
    pN1: 'Por esta época los astrónomos babilonios estaban trazando los doce signos iguales.',
    pN3: 'Por esta época el equinoccio de marzo pasa de Piscis a Acuario.',
    pCal: 'Las fechas usan el calendario gregoriano proléptico, así que tu cumpleaños se queda en la misma estación.',
    stBtn: 'Compartir como historia',
    stShare: 'Compartir',
    stDl: 'Descargar',
    stClose: 'Cerrar',
    stNote: 'En el móvil: Compartir, luego elige Instagram e Historia. En el ordenador: descárgala y envíatela al móvil.',
    stOld: o => `No ${o}.`,
    stSame: 'El cielo está de acuerdo.',
    stCta: 'Descubre tu signo real en',
    stMatch: n => `Yo × ${n}`,
    tblTitle: 'Todo el cielo cuando naciste',
    thBody: 'Objeto',
    thOld: 'Signo tropical',
    thReal: 'Constelación',
    thSky: 'En tu cielo',
    tblNote: 'Constelación vista desde tu lugar de nacimiento, según los límites oficiales de la IAU.',
    plTitle: 'Tus planetas',
    copy: 'Copiar mi lectura',
    copied: 'Copiado.',
    copyFail: 'Aquí no se puede copiar.',
    calSub: 'Cuándo estuvo el Sol en cada constelación ese año, sobre el calendario de signos iguales. La línea roja es tu cumpleaños.',
    calTrop: 'Signos tropicales',
    calReal: 'Constelaciones',
    calSpan: 'ene → dic',
    whyTitle: 'El cielo detrás de los signos',
    howTitle: 'Cómo se calcula',
    foot: 'Para entretenerse. Las posiciones están calculadas; las lecturas son solo por diversión.',
    example: 'Carta de ejemplo:',
    noon: 'hora desconocida, se usa el mediodía',
    above: a => `visible, a ${a}°`,
    below: 'bajo el horizonte',
    offZ: 'fuera del zodiaco',
    cSun: 'Sol',
    cMoon: 'Luna',
    core: 'Tu esencia',
    moonL: 'Emocionalmente funcionas con',
    riseL: 'Primera impresión',
    riseNA: 'Añade tu hora de nacimiento para conocer tu constelación ascendente.',
    moonUnc: 'Sin hora de nacimiento, la Luna podría estar hasta ~7° de aquí.',
    phase: (n, p) => `${n}, iluminada al ${p} %.`,
    doT: 'Sí',
    dontT: 'No',
    styleGen: c => `como nadie más; nadie ha escrito nunca un horóscopo para ${c}`,
    calTitle: y => `El camino del Sol en ${y}`,
    days: n => `${n} d`,
    tz: (o, z) => `${z}, UTC${o} en esa fecha`,
    errDate: 'Introduce una fecha de nacimiento válida.',
    riseLbl: 'Ascendente',
    unkLbl: 'hora desconocida',
    hSame: o => `Qué suerte: el cielo está de acuerdo. El Sol estaba de verdad <span class="real">${o}</span>.`,
    hDiff: (o, r) => `Te dijeron <span class="old">${o}</span>. El Sol estaba <span class="real">${r}</span>.`,
    dHead: (d, m) => `${d}. La Luna está ${m}.`,
    dSun: (c, i, n) => `El Sol está ${c}, día ${i} de ${n}.`,
    dMoonHi: (tm, a, dn, c) => `En su punto más alto a las ${tm}, a ${a}° sobre el horizonte ${dn ? 'norte' : 'sur'}, ${c}.`,
    pHead: (dm, c, ts) => [`El ${dm} el Sol estaba ${c}.`, `El ${dm} el Sol está ${c}.`, `El ${dm} el Sol estará ${c}.`][ts],
    share: (r, m, a) => `Mi cielo real: Sol ${r}, Luna ${m}${a ? `, ascendente ${a}` : ''}.`,
    cRise: 'Ascendente',
    cRiseAt: x => `Sale hacia las ${x}.`,
    inC: (s, n) => ZOD_S[s] ? ['en', n] : ['en la constelación de', n],
    yBCE: n => `${n} a. C.`, yCE: y => `${y} d. C.`,
    langL: 'Idioma',
    fPlaceHint: 'Empieza a escribir un pueblo o ciudad…', fSearching: 'Buscando…', fNoRes: 'No se han encontrado lugares',
    errPlace: 'Elige un lugar de las sugerencias o introduce coordenadas.',
    tabEvents: 'Eventos del cielo',
    exBtn: 'Guardar imagen de la carta', exTitle: 'Mi cielo real de nacimiento',
    evPlT: 'Planetas esta noche', evPlSub: p => `Vistos desde ${p}. Las horas son para las horas oscuras de esta noche.`,
    evBest: (tm, dir, a) => `Mejor hacia las ${tm}, a ${a}° de altura hacia el ${dir}.`,
    evNot: 'No visible esta noche: demasiado cerca del Sol o bajo el horizonte.',
    evEve: 'Cielo de la tarde', evMorn: 'Cielo de la mañana', evAll: 'Visible casi toda la noche',
    evEye: 'A simple vista', evBino: 'Hacen falta prismáticos', evScope: 'Hace falta telescopio',
    evMag: m => `magnitud ${m}`, evFact: 'Otro dato', evDyk: '¿Sabías que…?',
    ecT: 'Eclipses', ecSub: 'Los próximos eclipses que podrás ver desde tu ubicación.',
    ecName: (body, kind) => `Eclipse ${body === 'sun' ? 'solar' : 'lunar'} ${{ partial: 'parcial', annular: 'anular', total: 'total', penumbral: 'penumbral' }[kind]}`,
    ecSol: (p, tm) => `Hasta el ${p} % del Sol cubierto, máximo a las ${tm}.`,
    ecLun: (tm, a) => `Máximo a las ${tm}, con la Luna a ${a}° sobre el horizonte.`,
    ecIn: d => d === 0 ? 'hoy' : d === 1 ? 'mañana' : `dentro de ${d} días`,
    ecWarn: 'No mires nunca al Sol sin gafas de eclipse homologadas, aunque esté casi todo cubierto.',
    ecNone: 'No hay eclipses visibles desde aquí en los próximos tres años.',
    ecBirthT: 'Tu eclipse de nacimiento',
    ecBirth: (name, date, d) => d === 0 ? `Hubo un eclipse el mismo día en que naciste: ${name.charAt(0).toLowerCase() + name.slice(1)}, ${date}.` : `El eclipse más cercano a tu nacimiento: ${name.charAt(0).toLowerCase() + name.slice(1)} del ${date}, ${Math.abs(d)} días ${d < 0 ? 'antes' : 'después'} de que nacieras.`,
    ecWhere: (lat, lon) => `Su trayectoria se centró cerca de ${lat}, ${lon}.`,
    enT: 'Encuentros cercanos', enSub: 'Cuando la Luna, el Sol o un planeta pasa junto a un tesoro del cielo profundo.',
    enBirthT: 'Cuando naciste', enNextT: 'En los próximos 60 días',
    enNone: 'Ningún encuentro cercano cuando naciste: el cielo guardó una distancia educada.', enNoneSoon: 'Nada pasa cerca en los próximos 60 días.',
    enOcc: (b, o) => `${b} oculta ${o}`, enNear: (b, o, d) => `${b} pasa a ${d}° de ${o}`, enTow: (b, o, d) => `${b} apunta hacia ${o}, a ${d}°`,
    enMeans: 'Para ti', enImg: 'Imagen', enChart: 'Carta celeste', enOn: d => `el ${d}`,
    pgLink: 'Guías de constelaciones', pgLinkSub: 'Fechas reales, datos y el horóscopo de las 13 constelaciones del camino del Sol.',
    pgTitle: n => `${n}: fechas reales del Sol, datos y horóscopo`,
    pgDesc: (n, a, b) => `El Sol está realmente en ${n} del ${a} al ${b}. Fechas reales según los límites de la IAU, mitos, estrellas, objetos de cielo profundo y un horóscopo recalculado.`,
    pgDates: y => `Cuándo está el Sol realmente aquí (${y})`, pgSign: 'Fechas del signo del horóscopo',
    pgNoSign: 'No aparece en el horóscopo: el zodiaco de doce signos se la salta.',
    pgWidth: (w, d) => `${w}° del camino del Sol, unos ${d} días.`, pgArea: a => `${a} grados cuadrados de cielo`,
    pgStars: 'Estrellas más brillantes', pgObjs: 'Merece la pena', pgMyth: 'La historia', pgFact: 'Un dato real',
    pgHoro: 'El horóscopo', pgSunL: 'Sol aquí', pgMoonL: 'Luna aquí', pgRiseL: 'Ascendente aquí', pgStyle: 'Los planetas aquí actúan',
    pgCta: 'Descubre tu signo real', pgOthers: 'Las otras constelaciones', pgHome: 'Calculadora',
    stWas: 'El Sol estaba',
    card: ['N', 'E', 'S', 'O'],
    mapQ: ['planetario', 'observatorio astronómico', 'agrupación astronómica'],
    mLabel: (a, b, pa, pb, name) => `Tu ${a} y ${art(pb)} ${b} ${name ? 'de ' + name : 'de la otra persona'}`
  },
  con: {
    Ari: { n: 'Aries', ess: 'empezar cosas y terminar más o menos el 40 %', moon: 'el impulso, y una opinión fuerte sobre ese impulso', rise: 'ya con un pie fuera de la puerta', fact: 'Pequeña y débil. El zodiaco «empieza» aquí porque hace unos 2000 años el equinoccio de marzo estaba en Aries. Desde entonces se ha desplazado a Piscis.', myth: 'El carnero del vellocino de oro que llevó a Frixo a salvo a través del mar. Su vellón se convirtió en el premio que Jasón y los argonautas zarparon a buscar.' },
    Tau: { n: 'Tauro', ess: 'paciencia, comodidad y algo de picar en cada bolso', moon: 'la rutina, las mantas suaves y que nadie te meta prisa', rise: 'tranquilo, sólido, quizá inamovible', fact: 'Hogar de los cúmulos de las Pléyades y las Híades y de la gigante roja Aldebarán, el ojo del Toro.', myth: 'Zeus disfrazado de toro blanco lleva a la princesa Europa a través del mar hasta Creta. En el cielo solo está dibujada la mitad delantera del toro.' },
    Gem: { n: 'Géminis', ess: 'siempre dos pestañas abiertas en la cabeza', moon: 'la conversación; el silencio te pone nervioso', rise: 'hablas rápido y cambias de tema aún más rápido', fact: 'Cástor y Pólux marcan las cabezas de los gemelos. Plutón se descubrió aquí en 1930.', myth: 'Los gemelos Cástor y Pólux. Cuando murió el mortal Cástor, el inmortal Pólux pidió compartir con él su inmortalidad, y así los hermanos se turnan entre el inframundo y el Olimpo.' },
    Cnc: { n: 'Cáncer', ess: 'protector en silencio, nostálgico en voz alta', moon: 'el hogar, los recuerdos y el grupo de la familia', rise: 'blando, pero con caparazón', fact: 'La constelación zodiacal más débil. Su joya es el cúmulo del Pesebre, M44, visible a simple vista.', myth: 'El cangrejo que Hera envió para distraer a Heracles mientras luchaba contra la Hidra. Él lo aplastó, y Hera lo colocó entre las estrellas por su lealtad.' },
    Leo: { n: 'Leo', ess: 'calidez con foco incluido', moon: 'que te aprecien, y en voz alta', rise: 'entras en una sala y la sala lo nota', fact: 'Régulo está casi exactamente sobre la eclíptica, así que la Luna pasa a menudo por delante.', myth: 'El león de Nemea, cuya piel no atravesaba ningún arma. Heracles lo estranguló en su primer trabajo y desde entonces vistió su piel como armadura.' },
    Vir: { n: 'Virgo', ess: 'un gran trozo de cielo y una lista de tareas aún mayor', moon: 'el orden; un escritorio ordenado es tu lenguaje del amor', rise: 'serena, observadora, ya ha visto la errata', fact: 'La constelación zodiacal más grande: el Sol pasa aquí unos 45 días. Detrás de Espiga está el cúmulo de galaxias de Virgo.', myth: 'Una diosa de la cosecha, a menudo Astrea o Perséfone, con una espiga de trigo en la mano. El nombre de su estrella más brillante, Spica, significa justo eso: espiga.' },
    Lib: { n: 'Libra', ess: 'equilibrio, tras sopesarlo tres días laborables', moon: 'la armonía; el conflicto te gasta la batería', rise: 'encantadora, diplomática, difícil de leer', fact: 'Sus estrellas fueron antes las pinzas del Escorpión: Zubenelgenubi significa «la pinza del sur».', myth: 'La única figura del zodiaco que es un objeto y no una criatura: la balanza de la justicia, sostenida por Astrea al lado, en Virgo. Sus estrellas fueron antes las pinzas del Escorpión.' },
    Sco: { n: 'Escorpio', ess: 'intensidad en formato compacto', moon: 'profundidad o nada', rise: 'una superficie en calma sobre un lago muy profundo', fact: 'El Sol la cruza en una semana más o menos. Su corazón es Antares, una supergigante roja cientos de veces más ancha que el Sol.', myth: 'El escorpión que mató al gran cazador Orión. Los dioses los pusieron en lados opuestos del cielo, así que Orión se pone cuando Escorpio sale.' },
    Oph: { n: 'Ofiuco', ess: 'energía de sanador, aire de rebelde; siempre fuiste el invitado número 13', moon: 'arreglar cosas, y personas, lo pidan o no', rise: 'misterioso; nadie te encuentra en su app de horóscopos', fact: 'El Portador de la Serpiente, ligado al sanador Asclepio. Aquí están la supernova de Kepler de 1604 y la estrella de Barnard.', myth: 'Asclepio, un sanador tan hábil que podía devolver la vida a los muertos. Zeus lo fulminó para que los mortales siguieran siendo mortales, y luego lo puso en el cielo sujetando una serpiente, aún hoy símbolo de la medicina.' },
    Sgr: { n: 'Sagitario', ess: 'apuntar al centro de la galaxia, literalmente', moon: 'la libertad y un billete de avión', rise: 'optimista, ruidoso, ya planeando el próximo viaje', fact: 'El Arquero apunta hacia el centro de la Vía Láctea y Sgr A*, el agujero negro fotografiado por el EHT en 2022.', myth: 'Un centauro arquero, a menudo Croto, el inventor del tiro con arco, que apunta al corazón del Escorpión. Para los astrónomos, su flecha señala el centro de nuestra galaxia.' },
    Cap: { n: 'Capricornio', ess: 'subir despacio, con constancia y buen calzado', moon: 'las metas; los sentimientos están agendados para el jueves', rise: 'serio al principio, divertido cuando te conocen', fact: 'Una cabra marina heredada de la tradición celeste babilónica, y la segunda constelación zodiacal más débil después de Cáncer.', myth: 'Una cabra marina, mitad cabra y mitad pez, heredada de la tradición babilónica. Los griegos contaban que Pan saltó al Nilo y se volvió medio pez para escapar del monstruo Tifón.' },
    Aqr: { n: 'Acuario', ess: 'ideas originales, entregadas un poco antes de tiempo', moon: 'la independencia; quieres a la humanidad, con la gente cuesta más', rise: 'amable, un poco extraterrestre', fact: 'Contiene la nebulosa de la Hélice, una de las nebulosas planetarias más cercanas. La «Era de Acuario» empieza cuando el equinoccio llegue aquí, hacia el año 2600.', myth: 'Ganímedes, el joven troyano al que Zeus llevó al Olimpo para servir la bebida a los dioses. En el cielo inclina un cántaro de agua que fluye hacia el Pez Austral.' },
    Psc: { n: 'Piscis', ess: 'soñar en acuarela; el equinoccio vive aquí ahora', moon: 'la intuición, la música y las duchas largas', rise: 'suave, esquivo, un poco en otra parte', fact: 'El punto del equinoccio de marzo, donde empieza el «signo de Aries», está hoy en realidad en Piscis.', myth: 'Afrodita y su hijo Eros se convirtieron en peces y se ataron con una cuerda para no perderse mientras huían de Tifón.' }
  },
  cn: { Cet: 'Ballena', Ori: 'Orión', Sex: 'Sextante', Aur: 'Auriga', Peg: 'Pegaso', Sct: 'Escudo', Crv: 'Cuervo', Crt: 'Copa', Hya: 'Hidra', Ser: 'Serpiente', Her: 'Hércules', Boo: 'Boyero', CMi: 'Can Menor', Aql: 'Águila', Eri: 'Erídano', Mon: 'Unicornio', PsA: 'Pez Austral', Lup: 'Lobo', CrA: 'Corona Austral', Com: 'Cabellera de Berenice', LMi: 'León Menor', Lyn: 'Lince', Tri: 'Triángulo', And: 'Andrómeda', Per: 'Perseo', Cen: 'Centauro', Mic: 'Microscopio', Sge: 'Flecha', Equ: 'Caballo Menor', Del: 'Delfín', Vul: 'Zorra', CrB: 'Corona Boreal', Lyr: 'Lira', Cyg: 'Cisne', Lac: 'Lagarto' },
  pl: { Sun: ['Sol', 'esencia'], Moon: ['Luna', 'emociones'], Mercury: ['Mercurio', 'mente'], Venus: ['Venus', 'amor'], Mars: ['Marte', 'empuje'], Jupiter: ['Júpiter', 'suerte'], Saturn: ['Saturno', 'disciplina'], Uranus: ['Urano', 'rebeldía'], Neptune: ['Neptuno', 'sueños'], Pluto: ['Plutón', 'transformación'] },
  rd: {
    Ari: { st: ['de cabeza, antes de que nadie termine de pensar', 'como la primera ficha del dominó', 'a todo volumen, sin calentar'], do: ['Empieza eso', 'Sube las escaleras de dos en dos'], dont: ['Enviar el mensaje enfadado', 'Dejar doce proyectos al 40 %'] },
    Tau: { st: ['despacio, a fondo y con algo de picar', 'con la paciencia de un glaciar', 'solo con el estómago lleno'], do: ['Compra el aceite bueno', 'Date una comida larga'], dont: ['Dejar que te metan prisa', 'Saltarte el postre'] },
    Gem: { st: ['en dos direcciones a la vez', 'con comentarios en directo', 'por tres grupos de chat a la vez'], do: ['Contesta los mensajes', 'Aprende un dato raro'], dont: ['Abrir la pestaña 47', 'Terminar las frases de los demás'] },
    Cnc: { st: ['desde dentro de un caparazón muy acogedor', 'como si fuera una receta familiar', 'con una memoria muy larga'], do: ['Llama a tu madre', 'Haz sopa'], dont: ['Releer mensajes viejos a las 2 de la madrugada', 'Esconderte en el caparazón toda la semana'] },
    Leo: { st: ['en voz alta, con calidez y con público', 'como si hubiera una cámara grabando', 'con un gran corazón de oro'], do: ['Ponte lo que brilla', 'Haz un cumplido en voz alta'], dont: ['Esperar los aplausos', 'Acaparar la música'] },
    Vir: { st: ['con una lista y una lista de repuesto', 'con precisión por colores', 'después de leer el manual, dos veces'], do: ['Ordena un cajón', 'Haz la hoja de cálculo'], dont: ['Corregir las erratas ajenas', 'Replanificar el plan'] },
    Lib: { st: ['tras sopesar ambos lados, dos veces', 'con modales impecables', 'solo cuando todo está estéticamente alineado'], do: ['Elige tú el restaurante', 'Compra flores'], dont: ['Pedir opinión a cinco personas', 'Decir que sí solo para no discutir'] },
    Sco: { st: ['con intensidad, en una ventana de tiempo muy corta', 'con cara de póquer', 'todo o nada'], do: ['Di lo sincero', 'Profundiza en un solo tema'], dont: ['Llevar la cuenta', 'Mirar el perfil de tu ex'] },
    Oph: { st: ['sin guion, como el invitado número 13 que trajo el mejor regalo', 'con manos de sanador y el timing de un rebelde', 'con calma, como un encantador de serpientes'], do: ['Ayuda a alguien que no lo ha pedido', 'Rompe una regla pequeña'], dont: ['Explicar tu signo en cada fiesta', 'Intentar arreglar a todo el mundo'] },
    Sgr: { st: ['apuntando lejos, a menudo al centro de la galaxia', 'con la mochila siempre medio hecha', 'con optimismo y flechas de sobra'], do: ['Reserva el viaje', 'Busca la Vía Láctea esta noche'], dont: ['Prometer lo que no puedes cumplir', 'Narrar todo el itinerario'] },
    Cap: { st: ['paso a paso, cuesta arriba, sin saltarte el día de pierna', 'como una inversión a largo plazo', 'con un plan a cinco años'], do: ['Haz primero la tarea aburrida', 'Cómprate buen calzado'], dont: ['Agendar tus sentimientos', 'Contestar correos de trabajo el domingo'] },
    Aqr: { st: ['de maneras que la gente entenderá dentro de unos diez años', 'en tu propia frecuencia', 'por el bien de la humanidad, casi siempre'], do: ['Comparte la idea rara', 'Apúntate a un club'], dont: ['Explicarlo como si los demás fueran atrasados', 'Desaparecer una semana'] },
    Psc: { st: ['en acuarela, siguiendo la corriente', 'a sentimiento, no con mapa', 'como una canción que no puedes dejar de tararear'], do: ['Escucha un álbum de principio a fin', 'Ve a nadar'], dont: ['Ignorar el despertador', 'Absorber el humor de todo el mundo'] }
  },
  os: { Cet: 'como una ballena: rara vez, pero a lo grande', Ori: 'como un cazador con una postura impecable', Sex: 'con precisión, instrumentos de medida en mano', Aur: 'desde el asiento del conductor', Peg: 'con alas, a veces pasándote de largo', Sct: 'detrás de un escudo muy bueno', Crv: 'con astucia, como un cuervo con un plan', Crt: 'desde una copa siempre medio llena', Hya: 'con insistencia; cortas un problema y salen dos', Ser: 'con suavidad, rodeando cada obstáculo', Her: 'como si fuera uno de doce trabajos', Aql: 'desde mucha altura', Boo: 'con constancia, empujándolo todo hacia la meta', CMi: 'con lealtad, como un perrito' },
  lead: { Mercury: 'Piensas y hablas', Venus: 'Amas', Mars: 'Vas a por lo que quieres,', Jupiter: 'Creces', Saturn: 'Cargas con las responsabilidades', Uranus: 'Rompes las reglas', Neptune: 'Sueñas despierto', Pluto: 'Te reinventas' },
  gen: { do: 'Mira hacia arriba esta noche', dont: 'Olvidarte de mirar hacia arriba' },
  phases: ['Luna nueva', 'Luna creciente', 'Cuarto creciente', 'Gibosa creciente', 'Luna llena', 'Gibosa menguante', 'Cuarto menguante', 'Luna menguante'],
  why: [['Precesión', 'Los signos se cuentan desde el equinoccio de marzo, una convención fijada hace unos dos mil años, cuando el Sol del equinoccio estaba en Aries. El eje de la Tierra se tambalea como una peonza que pierde velocidad, una vuelta completa cada ~25 800 años, y eso ha llevado el equinoccio unos 30° a lo largo del zodiaco, hasta Piscis. Los signos se movieron con el equinoccio; las estrellas se quedaron donde estaban.'], ['Constelaciones desiguales', 'En 1930 la Unión Astronómica Internacional adoptó unos límites oficiales, trazados por Eugène Delporte, que dividen el cielo en 88 regiones. A lo largo del camino del Sol varían mucho: Virgo abarca unos 44° de eclíptica; Escorpio, menos de 7°. El Sol se queda unos 45 días en Virgo y cruza Escorpio en una semana más o menos.'], ['Ofiuco', 'Entre Escorpio y Sagitario, el camino del Sol cruza Ofiuco, el Portador de la Serpiente, durante unos 18 días, más o menos del 30 de noviembre al 18 de diciembre. El zodiaco de doce signos, heredado de la astronomía babilónica, necesitaba doce pasos iguales de 30° para cuadrar con los meses, así que un decimotercero nunca encajó.'], ['Fuera de la franja', 'La órbita de la Luna está inclinada unos 5° respecto a la eclíptica, y la de Plutón unos 17°, así que la Luna pasa a menudo por Orión y la Ballena, y Plutón se aleja mucho más. El mapa del cielo los marca con «fuera del zodiaco».']],
  how: ['Las posiciones salen de Astronomy Engine (Don Cross), una biblioteca de código abierto contrastada con NOVAS y las efemérides del JPL hasta alrededor de un minuto de arco. Todo se ejecuta en tu navegador; nada de lo que introduces sale de esta página.', 'Para cada objeto, la app toma su posición aparente vista desde tu lugar de nacimiento en ese instante y busca la constelación oficial con el método de Roman (1987): la posición se precesa a la época B1875, la época en que los límites de Delporte se trazan como líneas de ascensión recta y declinación constantes.', '«Según la astrología» usa el zodiaco tropical convencional: la longitud eclíptica geocéntrica de la fecha, dividida en doce signos de 30° desde el equinoccio. La constelación ascendente es la constelación del punto de la eclíptica en el horizonte este, la contrapartida astronómica del ascendente astrológico. La hora de nacimiento se convierte a UTC con la base de datos histórica de zonas horarias de tu navegador, horario de verano incluido.'],
  dom: { Sun: 'la atención y la energía', Moon: 'el ánimo y el instinto', Mercury: 'los mensajes, los planes y las conversaciones', Venus: 'el amor, el gusto y el dinero', Mars: 'el empuje y el carácter', Jupiter: 'la suerte y el crecimiento', Saturn: 'las obligaciones y los límites' },
  aspn: ['en conjunción con', 'en sextil con', 'en cuadratura con', 'en trígono con', 'en oposición a'],
  aspv: [d => `En el foco: ${d}.`, d => `Una pequeña oportunidad: ${d}. Aprovéchala.`, d => `Fricción: ${d}. Respira antes de contestar.`, d => `Todo fluye: ${d}.`, d => `Tirones en dos direcciones: ${d}. Busca el término medio.`],
  nat: { Sun: 'tu Sol', Moon: 'tu Luna', Asc: 'tu ascendente' },
  pdom: { SunSun: 'identidad', MoonMoon: 'ritmo emocional', SunMoon: 'cuidado y consuelo', MoonSun: 'cuidado y consuelo', VenusMars: 'química', MarsVenus: 'química', VenusVenus: 'gustos y cariño', MercuryMercury: 'cómo habláis' },
  pvibe: ['fusión, misma longitud de onda', 'una chispa amistosa', 'fricción que lo mantiene interesante', 'fluye con facilidad', 'los opuestos se atraen'],
  verd: ['Escrito en las estrellas (las de verdad).', 'Señal fuerte, muy poco ruido.', 'Interesante. Seguid con curiosidad.', 'Opuestos, con deberes.'],
  dir8: ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'],
  facts: {
    Mercury: ['Un año en Mercurio dura 88 días terrestres, pero un día de amanecer a amanecer dura 176.', 'La temperatura va de unos 430 °C de día a −180 °C de noche.', 'No tiene lunas y casi no tiene atmósfera.', 'Su núcleo de hierro llega a cerca del 85 % del radio del planeta.', 'Es el planeta más cercano al Sol, pero no el más caliente: ese es Venus.', 'En cráteres cerca de sus polos, donde nunca da el Sol, hay hielo de agua.', 'El lento giro de su órbita fue una de las primeras confirmaciones de la relatividad general de Einstein.', 'Es algo más grande que nuestra Luna y más pequeño que Ganímedes, la luna de Júpiter.', 'Nunca se aleja más de unos 28° del Sol, así que búscalo bajo en el crepúsculo.', 'La sonda MESSENGER de la NASA lo orbitó de 2011 a 2015; BepiColombo, de la ESA y la JAXA, es el próximo visitante.'],
    Venus: ['Un día en Venus (243 días terrestres) dura más que su año (225 días).', 'Gira al revés, así que allí el Sol sale por el oeste.', 'Su superficie está a unos 465 °C, suficiente para fundir el plomo.', 'La presión en la superficie es unas 92 veces la de la Tierra, como estar a 900 m bajo el mar.', 'Sus nubes están hechas de gotitas de ácido sulfúrico.', 'Después de la Luna, es el objeto natural más brillante del cielo nocturno.', 'Es casi gemelo de la Tierra en tamaño: el 95 % de nuestro diámetro.', 'Tiene fases como la Luna; las observaciones de Galileo respaldaron el modelo heliocéntrico.', 'La sonda soviética Venera 13 aguantó 127 minutos en su superficie en 1982.', 'No tiene lunas ni campo magnético global.'],
    Mars: ['El Olympus Mons mide unos 22 km de altura, unas dos veces y media el Everest.', 'El cañón Valles Marineris mide unos 4000 km de largo.', 'Su color rojo viene del óxido de hierro, es decir, del óxido del polvo.', 'Un día marciano dura unas 24 horas y 40 minutos.', 'Sus dos pequeñas lunas, Fobos y Deimos, podrían ser asteroides capturados o restos de un impacto.', 'Fobos se acerca poco a poco en espiral y se romperá dentro de decenas de millones de años.', 'Las tormentas de polvo pueden cubrir todo el planeta durante semanas.', 'Su gravedad es alrededor del 38 % de la terrestre.', 'Hay hielo de agua en sus casquetes polares y bajo la superficie.', 'Cada 26 meses la Tierra adelanta a Marte y este brilla al máximo.'],
    Jupiter: ['Tiene más del doble de masa que todos los demás planetas juntos.', 'La Gran Mancha Roja es una tormenta más ancha que la Tierra, observada al menos desde la década de 1830.', 'Un día dura menos de 10 horas, el más corto de todos los planetas.', 'Galileo descubrió sus cuatro lunas más grandes en 1610.', 'Ganímedes es la luna más grande del sistema solar, mayor que Mercurio.', 'Ío es el mundo con más actividad volcánica que se conoce.', 'Europa esconde un océano salado bajo su corteza de hielo.', 'Tiene anillos débiles, descubiertos por la Voyager 1 en 1979.', 'Su campo magnético es el más fuerte de todos los planetas.', 'La luz del Sol tarda unos 43 minutos en llegar hasta él.'],
    Saturn: ['Es menos denso que el agua: flotaría en una bañera lo bastante grande.', 'Sus anillos abarcan más de 270 000 km, pero en su mayoría solo tienen unos 10 m de grosor.', 'Los anillos están hechos sobre todo de hielo de agua.', 'Una corriente en chorro con forma de hexágono rodea su polo norte.', 'Su luna Titán tiene una atmósfera densa y lagos de metano líquido.', 'Su luna Encélado lanza agua al espacio desde un océano oculto.', 'Tiene más lunas conocidas que cualquier otro planeta.', 'Los vientos cerca de su ecuador alcanzan unos 1800 km/h.', 'Galileo vio los anillos en 1610, pero creyó que eran «orejas»; Huygens los explicó décadas después.', 'Cada 13 a 15 años los anillos se nos presentan de canto y casi desaparecen.'],
    Uranus: ['Está inclinado 98°, así que rueda alrededor del Sol.', 'Cada polo tiene unos 42 años de luz y luego 42 años de oscuridad.', 'Fue el primer planeta descubierto con telescopio, por William Herschel en 1781.', 'Herschel quería llamarlo «Estrella de Jorge», por el rey Jorge III.', 'Su color verdeazulado se debe al metano, que absorbe la luz roja.', 'Tiene la atmósfera planetaria más fría, hasta unos −224 °C.', 'Sus lunas llevan nombres de personajes de Shakespeare y Alexander Pope.', 'Sus 13 anillos conocidos se descubrieron en 1977, cuando taparon la luz de una estrella.', 'Solo una nave lo ha visitado: la Voyager 2, en 1986.', 'Con una magnitud de unos 5,7, se ve a simple vista justo en cielos muy oscuros.'],
    Neptune: ['Se encontró primero con matemáticas: lo predijo Le Verrier y lo avistó Galle en 1846.', 'Galileo probablemente lo vio en 1612 y lo anotó como una estrella.', 'Tiene los vientos más rápidos del sistema solar, de más de 2000 km/h.', 'Un año neptuniano dura unos 165 años terrestres.', 'Su luna más grande, Tritón, orbita al revés y probablemente fue capturada del cinturón de Kuiper.', 'Tritón tiene géiseres de nitrógeno.', 'Solo la Voyager 2 lo ha visitado, en 1989.', 'Emite unas 2,6 veces más energía de la que recibe del Sol.', 'La luz del Sol tarda unas cuatro horas en llegar hasta él.', 'Es demasiado débil para verlo a simple vista; necesitas prismáticos o un telescopio.']
  },
  dso: {
    pleiades: { n: 'Las Pléyades (M45)', ty: 'Cúmulo abierto · 444 años luz', f: ['Uno de los cúmulos estelares más cercanos, nacido hace unos 100 millones de años.', 'Casi todo el mundo ve seis estrellas; con cielo oscuro se ven más de una docena. En Japón se llama Subaru.'], hs: 'Atraes a la gente: un planeta aquí ilumina tu círculo social y tu don para reunir a los demás.' },
    hyades: { n: 'Las Híades y Aldebarán', ty: 'Cúmulo abierto · 153 años luz', f: ['El cúmulo abierto más cercano a la Tierra; forma la V de la cara del Toro.', 'Aldebarán no forma parte de él: está delante, a menos de la mitad de distancia.'], hs: 'Perteneces a tu grupo y aun así destacas.' },
    crab: { n: 'Nebulosa del Cangrejo (M1)', ty: 'Remanente de supernova · 6500 años luz', f: ['Los restos de una estrella cuya explosión registraron astrónomos chinos en 1054.', 'En su centro, un púlsar gira 30 veces por segundo.'], hs: 'Transformación tras una gran explosión: te reconstruyes más rápido y con más brillo de lo que nadie espera.' },
    m35: { n: 'M35', ty: 'Cúmulo abierto · 2800 años luz', f: ['Un rico cúmulo de cientos de estrellas a los pies de Géminis.', 'En el mismo campo del telescopio está NGC 2158, un cúmulo mucho más viejo y lejano.'], hs: 'Ves el detalle y el panorama completo de un solo vistazo.' },
    beehive: { n: 'Cúmulo del Pesebre (M44)', ty: 'Cúmulo abierto · 577 años luz', f: ['A simple vista es una mancha neblinosa; el telescopio de Galileo la separó en unas 40 estrellas.', 'Se han encontrado planetas alrededor de varias de sus estrellas.'], hs: 'Laborioso, productivo, dulce: un planeta aquí convierte tu energía en trabajo en equipo.' },
    regulus: { n: 'Régulo', ty: 'Estrella · 79 años luz', f: ['El «pequeño rey» gira tan rápido que se ensancha en el ecuador.', 'Está casi sobre la eclíptica, así que la Luna y los planetas pasan a menudo cerca.'], hs: 'Un toque real: liderar te sale natural cuando esta estrella se enciende.' },
    leo1: { n: 'Grupo Leo I (M95, M96, M105)', ty: 'Grupo de galaxias · 35 millones de años luz', f: ['Tres galaxias brillantes a pocos grados unas de otras, bajo el vientre del León.', 'Un anillo gigante de hidrógeno, el Anillo de Leo, rodea parte del grupo.'], hs: 'La unión hace la fuerza: tus mejores ideas crecen cuando las compartes con un grupo pequeño y de confianza.' },
    leotrio: { n: 'Triplete de Leo', ty: 'Galaxias en interacción · 35 millones de años luz', f: ['M65, M66 y NGC 3628 tiran unas de otras con su gravedad.', 'NGC 3628, la «galaxia Hamburguesa», arrastra una cola de marea arrancada en el encuentro.'], hs: 'Te crecen las alas con amistades animadas y un poco de rivalidad sana.' },
    virgo: { n: 'Cúmulo de Virgo y M87', ty: 'Cúmulo de galaxias · 54 millones de años luz', f: ['Más de mil galaxias, el corazón de nuestro Supercúmulo Local.', 'El agujero negro de M87 fue el primero fotografiado, por el Event Horizon Telescope en 2019.'], hs: 'Miras a fondo: intuyes la estructura mayor detrás del caos cotidiano.' },
    sombrero: { n: 'Galaxia del Sombrero (M104)', ty: 'Galaxia espiral · 30 millones de años luz', f: ['Vista casi de canto, su franja de polvo parece el ala de un sombrero.', 'Su agujero negro central pesa unos mil millones de soles.'], hs: 'Estilo con sustancia: una superficie serena y elegante que esconde verdadera profundidad.' },
    spica: { n: 'Espiga (Spica)', ty: 'Estrella doble · 250 años luz', f: ['Dos estrellas calientes giran una alrededor de la otra cada cuatro días, tan juntas que ambas tienen forma de huevo.', 'Hiparco descubrió la precesión en parte comparando la posición de Spica con registros más antiguos.'], hs: 'Tiempo de cosecha: el esfuerzo que sembraste está listo para dar fruto.' },
    antares: { n: 'Antares y las nubes de Rho Ophiuchi', ty: 'Supergigante roja · 550 años luz', f: ['Puesta en el lugar del Sol, Antares se tragaría la órbita de Marte.', 'A su lado, las nubes de Rho Ophiuchi son una de las guarderías de estrellas más cercanas, a unos 400 años luz.'], hs: 'Gran corazón, grandes emociones: la intensidad se convierte en tu combustible y no en tu tormenta.' },
    lagoon: { n: 'Nebulosa de la Laguna (M8)', ty: 'Nebulosa de formación estelar · unos 5000 años luz', f: ['Una nube brillante de hidrógeno donde están naciendo estrellas ahora mismo.', 'Desde lugares oscuros se ve a simple vista como una tenue mancha gris.'], hs: 'Incubación creativa: algo nuevo se está formando; dale espacio antes de enseñarlo.' },
    trifid: { n: 'Nebulosa Trífida (M20)', ty: 'Nebulosa · unos 5000 años luz', f: ['Tres tipos de nebulosa en una: de emisión, de reflexión y oscura.', 'Franjas oscuras de polvo la dividen en tres lóbulos, de ahí el nombre.'], hs: 'Tienes muchas caras: ardiente, suave y misterioso en el mismo día.' },
    gc: { n: 'Centro galáctico (Sgr A*)', ty: 'Agujero negro supermasivo · 26 000 años luz', f: ['Un agujero negro de unos cuatro millones de soles ocupa el centro de la Vía Láctea.', 'Las estrellas que lo orbitan revelaron su masa, un trabajo que ganó el Nobel de Física de 2020.'], hs: 'Gravedad: la gente orbita a tu alrededor; usa esa atracción con cabeza.' },
    m22: { n: 'M22', ty: 'Cúmulo globular · 10 600 años luz', f: ['Uno de los primeros cúmulos globulares descubiertos, en 1665.', 'Incluso contiene una nebulosa planetaria, una rareza en un cúmulo globular.'], hs: 'Sabiduría antigua: pregúntale a alguien mayor; su respuesta será mejor de lo que esperas.' },
    saturnneb: { n: 'Nebulosa de Saturno (NGC 7009)', ty: 'Nebulosa planetaria', f: ['La envoltura brillante de una estrella parecida al Sol que se muere, llamada así por su forma de anillo.', 'William Herschel la descubrió en 1782.'], hs: 'Finales elegantes: soltar algo viejo deja sitio para tu próximo capítulo.' },
    helix: { n: 'Nebulosa de la Hélice (NGC 7293)', ty: 'Nebulosa planetaria · 700 años luz', f: ['Una de las nebulosas planetarias más cercanas, apodada el «Ojo de Dios».', 'Su anillo principal mide unos dos años luz.'], hs: 'Que te vean: alguien te presta más atención de la que crees.' },
    phantom: { n: 'Galaxia Fantasma (M74)', ty: 'Galaxia espiral · 32 millones de años luz', f: ['Una espiral de «gran diseño» vista casi perfectamente de frente.', 'Es famosa por lo débil que es para su tamaño, de ahí el nombre.'], hs: 'Presencia discreta: tu influencia funciona mejor entre bastidores.' }
  }
};
})();

Object.assign(I18N.es.t, {
  cRise: 'Ascendente real', riseLbl: 'Ascendente', riseSub: 'constelación naciente',
  riseExp: 'La constelación que, en el camino del Sol, salía por el horizonte este en el momento de tu nacimiento: la versión real del ascendente astrológico.',
  fRemember: 'Recordar mis datos en este dispositivo', fNew: 'Nueva carta',
  fCoordHint: 'Usa grados decimales. Norte y este son positivos; sur y oeste, negativos. Ejemplo: Đakovo 45.31, 18.41 · Nueva York 40.71, −74.01. Puedes pegar ambos números en la primera casilla.',
  tabEvents: 'El cielo esta noche', genT: 'Los planetas de tu generación', genSub: 'Estos planetas se mueven despacio, así que compartes su posición con casi todas las personas nacidas en el mismo periodo.', exT1: 'Signo tropical (horóscopo clásico)', exD1: 'Doce partes iguales de 30°, contadas desde el equinoccio de marzo. Un calendario, no el cielo.',
  exT2: 'Constelación (horóscopo real)', lgOld: 'Signos tropicales, todos de 30° (horóscopo clásico)', lgReal: 'Constelaciones de la IAU, anchos reales (horóscopo real)', domePlay: '▶ Mover el cielo', domePause: '❚❚ Pausa', exD2: 'Las estrellas reales detrás del Sol: trece regiones de distinto ancho, con los límites oficiales de la IAU.',
  readT: 'Cómo leer la carta',
  readL: ['Anillo exterior: los 12 signos tropicales, cada uno de 30° exactos.', 'Anillo interior: las 13 constelaciones reales, cada una tan ancha como es en realidad.', 'Sector coloreado: la constelación en la que estaba el Sol cuando naciste.', 'Mitad inferior sombreada: el cielo bajo el horizonte cuando naciste. El punto naranja a la izquierda es el este, por donde salía tu ascendente real. Ambos aparecen solo si introduces la hora de nacimiento.', 'Círculos: el Sol, la Luna y los planetas en sus posiciones reales. Toca o pasa el ratón para ver detalles. En el centro está el año.']
});
I18N.es.hz = {
  rel: (mi, s) => {
    const n = ['', 'una constelación', 'dos constelaciones', 'tres constelaciones', 'cuatro constelaciones', 'cinco constelaciones'];
    if (s === 0) return `Hoy la Luna está ${mi}, la misma constelación en la que estaba tu Sol.`;
    if (s === 6 || s === 7) return `Hoy la Luna está ${mi}, al otro lado del cielo respecto a tu Sol.`;
    return s < 6 ? `Hoy la Luna está ${mi}, ${n[s]} por delante de tu Sol.` : `Hoy la Luna está ${mi}, ${n[13 - s]} por detrás de tu Sol.`;
  },
  lead: (P, k, np, short) => {
    const x = { Sun: 'tu Sol', Moon: 'tu Luna', Asc: 'tu ascendente' }[np];
    return [`${P} pasa sobre ${x}`, `${P} da un suave impulso a ${x}`, `${P} crea tensión con ${x}`, `${P} trabaja en armonía con ${x}`, `${P} está frente a ${x}`][k] + (short ? '' : '.');
  },
  aspName: ['conjunción', 'sextil', 'cuadratura', 'trígono', 'oposición'],
  zone: [
    ['La energía está de tu parte; hoy se trata de ti y de tus planes.', 'Hoy te reconoces más que de costumbre, así que muéstralo.', 'El momento justo para ponerte en primer lugar.', 'Los nuevos comienzos tienen hoy una fuerza especial.', 'Hoy tu presencia se nota.'],
    ['El foco está en el dinero, las cosas y la comodidad.', 'El momento justo para ordenar tus finanzas o darte un pequeño capricho.', '-Tu cuerpo pide algo de calma y buena comida.', 'Piensa en qué vale de verdad la pena, en dinero y en tiempo.', 'Una pequeña compra podría darte una gran alegría.'],
    ['Un día para mensajes, llamadas y escapadas cortas.', 'Hoy vale la pena hablar con la gente de tu entorno.', 'La curiosidad manda, así que aprende algo nuevo.', 'Alguien del trabajo o del barrio podría hacerte reír.', 'Un paseo corto hoy te despeja la cabeza.'],
    ['La casa y la familia piden tu atención.', '-El momento justo para ordenar la casa o pasar una noche tranquila.', 'Escribe o llama a alguien de tu familia.', 'Las raíces y los recuerdos hoy te importan más que de costumbre.', 'Haz tu espacio un poco más acogedor.'],
    ['+Un día para la diversión, el juego y la creatividad.', '+Coquetear y salir hoy resulta fácil.', '+Haz algo solo porque es divertido.', 'Una idea creativa hoy pide que la pruebes.', '+Sal y ríete; hoy cuenta como productivo.'],
    ['El foco está en el trabajo, la rutina y la salud.', 'El momento justo para vaciar tu lista de tareas.', 'Un poco de orden hoy trae mucha calma.', 'Los pequeños hábitos hoy hacen grandes cosas.', 'Cuida tu cuerpo: agua, comida, movimiento.'],
    ['El día pertenece a los demás: pareja, amigos y compañeros.', 'Las relaciones están en el foco, así que escucha más de lo que hablas.', 'Alguien cercano necesita tu atención.', 'Hoy colaborar te lleva más lejos que ir por tu cuenta.', 'Lo que los demás te reflejan hoy dice mucho de ti.'],
    ['Un día para conversaciones profundas y dinero compartido.', 'Lo que está bajo la superficie sale a la luz.', 'El momento justo para soltar algo que te frena.', 'Una conversación sincera hoy puede mejorar una relación.', 'Revisa cuentas y obligaciones compartidas.'],
    ['Tu mirada llega lejos: viajes, estudios, el panorama general.', 'El momento justo para planear un viaje o apuntarte a un curso.', 'Una idea de una fuente inesperada hoy vale oro.', 'Lee algo que amplíe tu visión.', 'Hablar con alguien de otra cultura hoy te enriquece.'],
    ['La carrera y la reputación están en el foco.', 'El momento justo para darte a conocer ante quienes deciden.', 'Trabaja en una meta a largo plazo, aunque sea con un paso pequeño.', 'Tu esfuerzo en el trabajo hoy se ve más que de costumbre.', 'Piensa dónde quieres estar dentro de un año.'],
    ['+Los amigos y los grupos traen buena energía.', '+El momento justo para quedar o para un proyecto en común.', 'Tu idea podría gustar a todo el grupo.', 'Escribe a alguien a quien no ves desde hace tiempo.', 'Los deseos compartidos hoy se cumplen más fácilmente.'],
    ['-Un día para descansar, retirarse y soñar.', '-Necesitas algo de tiempo a solas para recargar energía.', '-Tu intuición es fuerte; apunta tus sueños.', '-Despacio y en silencio es hoy el ritmo correcto.', '-El momento justo para meditar, pasear o acostarte temprano.'],
    ['Un ciclo llega a su fin, así que termina lo que quedó abierto.', '-Bajar el ritmo hoy es inteligente, no perezoso.', 'Prepara el terreno para un nuevo comienzo.', 'Ordena, descarta y cierra viejos temas.', '-Date tiempo antes de empezar algo nuevo.']
  ],
  tr: {
    Sun: {
      conj: ['+Hoy los focos están sobre ti, te guste o no.', '+Tienes más energía de lo normal; úsala en algo tuyo.', 'El momento justo para decir lo que quieres, claro y en voz alta.', 'Un día para ser quien eres, sin pedir perdón.', '+Hoy la gente se fija más en ti, así que aprovéchalo.', 'Tus metas tienen hoy el viento a favor.'],
      good: ['Las cosas van en tu dirección sin tener que empujar mucho.', 'Hoy la gente nota más fácilmente lo que haces bien.', 'Tu confianza está alta; úsala para algo que vienes posponiendo.', 'Mostrarte tal como eres te sale fácil, y gusta.', 'Un pequeño logro hoy podría alegrarte toda la semana.', 'Un buen momento para enseñar a alguien en qué trabajas.'],
      hard: ['Podrías chocar con el ego de alguien, o con el tuyo.', '-Te cansas antes de lo normal, así que no te gastes en dramas ajenos.', 'Lo que quieres y lo que se espera de ti hoy no coinciden. Elige.', 'Hoy no tienes que demostrar a todos que tienes razón.', '-Si todo parece lento, no lo fuerces.', 'Alguien podría cuestionar tu plan; escucha y luego decide.']
    },
    Moon: {
      conj: ['Hoy las emociones están a flor de piel, y está bien.', 'Tu intuición está afilada, así que confía en la primera impresión.', '-Necesitas algo de calor y de lo conocido, así que date ese gusto.', 'Hoy sientes con más facilidad lo que de verdad necesitas.', 'Hoy tu ánimo depende mucho de quienes te rodean, así que elige bien la compañía.', '-Una noche en casa hoy suena mejor que de costumbre.'],
      good: ['Tu ánimo está en calma y te entiendes fácilmente con la gente.', 'El momento justo para hablar con alguien cercano.', 'Hoy las pequeñas cosas mejoran fácilmente el día.', 'Hoy entender a los demás te resulta fácil, así que demuéstralo.', 'Hoy te sientes a gusto en tu piel.', 'Alguien podría darte hoy una bonita sorpresa.'],
      hard: ['Tu ánimo puede dar saltos, así que no tomes grandes decisiones con prisa.', 'Hoy las pequeñeces te irritan más de lo normal.', 'Si algo te molesta, dilo con calma en lugar de darle vueltas por dentro.', '-Hoy necesitas más descanso del que crees.', 'No te tomes a pecho el humor de los demás.', 'Las emociones hablan alto, pero no tienes que obedecer a todas.']
    },
    Mercury: {
      conj: ['Tu mente va rápida: apunta las ideas antes de que se escapen.', 'El momento justo para un mensaje, una llamada o un acuerdo importante.', 'Mucha charla y mucha información, así que quédate con lo esencial.', 'Hoy encuentras con facilidad las palabras justas.', 'Tu curiosidad es fuerte; pregunta lo que quieras saber.', 'Un buen momento para estudiar o leer algo nuevo.'],
      good: ['Hoy tus palabras llegan justo donde tienen que llegar.', 'Estudiar, planificar y el papeleo te resultan fáciles.', 'Una conversación podría resolver algo pendiente desde hace tiempo.', 'Hoy las negociaciones y los acuerdos van como la seda.', 'Hoy la gente sigue fácilmente tus explicaciones.', 'Una pequeña idea surgida al hablar podría crecer hasta algo grande.'],
      hard: ['Lee tu mensaje dos veces antes de enviarlo.', 'Hoy es fácil malinterpretar o que te malinterpreten.', 'No firmes nada sin revisarlo y no discutas por chat.', 'Comprueba horarios y direcciones; los pequeños errores acechan.', 'Si una discusión da vueltas, para y retómala mañana.', 'La tecnología podría fallar, así que guarda lo que estás haciendo.']
    },
    Venus: {
      conj: ['+Hoy tu encanto está en su punto más alto y alguien lo notará.', '+El día justo para algo bonito: amigos, música, buena comida.', '+Atraes a la gente sin esfuerzo, así que di que sí a la invitación.', 'Hoy es fácil ver la belleza en las cosas pequeñas.', 'Un buen momento para decirle a alguien lo que significa para ti.', 'Hoy tu gusto es especialmente bueno; fíate de él.'],
      good: ['Las relaciones fluyen, así que es buen momento para una cita o para hacer las paces.', 'Hoy tu gusto es infalible, en cosas y en personas.', 'Hoy un pequeño detalle vale más que de costumbre.', 'Un cumplido que hagas hoy volverá a ti.', 'Hoy el dinero y el placer están en equilibrio.', 'Alguien quiere hoy hacer algo bonito por ti; déjale.'],
      hard: ['Cuidado con las compras por impulso; tu cartera te lo agradecerá.', 'En una relación podrían aparecer algo de celos o un malentendido.', 'No esperes que los demás adivinen lo que quieres; dilo.', 'Hoy no midas el amor por pequeñeces; todos tenemos días malos.', 'Las ganas de comodidad podrían apartarte de tus obligaciones.', 'Si tienes la impresión de que alguien te ignora, pregunta antes de suponer.']
    },
    Mars: {
      conj: ['+Tienes energía para tres; dirígela antes de que ella te dirija a ti.', '+El día justo para entrenar, mover muebles o una tarea difícil.', '+El valor está ahí, así que úsalo para el primer paso.', '+Hoy te pones en marcha con facilidad; solo vigila el ritmo.', 'Tu paciencia es más corta de lo normal, así que elige tus batallas.', '+Algo que llevas siglos posponiendo hoy puede quedar resuelto de una vez.'],
      good: ['+Lo que empieces hoy tiene buen impulso.', '+Puedes romper una resistencia que te frena desde hace tiempo.', '+Un buen momento para el deporte y todo lo que pida decisión.', 'Hoy tu determinación da confianza a los demás.', '+Hoy tu cuerpo está en buena forma; aprovéchalo.', 'Hoy terminas con facilidad lo que empiezas.'],
      hard: ['Tienes la mecha corta, así que cuenta hasta diez antes de responder.', 'No tengas prisa, ni en el tráfico ni en las discusiones.', 'Convierte el enfado en movimiento, no en un mensaje.', 'Cuidado con las lesiones al hacer deporte; calienta bien.', 'Alguien podría provocarte; no tienes por qué aceptar.', 'Hoy la impaciencia cuesta más de lo que aporta.']
    },
    Jupiter: {
      conj: ['Hoy las oportunidades aparecen solas, así que di que sí.', 'El optimismo está en lo más alto; sueña a lo grande, pero apunta un plan.', 'Un buen momento para aprender algo nuevo o planear un viaje.', 'Puertas que estaban cerradas podrían entreabrirse.', 'Hoy la sensación de que todo puede mejorar está justificada.', 'Hoy un gran plan encuentra una base sólida.', 'Alguien con más experiencia podría abrirte camino.', 'Hoy creer en ti te abre nuevas posibilidades.', 'Un buen periodo para pensar hacia dónde seguir.', 'Hoy ves con más facilidad el panorama general, y pinta bien.'],
      good: ['Hoy la suerte te da un pequeño empujón.', 'Alguien podría ofrecerte ayuda o darte una buena noticia.', 'Hoy la generosidad vuelve a ti con intereses.', 'Lo que pongas en marcha en este periodo crece con facilidad.', 'Un buen momento para pedir un aumento, una oportunidad o una recomendación.', 'Hoy la gente dice que sí con más ganas a tus ideas.', 'Una pequeña inversión en ti ahora da frutos.', 'Hoy tu optimismo es contagioso.', 'Un viaje o un curso podría darte más de lo que esperas.', 'Hoy encuentras aliados con facilidad.'],
      hard: ['Cuidado con prometer más de lo que puedes cumplir.', 'Hoy es fácil pasarse, con la comida, el dinero o los planes.', 'Buena idea, bocado demasiado grande; divídela en pasos más pequeños.', 'No compres algo solo porque está rebajado.', 'Hoy demasiada confianza podría ocultar los detalles.', 'No digas que sí a todo; elige lo que de verdad quieres.', 'El optimismo está bien, pero revisa los números.', 'Si algo suena demasiado bien, pregunta dos veces.', 'Los grandes planes también necesitan trabajo pequeño y aburrido.', 'Procura que las expectativas ajenas no superen lo que puedes hacer.']
    },
    Saturn: {
      conj: ['Un día para asuntos serios y decisiones a largo plazo.', 'La responsabilidad pesa más de lo normal, pero estás construyendo algo que dura.', 'Hoy la estructura ayuda; haz un horario y cúmplelo.', 'Este periodo pide paciencia, pero premia la constancia.', 'Los límites que pongas ahora te protegerán mucho tiempo.', 'Es hora de ordenar lo que sigues posponiendo.', 'Los resultados llegan despacio, pero se quedan.', '-Hoy menos es más; céntrate en una sola cosa.', 'Hoy una conversación seria puede aclarar mucho.', 'Ponte una meta clara para este mes.'],
      good: ['Hoy la paciencia compensa: pasos lentos, bases sólidas.', 'Un buen momento para ordenar obligaciones y plazos.', 'Alguien con más experiencia podría darte un consejo útil.', 'El esfuerzo que pones ahora se notará más adelante.', 'Hoy la disciplina te resulta más fácil que de costumbre.', 'Los acuerdos que cierres hoy serán firmes.', 'Un buen periodo para ahorrar y planificar.', 'Hoy la gente valora tu fiabilidad.', 'Un viejo compromiso por fin podría cerrarse.', 'Hoy, con calma y método, llegas lejos.'],
      hard: ['Hoy los obstáculos son lentos, pero no permanentes.', 'La sensación de que todo cuesta más pasará, así que no te rindas.', 'No cargues con las obligaciones ajenas solo porque nadie más lo hace.', 'Los plazos aprietan; empieza por lo más importante.', '-No te exijas demasiado; el descanso es parte del trabajo.', 'Hoy una crítica puede doler, pero tiene algo de verdad.', 'Si algo se retrasa, no es necesariamente culpa tuya.', 'Hoy las reglas no están de tu parte, así que ten paciencia.', 'Una decisión que pospones no se volverá más fácil esperando.', 'Hoy la terquedad solo frena las cosas.']
    }
  },
  phase: { 0: 'Es luna nueva, un buen momento para un nuevo comienzo o un nuevo hábito.', 4: 'Es luna llena: las cosas salen a la superficie y la energía está alta.' },
  quiet: ['Hoy no hay influencias planetarias fuertes en tu carta, así que el día lo moldeas tú.', '-Hoy el cielo no te impone nada; tiempo para la rutina y el descanso.', 'Un día tranquilo sin influencias fuertes; úsalo para lo que te gusta.', 'Hoy los planetas te dejan las manos libres.', 'Sin grandes influencias, hoy todo depende de ti.'],
  todayBody: { Sun: 'El Sol', Moon: 'La Luna' }
};
Object.assign(I18N.es.t, {
  profT: n => `Tu perfil: ${n}`, strT: 'Puntos fuertes', wkT: 'Ojo con', loveT: 'Amor', workT: 'Trabajo',
  needTime: 'Para un horóscopo más detallado, introduce tu hora de nacimiento. Sin ella no podemos determinar tu ascendente real, y la Luna podría desviarse hasta una constelación.'
});
I18N.es.life = {
  Ari: { p: 'Aries es quien da la salida en el cielo. Te pones en marcha antes que nadie y piensas por el camino, y tu entusiasmo también mueve a los demás. Te gustan los retos, los resultados rápidos y las respuestas sinceras. Esperar es tu actividad menos querida.', s: ['valor', 'iniciativa', 'sinceridad'], w: ['impaciencia', 'enfado fácil', 'proyectos a medias'], l: 'Te enamoras rápido y lo muestras abiertamente. Necesitas a alguien que siga tu ritmo y no se ande con juegos.', k: 'Das lo mejor de ti cuando hay que poner algo en marcha. Los proyectos nuevos, las ventas y el deporte van contigo, igual que todo lo que tiene un comienzo claro.' },
  Tau: { p: 'Tauro es constante y sensual. Construyes despacio y conservas lo que construyes. La comodidad, la buena comida, la belleza y la fiabilidad te importan, y la gente confía en ti porque no cambias de opinión cada semana.', s: ['paciencia', 'lealtad', 'sentido práctico'], w: ['terquedad', 'resistencia al cambio', 'posesividad'], l: 'Te tomas tu tiempo para empezar, pero luego tu lealtad es firme. Muestras el amor con cuidado, presencia y pequeñas comodidades.', k: 'Tienes buena mano para el dinero, los materiales y los proyectos largos: las finanzas, la artesanía, la cocina y el diseño se te dan bien.' },
  Gem: { p: 'Géminis es curioso y rápido. Coleccionas ideas, personas y datos, y los conectas más rápido que casi nadie. El aburrimiento es tu enemigo, la conversación tu combustible, y casi todo lo ves desde dos lados.', s: ['curiosidad', 'ingenio', 'adaptabilidad'], w: ['inquietud', 'atención dispersa', 'indecisión'], l: 'Necesitas una pareja que también sea amistad y buena conversación. La chispa en la cabeza va primero.', k: 'Necesitas un trabajo con mucha conversación y cambios. Los medios, la enseñanza y las ventas te enganchan más que la rutina.' },
  Cnc: { p: 'Cáncer es el protector. Captas el ambiente antes de que nadie hable y lo recuerdas todo. La casa, la familia y tu gente van primero, y detrás del caparazón hay mucha ternura.', s: ['empatía', 'lealtad', 'cuidado'], w: ['cambios de humor', 'guardar rencor', 'esconderte en el caparazón'], l: 'Cuando te sientes a salvo, te entregas por completo. Necesitas calor, fiabilidad y un hogar de verdad.', k: 'Se te da bien trabajar donde se cuida a las personas o se guarda la memoria: en la salud, la educación, la hostelería o la historia.' },
  Leo: { p: 'Leo es cálido y generoso. Iluminas una sala y te gusta que la sala lo note. El orgullo, la generosidad y la lealtad te corren por las venas; lideras de forma natural y proteges a los tuyos con fuerza.', s: ['generosidad', 'confianza en ti', 'calidez'], w: ['orgullo', 'necesidad de atención', 'terquedad'], l: 'El romanticismo y la generosidad te salen solos. Quieres admiración y la devuelves por completo.', k: 'Te sienta bien un papel visible, tanto si diriges un equipo como si actúas, enseñas o marcas la dirección creativa.' },
  Vir: { p: 'Virgo es el analista. Ves detalles que a otros se les escapan y te gusta que las cosas se hagan bien. Ayudas con gusto, no presumes y trabajas con precisión, y muestras el amor arreglando, mejorando y cuidando.', s: ['precisión', 'ganas de ayudar', 'fiabilidad'], w: ['perfeccionismo', 'preocupaciones', 'autocrítica'], l: 'Muestras el amor con hechos, no con discursos. Necesitas a alguien que note los pequeños detalles que haces.', k: 'Te valoran donde importa la precisión. La ciencia, la salud, la edición y el análisis necesitan tu mirada atenta.' },
  Lib: { p: 'Libra es el diplomático. Ves todos los lados, valoras la justicia y la belleza y sabes hacer que la gente se sienta a gusto. La armonía te importa, a veces más que salirte con la tuya.', s: ['sentido de la justicia', 'encanto', 'sentido estético'], w: ['indecisión', 'evitar conflictos', 'querer agradar a todos'], l: 'La pareja es central para ti. Quieres igualdad, elegancia y respeto mutuo.', k: 'Sabes conciliar deseos distintos sin descuidar la forma. Eso te ayuda en el derecho, el diseño, la mediación y el trato con clientes.' },
  Sco: { p: 'Escorpio es intenso y concentrado. Vas a fondo o no vas, ves más allá de las apariencias y guardas bien tus secretos. Tu lealtad llega hasta el final, y tras cada crisis te transformas en lugar de romperte.', s: ['profundidad', 'determinación', 'lealtad'], w: ['celos', 'hermetismo', 'pensar en todo o nada'], l: 'Amas de forma total y apasionada. La confianza está por encima de todo, y una traición no la olvidas.', k: 'Te atrae lo que otros pasan por alto. La investigación, la psicología, la medicina y las finanzas te dan profundidad, y en una crisis mantienes la calma.' },
  Oph: { p: 'Ofiuco es el sanador y el que va por libre. El zodiaco astrológico dejó fuera esta constelación, y tú también sueles sentirte un poco fuera de los moldes. Te atraen el conocimiento, arreglar lo que está roto y romper reglas sin sentido.', s: ['instinto sanador', 'curiosidad', 'independencia'], w: ['inquietud', 'secretismo', 'querer arreglar a todo el mundo'], l: 'Buscas a alguien que acepte todas tus facetas. Proteges con fuerza y esperas sinceridad.', k: 'Te gusta descubrir qué falla y cómo arreglarlo. Por eso la medicina, la ciencia, la terapia y la investigación encajan contigo.' },
  Sgr: { p: 'Sagitario es el explorador. Apuntas lejos, literalmente al centro de la galaxia, y te encantan la libertad, los viajes y las grandes ideas. Tu sinceridad puede ser brusca, y tu optimismo mantiene en pie a los demás.', s: ['optimismo', 'sinceridad', 'amor por aprender'], w: ['inquietud', 'brusquedad', 'prometer demasiado'], l: 'Necesitas libertad y una pareja que sea también compañía de aventuras.', k: 'Tu trabajo tiene que dejarte espacio para crecer. Los viajes, la enseñanza, la edición y la ciencia te dan la amplitud que buscas.' },
  Cap: { p: 'Capricornio es el escalador. Te pones metas lejanas y las alcanzas paso a paso, con un humor seco por el camino. La responsabilidad y la ambición son fuertes en ti; ganas la confianza despacio y la conservas.', s: ['disciplina', 'responsabilidad', 'resistencia'], w: ['adicción al trabajo', 'pesimismo', 'frialdad bajo estrés'], l: 'Te tomas el compromiso en serio. Muestras el amor con estabilidad y planes a largo plazo.', k: 'Construyes con paciencia lo que lleva años. La gestión, la ingeniería y el derecho premian tu constancia.' },
  Aqr: { p: 'Acuario es el original. Piensas por delante de tu tiempo, te importa la justicia para todos y defiendes tu independencia. Te llevas bien con mucha gente, pero te abres con pocos.', s: ['originalidad', 'idealismo', 'independencia'], w: ['distancia emocional', 'terquedad', 'rebeldía por rebeldía'], l: 'Para ti, el amor suele empezar como amistad. Necesitas espacio, sinceridad y una pareja a la que no le moleste tu independencia.', k: 'Te interesa lo que está por venir y lo que sirve a muchos. La tecnología, la ciencia y el activismo van contigo.' },
  Psc: { p: 'Piscis es el soñador. Sientes lo que sienten los demás, vives a medias en tu imaginación y encuentras sentido en la música, el arte y los pequeños gestos amables. La ternura y la intuición son tus fortalezas, y te adaptas a casi cualquier corriente.', s: ['empatía', 'imaginación', 'intuición'], w: ['huir de la realidad', 'límites débiles', 'absorber el humor ajeno'], l: 'Amas con romanticismo y sin reservas. Necesitas ternura y a alguien que proteja tu sensibilidad.', k: 'Das más de ti donde la imaginación se une al cuidado de los demás: en el arte, la música, la sanidad o el trabajo social.' }
};

Object.assign(I18N.es.t, {
  mTitle: 'Cómo encajáis según el cielo real',
  mNone: 'Vuestros planetas no forman ángulos cercanos. No hay grandes roces ni papeles repartidos de antemano: depende de vosotros.',
  mHow: 'El porcentaje sale de los ángulos entre el Sol, la Luna, Mercurio, Venus y Marte de las dos cartas y de cómo se llevan las constelaciones de vuestros Soles. Es un juego y no dice nada de una relación real.',
  mWho: 'Lo que aporta cada parte', mBoth: 'Lo que tenéis en común', mDyn: 'Cómo os lleváis', mLinks: 'Vínculos entre vuestras cartas',
  mNoT: 'Falta una hora de nacimiento, así que la Luna de esa persona no cuenta en la puntuación.',
  core: 'Tu Sol', moonL: 'Tu Luna', riseL: 'Primera impresión', doT: 'Prueba esto', dontT: 'Mejor evitar',
  riseExp: 'Esta constelación salía por el horizonte este en el momento de tu nacimiento.',
  noon: 'hora de nacimiento desconocida, calculado para el mediodía',
  dQuiet: 'Hoy ningún planeta forma un ángulo cercano con tu Sol, tu Luna o tu ascendente.',
  dNote: 'Un tránsito es el ángulo entre un planeta hoy y el Sol, la Luna o el ascendente en el momento de tu nacimiento.',
  foot: 'Las posiciones están calculadas. Los horóscopos son solo para entretenerse.', privT: 'Privacidad'
});
I18N.es.how[0] = 'Las posiciones salen de Astronomy Engine (Don Cross), una biblioteca de código abierto contrastada con NOVAS y las efemérides del JPL hasta alrededor de un minuto de arco. Todo se calcula en tu navegador.';
I18N.es.priv = 'La fecha y la hora de nacimiento no salen de tu dispositivo y se borran al cerrar la pestaña, salvo que elijas recordar tus datos. Si un lugar no está en nuestra lista, el texto que escribes se envía a Photon (komoot) para buscarlo. Las fotos se cargan directamente desde ESO, ESA, NASA y NOIRLab. No hay cookies ni seguimiento.';
I18N.es.v4 = {
  near: n => `Esta constelación queda fuera del camino del Sol, así que leemos la más cercana que sí está en él: ${n}.`,
  big: [
    ['Tú empiezas mientras los demás todavía lo discuten. Terminar es otra historia.', 'Tus emociones llegan rápido y se van rápido. Necesitas poder mostrarlas en el momento.', 'Das una impresión directa y enérgica, como si ya fueras de camino a otra parte.'],
    ['Eliges lo que dura: gente de confianza, buena comida y tu propio ritmo.', 'Te calman la rutina y los lugares conocidos. Si alguien te mete prisa, vas más despacio.', 'Transmites calma y fiabilidad, y se nota enseguida que no es fácil moverte.'],
    ['Te interesa un poco de todo y piensas mejor en voz alta, conversando.', 'Entiendes una emoción solo después de contarla. Los silencios largos te inquietan.', 'Das una impresión viva y habladora, y cambias de tema antes de que los demás te alcancen.'],
    ['Cuidas de los tuyos y recuerdas detalles que otros olvidaron hace tiempo.', 'Donde más a salvo te sientes es en casa. Cuando algo te duele, te encierras en vez de decirlo.', 'Das una impresión suave y prudente, y te abres cuando sabes con quién tratas.'],
    ['Llevas calidez a cualquier grupo y te gusta que se note tu esfuerzo.', 'Necesitas que te digan que te valoran. Darlo por hecho no basta.', 'Transmites seguridad, y se nota en cuanto entras en una sala.'],
    ['Ves lo que no encaja y no descansas hasta arreglarlo.', 'El orden te calma. Cuando algo te preocupa, te pones a recoger y a hacer listas.', 'Das una impresión serena y atenta, de alguien que ha leído las instrucciones.'],
    ['Te importan la justicia y el buen gusto, y decides solo después de escuchar a todos.', 'Las discusiones te agotan, así que a veces cedes solo por tener paz.', 'Das una impresión amable y con encanto. Lo que piensas de verdad se descubre más tarde.'],
    ['Lo superficial no te interesa. Cuando eliges algo, vas hasta el final.', 'Sientes mucho y muestras poco. Das tu confianza rara vez, y cuesta recuperarla.', 'Transmites calma y algo de misterio, y se intuye que hay más.'],
    ['La curiosidad te lleva fuera de lo habitual, hacia todo lo que hay que entender o arreglar.', 'Te calma poder ayudar. Eso sí, no te olvides de ti.', 'Das una impresión poco común y algo reservada, y a los demás les cuesta clasificarte.'],
    ['Siempre miras hacia el próximo viaje, idea o plan, con la confianza de que saldrá bien.', 'Necesitas libertad. En cuanto alguien te aprieta demasiado, buscas la salida.', 'Das una impresión abierta y alegre, y hablas con facilidad con desconocidos.'],
    ['Eliges las metas más difíciles y las alcanzas con paciencia, paso a paso.', 'Prefieres no hablar de emociones. Demuestras cariño haciendo algo útil.', 'Al principio das una impresión seria. Tu humor lo descubre quien se queda.'],
    ['Piensas distinto que tu entorno, y no te molesta que tarden un poco en entenderte.', 'Necesitas tu propio espacio y piensas una emoción antes de mostrarla.', 'Das una impresión cordial, con un poco de distancia.'],
    ['Captas estados de ánimo y matices que a otros se les escapan, y tu imaginación nunca se apaga.', 'Absorbes con facilidad el ánimo ajeno, por eso necesitas ratos a solas.', 'Das una impresión dulce y algo ausente, como si escucharas una música propia.']
  ],
  pl3: [
    ['Decides rápido y dices lo que piensas, a veces antes de terminar la idea.', 'Cuando alguien te gusta, lo muestras enseguida y sin juegos.', 'Rindes mejor en impulsos cortos e intensos. Esperar te irrita.'],
    ['Piensas despacio y a fondo, y rara vez cambias de opinión.', 'Amas con constancia. Te atraen la gente fiable y las cosas bien hechas.', 'Te cuesta arrancar, pero luego no abandonas. El enfado llega tarde y dura mucho.'],
    ['Aprendes rápido, saltas de un tema a otro y siempre tienes una pregunta más.', 'Te conquista una buena conversación. El aburrimiento te enfría más que una discusión.', 'Haces varias cosas a la vez y resuelves los conflictos con palabras.'],
    ['De las conversaciones recuerdas sobre todo la sensación, no solo las palabras.', 'Demuestras amor cuidando: cocinas, llamas, recuerdas las fechas importantes.', 'Llegas a tus metas dando rodeos, y luchas con más fuerza cuando defiendes a los tuyos.'],
    ['Hablas con convicción y contagias tus ideas con facilidad.', 'Amas de forma generosa y visible, y esperas la misma atención.', 'Te mueve el orgullo. Das lo máximo cuando el resultado es tuyo y alguien lo ve.'],
    ['Notas errores y detalles, y quieres que la información sea exacta.', 'Demuestras amor con pequeños gestos que alivian el día de alguien.', 'Trabajas con orden y constancia. Te molestan las cosas a medio hacer.'],
    ['Sopesas las dos partes antes de hablar, así que las decisiones a veces llegan tarde.', 'En el amor buscas equilibrio, buenos modales y alguien con quien sea fácil estar.', 'Prefieres negociar a atacar, pero la injusticia te pone en marcha.'],
    ['Sigues preguntando hasta llegar a la respuesta de verdad.', 'Amas del todo o nada, y la confianza te importa más que el romanticismo.', 'Tienes una resistencia enorme y no cuentas tus planes hasta que están listos.'],
    ['Conectas conocimientos de campos distintos y nunca aceptas un «siempre se ha hecho así».', 'Te atraen las personas fuera de lo común y las relaciones de las que se aprende.', 'Actúas cuando hay algo que arreglar, aunque nadie lo haya pedido.'],
    ['Ves el conjunto y hablas con sinceridad, a veces con más de la que resulta cómoda.', 'Amas con ligereza y humor. Necesitas a alguien que se apunte al viaje.', 'Te entusiasmas con facilidad y sales enseguida. Los pequeños detalles te frenan.'],
    ['Piensas de forma práctica: qué hay que hacer, en qué orden y para cuándo.', 'En el amor vas con cautela, pero cuando te comprometes piensas a largo plazo.', 'Repartes las fuerzas para distancias largas y llegas donde otros abandonaron.'],
    ['Encuentras soluciones por caminos poco habituales y te gustan los temas de los que aún nadie habla.', 'Para ti el amor empieza como amistad, y sin libertad se enfría pronto.', 'Te mueve una idea, no una orden.'],
    ['Piensas en imágenes e impresiones, así que ciertas cosas las sientes mejor de lo que las explicas.', 'Amas con ternura y romanticismo, y a veces prefieres no ver los defectos.', 'Trabajas por oleadas: con inspiración llegas lejos, sin ella te cuesta empezar.']
  ],
  gp: {
    Jupiter: 'En el horóscopo, Júpiter muestra dónde te salen las cosas con más facilidad.', Saturn: 'Saturno muestra dónde aprendes paciencia y responsabilidad.',
    Uranus: 'Urano describe lo que tu generación cambió y contra lo que se rebeló.', Neptune: 'Neptuno describe lo que soñó tu generación.', Pluto: 'Plutón describe los grandes cambios que vivió tu generación.'
  },
  span: (p, c, a, b) => `Recorrió esta constelación del ${a} al ${b}, así que compartes esta posición con la mayoría de la gente nacida en ese periodo.`,
  rel: [
    'Aries aporta iniciativa y sinceridad. Necesita a alguien que no se ofenda por una palabra dicha con prisa.',
    'Tauro aporta estabilidad y ternura en el día a día. Necesita tiempo y no le gustan los cambios bruscos.',
    'Géminis aporta conversación, humor e ideas nuevas. Necesita compañía que le siga el ritmo.',
    'Cáncer aporta cuidado y sensación de hogar. Necesita saber que nadie se reirá de su sensibilidad.',
    'Leo aporta calidez, diversión y generosidad. Necesita que se note su esfuerzo.',
    'Virgo aporta atención y ayuda práctica. Necesita a alguien que sepa que sus comentarios no son ataques.',
    'Libra aporta tacto y sensibilidad hacia los demás. Necesita a alguien que le pregunte qué quiere de verdad.',
    'Escorpio aporta lealtad y profundidad. Necesita sinceridad total, y desde el principio.',
    'Ofiuco aporta curiosidad y ganas de ayudar. Necesita a alguien que también le cuide.',
    'Sagitario aporta alegría y aventura. Necesita libertad para irse a veces por su cuenta.',
    'Capricornio aporta fiabilidad y un plan a largo plazo. Necesita paciencia hasta que se relaja.',
    'Acuario aporta una mirada fresca y respeto por la libertad ajena. Necesita espacio incluso cuando todo va bien.',
    'Piscis aporta ternura e imaginación. Necesita a alguien que no le reproche ser demasiado sensible.'
  ],
  same: 'Vuestros Soles están en la misma constelación, así que os reconocéis enseguida. También compartís los puntos débiles, por eso conviene que al menos una parte sepa cuándo parar.',
  dyn: {
    FF: 'Os encendéis rápido con cualquier novedad, así que no os aburrís. Acordad quién lleva el mando y cuándo, o acabaréis compitiendo.',
    FE: 'Una parte acelera y la otra mira el depósito. Funciona bien cuando lo veis como un reparto de tareas y no como un freno.',
    FA: 'Una parte tiene la idea y la otra la pone en marcha al momento. Energía os sobra; os falta quien termine las cosas.',
    FW: 'Una parte reacciona al instante y la otra necesita antes entender qué siente. Ayudan un tono más pausado por un lado y palabras más claras por el otro.',
    EE: 'Las dos partes valoráis los acuerdos, la rutina y la seguridad, así que construís cosas en común con facilidad. De vez en cuando, haced algo sin planear.',
    EA: 'Una parte quiere hablar de posibilidades y la otra quiere saber qué se va a hacer en concreto. Va mejor cuando cada idea recibe enseguida una fecha.',
    EW: 'Una parte da seguridad y la otra calidez. Es una combinación tranquila y duradera, siempre que no calléis lo que os molesta.',
    AA: 'La conversación fluye sola y rara vez os quedáis sin temas. Lo que más os cuesta es admitir que algo es personal y duele.',
    AW: 'Una parte explica las emociones y la otra las vive. Antes de dar un consejo, preguntad si hace falta una solución o solo que alguien escuche.',
    WW: 'Os entendéis sin muchas palabras. Con la misma facilidad os contagiáis el mal humor, así que viene bien algo de tiempo por separado.'
  },
  link: {
    SunSun: ['Os importan cosas parecidas, así que enseguida sentís que os entienden.', 'Os apoyáis sin esfuerzo y encontráis con facilidad una dirección común.', 'Queréis cosas distintas y a las dos partes os gusta tener la última palabra. Decid los acuerdos en voz alta.'],
    MoonMoon: ['Reaccionáis parecido y os calmáis parecido, así que el día a día resulta agradable.', 'Notáis con facilidad cómo está la otra persona y sabéis cuándo dejarla tranquila.', 'En los malos momentos necesitáis cosas opuestas: una parte hablar, la otra silencio. Ayuda saberlo de antemano.'],
    SunMoon: ['Tu presencia da seguridad a la otra persona.', 'Lo que haces con naturalidad le sienta bien a la otra persona, que contigo se relaja.', 'Tus metas y el ánimo de la otra persona a veces chocan. Pregunta antes de sacar conclusiones.'],
    MoonSun: ['Con la otra persona te sientes en casa, aunque haga mucho que no os veis.', 'La otra persona te anima con facilidad, sin proponérselo.', 'La otra persona no siempre nota que algo te ha dolido. Díselo, no esperes a que lo adivine.'],
    VenusMars: ['La atracción es fuerte y mutua, y la notáis enseguida.', 'La otra persona toma la iniciativa justo cuando te apetece, así que coquetear es fácil.', 'La atracción está ahí, pero vuestro ritmo es distinto. Lo que para una parte es pasión, para la otra puede ser presión.'],
    MarsVenus: ['Tu forma directa le atrae a la otra persona, y se nota.', 'Tus iniciativas son bien recibidas, así que no tienes que demostrar nada.', 'Tu entusiasmo a veces es demasiado para la otra persona. Aquí un poco de paciencia vale mucho.'],
    VenusVenus: ['Os gustan las mismas cosas y mostráis el cariño de forma parecida.', 'Vuestros gustos se complementan, desde la música hasta cómo pasar el fin de semana.', 'Mostráis el amor de maneras distintas. Vale la pena preguntar qué significa de verdad la atención para la otra persona.'],
    MercuryMercury: ['Pensáis parecido y a menudo termináis la misma idea.', 'Hablar os resulta fácil, y poneros de acuerdo también.', 'Podéis entender la misma frase de formas muy distintas. Repetid lo importante con vuestras propias palabras.']
  },
  verd: ['Muchas cosas os salen con facilidad. Cuidadlo y no lo deis por sentado.', 'Tenéis una buena base y alguna diferencia que mantiene el interés.', 'Algunas cosas salen solas y otras piden esfuerzo.', 'Sois muy diferentes. Puede ser una ventaja si habláis con franqueza.']
};

// More everyday advice per constellation (6 + 6), added to the two of each in rd.
{ const A = {
  Ari: [["Da tú el primer paso y escribe", "Propón un plan sin esperar el de los demás", "Gasta la energía de sobra corriendo o caminando", "Termina una cosa pequeña de ayer", "Di lo que quieres en una frase", "Prueba algo que aún no sabes hacer"],
        ["Interrumpir a los demás", "Abandonar al primer tropiezo", "Decidir con enfado", "Prometer un plazo imposible", "Tomarte una broma como un ataque", "Saltarte el calentamiento"]],
  Tau: [["Cocina algo que lleve más de media hora", "Pasea sin auriculares", "Mira cuánto te cuestan las suscripciones", "Riega las plantas", "Duerme una hora más", "Repara algo en vez de comprarlo nuevo"],
        ["Rechazar una idea solo porque es nueva", "Comprar por aburrimiento", "Callarte cuando algo te molesta", "Seguir con un plan que no funciona", "Aplazar esa cita", "Comer delante de una pantalla"]],
  Gem: [["Haz una pregunta cuya respuesta no sepas", "Llama en vez de escribir", "Apunta la idea antes de que se escape", "Lee el artículo entero, no solo el titular", "Presenta a dos personas", "Ordena las notas del móvil"],
        ["Contar secretos ajenos", "Prometer dos cosas a la misma hora", "Contestar mientras la otra persona habla", "Discutir en los comentarios", "Cambiar de tema cuando se pone serio", "Llevarte el móvil a la cama"]],
  Cnc: [["Mira fotos antiguas", "Invita a alguien a un café o a comer", "Di lo que te ha dolido", "Hazte un rincón solo tuyo", "Escribe una historia o receta familiar", "Da un abrazo"],
        ["Adivinar lo que piensan los demás en vez de preguntar", "Reabrir una discusión vieja", "Cuidar de todos menos de ti", "Decir «no es nada» cuando sí lo es", "Guardar cosas que te entristecen", "Cancelar un plan sin motivo"]],
  Leo: [["Celebra el éxito de otra persona", "Enseña a alguien en qué trabajas", "Baila mientras ordenas", "Organiza una quedada", "Comparte el mérito con el equipo", "Haz algo bonito solo para ti"],
        ["Compararte con las publicaciones de otros", "Tomarte un consejo como una ofensa", "Acaparar una conversación que no va de ti", "Fingir que todo va bien", "Gastar para impresionar", "Ofenderte si nadie contesta"]],
  Vir: [["Envía lo que ya está bastante bien", "Tacha una tarea de la lista", "Da las gracias por algo pequeño", "Descansa antes de necesitarlo", "Pregunta si hace falta ayuda y luego ayuda", "Cuenta uno de tus logros"],
        ["Revisar lo mismo por tercera vez", "Responder a un cumplido con «no ha sido nada»", "Arreglar lo que funciona", "Quedarte con el trabajo ajeno porque tardas menos", "Preocuparte por adelantado", "Saltarte la comida por trabajo"]],
  Lib: [["Decide algo en cinco minutos", "Di que no sin dar explicaciones", "Mueve una cosa para que la habitación quede mejor", "Ayuda a dos personas a hacer las paces", "Ve a una exposición o a un concierto", "Pregúntate a ti antes que a los demás"],
        ["Decir «me da igual» cuando no es así", "Aplazar una conversación incómoda", "Cambiar de opinión según la compañía", "Pedir perdón por errores ajenos", "Comparar veinte opciones", "Esperar el momento perfecto"]],
  Sco: [["Cierra un capítulo que sabes terminado", "Pregunta lo que de verdad quieres saber", "Dile a alguien que confías en él", "Descubre cómo funciona algo por dentro", "Pasa una tarde sin internet", "Perdona algo pequeño"],
        ["Poner a prueba a la gente en vez de preguntar", "Castigar con el silencio", "Rebuscar en mensajes viejos", "Suponer lo peor", "Cargar con un secreto que te pesa", "Guardar el enfado hasta mañana"]],
  Oph: [["Pregunta «¿cómo estás?» y espera la respuesta", "Arregla una cosa en casa", "Lee algo fuera de tu campo", "Pide ayuda también para ti", "Dedica una hora a algo sin utilidad", "Comprueba la fuente antes de compartir"],
        ["Dar consejos que nadie ha pedido", "Hacer tuyo un problema ajeno", "Romper una norma que te protege", "Ignorar tu cansancio", "Ocultar lo que te preocupa", "Diagnosticarte por internet"]],
  Sgr: [["Vuelve a casa por otro camino", "Aprende a saludar en un idioma nuevo", "Sal de la ciudad unas horas", "Termina el libro que estás leyendo", "Haz reír a alguien", "Mira el precio de un billete, solo por curiosidad"],
        ["Decir la verdad de la forma más dura", "Aceptar todas las invitaciones", "Llegar tarde porque «hay tiempo»", "Huir de la parte aburrida", "Convencer a quien no quiere", "Gastar tus ahorros en un capricho"]],
  Cap: [["Cierra el portátil a la hora acordada", "Celebra algo que has terminado", "Llama a alguien sin motivo", "Deja una tarea en manos de otra persona", "Repasa el plan del mes que viene", "Di lo que sientes, aunque sea breve"],
        ["Medir el día por el rendimiento", "Rechazar ayuda por orgullo", "Trabajar con dolor de cabeza", "Ver solo lo que falta", "Aplazar el descanso hasta «cuando haya calma»", "Bromear en vez de contestar"]],
  Aqr: [["Apoya a una asociación o causa de tu ciudad", "Apaga las notificaciones durante una hora", "Escucha una opinión que no compartes", "Prueba una herramienta o un método nuevo", "Escribe a una amistad de la que no sabes hace tiempo", "Cambia un hábito durante una semana"],
        ["Oponerte solo por principio", "Explicar las emociones como una teoría", "Desaparecer del chat de grupo", "Descartar algo solo porque es viejo", "Suponer que nadie te entenderá", "Dejar sin respuesta a quien se preocupa"]],
  Psc: [["Escribe el sueño nada más despertar", "Dibuja o toca algo mal y disfrútalo", "Pon un límite claro", "Pasa un rato cerca del agua", "Haz un pequeño favor a alguien desconocido", "Paga una factura antes de que venza"],
        ["Decir sí cuando piensas no", "Ver otro capítulo en vez de dormir", "Rescatar a quien no quiere", "Esperar que el problema se arregle solo", "Olvidarte de comer porque lo pasas bien", "Tomarte el silencio ajeno como culpa tuya"]]
};
for (const s in A) { I18N.es.rd[s].do.push(...A[s][0]); I18N.es.rd[s].dont.push(...A[s][1]); } }

I18N.fr = (() => {
const FEM = { Moon: 1, Venus: 1 };
const poss = b => FEM[b] ? 'ta' : 'ton';
const art = b => FEM[b] ? 'la' : 'le';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const vers = d => /^[eo]/.test(d) ? `vers l’${d}` : `vers le ${d}`;
const dde = n => /^[AEIOUÉÈHY]/i.test(n) ? 'd’' + n : 'de ' + n;
const ZOD_S = { Ari: 1, Tau: 1, Gem: 1, Cnc: 1, Leo: 1, Vir: 1, Lib: 1, Sco: 1, Oph: 1, Sgr: 1, Cap: 1, Aqr: 1, Psc: 1 };
return {
  t: {
    brand: 'Vrai ciel',
    lgOld: 'Signes tropicaux, tous de 30°',
    lgReal: 'Constellations de l’UAI, largeurs réelles',
    lgSun: 'La constellation du Soleil',
    fDate: 'Date de naissance',
    fTime: 'Heure de naissance (locale)',
    fUnk: 'Je ne connais pas mon heure de naissance',
    fPlace: 'Lieu de naissance',
    fCust: 'Lieu absent de la liste : saisir les coordonnées',
    fLat: 'Latitude °N',
    fLon: 'Longitude °E',
    fTz: 'Fuseau horaire',
    fGo: 'Montre-moi mon ciel',
    tabSky: 'Carte',
    tabDome: 'Vue du ciel',
    tabRead: 'Lecture',
    tabToday: 'Aujourd’hui',
    tabMatch: 'Affinités',
    tabLearn: 'Comprendre',
    domeTitle: 'Le ciel au-dessus de toi',
    domeNote: 'En regardant droit vers le haut : le nord en haut, l’est à gauche. La ligne pointillée est l’écliptique, le chemin du Soleil. La constellation de ton Soleil est mise en valeur.',
    domeReset: 'Revenir à l’heure de naissance',
    sDay: 'En plein jour : les étoiles étaient là, simplement éclipsées par le Soleil.',
    sTwi: 'Crépuscule.',
    sNight: 'Nuit.',
    sBirth: 'À ta naissance',
    sAfter: x => `${x} après la naissance`,
    sBefore: x => `${x} avant la naissance`,
    sUp: 'Au-dessus de l’horizon',
    dMood: x => `Aujourd’hui, tout tourne autour de ${x}.`,
    dMood2: x => `Aujourd’hui, ça avance ${x}.`,
    dQuiet: 'Un ciel calme pour toi aujourd’hui : aucun aspect serré avec ton Soleil, ta Lune ou ton ascendant.',
    dTransits: 'Tes transits',
    dSkyNow: 'Où se trouve tout',
    dToday: 'Aujourd’hui',
    dNote: 'Les transits sont les angles entre les planètes du jour et ton thème natal.',
    mTitle: 'Compatibilité selon le vrai ciel',
    mName: 'Son prénom (facultatif)',
    mGo: 'Comparer',
    mEmpty: 'Saisis les données de naissance de quelqu’un pour comparer vos ciels.',
    mThem: 'L’autre personne',
    mYou: 'Toi',
    mNone: 'Peu de liens serrés entre vos thèmes : beaucoup de place pour vous surprendre.',
    mHow: 'Score tiré des angles entre vos Soleils, Lunes, Mercures, Vénus et Mars. Pour le plaisir.',
    errCity: 'Choisis un lieu dans la liste.',
    cHead: c => `Où se trouve ${c} cette nuit ?`,
    cFrom: 'Vu depuis',
    cGeo: 'Utiliser ma position',
    cGeoOk: 'Ta position est utilisée',
    cGeoErr: 'La position n’est pas disponible ici. Choisis plutôt une ville.',
    cAlt: 'Hauteur au fil de la nuit',
    cBest: (tm, dir, h) => `Le mieux vers ${tm} : regarde ${vers(dir)}, ${h}.`,
    cHeight: a => { const n = Math.max(1, Math.round(a / 10)); return a >= 70 ? 'presque juste au-dessus de toi' : `à environ ${n} ${n > 1 ? 'poings' : 'poing'} (${a}°) au-dessus de l’horizon`; },
    cSet: x => `Se couche vers ${x}.`,
    cUpDusk: 'Déjà levée à la tombée de la nuit.',
    cUpDawn: 'Encore visible à l’aube.',
    cDark: (a, b) => `Ciel noir de ${a} à ${b}.`,
    cPartly: 'Une partie de la figure reste sous l’horizon.',
    cLow: 'Elle reste basse, il te faut donc un horizon bien dégagé.',
    cTwi: 'Pas de nuit complète cette nuit à cette latitude ; les horaires suivent le crépuscule.',
    cHide: c => `${c} se cache cette nuit.`,
    cNear: 'Elle est dans le ciel de jour, trop près du Soleil pour être vue.',
    cMonths: m => `Meilleure période : ${m}.`,
    cNoNight: 'Le Soleil ne se couche pas ici cette nuit, il n’y a donc pas d’étoiles à voir.',
    cNever: 'D’ici, elle ne monte jamais assez haut pour être bien vue. Essaie plus au sud, ou dans un planétarium.',
    cLowAll: 'Même alors elle reste basse, trouve donc un horizon dégagé.',
    cMoonNear: (p, s) => `La Lune (éclairée à ${p} %) est à ${s}° et va noyer les étoiles les plus faibles.`,
    cPlugT: 'Tu ne la vois pas ?',
    cPlug: c => `Nuages, lumières de la ville ou mauvaise saison : va au planétarium, à l’observatoire ou au club d’astronomie le plus proche. On t’y montrera ${c} sous la coupole ou au télescope, et on adore cette question.`,
    cL1: 'Planétariums près de chez moi',
    cL2: 'Observatoires près de chez moi',
    cL3: 'Clubs d’astronomie près de chez moi',
    dMoonT: 'La Lune de cette nuit',
    dMoonNote: 'Dessinée telle qu’on la voit depuis ton lieu, inclinaison comprise.',
    dMoonLow: 'D’ici, elle reste sous l’horizon ce jour-là.',
    pTitle: 'Ton anniversaire sur 7000 ans',
    pSub: 'Même date, même saison. Fais glisser le temps et regarde le Soleil défiler devant les constellations.',
    pM1: '500 av. J.-C.',
    pM2: 'Aujourd’hui',
    pM3: '2600 apr. J.-C.',
    pSign: s => `Signe astrologique pour cette date : ${s}.`,
    pN1: 'À cette époque, les astronomes babyloniens traçaient les douze signes égaux.',
    pN3: 'À cette époque, l’équinoxe de mars passe des Poissons au Verseau.',
    pCal: 'Les dates utilisent le calendrier grégorien proleptique, ton anniversaire reste donc dans la même saison.',
    stBtn: 'Partager en story',
    stShare: 'Partager',
    stDl: 'Télécharger',
    stClose: 'Fermer',
    stNote: 'Sur téléphone : Partager, puis Instagram et Story. Sur ordinateur : télécharge-la et envoie-la sur ton téléphone.',
    stOld: o => `Pas ${o}.`,
    stSame: 'Le ciel est d’accord.',
    stCta: 'Trouve ton vrai signe sur',
    stMatch: n => `Moi × ${n}`,
    tblTitle: 'Tout le ciel à ta naissance',
    thBody: 'Objet',
    thOld: 'Signe tropical',
    thReal: 'Constellation',
    thSky: 'Dans ton ciel',
    tblNote: 'Constellation vue depuis ton lieu de naissance, selon les limites officielles de l’UAI.',
    plTitle: 'Tes planètes',
    copy: 'Copier ma lecture',
    copied: 'Copié.',
    copyFail: 'Impossible de copier ici.',
    calSub: 'Quand le Soleil se trouvait dans chaque constellation cette année-là, au-dessus du calendrier des signes égaux. La ligne rouge est ton anniversaire.',
    calTrop: 'Signes tropicaux',
    calReal: 'Constellations',
    calSpan: 'janv. → déc.',
    whyTitle: 'Le ciel derrière les signes',
    howTitle: 'Comment c’est calculé',
    foot: 'Pour le plaisir. Les positions sont calculées ; les lectures sont juste pour s’amuser.',
    example: 'Thème d’exemple :',
    noon: 'heure inconnue, midi utilisé',
    above: a => `visible, à ${a}°`,
    below: 'sous l’horizon',
    offZ: 'hors du zodiaque',
    cSun: 'Soleil',
    cMoon: 'Lune',
    core: 'Ton essence',
    moonL: 'Émotionnellement, tu fonctionnes à',
    riseL: 'Première impression',
    riseNA: 'Ajoute une heure de naissance pour connaître ta constellation ascendante.',
    moonUnc: 'Sans heure de naissance, la Lune peut être jusqu’à ~7° d’ici.',
    phase: (n, p) => `${n}, éclairée à ${p} %.`,
    doT: 'À faire',
    dontT: 'À éviter',
    styleGen: c => `comme personne d’autre ; personne n’a jamais écrit d’horoscope pour ${c}`,
    calTitle: y => `Le chemin du Soleil en ${y}`,
    days: n => `${n} j`,
    tz: (o, z) => `${z}, UTC${o} à cette date`,
    errDate: 'Saisis une date de naissance valide.',
    riseLbl: 'Ascendant',
    unkLbl: 'heure inconnue',
    hSame: o => `Veinard : le ciel est d’accord. Le Soleil était vraiment <span class="real">${o}</span>.`,
    hDiff: (o, r) => `On t’a dit <span class="old">${o}</span>. Le Soleil était <span class="real">${r}</span>.`,
    dHead: (d, m) => `${d}. La Lune est ${m}.`,
    dSun: (c, i, n) => `Le Soleil est ${c}, jour ${i} sur ${n}.`,
    dMoonHi: (tm, a, dn, c) => `Au plus haut à ${tm}, à ${a}° au-dessus de l’horizon ${dn ? 'nord' : 'sud'}, ${c}.`,
    pHead: (dm, c, ts) => [`Le ${dm}, le Soleil se trouvait ${c}.`, `Le ${dm}, le Soleil se trouve ${c}.`, `Le ${dm}, le Soleil se trouvera ${c}.`][ts],
    share: (r, m, a) => `Mon vrai ciel : Soleil ${r}, Lune ${m}${a ? `, ascendant ${a}` : ''}.`,
    cRise: 'Ascendant',
    cRiseAt: x => `Se lève vers ${x}.`,
    inC: (s, n) => ZOD_S[s] ? ['en', n] : ['dans la constellation', dde(n)],
    yBCE: n => `${n} av. J.-C.`, yCE: y => `${y} apr. J.-C.`,
    langL: 'Langue',
    fPlaceHint: 'Commence à taper une ville ou un village…', fSearching: 'Recherche…', fNoRes: 'Aucun lieu trouvé',
    errPlace: 'Choisis un lieu parmi les suggestions, ou saisis des coordonnées.',
    tabEvents: 'Événements célestes',
    exBtn: 'Enregistrer l’image de la carte', exTitle: 'Mon vrai ciel de naissance',
    evPlT: 'Les planètes cette nuit', evPlSub: p => `Vues depuis ${p}. Les horaires concernent les heures noires de cette nuit.`,
    evBest: (tm, dir, a) => `Le mieux vers ${tm}, à ${a}° de hauteur ${vers(dir)}.`,
    evNot: 'Invisible cette nuit : trop près du Soleil ou sous l’horizon.',
    evEve: 'Ciel du soir', evMorn: 'Ciel du matin', evAll: 'Visible presque toute la nuit',
    evEye: 'À l’œil nu', evBino: 'Jumelles nécessaires', evScope: 'Télescope nécessaire',
    evMag: m => `magnitude ${m}`, evFact: 'Une autre anecdote', evDyk: 'Le savais-tu ?',
    ecT: 'Éclipses', ecSub: 'Les prochaines éclipses visibles depuis ton lieu.',
    ecName: (body, kind) => `Éclipse ${body === 'sun' ? 'solaire' : 'lunaire'} ${{ partial: 'partielle', annular: 'annulaire', total: 'totale', penumbral: 'pénombrale' }[kind]}`,
    ecSol: (p, tm) => `Jusqu’à ${p} % du Soleil caché, maximum à ${tm}.`,
    ecLun: (tm, a) => `Maximum à ${tm}, avec la Lune à ${a}° au-dessus de l’horizon.`,
    ecIn: d => d === 0 ? 'aujourd’hui' : d === 1 ? 'demain' : `dans ${d} jours`,
    ecWarn: 'Ne regarde jamais le Soleil sans lunettes d’éclipse certifiées, même s’il est presque entièrement caché.',
    ecNone: 'Aucune éclipse visible d’ici dans les trois prochaines années.',
    ecBirthT: 'Ton éclipse de naissance',
    ecBirth: (name, date, d) => d === 0 ? `Il y a eu une éclipse le jour même de ta naissance : ${name.charAt(0).toLowerCase() + name.slice(1)}, ${date}.` : `L’éclipse la plus proche de ta naissance : ${name.charAt(0).toLowerCase() + name.slice(1)} du ${date}, ${Math.abs(d)} jours ${d < 0 ? 'avant' : 'après'} ta naissance.`,
    ecWhere: (lat, lon) => `Sa trajectoire était centrée près de ${lat}, ${lon}.`,
    enT: 'Rencontres rapprochées', enSub: 'Quand la Lune, le Soleil ou une planète passe près d’un trésor du ciel profond.',
    enBirthT: 'À ta naissance', enNextT: 'Dans les 60 prochains jours',
    enNone: 'Aucune rencontre rapprochée à ta naissance : le ciel a gardé une distance polie.', enNoneSoon: 'Rien ne passe tout près dans les 60 prochains jours.',
    enOcc: (b, o) => `${b} occulte ${o}`, enNear: (b, o, d) => `${b} passe à ${d}° de ${o}`, enTow: (b, o, d) => `${b} pointe vers ${o}, à ${d}°`,
    enMeans: 'Pour toi', enImg: 'Image', enChart: 'Carte du ciel', enOn: d => `le ${d}`,
    pgLink: 'Guides des constellations', pgLinkSub: 'Vraies dates, anecdotes et horoscope des 13 constellations sur le chemin du Soleil.',
    pgTitle: n => `${n} : vraies dates du Soleil, anecdotes et horoscope`,
    pgDesc: (n, a, b) => `${n} : le Soleil y est vraiment du ${a} au ${b}. Vraies dates d’après les limites de l’UAI, mythes, étoiles, objets du ciel profond et horoscope recalculé.`,
    pgDates: y => `Quand le Soleil est vraiment ici (${y})`, pgSign: 'Dates du signe astrologique',
    pgNoSign: 'Absente de l’horoscope : le zodiaque à douze signes la saute.',
    pgWidth: (w, d) => `${w}° du chemin du Soleil, environ ${d} jours.`, pgArea: a => `${a} degrés carrés de ciel`,
    pgStars: 'Étoiles les plus brillantes', pgObjs: 'À voir', pgMyth: 'La légende', pgFact: 'Une vraie anecdote',
    pgHoro: 'L’horoscope', pgSunL: 'Soleil ici', pgMoonL: 'Lune ici', pgRiseL: 'Ascendant ici', pgStyle: 'Ici, les planètes agissent',
    pgCta: 'Trouve ton vrai signe', pgOthers: 'Les autres constellations', pgHome: 'Calculateur',
    stWas: 'Le Soleil était',
    card: ['N', 'E', 'S', 'O'],
    mapQ: ['planétarium', 'observatoire astronomique', 'club d’astronomie'],
    mLabel: (a, b, pa, pb, name) => `${cap(poss(pa))} ${a} et ${art(pb)} ${b} ${name ? dde(name) : 'de l’autre personne'}`
  },
  con: {
    Ari: { n: 'Bélier', ess: 'commencer des choses et en finir environ 40 %', moon: 'l’impulsion, plus un avis tranché sur cette impulsion', rise: 'déjà à moitié sorti', fact: 'Petite et faible. Le zodiaque « commence » ici parce que l’équinoxe de mars se trouvait dans le Bélier il y a environ 2000 ans. Il a depuis glissé dans les Poissons.', myth: 'Le bélier à la toison d’or qui emporta Phrixos en sécurité par-delà la mer. Sa toison devint le trésor que Jason et les Argonautes partirent chercher.' },
    Tau: { n: 'Taureau', ess: 'patience, confort et un en-cas dans chaque sac', moon: 'la routine, les plaids moelleux et ne pas être pressé', rise: 'calme, solide, peut-être inébranlable', fact: 'Abrite les amas des Pléiades et des Hyades, et la géante rouge Aldébaran, l’œil du Taureau.', myth: 'Zeus déguisé en taureau blanc emporte la princesse Europe par-delà la mer jusqu’en Crète. Seule la moitié avant du taureau est dessinée dans le ciel.' },
    Gem: { n: 'Gémeaux', ess: 'toujours deux onglets ouverts dans la tête', moon: 'la conversation ; le silence te démange', rise: 'tu parles vite, tu changes de sujet encore plus vite', fact: 'Castor et Pollux marquent les têtes des jumeaux. Pluton a été découvert ici en 1930.', myth: 'Les jumeaux Castor et Pollux. Quand le mortel Castor mourut, l’immortel Pollux demanda à partager son immortalité, et les frères alternent depuis entre les Enfers et l’Olympe.' },
    Cnc: { n: 'Cancer', ess: 'protecteur en silence, nostalgique à voix haute', moon: 'la maison, les souvenirs et le groupe de discussion familial', rise: 'tendre, mais avec une carapace', fact: 'La constellation zodiacale la plus faible. Son joyau est l’amas de la Crèche, M44, visible à l’œil nu.', myth: 'Le crabe qu’Héra envoya distraire Héraclès pendant son combat contre l’Hydre. Il l’écrasa du pied, et Héra le plaça parmi les étoiles pour sa loyauté.' },
    Leo: { n: 'Lion', ess: 'de la chaleur, projecteur inclus', moon: 'être apprécié, à voix haute', rise: 'tu entres dans une pièce, et la pièce le remarque', fact: 'Régulus est presque exactement sur l’écliptique, la Lune passe donc régulièrement devant.', myth: 'Le lion de Némée, dont aucune arme ne pouvait percer la peau. Héraclès l’étrangla lors de son premier travail et porta ensuite sa peau comme armure.' },
    Vir: { n: 'Vierge', ess: 'un grand morceau de ciel et une liste de tâches encore plus grande', moon: 'l’ordre ; un bureau rangé est ton langage de l’amour', rise: 'posée, observatrice, a déjà repéré la coquille', fact: 'La plus grande constellation zodiacale : le Soleil y passe environ 45 jours. Derrière l’Épi se trouve l’amas de galaxies de la Vierge.', myth: 'Une déesse des moissons, souvent Astrée ou Perséphone, tenant un épi de blé. Le nom de son étoile la plus brillante, Spica, veut dire exactement cela : épi.' },
    Lib: { n: 'Balance', ess: 'l’équilibre, après trois jours ouvrés de réflexion', moon: 'l’harmonie ; les conflits vident ta batterie', rise: 'charmante, diplomate, difficile à lire', fact: 'Ses étoiles étaient autrefois les pinces du Scorpion : Zubenelgenubi signifie « la pince du sud ».', myth: 'La seule figure du zodiaque qui soit un objet et non une créature : la balance de la justice, tenue par Astrée juste à côté, dans la Vierge. Ses étoiles étaient autrefois les pinces du Scorpion.' },
    Sco: { n: 'Scorpion', ess: 'de l’intensité en format compact', moon: 'la profondeur ou rien', rise: 'une surface calme au-dessus d’un lac très profond', fact: 'Le Soleil le traverse en une semaine environ. Son cœur est Antarès, une supergéante rouge des centaines de fois plus large que le Soleil.', myth: 'Le scorpion qui tua le grand chasseur Orion. Les dieux les placèrent aux deux bouts du ciel, si bien qu’Orion se couche quand le Scorpion se lève.' },
    Oph: { n: 'Ophiuchus', ess: 'énergie de guérisseur, allure de rebelle ; tu as toujours été le 13e invité', moon: 'réparer les choses, et les gens, qu’ils l’aient demandé ou non', rise: 'mystérieux ; personne ne te trouve dans son appli d’horoscope', fact: 'Le Serpentaire, associé au guérisseur Asclépios. La supernova de Kepler de 1604 et l’étoile de Barnard s’y trouvent.', myth: 'Asclépios, un guérisseur si doué qu’il ramenait les morts à la vie. Zeus le foudroya pour que les mortels restent mortels, puis le plaça dans le ciel tenant un serpent, encore aujourd’hui symbole de la médecine.' },
    Sgr: { n: 'Sagittaire', ess: 'viser le centre de la galaxie, littéralement', moon: 'la liberté et un billet d’avion', rise: 'optimiste, bruyant, prépare déjà le prochain voyage', fact: 'L’Archer pointe vers le centre de la Voie lactée et Sgr A*, le trou noir photographié par l’EHT en 2022.', myth: 'Un centaure archer, souvent Crotos, l’inventeur du tir à l’arc, qui vise le cœur du Scorpion. Pour les astronomes, sa flèche indique le centre de notre galaxie.' },
    Cap: { n: 'Capricorne', ess: 'grimper lentement, sûrement, avec de bonnes chaussures', moon: 'les objectifs ; les émotions sont prévues pour jeudi', rise: 'sérieux au début, drôle une fois qu’on te connaît', fact: 'Une chèvre marine héritée de la tradition céleste babylonienne, et la deuxième constellation zodiacale la plus faible après le Cancer.', myth: 'Une chèvre marine, mi-chèvre mi-poisson, héritée de la tradition babylonienne. Les Grecs racontaient que Pan sauta dans le Nil et devint à moitié poisson pour échapper au monstre Typhon.' },
    Aqr: { n: 'Verseau', ess: 'des idées originales, livrées un peu trop tôt', moon: 'l’indépendance ; tu aimes l’humanité, les gens c’est plus compliqué', rise: 'sympathique, un peu extraterrestre', fact: 'Il abrite la nébuleuse de l’Hélice, l’une des nébuleuses planétaires les plus proches. L’« ère du Verseau » commence quand l’équinoxe y arrive, vers 2600.', myth: 'Ganymède, le jeune Troyen que Zeus emporta sur l’Olympe pour servir à boire aux dieux. Dans le ciel, il renverse une jarre dont l’eau coule vers le Poisson austral.' },
    Psc: { n: 'Poissons', ess: 'rêver à l’aquarelle ; l’équinoxe habite ici désormais', moon: 'l’intuition, la musique et les longues douches', rise: 'doux, insaisissable, un peu ailleurs', fact: 'Le point de l’équinoxe de mars, où commence le « signe du Bélier », se trouve aujourd’hui en réalité dans les Poissons.', myth: 'Aphrodite et son fils Éros se changèrent en poissons et s’attachèrent avec une corde pour ne pas se perdre en fuyant Typhon.' }
  },
  cn: { Cet: 'Baleine', Ori: 'Orion', Sex: 'Sextant', Aur: 'Cocher', Peg: 'Pégase', Sct: 'Écu de Sobieski', Crv: 'Corbeau', Crt: 'Coupe', Hya: 'Hydre', Ser: 'Serpent', Her: 'Hercule', Boo: 'Bouvier', CMi: 'Petit Chien', Aql: 'Aigle', Eri: 'Éridan', Mon: 'Licorne', PsA: 'Poisson austral', Lup: 'Loup', CrA: 'Couronne australe', Com: 'Chevelure de Bérénice', LMi: 'Petit Lion', Lyn: 'Lynx', Tri: 'Triangle', And: 'Andromède', Per: 'Persée', Cen: 'Centaure', Mic: 'Microscope', Sge: 'Flèche', Equ: 'Petit Cheval', Del: 'Dauphin', Vul: 'Petit Renard', CrB: 'Couronne boréale', Lyr: 'Lyre', Cyg: 'Cygne', Lac: 'Lézard' },
  pl: { Sun: ['Soleil', 'essence'], Moon: ['Lune', 'émotions'], Mercury: ['Mercure', 'esprit'], Venus: ['Vénus', 'amour'], Mars: ['Mars', 'élan'], Jupiter: ['Jupiter', 'chance'], Saturn: ['Saturne', 'discipline'], Uranus: ['Uranus', 'rébellion'], Neptune: ['Neptune', 'rêves'], Pluto: ['Pluton', 'transformation'] },
  rd: {
    Ari: { st: ['tête la première, avant que les autres aient fini de réfléchir', 'comme le premier domino', 'à plein volume, sans échauffement'], do: ['Lance le truc', 'Monte les marches deux par deux'], dont: ['Envoyer le message énervé', 'Laisser douze projets à 40 %'] },
    Tau: { st: ['lentement, à fond et avec des en-cas', 'avec la patience d’un glacier', 'seulement le ventre plein'], do: ['Achète la bonne huile d’olive', 'Prends une longue pause déjeuner'], dont: ['Te laisser presser', 'Sauter le dessert'] },
    Gem: { st: ['dans deux directions à la fois', 'avec commentaires en direct', 'via trois groupes de discussion à la fois'], do: ['Réponds aux messages', 'Apprends une anecdote bizarre'], dont: ['Ouvrir un 47e onglet', 'Finir les phrases des autres'] },
    Cnc: { st: ['depuis une carapace très douillette', 'comme une recette de famille', 'avec une très longue mémoire'], do: ['Appelle ta mère', 'Fais une soupe'], dont: ['Relire de vieux messages à 2 h du matin', 'Te cacher dans ta carapace toute la semaine'] },
    Leo: { st: ['fort, chaleureusement et devant un public', 'comme si une caméra tournait', 'avec un grand cœur en or'], do: ['Mets le truc qui brille', 'Fais un compliment à voix haute'], dont: ['Attendre les applaudissements', 'Monopoliser la musique'] },
    Vir: { st: ['avec une liste et une liste de secours', 'avec une précision codée par couleurs', 'après avoir lu le mode d’emploi, deux fois'], do: ['Range un tiroir', 'Fais le tableur'], dont: ['Corriger les fautes des autres', 'Replanifier le plan'] },
    Lib: { st: ['après avoir pesé le pour et le contre, deux fois', 'avec des manières impeccables', 'seulement quand tout est esthétiquement aligné'], do: ['Choisis le restaurant', 'Achète des fleurs'], dont: ['Demander l’avis de cinq personnes', 'Dire oui juste pour avoir la paix'] },
    Sco: { st: ['intensément, sur un créneau très court', 'avec un visage impassible', 'tout ou rien'], do: ['Dis la chose honnête', 'Creuse un seul sujet à fond'], dont: ['Tenir les comptes', 'Regarder le profil de ton ex'] },
    Oph: { st: ['hors script, comme le 13e invité qui a apporté le meilleur cadeau', 'avec des mains de guérisseur et le timing d’un rebelle', 'calmement, comme un charmeur de serpents'], do: ['Aide quelqu’un qui n’a rien demandé', 'Enfreins une petite règle'], dont: ['Expliquer ton signe à chaque soirée', 'Vouloir réparer tout le monde'] },
    Sgr: { st: ['en visant loin, souvent le centre de la galaxie', 'avec un sac à dos toujours à moitié prêt', 'avec optimisme et des flèches de rechange'], do: ['Réserve le voyage', 'Cherche la Voie lactée cette nuit'], dont: ['Promettre ce que tu ne peux pas tenir', 'Raconter tout l’itinéraire'] },
    Cap: { st: ['pas à pas, en montée, sans jamais sauter la séance jambes', 'comme un placement à long terme', 'avec un plan sur cinq ans'], do: ['Fais d’abord la tâche ennuyeuse', 'Achète de bonnes chaussures'], dont: ['Planifier tes émotions', 'Répondre aux mails du boulot le dimanche'] },
    Aqr: { st: ['d’une façon que les gens comprendront dans une dizaine d’années', 'sur ta propre fréquence', 'pour le bien de l’humanité, en général'], do: ['Partage l’idée bizarre', 'Rejoins un club'], dont: ['L’expliquer comme si les autres étaient à la traîne', 'Disparaître une semaine'] },
    Psc: { st: ['à l’aquarelle, au fil du courant', 'au feeling, pas à la carte', 'comme une chanson qu’on n’arrive pas à arrêter de fredonner'], do: ['Écoute un album du début à la fin', 'Va nager'], dont: ['Ignorer le réveil', 'Absorber l’humeur de tout le monde'] }
  },
  os: { Cet: 'comme une baleine : rarement, mais en grand', Ori: 'comme un chasseur au port impeccable', Sex: 'avec précision, instruments de mesure en main', Aur: 'depuis le siège du conducteur', Peg: 'sur des ailes, en dépassant parfois la cible', Sct: 'derrière un excellent bouclier', Crv: 'avec ruse, comme un corbeau qui a un plan', Crt: 'depuis une coupe toujours à moitié pleine', Hya: 'avec obstination ; on coupe un problème, deux repoussent', Ser: 'en douceur, en contournant chaque obstacle', Her: 'comme s’il s’agissait de l’un des douze travaux', Aql: 'de très haut', Boo: 'avec constance, en menant tout vers le but', CMi: 'avec loyauté, comme un petit chien' },
  lead: { Mercury: 'Tu penses et tu parles', Venus: 'Tu aimes', Mars: 'Tu fonces vers ce que tu veux,', Jupiter: 'Tu grandis', Saturn: 'Tu portes les responsabilités', Uranus: 'Tu enfreins les règles', Neptune: 'Tu rêves éveillé', Pluto: 'Tu te réinventes' },
  gen: { do: 'Lève les yeux cette nuit', dont: 'Oublier de lever les yeux' },
  phases: ['Nouvelle lune', 'Premier croissant', 'Premier quartier', 'Lune gibbeuse croissante', 'Pleine lune', 'Lune gibbeuse décroissante', 'Dernier quartier', 'Dernier croissant'],
  why: [['Précession', 'Les signes se comptent à partir de l’équinoxe de mars, une convention fixée il y a environ deux mille ans, quand le Soleil de l’équinoxe se trouvait dans le Bélier. L’axe de la Terre oscille comme une toupie qui ralentit, un tour complet tous les ~25 800 ans, ce qui a déplacé l’équinoxe d’environ 30° le long du zodiaque, jusque dans les Poissons. Les signes ont suivi l’équinoxe ; les étoiles, elles, n’ont pas bougé.'], ['Des constellations inégales', 'En 1930, l’Union astronomique internationale a adopté des limites officielles, tracées par Eugène Delporte, qui découpent le ciel en 88 régions. Le long du chemin du Soleil, elles varient beaucoup : la Vierge couvre environ 44° d’écliptique, le Scorpion moins de 7°. Le Soleil s’attarde environ 45 jours dans la Vierge et traverse le Scorpion en une semaine environ.'], ['Ophiuchus', 'Entre le Scorpion et le Sagittaire, le chemin du Soleil traverse Ophiuchus, le Serpentaire, pendant environ 18 jours, à peu près du 30 novembre au 18 décembre. Le zodiaque à douze signes, hérité de l’astronomie babylonienne, avait besoin de douze pas égaux de 30° pour coller aux mois : un treizième n’a jamais trouvé sa place.'], ['Hors de la bande', 'L’orbite de la Lune est inclinée d’environ 5° sur l’écliptique, celle de Pluton d’environ 17° : la Lune passe donc régulièrement par Orion et la Baleine, et Pluton s’écarte bien davantage. La carte du ciel les signale par « hors du zodiaque ».']],
  how: ['Les positions viennent d’Astronomy Engine (Don Cross), une bibliothèque libre vérifiée face à NOVAS et aux éphémérides du JPL à environ une minute d’arc près. Tout tourne dans ton navigateur ; rien de ce que tu saisis ne quitte cette page.', 'Pour chaque objet, l’appli prend sa position apparente vue depuis ton lieu de naissance à cet instant, puis cherche la constellation officielle avec la méthode de Roman (1987) : la position est précessée à l’époque B1875, celle où les limites de Delporte sont tracées en lignes d’ascension droite et de déclinaison constantes.', '« Selon l’astrologie » utilise le zodiaque tropical habituel : la longitude écliptique géocentrique à la date, découpée en douze signes de 30° à partir de l’équinoxe. La constellation ascendante est celle du point de l’écliptique sur l’horizon est, l’équivalent astronomique de l’ascendant astrologique. L’heure de naissance est convertie en UTC grâce à la base historique des fuseaux horaires de ton navigateur, heure d’été comprise.'],
  dom: { Sun: 'l’attention et l’énergie', Moon: 'l’humeur et l’instinct', Mercury: 'les messages, les projets et les conversations', Venus: 'l’amour, les goûts et l’argent', Mars: 'l’élan et le tempérament', Jupiter: 'la chance et la croissance', Saturn: 'les devoirs et les limites' },
  aspn: ['en conjonction avec', 'en sextile avec', 'au carré de', 'en trigone avec', 'en opposition à'],
  aspv: [d => `Au premier plan : ${d}.`, d => `Une petite ouverture : ${d}. Saisis-la.`, d => `Frictions : ${d}. Respire avant de répondre.`, d => `Ça coule tout seul : ${d}.`, d => `Tiraillé entre deux pôles : ${d}. Cherche le juste milieu.`],
  nat: { Sun: 'ton Soleil', Moon: 'ta Lune', Asc: 'ton ascendant' },
  pdom: { SunSun: 'identité', MoonMoon: 'rythme émotionnel', SunMoon: 'soin et réconfort', MoonSun: 'soin et réconfort', VenusMars: 'alchimie', MarsVenus: 'alchimie', VenusVenus: 'goûts et tendresse', MercuryMercury: 'votre façon de parler' },
  pvibe: ['fusion, même longueur d’onde', 'une étincelle amicale', 'des frictions qui gardent l’intérêt', 'ça coule tout seul', 'les contraires s’attirent'],
  verd: ['Écrit dans les (vraies) étoiles.', 'Signal fort, très peu de bruit.', 'Intéressant. À explorer avec curiosité.', 'Des contraires, avec des devoirs.'],
  dir8: ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'],
  facts: {
    Mercury: ['Une année sur Mercure dure 88 jours terrestres, mais un jour d’un lever de Soleil à l’autre en dure 176.', 'La température passe d’environ 430 °C le jour à −180 °C la nuit.', 'Elle n’a aucune lune et presque pas d’atmosphère.', 'Son noyau de fer s’étend sur environ 85 % du rayon de la planète.', 'C’est la planète la plus proche du Soleil, mais pas la plus chaude : c’est Vénus.', 'Des cratères proches de ses pôles, jamais éclairés par le Soleil, abritent de la glace d’eau.', 'La lente rotation de son orbite a été l’une des premières confirmations de la relativité générale d’Einstein.', 'Elle est un peu plus grande que notre Lune et plus petite que Ganymède, la lune de Jupiter.', 'Elle ne s’éloigne jamais à plus d’environ 28° du Soleil : cherche-la bas dans le crépuscule.', 'La sonde MESSENGER de la NASA l’a survolée en orbite de 2011 à 2015 ; BepiColombo, de l’ESA et de la JAXA, est la prochaine visiteuse.'],
    Venus: ['Un jour sur Vénus (243 jours terrestres) dure plus longtemps que son année (225 jours).', 'Elle tourne à l’envers : là-bas, le Soleil se lève à l’ouest.', 'Sa surface est à environ 465 °C, assez pour faire fondre le plomb.', 'La pression au sol est environ 92 fois celle de la Terre, comme à 900 m sous la mer.', 'Ses nuages sont faits de gouttelettes d’acide sulfurique.', 'Après la Lune, c’est l’objet naturel le plus brillant du ciel nocturne.', 'Elle est presque la jumelle de la Terre en taille : 95 % de notre diamètre.', 'Elle a des phases comme la Lune ; leur observation par Galilée a soutenu le modèle héliocentrique.', 'L’atterrisseur soviétique Venera 13 a survécu 127 minutes à sa surface en 1982.', 'Elle n’a ni lune ni champ magnétique global.'],
    Mars: ['L’Olympus Mons culmine à environ 22 km, soit à peu près deux fois et demie l’Everest.', 'Le canyon Valles Marineris s’étend sur environ 4000 km.', 'Sa couleur rouge vient de l’oxyde de fer, la rouille, contenu dans sa poussière.', 'Un jour martien dure environ 24 heures et 40 minutes.', 'Ses deux petites lunes, Phobos et Déimos, sont peut-être des astéroïdes capturés ou des débris d’un impact.', 'Phobos se rapproche lentement en spirale et se brisera d’ici quelques dizaines de millions d’années.', 'Des tempêtes de poussière peuvent recouvrir toute la planète pendant des semaines.', 'Sa gravité vaut environ 38 % de celle de la Terre.', 'De la glace d’eau se trouve dans ses calottes polaires et sous sa surface.', 'Tous les 26 mois, la Terre dépasse Mars, qui brille alors au maximum.'],
    Jupiter: ['Elle est plus de deux fois plus massive que toutes les autres planètes réunies.', 'La Grande Tache rouge est une tempête plus large que la Terre, observée au moins depuis les années 1830.', 'Un jour y dure moins de 10 heures, le plus court de toutes les planètes.', 'Ses quatre plus grandes lunes ont été découvertes par Galilée en 1610.', 'Ganymède est la plus grande lune du Système solaire, plus grande que Mercure.', 'Io est le monde volcaniquement le plus actif connu.', 'Europe cache un océan salé sous sa croûte de glace.', 'Elle possède de faibles anneaux, découverts par Voyager 1 en 1979.', 'Son champ magnétique est le plus puissant de toutes les planètes.', 'La lumière du Soleil met environ 43 minutes à l’atteindre.'],
    Saturn: ['Elle est moins dense que l’eau : elle flotterait dans une baignoire assez grande.', 'Ses anneaux s’étendent sur plus de 270 000 km mais ne font pour l’essentiel qu’une dizaine de mètres d’épaisseur.', 'Les anneaux sont surtout faits de glace d’eau.', 'Un courant-jet en forme d’hexagone entoure son pôle Nord.', 'Sa lune Titan a une atmosphère épaisse et des lacs de méthane liquide.', 'Sa lune Encelade projette dans l’espace de l’eau venue d’un océan caché.', 'Elle a plus de lunes connues que toute autre planète.', 'Les vents près de son équateur atteignent environ 1800 km/h.', 'Galilée a vu les anneaux en 1610 mais les a pris pour des « oreilles » ; Huygens les a expliqués des décennies plus tard.', 'Tous les 13 à 15 ans, les anneaux se présentent par la tranche et disparaissent presque.'],
    Uranus: ['Elle est inclinée de 98° : elle roule autour du Soleil.', 'Chaque pôle reçoit environ 42 ans de lumière, puis 42 ans d’obscurité.', 'C’est la première planète découverte au télescope, par William Herschel en 1781.', 'Herschel voulait l’appeler « l’Étoile de George », en l’honneur du roi George III.', 'Sa couleur bleu-vert vient du méthane, qui absorbe la lumière rouge.', 'Elle a l’atmosphère planétaire la plus froide, jusqu’à environ −224 °C.', 'Ses lunes portent les noms de personnages de Shakespeare et d’Alexander Pope.', 'Ses 13 anneaux connus ont été découverts en 1977, quand ils ont masqué la lumière d’une étoile.', 'Une seule sonde l’a visitée : Voyager 2, en 1986.', 'Vers la magnitude 5,7, elle est tout juste visible à l’œil nu sous un ciel très noir.'],
    Neptune: ['Elle a d’abord été trouvée par le calcul : prédite par Le Verrier et repérée par Galle en 1846.', 'Galilée l’a probablement vue dès 1612 et l’a notée comme une étoile.', 'Elle a les vents les plus rapides du Système solaire, plus de 2000 km/h.', 'Une année neptunienne dure environ 165 ans terrestres.', 'Sa plus grande lune, Triton, tourne à l’envers et a sans doute été capturée dans la ceinture de Kuiper.', 'Triton a des geysers d’azote.', 'Seule Voyager 2 l’a visitée, en 1989.', 'Elle émet environ 2,6 fois plus d’énergie qu’elle n’en reçoit du Soleil.', 'La lumière du Soleil met environ quatre heures à l’atteindre.', 'Elle est trop faible pour l’œil nu : il faut des jumelles ou un télescope.']
  },
  dso: {
    pleiades: { n: 'Les Pléiades (M45)', ty: 'Amas ouvert · 444 années-lumière', f: ['L’un des amas d’étoiles les plus proches, né il y a environ 100 millions d’années.', 'La plupart des gens voient six étoiles ; sous un ciel noir, on en compte plus d’une douzaine. Au Japon, on l’appelle Subaru.'], hs: 'Tu rassembles : une planète ici illumine ton cercle d’amis et ton talent pour réunir les gens.' },
    hyades: { n: 'Les Hyades et Aldébaran', ty: 'Amas ouvert · 153 années-lumière', f: ['L’amas ouvert le plus proche de la Terre, il dessine le V de la tête du Taureau.', 'Aldébaran n’en fait pas partie : elle est devant, à moins de la moitié de la distance.'], hs: 'Tu appartiens à ta bande tout en t’en démarquant.' },
    crab: { n: 'Nébuleuse du Crabe (M1)', ty: 'Rémanent de supernova · 6500 années-lumière', f: ['Les débris d’une étoile dont l’explosion a été notée par des astronomes chinois en 1054.', 'En son cœur, un pulsar tourne 30 fois par seconde.'], hs: 'Transformation après un grand boum : tu te reconstruis plus vite et plus brillant qu’on ne l’attend.' },
    m35: { n: 'M35', ty: 'Amas ouvert · 2800 années-lumière', f: ['Un riche amas de centaines d’étoiles aux pieds des Gémeaux.', 'Dans le même champ du télescope se trouve NGC 2158, un amas bien plus vieux et plus lointain.'], hs: 'Tu vois le détail et la vue d’ensemble d’un seul regard.' },
    beehive: { n: 'Amas de la Crèche (M44)', ty: 'Amas ouvert · 577 années-lumière', f: ['À l’œil nu, une tache brumeuse ; la lunette de Galilée l’a résolue en une quarantaine d’étoiles.', 'Des planètes ont été découvertes autour de plusieurs de ses étoiles.'], hs: 'Affairé, productif, doux : une planète ici transforme ton énergie en travail d’équipe.' },
    regulus: { n: 'Régulus', ty: 'Étoile · 79 années-lumière', f: ['Le « petit roi » tourne si vite qu’il est renflé à l’équateur.', 'Il est presque sur l’écliptique : la Lune et les planètes passent souvent près de lui.'], hs: 'Une touche royale : diriger te vient naturellement quand cette étoile s’allume.' },
    leo1: { n: 'Groupe Leo I (M95, M96, M105)', ty: 'Groupe de galaxies · 35 millions d’années-lumière', f: ['Trois galaxies brillantes à quelques degrés les unes des autres, sous le ventre du Lion.', 'Un anneau géant d’hydrogène, l’anneau du Lion, entoure une partie du groupe.'], hs: 'L’union fait la force : tes meilleures idées grandissent quand tu les partages avec un petit groupe de confiance.' },
    leotrio: { n: 'Triplet du Lion', ty: 'Galaxies en interaction · 35 millions d’années-lumière', f: ['M65, M66 et NGC 3628 se tiraillent par la gravité.', 'NGC 3628, la « galaxie du Hamburger », traîne une queue de marée arrachée par la rencontre.'], hs: 'Tu t’épanouis dans les amitiés animées et un brin de rivalité amicale.' },
    virgo: { n: 'Amas de la Vierge et M87', ty: 'Amas de galaxies · 54 millions d’années-lumière', f: ['Plus de mille galaxies, le cœur de notre Superamas local.', 'Le trou noir de M87 a été le tout premier photographié, par l’Event Horizon Telescope en 2019.'], hs: 'Tu regardes loin : tu perçois la structure plus vaste derrière le chaos du quotidien.' },
    sombrero: { n: 'Galaxie du Sombrero (M104)', ty: 'Galaxie spirale · 30 millions d’années-lumière', f: ['Vue presque par la tranche, sa bande de poussière ressemble au bord d’un chapeau.', 'Son trou noir central pèse environ un milliard de Soleils.'], hs: 'Du style et du fond : une surface calme et élégante qui cache une vraie profondeur.' },
    spica: { n: 'L’Épi (Spica)', ty: 'Étoile double · 250 années-lumière', f: ['Deux étoiles chaudes tournent l’une autour de l’autre en quatre jours, si proches qu’elles sont toutes deux ovoïdes.', 'Hipparque a découvert la précession en partie en comparant la position de Spica à des relevés plus anciens.'], hs: 'Temps de la moisson : les efforts semés plus tôt sont prêts à porter leurs fruits.' },
    antares: { n: 'Antarès et les nuages de Rho Ophiuchi', ty: 'Supergéante rouge · 550 années-lumière', f: ['Placée à la place du Soleil, Antarès engloutirait l’orbite de Mars.', 'Juste à côté, les nuages de Rho Ophiuchi forment l’une des pouponnières d’étoiles les plus proches, à environ 400 années-lumière.'], hs: 'Grand cœur, grandes émotions : l’intensité devient ton carburant plutôt que ta tempête.' },
    lagoon: { n: 'Nébuleuse de la Lagune (M8)', ty: 'Nébuleuse de formation d’étoiles · environ 5000 années-lumière', f: ['Un nuage d’hydrogène lumineux où des étoiles naissent en ce moment même.', 'Depuis un site sombre, elle est visible à l’œil nu comme une faible tache grise.'], hs: 'Incubation créative : quelque chose de neuf se forme ; laisse-lui de l’espace avant de le montrer.' },
    trifid: { n: 'Nébuleuse Trifide (M20)', ty: 'Nébuleuse · environ 5000 années-lumière', f: ['Trois types de nébuleuse en une : en émission, par réflexion et obscure.', 'Des bandes sombres de poussière la divisent en trois lobes, d’où son nom.'], hs: 'Tes multiples facettes : fougueux, doux et mystérieux le même jour.' },
    gc: { n: 'Centre galactique (Sgr A*)', ty: 'Trou noir supermassif · 26 000 années-lumière', f: ['Un trou noir d’environ quatre millions de masses solaires occupe le centre de la Voie lactée.', 'Les étoiles en orbite autour de lui ont révélé sa masse, un travail récompensé par le prix Nobel de physique 2020.'], hs: 'Gravité : les gens gravitent autour de toi ; utilise cette attraction avec sagesse.' },
    m22: { n: 'M22', ty: 'Amas globulaire · 10 600 années-lumière', f: ['L’un des tout premiers amas globulaires découverts, en 1665.', 'Il contient même une nébuleuse planétaire, une rareté dans un amas globulaire.'], hs: 'Sagesse ancienne : demande à quelqu’un de plus âgé ; sa réponse sera meilleure que prévu.' },
    saturnneb: { n: 'Nébuleuse de Saturne (NGC 7009)', ty: 'Nébuleuse planétaire', f: ['L’enveloppe lumineuse d’une étoile semblable au Soleil en fin de vie, nommée pour sa forme annelée.', 'William Herschel l’a découverte en 1782.'], hs: 'Les belles fins : lâcher quelque chose d’ancien fait de la place pour ton prochain chapitre.' },
    helix: { n: 'Nébuleuse de l’Hélice (NGC 7293)', ty: 'Nébuleuse planétaire · 700 années-lumière', f: ['L’une des nébuleuses planétaires les plus proches, surnommée « l’Œil de Dieu ».', 'Son anneau principal mesure environ deux années-lumière.'], hs: 'Être vu : quelqu’un te prête plus d’attention que tu ne le crois.' },
    phantom: { n: 'Galaxie Fantôme (M74)', ty: 'Galaxie spirale · 32 millions d’années-lumière', f: ['Une spirale « à grand dessin » vue presque parfaitement de face.', 'Elle est réputée faible pour sa taille, d’où son nom.'], hs: 'Présence discrète : ton influence agit mieux en coulisses.' }
  }
};
})();

Object.assign(I18N.fr.t, {
  cRise: 'Vrai ascendant', riseLbl: 'Ascendant', riseSub: 'constellation levante',
  riseExp: 'La constellation qui se levait à l’horizon est, sur le chemin du Soleil, au moment de ta naissance : la version réelle de l’ascendant astrologique.',
  fRemember: 'Mémoriser mes données sur cet appareil', fNew: 'Nouveau thème',
  fCoordHint: 'Utilise des degrés décimaux. Le nord et l’est sont positifs, le sud et l’ouest négatifs. Exemple : Đakovo 45.31, 18.41 · New York 40.71, −74.01. Tu peux coller les deux nombres dans la première case.',
  tabEvents: 'Le ciel ce soir', genT: 'Les planètes de ta génération', genSub: 'Ces planètes avancent lentement : tu partages leur position avec la plupart des gens nés à la même période.', exT1: 'Signe tropical (horoscope classique)', exD1: 'Douze parts égales de 30°, comptées depuis l’équinoxe de mars. Un calendrier, pas le ciel.',
  exT2: 'Constellation (vrai horoscope)', lgOld: 'Signes tropicaux, tous de 30° (horoscope classique)', lgReal: 'Constellations de l’UAI, largeurs réelles (vrai horoscope)', domePlay: '▶ Animer le ciel', domePause: '❚❚ Pause', exD2: 'Les vraies étoiles derrière le Soleil : treize régions de largeurs différentes, aux limites officielles de l’UAI.',
  readT: 'Comment lire la carte',
  readL: ['Anneau extérieur : les 12 signes tropicaux, chacun de 30° exactement.', 'Anneau intérieur : les 13 vraies constellations, chacune aussi large qu’en réalité.', 'Secteur coloré : la constellation où se trouvait le Soleil à ta naissance.', 'Moitié inférieure ombrée\u00a0: le ciel sous l’horizon à ta naissance. Le point orange à gauche est l’est, où se levait ton vrai ascendant. Les deux n’apparaissent que si tu indiques l’heure de naissance.', 'Cercles : le Soleil, la Lune et les planètes à leurs vraies positions. Touche ou survole pour les détails. L’année est au centre.']
});

I18N.fr.hz = {
  rel: (mi, s) => {
    const n = ['', 'une constellation', 'deux constellations', 'trois constellations', 'quatre constellations', 'cinq constellations'];
    if (s === 0) return `Aujourd’hui, la Lune est ${mi}, la même constellation que ton Soleil à ta naissance.`;
    if (s === 6 || s === 7) return `Aujourd’hui, la Lune est ${mi}, de l’autre côté du ciel par rapport à ton Soleil.`;
    return s < 6 ? `Aujourd’hui, la Lune est ${mi}, ${n[s]} devant ton Soleil.` : `Aujourd’hui, la Lune est ${mi}, ${n[13 - s]} derrière ton Soleil.`;
  },
  lead: (P, k, np, short) => {
    const x = { Sun: 'ton Soleil', Moon: 'ta Lune', Asc: 'ton ascendant' }[np];
    return [`${P} passe sur ${x}`, `${P} donne un petit coup de pouce à ${x}`, `${P} crée une tension avec ${x}`, `${P} travaille en harmonie avec ${x}`, `${P} fait face à ${x}`][k] + (short ? '' : '.');
  },
  aspName: ['conjonction', 'sextile', 'carré', 'trigone', 'opposition'],
  zone: [
    ['L’énergie est de ton côté ; aujourd’hui, il s’agit de toi et de tes projets.', 'Aujourd’hui, tu te reconnais plus que d’habitude, alors montre-le.', 'Le bon moment pour te mettre en premier.', 'Les nouveaux départs ont aujourd’hui une force particulière.', 'Aujourd’hui, ta présence se fait sentir.'],
    ['L’accent est mis sur l’argent, les objets et le confort.', 'Le bon moment pour mettre de l’ordre dans tes finances ou t’offrir un petit plaisir.', '-Ton corps réclame un peu de calme et de bonne nourriture.', 'Réfléchis à ce qui vaut vraiment la peine, en argent et en temps.', 'Un petit achat pourrait te faire très plaisir.'],
    ['Une journée pour les messages, les appels et les petites sorties.', 'Aujourd’hui, parler avec les gens autour de toi vaut le coup.', 'La curiosité mène la danse, alors apprends quelque chose de nouveau.', 'Quelqu’un du travail ou du quartier pourrait te faire rire.', 'Une courte promenade t’éclaircit les idées aujourd’hui.'],
    ['La maison et la famille réclament ton attention.', '-Le bon moment pour ranger ou passer une soirée tranquille chez toi.', 'Donne des nouvelles à quelqu’un de ta famille.', 'Les racines et les souvenirs comptent plus que d’habitude aujourd’hui.', 'Rends ton espace un peu plus douillet.'],
    ['+Une journée pour le plaisir, le jeu et la créativité.', '+Flirter et sortir, c’est facile aujourd’hui.', '+Fais quelque chose juste parce que c’est amusant.', 'Une idée créative demande à être essayée aujourd’hui.', '+Sors et ris ; aujourd’hui, ça compte comme productif.'],
    ['L’accent est mis sur le travail, la routine et la santé.', 'Le bon moment pour vider ta liste de tâches.', 'Un peu d’ordre aujourd’hui apporte beaucoup de calme.', 'Les petites habitudes font de grandes choses aujourd’hui.', 'Prends soin de ton corps : eau, nourriture, mouvement.'],
    ['La journée appartient aux autres : partenaires, amis et collègues.', 'Les relations sont au premier plan, alors écoute plus que tu ne parles.', 'Quelqu’un de proche a besoin de ton attention.', 'Aujourd’hui, coopérer t’emmène plus loin qu’agir en solo.', 'Ce que les autres te renvoient aujourd’hui en dit long sur toi.'],
    ['Une journée pour les conversations profondes et l’argent partagé.', 'Ce qui est sous la surface remonte au jour.', 'Le bon moment pour lâcher quelque chose qui te freine.', 'Une conversation sincère aujourd’hui peut améliorer une relation.', 'Jette un œil aux comptes et obligations communs.'],
    ['Ton regard porte loin : voyages, études, vue d’ensemble.', 'Le bon moment pour préparer un voyage ou t’inscrire à un cours.', 'Une idée venue d’une source inattendue vaut de l’or aujourd’hui.', 'Lis quelque chose qui élargit ta vision.', 'Parler avec quelqu’un d’une autre culture t’enrichit aujourd’hui.'],
    ['Carrière et réputation sont au premier plan.', 'Le bon moment pour te montrer à ceux qui décident.', 'Avance vers un objectif à long terme, même d’un petit pas.', 'Tes efforts au travail sont plus visibles que d’habitude aujourd’hui.', 'Demande-toi où tu veux être dans un an.'],
    ['+Les amis et les groupes apportent une bonne énergie.', '+Le bon moment pour se voir ou pour un projet commun.', 'Ton idée pourrait plaire à tout le groupe.', 'Donne des nouvelles à quelqu’un que tu ne vois plus depuis longtemps.', 'Les envies partagées se réalisent plus facilement aujourd’hui.'],
    ['-Une journée pour le repos, le retrait et les rêves.', '-Tu as besoin d’un peu de temps pour toi pour recharger tes batteries.', '-Ton intuition est forte ; note tes rêves.', '-Doucement et en silence, c’est le bon rythme aujourd’hui.', '-Le bon moment pour méditer, marcher ou te coucher tôt.'],
    ['Un cycle touche à sa fin, alors termine ce qui est resté ouvert.', '-Ralentir est malin aujourd’hui, pas paresseux.', 'Prépare le terrain pour un nouveau départ.', 'Range, raye et clos les vieux sujets.', '-Prends ton temps avant de te lancer dans du nouveau.']
  ],
  tr: {
    Sun: {
      conj: ['+Aujourd’hui, les projecteurs sont sur toi, que ça te plaise ou non.', '+Tu as plus d’énergie que d’habitude ; mets-la dans quelque chose qui t’appartient.', 'Le bon moment pour dire ce que tu veux, clairement et à voix haute.', 'Une journée pour être qui tu es, sans t’excuser.', '+Les gens te remarquent plus facilement aujourd’hui, alors profites-en.', 'Tes objectifs ont le vent en poupe aujourd’hui.'],
      good: ['Les choses vont dans ton sens sans trop forcer.', 'Aujourd’hui, les gens remarquent plus facilement ce que tu fais bien.', 'Ta confiance est au beau fixe ; utilise-la pour une chose que tu repousses.', 'Te montrer comme tu es est facile, et ça plaît.', 'Une petite réussite aujourd’hui pourrait illuminer toute ta semaine.', 'Un bon moment pour montrer à quelqu’un ce sur quoi tu travailles.'],
      hard: ['Tu pourrais te heurter à l’ego de quelqu’un, ou au tien.', '-La fatigue arrive plus vite que d’habitude, alors ne t’épuise pas dans les drames des autres.', 'Ce que tu veux et ce qu’on attend de toi ne coïncident pas aujourd’hui. Choisis.', 'Tu n’as pas à prouver à tout le monde que tu as raison aujourd’hui.', '-Si tout semble lent, ne force pas.', 'Quelqu’un pourrait remettre ton plan en question ; écoute, puis décide.']
    },
    Moon: {
      conj: ['Aujourd’hui, les émotions sont à fleur de peau, et c’est normal.', 'Ton intuition est vive, alors fie-toi à ta première impression.', '-Tu as besoin de chaleur et de familier, alors offre-le-toi.', 'Aujourd’hui, tu sens plus facilement ce dont tu as vraiment besoin.', 'Aujourd’hui, ton humeur dépend beaucoup de ton entourage, alors choisis bien ta compagnie.', '-Une soirée à la maison te tente plus que d’habitude aujourd’hui.'],
      good: ['Ton humeur est calme et tu t’entends facilement avec les gens.', 'Le bon moment pour parler avec quelqu’un de proche.', 'Aujourd’hui, les petites choses améliorent facilement la journée.', 'Comprendre les autres est facile aujourd’hui, alors montre-le.', 'Aujourd’hui, tu te sens bien dans ta peau.', 'Quelqu’un pourrait te faire une jolie surprise aujourd’hui.'],
      hard: ['Ton humeur peut faire des bonds, alors pas de grande décision à la hâte.', 'Aujourd’hui, les petites choses t’agacent plus que d’habitude.', 'Si quelque chose te dérange, dis-le calmement au lieu de ruminer.', '-Tu as besoin de plus de repos que tu ne le crois aujourd’hui.', 'Ne prends pas à cœur l’humeur des autres.', 'Les émotions parlent fort, mais rien ne t’oblige à les écouter toutes.']
    },
    Mercury: {
      conj: ['Ton esprit va vite : note tes idées avant qu’elles ne s’envolent.', 'Le bon moment pour un message, un appel ou un accord important.', 'Beaucoup de paroles et d’informations, alors garde l’essentiel.', 'Aujourd’hui, tu trouves facilement les bons mots.', 'Ta curiosité est forte ; pose les questions qui t’intéressent.', 'Un bon moment pour étudier ou lire quelque chose de nouveau.'],
      good: ['Aujourd’hui, tes mots tombent juste.', 'Étudier, planifier et faire de la paperasse te sont faciles.', 'Une conversation pourrait régler quelque chose en suspens depuis longtemps.', 'Aujourd’hui, négociations et accords se passent en douceur.', 'Aujourd’hui, les gens suivent facilement tes explications.', 'Une petite idée née d’une discussion pourrait devenir quelque chose de grand.'],
      hard: ['Relis ton message deux fois avant de l’envoyer.', 'Aujourd’hui, il est facile de mal comprendre ou qu’on te comprenne mal.', 'Ne signe rien sans vérifier et ne te dispute pas par messages.', 'Vérifie horaires et adresses ; les petites erreurs guettent.', 'Si une discussion tourne en rond, arrête et reprends demain.', 'La technique pourrait faire des siennes, alors sauvegarde ton travail.']
    },
    Venus: {
      conj: ['+Aujourd’hui, ton charme est au sommet et quelqu’un le remarquera.', '+La journée idéale pour quelque chose de beau : amis, musique, bonne table.', '+Tu attires les gens sans effort, alors dis oui à l’invitation.', 'Aujourd’hui, il est facile de voir la beauté des petites choses.', 'Un bon moment pour dire à quelqu’un ce qu’il représente pour toi.', 'Aujourd’hui, ton goût est particulièrement sûr ; fais-lui confiance.'],
      good: ['Les relations sont fluides, c’est donc le bon moment pour un rendez-vous ou une réconciliation.', 'Aujourd’hui, ton goût est infaillible, pour les choses comme pour les gens.', 'Aujourd’hui, une petite attention vaut plus que d’habitude.', 'Un compliment que tu fais aujourd’hui te reviendra.', 'Aujourd’hui, argent et plaisir sont en équilibre.', 'Quelqu’un veut te faire plaisir aujourd’hui ; laisse-le faire.'],
      hard: ['Attention aux achats impulsifs ; ton porte-monnaie te remerciera.', 'Un peu de jalousie ou un malentendu pourrait surgir dans une relation.', 'N’attends pas que les autres devinent ce que tu veux ; dis-le.', 'Ne mesure pas l’amour à des détails aujourd’hui ; tout le monde a de mauvais jours.', 'L’envie de confort pourrait te détourner de tes obligations.', 'Si tu as l’impression que quelqu’un t’ignore, demande avant de conclure.']
    },
    Mars: {
      conj: ['+Tu as de l’énergie pour trois ; dirige-la avant qu’elle ne te dirige.', '+La journée idéale pour t’entraîner, déplacer des meubles ou une tâche difficile.', '+Le courage est là, alors utilise-le pour le premier pas.', '+Aujourd’hui, tu te mets facilement en route ; surveille juste ton rythme.', 'Ta patience est plus courte que d’habitude, alors choisis tes combats.', '+Une chose que tu repousses depuis longtemps peut être réglée d’un coup aujourd’hui.'],
      good: ['+Ce que tu commences aujourd’hui a un bel élan.', '+Tu peux briser une résistance qui te freine depuis longtemps.', '+Un bon moment pour le sport et tout ce qui demande de la détermination.', 'Aujourd’hui, ta détermination donne confiance aux autres.', '+Aujourd’hui, ton corps est en forme ; profites-en.', 'Aujourd’hui, tu finis facilement ce que tu commences.'],
      hard: ['Tu as la mèche courte, alors compte jusqu’à dix avant de répondre.', 'Ne te presse pas, ni dans la circulation ni dans les discussions.', 'Transforme la colère en mouvement, pas en message.', 'Attention aux blessures pendant le sport ; échauffe-toi bien.', 'Quelqu’un pourrait te provoquer ; rien ne t’oblige à répondre.', 'Aujourd’hui, l’impatience coûte plus qu’elle ne rapporte.']
    },
    Jupiter: {
      conj: ['Aujourd’hui, les occasions arrivent d’elles-mêmes, alors dis oui.', 'L’optimisme est au sommet ; rêve grand, mais note un plan.', 'Un bon moment pour apprendre quelque chose de nouveau ou préparer un voyage.', 'Des portes restées fermées pourraient s’entrouvrir.', 'Aujourd’hui, le sentiment que tout peut s’améliorer est fondé.', 'Aujourd’hui, un grand projet trouve une base solide.', 'Quelqu’un de plus expérimenté pourrait t’ouvrir la voie.', 'Aujourd’hui, croire en toi ouvre de nouvelles possibilités.', 'Une bonne période pour réfléchir à la suite.', 'Aujourd’hui, tu vois plus facilement la vue d’ensemble, et elle est belle.'],
      good: ['Aujourd’hui, la chance te donne un petit coup de pouce.', 'Quelqu’un pourrait t’offrir son aide ou t’annoncer une bonne nouvelle.', 'Aujourd’hui, la générosité te revient avec intérêts.', 'Ce que tu lances en ce moment grandit facilement.', 'Un bon moment pour demander une augmentation, une chance ou une recommandation.', 'Aujourd’hui, les gens disent plus volontiers oui à tes idées.', 'Un petit investissement en toi rapporte maintenant.', 'Aujourd’hui, ton optimisme est contagieux.', 'Un voyage ou un cours pourrait t’apporter plus que prévu.', 'Aujourd’hui, tu trouves facilement des alliés.'],
      hard: ['Attention à ne pas promettre plus que tu ne peux tenir.', 'Aujourd’hui, il est facile d’en faire trop, avec la nourriture, l’argent ou les projets.', 'Bonne idée, trop grosse bouchée ; découpe-la en petites étapes.', 'N’achète pas quelque chose juste parce que c’est en promo.', 'Aujourd’hui, trop d’assurance pourrait masquer les détails.', 'Ne dis pas oui à tout ; choisis ce que tu veux vraiment.', 'L’optimisme, c’est bien, mais vérifie les chiffres.', 'Si quelque chose paraît trop beau, demande deux fois.', 'Les grands projets demandent aussi du petit travail ennuyeux.', 'Veille à ce que les attentes des autres ne dépassent pas ce que tu peux faire.']
    },
    Saturn: {
      conj: ['Une journée pour les choses sérieuses et les décisions à long terme.', 'La responsabilité pèse plus que d’habitude, mais tu construis quelque chose de durable.', 'Aujourd’hui, la structure aide ; fais un planning et tiens-le.', 'Cette période demande de la patience, mais récompense la persévérance.', 'Les limites que tu poses maintenant te protégeront longtemps.', 'C’est le moment de régler ce que tu repousses sans cesse.', 'Les résultats arrivent lentement, mais ils restent.', '-Aujourd’hui, moins c’est mieux ; concentre-toi sur une seule chose.', 'Aujourd’hui, une conversation sérieuse peut clarifier beaucoup de choses.', 'Fixe-toi un objectif clair pour ce mois-ci.'],
      good: ['Aujourd’hui, la patience paie : pas lents, bases solides.', 'Un bon moment pour mettre de l’ordre dans tes obligations et tes échéances.', 'Quelqu’un de plus expérimenté pourrait te donner un conseil utile.', 'L’effort que tu fournis maintenant se verra plus tard.', 'Aujourd’hui, la discipline te vient plus facilement que d’habitude.', 'Les accords conclus aujourd’hui seront solides.', 'Une bonne période pour épargner et planifier.', 'Aujourd’hui, les gens apprécient ta fiabilité.', 'Un vieil engagement pourrait enfin se clore.', 'Aujourd’hui, avec calme et méthode, tu vas loin.'],
      hard: ['Aujourd’hui, les obstacles sont lents, mais pas permanents.', 'L’impression que tout est plus difficile va passer, alors n’abandonne pas.', 'Ne prends pas en charge les obligations des autres juste parce que personne d’autre ne le fait.', 'Les échéances pressent ; commence par le plus important.', '-N’en demande pas trop à toi-même ; le repos fait partie du travail.', 'Aujourd’hui, une critique peut piquer, mais elle contient du vrai.', 'Si quelque chose prend du retard, ce n’est pas forcément ta faute.', 'Aujourd’hui, les règles ne sont pas de ton côté, alors patiente.', 'Une décision que tu repousses ne deviendra pas plus facile en attendant.', 'Aujourd’hui, l’entêtement ne fait que ralentir les choses.']
    }
  },
  phase: { 0: 'C’est la nouvelle lune, un bon moment pour un nouveau départ ou une nouvelle habitude.', 4: 'C’est la pleine lune : les choses remontent à la surface et l’énergie est forte.' },
  quiet: ['Aucune influence planétaire forte sur ton thème aujourd’hui, alors la journée est à toi de la façonner.', '-Le ciel ne t’impose rien aujourd’hui ; place à la routine et au repos.', 'Une journée calme sans influence forte ; profites-en pour ce que tu aimes.', 'Aujourd’hui, les planètes te laissent les mains libres.', 'Sans grande influence aujourd’hui, tout dépend de toi.'],
  todayBody: { Sun: 'Le Soleil', Moon: 'La Lune' }
};
Object.assign(I18N.fr.t, {
  profT: n => `Ton profil : ${n}`, strT: 'Points forts', wkT: 'Attention à', loveT: 'Amour', workT: 'Travail',
  needTime: 'Pour un horoscope plus détaillé, indique ton heure de naissance. Sans elle, impossible de trouver ton vrai ascendant, et la Lune peut être décalée d’une constellation.'
});
I18N.fr.life = {
  Ari: { p: 'Le Bélier donne le départ dans le ciel. Tu te lances en tête et tu réfléchis en route, et ton enthousiasme entraîne les autres. Tu aimes les défis, les résultats rapides et les réponses franches. Attendre est ton activité la moins aimée.', s: ['courage', 'esprit d’initiative', 'franchise'], w: ['impatience', 'colère facile', 'projets inachevés'], l: 'Ton cœur s’emballe vite et tu le montres ouvertement. Il te faut quelqu’un qui suive le rythme et ne joue pas avec tes sentiments.', k: 'Tu donnes le meilleur de toi quand il faut lancer quelque chose. Les nouveaux projets, la vente et le sport te vont bien, comme tout ce qui a un début clair.' },
  Tau: { p: 'Le Taureau est constant et sensuel. Tu construis lentement et tu gardes ce que tu bâtis. Le confort, la bonne table, la beauté et la fiabilité comptent pour toi, et on te fait confiance parce que tu ne changes pas d’avis chaque semaine.', s: ['patience', 'loyauté', 'sens pratique'], w: ['entêtement', 'résistance au changement', 'possessivité'], l: 'Tu prends ton temps au début, puis ta fidélité ne bouge plus. Tu montres ton amour par l’attention, la présence et les petits conforts.', k: 'Tu sais t’y prendre avec l’argent, les matières et les projets longs : la finance, l’artisanat, la cuisine et le design te réussissent.' },
  Gem: { p: 'Les Gémeaux sont curieux et rapides. Tu collectionnes idées, personnes et faits, et tu les relies plus vite que la plupart. L’ennui est ton ennemi, la conversation ton carburant, et tu vois presque tout sous deux angles.', s: ['curiosité', 'esprit', 'adaptabilité'], w: ['agitation', 'attention dispersée', 'indécision'], l: 'Il te faut un partenaire qui soit aussi un ami et un bon interlocuteur. L’étincelle dans la tête passe en premier.', k: 'Il te faut un travail plein d’échanges et de changement. Les médias, l’enseignement et la vente te captivent plus que la routine.' },
  Cnc: { p: 'Le Cancer est le protecteur. Tu sens l’ambiance avant que quiconque ne parle et tu te souviens de tout. La maison, la famille et tes proches passent en premier, et derrière la carapace il y a beaucoup de tendresse.', s: ['empathie', 'loyauté', 'attention aux autres'], w: ['humeur changeante', 'rancune', 'repli dans ta carapace'], l: 'Quand tu te sens en sécurité, tu te donnes entièrement. Il te faut de la chaleur, de la fiabilité et un vrai foyer.', k: 'Tu te sens à ta place là où l’on prend soin des gens et de la mémoire : dans la santé, l’éducation, l’hôtellerie ou l’histoire.' },
  Leo: { p: 'Le Lion est chaleureux et généreux. Tu illumines une pièce et tu aimes que la pièce le remarque. La fierté, la générosité et la loyauté coulent dans tes veines ; tu diriges naturellement et tu protèges les tiens avec force.', s: ['générosité', 'confiance en soi', 'chaleur'], w: ['fierté', 'besoin d’attention', 'entêtement'], l: 'La romance et la générosité te viennent naturellement. Tu veux de l’admiration et tu la rends au centuple.', k: 'Un rôle visible te va bien, que ce soit pour diriger une équipe, monter sur scène, enseigner ou donner la direction créative.' },
  Vir: { p: 'La Vierge est l’analyste. Tu remarques des détails qui échappent aux autres et tu aimes les choses bien faites. Tu aides volontiers, sans te vanter, et tu travailles avec précision ; tu montres ton amour en réparant, en améliorant et en prenant soin.', s: ['précision', 'serviabilité', 'fiabilité'], w: ['perfectionnisme', 'inquiétudes', 'autocritique'], l: 'Tu montres ton amour par des actes, pas par des discours. Il te faut quelqu’un qui remarque les petites choses que tu fais.', k: 'On t’apprécie là où la précision compte. Les sciences, la santé, l’édition et l’analyse ont besoin de ton œil attentif.' },
  Lib: { p: 'La Balance est la diplomate. Tu vois tous les côtés, tu tiens à la justice et à la beauté, et tu sais mettre les gens à l’aise. L’harmonie compte pour toi, parfois plus que d’avoir gain de cause.', s: ['sens de la justice', 'charme', 'sens du beau'], w: ['indécision', 'fuite des conflits', 'envie de plaire à tous'], l: 'Le couple est central pour toi. Tu veux l’égalité, l’élégance et le respect mutuel.', k: 'Tu sais concilier des envies différentes sans négliger la forme. C’est un atout en droit, en design, en médiation et avec les clients.' },
  Sco: { p: 'Le Scorpion est intense et concentré. Tu vas au fond des choses ou pas du tout, tu vois à travers les apparences et tu gardes bien tes secrets. Ta loyauté va jusqu’au bout, et après chaque crise tu te transformes au lieu de te briser.', s: ['profondeur', 'détermination', 'loyauté'], w: ['jalousie', 'secret', 'pensée tout ou rien'], l: 'Tu aimes totalement et passionnément. La confiance passe avant tout, et tu n’oublies jamais une trahison.', k: 'Ce qui échappe aux autres t’attire. Les enquêtes, la psychologie, la médecine et la finance t’offrent de la profondeur, et tu gardes ton calme en temps de crise.' },
  Oph: { p: 'Ophiuchus est le guérisseur et l’outsider. Le zodiaque astrologique a laissé cette constellation de côté, et toi aussi tu te sens souvent un peu hors des cases habituelles. Ce qui t’attire, c’est le savoir, la réparation de ce qui est cassé et la transgression des règles absurdes.', s: ['instinct de guérison', 'curiosité', 'indépendance'], w: ['agitation', 'goût du secret', 'envie de réparer tout le monde autour de toi'], l: 'Tu cherches quelqu’un qui accepte toutes tes facettes. Tu protèges avec force et tu attends de la franchise.', k: 'Tu aimes comprendre ce qui ne va pas et comment y remédier. La médecine, les sciences, la thérapie et la recherche te conviennent donc bien.' },
  Sgr: { p: 'Le Sagittaire est l’explorateur. Tu vises loin, littéralement le centre de la galaxie, et tu aimes la liberté, les voyages et les grandes idées. Ta franchise peut être brusque, et ton optimisme fait tenir les autres debout.', s: ['optimisme', 'franchise', 'goût d’apprendre'], w: ['agitation', 'brusquerie', 'promettre trop'], l: 'Il te faut de la liberté et un partenaire qui soit aussi compagnon d’aventure.', k: 'Ton travail doit te laisser la place de grandir. Les voyages, l’enseignement, l’édition et les sciences t’apportent l’ampleur que tu cherches.' },
  Cap: { p: 'Le Capricorne est le grimpeur. Tu te fixes des objectifs lointains et tu les atteins pas à pas, avec un humour pince-sans-rire en chemin. La responsabilité et l’ambition sont fortes chez toi ; tu gagnes la confiance lentement et tu la gardes.', s: ['discipline', 'sens des responsabilités', 'endurance'], w: ['bourreau de travail', 'pessimisme', 'froideur sous stress'], l: 'Tu prends l’engagement au sérieux. Tu montres ton amour par la stabilité et des projets à long terme.', k: 'Tu construis patiemment ce qui demande des années. Le management, l’ingénierie et le droit récompensent ta persévérance.' },
  Aqr: { p: 'Le Verseau est l’original. Tu penses en avance sur ton temps, tu tiens à la justice pour tous et tu défends ton indépendance. Tu t’entends bien avec beaucoup de monde, mais tu ne t’ouvres qu’à peu de gens.', s: ['originalité', 'idéalisme', 'indépendance'], w: ['distance émotionnelle', 'entêtement', 'rébellion pour la rébellion'], l: 'Chez toi, l’amour commence souvent par l’amitié. Il te faut de l’espace, de la franchise et un partenaire que ton indépendance ne dérange pas.', k: 'Tu t’intéresses à ce qui arrive et à ce qui sert au plus grand nombre. La technologie, les sciences et le militantisme te vont bien.' },
  Psc: { p: 'Les Poissons sont les rêveurs. Tu ressens ce que ressentent les autres, tu vis à moitié dans ton imaginaire et tu trouves du sens dans la musique, l’art et les petites gentillesses. Tendresse et intuition sont tes forces, et tu t’adaptes à presque tous les courants.', s: ['empathie', 'imagination', 'intuition'], w: ['fuite de la réalité', 'limites floues', 'absorber l’humeur des autres'], l: 'Tu aimes avec romantisme et sans réserve. Il te faut de la tendresse et quelqu’un qui protège ta sensibilité.', k: 'Tu donnes le plus là où l’imagination rencontre le soin des autres : dans l’art, la musique, la santé ou le travail social.' }
};

Object.assign(I18N.fr.t, {
  mTitle: 'Votre entente sous le vrai ciel',
  mNone: 'Vos planètes ne forment aucun angle serré. Pas de grande friction ni de rôles écrits d’avance : tout dépend de vous.',
  mHow: 'Le pourcentage vient des angles entre le Soleil, la Lune, Mercure, Vénus et Mars des deux thèmes, et de l’entente entre les constellations de vos Soleils. C’est un jeu, qui ne dit rien d’une vraie relation.',
  mWho: 'Ce que chaque personne apporte', mBoth: 'Ce que vous avez en commun', mDyn: 'Comment vous vous entendez', mLinks: 'Les liens entre vos thèmes',
  mNoT: 'Il manque une heure de naissance : la Lune de cette personne n’est donc pas comptée dans le score.',
  core: 'Ton Soleil', moonL: 'Ta Lune', riseL: 'Première impression', doT: 'À essayer', dontT: 'À éviter',
  riseExp: 'Cette constellation se levait à l’horizon est au moment de ta naissance.',
  noon: 'heure de naissance inconnue, calcul fait pour midi',
  dQuiet: 'Aujourd’hui, aucune planète ne forme d’angle serré avec ton Soleil, ta Lune ou ton ascendant.',
  dNote: 'Un transit est l’angle entre une planète aujourd’hui et le Soleil, la Lune ou l’ascendant au moment de ta naissance.',
  foot: 'Les positions sont calculées. Les horoscopes sont là pour le plaisir.', privT: 'Vie privée'
});
I18N.fr.how[0] = 'Les positions viennent d’Astronomy Engine (Don Cross), une bibliothèque libre vérifiée face à NOVAS et aux éphémérides du JPL à environ une minute d’arc près. Tout est calculé dans ton navigateur.';
I18N.fr.priv = 'La date et l’heure de naissance restent sur ton appareil et s’effacent quand tu fermes l’onglet, sauf si tu choisis de mémoriser tes données. Si un lieu n’est pas dans notre liste, le texte saisi est envoyé à Photon (komoot) pour la recherche. Les photos se chargent directement depuis l’ESO, l’ESA, la NASA et NOIRLab. Il n’y a ni cookies ni pistage.';
I18N.fr.v4 = {
  near: n => `Cette constellation est hors du trajet du Soleil, nous lisons donc la plus proche qui s’y trouve : ${n}.`,
  big: [
    ['Tu commences pendant que les autres en discutent encore. Finir, c’est une autre histoire.', 'Tes émotions arrivent vite et repartent vite. Tu as besoin de pouvoir les montrer tout de suite.', 'Tu donnes une impression directe et énergique, comme si tu étais déjà en route.'],
    ['Tu choisis ce qui dure : des gens de confiance, de bons repas et ton propre rythme.', 'La routine et les lieux familiers t’apaisent. Si quelqu’un te presse, tu ralentis.', 'Tu dégages du calme et de la fiabilité, et on voit vite qu’il n’est pas facile de te faire bouger.'],
    ['Tu t’intéresses un peu à tout et tu réfléchis mieux à voix haute, en parlant.', 'Tu comprends une émotion seulement après l’avoir racontée. Les longs silences t’agitent.', 'Tu donnes une impression vive et bavarde, et tu changes de sujet avant que les autres suivent.'],
    ['Tu prends soin des tiens et tu retiens des détails que les autres ont oubliés depuis longtemps.', 'C’est chez toi que tu te sens le plus en sécurité. Quand quelque chose te blesse, tu te replies au lieu de le dire.', 'Tu donnes une impression douce et prudente, et tu t’ouvres une fois que tu sais à qui tu as affaire.'],
    ['Tu apportes de la chaleur au groupe et tu aimes que l’on remarque tes efforts.', 'Tu as besoin d’entendre qu’on t’apprécie. Le sous-entendu ne suffit pas.', 'Tu dégages de l’assurance, et on te remarque dès que tu entres.'],
    ['Tu vois ce qui cloche et tu n’as pas de repos avant de l’avoir réglé.', 'L’ordre t’apaise. Quand quelque chose te préoccupe, tu ranges et tu fais des listes.', 'Tu donnes une impression posée et attentive, comme quelqu’un qui a lu le mode d’emploi.'],
    ['L’équité et le bon goût comptent pour toi, et tu décides seulement après avoir écouté tout le monde.', 'Les disputes t’épuisent, alors tu cèdes parfois juste pour avoir la paix.', 'Tu donnes une impression polie et pleine de charme. Ce que tu penses vraiment, on l’apprend plus tard.'],
    ['Le superficiel ne t’intéresse pas. Quand tu choisis quelque chose, tu vas jusqu’au bout.', 'Tu ressens beaucoup et tu montres peu. Tu donnes rarement ta confiance, et elle se regagne difficilement.', 'Tu dégages du calme et un peu de mystère, et on devine qu’il y a autre chose.'],
    ['La curiosité te mène hors des sentiers battus, vers tout ce qu’il faut comprendre ou réparer.', 'Pouvoir aider t’apaise. Pense quand même à toi.', 'Tu donnes une impression singulière et un peu secrète, et les autres peinent à te cerner.'],
    ['Tu regardes toujours vers le prochain voyage, la prochaine idée ou le prochain projet, avec la conviction que ça ira.', 'Tu as besoin de liberté. Dès qu’on te retient trop fort, tu cherches la sortie.', 'Tu donnes une impression ouverte et gaie, et tu parles facilement à des inconnus.'],
    ['Tu choisis les objectifs les plus durs et tu les atteins avec patience, pas à pas.', 'Tu préfères ne pas parler d’émotions. Tu montres ton affection en faisant quelque chose d’utile.', 'Au début, tu donnes une impression sérieuse. Ton humour se révèle à ceux qui restent.'],
    ['Tu penses autrement que ton entourage, et cela ne te gêne pas s’il leur faut un peu de temps.', 'Tu as besoin de ton espace et tu réfléchis à une émotion avant de la montrer.', 'Tu donnes une impression amicale, avec un peu de distance.'],
    ['Tu perçois des humeurs et des nuances qui échappent aux autres, et ton imagination ne s’éteint jamais.', 'Tu absorbes facilement l’humeur des autres, il te faut donc régulièrement du temps pour toi.', 'Tu donnes une impression douce et un peu absente, comme si tu écoutais ta propre musique.']
  ],
  pl3: [
    ['Tu décides vite et tu dis ce que tu penses, parfois avant d’avoir fini ta pensée.', 'Quand quelqu’un te plaît, tu le montres tout de suite et sans jouer.', 'Tu travailles mieux par élans courts et intenses. Attendre t’agace.'],
    ['Tu réfléchis lentement et à fond, et tu changes rarement d’avis.', 'Tu aimes avec constance. Les gens fiables et les choses bien faites t’attirent.', 'Tu mets du temps à démarrer, puis tu ne lâches pas. Ta colère vient tard et dure longtemps.'],
    ['Tu apprends vite, tu sautes d’un sujet à l’autre et tu as toujours une question de plus.', 'Une bonne conversation te séduit. L’ennui te refroidit plus vite qu’une dispute.', 'Tu fais plusieurs choses à la fois et tu règles les conflits par les mots.'],
    ['Des conversations, tu retiens surtout la sensation, pas seulement les mots.', 'Tu montres ton amour en prenant soin : tu cuisines, tu appelles, tu n’oublies pas les dates.', 'Tu atteins tes buts par des détours, et tu te bats le plus quand tu défends les tiens.'],
    ['Tu parles avec conviction et tu transmets facilement ton enthousiasme.', 'Tu aimes de façon généreuse et visible, et tu attends autant d’attention en retour.', 'La fierté te porte. Tu donnes le maximum quand le résultat est le tien et qu’on le voit.'],
    ['Tu remarques les erreurs et les détails, et tu veux des informations exactes.', 'Tu montres ton amour par de petits gestes qui allègent la journée de quelqu’un.', 'Tu travailles avec soin et ténacité. Le travail à moitié fait te dérange.'],
    ['Tu pèses les deux côtés avant de parler, et les décisions arrivent parfois tard.', 'En amour, tu cherches l’équilibre, de bonnes manières et quelqu’un avec qui tout est simple.', 'Tu préfères négocier qu’attaquer, mais l’injustice te met en mouvement.'],
    ['Tu poses des questions jusqu’à obtenir la vraie réponse.', 'Tu aimes entièrement ou pas du tout, et la confiance compte plus pour toi que le romantisme.', 'Tu as une endurance énorme et tu gardes tes projets pour toi jusqu’à ce qu’ils soient prêts.'],
    ['Tu relies des savoirs de domaines différents et tu n’acceptes jamais un « c’est comme ça ».', 'Les gens hors du commun t’attirent, tout comme les relations où l’on apprend.', 'Tu agis quand quelque chose est à réparer, même si personne ne l’a demandé.'],
    ['Tu vois l’ensemble et tu parles franchement, parfois plus que ce n’est confortable.', 'Tu aimes avec légèreté et humour. Il te faut quelqu’un qui part en voyage avec toi.', 'Tu t’enthousiasmes facilement et tu pars aussitôt. Les petits détails te ralentissent.'],
    ['Tu penses de façon pratique : quoi faire, dans quel ordre et pour quand.', 'En amour tu avances avec prudence, mais quand tu t’engages, tu vois loin.', 'Tu gères tes forces sur la durée et tu arrives là où d’autres ont abandonné.'],
    ['Tu trouves des solutions par des chemins inhabituels et tu aimes les sujets dont personne ne parle encore.', 'Chez toi, l’amour commence par l’amitié, et sans liberté il refroidit vite.', 'Une idée te fait bouger, pas un ordre.'],
    ['Tu penses en images et en impressions : tu sens certaines choses mieux que tu ne les expliques.', 'Tu aimes avec tendresse et romantisme, et tu préfères parfois ne pas voir les défauts.', 'Tu travailles par vagues : avec l’inspiration tu vas loin, sans elle tu démarres difficilement.']
  ],
  gp: {
    Jupiter: 'Dans l’horoscope, Jupiter montre où les choses te viennent plus facilement.', Saturn: 'Saturne montre où tu apprends la patience et la responsabilité.',
    Uranus: 'Uranus décrit ce que ta génération a changé et contre quoi elle s’est révoltée.', Neptune: 'Neptune décrit ce dont ta génération a rêvé.', Pluto: 'Pluton décrit les grands bouleversements vécus par ta génération.'
  },
  span: (p, c, a, b) => `Traversée de cette constellation : ${a} – ${b}. Tu partages cette position avec la plupart des personnes nées à cette période.`,
  rel: [
    'Le Bélier apporte de l’initiative et de la franchise. Il lui faut quelqu’un qui ne se vexe pas pour un mot trop rapide.',
    'Le Taureau apporte de la stabilité et de la tendresse au quotidien. Il lui faut du temps, et il n’aime pas les changements brusques.',
    'Les Gémeaux apportent la conversation, l’humour et des idées neuves. Il leur faut une compagnie qui suive leur rythme.',
    'Le Cancer apporte du soin et le sentiment d’être chez soi. Il doit savoir que personne ne rira de sa sensibilité.',
    'Le Lion apporte de la chaleur, de la joie et de la générosité. Il a besoin que l’on remarque ses efforts.',
    'La Vierge apporte de l’attention et une aide concrète. Il lui faut quelqu’un qui sache que ses remarques ne sont pas des attaques.',
    'La Balance apporte du tact et de l’écoute. Il lui faut quelqu’un qui lui demande ce qu’elle veut vraiment.',
    'Le Scorpion apporte de la loyauté et de la profondeur. Il lui faut une franchise totale, dès le début.',
    'L’Ophiuchus apporte de la curiosité et l’envie d’aider. Il lui faut quelqu’un qui s’occupe aussi de lui.',
    'Le Sagittaire apporte de la gaieté et de l’aventure. Il lui faut la liberté de partir parfois de son côté.',
    'Le Capricorne apporte de la fiabilité et un projet à long terme. Il lui faut de la patience, le temps de se détendre.',
    'Le Verseau apporte un regard neuf et le respect de la liberté des autres. Il lui faut de l’espace, même quand tout va bien.',
    'Les Poissons apportent de la tendresse et de l’imagination. Il leur faut quelqu’un qui ne leur reproche pas d’être trop sensibles.'
  ],
  same: 'Vos Soleils sont dans la même constellation, vous vous reconnaissez donc vite. Vous partagez aussi les mêmes points faibles : il est utile qu’au moins une personne sache s’arrêter.',
  dyn: {
    FF: 'Vous vous enflammez vite pour la nouveauté, vous ne vous ennuyez donc pas. Décidez qui mène et quand, sinon vous finirez en compétition.',
    FE: 'Une personne accélère, l’autre surveille la jauge. Cela marche bien quand vous y voyez un partage des tâches et non un frein.',
    FA: 'Une personne a l’idée, l’autre la lance aussitôt. L’énergie ne manque pas ; il manque quelqu’un pour terminer.',
    FW: 'Une personne réagit tout de suite, l’autre doit d’abord sentir ce qui se passe. Un ton plus calme d’un côté et des mots plus clairs de l’autre aident beaucoup.',
    EE: 'Les accords, la routine et la sécurité comptent pour vous, et vous construisez facilement ensemble. De temps en temps, faites exprès quelque chose d’imprévu.',
    EA: 'Une personne veut parler des possibilités, l’autre veut savoir ce qu’on fait concrètement. Tout va mieux quand une idée reçoit aussitôt une date.',
    EW: 'Une personne apporte la sécurité, l’autre la chaleur. C’est une combinaison calme et durable, tant que vous ne taisez pas ce qui ne va pas.',
    AA: 'La conversation coule toute seule et vous manquez rarement de sujets. Il vous est plus difficile d’admettre qu’une chose est personnelle et fait mal.',
    AW: 'Une personne explique les émotions, l’autre les vit. Avant de donner un conseil, demandez s’il faut une solution ou juste une oreille.',
    WW: 'Vous vous comprenez sans beaucoup de mots. Vous vous transmettez tout aussi facilement la mauvaise humeur, un peu de temps chacun de son côté fait donc du bien.'
  },
  link: {
    SunSun: ['Des choses semblables comptent pour vous, et vous vous sentez vite compris.', 'Vous vous soutenez sans effort et trouvez facilement une direction commune.', 'Vous voulez des choses différentes et vous aimez tous deux avoir le dernier mot. Dites vos accords à voix haute.'],
    MoonMoon: ['Vous réagissez et vous apaisez de la même façon, le quotidien est donc agréable.', 'Vous sentez facilement comment va l’autre et vous savez quand lui laisser la paix.', 'Dans les moments durs, vous avez besoin de choses opposées : parler pour l’un, le silence pour l’autre. Le savoir à l’avance aide.'],
    SunMoon: ['Ta présence rassure l’autre personne.', 'Ce que tu fais naturellement fait du bien à l’autre personne, qui se détend avec toi.', 'Tes objectifs et l’humeur de l’autre personne se heurtent parfois. Demande avant de conclure.'],
    MoonSun: ['Avec l’autre personne, tu te sens chez toi, même après une longue absence.', 'L’autre personne te remonte facilement le moral, sans se forcer.', 'L’autre personne ne remarque pas toujours que quelque chose t’a blessé. Dis-le, n’attends pas qu’elle devine.'],
    VenusMars: ['L’attirance est forte et réciproque, et elle se sent vite.', 'L’autre personne prend l’initiative juste quand cela te plaît, le flirt est donc facile.', 'L’attirance est là, mais vos rythmes diffèrent. Ce qui est passion pour l’un peut être pression pour l’autre.'],
    MarsVenus: ['Ta franchise attire l’autre personne, et cela se voit.', 'Tes initiatives sont bien reçues, tu n’as donc rien à prouver.', 'Ton enthousiasme est parfois trop fort pour l’autre personne. Un peu de patience fait ici beaucoup.'],
    VenusVenus: ['Vous aimez les mêmes choses et montrez votre affection de façon semblable.', 'Vos goûts se complètent, de la musique à la façon de passer le week-end.', 'Vous montrez l’amour différemment. Demandez ce que l’attention veut vraiment dire pour l’autre.'],
    MercuryMercury: ['Vous pensez de façon semblable et finissez souvent la même idée.', 'Vous parlez facilement et vous mettez vite d’accord.', 'Vous pouvez comprendre la même phrase de façons très différentes. Reformulez l’important avec vos propres mots.']
  },
  verd: ['Beaucoup de choses vous viennent facilement. Prenez-en soin et ne les tenez pas pour acquises.', 'Vous avez une bonne base, et quelques différences qui entretiennent l’intérêt.', 'Certaines choses vont toutes seules, d’autres demandent un effort.', 'Vous êtes très différents. Cela peut être une force si vous parlez franchement.']
};

// More everyday advice per constellation (6 + 6), added to the two of each in rd.
{ const A = {
  Ari: [["Fais le premier pas et écris", "Propose un plan sans attendre celui des autres", "Dépense ton trop-plein d’énergie en marchant ou en courant", "Termine une petite chose d’hier", "Dis ce que tu veux en une phrase", "Essaie quelque chose que tu ne sais pas encore faire"],
        ["Couper la parole", "Abandonner au premier obstacle", "Décider sous le coup de la colère", "Promettre un délai intenable", "Prendre une blague pour une attaque", "Sauter l’échauffement"]],
  Tau: [["Cuisine un plat qui demande plus d’une demi-heure", "Marche sans écouteurs", "Vérifie ce que coûtent tes abonnements", "Arrose les plantes", "Dors une heure de plus", "Répare quelque chose au lieu de le racheter"],
        ["Refuser une idée juste parce qu’elle est nouvelle", "Acheter par ennui", "Te taire quand quelque chose te gêne", "T’accrocher à un plan qui ne marche pas", "Repousser ce rendez-vous", "Manger devant un écran"]],
  Gem: [["Pose une question dont tu ignores la réponse", "Appelle au lieu d’écrire", "Note l’idée avant qu’elle s’échappe", "Lis l’article entier, pas seulement le titre", "Présente deux personnes l’une à l’autre", "Fais le tri dans les notes de ton téléphone"],
        ["Répéter les secrets des autres", "Promettre deux choses à la même heure", "Répondre pendant que l’autre parle", "Te disputer dans les commentaires", "Changer de sujet quand ça devient sérieux", "Emporter ton téléphone au lit"]],
  Cnc: [["Regarde de vieilles photos", "Invite quelqu’un à prendre un café ou à déjeuner", "Dis ce qui t’a fait de la peine", "Aménage un coin rien qu’à toi", "Note une histoire ou une recette de famille", "Prends quelqu’un dans tes bras"],
        ["Deviner ce que pensent les autres au lieu de demander", "Rouvrir une vieille dispute", "T’occuper de tout le monde sauf de toi", "Dire « ce n’est rien » quand c’est faux", "Garder des objets qui te rendent triste", "Annuler sans raison"]],
  Leo: [["Fête la réussite de quelqu’un d’autre", "Montre à quelqu’un ce sur quoi tu travailles", "Danse en rangeant", "Organise une rencontre", "Partage le mérite avec l’équipe", "Fais quelque chose de beau juste pour toi"],
        ["Te comparer aux publications des autres", "Prendre un conseil pour une insulte", "Accaparer une conversation qui ne parle pas de toi", "Faire semblant que tout va bien", "Dépenser pour impressionner", "Bouder quand personne ne répond"]],
  Vir: [["Envoie ce qui est déjà assez bien", "Raye une tâche de la liste", "Remercie quelqu’un pour une petite chose", "Fais une pause avant d’en avoir besoin", "Demande s’il faut de l’aide, puis aide", "Parle d’une de tes réussites"],
        ["Vérifier la même chose une troisième fois", "Répondre à un compliment par « ce n’est rien »", "Réparer ce qui marche", "Prendre le travail des autres parce que tu vas plus vite", "T’inquiéter d’avance", "Sauter le déjeuner pour le travail"]],
  Lib: [["Décide quelque chose en cinq minutes", "Dis non sans te justifier", "Déplace un objet pour embellir la pièce", "Aide deux personnes à se réconcilier", "Va voir une exposition ou un concert", "Demande-toi ton avis avant celui des autres"],
        ["Dire « ça m’est égal » quand c’est faux", "Repousser une conversation gênante", "Changer d’avis selon la compagnie", "T’excuser pour les erreurs des autres", "Comparer vingt options", "Attendre le moment parfait"]],
  Sco: [["Ferme un chapitre que tu sais terminé", "Demande ce que tu veux vraiment savoir", "Dis à quelqu’un que tu lui fais confiance", "Découvre comment quelque chose fonctionne à l’intérieur", "Passe une soirée hors ligne", "Pardonne une petite chose"],
        ["Tester les gens au lieu de demander", "Punir par le silence", "Fouiller dans de vieux messages", "Imaginer le pire", "Porter un secret qui te pèse", "Garder ta colère jusqu’à demain"]],
  Oph: [["Demande « comment ça va ? » et attends la réponse", "Répare une chose chez toi", "Lis quelque chose hors de ton domaine", "Demande aussi de l’aide pour toi", "Passe une heure à faire quelque chose d’inutile", "Vérifie la source avant de partager"],
        ["Donner des conseils que personne n’a demandés", "Prendre à ton compte le problème d’un autre", "Enfreindre une règle qui te protège", "Ignorer ta fatigue", "Cacher ce qui te préoccupe", "Te diagnostiquer sur internet"]],
  Sgr: [["Rentre par un autre chemin", "Apprends à dire bonjour dans une nouvelle langue", "Quitte la ville quelques heures", "Termine le livre que tu lis", "Fais rire quelqu’un", "Regarde le prix d’un billet, par simple curiosité"],
        ["Dire la vérité de la façon la plus dure", "Accepter toutes les invitations", "Arriver en retard parce qu’« il y a le temps »", "Fuir la partie ennuyeuse", "Convaincre quelqu’un qui ne veut pas", "Dépenser tes économies sur un coup de tête"]],
  Cap: [["Ferme l’ordinateur à l’heure prévue", "Fête quelque chose que tu as terminé", "Appelle quelqu’un sans raison", "Confie une tâche à quelqu’un d’autre", "Relis le plan du mois prochain", "Dis ce que tu ressens, même en deux mots"],
        ["Mesurer ta journée à ton rendement", "Refuser de l’aide par fierté", "Travailler malgré un mal de tête", "Ne voir que ce qui manque", "Remettre le repos à « quand ce sera plus calme »", "Plaisanter au lieu de répondre"]],
  Aqr: [["Soutiens une association ou une cause locale", "Coupe les notifications pendant une heure", "Écoute un avis que tu ne partages pas", "Teste un nouvel outil ou une nouvelle méthode", "Écris à une amitié restée longtemps silencieuse", "Change une habitude pendant une semaine"],
        ["T’opposer par simple principe", "Expliquer les émotions comme une théorie", "Disparaître du groupe de discussion", "Rejeter une chose juste parce qu’elle est ancienne", "Supposer que personne ne comprendra", "Laisser sans réponse ceux qui s’inquiètent"]],
  Psc: [["Note ton rêve dès le réveil", "Dessine ou joue quelque chose de mal et amuse-toi", "Pose une limite claire", "Passe du temps près de l’eau", "Rends un petit service à une personne inconnue", "Paie une facture avant l’échéance"],
        ["Dire oui quand tu penses non", "Regarder un épisode de plus au lieu de dormir", "Sauver quelqu’un qui ne le veut pas", "Espérer que le problème se règle tout seul", "Oublier de manger parce que tu t’amuses", "Prendre le silence des autres pour ta faute"]]
};
for (const s in A) { I18N.fr.rd[s].do.push(...A[s][0]); I18N.fr.rd[s].dont.push(...A[s][1]); } }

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
