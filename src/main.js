import * as THREE from 'three';
import './style.css';

const root = document.querySelector('#game');
root.innerHTML = `
  <div id="hud">
    <div class="topline">
      <div><div class="brand">BLACKSITE<span> : ECHO</span></div><div class="subbrand">BLACKSITE-09 // MAINTENANCE DIVISION</div></div>
      <div class="status">SHIFT STATUS<br><strong id="shiftStatus">ON DUTY</strong></div>
    </div>
    <div class="objective"><div class="kicker">CURRENT ASSIGNMENT</div><div id="objectiveText">Restore power to Maintenance Sector A.</div></div>
    <div class="crosshair"></div><div class="prompt" id="prompt"></div>
    <div class="equipment"><div class="stamina-unit"><div class="meter-label"><span>STAMINA</span><strong id="staminaValue">100%</strong></div><div class="meter-track"><i id="staminaFill"></i></div></div><span id="torchState">FLASHLIGHT // OFF</span><span id="batteryState">BATTERY 100%</span></div>
    <div class="vignette"></div><div class="scanlines"></div>
  </div>
  <div id="toast"></div>
  <section class="panel" id="startPanel">
    <div class="menu-grid"></div><div class="menu-mark"><strong>FACILITY 09</strong>RESTRICTED ACCESS<br>ALL ACTIVITY MONITORED</div>
    <div class="panel-card">
      <div class="lobby-topline"><span>BLACKSITE-09</span><span class="live-indicator">SYSTEM ONLINE</span><span>SECURITY LEVEL // 04</span></div><div class="eyebrow">A BLACKSITE-09 INCIDENT</div>
      <h1>BLACKSITE<span>: ECHO</span></h1>
      <div class="tagline">SOME JOBS AREN'T WORTH THE MONEY.</div><div class="lobby-divider"><span>PERSONNEL FILE // 0017</span><span>● CLASSIFIED</span></div>
      <p class="intro">ETHAN COLE // CONTRACT MAINTENANCE<br>One shift. One isolated research facility. A paycheck he can't afford to turn down.<br><br>Restore auxiliary power. Complete the assignment. Ignore anything that isn't in the work order.</p>
      <div class="start-row"><button class="primary" id="startButton">BEGIN SHIFT</button><span class="start-note">PRESS TO ENTER<br>YOUR ASSIGNMENT AWAITS</span></div>
      <div class="controls"><div><b>W A S D</b> &nbsp; MOVE</div><div><b>MOUSE</b> &nbsp; LOOK</div><div><b>E</b> &nbsp; INTERACT</div><div><b>SHIFT</b> &nbsp; SPRINT</div><div><b>F</b> &nbsp; FLASHLIGHT</div><div><b>ESC</b> &nbsp; PAUSE</div></div>
      <div class="menu-meta"><span>BLACKSITE-09</span><span>BUILD 0.3.0 // PRE-ALPHA</span><span>HEADPHONES RECOMMENDED</span></div>
    </div>
  </section>
  <section class="panel hidden" id="pausePanel">
    <div class="panel-card">
      <div class="eyebrow">BLACKSITE-09 // SESSION PAUSED</div><h1 style="font-size:48px">PAUSED</h1>
      <p class="intro">The facility is still here when you return.</p>
      <button class="primary" id="resumeButton">RETURN TO SHIFT</button>
    </div>
  </section>
`;

const $ = (s) => document.querySelector(s);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d10);
scene.fog = new THREE.FogExp2(0x080d10, 0.033);
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.08, 90);
camera.position.set(0, 1.68, 8);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
root.prepend(renderer.domElement);
scene.add(camera);

