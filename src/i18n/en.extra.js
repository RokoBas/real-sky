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
