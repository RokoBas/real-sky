new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});

// Real-sky chart core. Works with the astronomy-engine module (node) or global Astronomy (browser).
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

{
const $ = id => document.getElementById(id);
const VS = '︎';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- Constellations ----------
// sym: [EN, HR, glyph, essence EN, essence HR, moon EN, moon HR, rising EN, rising HR, fact EN, fact HR]
const Z = {
 Ari:['Aries','Ovan','♈','starting things and finishing roughly 40% of them','započinješ stvari, a završiš otprilike 40 % njih','impulse, plus a strong opinion about that impulse','impulsu i čvrstom mišljenju o tom impulsu','already halfway out the door','kao da si već na pola puta prema izlazu','Small and faint. The zodiac “starts” here because the March equinox sat in Aries about 2000 years ago. It has since drifted into Pisces.','Malo i slabo zviježđe. Zodijak „počinje” ovdje jer je proljetna ravnodnevnica prije oko 2000 godina bila u Ovnu. Otad je otklizala u Ribe.'],
 Tau:['Taurus','Bik','♉','patience, comfort and a snack in every bag','komfor, strpljenje i grickalica u svakoj torbi','routine, soft blankets and not being rushed','rutini, mekanim dekama i tome da te nitko ne požuruje','calm, solid, possibly immovable','smireno, čvrsto, možda nepomično','Home of the Pleiades and Hyades clusters, and red giant Aldebaran, the Bull’s eye.','Dom skupova Plejade i Hijade te crvenog diva Aldebarana, Bikova oka.'],
 Gem:['Gemini','Blizanci','♊','two tabs open in your head at all times','uvijek dvije kartice otvorene u glavi','conversation; silence makes you itchy','razgovoru; tišina te svrbi','fast talker, faster subject changer','brzo pričaš, još brže mijenjaš temu','Castor and Pollux mark the twins’ heads. Pluto was discovered here in 1930.','Kastor i Poluks su glave blizanaca. Pluton je otkriven upravo ovdje 1930.'],
 Cnc:['Cancer','Rak','♋','quietly protective, loudly nostalgic','tiho zaštitnički, glasno nostalgično','home, memories and the family group chat','domu, sjećanjima i obiteljskoj grupi na WhatsAppu','soft, but with a shell','mekano, ali s oklopom','The faintest zodiac constellation. Its jewel is the Beehive Cluster, M44, visible to the naked eye.','Najslabije zodijačko zviježđe. Njegov dragulj je skup Jaslice (M44), vidljiv golim okom.'],
 Leo:['Leo','Lav','♌','warmth with a spotlight attached','toplina s ugrađenim reflektorom','being appreciated, out loud','tome da te netko cijeni, naglas','you enter rooms; rooms notice','uđeš u sobu i soba to primijeti','Regulus lies almost exactly on the ecliptic, so the Moon regularly passes in front of it.','Regul leži gotovo točno na ekliptici, pa ga Mjesec redovito prekriva.'],
 Vir:['Virgo','Djevica','♍','a big piece of sky and an even bigger to-do list','velik komad neba i još veći popis obveza','order; a tidy desk is your love language','redu; uredan stol je tvoj jezik ljubavi','composed, observant, already spotted the typo','sabrano, pažljivo, tipfeler je već uočen','The largest zodiac constellation: the Sun spends about 45 days here. Behind Spica lies the Virgo Cluster of galaxies.','Najveće zodijačko zviježđe: Sunce ovdje provede oko 45 dana. Iza Spike leži Virgin skup galaktika.'],
 Lib:['Libra','Vaga','♎','balance, after weighing it for three business days','ravnoteža, nakon tri radna dana vaganja','harmony; conflict drains your battery','skladu; sukobi ti prazne bateriju','charming, diplomatic, hard to read','šarmantno, diplomatski, teško te pročitati','Its stars were once the Scorpion’s claws: Zubenelgenubi means “the southern claw”.','Njegove zvijezde nekoć su bile Škorpionova kliješta: Zubenelgenubi znači „južno kliješte”.'],
 Sco:['Scorpius','Škorpion','♏','intensity in a compact format','intenzitet u kompaktnom pakiranju','depth or nothing','dubini ili ničemu','a calm surface over a very deep lake','mirna površina iznad vrlo dubokog jezera','The Sun crosses it in about a week. Its heart is Antares, a red supergiant hundreds of times wider than the Sun.','Sunce ga prijeđe za otprilike tjedan dana. Srce mu je Antares, crveni superdiv stotinama puta širi od Sunca.'],
 Oph:['Ophiuchus','Zmijonosac','⛎','healer energy, rule-breaker vibes; you were always the 13th guest','energija iscjelitelja, duh buntovnika; oduvijek si 13. gost za stolom','fixing things, and people, whether they asked or not','popravljanju stvari, i ljudi, tražili oni to ili ne','mysterious; nobody can find you in their horoscope app','misteriozno; nitko te ne može naći u svojoj aplikaciji za horoskop','The Serpent-bearer, linked to the healer Asclepius. Kepler’s supernova of 1604 and Barnard’s Star are both here.','Nositelj zmije, povezan s iscjeliteljem Asklepijem. Ovdje su Keplerova supernova iz 1604. i Barnardova zvijezda.'],
 Sgr:['Sagittarius','Strijelac','♐','aiming at the centre of the galaxy, literally','ciljaš u središte galaksije, doslovno','freedom and a plane ticket','slobodi i avionskoj karti','optimistic, loud, already planning the next trip','optimistično, glasno, već planiraš sljedeće putovanje','The Archer points toward the centre of the Milky Way and Sgr A*, the black hole imaged by the EHT in 2022.','Strijelac cilja prema središtu Mliječne staze i Sgr A*, crnoj rupi koju je EHT snimio 2022.'],
 Cap:['Capricornus','Jarac','♑','climbing slowly, steadily, in good shoes','penješ se polako, sigurno, u dobrim cipelama','goals; feelings are scheduled for Thursday','ciljevima; osjećaji su na rasporedu u četvrtak','serious at first, funny once they know you','ozbiljno na prvu, duhovito kad te upoznaju','A sea-goat inherited from Babylonian sky lore, and the second-faintest zodiac constellation after Cancer.','Morski jarac naslijeđen iz babilonske astronomije i drugo najslabije zodijačko zviježđe, odmah iza Raka.'],
 Aqr:['Aquarius','Vodenjak','♒','original ideas, delivered slightly too early','originalne ideje, isporučene malo prerano','independence; you love humanity, people are harder','neovisnosti; čovječanstvo voliš, ljude malo teže','friendly, a bit alien','prijateljski, malo vanzemaljski','Contains the Helix Nebula, one of the closest planetary nebulae. The “Age of Aquarius” starts when the equinox gets here, around 2600 CE.','Sadrži maglicu Helix, jednu od najbližih planetarnih maglica. „Doba Vodenjaka” počinje kad ravnodnevnica stigne ovamo, oko 2600. godine.'],
 Psc:['Pisces','Ribe','♓','dreaming in watercolour; the equinox lives here now','sanjaš u akvarelu; ravnodnevnica danas živi ovdje','intuition, music and long showers','intuiciji, glazbi i dugim tuševima','gentle, elusive, a little bit elsewhere','nježno, neuhvatljivo, pomalo negdje drugdje','The March equinox point, where the “sign of Aries” begins, actually sits in Pisces today.','Točka proljetne ravnodnevnice, gdje počinje „znak Ovna”, danas je zapravo u Ribama.']
};
const OTHER = {Cet:['Cetus','Kit'],Ori:['Orion','Orion'],Sex:['Sextans','Sekstant'],Aur:['Auriga','Kočijaš'],Peg:['Pegasus','Pegaz'],Sct:['Scutum','Štit'],Crv:['Corvus','Gavran'],Crt:['Crater','Pehar'],Hya:['Hydra','Vodena zmija'],Ser:['Serpens','Zmija'],Her:['Hercules','Herkul'],Boo:['Boötes','Volar'],CMi:['Canis Minor','Mali pas'],Aql:['Aquila','Orao'],Eri:['Eridanus','Eridan'],Mon:['Monoceros','Jednorog'],PsA:['Piscis Austrinus','Južna riba'],Lup:['Lupus','Vuk'],CrA:['Corona Australis','Južna kruna'],Com:['Coma Berenices','Berenikina kosa'],LMi:['Leo Minor','Mali lav'],Lyn:['Lynx','Ris'],Tri:['Triangulum','Trokut'],And:['Andromeda','Andromeda'],Per:['Perseus','Perzej'],Cen:['Centaurus','Kentaur'],Mic:['Microscopium','Mikroskop'],Sge:['Sagitta','Strijela'],Equ:['Equuleus','Ždrijebe'],Del:['Delphinus','Dupin'],Vul:['Vulpecula','Lisica'],CrB:['Corona Borealis','Sjeverna kruna'],Lyr:['Lyra','Lira'],Cyg:['Cygnus','Labud'],Lac:['Lacerta','Gušter'],Cnc:['Cancer','Rak']};
const SIGNS = ['Ari','Tau','Gem','Cnc','Leo','Vir','Lib','Sco','Sgr','Cap','Aqr','Psc'];
const PL = {Sun:['Sun','Sunce','☉','core self','srž'],Moon:['Moon','Mjesec','☽','emotions','emocije'],Mercury:['Mercury','Merkur','☿','mind','um'],Venus:['Venus','Venera','♀','love','ljubav'],Mars:['Mars','Mars','♂','drive','pokretač'],Jupiter:['Jupiter','Jupiter','♃','luck','sreća'],Saturn:['Saturn','Saturn','♄','discipline','disciplina'],Uranus:['Uranus','Uran','♅','rebellion','bunt'],Neptune:['Neptune','Neptun','♆','dreams','snovi'],Pluto:['Pluto','Pluton','♇','transformation','transformacija']};



// Reading data: [styleEN, styleHR, doEN[2], doHR[2], dontEN[2], dontHR[2]]
const RD = {
 Ari:['head-first, before anyone else has finished thinking','glavom naprijed, prije nego što su drugi stigli razmisliti',['Start the thing','Take the stairs two at a time'],['Započni tu stvar','Penji se stubama po dvije'],['Send the angry text','Leave twelve projects at 40%'],['Slati ljutu poruku','Ostavljati dvanaest projekata na 40 %']],
 Tau:['slowly, thoroughly and with snacks','polako, temeljito i uz grickalice',['Buy the good olive oil','Take a long lunch'],['Kupi dobro maslinovo ulje','Uzmi dugu pauzu za ručak'],['Let anyone rush you','Skip dessert'],['Dopustiti da te itko požuruje','Preskočiti desert']],
 Gem:['in two directions at once','u dva smjera odjednom',['Text back','Learn one weird fact'],['Odgovori na poruku','Nauči jednu čudnu činjenicu'],['Open a 47th tab','Finish other people’s sentences'],['Otvoriti 47. karticu','Dovršavati tuđe rečenice']],
 Cnc:['from inside a very cosy shell','iz unutrašnjosti vrlo udobnog oklopa',['Call your mum','Make soup'],['Nazovi mamu','Skuhaj juhu'],['Reread old messages at 2 a.m.','Hide in your shell all week'],['Čitati stare poruke u 2 ujutro','Skrivati se u oklopu cijeli tjedan']],
 Leo:['loudly, warmly and with an audience','glasno, toplo i pred publikom',['Wear the shiny thing','Compliment someone out loud'],['Odjeni ono sjajno','Glasno nekoga pohvali'],['Wait for applause','Hog the aux cable'],['Čekati pljesak','Prisvajati glazbu na zabavi']],
 Vir:['with a checklist and a backup checklist','s popisom i rezervnim popisom',['Clean one drawer','Make the spreadsheet'],['Očisti jednu ladicu','Napravi tablicu'],['Fix other people’s typos','Re-plan the plan'],['Ispravljati tuđe tipfelere','Planirati plan iznova']],
 Lib:['after weighing both sides, twice','nakon vaganja obje strane, dvaput',['Pick the restaurant','Buy flowers'],['Odaberi restoran','Kupi cvijeće'],['Ask five people for their opinion','Agree just to keep the peace'],['Pitati pet ljudi za mišljenje','Slagati se samo radi mira']],
 Sco:['intensely, in a very short time window','intenzivno, u vrlo kratkom vremenskom prozoru',['Say the honest thing','Go deep on one topic'],['Reci iskrenu stvar','Zaroni duboko u jednu temu'],['Keep score','Check your ex’s profile'],['Voditi evidenciju tuđih grešaka','Provjeravati profil bivše osobe']],
 Oph:['off-script, like the thirteenth guest who brought the best gift','izvan scenarija, kao trinaesti gost koji je donio najbolji poklon',['Help someone who didn’t ask','Break one small rule'],['Pomozi nekome tko nije tražio','Prekrši jedno malo pravilo'],['Explain your sign at every party','Try to fix everyone'],['Objašnjavati svoj znak na svakoj zabavi','Pokušavati popraviti sve']],
 Sgr:['aiming far, often at the centre of the galaxy','ciljajući daleko, često u središte galaksije',['Book the trip','Find the Milky Way tonight'],['Rezerviraj putovanje','Večeras pronađi Mliječnu stazu'],['Promise what you can’t deliver','Narrate the whole itinerary'],['Obećavati što ne možeš ispuniti','Prepričavati cijeli plan puta']],
 Cap:['step by step, uphill, never skipping leg day','korak po korak, uzbrdo, bez preskakanja treninga nogu',['Do the boring task first','Buy good shoes'],['Prvo napravi dosadan zadatak','Kupi dobre cipele'],['Schedule your feelings','Answer work email on Sunday'],['Zakazivati osjećaje','Odgovarati na poslovne mailove nedjeljom']],
 Aqr:['in ways people will understand in about ten years','na načine koje će ljudi shvatiti za desetak godina',['Share the weird idea','Join a club'],['Podijeli čudnu ideju','Učlani se u neki klub'],['Explain it as if they’re behind','Disappear for a week'],['Objašnjavati kao da drugi kasne','Nestati na tjedan dana']],
 Psc:['in watercolour, following the current','u akvarelu, prateći struju',['Listen to an album start to finish','Go for a swim'],['Preslušaj album od početka do kraja','Idi plivati'],['Ignore the alarm clock','Absorb everyone’s mood'],['Ignorirati budilicu','Upijati tuđa raspoloženja']]
};
const RS = {
 Ari:[['like the first domino','at full volume, no warm-up'],['kao prva domina','punom snagom, bez zagrijavanja']],
 Tau:[['with the patience of a glacier','only on a full stomach'],['sa strpljenjem ledenjaka','samo punog želuca']],
 Gem:[['with a running commentary','via three group chats at once'],['uz neprestani komentar','preko tri grupna chata odjednom']],
 Cnc:[['like it’s a family recipe','with a very long memory'],['kao da je obiteljski recept','s vrlo dugim pamćenjem']],
 Leo:[['as if a camera were rolling','with a big golden heart'],['kao da kamera snima','s velikim zlatnim srcem']],
 Vir:[['with colour-coded precision','after reading the manual, twice'],['s preciznošću označenom bojama','nakon što pročitaš upute, dvaput']],
 Lib:[['with impeccable manners','only once everything is aesthetically aligned'],['besprijekorno pristojno','tek kad je sve estetski usklađeno']],
 Sco:[['with a poker face','all in or not at all'],['s pokeraškim licem','sve ili ništa']],
 Oph:[['with a healer’s hands and a rebel’s timing','calmly, like a snake charmer'],['rukama iscjelitelja i tajmingom buntovnika','mirno, poput krotitelja zmija']],
 Sgr:[['with a backpack always half-packed','optimistically, with arrows to spare'],['s ruksakom uvijek dopola spakiranim','optimistično, s rezervnim strijelama']],
 Cap:[['like a long-term investment','with a five-year plan'],['kao dugoročna investicija','s petogodišnjim planom']],
 Aqr:[['on your own frequency','for the good of humanity, mostly'],['na vlastitoj frekvenciji','za dobrobit čovječanstva, uglavnom']],
 Psc:[['by feel, not by map','like a song you can’t stop humming'],['po osjećaju, ne po karti','kao pjesma koju ne možeš prestati pjevušiti']]
};
const OS = {Cet:['like a whale: rarely, but enormously','poput kita: rijetko, ali golemo'],Ori:['like a hunter with excellent posture','poput lovca savršenog držanja'],Sex:['precisely, with measuring instruments','precizno, s mjernim instrumentima'],Aur:['from the driver’s seat','s vozačkog mjesta'],Peg:['on wings, occasionally overshooting','na krilima, ponekad preletiš cilj'],Sct:['from behind a very good shield','iza vrlo dobrog štita'],Crv:['cleverly, like a crow with a plan','lukavo, kao vrana s planom'],Crt:['from a cup that is always half full','iz pehara koji je uvijek dopola pun'],Hya:['persistently; cut off one problem and two grow back','uporno; odsiječeš jedan problem, izrastu dva'],Ser:['smoothly, around every obstacle','glatko, oko svake prepreke'],Her:['as if it were one of twelve labours','kao da je jedan od dvanaest junačkih zadataka'],Aql:['from great altitude','s velike visine'],Boo:['steadily, herding everything toward the goal','postojano, tjerajući sve prema cilju'],CMi:['loyally, like a small dog','odano, poput malog psa']};
const LEAD = {Mercury:['You think and talk','Misliš i pričaš'],Venus:['You love','Voliš'],Mars:['You go after what you want,','Ideš za onim što želiš,'],Jupiter:['You grow','Rasteš'],Saturn:['You carry responsibility','Odgovornost nosiš'],Uranus:['You break rules','Kršiš pravila'],Neptune:['You daydream','Maštaš'],Pluto:['You reinvent yourself','Mijenjaš se iz temelja']};
const GEN_DO = [['Look up tonight'],['Pogledaj večeras u nebo']], GEN_DONT = [['Forget to look up'],['Zaboraviti pogledati gore']];
const PHASES = [['New Moon','Mlađak'],['Waxing crescent','Rastući srp'],['First quarter','Prva četvrt'],['Waxing gibbous','Rastući Mjesec'],['Full Moon','Uštap'],['Waning gibbous','Padajući Mjesec'],['Last quarter','Zadnja četvrt'],['Waning crescent','Padajući srp']];

// ---------- Text ----------
const T = {
 en:{brand:'Real sky',lgOld:'Tropical signs, equal 30°',lgReal:'IAU constellations, true widths',lgSun:'The Sun’s constellation',fDate:'Date of birth',fTime:'Time of birth (local)',fUnk:'I don’t know my birth time',fPlace:'Place of birth',fCust:'Place not listed: enter coordinates',fLat:'Latitude °N',fLon:'Longitude °E',fTz:'Time zone',fGo:'Show my sky',
  tabSky:'Chart',tabDome:'Sky view',tabRead:'Reading',tabToday:'Today',tabMatch:'Match',tabLearn:'Learn',
  domeTitle:'The sky above you',domeNote:'Looking straight up: north at the top, east on the left. The dashed line is the ecliptic, the Sun’s path. Your Sun’s constellation is highlighted.',domeReset:'Back to birth time',
  sDay:'Daytime: the stars were there, just outshone by the Sun.',sTwi:'Twilight.',sNight:'Night.',sBirth:'At your birth',sAfter:x=>`${x} after birth`,sBefore:x=>`${x} before birth`,sUp:'Above the horizon',
  dHead:(d,m)=>`${d}. The Moon is in ${m}.`,dSun:(c,i,n)=>`The Sun is in ${c}, day ${i} of ${n}.`,dMood:x=>`Today runs on ${x}.`,dMood2:x=>`Today moves ${x}.`,dQuiet:'A quiet sky for you today: no close aspects to your Sun, Moon or rising point.',dTransits:'Your transits',dSkyNow:'Where everything is',dToday:'Today',dNote:'Transits are angles between today’s planets and your birth chart.',
  mTitle:'Real-sky compatibility',mName:'Their name (optional)',mGo:'Compare',mEmpty:'Enter someone’s birth details to compare your skies.',mThem:'Them',mYou:'You',mNone:'Few close links between your charts: plenty of room to surprise each other.',mHow:'Score from the angles between your Suns, Moons, Mercuries, Venuses and Marses. For entertainment.',errCity:'Pick a place from the list.',
  cHead:c=>`Where is ${c} tonight?`,cFrom:'Seen from',cGeo:'Use my location',cGeoOk:'Using your location',cGeoErr:'Location isn’t available here. Pick a city instead.',cAlt:'Height through the night',
  cBest:(tm,dir,h)=>`Best around ${tm}: face ${dir}, ${h}.`,cHeight:a=>a >= 70 ? 'almost straight overhead' : `about ${Math.max(1, Math.round(a / 10))} fist${Math.round(a / 10) > 1 ? 's' : ''} (${a}°) above the horizon`,
  cRise:x=>`Rises around ${x}.`,cSet:x=>`Sets around ${x}.`,cUpDusk:'Already up when it gets dark.',cUpDawn:'Still up at dawn.',cDark:(a,b)=>`Dark sky from ${a} to ${b}.`,
  cPartly:'Part of the figure stays below the horizon.',cLow:'It stays low, so you need a clear view of the horizon.',cTwi:'No full darkness tonight at this latitude; times use twilight.',
  cHide:c=>`${c} is hiding tonight.`,cNear:'It is up during the day, too close to the Sun to see.',cMonths:m=>`Best seen in ${m}.`,cNoNight:'The Sun doesn’t set here tonight, so there are no stars to see.',cNever:'From here it never climbs high enough to see well. Try a trip south, or a planetarium.',cLowAll:'Even then it stays low, so find a clear, open horizon.',
  cMoonNear:(p,s)=>`The Moon (${p}% lit) is ${s}° away and will wash out the fainter stars.`,
  cPlugT:'Can’t see it?',cPlug:c=>`Clouds, city lights or the wrong season: visit your local planetarium, observatory or astronomy club. They can show you ${c} under a dome or through a telescope, and they love this question.`,
  cL1:'Planetariums near me',cL2:'Observatories near me',cL3:'Astronomy clubs near me',
  dMoonT:'Tonight’s Moon',dMoonNote:'Drawn as it looks from your place, tilt included.',dMoonHi:(tm,a,dn,c)=>`Highest at ${tm}, ${a}° above the ${dn ? 'northern' : 'southern'} horizon, in ${c}.`,dMoonLow:'It stays below the horizon from here that day.',
  pTitle:'Your birthday across 7000 years',pSub:'Same calendar date, same season. Drag through time and watch the Sun slide past the constellations.',pM1:'500 BCE',pM2:'Now',pM3:'2600 CE',
  pHead:(dm,c,ts)=>[`On ${dm} the Sun stood in ${c}.`,`On ${dm} the Sun stands in ${c}.`,`On ${dm} the Sun will stand in ${c}.`][ts],pSign:s=>`Horoscope sign for that date: ${s}.`,
  pN1:'Around this time Babylonian astronomers were laying out the twelve equal signs.',pN3:'Around now the March equinox crosses from Pisces into Aquarius.',pCal:'Dates use the proleptic Gregorian calendar, so your birthday stays in the same season.',
  stBtn:'Share as story',stShare:'Share',stDl:'Download',stClose:'Close',stNote:'On a phone: Share, then pick Instagram and Story. On a computer: download it and send it to your phone.',
  stOld:o=>`Not ${/^[AEIOU]/.test(o) ? 'an' : 'a'} ${o}.`,stWas:'The Sun was in',stSame:'The sky agrees.',stCta:'Find your real sign at',stMatch:n=>`Me × ${n}`,
  tblTitle:'The whole sky at your birth',thBody:'Object',thOld:'Tropical sign',thReal:'Constellation',thSky:'In your sky',tblNote:'Constellation as seen from your birthplace, using official IAU boundaries.',
  plTitle:'Your planets',copy:'Copy my reading',copied:'Copied.',copyFail:'Couldn’t copy here.',
  calSub:'When the Sun was in each constellation that year, above the equal-sign calendar. The red line is your birthday.',calTrop:'Tropical signs',calReal:'Constellations',calSpan:'Jan → Dec',whyTitle:'The sky behind the signs',howTitle:'How it’s calculated',
  foot:'For entertainment. The positions are computed; the readings are just for fun.',
  hSame:o=>`Lucky you: the sky agrees. The Sun really was in <span class="real">${o}</span>.`,
  hDiff:(o,r)=>`You were told <span class="old">${o}</span>. The Sun was in <span class="real">${r}</span>.`,
  example:'Example chart:',noon:'time unknown, noon used',
  above:a=>`up, ${a}° high`,below:'below horizon',offZ:'off the zodiac',
  cSun:'Sun',cMoon:'Moon',cRise:'Rising',core:'Your core',moonL:'Emotionally you run on',riseL:'First impression',
  riseNA:'Add a birth time to get your rising constellation.',moonUnc:'Without a birth time the Moon could be up to ~7° from here.',
  phase:(n,p)=>`${n}, ${p}% lit.`,doT:'Do',dontT:'Don’t',
  styleGen:c=>`like nobody else; nobody has written a horoscope for ${c}`,
  calTitle:y=>`The Sun’s path through ${y}`,days:n=>`${n} d`,
  tz:(o,z)=>`${z}, UTC${o} on that date`,errDate:'Please enter a valid date of birth.',errPlace:'Pick a place from the list, or enter coordinates.',
  share:(r,m,a)=>`My real sky: Sun in ${r}, Moon in ${m}${a ? `, rising ${a}` : ''}.`,
  riseLbl:'Rising',unkLbl:'time unknown'},
 hr:{brand:'Pravo nebo',lgOld:'Tropski znakovi, jednakih 30°',lgReal:'IAU zviježđa, stvarne širine',lgSun:'Sunčevo zviježđe',fDate:'Datum rođenja',fTime:'Vrijeme rođenja (lokalno)',fUnk:'Ne znam vrijeme rođenja',fPlace:'Mjesto rođenja',fCust:'Mjesto nije na popisu: unesi koordinate',fLat:'Geografska širina °N',fLon:'Geografska dužina °E',fTz:'Vremenska zona',fGo:'Pokaži moje nebo',
  tabSky:'Karta',tabDome:'Nebo',tabRead:'Čitanje',tabToday:'Danas',tabMatch:'Par',tabLearn:'Saznaj više',
  domeTitle:'Nebo iznad tebe',domeNote:'Gledaš ravno gore: sjever je gore, istok lijevo. Isprekidana linija je ekliptika, Sunčeva putanja. Zviježđe tvog Sunca je istaknuto.',domeReset:'Natrag na vrijeme rođenja',
  sDay:'Dan: zvijezde su bile tu, samo ih je Sunce zasjenilo.',sTwi:'Sumrak.',sNight:'Noć.',sBirth:'U trenutku rođenja',sAfter:x=>`${x} nakon rođenja`,sBefore:x=>`${x} prije rođenja`,sUp:'Iznad horizonta',
  dHead:(d,m)=>`${d}. Mjesec je u zviježđu ${m}.`,dSun:(c,i,n)=>`Sunce je u zviježđu ${c}, ${i}. dan od ${n}.`,dMood:x=>`Danas sve funkcionira na ${x}.`,dMood2:x=>`Danas se sve kreće ${x}.`,dQuiet:'Danas mirno nebo za tebe: nema bliskih aspekata s tvojim Suncem, Mjesecom ni podznakom.',dTransits:'Tvoji tranziti',dSkyNow:'Gdje je što',dToday:'Danas',dNote:'Tranziti su kutovi između današnjih planeta i tvoje karte rođenja.',
  mTitle:'Kompatibilnost prema pravom nebu',mName:'Ime (neobavezno)',mGo:'Usporedi',mEmpty:'Unesi nečije podatke o rođenju i usporedi vaša neba.',mThem:'Druga osoba',mYou:'Ti',mNone:'Malo bliskih veza između vaših karata: puno prostora za iznenađenja.',mHow:'Rezultat iz kutova između vaših Sunaca, Mjeseca, Merkura, Venera i Marsa. Za zabavu.',errCity:'Odaberi mjesto s popisa.',
  cHead:c=>`Gdje je ${c} večeras?`,cFrom:'Gledano iz',cGeo:'Koristi moju lokaciju',cGeoOk:'Koristim tvoju lokaciju',cGeoErr:'Lokacija ovdje nije dostupna. Odaberi grad.',cAlt:'Visina tijekom noći',
  cBest:(tm,dir,h)=>`Najbolje oko ${tm}: okreni se prema ${dir}, ${h}.`,cHeight:a=>{ const n = Math.max(1, Math.round(a / 10)); return a >= 70 ? 'gotovo ravno iznad glave' : `oko ${n} ${n === 1 ? 'šaku' : n < 5 ? 'šake' : 'šaka'} (${a}°) iznad horizonta`; },
  cRise:x=>`Izlazi oko ${x}.`,cSet:x=>`Zalazi oko ${x}.`,cUpDusk:'Već je gore kad padne mrak.',cUpDawn:'Još je gore u zoru.',cDark:(a,b)=>`Tamno nebo od ${a} do ${b}.`,
  cPartly:'Dio lika ostaje ispod horizonta.',cLow:'Ostaje nisko, pa ti treba čist pogled na horizont.',cTwi:'Večeras na ovoj širini nema pune tame; vremena su za sumrak.',
  cHide:c=>`${c} se večeras skriva.`,cNear:'Gore je danju, preblizu Suncu da bi se vidio.',cMonths:m=>`Najbolje se vidi: ${m}.`,cNoNight:'Sunce ovdje večeras ne zalazi, pa nema zvijezda.',cNever:'S ovog mjesta nikad se ne podigne dovoljno visoko. Probaj putovanje na jug ili planetarij.',cLowAll:'I tada ostaje nisko, pa potraži čist, otvoren horizont.',
  cMoonNear:(p,s)=>`Mjesec (osvijetljen ${p} %) udaljen je ${s}° i zasjenit će slabije zvijezde.`,
  cPlugT:'Ne vidiš ga?',cPlug:c=>`Oblaci, gradska svjetla ili pogrešno godišnje doba: posjeti najbliži planetarij, zvjezdarnicu ili astronomsko društvo. Pokazat će ti zviježđe ${c} pod kupolom ili kroz teleskop, a ovo pitanje obožavaju.`,
  cL1:'Planetariji u blizini',cL2:'Zvjezdarnice u blizini',cL3:'Astronomska društva u blizini',
  dMoonT:'Mjesec večeras',dMoonNote:'Nacrtan kako izgleda s tvog mjesta, s nagibom.',dMoonHi:(tm,a,dn,c)=>`Najviše u ${tm}, ${a}° iznad ${dn ? 'sjevernog' : 'južnog'} horizonta, u zviježđu ${c}.`,dMoonLow:'Taj dan s ovog mjesta ne izlazi iznad horizonta.',
  pTitle:'Tvoj rođendan kroz 7000 godina',pSub:'Isti datum, isto godišnje doba. Povuci kroz vrijeme i gledaj kako Sunce klizi pokraj zviježđa.',pM1:'500. pr. Kr.',pM2:'Danas',pM3:'2600.',
  pHead:(dm,c,ts)=>[`Na dan ${dm} Sunce je bilo u zviježđu ${c}.`,`Na dan ${dm} Sunce je u zviježđu ${c}.`,`Na dan ${dm} Sunce će biti u zviježđu ${c}.`][ts],pSign:s=>`Horoskopski znak za taj datum: ${s}.`,
  pN1:'Otprilike u to vrijeme babilonski astronomi postavljaju dvanaest jednakih znakova.',pN3:'Otprilike tada proljetna ravnodnevnica prelazi iz Riba u Vodenjaka.',pCal:'Datumi koriste proleptički gregorijanski kalendar, pa tvoj rođendan ostaje u istom godišnjem dobu.',
  stBtn:'Podijeli kao story',stShare:'Podijeli',stDl:'Preuzmi',stClose:'Zatvori',stNote:'Na mobitelu: Podijeli, pa odaberi Instagram i Story. Na računalu: preuzmi sliku i pošalji je na mobitel.',
  stOld:o=>`Nisam ${o}.`,stWas:'Sunce je bilo u zviježđu',stSame:'Nebo se slaže.',stCta:'Pronađi svoj pravi znak na',stMatch:n=>`Ja × ${n}`,
  tblTitle:'Cijelo nebo u trenutku rođenja',thBody:'Objekt',thOld:'Tropski znak',thReal:'Zviježđe',thSky:'Na tvom nebu',tblNote:'Zviježđe gledano s mjesta rođenja, prema službenim IAU granicama.',
  plTitle:'Tvoji planeti',copy:'Kopiraj moje čitanje',copied:'Kopirano.',copyFail:'Kopiranje ovdje ne radi.',
  calSub:'Kada je Sunce te godine bilo u kojem zviježđu, iznad kalendara jednakih znakova. Crvena crta je tvoj rođendan.',calTrop:'Tropski znakovi',calReal:'Zviježđa',calSpan:'sij → pro',whyTitle:'Nebo iza znakova',howTitle:'Kako se računa',
  foot:'Za zabavu. Položaji su izračunati; čitanja su samo za zabavu.',
  hSame:o=>`Imaš sreće: nebo se slaže. Sunce je stvarno bilo u zviježđu <span class="real">${o}</span>.`,
  hDiff:(o,r)=>`Rekli su ti <span class="old">${o}</span>. Sunce je bilo u zviježđu <span class="real">${r}</span>.`,
  example:'Primjer:',noon:'vrijeme nepoznato, uzeto podne',
  above:a=>`gore, ${a}° visoko`,below:'ispod horizonta',offZ:'izvan zodijaka',
  cSun:'Sunce',cMoon:'Mjesec',cRise:'Podznak',core:'Tvoja srž',moonL:'Emocionalno funkcioniraš na',riseL:'Prvi dojam',
  riseNA:'Dodaj vrijeme rođenja za podznak.',moonUnc:'Bez vremena rođenja Mjesec može biti i do ~7° dalje.',
  phase:(n,p)=>`${n}, osvijetljen ${p} %.`,doT:'Da',dontT:'Ne',
  styleGen:c=>`kao nitko drugi; za zviježđe ${c} još nitko nije napisao horoskop`,
  calTitle:y=>`Sunčev put kroz ${y}.`,days:n=>`${n} d`,
  tz:(o,z)=>`${z}, UTC${o} na taj datum`,errDate:'Unesi ispravan datum rođenja.',errPlace:'Odaberi mjesto s popisa ili unesi koordinate.',
  share:(r,m,a)=>`Moje pravo nebo: Sunce u zviježđu ${r}, Mjesec u zviježđu ${m}${a ? `, podznak ${a}` : ''}.`,
  riseLbl:'Podznak',unkLbl:'vrijeme nepoznato'}
};
const WHY = {
 en:[['Precession','Signs are counted from the March equinox, a convention fixed about two thousand years ago when the equinox Sun stood in Aries. Earth’s axis wobbles like a slowing top, one full circle every ~25 800 years, and that has carried the equinox about 30° along the zodiac into Pisces. The signs moved with the equinox; the stars stayed put.'],
  ['Unequal constellations','In 1930 the International Astronomical Union adopted official boundaries, drawn by Eugène Delporte, that tile the sky into 88 regions. Along the Sun’s path they vary a lot: Virgo spans about 44° of ecliptic, Scorpius under 7°. The Sun lingers in Virgo for about 45 days and crosses Scorpius in about a week.'],
  ['Ophiuchus','Between Scorpius and Sagittarius the Sun’s path crosses Ophiuchus, the Serpent-bearer, for about 18 days around 30 November to 18 December. The twelve-sign zodiac, inherited from Babylonian astronomy, needed twelve equal 30° steps to match the months, so a thirteenth never fit.'],
  ['Off the band','The Moon’s orbit is tilted about 5° to the ecliptic and Pluto’s about 17°, so the Moon regularly passes through Orion and Cetus, and Pluto strays much further. The sky map tags these with “off the zodiac”.']],
 hr:[['Precesija','Znakovi se broje od proljetne ravnodnevnice, dogovora starog oko dvije tisuće godina, kada je Sunce u ravnodnevnici stajalo u Ovnu. Zemljina os njiše se poput zvrka koji usporava, jedan puni krug svakih ~25 800 godina, i to je ravnodnevnicu odnijelo oko 30° duž zodijaka, u Ribe. Znakovi su se pomaknuli s ravnodnevnicom; zvijezde su ostale gdje jesu.'],
  ['Nejednaka zviježđa','Međunarodna astronomska unija 1930. usvojila je službene granice, koje je iscrtao Eugène Delporte, i podijelila nebo na 88 područja. Duž Sunčeve putanje jako se razlikuju: Djevica obuhvaća oko 44° ekliptike, Škorpion manje od 7°. Sunce se u Djevici zadrži oko 45 dana, a Škorpion prijeđe za tjedan dana.'],
  ['Zmijonosac','Između Škorpiona i Strijelca Sunčeva putanja prolazi kroz Zmijonosca, otprilike 18 dana, od oko 30. studenog do 18. prosinca. Zodijak s dvanaest znakova, naslijeđen iz babilonske astronomije, trebao je dvanaest jednakih koraka od 30° da se poklopi s mjesecima, pa trinaesti nikad nije stao.'],
  ['Izvan pojasa','Mjesečeva putanja nagnuta je oko 5° prema ekliptici, a Plutonova oko 17°, pa Mjesec redovito prolazi kroz Orion i Kita, a Pluton zaluta i puno dalje. Karta neba to označava oznakom „izvan zodijaka”.']]
};
const HOW = {
 en:['Positions come from Astronomy Engine (Don Cross), an open-source library tested against NOVAS and JPL ephemerides to about an arcminute. Everything runs in your browser; nothing you enter leaves this page.','For each object the app takes its apparent position as seen from your birthplace at that instant, then looks up the official constellation using Roman’s (1987) method: the position is precessed to epoch B1875, the epoch in which Delporte’s boundaries are drawn as lines of constant RA and Dec.','“Astrology says” uses the conventional tropical zodiac: the geocentric ecliptic longitude of date, cut into twelve 30° signs from the equinox. The rising constellation is the constellation of the ecliptic point on the eastern horizon, the astronomical counterpart of the astrological ascendant. Birth time is converted to UTC with your browser’s historical time-zone database, daylight saving included.'],
 hr:['Položaji dolaze iz biblioteke Astronomy Engine (Don Cross), otvorenog koda, provjerene prema NOVAS-u i JPL efemeridama na razini kutne minute. Sve se računa u tvom pregledniku; ništa što uneseš ne napušta ovu stranicu.','Za svaki objekt aplikacija uzima prividni položaj gledan s mjesta rođenja u tom trenutku, a zatim pronalazi službeno zviježđe Romaninom (1987) metodom: položaj se precesijom prenosi na epohu B1875, u kojoj su Delporteove granice zadane kao linije stalne rektascenzije i deklinacije.','„Astrologija kaže” koristi uobičajeni tropski zodijak: geocentričnu ekliptičku dužinu za taj datum, podijeljenu na dvanaest znakova od 30° počevši od ravnodnevnice. Podznak je zviježđe točke ekliptike na istočnom horizontu, astronomski pandan astrološkom ascendentu. Vrijeme rođenja pretvara se u UTC pomoću povijesne baze vremenskih zona tvog preglednika, uključujući ljetno računanje vremena.']
};
HOW.en.push('Today and Match use aspects: angles between ecliptic longitudes (0°, 60°, 90°, 120°, 180°). An angle doesn’t depend on where you start counting, so it is the same whichever zodiac you use. The Sky view is a stereographic projection from the zenith with about 1600 stars brighter than magnitude 5; the Milky Way is an approximate glow computed from galactic latitude.');
HOW.hr.push('Danas i Par koriste aspekte: kutove između ekliptičkih dužina (0°, 60°, 90°, 120°, 180°). Kut ne ovisi o tome odakle počinješ brojati, pa je isti u bilo kojem zodijaku. Pogled na nebo je stereografska projekcija iz zenita s oko 1600 zvijezda sjajnijih od 5. magnitude; Mliječna staza je približni sjaj izračunat iz galaktičke širine.');
const REFS = ['Delporte, E. (1930), <i>Délimitation scientifique des constellations</i>, Cambridge University Press.','Roman, N. G. (1987), “Identification of a Constellation from a Position”, <i>PASP</i> 99, 695. <a href="https://ui.adsabs.harvard.edu/abs/1987PASP...99..695R" target="_blank" rel="noopener">ADS</a>','Capitaine, N., Wallace, P. T. &amp; Chapront, J. (2003), “Expressions for IAU 2000 precession quantities”, <i>A&amp;A</i> 412, 567. <a href="https://ui.adsabs.harvard.edu/abs/2003A%26A...412..567C" target="_blank" rel="noopener">ADS</a>','Frohn, O., <i>d3-celestial</i>: star and constellation data from the Yale Bright Star and Hipparcos catalogues (BSD-3-Clause). <a href="https://github.com/ofrohn/d3-celestial" target="_blank" rel="noopener">GitHub</a>','Cross, D., <i>Astronomy Engine</i>, open-source astronomy library. <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noopener">GitHub</a>'];


// ---------- Cities (name|lat|lon|tz) ----------
const CITY_RAW = 'Zagreb|45.815|15.982|Europe/Zagreb;Split|43.508|16.440|Europe/Zagreb;Rijeka|45.327|14.442|Europe/Zagreb;Osijek|45.554|18.695|Europe/Zagreb;Zadar|44.119|15.231|Europe/Zagreb;Pula|44.866|13.850|Europe/Zagreb;Dubrovnik|42.650|18.094|Europe/Zagreb;Šibenik|43.735|15.889|Europe/Zagreb;Varaždin|46.304|16.338|Europe/Zagreb;Karlovac|45.487|15.548|Europe/Zagreb;Slavonski Brod|45.160|18.016|Europe/Zagreb;Sisak|45.466|16.378|Europe/Zagreb;Vukovar|45.351|19.002|Europe/Zagreb;Čakovec|46.384|16.434|Europe/Zagreb;Koprivnica|46.163|16.833|Europe/Zagreb;Bjelovar|45.899|16.849|Europe/Zagreb;Požega|45.340|17.685|Europe/Zagreb;Vinkovci|45.288|18.805|Europe/Zagreb;Virovitica|45.832|17.384|Europe/Zagreb;Gospić|44.546|15.375|Europe/Zagreb;Knin|44.041|16.199|Europe/Zagreb;Makarska|43.297|17.018|Europe/Zagreb;Poreč|45.227|13.595|Europe/Zagreb;Rovinj|45.081|13.639|Europe/Zagreb;Velika Gorica|45.713|16.075|Europe/Zagreb;Samobor|45.801|15.711|Europe/Zagreb;Ljubljana|46.056|14.506|Europe/Ljubljana;Maribor|46.554|15.646|Europe/Ljubljana;Sarajevo|43.856|18.413|Europe/Sarajevo;Mostar|43.343|17.808|Europe/Sarajevo;Banja Luka|44.772|17.191|Europe/Sarajevo;Tuzla|44.538|18.676|Europe/Sarajevo;Belgrade|44.787|20.457|Europe/Belgrade;Novi Sad|45.267|19.833|Europe/Belgrade;Podgorica|42.441|19.263|Europe/Podgorica;Skopje|41.997|21.428|Europe/Skopje;Tirana|41.327|19.819|Europe/Tirane;Budapest|47.498|19.040|Europe/Budapest;Vienna|48.208|16.373|Europe/Vienna;Graz|47.071|15.439|Europe/Vienna;Munich|48.137|11.576|Europe/Berlin;Berlin|52.520|13.405|Europe/Berlin;Frankfurt|50.110|8.682|Europe/Berlin;Hamburg|53.551|9.994|Europe/Berlin;Stuttgart|48.776|9.183|Europe/Berlin;Cologne|50.938|6.960|Europe/Berlin;Zurich|47.377|8.541|Europe/Zurich;Geneva|46.204|6.143|Europe/Zurich;Rome|41.903|12.496|Europe/Rome;Milan|45.464|9.190|Europe/Rome;Trieste|45.650|13.777|Europe/Rome;Venice|45.441|12.316|Europe/Rome;Naples|40.852|14.268|Europe/Rome;Paris|48.857|2.352|Europe/Paris;Lyon|45.764|4.836|Europe/Paris;Marseille|43.296|5.370|Europe/Paris;London|51.507|-0.128|Europe/London;Manchester|53.481|-2.243|Europe/London;Edinburgh|55.953|-3.188|Europe/London;Dublin|53.350|-6.260|Europe/Dublin;Madrid|40.417|-3.704|Europe/Madrid;Barcelona|41.385|2.173|Europe/Madrid;Lisbon|38.722|-9.139|Europe/Lisbon;Amsterdam|52.368|4.904|Europe/Amsterdam;Brussels|50.850|4.352|Europe/Brussels;Prague|50.076|14.438|Europe/Prague;Bratislava|48.149|17.107|Europe/Bratislava;Warsaw|52.230|21.012|Europe/Warsaw;Kraków|50.065|19.945|Europe/Warsaw;Copenhagen|55.676|12.568|Europe/Copenhagen;Stockholm|59.329|18.069|Europe/Stockholm;Oslo|59.914|10.752|Europe/Oslo;Helsinki|60.170|24.938|Europe/Helsinki;Reykjavík|64.147|-21.942|Atlantic/Reykjavik;Athens|37.984|23.728|Europe/Athens;Thessaloniki|40.640|22.944|Europe/Athens;Istanbul|41.008|28.978|Europe/Istanbul;Sofia|42.698|23.322|Europe/Sofia;Bucharest|44.426|26.103|Europe/Bucharest;Kyiv|50.450|30.523|Europe/Kyiv;Moscow|55.756|37.617|Europe/Moscow;Tel Aviv|32.085|34.782|Asia/Jerusalem;Cairo|30.044|31.236|Africa/Cairo;Dubai|25.205|55.271|Asia/Dubai;Mumbai|19.076|72.878|Asia/Kolkata;Delhi|28.614|77.209|Asia/Kolkata;Bangkok|13.756|100.502|Asia/Bangkok;Singapore|1.352|103.820|Asia/Singapore;Beijing|39.904|116.407|Asia/Shanghai;Shanghai|31.230|121.474|Asia/Shanghai;Hong Kong|22.320|114.169|Asia/Hong_Kong;Seoul|37.567|126.978|Asia/Seoul;Tokyo|35.676|139.650|Asia/Tokyo;Sydney|-33.869|151.209|Australia/Sydney;Melbourne|-37.814|144.963|Australia/Melbourne;Perth|-31.952|115.861|Australia/Perth;Auckland|-36.848|174.763|Pacific/Auckland;Johannesburg|-26.204|28.047|Africa/Johannesburg;Cape Town|-33.925|18.424|Africa/Johannesburg;Lagos|6.524|3.379|Africa/Lagos;Nairobi|-1.292|36.822|Africa/Nairobi;New York|40.713|-74.006|America/New_York;Boston|42.360|-71.059|America/New_York;Washington DC|38.907|-77.037|America/New_York;Chicago|41.878|-87.630|America/Chicago;Houston|29.760|-95.370|America/Chicago;Denver|39.739|-104.990|America/Denver;Los Angeles|34.052|-118.244|America/Los_Angeles;San Francisco|37.775|-122.419|America/Los_Angeles;Seattle|47.606|-122.332|America/Los_Angeles;Toronto|43.653|-79.383|America/Toronto;Vancouver|49.283|-123.121|America/Vancouver;Montreal|45.502|-73.567|America/Toronto;Mexico City|19.433|-99.133|America/Mexico_City;São Paulo|-23.551|-46.633|America/Sao_Paulo;Rio de Janeiro|-22.907|-43.173|America/Sao_Paulo;Buenos Aires|-34.604|-58.382|America/Argentina/Buenos_Aires;Santiago|-33.449|-70.669|America/Santiago;Lima|-12.046|-77.043|America/Lima;Bogotá|4.711|-74.072|America/Bogota';
const CITIES = CITY_RAW.split(';').map(s => { const [n, a, o, z] = s.split('|'); return { n, lat: +a, lon: +o, tz: z }; });



// ---------- State ----------
const Core = makeCore(Astronomy);
const store = { get(k){ try { return JSON.parse(localStorage.getItem('realsky:' + k)); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem('realsky:' + k, JSON.stringify(v)); } catch(e){} } };
let lang = store.get('lang') || ((navigator.language || '').startsWith('hr') ? 'hr' : 'en');
let input = store.get('input') || { date: '1995-11-29', time: '14:30', unk: false, place: 'Zadar', cust: false, lat: 44.119, lon: 15.231, tz: 'Europe/Zagreb', example: true };
let result = null;
const yearCache = {};
const L = () => lang === 'hr' ? 1 : 0;
const t = k => T[lang][k];
const cname = s => Z[s] ? Z[s][L()] : OTHER[s] ? OTHER[s][L()] : s;
const cglyph = s => Z[s] ? Z[s][2] + VS : '';
const pname = b => PL[b][L()];
const tag = s => `<span class="g">${cglyph(s)}</span> ${esc(cname(s))}`;
const style = (s, i = 0) => RD[s] ? (i % 3 ? RS[s][L()][i % 3 - 1] : RD[s][L()]) : OS[s] ? OS[s][L()] : t('styleGen')(cname(s));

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

// ---------- Render ----------
function renderStatic() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-t]')) { const v = T[lang][el.dataset.t]; if (typeof v === 'string') el.textContent = v; }
  $('l-en').setAttribute('aria-pressed', lang === 'en'); $('l-hr').setAttribute('aria-pressed', lang === 'hr');
  $('why').innerHTML = WHY[lang].map(([h, p]) => `<div><h3>${h}</h3><p>${p}</p></div>`).join('');
  $('how').innerHTML = HOW[lang].map(p => `<p>${p}</p>`).join('');
  $('refs').innerHTML = REFS.map(r => `<li>${r}</li>`).join('');
}