scene.add(new THREE.HemisphereLight(0x9aabb0, 0x101719, 0.28));
const ambient = new THREE.AmbientLight(0x78918d, 0.18); scene.add(ambient);
const playerLamp = new THREE.PointLight(0xc5dfd5, 0.32, 5, 2); playerLamp.position.set(0, 2.15, 6); scene.add(playerLamp);
// Player-mounted flashlight: a focused beam with soft distance falloff.
const flashlight = new THREE.SpotLight(0xe0f0e8, 0, 22, Math.PI / 6.2, .55, 1.15);
flashlight.position.set(0, 0, 0);
flashlight.target.position.set(0, 0, -1);
camera.add(flashlight);
camera.add(flashlight.target);
let torchOn = false, battery = 100;
// Audio is synthesised locally with Web Audio: no external downloads or blocked media files.
let audioContext=null, masterGain=null, ambienceStarted=false, stepDistance=0, stepSide=0;
function initAudio(){
  if(audioContext){if(audioContext.state==='suspended')audioContext.resume();return;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  audioContext=new AC();
  masterGain=audioContext.createGain();masterGain.gain.value=.62;masterGain.connect(audioContext.destination);
  const now=audioContext.currentTime;
  // A layered facility bed: electrical transformer, distant ventilation and a slow sub-bass pulse.
  const drone=audioContext.createOscillator(),droneGain=audioContext.createGain(),droneFilter=audioContext.createBiquadFilter();
  drone.type='sawtooth';drone.frequency.value=49;droneFilter.type='lowpass';droneFilter.frequency.value=105;droneGain.gain.value=.018;
  drone.connect(droneFilter);droneFilter.connect(droneGain);droneGain.connect(masterGain);drone.start(now);
  const sub=audioContext.createOscillator(),subGain=audioContext.createGain();
  sub.type='sine';sub.frequency.value=31;subGain.gain.value=.035;sub.connect(subGain);subGain.connect(masterGain);sub.start(now);
  const length=audioContext.sampleRate*4,buffer=audioContext.createBuffer(1,length,audioContext.sampleRate),data=buffer.getChannelData(0);
  let smooth=0;for(let i=0;i<length;i++){smooth=smooth*.96+(Math.random()*2-1)*.04;data[i]=smooth*.55;}
  const air=audioContext.createBufferSource(),airFilter=audioContext.createBiquadFilter(),airGain=audioContext.createGain();
  air.buffer=buffer;air.loop=true;airFilter.type='bandpass';airFilter.frequency.value=185;airFilter.Q.value=.55;airGain.gain.value=.11;
  air.connect(airFilter);airFilter.connect(airGain);airGain.connect(masterGain);air.start();
  ambienceStarted=true;
}
function noiseBurst({duration=.18,volume=.08,low=80,high=1800,decay=3,delay=0}={}){
  if(!audioContext||!masterGain)return;
  const now=audioContext.currentTime+delay,len=Math.max(1,Math.floor(audioContext.sampleRate*duration));
  const buffer=audioContext.createBuffer(1,len,audioContext.sampleRate),data=buffer.getChannelData(0);
  let smooth=0;for(let i=0;i<len;i++){smooth=smooth*.58+(Math.random()*2-1)*.42;data[i]=smooth*Math.pow(1-i/len,decay);}
  const src=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
  src.buffer=buffer;filter.type='bandpass';filter.frequency.value=(low+high)*.5;filter.Q.value=.65;
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  src.connect(filter);filter.connect(gain);gain.connect(masterGain);src.start(now);src.stop(now+duration+.02);
}
function tone({freq=120,end=80,duration=.2,volume=.04,type='sine',delay=0,filter=900}={}){
  if(!audioContext||!masterGain)return;
  const now=audioContext.currentTime+delay,osc=audioContext.createOscillator(),f=audioContext.createBiquadFilter(),g=audioContext.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,now);osc.frequency.exponentialRampToValueAtTime(Math.max(1,end),now+duration);
  f.type='lowpass';f.frequency.value=filter;g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(volume,now+.012);g.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(f);f.connect(g);g.connect(masterGain);osc.start(now);osc.stop(now+duration+.025);
}
function sfx(kind,sprinting=false){
  if(!audioContext||!masterGain)return;
  // Foley-first sound design: soft transients, restrained low-end and no arcade-like confirmation beeps.
  if(kind==='step'){
    const side=stepSide++%2;
    noiseBurst({duration:sprinting?.19:.16,volume:sprinting?.095:.065,low:38,high:430,decay:2.5});
    tone({freq:58+(side*5),end:34,duration:.14,volume:.026,type:'sine',filter:125});
    if(side===1)noiseBurst({duration:.11,volume:.018,low:520,high:1450,decay:3,delay:.045});
    return;
  }
  if(kind==='torch'){
    noiseBurst({duration:.035,volume:.035,low:700,high:2400,decay:2});
    noiseBurst({duration:.065,volume:.026,low:180,high:850,decay:2.6,delay:.045});
    tone({freq:185,end:105,duration:.075,volume:.012,type:'triangle',filter:420,delay:.018});
    return;
  }
  if(kind==='pickup'){
    noiseBurst({duration:.12,volume:.035,low:180,high:1100,decay:1.8});
    noiseBurst({duration:.075,volume:.022,low:1200,high:3600,decay:3,delay:.09});
    tone({freq:285,end:175,duration:.12,volume:.018,type:'sine',filter:650,delay:.025});
    return;
  }
  if(kind==='denied'){
    noiseBurst({duration:.16,volume:.05,low:75,high:390,decay:1.6});
    tone({freq:92,end:66,duration:.24,volume:.04,type:'sawtooth',filter:190,delay:.025});
    return;
  }
  if(kind==='power'){
    tone({freq:39,end:67,duration:1.15,volume:.065,type:'sawtooth',filter:135});
    noiseBurst({duration:.8,volume:.055,low:48,high:510,decay:.65,delay:.08});
    noiseBurst({duration:.42,volume:.038,low:650,high:2100,decay:2.1,delay:.72});
    tone({freq:118,end:54,duration:.6,volume:.025,type:'sine',filter:220,delay:1.05});
    return;
  }
  if(kind==='door'){
    noiseBurst({duration:1.25,volume:.085,low:32,high:260,decay:.45});
    tone({freq:44,end:29,duration:1.35,volume:.075,type:'sawtooth',filter:95,delay:.03});
    noiseBurst({duration:.62,volume:.05,low:180,high:780,decay:.8,delay:.68});
    tone({freq:78,end:42,duration:.48,volume:.026,type:'sine',filter:150,delay:1.05});
  }
}
const dustGeometry = new THREE.BufferGeometry();
const dustCount = 260;
const dustPositions = new Float32Array(dustCount * 3);
for(let i=0;i<dustCount;i++){dustPositions[i*3]=(Math.random()-.5)*3.7;dustPositions[i*3+1]=Math.random()*2.8+.15;dustPositions[i*3+2]=-25+Math.random()*34;}
dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
const dust = new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xaabdb4,size:.022,transparent:true,opacity:.28,depthWrite:false}));
scene.add(dust);

