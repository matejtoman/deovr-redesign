# DeoVR, redesigned

A homepage and video discovery concept for [DeoVR](https://deovr.com), built for the SLR / DeoVR AI design challenge by Matej Toman. Dark, immersive, and made for two places people browse: a desktop browser and a VR headset browser.

Built end to end with Claude Code. No Figma.

## What to try

- **The intro.** Two stereo lenses merge and open into the hero. It plays once per session; add `?intro` to the URL to see it again, or use "Replay intro" in the footer. Any click or key skips it.
- **Drag the hero** to look around. It plays real VR180 footage from DeoVR (12 s loops cut from the 8K masters), rendered with a perspective camera, so dragging turns your head. Arrow keys work too.
- **Hover a card.** It plays the real DeoVR preview clip and pans as if you turned your head. Move to the lower third of the thumbnail to scrub the timeline (free videos).
- **Format filters.** 180°, 360°, 3D, 8K, Screen, Passthrough, Under 10 min, Comfortable.
- **Worlds.** Every tile is a filter.
- **Quick view.** Click a card. Try "Send to headset" for the pairing flow (simulated).
- **Search.** Press Cmd+K, Ctrl+K or `/`.
- **Light mode.** Sun icon in the top bar. Dark is the default.
- **Headset view.** Toggle it in the top bar, or open with `?headset=1`. It turns on by itself in Quest, Pico and Vision Pro browsers.

## Data

Titles, channels, views, formats (field of view, stereo, resolution, frame rate), comfort labels, preview clips and timeline mosaics come from public deovr.com pages, captured on 15 December 2026. Media is self-hosted in `public/media` for the prototype; it belongs to the creators on deovr.com. Titles were cleaned of format tags ("VR180 3D 8K") because the format is shown as structured data instead; the original title is kept in the tooltip.

## Stack

Vite, React 19, TypeScript, Motion, one hand-written WebGL fragment shader (`src/lens/lens.ts`), plain CSS with rem-based tokens (headset view scales the root size). Fonts: Mona Sans (variable width) and Inconsolata, self-hosted.

```bash
npm install
npm run dev
```

## Accessibility and motion

Keyboard reachable throughout, visible focus, skip link, pausable hero rotation, `prefers-reduced-motion` turns off the intro, drift and parallax. axe-core: no violations on the home page.

See [PROCESS.md](PROCESS.md) for the short process description.
