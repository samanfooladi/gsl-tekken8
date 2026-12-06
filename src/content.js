// Copy and link data for the hero, kept apart from the markup.
export const OFFICIAL_SITE = 'https://tekken.com'

// Set to an embed URL (e.g. https://www.youtube-nocookie.com/embed/<id>?autoplay=1) to play
// the trailer in the dialog. While null, the dialog links to the official site instead.
export const TRAILER_EMBED_URL = null

export const NAV_LINKS = [
  { label: 'Story', href: '#story', current: true },
  { label: 'Fighters', href: '#fighters' },
  { label: 'Media', href: '#media' },
  { label: 'News', href: '#news' },
  { label: 'Editions', href: '#editions' },
]

export const PLATFORMS = [
  { id: 'ps', name: 'PlayStation 5', short: 'PS5', label: 'Buy on PlayStation 5', logo: '/assets/logo-ps.png', h: 30, mh: 24 },
  { id: 'xbox', name: 'Xbox Series X|S', short: 'Xbox', label: 'Buy on Xbox Series X|S', logo: '/assets/logo-xbox.png', h: 32, mh: 26 },
  { id: 'steam', name: 'Steam · PC', short: 'Steam', label: 'Buy on Steam', logo: '/assets/logo-steam.png', h: 32, mh: 26 },
]

export const REVIEWS = [
  { score: '9', of: '10', outlet: 'IGN' },
  { score: '5', of: '5', outlet: 'GamesRadar+' },
  { score: '10', of: '10', outlet: 'Noisy Pixel' },
  { score: '9', of: '10', outlet: 'Game Rant' },
  { score: '5', of: '5', outlet: 'Hardcore Gamer' },
]
