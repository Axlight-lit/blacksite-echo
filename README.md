# BLACKSITE: ECHO

**Some jobs aren't worth the money.**

A browser-first, first-person psychological horror game set in BLACKSITE-09. You play Ethan Cole, a maintenance contractor who takes a night shift at an isolated underground research facility.

## Rebuilt foundation

Version 1.0 replaces the earlier prototype with a new 3D scene and gameplay foundation:
- Three.js / WebGL real-time 3D rendering
- TypeScript gameplay and interaction code
- A deliberately laid-out research reception with architectural structure, lighting, materials, and a clear circulation path
- First-person mouse look and WASD movement
- A visible maintenance access card and working security terminal
- Sliding security door with an actual opening animation and passage
- Pause, title, objective, and interaction UI
- Synthesized local interaction audio
- Adaptive rendering quality for lower-powered tablets

This is a new foundation and first playable section, not yet a finished Steam-scale production. High-fidelity character and creature models, authored GLB environment assets, animation, detailed PBR texture sets, and final sound design are planned production work.

## Controls

- **W A S D** — Move
- **Mouse** — Look
- **E** — Interact
- **Shift** — Sprint
- **F** — Flashlight
- **Esc** — Pause / resume

A Bluetooth keyboard and mouse are supported in a modern browser with WebGL.

## Technology

- TypeScript
- Three.js / WebGL
- Vite
- CSS interface
- Web Audio API
- GLB/glTF asset pipeline planned for authored 3D assets

## Development

Requires Node.js 22.

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Deployment

GitHub Actions builds and deploys the `dist` directory to GitHub Pages on pushes to `main`.

## Story canon

Ethan Cole is an ordinary 27-year-old maintenance worker, not a soldier or scientist. ECHO is an unknown presence discovered through a repeating underground signal. The facility's researchers did not create it; they gave it a way to reach them. Its full appearance is deliberately withheld until later in the campaign.

Planned campaign sections: First Shift, Power Failure, Restricted, The Voices, Below, and Last Transmission.