# ak4sh1aprofile

Interactive personal Bento portfolio built with vanilla HTML, CSS, and JavaScript — featuring dual switchable personas, zero-dependency Web Audio synthesis, a persona-synced vinyl player, and a built-in aim trainer.

**Live:** [ak4sh1a.cyacyann.workers.dev](https://ak4sh1a.cyacyann.workers.dev/) · **Stack:** HTML / CSS / JS (no build step) · **Hosting:** Cloudflare Workers

---

## Overview

A single-page profile centered around two distinct visual and audio identities inside one Bento grid:

- **`ak4sh1a` (Main):** Pitch-black and amethyst-purple (`#9a66cb`) dark theme with crisp mechanical UI SFX and *Minor Falls* by Pepitos.
- **`acacya` (Alt):** Bright magical light theme inspired by *Star vs. the Forces of Evil*, time-synced Mewni sky backdrops (Hanoi time, GMT+7), draggable Mewni ornaments, particle effects, crystalline synth SFX, and *Someone Special* by tomatoism.

## Features

- **Dual Persona Switcher:** Origin-anchored portal transition, title text scramble, separate avatars, tracks, and sound palettes.
- **Real-Time Hanoi Clock & Dynamic Sky (GMT+7):** Live `Asia/Ho_Chi_Minh` clock, birthday countdown (August 22), and automatic sky switching in `acacya` mode (`05:00–14:59` Day, `15:00–18:29` Sunset, `18:30–04:59` Night).
- **0 KB Procedural Web Audio SFX:** Real-time synthesized hover, click, modal, copy, player, laser, combo, and overdrive sounds via a shared `AudioContext` with compressor and master gain — no external SFX files required.
- **Persona-Synced Vinyl Player:** Mini-player card and expanded deck modal with loop toggle, seek bar, synced volume sliders, and an on-demand circular frequency spectrum (`AnalyserNode`).
- **3-Target Gridshot Aim Trainer:** 15-second session tracking hits, accuracy, average pace (ms), combo-pitched feedback, and personal best persisted in `localStorage`.
- **Interactive Ornaments & Canvas FX (`acacya` mode):**
  - Viewport-clamped draggable decorations (Cloudy, butterflies, charms, crown, stars, rift) with staggered GPU keyframe motion.
  - Interactive Laser Puppy with beam animation and laser SFX.
  - Hold-to-charge **Dip Down** avatar overdrive (`~1s` charge → `5.2s` aurora sweep, shockwave, magic circle, arpeggio, and butterfly/star storm).
- **Responsive Modals & Mobile Guardrails:** Backdrop/Escape close, touch swipe-to-dismiss bottom sheet, clipboard copy with fallback, mobile touch callout/drag blocking on avatars and disc art, and desktop-only handling for the secret modal.

## Performance & Accessibility

- **Zero framework overhead:** No bundler, runtime dependencies, or build pipeline.
- **Lazy media & memory cleanup:** Only the active sky wallpaper is decoded into RAM (inactive images are cleared after transition). The full-screen FX canvas is resized to `0×0` outside `acacya` mode.
- **Automatic low-spec fallback:** Devices detected with `<= 2` CPU cores, `<= 2 GB` memory, or `Save-Data` / `2G` connections automatically enable `.is-low-spec` (reduced particle count, capped DPR, simplified transitions, disabled mouse trails).
- **Paused when idle:** Decorative animations and the audio spectrum halt when modals are open or the tab is hidden (`visibilitychange`).
- **Reduced motion:** Respects `prefers-reduced-motion: reduce`.

## Controls & Shortcuts

| Action | Input |
| :--- | :--- |
| Mute / unmute UI SFX | Press `M` (persisted in `localStorage`) |
| Close open modal | Press `Esc`, click backdrop, or swipe down (touch) |
| Trigger **Dip Down** overdrive | Press and hold avatar (`~1s`) in `acacya` mode |
| Fire Laser Puppy beam | Click/tap the puppy in `acacya` mode |
| Move Mewni ornaments | Drag and drop anywhere inside the viewport (`acacya` mode) |
| Open secret card | Desktop only (hidden on touch/mobile viewports) |

## Project Structure

```text
ak4sh1aprofile/
├── index.html   # Bento grid layout, sky layers, and modal panels
├── style.css    # Dual theme tokens, motion keyframes, low-spec & responsive rules
├── script.js    # Interactive engine, Web Audio synth, vinyl player, canvas FX, aim trainer
└── assets/      # Avatars, sky backdrops, modal images, and audio tracks
```

## Local Development

Serve the directory over HTTP rather than opening `index.html` directly via `file://` so Web Audio (`MediaElementSource`) and local assets load properly:

```bash
# Option 1: Node.js
npx serve .

# Option 2: Python 3
python -m http.server 8000
```

Then open `http://localhost:3000` (or `http://localhost:8000`).

## Deployment

Hosted on **Cloudflare Workers** as static assets and deployed via the Cloudflare Dashboard at [ak4sh1a.cyacyann.workers.dev](https://ak4sh1a.cyacyann.workers.dev/).

To deploy updates: push changes to the repository (if Git-connected) or upload the updated static files (`index.html`, `style.css`, `script.js`, and `assets/`) to the Worker service in Cloudflare.

## Notes & Credits

- Personal project by **ak4sh1a** (`acacya`).
- Light theme aesthetic inspired by *Star vs. the Forces of Evil*.
- Featured background tracks belong to their respective artists (*Minor Falls* — Pepitos; *Someone Special* — tomatoism).
- Source code is intended for portfolio showcase; please replace personal assets and branding if forking.

- ## Preview

| `ak4sh1a` (Dark) | `acacya` (Light / Mewni) |
| :---: | :---: |
| ![ak4sh1a dark theme](assets/preview-dark.png) | ![acacya light theme](assets/preview-light.png) |

- ---

Thanks for stopping by! If you found something interesting or spotted a bug, feel free to open an issue or reach out.
