# DeoVR homepage redesign: process

**AI tools.** Claude (Claude Code) did the research, data capture, code and QA. It read deovr.com and rival platforms, pulled real titles, previews, timeline mosaics, format data and comfort labels, and checked every page with headless-browser screenshots at desktop, phone and headset sizes. No Figma for this task.

**Approach.** I started from the catalogue, not the layout. DeoVR knows a lot that the current homepage hides: field of view, stereo, resolution, frame rate, motion warnings, preview clips. I compared its navigation with Netflix, Disney+, Meta TV, Skybox and Bigscreen, then put that data on the surface, dark by default, for the three places people browse: desktop, phone and a headset browser.

**What had the biggest impact**

1. Format glyphs: an arc for 180°, a ring for 360°, two circles for 3D, then resolution. Titles lose the "VR180 3D 8K" clutter and format becomes a filter.
2. Real motion on hover: each card plays its DeoVR preview, pans as if you turned your head, and its lower edge scrubs the timeline.
3. Headset view: it turns on by itself in Quest, Pico and Vision Pro browsers, with larger type, targets over 60 px, fewer columns and "Play in VR" on every card.
4. The hero: one WebGL shader opens two stereo lenses into real VR180 footage, projected like a headset would, so dragging turns the camera.
5. New ways in: a globe of where videos were filmed, a Trending chart ranked by views per day, and "Send to headset" pairing in the quick view.

**With more time** I would test on a real Quest 3 and Vision Pro, connect search and filters to the DeoVR API, add WebXR playback straight from the card, and build Watch together and Gaussian splat scenes, which DeoVR already has behind feature flags.
