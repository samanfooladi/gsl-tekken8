/**
 * Section 4 · Modes — one object per mode, copy from the "Modes" artboard.
 *   tag    the small type line (menu button + preview tag)
 *   text   the description on desktop / tablet
 *   short  the shorter description from the "ModesMobile" artboard (phone)
 *   chips  the two info chips (desktop / tablet only)
 */
export const MODES = [
  {
    id: 'arcade-quest',
    name: 'Arcade Quest',
    tag: 'Solo · story',
    img: '/assets/mode-arcade-quest.webp',
    text: 'Create your own avatar and fight your way through a series of arcades. It teaches the game from the basics up, with its own story and rivals that get tougher as you do.',
    short: 'Create your own avatar and fight your way through a series of arcades, learning the game from the basics up.',
    chips: ['Solo', 'Beginner friendly'],
  },
  {
    id: 'fight-lounge',
    name: 'Fight Lounge',
    tag: 'Online · social',
    img: '/assets/mode-fight-lounge.webp',
    text: 'An online hub where your avatar meets other players, hangs out and walks up to any cabinet to challenge whoever is there.',
    short: 'An online hub where your avatar meets other players and walks up to any cabinet to challenge them.',
    chips: ['Online', 'Social hub'],
  },
  {
    id: 'super-ghost-battle',
    name: 'Super Ghost Battle',
    tag: 'Solo · AI',
    img: '/assets/mode-super-ghost-battle.webp',
    text: 'Fight AI ghosts that learn from real match data, including your own, so they move and react like actual players.',
    short: 'Fight AI ghosts that learn from real match data, including your own, so they play like real people.',
    chips: ['Solo', 'Learns your style'],
  },
  {
    id: 'tekken-ball',
    name: 'Tekken Ball',
    tag: 'Party · 2 players',
    img: '/assets/mode-tekken-ball.webp',
    text: 'The beach-ball mini-game returns: hit the ball to power it up and send it into your rival before they send it back.',
    short: 'The beach-ball mini-game returns: power up the ball and send it into your rival.',
    chips: ['Local / online', 'Party'],
  },
  {
    id: 'customization',
    name: 'Customization',
    tag: 'Creative',
    img: '/assets/mode-customization.webp',
    text: 'Outfits, hairstyles and accessories for every fighter and for your avatar, so your look is your own.',
    short: 'Outfits, hairstyles and accessories for every fighter and your avatar.',
    chips: ['All fighters', 'Avatar'],
  },
  {
    id: 'replays-tips',
    name: 'Replays & Tips',
    tag: 'Training',
    img: '/assets/mode-replays-tips.webp',
    text: 'Rewatch your matches with tips on what to try at the key moments, and jump in to retry them from that point.',
    short: 'Rewatch your matches with tips for the key moments, and retry them from that point.',
    chips: ['Training', 'Improve'],
  },
]