function render() {
  if (!result) return;
  const r = result, sun = r.bodies[0], moon = r.bodies[1], l = L();
  const oldS = SIGNS[sun.sign], rise = r.asc && !input.unk ? r.asc.con : null;
  $('headline').innerHTML = oldS === sun.con ? t('hSame')(tag(sun.con)) : t('hDiff')(tag(oldS), tag(sun.con));
  const dstr = r.when.toLocaleDateString(lang === 'hr' ? 'hr-HR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const where = input.cust ? `${(+input.lat).toFixed(2)}°, ${(+input.lon).toFixed(2)}°` : input.place;
  $('who').textContent = (input.example ? t('example') + ' ' : '') + `${dstr}, ${input.unk ? t('noon') : input.time}, ${where}`;
  $('tzinfo').textContent = t('tz')(fmtOff(r.off), input.tz);

  // sky table
  $('tb').innerHTML = r.bodies.map(b => {
    const o = SIGNS[b.sign], diff = o !== b.con, off = !Z[b.con];
    const sky = b.alt > 0 ? t('above')(Math.round(b.alt)) : t('below');
    return `<tr><td><span class="g">${PL[b.body][2]}${VS}</span>${esc(pname(b.body))}</td><td>${tag(o)}</td><td class="${diff ? 'diff' : ''}">${tag(b.con)}${off ? `<span class="tag">${t('offZ')}</span>` : ''}</td><td class="mut">${input.unk && b.body !== 'Sun' ? '~ ' : ''}${sky}</td></tr>`;
  }).join('');

  // big three
  const card = (k, s, label, idx, extra) => {
    if (!s) return `<div class="card"><div class="k">${k}</div><span class="big g">?</span><p class="mut">${t('riseNA')}</p></div>`;
    const z = Z[s];
    const line = z ? `${esc(z[idx + l])}` : esc(style(s));
    return `<div class="card"><div class="k">${k}</div><span class="big g">${cglyph(s) || '✶' + VS}</span><h3>${esc(cname(s))}</h3>
      <p><b>${label}:</b> ${line}.</p>${extra ? `<p class="mut small">${extra}</p>` : ''}${z ? `<p class="fact">${esc(z[9 + l])}</p>` : ''}</div>`;
  };
  const phaseTxt = `<span class="mrow">${moonSVG(moonLook(r.time.date), 44)}<span>${esc(t('phase')(PHASES[r.phase][l], r.lit) + (input.unk ? ' ' + t('moonUnc') : ''))}</span></span>`;
  $('cards').innerHTML = card(t('cSun'), sun.con, t('core'), 3, '') + card(t('cMoon'), moon.con, t('moonL'), 5, phaseTxt) + card(t('cRise'), rise, t('riseL'), 7, '');

  // do / don't
  const dos = uniq([pick(sun.con, 2, 0), pick(moon.con, 2, 1), rise ? pick(rise, 2, 0) : pick(sun.con, 2, 1)]);
  const donts = uniq([pick(sun.con, 4, 0), pick(moon.con, 4, 1), rise ? pick(rise, 4, 1) : pick(sun.con, 4, 1)]);
  $('dd').innerHTML = `<div><h3>${t('doT')}</h3><ul>${dos.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>${t('dontT')}</h3><ul>${donts.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;

  // planets
  const seen = {};
  $('pl').innerHTML = r.bodies.slice(2).map(b => { const i = seen[b.con] = (seen[b.con] ?? -1) + 1; return `<div><span class="g">${PL[b.body][2]}${VS}</span><b>${esc(pname(b.body))} · ${tag(b.con)}${Z[b.con] ? '' : `<span class="tag">${t('offZ')}</span>`}</b><p>${esc(LEAD[b.body][l])} ${esc(style(b.con, i))}.</p></div>`; }).join('');

  // calendar
  const Y = r.year, pct = n => (100 * n / Y.days).toFixed(3) + '%';
  $('calTitle').textContent = t('calTitle')(r.y);
  const seg = (s, cls, sym) => `<div class="${cls}" style="width:${pct(s.end - s.start + 1)}" title="${esc(cname(sym))}"><span class="g">${cglyph(sym)}</span></div>`;
  const mk = `<i class="mk" style="left:calc(${pct(r.doy + 0.5)} - 1px)"></i>`;
  $('btrop').innerHTML = Y.trop.map(s => seg(s, '', SIGNS[s.key])).join('') + mk;
  $('breal').innerHTML = Y.real.map(s => seg(s, r.doy >= s.start && r.doy <= s.end ? 'hit' : '', s.key)).join('') + mk;
  const df = i => new Date(Date.UTC(r.y, 0, 1 + i)).toLocaleDateString(lang === 'hr' ? 'hr-HR' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const merged = {}; for (const s of Y.real) (merged[s.key] = merged[s.key] || []).push(s);
  const order = ['Sgr','Cap','Aqr','Psc','Ari','Tau','Gem','Cnc','Leo','Vir','Lib','Sco','Oph'].filter(k => merged[k]);
  $('dates').innerHTML = order.map(k => {
    const ss = merged[k].slice().sort((a, b) => b.start - a.start), n = ss.reduce((a, s) => a + s.end - s.start + 1, 0);
    const range = k === 'Sgr' && ss.length > 1 ? `${df(ss[0].start)} – ${df(ss[1].end)}` : ss.map(s => `${df(s.start)} – ${df(s.end)}`).join(', ');
    return `<li><span class="g">${cglyph(k)}</span><b>${esc(cname(k))}</b><span>${range}</span><span class="w">${t('days')(n)}</span></li>`;
  }).join('');
  drawWheel(); drawDome(); renderToday(); renderMatch(); renderPrec();
}

// ---------- Wheel ----------
const svg = $('wheel');
function drawWheel() {
  if (!result || svg.clientWidth === 0) return;
  const W = svg.clientWidth, H = svg.clientHeight || W, S = Math.min(W, H), cx = W / 2, cy = H / 2;
  const R0 = S * 0.455, R1 = S * 0.39, R2 = S * 0.38, R3 = S * 0.255, small = S < 420;
  const r = result, hasAsc = r.asc && !input.unk, ref = hasAsc ? r.asc.lon : r.bodies[0].lon;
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
    o += `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central" class="g" font-size="${f(S * 0.032)}" fill="var(--mut)">${Z[SIGNS[i]][2]}${VS}</text>`;
  }
  // inner ring: IAU constellations along the ecliptic
  const sunCon = r.bodies[0].con;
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
  // rising marker: horizontal tick through both rings, label outside
  if (hasAsc) {
    o += `<line x1="${f(cx - R0 - S * 0.012)}" y1="${f(cy)}" x2="${f(cx - R3)}" y2="${f(cy)}" stroke="var(--red)" stroke-width="2"/>`;
    o += `<text x="${f(cx - R0 - S * 0.03)}" y="${f(cy)}" text-anchor="middle" dominant-baseline="central" font-family="Inter,sans-serif" font-size="${f(Math.max(11, S * 0.022))}" fill="var(--red)" transform="rotate(-90 ${f(cx - R0 - S * 0.03)} ${f(cy)})">${esc(t('riseLbl'))}</text>`;
  }
  // planets: radial tick at true longitude, glyph pushed inward when crowded
  const pts = r.bodies.map(b => ({ b, a: ((ang(b.lon) * 180 / Math.PI) % 360 + 360) % 360 })).sort((p, q) => p.a - q.a);
  const minSep = small ? 13 : 9, levels = [R3 - S * 0.055, R3 - S * 0.12, R3 - S * 0.185], placed = [];
  for (const p of pts) {
    let lv = 0; while (lv < 2 && placed.some(q => q.lv === lv && Math.min(Math.abs(q.a - p.a), 360 - Math.abs(q.a - p.a)) < minSep)) lv++;
    placed.push({ ...p, lv });
  }
  // two passes: every connector line first, then every glyph, so lines always run underneath the planet circles
  for (const p of placed) {
    const [tx, ty] = P(p.b.lon, R3), [ix, iy] = P(p.b.lon, levels[p.lv] + S * 0.027);
    o += `<line x1="${f(tx)}" y1="${f(ty)}" x2="${f(ix)}" y2="${f(iy)}" stroke="var(--mut)" stroke-width="1"/>`;
  }
  for (const p of placed) {
    const [gx, gy] = P(p.b.lon, levels[p.lv]), isSun = p.b.body === 'Sun';
    o += `<circle cx="${f(gx)}" cy="${f(gy)}" r="${f(S * 0.027)}" fill="${isSun ? 'var(--acc)' : 'var(--bg)'}" stroke="${isSun ? 'var(--acc)' : 'var(--line)'}"/>`;
    o += `<text x="${f(gx)}" y="${f(gy)}" text-anchor="middle" dominant-baseline="central" class="g" font-size="${f(S * 0.032)}" fill="${isSun ? '#fff' : 'var(--ink)'}"><title>${esc(pname(p.b.body))}: ${esc(cname(p.b.con))}</title>${PL[p.b.body][2]}${VS}</text>`;
  }
  o += `<text x="${f(cx)}" y="${f(cy)}" text-anchor="middle" dominant-baseline="central" font-family="Instrument Serif,serif" font-size="${f(S * 0.055)}" fill="var(--ink)">${r.y}</text>`;
  if (!hasAsc) o += `<text x="${f(cx)}" y="${f(cy + S * 0.045)}" text-anchor="middle" font-family="Inter,sans-serif" font-size="${f(Math.max(11, S * 0.02))}" fill="var(--mut)">${esc(t('unkLbl'))}</text>`;
  svg.innerHTML = o;
}
const wheelRO = new ResizeObserver(drawWheel); wheelRO.observe(svg);


