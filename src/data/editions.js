/**
 * Section 6 · Choose your edition — everything the section shows.
 *
 * Prices stay as '[PRICE]' until real ones are filled in. A price written
 * like '$69.99' counts up when the edition changes; anything else just swaps.
 *
 *   EDITIONS        the four editions (cards, table columns, summary card)
 *   ROWS            the comparison table. `has` holds one value per edition,
 *                   in EDITIONS order: true = ✓, false = —, a string = shown
 *                   as is (e.g. '72 h'). The summary card builds its
 *                   "What's included" list from the rows an edition has.
 *   SEASON_3_PASS   the add-on banner (not an edition)
 */

export const EDITIONS = [
  {
    id: 'standard',
    name: 'Standard',
    tag: 'Base game',
    price: '$31.99',
    cover: '/assets/editions/tekken8-standard-edition-sku.webp',
  },
  {
    id: 'advanced',
    name: 'Advanced',
    tag: 'Digital only',
    price: '$39.99',
    cover: '/assets/editions/tekken-8-advanced-edition-1920-1080.webp',
  },
  {
    id: 'deluxe',
    name: 'Deluxe',
    tag: 'Digital only',
    price: '$63.99',
    cover: '/assets/editions/tekken8-s2-deluxe-edition-sku.webp',
  },
  {
    id: 'ultimate',
    name: 'Ultimate',
    tag: 'Best value',
    gold: true,
    price: '$71.99',
    cover: '/assets/editions/tekken8-s2-ultimate-edition-sku.webp',
  },
]

/** selected when the page loads */
export const DEFAULT_EDITION = 'ultimate'

export const ROWS = [
  { id: 'base', label: 'Base game', has: [true, true, true, true] },
  { id: 'extra3', label: '3 extra fighters', note: 'Eddy, Lidia, Heihachi', has: [false, true, true, true] },
  { id: 'clive', label: 'Clive Rosfield', note: 'Completes the Season 1 pass', has: [false, false, true, true] },
  {
    id: 's2',
    label: 'Season 2 fighters',
    note: 'Anna, Fahkumram, Armor King, Miary Zo',
    has: [false, false, true, true],
  },
  { id: 'stages', label: 'Season 1 + 2 stages', has: [false, false, false, true] },
  { id: 'gold', label: 'Gold Suit Pack', note: '32 costumes', has: [false, false, false, true] },
  { id: 'tshirt', label: 'Classic TEKKEN T-Shirt Set', note: '32 designs', has: [false, false, false, true] },
  { id: 'avatar', label: 'Avatar skins', note: 'Kazuya, Jin, Jun, Kinjin', has: [false, false, false, true] },
  { id: 'early', label: 'Early access to future DLC', has: [false, false, '72 h', '72 h'] },
]

export const SEASON_3_PASS = {
  name: 'Season 3 Pass',
  tag: 'Add-on · not an edition',
  price: '$27.99',
  cover: '/assets/editions/tekken-8-purchase-sku-season-3-pass-high-res.webp',
  items: [
    { label: '4 new fighters', note: 'Kunimitsu, Bob, Roger Jr., Yujiro Hanma' },
    { label: 'Subsea Lockdown stage' },
    { label: 'Aurora Outfit Pack', note: '44 designs' },
    { label: '5-day early access' },
  ],
  /** one line for the compact phone row */
  short: '4 fighters, new stage, outfits, early access. Needs the base game.',
  requires: 'Requires the TEKKEN 8 base game',
  fine: 'Digital only · all content by 3/31/2027',
}
