import * as THREE from 'three';
import './style.css';

type Mode = 'menu' | 'descent' | 'playing' | 'paused' | 'ended';
const root = document.querySelector<HTMLDivElement>('#game');
if (!root) throw new Error('Missing game root');

root.innerHTML = `
<canvas id="world" aria-label="BLACKSITE ECHO game view"></canvas>
<div class="film-grain"></div><div class="vignette"></div><div class="scanlines"></div>
<header class="brand"><div class="brand-mark">B<span>/</span>E</div><div class="brand-name">BLACKSITE <i>:</i> ECHO</div><div class="brand-sector">BLACKSITE-09 <b>•</b> SUBLEVEL INTAKE</div></header>
<section id="menu" class="screen title-screen">
  <div class="title-backdrop"></div>
  <div class="title-top"><span>INDEPENDENT HORROR EXPERIENCE</span><span>FACILITY RECORD / 09-001</span></div>
  <div class="title-main">
    <div class="eyebrow"><span class="live-dot"></span> CONTRACTOR ACCESS // AUTHORIZED PERSONNEL ONLY</div>
    <h1>BLACKSITE<span class="title-colon">:</span><br><em>ECHO</em></h1>
    <p class="tagline">Some jobs aren't worth the money.</p>
    <div class="title-rule"></div>
    <div class="contract-data"><div><small>CONTRACTOR</small><b>ETHAN COLE</b></div><div><small>ASSIGNMENT</small><b>MAINTENANCE / SYSTEMS</b></div><div><small>LOCATION</small><b>BLACKSITE-09</b></div></div>
    <button id="start" class="primary-button"><span>BEGIN DESCENT</span><b>↗</b></button>
    <div class="input-hint">AUDIO RECOMMENDED <span>—</span> HEADPHONES OPTIONAL</div>
  </div>
  <aside class="title-aside"><div class="sector-number">09</div><div class="aside-line"></div><b>REMOTE RESEARCH COMPLEX</b><span>ACCESS RESTRICTED</span><span>CONTAINMENT STATUS: <i>UNKNOWN</i></span><div class="signal-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><small>UPLINK SIGNAL / 04%</small></aside>
  <footer class="title-footer"><span>ETHAN COLE / CONTRACTOR</span><span>THE FACILITY IS LISTENING</span><span>AXLIGHT INTERACTIVE <b>© 2026</b></span></footer>
</section>
<section id="pause" class="screen pause-screen hidden">
  <div class="pause-backdrop"></div><div class="pause-layout">
    <div class="pause-left"><div class="eyebrow"><span class="live-dot amber"></span> SESSION SUSPENDED / BLACKSITE-09</div><h2>TAKE A<br><em>BREATH.</em></h2><p>The facility hasn't stopped listening.</p><button id="resume" class="primary-button"><span>RESUME CONTRACT</span><b>↗</b></button><button id="to-title" class="quiet-button">RETURN TO TITLE</button></div>
    <div class="pause-right"><div class="pause-card-head"><span>FIELD REFERENCE</span><span>COLE / 001</span></div><div class="control-row"><kbd>W A S D</kbd><span>MOVE</span></div><div class="control-row"><kbd>MOUSE</kbd><span>LOOK AROUND</span></div><div class="control-row"><kbd>E</kbd><span>INTERACT</span></div><div class="control-row"><kbd>SHIFT</kbd><span>SPRINT</span></div><div class="control-row"><kbd>F</kbd><span>FLASHLIGHT</span></div><div class="control-row"><kbd>\`</kbd><span>PAUSE / RESUME</span></div><div class="pause-warning"><i></i><span>UNSAVED FIELD PROGRESS IS RETAINED LOCALLY</span></div></div>
  </div><footer class="title-footer"><span>BLACKSITE-09</span><span>NO ACTIVE TRANSMISSION</span><span>AXLIGHT INTERACTIVE</span></footer>
</section>
<section id="end" class="screen end-screen hidden"><div class="end-card"><div class="eyebrow">ACCESS CONTROL / BLACKSITE-09</div><h2>ROUTE<br><em>UNSEALED</em></h2><p>The corridor beyond the security door is not listed on your work order.</p><button id="again" class="primary-button"><span>RETURN TO TITLE</span><b>↗</b></button></div></section>
<div class="hud"><div class="hud-objective"><small><span class="live-dot"></span> ACTIVE ASSIGNMENT</small><p id="objective">Awaiting elevator arrival.</p></div><div class="hud-right"><span id="status">TORCH / OFF</span><div class="battery"><i id="battery-fill"></i></div></div></div>
<div id="crosshair"><i></i></div><div id="prompt"></div><div id="subtitle"></div><div id="toast"></div>
<div id="audio-state">AUDIO SYSTEM STANDBY</div>`;

