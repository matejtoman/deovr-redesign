# DeoVR, redesigned

A homepage and video discovery concept for [DeoVR](https://deovr.com), made for the SLR / DeoVR AI design challenge by Matej Toman. Dark by default and built for three places people browse: a desktop browser, a phone and a VR headset browser.

Built with Claude Code from research to deploy. No Figma for this task.

**Live:** https://deovr-redesign-six.vercel.app
**Process (max 300 words):** [PROCESS.md](PROCESS.md)

![Home: the hero plays real VR180 footage you can drag to look around](docs/home.jpg)

## What to try

- **The intro.** Two lens rings fill with real loading progress, then the stereo lenses open into the hero. Any click or key skips it; `?nointro` turns it off.
- **Drag the hero** to look around. It plays real VR180 footage from DeoVR (12 s loops cut from the 8K masters) through a perspective camera, so dragging turns your head. Arrow keys work too.
- **Hover a card.** It plays the real DeoVR preview and pans as if you turned your head. The lower third of the thumbnail scrubs the timeline.
- **Format filters:** 180°, 360°, Screen, Passthrough, 3D, 8K, Under 10 min, Comfortable. Every Worlds tile is a filter too.
- **Quick view.** Click a card for format, comfort and related videos. "Send to headset" walks through pairing (simulated).
- **Search** with Cmd+K, Ctrl+K or `/`.
- **Headset view.** Toggle it in the top bar or open `?headset=1`. It turns on by itself in Quest, Pico and Vision Pro browsers.
- **Light mode** from the sun icon in the top bar.

![Quick view with format, comfort and related videos](docs/quickview.jpg)

## Pages

| Page | URL | What it shows |
|---|---|---|
| Home | `/` | Hero, feeds (For you, New, Trending, Top picks, FRAFF), filters, shelves, Worlds |
| Explore | `#/explore` | A globe of where this week's videos were filmed. Drag to turn it, double-click to spin |
| Trending | `#/trending` | A chart ranked by views per day |
| Channels | `#/channels` | Creator directory with a DeoVR Originals spotlight |
| Photos | `#/photos` | Live 180° and 360° photo viewer |
| Premium | `#/premium` | Plans from deovr.com/join and an 8K versus 1080p comparison |
| Get the app | `#/app` | Headsets, player features and awards |
| Library | `#/library` | Continue watching, Watch later, On your headset, Following |

| Headset view | Explore |
|---|---|
| ![Headset view: larger type and targets, Play in VR on every card](docs/headset.jpg) | ![Explore: a globe of filming locations](docs/explore.jpg) |

On phones the rail becomes a tab bar, the quick view opens as a bottom sheet and hover-only actions are removed.

<img src="docs/phone.jpg" alt="Home on a phone" width="320">

## Data

Titles, channels, views, formats (field of view, stereo, resolution, frame rate), comfort labels, preview clips and timeline mosaics come from public deovr.com pages, captured on 15 December 2026. Format tags such as "VR180 3D 8K" were removed from titles because the format is shown as structured data; the original title is kept in the tooltip.

Media in `public/media` is self-hosted for the prototype only. It belongs to the creators on deovr.com.

## Stack

- Vite 8, React 19, TypeScript, Motion
- WebGL: one hand-written fragment shader for the lens and hero (`src/lens/lens.ts`) and a globe renderer (`src/components/Globe.tsx`)
- Plain CSS with rem-based tokens in `src/index.css`. Headset view scales the root size.
- Fonts: Mona Sans (variable width) and Inconsolata, self-hosted
- oxlint, deployed on Vercel from `main`

```
src/
  App.tsx            routes and app shell
  components/        hero, cards, quick view, search palette, globe, chrome
  pages/             Explore, Trending, Channels, Photos, Premium, Get the app, Library
  data/              catalog captured from deovr.com, filming locations
  lens/              WebGL shaders for the lens intro and hero
  lib/               store (state, headset detection) and hash router
public/media/        thumbnails, previews, timelines, VR180 loops, globe textures
```

## Run it

```bash
npm install
npm run dev       # local dev server
npm run build     # type check and production build
npm run lint      # oxlint
npm run preview   # serve the production build
```

## Accessibility and motion

Keyboard reachable throughout, visible focus, skip link, focus trap in dialogs, pausable hero rotation. `prefers-reduced-motion` turns off the intro, drift and parallax. axe-core reports no violations on the home page.
