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
