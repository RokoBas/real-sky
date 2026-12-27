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
