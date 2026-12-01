/**
 * The Fighters roster (section 3). Data only: the section renders whatever is here.
 *
 * Adding / completing a fighter:
 *   1. put the images in public/assets/fighters/  (e.g. reina.webp)
 *   2. fill the entry below:
 *        id        unique, url-safe
 *        short     big name on stage and on the tile ("Devil Jin")
 *        full      full name ("Jin Kazama")
 *        style     fighting style
 *        origin    country / place
 *        portrait  tile image (a transparent full-body render works: the tile
 *                  shows its top, i.e. the head and shoulders)
 *        render    full-body transparent image for the stage
 * Empty fields are fine: a tile without a portrait shows the name, the stage
 * shows nothing, and missing info shows "—".
 *
 * Order = roster order (11 per row on desktop). The "?" next-season tile is
 * added by the section, after the last fighter.
 */

const IMG = '/assets/fighters/';

/** @typedef {{ id: string, short: string, full: string, style: string, origin: string, portrait: string, render: string }} Fighter */

/** @type {Fighter[]} */
export const FIGHTERS = [
  {
    id: 'jin',
    short: 'Jin',
    full: 'Jin Kazama',
    style: 'Karate',
    origin: 'Japan',
    portrait: `${IMG}jin.webp`,
    render: `${IMG}jin.webp`,
  },
  {
    id: 'kazuya',
    short: 'Kazuya',
    full: 'Kazuya Mishima',
    style: 'Mishima Style Fighting Karate',
    origin: 'Japan',
    portrait: `${IMG}kazuya.webp`,
    render: `${IMG}kazuya.webp`,
  },
  ...[
    'Jun',
    'Reina',
    'Alisa',
    'Asuka',
    'Azucena',
    'Bryan',
    'Claudio',
    'Devil Jin',
    'Dragunov',
    'Feng',
    'Hwoarang',
    'Jack-8',
    'King',
    'Kuma',
    'Lars',
    'Law',
    'Lee',
    'Leo',
    'Leroy',
    'Lili',
    'Nina',
    'Panda',
    'Paul',
    'Raven',
    'Shaheen',
    'Steve',
    'Victor',
    'Xiaoyu',
    'Yoshimitsu',
    'Zafina',
  ].map((short) => ({
    id: short.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    short,
    full: '',
    style: '',
    origin: '',
    portrait: '',
    render: '',
  })),
];

/** The fighter shown first. */
export const DEFAULT_FIGHTER = 'jin';
