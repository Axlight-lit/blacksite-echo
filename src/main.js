import * as THREE from 'three';
import './style.css';

const root = document.querySelector('#game');
root.innerHTML = `
  <div id="hud">
    <div class="topline">
      <div><div class="brand">BLACKSITE<span> : ECHO</span></div><div class="subbrand">BLACKSITE-09 // MAINTENANCE DIVISION</div></div>
      <div class="status">SHIFT STATUS<br><strong id="shiftStatus">ON DUTY</strong></div>
    </div>
    <div class="objective"><div class="kicker">CURRENT ASSIGNMENT</div><div id="objectiveText">Pick up the maintenance keycard from the reception desk.</div></div>
    <div class="crosshair"></div><div class="prompt" id="prompt"></div>
    <div class="equipment"><div class="stamina-unit"><div class="meter-label"><span>STAMINA</span><strong id="staminaValue">100%</strong></div><div class="meter-track"><i id="staminaFill"></i></div></div><span id="torchState">FLASHLIGHT // OFF</span><span id="batteryState">BATTERY 100%</span></div>
    <div class="vignette"></div><div class="scanlines"></div>
  </div>
  <div id="toast"></div>
  <section class="panel" id="startPanel">
    <div class="panel-card terminal-shell">
      <div class="terminal-header"><span>BLACKSITE-09 // PERSONNEL INTAKE TERMINAL</span><span class="terminal-online">● LOCAL SYSTEM</span></div>
      <div class="terminal-body">
        <div class="terminal-main">
          <div class="eyebrow">CONTRACTOR INTAKE // FILE 0017</div>
          <h1>BLACKSITE<span>: ECHO</span></h1>
          <div class="tagline">SOME JOBS AREN'T WORTH THE MONEY.</div>
          <div class="lobby-divider"><span>EMPLOYEE: ETHAN COLE</span><span>STATUS: CLEARED</span></div>
          <p class="intro">CONTRACT MAINTENANCE // NIGHT ASSIGNMENT<br>One shift. One isolated research facility. A paycheck he can't afford to turn down.<br><br>Your assignment: retrieve the maintenance keycard, restore auxiliary power, and report to the restricted sector.</p>
          <div class="start-row"><button class="primary" id="startButton">BEGIN SHIFT</button><span class="start-note">PRESS TO INITIALIZE<br>PERSONNEL SESSION</span></div>
        </div>
        <aside class="terminal-side">
          <div class="terminal-label">FACILITY STATUS</div>
          <div class="terminal-status"><i></i> SITE CONNECTION: UNSTABLE</div>
          <div class="terminal-status"><i></i> MAIN POWER: OFFLINE</div>
          <div class="terminal-status"><i></i> SECURITY: LOCKDOWN</div>
          <div class="terminal-divider"></div>
          <div class="terminal-label">ASSIGNED EQUIPMENT</div>
          <div class="terminal-equipment">01 // MAINTENANCE KEYCARD<br>02 // PORTABLE FLASHLIGHT<br>03 // SERVICE ACCESS</div>
          <div class="terminal-stamp">BLACKSITE-09<br><strong>AUTHORIZED PERSONNEL ONLY</strong></div>
        </aside>
      </div>
      <div class="terminal-footer"><div class="controls"><div><b>W A S D</b> MOVE</div><div><b>MOUSE</b> LOOK</div><div><b>E</b> INTERACT</div><div><b>SHIFT</b> SPRINT</div><div><b>F</b> FLASHLIGHT</div><div><b>ESC</b> PAUSE</div></div><div class="menu-meta"><span>BUILD 0.4.0 // PRE-ALPHA</span><span>HEADPHONES RECOMMENDED</span></div></div>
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

scene.add(new THREE.HemisphereLight(0xb9c9c4, 0x26302d, 0.62));
const ambient = new THREE.AmbientLight(0x9eaaa0, 0.48); scene.add(ambient);
const playerLamp = new THREE.PointLight(0xd6e6d9, 0.62, 7, 2); playerLamp.position.set(0, 2.15, 6); scene.add(playerLamp);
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
for(let i=0;i<dustCount;i++){dustPositions[i*3]=(Math.random()-.5)*12.8;dustPositions[i*3+1]=Math.random()*2.8+.15;dustPositions[i*3+2]=-41+Math.random()*50;}
dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
const dust = new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xaabdb4,size:.022,transparent:true,opacity:.28,depthWrite:false}));
scene.add(dust);

function makeSurfaceTexture(base, grout, seed=1){
  const c=document.createElement('canvas');c.width=1024;c.height=1024;const ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,1024,1024);
  let n=seed;const rand=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};
  for(let i=0;i<52000;i++){const v=rand();ctx.fillStyle=v>.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.045)';const x=rand()*1024,y=rand()*1024,w=1+rand()*3;ctx.fillRect(x,y,w,w);}
  if(grout){ctx.strokeStyle=grout;ctx.lineWidth=3;for(let y=0;y<=1024;y+=256){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1024,y);ctx.stroke();}for(let x=0;x<=1024;x+=256){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1024);ctx.stroke();}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return t;
}
const floorMap=makeSurfaceTexture('#343b38','rgba(13,20,18,.42)',18);floorMap.repeat.set(3.5,5.5);
const wallMap=makeSurfaceTexture('#59615b',null,42);wallMap.repeat.set(2.2,1.4);
const darkMap=makeSurfaceTexture('#202a27',null,91);darkMap.repeat.set(2,2);
const woodMap=makeSurfaceTexture('#514b3d','rgba(18,16,12,.28)',27);woodMap.repeat.set(2,1);
const mats = {
  floor: new THREE.MeshStandardMaterial({color:0x9aa09a,map:floorMap,roughness:.92}),
  wall: new THREE.MeshStandardMaterial({color:0xa0a59b,map:wallMap,roughness:.94}),
  dark: new THREE.MeshStandardMaterial({color:0x778079,map:darkMap,roughness:.9}),
  metal: new THREE.MeshStandardMaterial({color:0x9ba39c,metalness:.58,roughness:.52}),
  trim: new THREE.MeshStandardMaterial({color:0xb2b8ad,metalness:.32,roughness:.55}),
  glass: new THREE.MeshStandardMaterial({color:0x33484a,metalness:.25,roughness:.18,transparent:true,opacity:.62,emissive:0x152a29}),
  warning: new THREE.MeshStandardMaterial({color:0xb28b50,emissive:0x30200b,roughness:.72}),
  screen: new THREE.MeshStandardMaterial({color:0x9ac8a6,emissive:0x376448,emissiveIntensity:1.1})
};
function box(w,h,d,mat,x,y,z,cast=false,receive=true){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=receive; scene.add(m); return m;
}
const lobbyLights=[];
function areaLight(x,y,z,color=0x9bc8b3,intensity=2.0){
  const light = new THREE.PointLight(color,intensity,21,1.55); light.position.set(x,y,z); light.userData.base=intensity;light.userData.phase=Math.random()*Math.PI*2;scene.add(light);lobbyLights.push(light);
  const fixture=box(.72,.08,.24,mats.dark,x,2.94,z);
  const glow=new THREE.Mesh(new THREE.BoxGeometry(.48,.022,.14),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9})); glow.position.set(x,2.89,z); scene.add(glow);light.userData.glow=glow;
  return light;
}
// Main abandoned reception lobby, opening into the original maintenance corridor.
function lobbyAreaLight(x,y,z,color=0xb8d0bf,intensity=2.65){
  const light=new THREE.PointLight(color,intensity,25,1.45);light.position.set(x,y,z);light.userData.base=intensity;light.userData.phase=Math.random()*Math.PI*2;scene.add(light);lobbyLights.push(light);
  box(.86,.1,.3,mats.dark,x,3.34,z);
  const glow=new THREE.Mesh(new THREE.BoxGeometry(.66,.03,.18),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95}));glow.position.set(x,3.285,z);scene.add(glow);light.userData.glow=glow;
  return light;
}
// Lobby shell: broad reception space with a low ceiling and a dark corridor throat.
box(14,.22,18,mats.floor,0,-.13,0,true);
box(14,.22,18,mats.dark,0,3.62,0);
for(const x of [-7.12,7.12])box(.22,3.75,18,mats.wall,x,1.72,0,true);
box(14,3.75,.22,mats.wall,0,1.72,8.92,true);
// Continuous side returns and skirting close the room edges; the player cannot step out of the level.
box(.28,3.75,18.4,mats.dark,-7.02,1.72,0,true);box(.28,3.75,18.4,mats.dark,7.02,1.72,0,true);
box(14,.32,.32,mats.dark,0,.16,8.76);
for(const x of [-6.8,6.8])box(.18,.18,17.6,mats.trim,x,3.38,0);
for(let z=7;z>=-7;z-=3.5){
  box(13.8,.08,.12,mats.dark,0,3.48,z);
  for(const x of [-4.7,0,4.7])box(.055,.08,.16,mats.metal,x,3.42,z-.3);
}
// Lobby ceiling panels and a few failed fluorescent fixtures.
const lampGlow=new THREE.MeshBasicMaterial({color:0xd7e4d8});
for(const [x,z] of [[-4.5,5],[0,5],[4.5,5],[-4.5,0],[0,0],[4.5,0],[-4.5,-5],[0,-5],[4.5,-5]]){
  lobbyAreaLight(x,3.3,z,0xc5d8c9,(x===0&&z===0)?2.0:2.65);
  box(1.35,.035,.28,mats.dark,x,3.28,z);
  box(1.08,.018,.12,lampGlow,x,3.255,z);
}
// Reception desk, counter front, worn work surface and abandoned workstation.
// A proper back-office partition, glazed service window and readable reception signage.
box(5.2,2.65,.18,mats.dark,-2.15,1.34,-7.9,true);
box(4.5,1.15,.055,mats.glass,-2.15,2.12,-7.79);
box(5.35,.12,.3,mats.trim,-2.15,2.82,-7.72);
box(2.1,.12,.2,mats.warning,-2.15,3.0,-7.72);
const signPlate=box(2.7,.52,.08,mats.dark,-2.15,3.12,8.73);
const signText=box(1.8,.08,.025,mats.screen,-2.15,3.14,8.67);
const deskMap=makeSurfaceTexture('#514b40',null,121);deskMap.repeat.set(2,1);
const deskMat=new THREE.MeshStandardMaterial({color:0xa0a49b,map:darkMap,roughness:.92});
const woodMat=new THREE.MeshStandardMaterial({color:0xb2a58c,map:deskMap,roughness:.88});
box(3.5,.92,.92,deskMat,-2.45,.48,-.65,true);
box(3.72,.12,1.08,woodMat,-2.45,1.0,-.65,true);
box(3.48,.08,.08,mats.metal,-2.45,.12,-1.13);
box(.85,.56,.55,mats.dark,-2.1,1.32,-.56,true);
const monitor=box(.72,.48,.06,mats.screen,-2.1,1.42,-.26);
box(.82,.07,.12,mats.dark,-2.1,1.16,-.22);
box(.65,.035,.42,mats.dark,-3.35,1.1,-.7);
for(let i=0;i<4;i++)box(.36,.012,.25,new THREE.MeshStandardMaterial({color:0xaaa58d,roughness:1}),-1.55+i*.12,1.07,-.8+i*.035);
// Keycard is clearly placed on the reception counter.
const card=box(.24,.035,.16,new THREE.MeshStandardMaterial({color:0xb6c7b7,metalness:.18,roughness:.56}),-2.95,1.095,-.76,true);
card.rotation.y=.22;card.rotation.z=-.04;
const cardMark=box(.085,.009,.035,mats.dark,-2.95,1.116,-.76);cardMark.rotation.y=.22;
// Abandoned lobby seating and side tables.
for(const x of [-5.1,4.9]){
  box(1.75,.48,.72,deskMat,x,.48,2.5,true);
  box(1.82,.12,.78,mats.dark,x,.77,2.5,true);
  for(const legX of [x-.72,x+.72])for(const legZ of [2.23,2.77])box(.07,.45,.07,mats.metal,legX,.22,legZ);
  box(.82,.72,.12,deskMat,x,.98,2.88,true);
  box(.08,.06,.1,mats.metal,x+.45,1.35,2.8);
}
box(.9,.42,.7,mats.dark,4.9,.22,-2.8,true);
box(.98,.08,.76,mats.metal,4.9,.46,-2.8);
box(.55,.65,.08,mats.dark,4.9,.82,-3.12);
box(.42,.34,.025,mats.screen,4.9,.86,-3.065);
// Filing cabinets, notice board, wall signage and scattered office clutter.
// Desk details: drawer seams, handles, a desk lamp, folders and a chair with a proper back.
for(let i=0;i<3;i++){box(.82,.018,.018,mats.metal,-3.65,.38+i*.23,-1.12);box(.12,.06,.025,mats.trim,-3.65,.38+i*.23,-1.14);}
const deskLamp= new THREE.Group();deskLamp.position.set(-1.25,1.08,-.62);scene.add(deskLamp);
const lampBase=new THREE.Mesh(new THREE.CylinderGeometry(.13,.16,.035,16),mats.metal);deskLamp.add(lampBase);
const lampStem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.34,10),mats.metal);lampStem.position.y=.18;deskLamp.add(lampStem);
const lampShade=new THREE.Mesh(new THREE.ConeGeometry(.17,.2,16,1,true),new THREE.MeshStandardMaterial({color:0x9a9b83,side:THREE.DoubleSide,roughness:.7}));lampShade.position.set(0,.39,0);deskLamp.add(lampShade);
const deskLampLight=new THREE.PointLight(0xe3c99a,.42,4);deskLampLight.position.set(0,.28,0);deskLamp.add(deskLampLight);
for(let i=0;i<3;i++){const folder=box(.28,.045,.38,new THREE.MeshStandardMaterial({color:[0x666f62,0x77715c,0x505d58][i],roughness:.95}),-3.45+i*.3,1.12,-.8);folder.rotation.y=-.12+i*.08;}
// A clearly recognizable reception sign and framed office directory.
box(2.6,.68,.08,mats.dark,4.9,2.45,8.75);box(1.85,.045,.025,mats.screen,4.9,2.55,8.69);box(1.2,.025,.025,mats.trim,4.9,2.34,8.69);

for(const x of [-6.25,6.22]){
  for(let i=0;i<3;i++){
    box(.58,1.35,.82,mats.dark,x,.68,-4.5+i*1.2,true);
    for(let y of [.28,.68,1.08])box(.38,.035,.025,mats.trim,x,y,-4.075+i*1.2);
  }
}
box(2.1,1.05,.08,mats.dark,0,2.25,8.77);
for(let i=0;i<3;i++)box(.48,.62,.018,woodMat,-.62+i*.62,2.25,8.715);
box(1.6,.55,.06,mats.dark,-5.85,2.35,-.8);
for(let i=0;i<4;i++)box(.23,.32,.012,woodMat,-6.35+i*.33,2.35,-.76);
// A toppled chair and a few low-detail paper/debris shapes.
const chair=box(.62,.12,.62,mats.dark,1.9,.22,2.2,true);chair.rotation.z=.28;
box(.08,.8,.08,mats.metal,1.9,.62,2.48).rotation.z=.28;
for(const [x,z,r] of [[-4.1,1.1,.3],[3.1,-4.4,-.4],[-.8,-5.5,.2],[5.5,5,-.2]]){
  const paper=new THREE.Mesh(new THREE.PlaneGeometry(.42,.3),new THREE.MeshStandardMaterial({color:0xaaa58e,roughness:1,side:THREE.DoubleSide}));
  paper.rotation.x=-Math.PI/2;paper.rotation.z=r;paper.position.set(x,.006,z);scene.add(paper);
}
// Corridor retains the existing route and gameplay beats beyond the lobby.
box(4,.18,36,mats.floor,0,-.1,-25,true);
box(4,.18,36,mats.dark,0,3.18,-25);
for(const x of [-2.08,2.08])box(.18,3.25,36,mats.wall,x,1.52,-25,true);
for(let z=-8;z>=-42;z-=4){
  box(4.15,.12,.14,mats.trim,0,2.98,z);
  box(.08,.22,3.8,mats.metal,-1.96,.16,z-1.9);
  box(.08,.22,3.8,mats.metal,1.96,.16,z-1.9);
}
for(const z of [-10,-16,-22,-28,-34,-40])areaLight(0,3,z,0x9fc7b3,z===-16?.5:.92);
for(const side of [-1,1]){
  for(const z of [-10,-15,-20,-25,-30,-35]){
    box(.025,1.45,.9,mats.metal,side*1.975,1.45,z,true);
    box(.035,.08,.5,mats.trim,side*1.95,2.16,z);
  }
  for(let z=-9;z>-40;z-=8)box(.09,.09,7,mats.warning,side*1.84,2.72,z);
}
// Ceiling cable trays and recessed floor access panels.
const cableMat=new THREE.MeshStandardMaterial({color:0x101719,metalness:.42,roughness:.72});
const insetMat=new THREE.MeshStandardMaterial({color:0x182322,metalness:.28,roughness:.82});
const glowMat=new THREE.MeshStandardMaterial({color:0x9ac6b0,emissive:0x315c48,emissiveIntensity:1.15,roughness:.35});
for(const x of [-1.48,1.48]){box(.13,.12,34,cableMat,x,2.82,-25);box(.045,.045,33,mats.trim,x,2.73,-25);}
for(let z=-10;z>=-38;z-=4){
  box(3.92,.055,.09,mats.dark,0,3.02,z);
  for(const side of [-1,1]){box(.24,.52,.055,insetMat,side*1.975,1.55,z-1.15);box(.035,.34,.018,mats.trim,side*1.82,1.55,z-1.15);}
  box(1.05,.012,.72,insetMat,0,-.002,z-1.8);
}
// Maintenance console moved deeper into the corridor, so the player must cross the lobby first.
box(.75,1.35,.5,mats.dark,1.62,1.2,-13.4,true);
box(.62,.58,.12,mats.metal,1.62,1.72,-13.1,true);
const consoleScreen=box(.42,.25,.035,mats.screen,1.62,1.78,-13.015);
box(.14,.14,.05,mats.warning,1.35,1.28,-13.02);
for(let i=0;i<3;i++)box(.06,.04,.04,mats.screen,1.48+i*.13,1.37,-13.0);
// Distant security door and frame.
box(2.05,2.65,.22,mats.dark,0,1.34,-40.5,true);
const door=box(1.78,2.42,.12,mats.metal,0,1.25,-40.34,true);
box(2.2,.12,.2,mats.trim,0,2.72,-40.5);
box(.08,2.7,.2,mats.trim,-1.1,1.35,-40.5);box(.08,2.7,.2,mats.trim,1.1,1.35,-40.5);
const doorLamp=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.08),mats.warning);doorLamp.position.set(.82,2.55,-40.2);scene.add(doorLamp);
// Maintenance corridor silhouette foreshadowing.
const shadowMat=new THREE.MeshBasicMaterial({color:0x020506});
const silhouette=new THREE.Group();silhouette.position.set(.25,0,-32.2);scene.add(silhouette);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.27,.95,4,7),shadowMat);torso.position.y=1.25;silhouette.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.22,8,7),shadowMat);head.position.y=2.05;silhouette.add(head);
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
function begin(){initAudio();started=true;document.body.classList.add('game-active');$('#startPanel').classList.add('hidden');renderer.domElement.requestPointerLock?.();showToast('SHIFT STARTED // ETHAN COLE');}
$('#startButton').addEventListener('click',begin);
$('#resumeButton').addEventListener('click',()=>setPaused(false));
renderer.domElement.addEventListener('click',()=>{if(started&&!paused&&!locked)renderer.domElement.requestPointerLock?.()});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;if(started&&!locked&&!paused){paused=true;$('#pausePanel').classList.remove('hidden')}});
document.addEventListener('mousemove',e=>{if(!locked)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=THREE.MathUtils.clamp(pitch,-1.2,1.2)});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&started&&!paused){paused=true;$('#pausePanel').classList.remove('hidden')}if(e.code==='KeyE'&&started&&!paused)interact();if(e.code==='KeyF'&&!e.repeat&&started&&!paused){if(!audioContext)initAudio();torchOn=!torchOn&&battery>0;flashlight.intensity=torchOn?58:0;$('#torchState').textContent='FLASHLIGHT // '+(torchOn?'ON':'OFF');sfx('torch');showToast(torchOn?'FLASHLIGHT ON':'FLASHLIGHT OFF')}});
document.addEventListener('keyup',e=>keys[e.code]=false);

function interact(){
  const p=camera.position;
  if(!hasCard&&card.visible&&p.distanceTo(card.position)<2.35){
    hasCard=true;card.visible=false;cardMark.visible=false;sfx('pickup');showToast('MAINTENANCE KEYCARD ACQUIRED');objective('Proceed through the lobby into the maintenance corridor.');return;
  }
  if(!powerOn&&Math.hypot(p.x-1.62,p.z+13.4)<2.1){
    if(!hasCard){sfx('denied');showToast('ACCESS DENIED // MAINTENANCE CARD REQUIRED');return}
    powerOn=true;sfx('power');consoleScreen.material=mats.screen;ambient.intensity=.72;playerLamp.intensity=1.05;
    scene.fog.density=.021;doorLamp.material=new THREE.MeshBasicMaterial({color:0x6dbb91});
    showToast('POWER RESTORED // AUXILIARY SYSTEMS ONLINE');
    objective('Proceed to the security door at the end of the corridor.');return;
  }
  if(powerOn&&!doorOpen&&Math.hypot(p.x,p.z+40.3)<2.5){
    doorOpen=true;sfx('door');door.visible=false;showToast('SECURITY DOOR RELEASED');
    objective('Enter the restricted sector.');return;
  }
  showToast('NOTHING TO INTERACT WITH');
}
const prompt=$('#prompt');
function updatePrompt(){
  const p=camera.position;let text='';
  if(!hasCard&&p.distanceTo(card.position)<2.35)text='[ E ]  PICK UP MAINTENANCE KEYCARD';
  else if(!powerOn&&Math.hypot(p.x-1.62,p.z+13.4)<2.1)text=hasCard?'[ E ]  RESTORE AUXILIARY POWER':'[ ACCESS CARD REQUIRED ]';
  else if(powerOn&&!doorOpen&&Math.hypot(p.x,p.z+40.3)<2.5)text='[ E ]  UNLOCK SECURITY DOOR';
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
  const speed=(wantsSprint?3.45:2.15);
  if(wantsSprint){stamina=Math.max(0,stamina-dt*24);staminaRegenWait=1.15;}else if(staminaRegenWait>0){staminaRegenWait=Math.max(0,staminaRegenWait-dt);}else{stamina=Math.min(100,stamina+dt*17);}
  $('#staminaValue').textContent=Math.round(stamina)+'%';
  $('#staminaFill').style.width=stamina+'%';
  $('#staminaFill').classList.toggle('low',stamina<25);
  velocityX=THREE.MathUtils.damp(velocityX,dir.x*speed,9,dt);
  velocityZ=THREE.MathUtils.damp(velocityZ,dir.z*speed,9,dt);
  let nz=THREE.MathUtils.clamp(camera.position.z+velocityZ*dt,-41.3,8.1);
  const lobbyWidth=THREE.MathUtils.lerp(1.48,6.15,THREE.MathUtils.smoothstep(nz,-10,-5));
  const nx=THREE.MathUtils.clamp(camera.position.x+velocityX*dt,-lobbyWidth,lobbyWidth);
  const deskBlocked=nx<-.58&&nx>-4.32&&nz> -1.25&&nz<.05;
  if(!(Math.abs(nx-1.62)<.48&&Math.abs(nz+13.4)<.48)&&!deskBlocked){
    if(!doorOpen && nz < -39.05) nz=camera.position.z;
    camera.position.x=nx;camera.position.z=nz;
  }else{velocityX=0;velocityZ=0;}
  const moving=Math.abs(velocityX)+Math.abs(velocityZ)>.25;
  if(moving){stepDistance+=Math.hypot(velocityX,velocityZ)*dt;if(stepDistance>(wantsSprint?1.55:1.35)){sfx('step',wantsSprint);stepDistance=0;}}else stepDistance=0;
  bobTime+=dt*(keys.ShiftLeft||keys.ShiftRight?11:8);
  const targetY=1.68+(moving?Math.sin(bobTime)*.032:0);
  camera.position.y=THREE.MathUtils.damp(camera.position.y,targetY,12,dt);
  smoothYaw=THREE.MathUtils.damp(smoothYaw,yaw,18,dt);
  smoothPitch=THREE.MathUtils.damp(smoothPitch,pitch,18,dt);
  camera.rotation.order='YXZ';camera.rotation.y=smoothYaw;camera.rotation.x=smoothPitch;
  camera.rotation.z=THREE.MathUtils.damp(camera.rotation.z,moving?-velocityX*.018:0,7,dt);
  camera.rotation.x+=moving?Math.sin(bobTime*.5)*.0015:0;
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
  for(const light of lobbyLights){
    const wave=(Math.sin(t*8.2+light.userData.phase)+Math.sin(t*3.1+light.userData.phase*2.3))*.5;
    const dip=wave>.91?.28:wave<-.94?.62:1;
    const shimmer=1+Math.sin(t*29+light.userData.phase)*.035;
    light.intensity=light.userData.base*dip*shimmer;
    if(light.userData.glow){light.userData.glow.material.opacity=.52+.42*dip;}
  }
  // Slow drifting dust adds depth without expensive particle simulation.
  const a=dust.geometry.attributes.position;
  for(let i=0;i<dustCount;i++){let y=a.array[i*3+1]+dt*.018;if(y>3)y=.15;a.array[i*3+1]=y;}
  a.needsUpdate=true;
  flashlight.intensity=torchOn?58:0;
}
function finish(){ending=true;paused=true;$('#pausePanel').classList.remove('hidden');$('#pausePanel .eyebrow').textContent='BLACKSITE-09 // FIRST SHIFT COMPLETE';$('#pausePanel h1').textContent='TRANSMISSION';$('#pausePanel .intro').textContent='The door opens. Somewhere beyond it, a speaker crackles to life. “Thank you for letting me in.” This is only the beginning.';$('#resumeButton').textContent='RETURN TO MENU';$('#resumeButton').onclick=()=>location.reload();showToast('SIGNAL DETECTED // SOURCE UNKNOWN')}
function tick(){
  requestAnimationFrame(tick);
  const dt=Math.min(clock.getDelta(),.04);
  if(started&&!paused){move(dt);updatePrompt();atmosphere(dt);if(doorOpen&&camera.position.z<-41&& !ending)finish()}
  renderer.render(scene,camera);
}
tick();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio || 1,6))});
