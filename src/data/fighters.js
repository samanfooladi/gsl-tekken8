/**
 * The Fighters roster (section 3). Data only: the section renders whatever is here.
 *
 * Fields:
 *   id        unique, url-safe
 *   short     big name on stage and on the tile ("Devil Jin")
 *   full      full name ("Jin Kazama")
 *   style     fighting style
 *   origin    country / place
 *   bio       plain-text paragraph about the fighter
 *   portrait  tile image (a transparent render works: the tile shows its top)
 *   render    transparent image for the stage
 * Empty fields are fine: a tile without a portrait shows the name, the stage
 * shows nothing, and missing info shows "—".
 *
 * Adding a fighter: put the image in public/assets/fighters/ and add an entry.
 * Order = roster order (11 per row on desktop). The "?" next-season tile is
 * added by the section after the last fighter.
 */

/** Same transparent render for the tile and the stage. */
const art = (file) => ({ portrait: `/assets/fighters/${file}`, render: `/assets/fighters/${file}` });

/** @typedef {{ id: string, short: string, full: string, style: string, origin: string, bio: string, portrait: string, render: string }} Fighter */

/** @type {Fighter[]} */
export const FIGHTERS = [
  {
    id: 'jin',
    short: 'Jin',
    full: 'Jin Kazama',
    style: 'Karate',
    origin: 'Japan',
    bio: 'Heir to the Mishima bloodline and the Devil Gene he despises. Jin has stopped running from his own power: reunited with his mother, he stands as the last line of defence against his father’s war on the world.',
    ...art('jin.webp'),
  },
  {
    id: 'kazuya',
    short: 'Kazuya',
    full: 'Kazuya Mishima',
    style: 'Mishima Style Fighting Karate',
    origin: 'Japan',
    bio: 'Having finally defeated his father Heihachi, Kazuya rules G Corporation and has turned its forces on the entire world. Fully in command of the Devil Gene, he wants one last thing: to erase his son.',
    ...art('kazuya.webp'),
  },
  {
    id: 'jun',
    short: 'Jun',
    full: 'Jun Kazama',
    style: 'Kazama Style Traditional Martial Arts',
    origin: 'Japan',
    bio: 'Jin’s mother, absent for over twenty-five years, returns to the King of Iron Fist Tournament. Gentle by nature but devastating when she has to be, she fights to free her son from the darkness in his blood.',
    ...art('Jun-Kazama_new.webp'),
  },
  {
    id: 'reina',
    short: 'Reina',
    full: 'Reina',
    style: 'Mishima Style Fighting Karate',
    origin: 'Japan',
    bio: 'A cheerful college student with a mysterious connection to the Mishima family. Behind the friendly smile is a fighter who knows the Mishima style a little too well — and has her own reasons for entering.',
    ...art('Reina_new.webp'),
  },
  {
    id: 'alisa',
    short: 'Alisa',
    full: 'Alisa Bosconovitch',
    style: 'Android Combat System Prototype',
    origin: 'Russia',
    bio: 'An android built in the likeness of Dr. Bosconovitch’s late daughter. Kind-hearted and loyal to Jin, she fights with rocket boosters, chainsaw arms and a detachable head.',
    ...art('Alisa_new.webp'),
  },
  {
    id: 'asuka',
    short: 'Asuka',
    full: 'Asuka Kazama',
    style: 'Kazama Style Traditional Martial Arts',
    origin: 'Japan',
    bio: 'Jin’s cousin and a self-appointed street vigilante from Osaka. Asuka shares the Kazama family’s mysterious power to purify devils — and a short temper with anyone who picks a fight.',
    ...art('Asuka_new.webp'),
  },
  {
    id: 'azucena',
    short: 'Azucena',
    full: 'Azucena Milagros Ortiz Castillo',
    style: 'Mixed Martial Arts',
    origin: 'Peru',
    bio: 'The CEO of a Peruvian coffee empire and an undefeated mixed martial artist. Azucena enters the tournament to promote her beans — and to prove that coffee, and she, are the best in the world.',
    ...art('Azucena_new.webp'),
  },
  {
    id: 'bryan',
    short: 'Bryan',
    full: 'Bryan Fury',
    style: 'Kickboxing',
    origin: 'USA',
    bio: 'A former cop revived as a cyborg, Bryan lives only for the thrill of battle. Chaotic and cruel, he joins whichever side promises the most violence.',
    ...art('Bryan-Fury_new.webp'),
  },
  {
    id: 'claudio',
    short: 'Claudio',
    full: 'Claudio Serafino',
    style: 'Exorcism Arts of the Sirius Clan',
    origin: 'Italy',
    bio: 'The confident leader of the Sirius Marksmen, an ancient order that hunts the supernatural. Claudio wields the light of the star Sirius against devils — and Kazuya is the biggest one yet.',
    ...art('Claudio-Serafino_new.webp'),
  },
  {
    id: 'devil-jin',
    short: 'Devil Jin',
    full: 'Devil Jin',
    style: 'Mishima Style Fighting Karate',
    origin: 'Japan',
    bio: 'The Devil Gene’s full manifestation in Jin: winged, merciless and armed with laser beams. Jin has fought this side of himself for years; in Tekken 8 he must learn to wield it.',
    ...art('devil-jin_new.webp'),
  },
  {
    id: 'dragunov',
    short: 'Dragunov',
    full: 'Sergei Dragunov',
    style: 'Commando Sambo',
    origin: 'Russia',
    bio: 'A silent Russian special-forces operative known as the White Angel of Death. Dragunov never speaks, never hesitates and never leaves a mission unfinished.',
    ...art('Sergei-Dragunov_new.webp'),
  },
  {
    id: 'feng',
    short: 'Feng',
    full: 'Feng Wei',
    style: 'God Fist',
    origin: 'China',
    bio: 'A ruthless master of the God Fist style who once wiped out his own dojo in search of a secret scroll. Feng fights only to prove that his strength has no equal.',
    ...art('Feng-Wei_new.webp'),
  },
  {
    id: 'hwoarang',
    short: 'Hwoarang',
    full: 'Hwoarang',
    style: 'Taekwondo',
    origin: 'South Korea',
    bio: 'A hot-headed Taekwondo prodigy with lightning-fast kicks and a long-running rivalry with Jin. Hwoarang wants one thing: to settle the score with him, face to face.',
    ...art('Hwoarang_new.webp'),
  },
  {
    id: 'jack-8',
    short: 'Jack-8',
    full: 'Jack-8',
    style: 'Brute Force',
    origin: 'Russia',
    bio: 'The latest in a long line of military androids, built to protect and to obey. What Jack lacks in finesse he makes up for in sheer mechanical power.',
    ...art('Jack-8_new.webp'),
  },
  {
    id: 'king',
    short: 'King',
    full: 'King',
    style: 'Pro Wrestling',
    origin: 'Mexico',
    bio: 'A masked luchador who fights to fund the orphanage he runs. Behind the jaguar mask is a gentle soul — and some of the most brutal throws in the tournament.',
    ...art('King_new.webp'),
  },
  {
    id: 'kuma',
    short: 'Kuma',
    full: 'Kuma',
    style: 'Kuma Shinken',
    origin: 'Japan',
    bio: 'Heihachi Mishima’s loyal bear bodyguard, trained in a martial art of his own. Kuma fights to honour his master — and to win the heart of Panda.',
    ...art('Kuma_new.webp'),
  },
  {
    id: 'lars',
    short: 'Lars',
    full: 'Lars Alexandersson',
    style: 'Tekken Force Martial Arts',
    origin: 'Sweden',
    bio: 'Heihachi’s illegitimate son and a leader of the resistance against the Mishima war machine. Lars is a soldier first, fighting to end the bloodline’s conflict for good.',
    ...art('Lars-Alexandersson_new.webp'),
  },
  {
    id: 'law',
    short: 'Law',
    full: 'Marshall Law',
    style: 'Martial Arts',
    origin: 'USA',
    bio: 'A martial artist and restaurant owner who idolises Bruce Lee. Law enters the tournament to keep his dojo and his business afloat, with acrobatic kicks and plenty of attitude.',
    ...art('Marshall-Law_new.webp'),
  },
  {
    id: 'lee',
    short: 'Lee',
    full: 'Lee Chaolan',
    style: 'Martial Arts',
    origin: 'Japan',
    bio: 'Heihachi’s adopted son, Kazuya’s rival and a wealthy businessman. Lee pairs a flamboyant style with lightning kicks, and never misses a chance to get under Kazuya’s skin.',
    ...art('lee_new.webp'),
  },
  {
    id: 'leo',
    short: 'Leo',
    full: 'Leo Kliesen',
    style: 'Bajiquan',
    origin: 'Germany',
    bio: 'A calm and capable Bajiquan fighter who once searched for the truth behind their mother’s death. Leo now fights alongside the allies working to stop G Corporation.',
    ...art('Leo_new.webp'),
  },
  {
    id: 'leroy',
    short: 'Leroy',
    full: 'Leroy Smith',
    style: 'Wing Chun',
    origin: 'USA',
    bio: 'A Wing Chun master from New York who fights with a cane and his loyal dog Abel at his side. Leroy hunts down those who wronged him — and has no patience for cruelty.',
    ...art('Leroy-Smith_new.webp'),
  },
  {
    id: 'lili',
    short: 'Lili',
    full: 'Emilie De Rochefort',
    style: 'Street Fighting',
    origin: 'Monaco',
    bio: 'The daughter of a Monégasque oil magnate who finds the thrill of fighting irresistible. Elegant and fearless, Lili fights like a dancer and treats every match as a duel.',
    ...art('Lili_new.webp'),
  },
  {
    id: 'nina',
    short: 'Nina',
    full: 'Nina Williams',
    style: 'Assassination Arts',
    origin: 'Ireland',
    bio: 'A cold, professional assassin who has worked for whoever pays best — including the Mishimas. Nina’s precise strikes and breaks leave opponents no room for mistakes.',
    ...art('Nina-Williams_new.webp'),
  },
  {
    id: 'panda',
    short: 'Panda',
    full: 'Panda',
    style: 'Kuma Shinken',
    origin: 'China',
    bio: 'Xiaoyu’s faithful bodyguard, raised in the mountains of China. Panda looks cuddly, but crosses her friend’s path at your peril.',
    ...art('Panda_new.webp'),
  },
  {
    id: 'paul',
    short: 'Paul',
    full: 'Paul Phoenix',
    style: 'Judo-based Martial Arts',
    origin: 'USA',
    bio: 'A biker with towering hair and an even bigger ego, Paul is convinced he is the strongest fighter in the universe. His Deathfist is one of the most feared punches in the game.',
    ...art('Paul-Phoenix_new.webp'),
  },
  {
    id: 'raven',
    short: 'Raven',
    full: 'Raven',
    style: 'Ninjutsu',
    origin: 'Unknown',
    bio: 'A shadowy intelligence agent and master ninja. Raven works in secret, moving in and out of the fight like a shadow to keep watch over the war between father and son.',
    ...art('Raven_new.webp'),
  },
  {
    id: 'shaheen',
    short: 'Shaheen',
    full: 'Shaheen',
    style: 'Martial Arts',
    origin: 'Saudi Arabia',
    bio: 'A former special-forces soldier searching for a friend lost to the Mishima conflict. Disciplined and honourable, Shaheen fights with calculated, close-quarters precision.',
    ...art('Shaheen_new.webp'),
  },
  {
    id: 'steve',
    short: 'Steve',
    full: 'Steve Fox',
    style: 'Boxing',
    origin: 'United Kingdom',
    bio: 'A British boxing champion and the son Nina Williams never knew she had. Steve relies entirely on his fists — footwork, weaving and lightning-fast combinations.',
    ...art('Steve-Fox_new.webp'),
  },
  {
    id: 'victor',
    short: 'Victor',
    full: 'Victor Chevalier',
    style: 'Special Forces Combat',
    origin: 'France',
    bio: 'A refined French veteran who leads a UN special-forces unit. Armed with a blade and a pistol, Victor is the man behind the resistance’s fight against G Corporation.',
    ...art('Victor-Chevalier_new.webp'),
  },
  {
    id: 'xiaoyu',
    short: 'Xiaoyu',
    full: 'Ling Xiaoyu',
    style: 'Chinese Martial Arts',
    origin: 'China',
    bio: 'A bright, determined student and one of Jin’s oldest friends. Xiaoyu dodges and spins with acrobatic Chinese martial arts, still hoping to bring Jin back from the edge.',
    ...art('Ling-Xiaoyu_new.webp'),
  },
  {
    id: 'yoshimitsu',
    short: 'Yoshimitsu',
    full: 'Yoshimitsu',
    style: 'Advanced Manji Ninjutsu',
    origin: 'Japan',
    bio: 'The masked leader of the Manji Clan, a band of noble thieves who steal from the corrupt to help the poor. Yoshimitsu fights with a sword, unpredictable tricks and a mysterious past.',
    ...art('Yoshimitsu_new.webp'),
  },
  {
    id: 'zafina',
    short: 'Zafina',
    full: 'Zafina',
    style: 'Ancient Assassination Arts',
    origin: 'Egypt',
    bio: 'A guardian of a sacred tomb, sworn to stop the forces of darkness. Zafina fights in eerie, contorted stances, guided by prophecies only she understands.',
    ...art('Zafina_new.webp'),
  },
];

/** The fighter shown first. */
export const DEFAULT_FIGHTER = 'jin';
