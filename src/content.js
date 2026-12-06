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

// ── Footer ──────────────────────────────────────────────────────────────────
// Outbound URLs point at the official channels; check them before launch.
export const FOOTER_GAME_LINKS = [
  { label: 'Story', href: '#story' },
  { label: 'Fighters', href: '#fighters' },
  { label: 'Modes', href: '#modes' },
  { label: 'Gameplay', href: '#gameplay' },
  { label: 'Editions', href: '#editions' },
]

export const FOOTER_SUPPORT_LINKS = [
  { label: 'News', href: 'https://tekken.com/news' },
  { label: 'Patch notes', href: 'https://tekken.com/patchnotes' },
  { label: 'FAQ', href: 'https://tekken.com/faq' },
  { label: 'Contact support', href: 'https://www.bandainamcoent.com/support' },
  { label: 'Bandai Namco', href: 'https://www.bandainamcoent.com' },
]

export const FOOTER_LEGAL_LINKS = [
  { label: 'Privacy policy', href: 'https://www.bandainamcoent.com/legal/privacy-policy' },
  { label: 'Terms of use', href: 'https://www.bandainamcoent.com/legal/terms-of-use' },
  { label: 'Cookie settings', href: 'https://www.bandainamcoent.com/legal/cookie-policy' },
  { label: 'Accessibility', href: 'https://www.bandainamcoent.com/legal/accessibility' },
]

/** each `id` maps to a react-icons glyph in Footer.jsx */
export const SOCIAL_LINKS = [
  { id: 'x', label: 'TEKKEN on X', href: 'https://x.com/TEKKEN' },
  { id: 'youtube', label: 'TEKKEN on YouTube', href: 'https://www.youtube.com/@TEKKEN' },
  { id: 'instagram', label: 'TEKKEN on Instagram', href: 'https://www.instagram.com/tekken_official/' },
  { id: 'facebook', label: 'TEKKEN on Facebook', href: 'https://www.facebook.com/tekken' },
  { id: 'tiktok', label: 'TEKKEN on TikTok', href: 'https://www.tiktok.com/@tekken_official' },
]