// ---------- Shared helpers ----------
const loc = () => lang === 'hr' ? 'hr-HR' : 'en-GB';
const uniq = a => [...new Set(a)];
const pick = (s, k, i) => RD[s] ? RD[s][k + L()][i] : (k === 2 ? GEN_DO : GEN_DONT)[L()][0];
const sep = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
function aspectOf(a, b, orb) {
  const s = sep(a, b); let best = null;
  [0, 60, 90, 120, 180].forEach((x, k) => { const d = Math.abs(s - x); if (d <= orb && (!best || d < best.d)) best = { k, d }; });
  return best;
}
const ASPG = ['☌', '⚹', '□', '△', '☍'];
const isoOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const HRN = {UMa:'Veliki medvjed',UMi:'Mali medvjed',Cas:'Kasiopeja',Cep:'Cefej',Dra:'Zmaj',CMa:'Veliki pas',Lep:'Zec',Col:'Golubica',Pup:'Krma',Vel:'Jedra',Car:'Kobilica',Cru:'Južni križ',Gru:'Ždral',Phe:'Feniks',Scl:'Kipar',For:'Peć',Cae:'Dlijeto',Hor:'Ura',CVn:'Lovački psi',Cam:'Žirafa',Ant:'Zračna pumpa',Pyx:'Kompas',Ara:'Žrtvenik',Nor:'Kutomjer',Tel:'Teleskop',Ind:'Indijanac',Pav:'Paun',Tuc:'Tukan',Hyi:'Mala vodena zmija',Oct:'Oktant',Men:'Stolna planina',Cha:'Kameleon',Aps:'Rajska ptica',Mus:'Muha',Cir:'Šestar',TrA:'Južni trokut',Vol:'Leteća riba',Dor:'Zlatna riba',Pic:'Slikar',Ret:'Mreža'};
const anyName = k => (Z[k] || OTHER[k]) ? cname(k) : (lang === 'hr' && HRN[k]) || (CCEN[k] ? CCEN[k][2] : k);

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
    const N = 180, MG = Astronomy.CombineRotation(Astronomy.Rotation_HOR_EQJ(tm, obs), Astronomy.Rotation_EQJ_GAL()).rot;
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
  // constellation and star names
  c.textBaseline = 'middle'; c.textAlign = 'center'; if (night < 0.5) { c.shadowColor = 'rgba(0,0,30,.55)'; c.shadowBlur = 3; }
  for (const C of CEN_V) {
    const h = rotv(M, C.v); if (h[2] < 0.06) continue; const p = P(h), zod = !!Z[C.k], me = C.k === sunCon;
    c.font = `${zod ? 600 : 400} ${Math.max(10, 11 * k)}px Inter,sans-serif`;
    c.fillStyle = me ? acc : `rgba(225,230,255,${zod ? 0.85 : 0.42})`; c.fillText(anyName(C.k), p[0], p[1]);
  }
  c.textAlign = 'left'; c.font = `italic ${Math.max(9, 10 * k)}px Inter,sans-serif`;
  for (const Nm of NAME_V) { const h = rotv(M, Nm.v); if (h[2] < 0.03) continue; const p = P(h); c.fillStyle = `rgba(225,230,255,${0.3 + 0.35 * night})`; c.fillText(Nm.n, p[0] + 6 * k, p[1]); }
  c.shadowBlur = 0;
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
  c.font = `600 ${fs}px ${SYMF}`; c.shadowColor = 'rgba(0,0,20,.7)'; c.shadowBlur = 4;
  for (const b of vis.slice().sort((a, q) => a.p[1] - q.p[1])) {
    const r = rad(b), txt = PL[b.b][2] + VS + (S < 450 ? '' : ' ' + pname(b.b)), w = c.measureText(txt).width, h = fs + 2;
    let lx = b.p[0] + r + 5 * k, ly = b.p[1], ok = false;
    for (let i = 0; i < 6 && !ok; i++) { ok = !boxes.some(bx => lx < bx[0] + bx[2] && lx + w > bx[0] && Math.abs(ly - bx[1]) < h); if (!ok) ly += h; }
    if (!ok) continue;
    boxes.push([lx, ly, w]); c.fillStyle = '#fff'; c.fillText(txt, lx, ly);
  }
  c.shadowBlur = 0; c.shadowColor = 'transparent';
  c.restore();
  // horizon and cardinal points (north up, east left: looking up)
  c.strokeStyle = o.mut || cssColor('--mut'); c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
  c.fillStyle = o.ink || cssColor('--ink'); c.font = `600 ${Math.max(12, 14 * k)}px Inter,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const CARD = lang === 'hr' ? ['S', 'I', 'J', 'Z'] : ['N', 'E', 'S', 'W'], cg = Math.max(11, 13 * k);
  [[0, -1], [-1, 0], [0, 1], [1, 0]].forEach(([dx, dy], i) => c.fillText(CARD[i], cx + dx * (R + cg), cy + dy * (R + cg)));
  return { bodies, sunAlt };
}

function drawDome() {
  if (!result || $('p-dome').hidden || cv.clientWidth === 0) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const date = new Date(result.time.date.getTime() + domeOff * 6e4);
  const { bodies, sunAlt } = paintSky(c, W, H, date, { rf: W < 500 ? 0.44 : 0.46 });
  const when = date.toLocaleString(loc(), { timeZone: input.tz, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  $('domeWhen').textContent = `${when}. ${sunAlt > 0 ? t('sDay') : sunAlt > -12 ? t('sTwi') : t('sNight')}`;
  const off = Math.abs(domeOff), hh = Math.floor(off / 60), mm = off % 60;
  $('domeOffLbl').textContent = domeOff === 0 ? t('sBirth') : t(domeOff > 0 ? 'sAfter' : 'sBefore')(`${hh ? hh + ' h ' : ''}${mm ? mm + ' min' : ''}`.trim());
  const up = bodies.filter(b => b.p[2] > 0).sort((a, b) => b.p[2] - a.p[2]);
  $('domeVis').innerHTML = `<li class="mut small">${t('sUp')}</li>` + (up.length ? up.map(b => `<li><span class="g">${PL[b.b][2]}${VS}</span>${esc(pname(b.b))} <span class="mut">· ${esc(anyName(b.con))}</span><span class="w">${Math.round(b.p[2])}°</span></li>`).join('') : `<li class="mut">—</li>`);
}

const domeRO = new ResizeObserver(drawDome); domeRO.observe(cv);
$('domeOff').addEventListener('input', e => { domeOff = +e.target.value; drawDome(); });
$('domeReset').addEventListener('click', () => { domeOff = 0; $('domeOff').value = 0; drawDome(); });

// ---------- Today ----------
const DOM = {Sun:['attention and energy','pažnja i energija'],Moon:['mood and instincts','raspoloženje i instinkti'],Mercury:['messages, plans and conversations','poruke, planovi i razgovori'],Venus:['love, taste and money','ljubav, ukus i novac'],Mars:['drive and temper','pogon i temperament'],Jupiter:['luck and growth','sreća i rast'],Saturn:['duties and limits','obveze i granice']};
const ASPN = {en:['meets','is sextile','squares','trines','opposes'],hr:['se spaja s','je u sekstilu s','je u kvadratu s','je u trigonu s','je u opoziciji s']};
const ASPV = {en:[d=>`In focus: ${d}.`,d=>`A small opening: ${d}. Take it.`,d=>`Friction: ${d}. Breathe before you reply.`,d=>`Flowing easily: ${d}.`,d=>`Pulled two ways: ${d}. Look for the middle.`],
  hr:[d=>`U fokusu: ${d}.`,d=>`Mala prilika: ${d}. Iskoristi je.`,d=>`Trenje: ${d}. Udahni prije nego odgovoriš.`,d=>`Teče lako: ${d}.`,d=>`Vuče te na dvije strane: ${d}. Traži sredinu.`]};
const NAT = {en:{Sun:'your Sun',Moon:'your Moon',Asc:'your rising point'},hr:{Sun:'tvojim Suncem',Moon:'tvojim Mjesecom',Asc:'tvojim podznakom'}};
const ORB = {Sun:3,Moon:5,Mercury:3,Venus:3,Mars:3,Jupiter:2,Saturn:2};
let dayISO = isoOf(new Date());
function renderToday() {
  if (!result) return;
  $('dDate').value = dayISO;
  const [y, m, d] = dayISO.split('-').map(Number), l = L();
  const z = zonedToUTC(y, m, d, 12, 0, input.tz), c = Core.chart(new Date(z.ms), input.lat, input.lon), tb = c.bodies;
  const moonC = tb[1].con, sunC = tb[0].con;
  const ph = Math.round(Astronomy.MoonPhase(c.time) / 45) % 8, lit = Math.round(Astronomy.Illumination('Moon', c.time).phase_fraction * 100);
  const wd = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/\.$/, '');
  $('dHead').innerHTML = t('dHead')(esc(wd), tag(moonC));
  if (!yearCache[y]) yearCache[y] = Core.sunYear(y);
  const doy = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5), sg = yearCache[y].real.find(s => doy >= s.start && doy <= s.end);
  $('dSub').textContent = sg ? t('dSun')(cname(sunC), doy - sg.start + 1, sg.end - sg.start + 1) : '';
  renderTonightMoon(z.ms);
  renderConstTonight();
  $('dMood').textContent = Z[moonC] ? t('dMood')(Z[moonC][5 + l]) : t('dMood2')(style(moonC));
  const nat = [['Sun', result.bodies[0].lon]];
  if (!input.unk) { nat.push(['Moon', result.bodies[1].lon]); if (result.asc) nat.push(['Asc', result.asc.lon]); }
  const list = [];
  for (const b of tb) if (ORB[b.body]) for (const [np, nl] of nat) { const a = aspectOf(b.lon, nl, ORB[b.body]); if (a) list.push({ tb: b.body, np, ...a, w: a.d / ORB[b.body] }); }
  list.sort((p, q) => p.w - q.w);
  $('dTr').innerHTML = list.length ? list.slice(0, 5).map(x => `<div><b><span class="g">${PL[x.tb][2]}${VS}${ASPG[x.k]}${VS}</span> ${esc(pname(x.tb))} ${ASPN[lang][x.k]} ${NAT[lang][x.np]}</b> <span class="mut small">${x.d.toFixed(1)}°</span><p>${esc(ASPV[lang][x.k](DOM[x.tb][l]))}</p></div>`).join('') : `<p class="mut">${t('dQuiet')}</p>`;
  $('dNow').innerHTML = tb.map(b => `<li><span class="g">${PL[b.body][2]}${VS}</span>${esc(pname(b.body))}<span class="w">${tag(b.con)}</span></li>`).join('');
  const ns = result.bodies[0].con;
  const dos = uniq([pick(moonC, 2, doy % 2), pick(sunC, 2, (doy + 1) % 2), pick(ns, 2, (doy + 1) % 2)]);
  const donts = uniq([pick(moonC, 4, doy % 2), pick(sunC, 4, (doy + 1) % 2), pick(ns, 4, doy % 2)]);
  $('dDD').innerHTML = `<div><h3>${t('doT')}</h3><ul>${dos.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>${t('dontT')}</h3><ul>${donts.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
}
const shiftDay = n => { const [y, m, d] = dayISO.split('-').map(Number); dayISO = isoOf(new Date(y, m - 1, d + n)); renderToday(); };
$('dPrev').addEventListener('click', () => shiftDay(-1));
$('dNext').addEventListener('click', () => shiftDay(1));
$('dNowBtn').addEventListener('click', () => { dayISO = isoOf(new Date()); renderToday(); });
$('dDate').addEventListener('change', e => { if (e.target.value) { dayISO = e.target.value; renderToday(); } });

// ---------- Match ----------
let partner = store.get('partner');
const PAIRS = [['Sun','Sun'],['Moon','Moon'],['Sun','Moon'],['Moon','Sun'],['Venus','Mars'],['Mars','Venus'],['Venus','Venus'],['Mercury','Mercury']];
const PDOM = {SunSun:['identity','identitet'],MoonMoon:['emotional rhythm','emocionalni ritam'],SunMoon:['care and comfort','briga i utjeha'],MoonSun:['care and comfort','briga i utjeha'],VenusMars:['chemistry','kemija'],MarsVenus:['chemistry','kemija'],VenusVenus:['taste and affection','ukus i nježnost'],MercuryMercury:['how you talk','kako razgovarate']};
const PVIBE = [['fused, same wavelength','stopljeni, ista valna duljina'],['a friendly spark','prijateljska iskra'],['friction that keeps it interesting','trenje koje drži stvari zanimljivima'],['easy flow','lak protok'],['opposites attract','suprotnosti se privlače']];
const POSS = {Sun:['Tvoje','njihovo'],Moon:['Tvoj','njihov'],Mercury:['Tvoj','njihov'],Venus:['Tvoja','njihova'],Mars:['Tvoj','njihov']};
const VERD = [[80,'Written in the (actual) stars.','Zapisano u (pravim) zvijezdama.'],[60,'Strong signal, very little noise.','Jak signal, vrlo malo šuma.'],[40,'Interesting. Proceed with curiosity.','Zanimljivo. Nastavi sa znatiželjom.'],[0,'Opposites, with homework.','Suprotnosti, uz domaću zadaću.']];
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
  const B = chartFor(partner), A = result, l = L(), nm = partner.name || t('mThem');
  const get = (C, b) => C.bodies.find(x => x.body === b);
  let score = 52; const rows = [];
  for (const [pa, pb] of PAIRS) {
    if ((pa === 'Moon' && input.unk) || (pb === 'Moon' && partner.unk)) continue;
    const lum = x => x === 'Sun' || x === 'Moon', orb = lum(pa) && lum(pb) ? 8 : 6, a = aspectOf(get(A, pa).lon, get(B, pb).lon, orb);
    if (!a) continue; const f = 1 - a.d / orb; score += [10, 6, -4, 8, 3][a.k] * f * 1.3; rows.push({ pa, pb, ...a, f });
  }
  score = Math.max(12, Math.min(98, Math.round(score))); rows.sort((p, q) => q.f - p.f);
  const label = (pa, pb) => lang === 'hr' ? `${POSS[pa][0]} ${pname(pa)} i ${POSS[pb][1]} ${pname(pb)}${partner.name ? ` (${esc(partner.name)})` : ''}` : `Your ${pname(pa)} and ${partner.name ? esc(partner.name) + '’s' : 'their'} ${pname(pb)}`;
  const big = C => [['Sun', C.bodies[0].con], ['Moon', C.bodies[1].con], ['Asc', C.asc ? C.asc.con : null]];
  const ba = big(A), bb = big(B), rowName = {Sun: t('cSun'), Moon: t('cMoon'), Asc: t('cRise')};
  const cell = (s, unk) => s && !unk ? tag(s) : '<span class="mut">?</span>';
  const verdict = VERD.find(v => score >= v[0]);
  const plain = (pa, pb) => lang === 'hr' ? `${POSS[pa][0]} ${pname(pa)} i ${POSS[pb][1]} ${pname(pb)}` : `Your ${pname(pa)} and ${partner.name ? partner.name + '’s' : 'their'} ${pname(pb)}`;
  lastMatch = { big: ba.map((x, i) => [rowName[x[0]], x[0] !== 'Sun' && input.unk ? null : x[1], x[0] !== 'Sun' && partner.unk ? null : bb[i][1]]), score, a: A.bodies[0].con, b: B.bodies[0].con, nm, verdict: verdict[1 + l], rows: rows.map(x => [`${PL[x.pa][2]}${VS}${ASPG[x.k]}${VS}${PL[x.pb][2]}${VS}  ${plain(x.pa, x.pb)}`, `${PDOM[x.pa + x.pb][l].replace(/^./, ch => ch.toUpperCase())}: ${PVIBE[x.k][l]}.`]) };
  $('mRes').innerHTML = `<div class="score"><span class="n">${score}%</span><div><h3>${tag(A.bodies[0].con)} × ${tag(B.bodies[0].con)}</h3><p class="mut" style="margin:0">${esc(verdict[1 + l])}</p></div></div>
    <table class="stack" style="max-width:640px"><thead><tr><th></th><th>${t('mYou')}</th><th>${esc(nm)}</th></tr></thead><tbody>
    ${ba.map((x, i) => `<tr><td>${rowName[x[0]]}</td><td>${cell(x[1], x[0] !== 'Sun' && input.unk)}</td><td>${cell(bb[i][1], x[0] !== 'Sun' && partner.unk)}</td></tr>`).join('')}</tbody></table>
    <div class="tr" style="margin-top:22px">${rows.length ? rows.map(x => `<div><b><span class="g">${PL[x.pa][2]}${VS}${ASPG[x.k]}${VS}${PL[x.pb][2]}${VS}</span> ${label(x.pa, x.pb)}</b> <span class="mut small">${x.d.toFixed(1)}°</span><p>${esc(PDOM[x.pa + x.pb][l].replace(/^./, ch => ch.toUpperCase()))}: ${esc(PVIBE[x.k][l])}.</p></div>`).join('') : `<p class="mut">${t('mNone')}</p>`}</div>
    <div class="actions"><button class="btn" type="button" data-story="match">${t('stBtn')}</button></div><p class="note" style="margin-top:14px">${t('mHow')}</p>`;
}
$('mUnk').addEventListener('change', e => { $('mTime').disabled = e.target.checked; });
$('mf').addEventListener('submit', e => {
  e.preventDefault(); const err = $('mErr'); err.hidden = true;
  const date = $('mDate').value, yy = +date.slice(0, 4);
  if (!date || yy < 1800 || yy > 2100) { err.textContent = t('errDate'); err.hidden = false; return; }
  const c = findCity($('mPlace').value);
  if (!c) { err.textContent = t('errCity'); err.hidden = false; return; }
  partner = { name: $('mName').value.trim().slice(0, 40), date, time: $('mTime').value, unk: $('mUnk').checked || !$('mTime').value, place: c.n, lat: c.lat, lon: c.lon, tz: c.tz };
  store.set('partner', partner); renderMatch();
});

