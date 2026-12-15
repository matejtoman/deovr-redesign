# DeoVR homepage redesign: process

**Tools.** Claude Code did the whole build: research, data, code and QA. It pulled real titles, thumbnails, previews, timeline mosaics, format data and comfort labels from deovr.com, benchmarked 13 streaming and VR platforms, and checked every screen with headless-browser screenshots. No Figma; a quick HTML mockup set the direction.

**Approach.** I started from the data, not the layout. DeoVR's catalogue knows a lot the current homepage hides: field of view, stereo, resolution, frame rate, motion warnings, preview clips. The redesign puts that on the surface, in dark mode, for two places people browse: a desktop browser and a headset browser.

**What had the biggest impact**

1. Format glyphs. An arc for 180°, a ring for 360°, two circles for 3D, then resolution. Titles lose the "VR180 3D 8K" clutter and format becomes a filter.
2. Real motion on hover. Each card plays its DeoVR preview, pans as if you turned your head, and its lower edge scrubs the timeline.
3. Headset view. It turns on by itself in Quest, Pico and Vision Pro browsers: larger type, targets over 60 px, fewer columns, no hover dependence, "Play in VR" on every card. Navigation floats beside the page like a visionOS ornament.
4. The lens. One WebGL shader draws two stereo lenses that merge and open into real VR180 footage from DeoVR, projected like a headset would, so dragging turns the camera. It plays once per session and skips on any input.
5. Quick view with "Send to headset" pairing and a comfort row. Dark by default, with a light mode.

**With more time** I would test on a real Quest 3 and Vision Pro, connect search and filters to the DeoVR API, add WebXR playback, and build "Watch together" and Gaussian splat scenes, which DeoVR already has behind feature flags.