const mats = {
  floor: new THREE.MeshStandardMaterial({color:0x252d2e, roughness:.94}),
  wall: new THREE.MeshStandardMaterial({color:0x303a3a, roughness:.88}),
  dark: new THREE.MeshStandardMaterial({color:0x11191b, roughness:.9}),
  metal: new THREE.MeshStandardMaterial({color:0x58615d, metalness:.68, roughness:.48}),
  trim: new THREE.MeshStandardMaterial({color:0x75827b, metalness:.55, roughness:.5}),
  glass: new THREE.MeshStandardMaterial({color:0x182c30, metalness:.35, roughness:.2, emissive:0x071719}),
  warning: new THREE.MeshStandardMaterial({color:0x9b6d35, emissive:0x38200b, roughness:.7}),
  screen: new THREE.MeshStandardMaterial({color:0x7dc3aa, emissive:0x245b48, emissiveIntensity:1.4})
};
function box(w,h,d,mat,x,y,z,cast=false,receive=true){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=receive; scene.add(m); return m;
}
function areaLight(x,y,z,color=0x9bc8b3,intensity=1.1){
  const light = new THREE.PointLight(color,intensity,12,2); light.position.set(x,y,z); scene.add(light);
  const fixture=box(.55,.08,.22,mats.dark,x,2.94,z);
  const glow=new THREE.Mesh(new THREE.BoxGeometry(.38,.018,.12),new THREE.MeshBasicMaterial({color})); glow.position.set(x,2.89,z); scene.add(glow);
  return light;
}
// Modular corridor: 4m wide, 3.2m high, with a readable vanishing point.
box(4,.18,36,mats.floor,0,-.1,-8,true);
box(4,.18,36,mats.dark,0,3.18,-8);
for(const x of [-2.08,2.08]) box(.18,3.25,36,mats.wall,x,1.52,-8,true);
for(let z=9;z>=-25;z-=4){
  box(4.15,.12,.14,mats.trim,0,2.98,z);
  box(.08,.22,3.8,mats.metal,-1.96,.16,z-1.9);
  box(.08,.22,3.8,mats.metal,1.96,.16,z-1.9);
}
for(const z of [7,1,-5,-11,-17,-23]) areaLight(0,3,z,0x9fc7b3,z===-11?.55:1.0);
// Wall panels, conduit, service doors.
for(const side of [-1,1]){
  for(const z of [5,0,-5,-10,-15,-20]){
    box(.025,1.45,.9,mats.metal,side*1.975,1.45,z,true);
    box(.035,.08,.5,mats.trim,side*1.95,2.16,z);
  }
  for(let z=8;z>-24;z-=8){
    box(.09,.09,7,mats.warning,side*1.84,2.72,z);
  }
}
// Extra industrial dressing: recessed ceiling channels, cable trays, floor seams and service hardware.
const cableMat=new THREE.MeshStandardMaterial({color:0x101719,metalness:.42,roughness:.72});
const insetMat=new THREE.MeshStandardMaterial({color:0x182322,metalness:.28,roughness:.82});
const glowMat=new THREE.MeshStandardMaterial({color:0x9ac6b0,emissive:0x315c48,emissiveIntensity:1.15,roughness:.35});
for(const x of [-1.48,1.48]){
  box(.13,.12,34,cableMat,x,2.82,-8);
  box(.045,.045,33,mats.trim,x,2.73,-8);
}
for(let z=7;z>=-23;z-=4){
  // Repeated ceiling ribs create depth and a more believable modular facility.
  box(3.92,.055,.09,mats.dark,0,3.02,z);
  box(.72,.025,.018,glowMat,0,2.91,z-.18);
  for(const side of [-1,1]){
    box(.24,.52,.055,insetMat,side*1.975,1.55,z-1.15);
    box(.035,.34,.018,mats.trim,side*1.82,1.55,z-1.15);
  }
}
// Floor access plates and restrained warning markings.
for(let z=6;z>=-22;z-=4){
  box(1.05,.012,.72,insetMat,0,-.002,z-1.8);
  for(const x of [-.56,.56])box(.035,.018,.035,mats.trim,x,.008,z-1.8);
}
// Small status lamps and ventilation housings along the upper wall.
for(const side of [-1,1]){
  for(const z of [3,-9,-21]){
    box(.32,.22,.18,mats.dark,side*1.83,2.42,z);
    box(.12,.035,.025,glowMat,side*1.83,2.43,z-.095);
    box(.08,.48,.12,cableMat,side*1.82,2.78,z-.42);
  }
}
// Distant security door and its frame.
box(2.05,2.65,.22,mats.dark,0,1.34,-24.5,true);
const door = box(1.78,2.42,.12,mats.metal,0,1.25,-24.34,true);
box(2.2,.12,.2,mats.trim,0,2.72,-24.5);
box(.08,2.7,.2,mats.trim,-1.1,1.35,-24.5); box(.08,2.7,.2,mats.trim,1.1,1.35,-24.5);
const doorLamp= new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.08),mats.warning); doorLamp.position.set(.82,2.55,-24.2);scene.add(doorLamp);
// Maintenance alcove and power console, on the right wall.
box(.75,1.35,.5,mats.dark,1.62,1.2,-3.4,true);
box(.62,.58,.12,mats.metal,1.62,1.72,-3.1,true);
const consoleScreen=box(.42,.25,.035,mats.screen,1.62,1.78,-3.015);
box(.14,.14,.05,mats.warning,1.35,1.28,-3.02);
for(let i=0;i<3;i++) box(.06,.04,.04,mats.screen,1.48+i*.13,1.37,-3.0);
// A dropped access card, deliberately visible in the light.
const card=box(.22,.035,.14,new THREE.MeshStandardMaterial({color:0x9db7a8,metalness:.2,roughness:.5}),-.8,.13,1.1,true);
card.rotation.y=.28; card.rotation.z=-.08;
const cardMark=box(.08,.008,.035,mats.dark,-.8,.152,1.1); cardMark.rotation.y=.28;
// Small environmental details.
for(const z of [4,-4,-12,-18]){
  box(.28,.38,.28,mats.dark,-1.7,.2,z,true);
  box(.2,.04,.2,mats.trim,-1.7,.41,z);
}
const sign=box(.9,.32,.045,mats.dark,0,2.5,4);
const signText= new THREE.Mesh(new THREE.PlaneGeometry(.76,.2),new THREE.MeshBasicMaterial({color:0x9eb3a8}));
signText.position.set(0,2.5,3.971); scene.add(signText);
// An intentionally incomplete silhouette at the far end: only visible for a brief beat.
const shadowMat=new THREE.MeshBasicMaterial({color:0x020506});
const silhouette=new THREE.Group(); silhouette.position.set(.25,0,-16.2); scene.add(silhouette);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.27,.95,4,7),shadowMat); torso.position.y=1.25; silhouette.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.22,8,7),shadowMat); head.position.y=2.05; silhouette.add(head);
silhouette.visible=false;