// ---------- Moon appearance ----------
// Lit fraction and bright-limb angle from the zenith (Meeus ch. 48): theta = chi - q,
// chi = position angle of the bright limb, q = parallactic angle. Measured from "up" toward the left (east).
function moonLook(date) {
  const tm = Astronomy.MakeTime(date), obs = new Astronomy.Observer(input.lat, input.lon, 0), d2r = Math.PI / 180;
  const m = Astronomy.Equator('Moon', tm, obs, true, true), s = Astronomy.Equator('Sun', tm, obs, true, true);
  const am = m.ra * 15 * d2r, dm = m.dec * d2r, as = s.ra * 15 * d2r, ds = s.dec * d2r;
  const chi = Math.atan2(Math.cos(ds) * Math.sin(as - am), Math.sin(ds) * Math.cos(dm) - Math.cos(ds) * Math.sin(dm) * Math.cos(as - am));
  const H = (Astronomy.SiderealTime(tm) * 15 + input.lon) * d2r - am, phi = input.lat * d2r;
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

function renderTonightMoon(dayMs) {
  const obs = new Astronomy.Observer(input.lat, input.lon, 0), l = L();
  let culm = null; try { culm = Astronomy.SearchHourAngle('Moon', obs, 0, Astronomy.MakeTime(new Date(dayMs)), +1); } catch (e) {}
  const when = culm ? culm.time.date : new Date(dayMs), look = moonLook(when);
  const tstr = when.toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit', timeZone: input.tz });
  const sameDay = when.toLocaleDateString('en-CA', { timeZone: input.tz }) === dayISO;
  const dayStr = sameDay ? '' : ' ' + when.toLocaleDateString(loc(), { weekday: 'short', timeZone: input.tz });
  $('dMoonFig').innerHTML = moonSVG(look, 132);
  const az = look.az, dirn = az > 90 && az < 270 ? 0 : 1;
  $('dMoonTxt').innerHTML = esc(t('phase')(PHASES[phaseIdx(look.ph, look.k)][l], Math.round(look.k * 100))) + ' ' +
    (look.alt > 0 ? t('dMoonHi')(esc(tstr + dayStr), Math.round(look.alt), dirn, tag(look.con)) : esc(t('dMoonLow')));
}

// ---------- Precession: your birthday across the ages ----------
let precYear = new Date().getFullYear(), precKey = '', precStrip = null;
const fmtYear = y => y <= 0 ? (lang === 'hr' ? `${1 - y}. pr. Kr.` : `${1 - y} BCE`) : (lang === 'hr' ? `${y}.` : `${y} CE`);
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
  const now = new Date().getFullYear(), r = sunOnBirthday(precYear), l = L();
  $('pStrip').innerHTML = precStrip.map(s => `<div class="${r.con === s.con && precYear >= s.start && precYear < s.end ? 'hit' : ''}" style="width:${(100 * (s.end - s.start) / (P1 - P0)).toFixed(3)}%" title="${esc(cname(s.con))}"><span class="g">${cglyph(s.con)}</span></div>`).join('') + `<i class="mk" style="left:calc(${pPct(precYear)} - 1px)"></i>`;
  $('pMarks').innerHTML = [[-500, t('pM1'), 0], [now, t('pM2'), 1], [2600, t('pM3'), 0]].map(([y, s, row]) => `<span style="left:${pPct(y)};top:${row * 17}px">${esc(s)}</span>`).join('');
  $('pYear').value = precYear;
  const [, m, d] = input.date.split('-').map(Number);
  const dm = new Date(Date.UTC(2000, m - 1, d)).toLocaleDateString(loc(), { day: 'numeric', month: 'long', timeZone: 'UTC' });
  $('pYearTxt').textContent = fmtYear(precYear);
  $('pGlyph').textContent = cglyph(r.con) || '✶' + VS;
  const tense = precYear < now - 1 ? 0 : precYear > now + 1 ? 2 : 1;
  $('pHead').innerHTML = t('pHead')(esc(dm), tag(r.con), tense);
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
  const host = (location.hostname && !/claude|localhost|^$/.test(location.hostname)) ? location.hostname : 'realsky';
  const footer = () => { c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.75)'; c.font = `500 36px ${SAN}`; c.fillText(t('stCta'), W / 2, H - 150); c.fillStyle = '#fff'; c.font = `600 44px ${SAN}`; c.fillText(host, W / 2, H - 92); };
  if (kind === 'sky') {
    const sun = result.bodies[0], oldS = SIGNS[sun.sign], same = oldS === sun.con;
    c.fillStyle = 'rgba(255,255,255,.55)'; fitFont(c, same ? t('stSame') : t('stOld')(cname(oldS)), 920, 84, SER); c.fillText(same ? t('stSame') : t('stOld')(cname(oldS)), 80, 300);
    if (!same) { const w = c.measureText(t('stOld')(cname(oldS))).width; c.fillRect(80, 272, w, 5); }
    c.fillStyle = '#fff'; fitFont(c, t('stWas'), 920, 84, SER); c.fillText(t('stWas'), 80, 395);
    c.fillStyle = ACC; fitFont(c, cglyph(sun.con) + ' ' + cname(sun.con), 920, 130, `${SER},${SAN}`); c.fillText(cglyph(sun.con) + ' ' + cname(sun.con), 80, 530);
    const sc = document.createElement('canvas'); sc.width = 940; sc.height = 940;
    paintSky(sc.getContext('2d'), 940, 940, result.time.date, { ink: 'rgba(255,255,255,.85)', mut: 'rgba(255,255,255,.35)', acc: ACC, rf: 0.47 });
    c.drawImage(sc, 70, 590);
    const cols = [[t('cSun'), sun.con], [t('cMoon'), result.bodies[1].con], [t('cRise'), result.asc && !input.unk ? result.asc.con : null]];
    cols.forEach(([lab, s], i) => { const x = 80 + i * 320; c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,.6)'; c.font = `500 34px ${SAN}`; c.fillText(lab, x, 1600); c.fillStyle = '#fff'; fitFont(c, s ? (cglyph(s) + ' ' + cname(s)) : '?', 300, 46, SAN, '600'); c.fillText(s ? (cglyph(s) + ' ' + cname(s)) : '?', x, 1660); });
  } else {
    const m = lastMatch; if (!m) return null;
    c.textAlign = 'left'; c.fillStyle = '#fff'; fitFont(c, t('stMatch')(m.nm), 920, 80, SER); c.fillText(t('stMatch')(m.nm), 80, 300);
    c.fillStyle = ACC; c.font = `300px ${SER}`; c.fillText(m.score + '%', 70, 600);
    c.fillStyle = '#fff'; fitFont(c, cglyph(m.a) + ' ' + cname(m.a) + '  ×  ' + cglyph(m.b) + ' ' + cname(m.b), 920, 64, `${SER},${SAN}`); c.fillText(cglyph(m.a) + ' ' + cname(m.a) + '  ×  ' + cglyph(m.b) + ' ' + cname(m.b), 80, 720);
    c.fillStyle = 'rgba(255,255,255,.7)'; fitFont(c, m.verdict, 920, 48, SER); c.fillText(m.verdict, 80, 800);
    let y = 930;
    for (const row of m.rows.slice(0, 4)) { c.fillStyle = '#fff'; fitFont(c, row[0], 920, 40, SAN, '600'); c.fillText(row[0], 80, y); c.fillStyle = 'rgba(255,255,255,.7)'; fitFont(c, row[1], 920, 38, SAN); c.fillText(row[1], 80, y + 52); y += 135; }
    y = Math.max(y + 40, 1430);
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(80, y - 70, 920, 2);
    c.fillStyle = 'rgba(255,255,255,.6)'; c.font = `500 34px ${SAN}`; c.fillText(t('mYou'), 380, y); fitFont(c, m.nm, 300, 34, SAN, '500'); c.fillText(m.nm, 700, y);
    m.big.forEach(([lab, sa, sb], i) => { const yy = y + 80 + i * 76; c.fillStyle = 'rgba(255,255,255,.6)'; c.font = `500 34px ${SAN}`; c.fillText(lab, 80, yy); c.fillStyle = '#fff';
      for (const [s, x] of [[sa, 380], [sb, 700]]) { const txt = s ? cglyph(s) + ' ' + cname(s) : '?'; fitFont(c, txt, 300, 40, SAN, '600'); c.fillText(txt, x, yy); } });
  }
  footer();
  return cvs;
}
async function openStory(kind) {
  const cvs = await makeStory(kind); if (!cvs) return;
  $('story').hidden = false; $('stImg').src = cvs.toDataURL('image/png');
  storyBlob = await new Promise(r => cvs.toBlob(r, 'image/png'));
  const url = storyBlob ? URL.createObjectURL(storyBlob) : $('stImg').src;
  $('stDl').href = url; $('stDl').setAttribute('download', `real-sky-${kind}.png`);
  let canShare = false; try { canShare = !!(storyBlob && navigator.canShare && navigator.canShare({ files: [new File([storyBlob], 'real-sky.png', { type: 'image/png' })] })); } catch (e) {}
  $('stShare').hidden = !canShare; $('stClose').focus();
}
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
const DIR8 = { en: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], hr: ['sjeveru', 'sjeveroistoku', 'istoku', 'jugoistoku', 'jugu', 'jugozapadu', 'zapadu', 'sjeverozapadu'] };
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
  const [y, m, d] = dayISO.split('-').map(Number), obs = new Astronomy.Observer(P.lat, P.lon, 0);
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
  if (!cLast || !cLast.best || $('p-today').hidden || cCv.clientWidth === 0) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cCv.clientWidth;
  cCv.width = Math.round(W * dpr); cCv.height = Math.round(W * dpr);
  const c = cCv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, W);
  paintSky(c, W, W, new Date(cLast.best.ms), { lat: cLast.P.lat, lon: cLast.P.lon, mark: cLast.cv, rf: 0.44 });
}
const cRO = new ResizeObserver(drawConstSky); cRO.observe(cCv);

