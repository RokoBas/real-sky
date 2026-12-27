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