const keys={}; let yaw=0,pitch=0,locked=false,started=false,paused=false;
let velocityX=0,velocityZ=0,bobTime=0,smoothYaw=0,smoothPitch=0;
let stamina=100,staminaRegenWait=0;
let hasCard=false,powerOn=false,doorOpen=false,ending=false;
const clock=new THREE.Clock();
const blockers=[{x:1.62,z:-3.4,r:.45}];
function showToast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>el.classList.remove('show'),2600)}
function objective(msg){$('#objectiveText').textContent=msg}
function setPaused(v){paused=v;$('#pausePanel').classList.toggle('hidden',!v);if(v&&document.pointerLockElement)document.exitPointerLock();if(!v&&started)renderer.domElement.requestPointerLock?.()}
function begin(){initAudio();started=true;$('#startPanel').classList.add('hidden');renderer.domElement.requestPointerLock?.();showToast('SHIFT STARTED // ETHAN COLE');}
$('#startButton').addEventListener('click',begin);
$('#resumeButton').addEventListener('click',()=>setPaused(false));
renderer.domElement.addEventListener('click',()=>{if(started&&!paused&&!locked)renderer.domElement.requestPointerLock?.()});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;if(started&&!locked&&!paused){paused=true;$('#pausePanel').classList.remove('hidden')}});
document.addEventListener('mousemove',e=>{if(!locked)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=THREE.MathUtils.clamp(pitch,-1.2,1.2)});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&started&&!paused){paused=true;$('#pausePanel').classList.remove('hidden')}if(e.code==='KeyE'&&started&&!paused)interact();if(e.code==='KeyF'&&!e.repeat&&started&&!paused){if(!audioContext)initAudio();torchOn=!torchOn&&battery>0;flashlight.intensity=torchOn?72:0;$('#torchState').textContent='FLASHLIGHT // '+(torchOn?'ON':'OFF');sfx('torch');showToast(torchOn?'FLASHLIGHT ON':'FLASHLIGHT OFF')}});
document.addEventListener('keyup',e=>keys[e.code]=false);