const $ = <T extends HTMLElement>(s: string) => {
  const el = root!.querySelector<T>(s);
  if (!el) throw new Error('Missing UI element: ' + s);
  return el;
};
const menu = $('#menu'), pause = $('#pause'), end = $('#end');
const objective = $('#objective'), prompt = $('#prompt'), status = $('#status');
const batteryFill = $('#battery-fill');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#080e0c');
scene.fog = new THREE.FogExp2('#080e0c', .019);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .08, 110);
const renderer = new THREE.WebGLRenderer({ canvas: $('#world') as HTMLCanvasElement, antialias: false, powerPreference: 'high-performance' });
const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
const renderScale = memory <= 4 ? Math.min(devicePixelRatio, .9) : Math.min(devicePixelRatio, 1.2);
renderer.setPixelRatio(renderScale);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = false;

const world = new THREE.Group();
scene.add(world);
const mat = (color: string, roughness = .8, metalness = 0, emissive?: string) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(emissive ? { emissive, emissiveIntensity: .7 } : {}) });
const concrete = mat('#56615a', .96), floorMat = mat('#343e39', .48, .12), steel = mat('#65716b', .35, .76);
const dark = mat('#111a16', .7, .24), amber = mat('#a96b3d', .4, .25, '#512b13');
const cyan = mat('#9acfc1', .3, .12, '#4c8d7e'), red = mat('#823c34', .48, .2, '#4b1714');
function block(parent: THREE.Object3D, name: string, x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.name = name; mesh.position.set(x, y, z); parent.add(mesh); return mesh;
}
function pointLight(x: number, y: number, z: number, color: number, intensity: number, range: number) {
  const light = new THREE.PointLight(color, intensity, range, 2);
  light.position.set(x, y, z); scene.add(light); return light;
}
scene.add(new THREE.HemisphereLight(0x9cafa4, 0x101713, .48));
const keyLight = new THREE.DirectionalLight(0xb8c7bc, .42);
keyLight.position.set(-7, 12, 8); scene.add(keyLight);

// Elevator: the first thing Ethan sees.
const lift = new THREE.Group(); world.add(lift);
block(lift, 'lift floor', 0, 0, 0, 5.4, .22, 5.2, steel);
block(lift, 'lift ceiling', 0, 4.1, 0, 5.4, .18, 5.2, dark);
block(lift, 'rear panel', 0, 2.05, 2.48, 5.4, 4.1, .18, concrete);
for (const x of [-2.58, 2.58]) {
  block(lift, 'side wall', x, 2.05, 0, .18, 4.1, 5, steel);
  block(lift, 'handrail', x * .94, 1.1, .2, .07, .07, 3.6, amber);
}
block(lift, 'ceiling diffuser', 0, 4, -.3, 2.1, .04, .7, cyan);
pointLight(0, 3.7, -.2, 0xa8d8ce, 1.8, 8);
block(lift, 'inner door left', -.72, 2.05, -2.49, 1.42, 4, .13, steel);
block(lift, 'inner door right', .72, 2.05, -2.49, 1.42, 4, .13, steel);