function renderConstTonight() {
  if (!result) return;
  const r = cLast = constTonight(), l = L(), P = r.P;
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
    const a = Math.round(r.best.alt), dir = DIR8[lang][Math.round(r.best.az / 45) % 8];
    $('cTxt').innerHTML = t('cBest')(esc(tf(r.best.ms)), dir, t('cHeight')(a));
    const parts = [r.rise ? t('cRise')(tf(r.rise)) : t('cUpDusk'), r.set ? t('cSet')(tf(r.set)) : t('cUpDawn'), t('cDark')(tf(r.win.dusk.getTime()), tf(r.win.dawn.getTime()))];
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
  const q = lang === 'hr' ? ['planetarij', 'zvjezdarnica', 'astronomsko društvo'] : ['planetarium', 'observatory', 'astronomy club'];
  $('cPlugTxt').textContent = t('cPlug')(cname(r.con));
  $('cLinks').innerHTML = [t('cL1'), t('cL2'), t('cL3')].map((lab, i) => `<a class="btn ghost sm" href="https://www.google.com/maps/search/${encodeURIComponent(q[i])}" target="_blank" rel="noopener">${esc(lab)}</a>`).join('');
  drawConstSky();
}
$('cPlace').addEventListener('change', () => {
  const v = $('cPlace').value.trim();
  if (!v) { here = null; store.set('here', null); renderConstTonight(); return; }
  const c = findCity(v); if (!c) { $('cLocNote').textContent = t('errCity'); return; }
  here = { name: c.n, lat: c.lat, lon: c.lon, tz: c.tz }; store.set('here', here); renderConstTonight();
});
$('cGeo').addEventListener('click', () => {
  const fail = () => { $('cLocNote').textContent = t('cGeoErr'); };
  try {
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(p => {
      let tz = 'UTC'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
      here = { name: '', lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), tz, geo: true }; store.set('here', here); renderConstTonight();
    }, fail, { timeout: 10000, maximumAge: 6e5 });
  } catch (e) { fail(); }
});