function interact(){
  const p=camera.position;
  if(!hasCard&&card.visible&&p.distanceTo(card.position)<2.15){
    hasCard=true;card.visible=false;cardMark.visible=false;sfx('pickup');showToast('MAINTENANCE ACCESS CARD ACQUIRED');objective('Restore power at the maintenance console.');return;
  }
  if(!powerOn&&Math.hypot(p.x-1.62,p.z+3.4)<2.1){
    if(!hasCard){sfx('denied');showToast('ACCESS DENIED // MAINTENANCE CARD REQUIRED');return}
    powerOn=true;sfx('power');consoleScreen.material=mats.screen;ambient.intensity=.28;playerLamp.intensity=1.25;
    scene.fog.density=.027;doorLamp.material=new THREE.MeshBasicMaterial({color:0x6dbb91});
    showToast('POWER RESTORED // AUXILIARY SYSTEMS ONLINE');
    objective('Proceed to the security door at the end of the corridor.');return;
  }
  if(powerOn&&!doorOpen&&Math.hypot(p.x,p.z+24.3)<2.5){
    doorOpen=true;sfx('door');door.visible=false;showToast('SECURITY DOOR RELEASED');
    objective('Enter the restricted sector.');return;
  }
  showToast('NOTHING TO INTERACT WITH');
}
const prompt=$('#prompt');
function updatePrompt(){
  const p=camera.position;let text='';
  if(!hasCard&&p.distanceTo(card.position)<2.15)text='[ E ]  PICK UP ACCESS CARD';
  else if(!powerOn&&Math.hypot(p.x-1.62,p.z+3.4)<2.1)text=hasCard?'[ E ]  RESTORE AUXILIARY POWER':'[ ACCESS CARD REQUIRED ]';
  else if(powerOn&&!doorOpen&&Math.hypot(p.x,p.z+24.3)<2.5)text='[ E ]  UNLOCK SECURITY DOOR';
  prompt.textContent=text;prompt.classList.toggle('visible',!!text);
}
function move(dt){
  if(!locked||paused||!started){velocityX=THREE.MathUtils.damp(velocityX,0,9,dt);velocityZ=THREE.MathUtils.damp(velocityZ,0,9,dt);return;}
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const dir=new THREE.Vector3();
  if(keys.KeyW||keys.ArrowUp)dir.add(forward);
  if(keys.KeyS||keys.ArrowDown)dir.sub(forward);
  if(keys.KeyD||keys.ArrowRight)dir.add(right);
  if(keys.KeyA||keys.ArrowLeft)dir.sub(right);
  if(dir.lengthSq()>0)dir.normalize();
  const wantsSprint=(keys.ShiftLeft||keys.ShiftRight)&&dir.lengthSq()>0.01&&stamina>0;
  const speed=(wantsSprint?3.9:2.45);
  if(wantsSprint){stamina=Math.max(0,stamina-dt*24);staminaRegenWait=1.15;}else if(staminaRegenWait>0){staminaRegenWait=Math.max(0,staminaRegenWait-dt);}else{stamina=Math.min(100,stamina+dt*17);}
  $('#staminaValue').textContent=Math.round(stamina)+'%';
  $('#staminaFill').style.width=stamina+'%';
  $('#staminaFill').classList.toggle('low',stamina<25);
  velocityX=THREE.MathUtils.damp(velocityX,dir.x*speed,9,dt);
  velocityZ=THREE.MathUtils.damp(velocityZ,dir.z*speed,9,dt);
  const nx=THREE.MathUtils.clamp(camera.position.x+velocityX*dt,-1.65,1.65);
  let nz=THREE.MathUtils.clamp(camera.position.z+velocityZ*dt,-25.3,9.1);
  if(!(Math.abs(nx-1.62)<.48&&Math.abs(nz+3.4)<.48)){
    if(!doorOpen && nz < -23.05) nz=camera.position.z;
    camera.position.x=nx;camera.position.z=nz;
  }else{velocityX=0;velocityZ=0;}
  const moving=Math.abs(velocityX)+Math.abs(velocityZ)>.25;
  if(moving){stepDistance+=Math.hypot(velocityX,velocityZ)*dt;if(stepDistance>(wantsSprint?1.55:1.35)){sfx('step',wantsSprint);stepDistance=0;}}else stepDistance=0;
  bobTime+=dt*(keys.ShiftLeft||keys.ShiftRight?11:8);
  const targetY=1.68+(moving?Math.sin(bobTime)*.022:0);
  camera.position.y=THREE.MathUtils.damp(camera.position.y,targetY,12,dt);
  smoothYaw=THREE.MathUtils.damp(smoothYaw,yaw,18,dt);
  smoothPitch=THREE.MathUtils.damp(smoothPitch,pitch,18,dt);
  camera.rotation.order='YXZ';camera.rotation.y=smoothYaw;camera.rotation.x=smoothPitch;
  camera.rotation.z=THREE.MathUtils.damp(camera.rotation.z,moving?-velocityX*.012:0,8,dt);
  playerLamp.position.set(camera.position.x,camera.position.y+.35,camera.position.z);
  $('#batteryState').textContent='BATTERY '+Math.round(battery)+'%';
  if(torchOn){battery=Math.max(0,battery-dt*.16);if(battery===0){torchOn=false;flashlight.intensity=0;$('#torchState').textContent='FLASHLIGHT // OFF';showToast('FLASHLIGHT BATTERY DEPLETED')}}
}
let scareTimer=0,scareDone=false;
function atmosphere(dt){
  if(!powerOn&&!scareDone){
    scareTimer+=dt;
    if(scareTimer>18){scareDone=true;silhouette.visible=true;showToast('MOTION DETECTED // SECTOR A');setTimeout(()=>{silhouette.visible=false},1500)}
  }
  const t=clock.elapsedTime;
  const flicker=(Math.sin(t*17)+Math.sin(t*7.3))>1.88?.25:1;
  scene.children.forEach(o=>{if(o.isPointLight&&o!==playerLamp&&o!==flashlight&&o.intensity>0.5)o.intensity=(o.userData.base??(o.userData.base=o.intensity))*flicker});
  // Slow drifting dust adds depth without expensive particle simulation.
  const a=dust.geometry.attributes.position;
  for(let i=0;i<dustCount;i++){let y=a.array[i*3+1]+dt*.018;if(y>3)y=.15;a.array[i*3+1]=y;}
  a.needsUpdate=true;
  flashlight.intensity=torchOn?72:0;
}
function finish(){ending=true;paused=true;$('#pausePanel').classList.remove('hidden');$('#pausePanel .eyebrow').textContent='BLACKSITE-09 // FIRST SHIFT COMPLETE';$('#pausePanel h1').textContent='TRANSMISSION';$('#pausePanel .intro').textContent='The door opens. Somewhere beyond it, a speaker crackles to life. “Thank you for letting me in.” This is only the beginning.';$('#resumeButton').textContent='RETURN TO MENU';$('#resumeButton').onclick=()=>location.reload();showToast('SIGNAL DETECTED // SOURCE UNKNOWN')}
function tick(){
  requestAnimationFrame(tick);
  const dt=Math.min(clock.getDelta(),.04);
  if(started&&!paused){move(dt);updatePrompt();atmosphere(dt);if(doorOpen&&camera.position.z<-25&& !ending)finish()}
  renderer.render(scene,camera);
}
tick();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio || 1,6))});
