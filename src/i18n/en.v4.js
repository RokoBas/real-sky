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
