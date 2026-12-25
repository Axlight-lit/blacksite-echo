# BLACKSITE: ECHO

**Some jobs aren't worth the money.**

A browser-first, first-person sci-fi / psychological horror game. You play Ethan Cole, a maintenance contractor assigned to the isolated underground research facility BLACKSITE-09.

## Current build

The first playable vertical slice includes:
- First-person 3D corridor built from procedural geometry
- Mouse look and keyboard movement
- Maintenance access card pickup
- Auxiliary power console interaction
- Security door progression
- Atmospheric lighting, fog, and a brief distant sighting
- Story intro and objective updates
- Pause / resume overlay

This is an early foundation, not the complete campaign. The six planned sections are First Shift, Power Failure, Restricted, The Voices, Below, and Last Transmission.

## Controls

- **W A S D** — Move
- **Mouse** — Look
- **E** — Interact
- **Shift** — Move faster
- **Esc** — Pause
- **Click** — Re-focus the game after pointer lock is released

A keyboard and mouse are recommended. The game runs in a modern browser with WebGL support.

## Development

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Tech

- Three.js
- Vite
- JavaScript
- Web Audio API will be used for later sound implementation

## Deployment

The repository is configured for GitHub Pages using GitHub Actions. Pushes to `main` build and publish the `dist` folder.

## Story canon

Ethan Cole is an ordinary 27-year-old maintenance worker, not a soldier or scientist. ECHO is an unknown presence discovered through a repeating underground signal. The facility's researchers did not create it; they gave it a way to reach them. Its full appearance is deliberately withheld until later in the campaign.