// Intake concourse and security checkpoint.
const lobby = new THREE.Group(); world.add(lobby); lobby.position.z = -22;
block(lobby, 'lobby floor', 0, -.18, -5, 28, .36, 34, floorMat);
block(lobby, 'lobby ceiling', 0, 9.2, -5, 28, .35, 34, dark);
block(lobby, 'rear wall', 0, 4.5, -22, 28, 9, .5, concrete);
for (const x of [-13.8, 13.8]) block(lobby, 'side wall', x, 4.5, -5, .4, 9, 34, concrete);
for (const x of [-12, -8, -4, 0, 4, 8, 12]) block(lobby, 'ceiling beam', x, 8.9, -5, .13, .22, 33, steel);
for (const z of [-17, -10, -3, 4, 11]) {
  block(lobby, 'light housing', 0, 8.85, z, 5.2, .12, .85, dark);
  block(lobby, 'diffuser', 0, 8.76, z, 4.5, .035, .52, cyan);
  pointLight(0, 8.1, z, 0x9bcfc4, 2, 13);
}
for (const x of [-12.9, 12.9]) for (const z of [-17, -9, -1, 7]) {
  block(lobby, 'structural pier', x, 4.5, z, .62, 9, .72, steel);
  block(lobby, 'pier foot', x, .25, z, .9, .5, 1, dark);
}
const reception = new THREE.Group(); reception.position.set(-4.5, 0, -8); lobby.add(reception);
block(reception, 'desk base', 0, .62, 0, 7.2, 1.24, 1.7, dark);
block(reception, 'desk front', 0, .9, -.88, 7.05, .5, .08, steel);
block(reception, 'countertop', 0, 1.3, 0, 7.5, .16, 1.95, steel);
for (const x of [-2.2, 0, 2.2]) {
  block(reception, 'monitor base', x, 1.43, .25, .65, .06, .42, dark);
  block(reception, 'monitor', x, 1.82, .42, .8, .72, .08, dark);
  block(reception, 'screen', x, 1.82, .37, .69, .59, .025, cyan);
}
const credential = new THREE.Group(); credential.position.set(-6.1, 1.42, -29.1); credential.rotation.y = -.3; world.add(credential);
block(credential, 'maintenance credential', 0, 0, 0, .76, .045, .48, mat('#dce2d9', .35, .1));
block(credential, 'credential stripe', 0, .026, -.15, .72, .012, .09, red);
block(credential, 'credential chip', .22, .03, .1, .12, .012, .1, amber);
const gateFrame = block(lobby, 'security frame', 0, 3.3, -20.7, 8.8, 6.6, .8, steel);
const gate = new THREE.Group(); gate.position.set(0, 0, -20.3); lobby.add(gate);
const left = block(gate, 'left bulkhead leaf', -2.05, 2.8, 0, 4, 5.6, .35, steel);
const right = block(gate, 'right bulkhead leaf', 2.05, 2.8, 0, 4, 5.6, .35, steel);
block(gate, 'left inset', -2.05, 2.8, .19, 3.55, 5.1, .06, dark);
block(gate, 'right inset', 2.05, 2.8, .19, 3.55, 5.1, .06, dark);
block(lobby, 'threshold', 0, .08, -20.2, 8.2, .16, 1.1, amber);
for (const x of [-4.9, 4.9]) {
  block(lobby, 'portal warning light', x, 4.8, -20.2, .12, 3.8, .1, red);
  pointLight(x, 4.2, -19.6, 0xc15d48, .7, 5);
}
block(lobby, 'restricted corridor floor', 0, -.15, -29, 8, .3, 17, floorMat);
block(lobby, 'corridor end wall', 0, 2.6, -37, 8, 5.2, .35, concrete);
for (const x of [-4.1, 4.1]) block(lobby, 'corridor wall', x, 2.6, -29, .3, 5.2, 17, concrete);
for (const z of [-24, -29, -34]) {
  block(lobby, 'warning strip', 0, 5.05, z, 2.4, .06, .16, red);
  pointLight(0, 4.4, z, 0xb74b3d, .35, 5);
}
const sign = block(lobby, 'intake sign', 0, 7.1, -21.7, 8, .9, .08, dark);
const signCanvas = document.createElement('canvas'); signCanvas.width = 1024; signCanvas.height = 180;
const signCtx = signCanvas.getContext('2d')!;
signCtx.fillStyle = '#111b18'; signCtx.fillRect(0, 0, 1024, 180);
signCtx.fillStyle = '#b65a48'; signCtx.fillRect(30, 25, 10, 130);
signCtx.fillStyle = '#dce5dd'; signCtx.font = 'bold 64px Arial'; signCtx.fillText('INTAKE / SECURITY', 70, 85);
signCtx.fillStyle = '#8fa49a'; signCtx.font = '24px monospace'; signCtx.fillText('BLACKSITE-09 / SUBLEVEL 02', 72, 130);
const signTexture = new THREE.CanvasTexture(signCanvas); signTexture.colorSpace = THREE.SRGBColorSpace;
sign.material = new THREE.MeshBasicMaterial({ map: signTexture });

