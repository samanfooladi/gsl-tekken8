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
 *   face      optional { x, y }: where the face is in the portrait, as 0‥1 of
 *             its width/height. The tile centres that point. Leave it out
 *             when the face is near the top-centre (the default framing).
 * Empty fields are fine: a tile without a portrait shows the name, the stage
 * shows nothing, and missing info shows "—".
 *
 * Adding a fighter: put the image in public/assets/fighters/ and add an entry.
 * Order = roster order (11 per row on desktop). The "?" next-season tile is
 * added by the section after the last fighter.
 */

/** Same transparent render for the tile and the stage. */
const art = (file) => ({ portrait: `/assets/fighters/${file}`, render: `/assets/fighters/${file}` });

/** @typedef {{ id: string, short: string, full: string, style: string, origin: string, bio: string, portrait: string, render: string, face?: { x: number, y: number } }} Fighter */

/** @type {Fighter[]} */
export const FIGHTERS = [
  {
    id: 'jin',
    short: "Jin",
    full: "Jin Kazama",
    style: "Traditional Karate / Kazama-style martial arts",
    origin: "Japan",
    bio: "He hates his devil blood and wants to end the bloodline. He teams up with Lars on a plan to eliminate Kazuya, after once plunging the world into chaos to resurrect Azazel.",
    ...art('jin.webp'),
  },
  {
    id: 'kazuya',
    short: "Kazuya",
    full: "Kazuya Mishima",
    style: "Mishima-style Karate",
    origin: "Japan",
    bio: "He used his devil power and G Corp to take over the world, defeated his father, and crushed the Zaibatsu. G Corp now dominates with an iron fist.",
    ...art('kazuya.webp'),
  },
  {
    id: 'jun',
    short: "Jun",
    full: "Jun Kazama",
    style: "Kazama-style Traditional Martial Arts",
    origin: "Japan",
    bio: "Jin's mother, who can communicate with animals. As a conservation officer she pursued Kazuya over animal smuggling, and the two grew close.",
    ...art('Jun-Kazama_new.webp'),
    face: { x: 0.37, y: 0.15 }, // off-centre face: centre it in the tile
  },
  {
    id: 'reina',
    short: "Reina",
    full: "Reina",
    style: "Taido / Mishima-style Karate",
    origin: "Japan",
    bio: "A mysterious fighter with lightning-fast moves and a student at Mishima Polytechnical School.",
    ...art('Reina_new.webp'),
  },
  {
    id: 'alisa',
    short: "Alisa",
    full: "Alisa Bosconovitch",
    style: "High-Mobility Combat / Mechanical Weapons",
    origin: "Unknown (Artificial)",
    bio: "An android built to protect Jin. She was forced to fight Lars, rebooted afterward, and joined the rebels. When she asks Dr. Bosconovitch to fix her \"malfunction\", she learns Jin's control over her is gone.",
    ...art('Alisa_new.webp'),
  },
  {
    id: 'asuka',
    short: "Asuka",
    full: "Asuka Kazama",
    style: "Kazama-style Traditional Martial Arts",
    origin: "Japan",
    bio: "A Kazama-style martial artist and peacemaker. After beating Lili, she gets stalked, and finds her dojo bought and covered in roses.",
    ...art('Asuka_new.webp'),
  },
  {
    id: 'azucena',
    short: "Azucena",
    full: "Azucena Milagros Ortiz Castillo",
    style: "Mixed Martial Arts (MMA)",
    origin: "Peru",
    bio: "A Peruvian MMA champion nicknamed the \"Coffee Queen\". She grew up on her family's high-altitude coffee farm, and her experimental beans won top quality honors at a world trade fair.",
    ...art('Azucena_new.webp'),
  },
  {
    id: 'bryan',
    short: "Bryan",
    full: "Bryan Fury",
    style: "Kickboxing",
    origin: "USA",
    bio: "A replicant powered by a perpetual generator who keeps waging war worldwide and is hunted by international police. After an overheating incident, he wakes up in a wrecked area with no memory of the destruction.",
    ...art('Bryan-Fury_new.webp'),
  },
  {
    id: 'claudio',
    short: "Claudio",
    full: "Claudio Serafino",
    style: "Sirius-style Exorcist Arts",
    origin: "Italy",
    bio: "The leader of the Sirius Marksmen exorcists, from an Italian lineage of blue-flame exorcists. He allies with Heihachi against the devil gene and gets close to Xiaoyu to find Jin.",
    ...art('Claudio-Serafino_new.webp'),
  },
  {
    id: 'devil-jin',
    short: "Devil Jin",
    full: "Devil Jin",
    style: "Mishima-style Martial Arts / Devil Techniques",
    origin: "Japan",
    bio: "Jin's devil form, which has lost all reason to the devil blood. He flies on black wings with inhuman abilities.",
    ...art('devil-jin_new.webp'),
  },
  {
    id: 'dragunov',
    short: "Dragunov",
    full: "Sergei Dragunov",
    style: "Combat Sambo",
    origin: "Russia",
    bio: "A feared Russian Commando Sambo fighter known as the \"White Angel of Death\". The tournament stopped when Heihachi vanished, and he returned home on his first-ever extended leave.",
    ...art('Sergei-Dragunov_new.webp'),
  },
  {
    id: 'feng',
    short: "Feng",
    full: "Feng Wei",
    style: "Chinese Kenpo",
    origin: "China",
    bio: "A Taijiquan master who follows the God Fist scrolls, aiming to become the Dragon God. He was crushed by Leroy Smith at the last tournament.",
    ...art('Feng-Wei_new.webp'),
  },
  {
    id: 'hwoarang',
    short: "Hwoarang",
    full: "Hwoarang",
    style: "Taekwondo",
    origin: "South Korea",
    bio: "A Taekwondo master who considers Jin his rival. He beat the rampaging Jin, but Jin vanished, so he trains to work out what he really wants.",
    ...art('Hwoarang_new.webp'),
    face: { x: 0.76, y: 0.28 }, // off-centre face: centre it in the tile
  },
  {
    id: 'jack-8',
    short: "Jack-8",
    full: "Jack-8",
    style: "Brute Force / Military Combat",
    origin: "Unknown (Artificial)",
    bio: "G Corp's newest humanoid weapon. His developer Jane, whose life a Jack once saved, built him with a much faster-learning AI.",
    ...art('Jack-8_new.webp'),
  },
  {
    id: 'king',
    short: "King",
    full: "King",
    style: "Professional Wrestling",
    origin: "Mexico",
    bio: "A Mexican wrestling champion who runs an orphanage. The war has left many more children needing help, so he needs to raise a lot of money.",
    ...art('King_new.webp'),
  },
  {
    id: 'kuma',
    short: "Kuma",
    full: "Kuma",
    style: "Kuma Shinken / Bear-based Fighting",
    origin: "Unknown (Animal)",
    bio: "Heihachi's bear and a Tekken Force member. He helps with disaster relief across Southeast Asia and waits for his master, who never returned.",
    ...art('Kuma_new.webp'),
  },
  {
    id: 'lars',
    short: "Lars",
    full: "Lars Alexandersson",
    style: "Tekken Force Martial Arts",
    origin: "Sweden",
    bio: "Heihachi's illegitimate son and a former Tekken Force officer. He led a coup, then formed the Yggdrasil rebel army against G Corp.",
    ...art('Lars-Alexandersson_new.webp'),
  },
  {
    id: 'law',
    short: "Law",
    full: "Marshall Law",
    style: "Jeet Kune Do",
    origin: "USA",
    bio: "A martial arts master in debt after his son's motorcycle accident. His dojo was repossessed while he was away looking for someone to take it over.",
    ...art('Marshall-Law_new.webp'),
  },
  {
    id: 'lee',
    short: "Lee",
    full: "Lee Chaolan",
    style: "Martial Arts",
    origin: "Japan",
    bio: "Heihachi's adopted son and head of Violet Systems. He hates both Heihachi and Kazuya, and at first plans to use Lars. He then sincerely backs him and helps form and arm the Yggdrasil rebel army.",
    ...art('lee_new.webp'),
  },
  {
    id: 'leo',
    short: "Leo",
    full: "Leo Kliesen",
    style: "Bajiquan",
    origin: "Germany",
    bio: "A German Bajiquan fighter. He investigates his mother's death and learns Kazuya ordered key researchers to be \"taken care of\".",
    ...art('Leo_new.webp'),
  },
  {
    id: 'leroy',
    short: "Leroy",
    full: "Leroy Smith",
    style: "Wing Chun",
    origin: "USA",
    bio: "A Wing Chun master hailed in New York for beating the gangs. He enters the tournament to shut down the Mishima Zaibatsu, then sets out against G Corp with his dog Sugar.",
    ...art('Leroy-Smith_new.webp'),
  },
  {
    id: 'lili',
    short: "Lili",
    full: "Lili de Rochefort",
    style: "Street Fighting / Gymnastics",
    origin: "Monaco",
    bio: "A wealthy heiress from Monaco who secretly travels the world to fight. She's obsessed with beating her rival Asuka, so she buys Asuka's dojo, fills it with roses and sends a formal challenge.",
    ...art('Lili_new.webp'),
  },
  {
    id: 'nina',
    short: "Nina",
    full: "Nina Williams",
    style: "Aikido & Koppojutsu",
    origin: "Ireland",
    bio: "A freelance assassin and former Tekken Force commander. Kazuya recruits her as commander of G Corp's forces.",
    ...art('Nina-Williams_new.webp'),
  },
  {
    id: 'panda',
    short: "Panda",
    full: "Panda",
    style: "Bear-based Fighting",
    origin: "Unknown (Animal)",
    bio: "Xiaoyu's pet and bodyguard. She tracks Xiaoyu to the Mishima building and then follows her journey to find Jin.",
    ...art('Panda_new.webp'),
  },
  {
    id: 'paul',
    short: "Paul",
    full: "Paul Phoenix",
    style: "Integrated Martial Arts",
    origin: "USA",
    bio: "A hot-blooded judo-based fighter who wants to be the strongest in the universe. The tournament was suspended, he got almost none of the prize money, and he fell into poverty.",
    ...art('Paul-Phoenix_new.webp'),
  },
  {
    id: 'raven',
    short: "Raven",
    full: "Raven",
    style: "Ninjutsu",
    origin: "Unknown",
    bio: "A ninjutsu master and special-ops agent for the UN's independent forces. He trains again with his master, expecting more chaos from the Mishima–G Corp war.",
    ...art('Raven_new.webp'),
  },
  {
    id: 'shaheen',
    short: "Shaheen",
    full: "Shaheen",
    style: "Military Self-Defense",
    origin: "Saudi Arabia",
    bio: "A Saudi private-military operative who investigates his best friend's death. He learns Kazuya was behind it.",
    ...art('Shaheen_new.webp'),
  },
  {
    id: 'steve',
    short: "Steve",
    full: "Steve Fox",
    style: "Boxing",
    origin: "United Kingdom",
    bio: "A British middleweight boxing champion raised as a Zaibatsu test subject. He finds out Nina is his genetic mother, and she refuses to acknowledge him. His friends Paul and Marshall pull him out of his slump.",
    ...art('Steve-Fox_new.webp'),
  },
  {
    id: 'victor',
    short: "Victor",
    full: "Victor Chevalier",
    style: "Super Spy Combat Techniques (CQC)",
    origin: "France",
    bio: "A French knight's descendant who founded the UN's independent forces. He is nicknamed \"Phantom Raven\" and is known for being frugal and leaving broken hearts.",
    ...art('Victor-Chevalier_new.webp'),
  },
  {
    id: 'xiaoyu',
    short: "Xiaoyu",
    full: "Ling Xiaoyu",
    style: "Baguazhang & Piguaquan",
    origin: "China",
    bio: "A Chinese martial artist who has feelings for Jin. She infiltrates the Mishima building to find clues about where he went, and keeps searching worldwide.",
    ...art('Ling-Xiaoyu_new.webp'),
  },
  {
    id: 'yoshimitsu',
    short: "Yoshimitsu",
    full: "Yoshimitsu",
    style: "Manji Ninjutsu",
    origin: "Japan",
    bio: "The head of the Manji Clan and a cyborg ninja. He is hired to find Zaibatsu archives and finds them in an old underground cave once used by the Mishimas for exorcisms.",
    ...art('Yoshimitsu_new.webp'),
  },
  {
    id: 'zafina',
    short: "Zafina",
    full: "Zafina",
    style: "Ancient Assassination Arts",
    origin: "Unknown",
    bio: "An astrologer from a family of exorcists. She sealed the devil Azazel's spirit in her left arm, but he keeps trying to take control. She collapses at the Sirius Sanctuary, where Xiaoyu cares for her.",
    ...art('Zafina_new.webp'),
    face: { x: 0.25, y: 0.22 }, // off-centre face: centre it in the tile
  },
];

/** The fighter shown first. */
export const DEFAULT_FIGHTER = 'jin';
