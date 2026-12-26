# BLACKSITE: ECHO — Rebuild branch

A clean browser-first first-person psychological horror vertical slice.

## Runtime stack
TypeScript compiled to JavaScript, Three.js/WebGL, HTML/CSS, and browser audio APIs. There is no benefit in adding every programming language in existence: C++, C#, Rust, Java and Swift would not run the browser build on the tablet. This target uses the languages and engine the browser actually needs.

## Opening vertical slice
1. Ethan Cole starts inside the descending elevator.
2. The elevator opens into the abandoned Intake Concourse.
3. Inspect the access terminal and explore the hall.
4. Find the maintenance credential on the reception desk.
5. Use it to open the security bulkhead.
6. Enter the restricted corridor and glimpse ECHO in the distance.

## Controls
WASD move; mouse look; E interact; Shift sprint; F flashlight; Backtick pause/resume.
Escape only releases pointer lock; it does not pause. Click the game view to recapture the mouse.

## Tablet performance
No real-time shadow maps, capped device pixel ratio, adaptive render scale, limited dust particles and lights, and procedural fallbacks for optional remote assets. The target is stable browser play on a Lenovo Idea Tab Pro; actual tablet performance still requires testing on the device.

## Audio
The existing Rosebud industrial drone and relay are integrated as ambient and mechanical cues. Footsteps, interface feedback and mechanical low-end are synthesized with Web Audio. Browser Speech Synthesis is a temporary opening-line fallback; it is not a final recorded Ethan performance.
HeyGen TTS was attempted for the established opening monologue, but the connected Free workspace reported insufficient monthly free speech allowance. No paid generation was triggered.

## Assets
See ASSET_REGISTER.md and src/assetManifest.ts. The GLB and texture URLs are existing user Rosebud library assets. If remote asset loading fails, fallback geometry/materials preserve the basic playable route.

## Verification
A successful build is not proof of gameplay, audibility or tablet performance. Those are separate QA steps and must be tested on the actual target browser/device.