// Camera-mounted torch with a world-space target.
const flashlight = new THREE.SpotLight(0xd9e8dc, 0, 30, Math.PI / 7, .55, 1.4);
flashlight.position.set(0, 0, 0); camera.add(flashlight); scene.add(flashlight.target);
const torchFill = new THREE.PointLight(0xcfe5d8, 0, 6, 2); camera.add(torchFill); scene.add(camera);

const player = { x: 0, z: 0, yaw: 0, pitch: 0 };
let mode: Mode = 'menu', descent = 0, hasCard = false, unlocked = false, door = 0;
let torchOn = false, battery = 100, toastTime = 0, subtitleTime = 0;
const held = new Set<string>();
let last = performance.now(), mouseX: number | null = null, mouseY: number | null = null;
let footstepTimer = 0, moving = false, sprinting = false;

// Procedural Web Audio: no downloads, external audio files, or extra installs.
let audio: AudioContext | null = null;
let master: GainNode | null = null;
let ambienceGain: GainNode | null = null;
let humOscillators: OscillatorNode[] = [];
let audioReady = false;
function startAudio() {
  if (audioReady) { if (audio?.state === 'suspended') void audio.resume(); return; }
  const AudioCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) { $('#audio-state').textContent = 'AUDIO UNAVAILABLE'; return; }
  audio = new AudioCtor();
  master = audio.createGain(); master.gain.value = .72;
  const compressor = audio.createDynamicsCompressor();
  compressor.threshold.value = -24; compressor.knee.value = 18; compressor.ratio.value = 4;
  master.connect(compressor); compressor.connect(audio.destination);
  ambienceGain = audio.createGain(); ambienceGain.gain.value = .28; ambienceGain.connect(master);
  const low = audio.createOscillator(), upper = audio.createOscillator();
  const lowGain = audio.createGain(), upperGain = audio.createGain();
  const lowFilter = audio.createBiquadFilter(); lowFilter.type = 'lowpass'; lowFilter.frequency.value = 115;
  low.type = 'sine'; low.frequency.value = 47; lowGain.gain.value = .34;
  upper.type = 'triangle'; upper.frequency.value = 73.4; upperGain.gain.value = .045;
  low.connect(lowGain); lowGain.connect(lowFilter); lowFilter.connect(ambienceGain);
  upper.connect(upperGain); upperGain.connect(ambienceGain);
  low.start(); upper.start(); humOscillators = [low, upper];
  // Filtered noise gives the facility a quiet ventilation bed.
  const buffer = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * .45;
  const noise = audio.createBufferSource(); noise.buffer = buffer; noise.loop = true;
  const filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 310;
  const noiseGain = audio.createGain(); noiseGain.gain.value = .12;
  noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(ambienceGain); noise.start();
  audioReady = true; $('#audio-state').textContent = 'FACILITY AUDIO ONLINE';
}
function tone(freq: number, duration: number, type: OscillatorType = 'sine', volume = .12, endFreq?: number) {
  if (!audio || !master) return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, audio.currentTime);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), audio.currentTime + duration);
  gain.gain.setValueAtTime(.0001, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(volume, audio.currentTime + .018);
  gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + duration);
  osc.connect(gain); gain.connect(master); osc.start(); osc.stop(audio.currentTime + duration + .03);
}
function noiseBurst(duration: number, volume: number, cutoff: number, decay = 7) {
  if (!audio || !master) return;
  const length = Math.max(1, Math.floor(audio.sampleRate * duration));
  const buffer = audio.createBuffer(1, length, audio.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
  const source = audio.createBufferSource(); source.buffer = buffer;
  const filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = cutoff;
  const gain = audio.createGain(); gain.gain.value = volume;
  source.connect(filter); filter.connect(gain); gain.connect(master); source.start();
}
function uiSound() { tone(620, .055, 'sine', .045, 410); }
function pickupSound() { tone(540, .12, 'sine', .12, 880); setTimeout(() => tone(880, .18, 'sine', .09, 1120), 95); }
function deniedSound() { tone(145, .22, 'square', .055, 95); }
function doorSound() { noiseBurst(1.8, .2, 180, 1.4); tone(58, 1.7, 'sawtooth', .11, 34); setTimeout(() => tone(92, .65, 'triangle', .06, 48), 350); }
function stepSound(run: boolean) { noiseBurst(.12, run ? .12 : .085, 190, 3); tone(run ? 68 : 56, .1, 'sine', .11, 38); }
function elevatorSound() { tone(54, 6.5, 'sawtooth', .09, 39); noiseBurst(6.5, .045, 220, .25); }
function say(text: string) { $('#subtitle').textContent = text; $('#subtitle').classList.add('show'); subtitleTime = 4.6; }
function notify(text: string) { $('#toast').textContent = text; $('#toast').classList.add('show'); toastTime = 2.2; }
function setMode(next: Mode) {
  mode = next;
  menu.classList.toggle('hidden', next !== 'menu');
  pause.classList.toggle('hidden', next !== 'paused');
  end.classList.toggle('hidden', next !== 'ended');
  if (next !== 'playing') document.exitPointerLock?.();
  if (ambienceGain && audio) ambienceGain.gain.setTargetAtTime(next === 'paused' ? .12 : .28, audio.currentTime, .25);
  if (next === 'playing') $('#audio-state').textContent = 'FACILITY AUDIO ONLINE';
}
function begin() {
  startAudio(); uiSound(); setMode('descent'); descent = 0; lift.position.set(0, 0, 0);
  player.x = 0; player.z = 0; player.yaw = 0; player.pitch = 0;
  elevatorSound();
  say('Contract maintenance. Power systems, access controls, whatever they put on the work order. Finish the repairs, submit the report, collect the payment. That is the agreement.');
}
$('#start').addEventListener('click', begin);
$('#resume').addEventListener('click', () => { startAudio(); uiSound(); setMode('playing'); });
$('#to-title').addEventListener('click', () => { uiSound(); torchOn = false; flashlight.intensity = 0; torchFill.intensity = 0; setMode('menu'); });
$('#again').addEventListener('click', () => { uiSound(); setMode('menu'); });
for (const button of root.querySelectorAll('button')) button.addEventListener('mouseenter', () => { if (audioReady) tone(420, .025, 'sine', .018, 500); });

function interact() {
  const pos = new THREE.Vector2(player.x, player.z);
  if (!hasCard && pos.distanceTo(new THREE.Vector2(-6.1, -29.1)) < 2.5) {
    hasCard = true; credential.visible = false; pickupSound();
    objective.textContent = 'Use the maintenance credential at the security bulkhead.';
    notify('MAINTENANCE CREDENTIAL ACQUIRED'); say('At least the paperwork is where they said it would be.'); return;
  }
  if (pos.distanceTo(new THREE.Vector2(0, -42.5)) < 3.4) {
    if (!hasCard) { deniedSound(); notify('ACCESS DENIED / CREDENTIAL REQUIRED'); return; }
    if (!unlocked) { unlocked = true; doorSound(); objective.textContent = 'Proceed through the security bulkhead.'; notify('SECURITY BULKHEAD RELEASED'); say('That door is heavier than it needs to be.'); }
    return;
  }
  deniedSound(); notify('NOTHING WITHIN REACH');
}
window.addEventListener('keydown', event => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  held.add(event.code);
  if (event.repeat) return;
  if (event.code === 'Backquote') {
    if (mode === 'playing') { uiSound(); setMode('paused'); }
    else if (mode === 'paused') { uiSound(); setMode('playing'); }
    return;
  }
  if (mode !== 'playing') return;
  if (event.code === 'KeyE') interact();
  if (event.code === 'KeyF') {
    torchOn = !torchOn; startAudio(); uiSound();
    status.textContent = 'TORCH / ' + (torchOn ? 'ON' : 'OFF');
    notify(torchOn ? 'FLASHLIGHT ON' : 'FLASHLIGHT OFF');
  }
});
window.addEventListener('keyup', event => held.delete(event.code));
document.addEventListener('pointermove', event => {
  if (mode !== 'playing') return;
  let dx = 0, dy = 0;
  if (document.pointerLockElement === $('#world')) { dx = event.movementX; dy = event.movementY; }
  else if (event.pointerType === 'mouse') {
    if (mouseX !== null) { dx = event.clientX - mouseX; dy = event.clientY - (mouseY ?? event.clientY); }
    mouseX = event.clientX; mouseY = event.clientY;
  } else return;
  player.yaw -= dx * .0022;
  player.pitch = THREE.MathUtils.clamp(player.pitch - dy * .0018, -1.05, 1.05);
});
document.addEventListener('pointerlockchange', () => { mouseX = null; mouseY = null; });
$('#world').addEventListener('click', () => { if (mode === 'playing') ($('#world') as HTMLCanvasElement).requestPointerLock?.(); });
function blocked(x: number, z: number) {
  if (z > 2.2 || x > 12.8 || x < -12.8 || z < -46) return true;
  if (!unlocked && z < -41 && Math.abs(x) < 4.1) return true;
  return false;
}
function update(dt: number) {
  const forward = Number(held.has('KeyW')) - Number(held.has('KeyS'));
  const sideways = Number(held.has('KeyD')) - Number(held.has('KeyA'));
  moving = Boolean(forward || sideways);
  sprinting = held.has('ShiftLeft') || held.has('ShiftRight');
  if (moving) {
    const speed = sprinting ? 4.7 : 3.15;
    const direction = new THREE.Vector3(sideways, 0, -forward).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
    const nextX = player.x + direction.x * speed * dt, nextZ = player.z + direction.z * speed * dt;
    if (!blocked(nextX, player.z)) player.x = nextX;
    if (!blocked(player.x, nextZ)) player.z = nextZ;
    footstepTimer -= dt;
    if (footstepTimer <= 0) { if (audioReady) stepSound(sprinting); footstepTimer = sprinting ? .34 : .48; }
  } else footstepTimer = 0;
  camera.position.set(player.x, 1.68, player.z);
  camera.rotation.order = 'YXZ'; camera.rotation.set(player.pitch, player.yaw, 0); camera.updateMatrixWorld(true);
  const direction = new THREE.Vector3(); camera.getWorldDirection(direction);
  flashlight.target.position.copy(camera.position).addScaledVector(direction, 18); flashlight.target.updateMatrixWorld(true);
  if (torchOn) {
    battery = Math.max(0, battery - dt * .12);
    flashlight.intensity = battery > 0 ? 150 : 0; torchFill.intensity = battery > 0 ? 2.8 : 0;
    if (battery <= 0) { torchOn = false; status.textContent = 'TORCH / EMPTY'; notify('FLASHLIGHT BATTERY DEPLETED'); }
  } else { flashlight.intensity = 0; torchFill.intensity = 0; }
  batteryFill.style.width = battery + '%';
  batteryFill.style.opacity = battery < 20 ? '.45' : '1';
  if (!hasCard && Math.hypot(player.x + 6.1, player.z + 29.1) < 2.6) {
    prompt.textContent = '[ E ]  PICK UP MAINTENANCE CREDENTIAL'; prompt.classList.add('show');
  } else if (Math.hypot(player.x, player.z + 42.5) < 3.5) {
    prompt.textContent = hasCard ? '[ E ]  AUTHORIZE SECURITY BULKHEAD' : '[ E ]  ACCESS DENIED'; prompt.classList.add('show');
  } else prompt.classList.remove('show');
  if (unlocked) {
    door = THREE.MathUtils.damp(door, 1, 1.2, dt);
    left.position.x = -2.05 - door * 3.5; right.position.x = 2.05 + door * 3.5;
    if (door > .98 && player.z < -43.8) setMode('ended');
  }
}
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, .04); last = now;
  if (mode === 'descent') {
    descent = Math.min(1, descent + dt / 7); lift.position.y = -descent * 6;
    camera.position.set(0, lift.position.y + 1.68, 0); camera.rotation.set(0, 0, 0);
    if (descent >= 1) { setMode('playing'); player.z = 1.2; objective.textContent = 'Exit the elevator and inspect the Intake Concourse.'; say('The access plans said this level was decommissioned.'); }
  }
  if (mode === 'playing') update(dt);
  if (toastTime > 0 && (toastTime -= dt) <= 0) $('#toast').classList.remove('show');
  if (subtitleTime > 0 && (subtitleTime -= dt) <= 0) $('#subtitle').classList.remove('show');
  renderer.render(scene, camera);
}
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(renderScale);
});
requestAnimationFrame(frame);