// ---------- Tabs ----------
const TABS = ['sky', 'dome', 'reading', 'today', 'match', 'learn'];
function showTab() {
  const h0 = location.hash.slice(1), h = h0 === 'calendar' ? 'learn' : h0, cur = TABS.includes(h) ? h : 'sky';
  for (const id of TABS) $('p-' + id).hidden = id !== cur;
  for (const a of document.querySelectorAll('.tabs a')) a.setAttribute('aria-selected', a.dataset.tab === cur);
  if (cur === 'sky') drawWheel(); if (cur === 'dome') drawDome(); if (cur === 'learn') renderPrec(); if (cur === 'today') drawConstSky();
  const at = document.querySelector('.tabs a[aria-selected=true]'), tw = at && at.parentElement; if (tw) tw.scrollLeft = at.offsetLeft - (tw.clientWidth - at.offsetWidth) / 2;
}
window.addEventListener('hashchange', showTab);

// ---------- Form ----------
$('cities').innerHTML = CITIES.map(c => `<option value="${esc(c.n)}"></option>`).join('');
let zones = []; try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) {}
if (!zones.includes('UTC')) zones.unshift('UTC');
for (const z of [...new Set(CITIES.map(c => c.tz))]) if (!zones.includes(z)) zones.push(z);
$('tz').innerHTML = zones.map(z => `<option>${esc(z)}</option>`).join('');
function fillForm() {
  $('date').value = input.date; $('time').value = input.time || ''; $('unk').checked = !!input.unk; $('time').disabled = !!input.unk;
  $('place').value = input.cust ? '' : input.place; $('place').disabled = !!input.cust; $('cust').checked = !!input.cust; $('custom').classList.toggle('on', !!input.cust);
  $('lat').value = input.lat; $('lon').value = input.lon; $('tz').value = input.tz;
}
$('unk').addEventListener('change', e => { $('time').disabled = e.target.checked; });
$('cust').addEventListener('change', e => { $('custom').classList.toggle('on', e.target.checked); $('place').disabled = e.target.checked; });
const findCity = v => CITIES.find(c => c.n.toLowerCase() === v.trim().toLowerCase());
$('place').addEventListener('change', () => { const c = findCity($('place').value); if (c) { $('lat').value = c.lat; $('lon').value = c.lon; $('tz').value = c.tz; } });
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
    const c = findCity($('place').value);
    if (!c) { err.textContent = t('errPlace'); err.hidden = false; return; }
    Object.assign(next, { place: c.n, lat: c.lat, lon: c.lon, tz: c.tz });
  }
  input = next; store.set('input', input); domeOff = 0; $('domeOff').value = 0;
  try { compute(); render(); } catch (ex) { err.textContent = String(ex.message || ex); err.hidden = false; }
});
const setLang = x => { lang = x; store.set('lang', x); renderStatic(); render(); };
$('l-en').addEventListener('click', () => setLang('en'));
$('l-hr').addEventListener('click', () => setLang('hr'));
$('copy').addEventListener('click', () => {
  const r = result, l = L(), rise = r.asc && !input.unk ? cname(r.asc.con) : '';
  const lines = [t('share')(cname(r.bodies[0].con), cname(r.bodies[1].con), rise)].concat(r.bodies.slice(2).map(b => `${PL[b.body][2]} ${pname(b.body)}: ${cname(b.con)}`));
  const done = m => { $('copied').textContent = m; };
  try { navigator.clipboard.writeText(lines.join('\n')).then(() => done(t('copied')), () => done(t('copyFail'))); } catch (e) { done(t('copyFail')); }
});

fillForm(); fillMatchForm(); renderStatic();
try { compute(); render(); } catch (ex) { $('err').textContent = String(ex.message || ex); $('err').hidden = false; }
showTab();
}
