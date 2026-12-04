# TEKKEN 8 — Remastered

An **unofficial redesign concept** of the TEKKEN 8 website, built as part of the
*Make gaming sites look better* series.

> TEKKEN™ & © Bandai Namco Entertainment Inc. This project is not affiliated with
> or endorsed by Bandai Namco. The official site is [tekken.com](https://tekken.com).

## Purpose

Official game websites often feel like plain marketing pages: a trailer, a buy
button and a list of features. This project asks a simple question: **what if
the website felt like the game itself?**

The goal is to take the real TEKKEN 8 content (key art, story, roster, reviews)
and present it with the energy of a fighting game:

- **Cinematic first impression.** The hero key art is alive with WebGL fire, and
  as you scroll it burns away to reveal the story underneath.
- **Story told like a cutscene.** A short "Father vs Son" intro plays once, with
  a fist clash, lightning and a face-off, followed by chapters with looping video
  covers.
- **A character select screen.** The Fighters section works like the in-game
  roster: pick a fighter and their render slides in with their info and bio.
- **Still fast and accessible.** Heavy effects never block the first paint, the
  site works without WebGL, and it respects *reduced motion* settings.

It is a portfolio and learning piece: a showcase of scroll-driven animation,
shaders and front-end performance techniques applied to a real brand.

## Sections

| Section    | What it does                                                                 |
| ---------- | ---------------------------------------------------------------------------- |
| Hero       | Key art with living fire, nav, platform buy links, scrolling review scores.   |
| Burn       | Scroll-scrubbed shader transition that burns the hero into the Story scene.   |
| Story      | One-time cinematic intro, then story chapters with video covers.              |
| Fighters   | Character select: full roster, stats and bios, animated fighter switching.    |

## Tech stack

- **[React 19](https://react.dev)** + **[Vite](https://vite.dev)** for the page structure
- **[Three.js](https://threejs.org)** with custom GLSL shaders for the fire / burn effect
- **[GSAP](https://gsap.com)** + ScrollTrigger for timelines and scroll-driven animation
- **[Lenis](https://lenis.darkroom.engineering)** for smooth scrolling
- **lil-gui** for debug tuning panels

## Getting started

Requires Node.js 20+.

```powershell
npm install
```

```powershell
npm run dev
```

Other scripts:

```powershell
npm run build
```

```powershell
npm run preview
```

```powershell
npm run lint
```

### URL flags

| Flag        | Effect                                                              |
| ----------- | ------------------------------------------------------------------- |
| `?debug`    | ScrollTrigger markers, FPS meter and lil-gui tuning folders.         |
| `?reduced`  | Forces the reduced-motion layout without changing OS settings.      |

## Project structure

```
src/
  components/     React sections (Hero, Story, Fighters, footer, ...)
  sections/       Animation and WebGL logic per section (burn, story, fighters)
  core/           The "engine": render loop, smooth scroll, pointer, WebGL layer
    webgl/        Renderer, scene manager, DOM-synced planes, post-processing
  data/           Fighter roster data
  lib/            Loading screen and media helpers
  shared/glsl/    Shared shader code (noise)
  content.js      Copy and links (nav, platforms, reviews)
  config.js       Global flags and breakpoints
public/
  assets/         Images, fighter renders and story video clips
  fonts/          Display font
```

## How it fits together

1. React renders the page and the hero image paints first (it is the LCP element).
2. After first paint, `core/app.js` is loaded on demand and boots the engine:
   the render loop, Lenis scrolling, the WebGL canvas, then each section in
   document order.
3. A loading screen (`lib/loader.js`) stays up until fonts, the key art, the
   WebGL setup and the Story intro clip are ready, so nothing pops in late.
4. If WebGL is unavailable or the user prefers reduced motion, the site falls
   back to static images and simple layouts.

## Credits

Design and development by Saman. All game names, characters, artwork and video
belong to Bandai Namco Entertainment Inc. and are used here for a
non-commercial redesign concept only.
