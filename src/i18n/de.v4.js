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
