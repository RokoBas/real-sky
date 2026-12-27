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
