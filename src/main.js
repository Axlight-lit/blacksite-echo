import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
  <section class="panel cinematic-menu" id="startPanel">
    <div class="menu-shade"></div>
    <div class="menu-content">
      <div class="menu-topline"><span>BLACKSITE-09 <i>/</i> RESEARCH FACILITY</span><span class="menu-status"><b></b> SIGNAL UNSTABLE</span></div>
      <div class="menu-title">
        <div class="menu-kicker">A FACILITY THAT SHOULD HAVE STAYED BURIED</div>
        <h1>BLACKSITE<span>: ECHO</span></h1>
        <p>One shift. One empty facility. Something has been waiting for you.</p>
      </div>
      <div class="menu-actions">
        <button class="primary" id="startButton"><span>BEGIN SHIFT</span><b>→</b></button>
        <div class="menu-hint">NEW CONTRACTOR // ETHAN COLE<br>PRESS TO ENTER BLACKSITE-09</div>
      </div>
      <div class="menu-footer">
        <div class="menu-controls"><span><b>W A S D</b> MOVE</span><span><b>MOUSE</b> LOOK</span><span><b>E</b> INTERACT</span><span><b>SHIFT</b> SPRINT</span><span><b>F</b> FLASHLIGHT</span><span><b>&#96;</b> PAUSE</span></div>
        <div class="menu-version">BUILD 0.5.0 <i></i> PRE-ALPHA</div>
      </div>
    </div>
    <aside class="menu-intel">
      <div class="intel-top">INTERNAL SECURITY // 09</div>
      <div class="intel-mark">09</div>
      <div class="intel-rule"></div>
      <div class="intel-row"><span>FACILITY</span><strong>BLACKSITE-09</strong></div>
      <div class="intel-row"><span>POWER GRID</span><strong class="warn">UNSTABLE</strong></div>
      <div class="intel-row"><span>PERSONNEL</span><strong>1 ASSIGNED</strong></div>
      <div class="intel-bottom">“THANK YOU FOR<br>LETTING ME IN.”</div>
    </aside>
  </section>
  <section class="panel hidden" id="pausePanel">
    <div class="panel-card">
      <div class="pause-top"><span>BLACKSITE-09</span><span class="pause-live"><i></i> SYSTEMS ONLINE</span></div>
      <div class="pause-main"><div class="pause-kicker">CONTRACTOR TERMINAL // SESSION HOLD</div><h1>SHIFT<br><em>PAUSED</em></h1>
      <p class="intro">Your assignment is suspended. The facility is not.</p>
      <button class="primary" id="resumeButton"><span>RESUME SHIFT</span><b>↗</b></button></div>
      <div class="pause-bottom"><span>ETHAN COLE // MAINTENANCE</span><span>PRESS <b>&#96;</b> TO RETURN</span></div>
    </div>
  </section>
`;

const $ = (s) => document.querySelector(s);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d10);
scene.fog = new THREE.FogExp2(0x080d10, 0.052);
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.08, 90);
camera.position.set(0, 1.68, 8);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
root.prepend(renderer.domElement);
scene.add(camera);

scene.add(new THREE.HemisphereLight(0x9aa99e, 0x111814, 0.20));
const ambient = new THREE.AmbientLight(0x91a398, 0.105); scene.add(ambient);
// No free ambient player light: outside the flashlight beam, the facility stays genuinely dark.
const playerLamp = new THREE.PointLight(0xc2d4c8, 0.035, 3.5, 2); playerLamp.position.set(0, 2.15, 6); scene.add(playerLamp);
// Player-mounted flashlight: a focused beam with soft distance falloff.
const flashlight = new THREE.SpotLight(0xe0f0e8, 0, 27, Math.PI / 7.2, .48, 1.05);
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
  const variation=.88+Math.random()*.24;
  if(kind==='step'){
    const hard=Math.random()>.48;
    noiseBurst({duration:sprinting?.23:.18,volume:(sprinting?.105:.075)*variation,low:hard?55:95,high:hard?620:980,decay:hard?2.1:2.8});
    tone({freq:hard?72:108,end:hard?38:58,duration:.12,volume:.035,type:'triangle',filter:hard?155:240});
    noiseBurst({duration:.07,volume:.022,low:1100,high:3300,decay:3.4,delay:.025});
    if(sprinting)noiseBurst({duration:.13,volume:.027,low:35,high:180,decay:1.8,delay:.08});
    return;
  }
  if(kind==='torch'){
    noiseBurst({duration:.022,volume:.065,low:900,high:4200,decay:1.7});
    tone({freq:310,end:125,duration:.09,volume:.028,type:'square',filter:620,delay:.012});
    noiseBurst({duration:.09,volume:.03,low:120,high:520,decay:2.8,delay:.035});
    return;
  }
  if(kind==='pickup'){
    noiseBurst({duration:.055,volume:.052,low:500,high:2600,decay:2.1});
    noiseBurst({duration:.14,volume:.032,low:120,high:850,decay:2.5,delay:.045});
    tone({freq:420,end:235,duration:.1,volume:.024,type:'triangle',filter:900,delay:.02});
    return;
  }
  if(kind==='denied'){
    tone({freq:74,end:48,duration:.32,volume:.065,type:'sawtooth',filter:145});
    noiseBurst({duration:.25,volume:.045,low:45,high:240,decay:1.3,delay:.04});
    return;
  }
  if(kind==='power'){
    tone({freq:34,end:83,duration:1.45,volume:.085,type:'sawtooth',filter:190});
    noiseBurst({duration:1.2,volume:.075,low:32,high:540,decay:.5,delay:.08});
    tone({freq:190,end:62,duration:.72,volume:.04,type:'triangle',filter:360,delay:.8});
    noiseBurst({duration:.32,volume:.055,low:780,high:3600,decay:2.3,delay:1.25});
    return;
  }
  if(kind==='door'){
    noiseBurst({duration:1.5,volume:.11,low:28,high:190,decay:.42});
    tone({freq:39,end:24,duration:1.65,volume:.09,type:'sawtooth',filter:105,delay:.025});
    noiseBurst({duration:.8,volume:.075,low:160,high:1100,decay:.65,delay:.68});
    tone({freq:112,end:36,duration:.55,volume:.04,type:'triangle',filter:220,delay:1.28});
  }
}
const dustGeometry = new THREE.BufferGeometry();
const dustCount = 0;
const dustPositions = new Float32Array(dustCount * 3);
for(let i=0;i<dustCount;i++){dustPositions[i*3]=(Math.random()-.5)*12.8;dustPositions[i*3+1]=Math.random()*2.8+.15;dustPositions[i*3+2]=-41+Math.random()*50;}
dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
const dust = new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xaabdb4,size:.022,transparent:true,opacity:.28,depthWrite:false}));
scene.add(dust);

function makeSurfaceTexture(base, grout, seed=1){
  const c=document.createElement('canvas');c.width=512;c.height=512;const ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
  let n=seed;const rand=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};
  for(let i=0;i<6500;i++){const v=rand();ctx.fillStyle=v>.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.045)';const x=rand()*512,y=rand()*512,w=1+rand()*1.5;ctx.fillRect(x,y,w,w);}
  if(grout){ctx.strokeStyle=grout;ctx.lineWidth=1;for(let y=0;y<=512;y+=128){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();}for(let x=0;x<=512;x+=128){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,512);ctx.stroke();}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);return t;
}
const floorMap=makeSurfaceTexture('#343b38','rgba(13,20,18,.42)',18);floorMap.repeat.set(3.5,5.5);
const wallMap=makeSurfaceTexture('#59615b',null,42);wallMap.repeat.set(2.2,1.4);
const darkMap=makeSurfaceTexture('#202a27',null,91);darkMap.repeat.set(2,2);
const woodMap=makeSurfaceTexture('#514b3d','rgba(18,16,12,.28)',27);woodMap.repeat.set(2,1);
const mats = {
  floor: new THREE.MeshStandardMaterial({color:0x9aa09a,map:floorMap,roughness:.92}),
  wall: new THREE.MeshStandardMaterial({color:0xa0a59b,map:wallMap,roughness:.96}),
  dark: new THREE.MeshStandardMaterial({color:0x778079,map:darkMap,roughness:.92}),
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
function softBox(w,h,d,mat,x,y,z,r=.06){
  const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,h*.45,w*.45,d*.45)),mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
}
const lobbyLights=[];
function areaLight(x,y,z,color=0xb9d5c3,intensity=3.0){
  const light = new THREE.PointLight(color,intensity,25,1.35); light.position.set(x,y,z); light.userData.base=intensity;light.userData.phase=Math.random()*Math.PI*2;scene.add(light);lobbyLights.push(light);
  const fixture=box(.72,.08,.24,mats.dark,x,2.94,z);
  const glow=new THREE.Mesh(new THREE.BoxGeometry(.48,.022,.14),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9})); glow.position.set(x,2.89,z); scene.add(glow);light.userData.glow=glow;
  return light;
}
// Main abandoned reception lobby, opening into the original maintenance corridor.
function lobbyAreaLight(x,y,z,color=0xc8dfce,intensity=4.7){
  const light=new THREE.PointLight(color,intensity,32,1.25);light.position.set(x,y,z);light.userData.base=intensity;light.userData.phase=Math.random()*Math.PI*2;scene.add(light);lobbyLights.push(light);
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
for(const [x,z] of [[-4.5,5],[4.5,5],[0,0],[-4.5,-5],[4.5,-5]]){
  lobbyAreaLight(x,3.3,z,0xc5d8c9,(x===0&&z===0)?2.25:2.8);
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
const upholstery=new THREE.MeshStandardMaterial({color:0x414b45,roughness:.98});
const upholsteryLight=new THREE.MeshStandardMaterial({color:0x59645b,roughness:.97});
for(const x of [-5.1,4.9]){
  softBox(1.95,.22,.84,mats.dark,x,.48,2.5,.09);
  softBox(1.62,.2,.68,upholstery,x,.65,2.48,.09);
  softBox(1.82,.62,.2,upholsteryLight,x,.96,2.83,.09);
  for(const dx of [-.83,.83]){
    softBox(.22,.66,.78,upholstery,x+dx,.77,2.5,.09);
    for(const dz of [2.2,2.8])softBox(.065,.36,.065,mats.metal,x+dx*.8,.2,dz,.025);
  }
  softBox(.76,.12,.52,upholsteryLight,x-.42,.78,2.43,.07);
  softBox(.76,.12,.52,upholsteryLight,x+.42,.78,2.43,.07);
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
for(const [x,z,r] of [[-4.1,1.1,.3],[3.1,-4.4,-.4],[-.8,-5.5,.2],[5.5,5,-.2]]){
  const paper=new THREE.Mesh(new THREE.PlaneGeometry(.42,.3),new THREE.MeshStandardMaterial({color:0xaaa58e,roughness:1,side:THREE.DoubleSide}));
  paper.rotation.x=-Math.PI/2;paper.rotation.z=r;paper.position.set(x,.006,z);scene.add(paper);
}
// Additional architectural detail: wall sconces, floor joints, acoustic ceiling panels and an office entry frame.
const sconceGlow = new THREE.MeshStandardMaterial({color:0xb8d8c1,emissive:0x6b9d7a,emissiveIntensity:1.1,roughness:.4});
for(const side of [-1,1]){
  for(const z of [6.2,1.8,-3.2,-6.4]){
    box(.12,.62,.48,mats.dark,side*6.96,2.05,z);
    box(.035,.38,.25,sconceGlow,side*6.88,2.05,z);
  }
}
for(const x of [-5.35,-3.15])box(.12,2.35,.16,mats.trim,x,1.18,-7.45);
box(1.12,.12,.16,mats.trim,-4.25,2.34,-7.45);
const officeGlass=new THREE.Mesh(new THREE.PlaneGeometry(1.95,1.95),new THREE.MeshPhysicalMaterial({color:0x66817b,metalness:.12,roughness:.18,transmission:.28,transparent:true,opacity:.42,side:THREE.DoubleSide}));
officeGlass.position.set(-4.25,1.2,-7.42);scene.add(officeGlass);
for(const z of [-6.8,-5.8,-4.8])box(1.25,.035,.045,mats.trim,4.9,1.35,z);
for(let z=8;z>=-8;z-=2)box(13.6,.008,.012,mats.metal,0,-.008,z);
for(const x of [-5.8,-3.8,-1.8,.2,2.2,4.2,6.2])box(.012,.008,16,mats.metal,x,-.006,0);

// Reception office equipment: swivel chair, printer, desktop phone, dead plant and filing details.
const chairMetal=new THREE.MeshStandardMaterial({color:0x343d3b,metalness:.58,roughness:.48});
const chairFabric=new THREE.MeshStandardMaterial({color:0x343e3a,roughness:.98});
const officeChair=new THREE.Group();officeChair.position.set(-.15,0,1.0);scene.add(officeChair);
const chairStem=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,.52,12),chairMetal);chairStem.position.y=.3;officeChair.add(chairStem);
const chairBase=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.055,5),chairMetal);chairBase.position.y=.08;officeChair.add(chairBase);
for(let i=0;i<5;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.38,.035,.055),chairMetal);spoke.position.set(Math.cos(i*Math.PI*2/5)*.18,.075,Math.sin(i*Math.PI*2/5)*.18);spoke.rotation.y=i*Math.PI*2/5;officeChair.add(spoke);}
const chairSeat=new THREE.Mesh(new RoundedBoxGeometry(.62,.16,.58,4,.08),chairFabric);chairSeat.position.y=.62;officeChair.add(chairSeat);
const chairBack=new THREE.Mesh(new RoundedBoxGeometry(.58,.78,.14,4,.07),chairFabric);chairBack.position.set(0,1.03,-.22);chairBack.rotation.x=-.1;officeChair.add(chairBack);
const printer= new THREE.Group();printer.position.set(4.75,.52,-1.45);scene.add(printer);
const printerBody=new THREE.Mesh(new RoundedBoxGeometry(.72,.48,.62,3,.055),mats.dark);printerBody.position.y=.25;printer.add(printerBody);
const printerTop=new THREE.Mesh(new RoundedBoxGeometry(.66,.055,.55,3,.025),mats.metal);printerTop.position.set(0,.51,-.015);printer.add(printerTop);
const printerSlot=new THREE.Mesh(new THREE.BoxGeometry(.42,.025,.018),new THREE.MeshBasicMaterial({color:0x080d0c}));printerSlot.position.set(0,.34,.315);printer.add(printerSlot);
const phone= new THREE.Group();phone.position.set(-3.55,1.08,-.72);scene.add(phone);
const phoneBase=new THREE.Mesh(new RoundedBoxGeometry(.34,.08,.24,3,.035),chairMetal);phone.add(phoneBase);
const phoneHandset=new THREE.Mesh(new RoundedBoxGeometry(.3,.055,.075,3,.025),mats.dark);phoneHandset.position.set(0,.09,-.01);phoneHandset.rotation.z=.06;phone.add(phoneHandset);
for(let row=0;row<3;row++)for(let col=0;col<3;col++){const key=new THREE.Mesh(new THREE.BoxGeometry(.035,.012,.025),mats.trim);key.position.set(-.08+col*.08,.05,.055+row*.045);phone.add(key);}
// Corridor retains the existing route and gameplay beats beyond the lobby.
box(4,.18,36,mats.floor,0,-.1,-25,true);
box(4,.18,36,mats.dark,0,3.18,-25);
for(const x of [-2.08,2.08])box(.18,3.25,36,mats.wall,x,1.52,-25,true);
for(let z=-8;z>=-42;z-=4){
  box(4.15,.12,.14,mats.trim,0,2.98,z);
  box(.08,.22,3.8,mats.metal,-1.96,.16,z-1.9);
  box(.08,.22,3.8,mats.metal,1.96,.16,z-1.9);
}
for(const z of [-10,-16,-22,-28,-34,-40])areaLight(0,3,z,0x9fc7b3,z===-16?.18:.34);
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
// Collision volumes match the visible architecture and furniture. The player can no longer ghost through props.
const collisionRects=[
  {x:0,z:8.92,hx:7.1,hz:.16},                 // lobby rear wall
  {x:-7.02,z:0,hx:.16,hz:9.2},{x:7.02,z:0,hx:.16,hz:9.2},
  {x:-2.08,z:-25,hx:.15,hz:17.8},{x:2.08,z:-25,hx:.15,hz:17.8}, // corridor walls
  {x:-2.15,z:-7.9,hx:2.62,hz:.13},            // reception partition
  {x:-2.45,z:-.65,hx:1.92,hz:.59},            // reception desk
  {x:-5.1,z:2.5,hx:1.03,hz:.48},{x:4.9,z:2.5,hx:1.03,hz:.48}, // lobby benches
  {x:4.9,z:-2.8,hx:.53,hz:.43},               // side table
  {x:-.15,z:1,hx:.4,hz:.4},                    // office chair
  {x:4.75,z:-1.45,hx:.42,hz:.4},              // printer stand
  {x:1.62,z:-13.4,hx:.48,hz:.34},             // power console
  {x:0,z:-40.5,hx:1.05,hz:.16}                // security door
];
for(const x of [-6.25,6.22])for(let i=0;i<3;i++)collisionRects.push({x,z:-4.5+i*1.2,hx:.34,hz:.43});
function collidesAt(x,z){
  const r=.32;
  return collisionRects.some(o=>{const dx=Math.max(Math.abs(x-o.x)-o.hx,0),dz=Math.max(Math.abs(z-o.z)-o.hz,0);return dx*dx+dz*dz<r*r;});
}
function showToast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>el.classList.remove('show'),2600)}
function objective(msg){$('#objectiveText').textContent=msg}
function setPaused(v){paused=v;$('#pausePanel').classList.toggle('hidden',!v);if(v&&document.pointerLockElement)document.exitPointerLock();if(!v&&started)renderer.domElement.requestPointerLock?.()}
function begin(){initAudio();started=true;document.body.classList.add('game-active');$('#startPanel').classList.add('hidden');renderer.domElement.requestPointerLock?.();showToast('SHIFT STARTED // ETHAN COLE');}
$('#startButton').addEventListener('click',begin);
$('#resumeButton').addEventListener('click',()=>setPaused(false));
renderer.domElement.addEventListener('click',()=>{if(started&&!paused&&!locked)renderer.domElement.requestPointerLock?.()});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;if(started&&!locked&&!paused)showToast('CLICK THE SCENE TO REFOCUS');});
document.addEventListener('mousemove',e=>{if(!locked)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=THREE.MathUtils.clamp(pitch,-1.2,1.2)});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.code==='Backquote'&&started&&!ending){e.preventDefault();setPaused(!paused)}if(e.code==='KeyE'&&started&&!paused)interact();if(e.code==='KeyF'&&!e.repeat&&started&&!paused){if(!audioContext)initAudio();torchOn=!torchOn&&battery>0;flashlight.intensity=torchOn?82:0;$('#torchState').textContent='FLASHLIGHT // '+(torchOn?'ON':'OFF');sfx('torch');showToast(torchOn?'FLASHLIGHT ON':'FLASHLIGHT OFF')}});
document.addEventListener('keyup',e=>keys[e.code]=false);

function interact(){
  const p=camera.position;
  if(!hasCard&&card.visible&&p.distanceTo(card.position)<2.35){
    hasCard=true;card.visible=false;cardMark.visible=false;sfx('pickup');showToast('MAINTENANCE KEYCARD ACQUIRED');objective('Proceed through the lobby into the maintenance corridor.');return;
  }
  if(!powerOn&&Math.hypot(p.x-1.62,p.z+13.4)<2.1){
    if(!hasCard){sfx('denied');showToast('ACCESS DENIED // MAINTENANCE CARD REQUIRED');return}
    powerOn=true;sfx('power');consoleScreen.material=mats.screen;ambient.intensity=.16;playerLamp.intensity=.05;
    scene.fog.density=.043;doorLamp.material=new THREE.MeshBasicMaterial({color:0x6dbb91});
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
  const lobbyWidth=THREE.MathUtils.lerp(6.35,1.68,THREE.MathUtils.smoothstep(nz,-8.5,-10.5));
  let nx=THREE.MathUtils.clamp(camera.position.x+velocityX*dt,-lobbyWidth,lobbyWidth);
  if(!doorOpen&&nz<-39.05)nz=camera.position.z;
  // Resolve each axis separately so the player slides along walls instead of sticking or clipping through.
  if(collidesAt(nx,camera.position.z))nx=camera.position.x;
  if(collidesAt(nx,nz))nz=camera.position.z;
  camera.position.x=nx;camera.position.z=nz;
  if(nx===camera.position.x&&Math.abs(velocityX)>0.01)velocityX=0;
  if(nz===camera.position.z&&Math.abs(velocityZ)>0.01)velocityZ=0;
  const moving=Math.abs(velocityX)+Math.abs(velocityZ)>.25;
  if(moving){stepDistance+=Math.hypot(velocityX,velocityZ)*dt;if(stepDistance>(wantsSprint?1.55:1.35)){sfx('step',wantsSprint);stepDistance=0;}}else stepDistance=0;
  bobTime+=dt*(keys.ShiftLeft||keys.ShiftRight?11:8);
  const targetY=1.68+(moving?Math.sin(bobTime)*.045:0);
  camera.position.y=THREE.MathUtils.damp(camera.position.y,targetY,12,dt);
  smoothYaw=THREE.MathUtils.damp(smoothYaw,yaw,18,dt);
  smoothPitch=THREE.MathUtils.damp(smoothPitch,pitch,18,dt);
  camera.rotation.order='YXZ';camera.rotation.y=smoothYaw;camera.rotation.x=smoothPitch;
  camera.rotation.z=THREE.MathUtils.damp(camera.rotation.z,moving?-velocityX*.026:0,6,dt);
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
  if(!hasCard){card.position.y=1.095+Math.sin(t*2.2)*.018;card.rotation.z=-.04+Math.sin(t*1.7)*.008;cardMark.position.y=1.116+Math.sin(t*2.2)*.018;}
  mats.screen.emissiveIntensity=.9+Math.sin(t*4.4)*.12;
  for(const light of lobbyLights){
    const wave=(Math.sin(t*8.2+light.userData.phase)+Math.sin(t*3.1+light.userData.phase*2.3))*.5;
    const outage=Math.sin(t*1.17+light.userData.phase*3.1)>.91;
    const dip=outage?0.012:wave>.72?.045:wave<-.82?.16:.72;
    const shimmer=1+Math.sin(t*23+light.userData.phase)*.11;
    light.intensity=light.userData.base*dip*shimmer;
    if(light.userData.glow){light.userData.glow.material.opacity=outage?.015:.08+.45*dip;}
  }
  // Slow drifting dust adds depth without expensive particle simulation.
  const a=dust.geometry.attributes.position;
  for(let i=0;i<dustCount;i++){let y=a.array[i*3+1]+dt*.018;if(y>3)y=.15;a.array[i*3+1]=y;}
  a.needsUpdate=true;
  flashlight.intensity=torchOn?82:0;
}
function finish(){ending=true;paused=true;$('#pausePanel').classList.remove('hidden');$('#pausePanel .eyebrow').textContent='BLACKSITE-09 // FIRST SHIFT COMPLETE';$('#pausePanel h1').textContent='TRANSMISSION';$('#pausePanel .intro').textContent='The door opens. Somewhere beyond it, a speaker crackles to life. “Thank you for letting me in.” This is only the beginning.';$('#resumeButton').textContent='RETURN TO MENU';$('#resumeButton').onclick=()=>location.reload();showToast('SIGNAL DETECTED // SOURCE UNKNOWN')}
function tick(){
  requestAnimationFrame(tick);
  const dt=Math.min(clock.getDelta(),.04);
  if(started&&!paused){move(dt);updatePrompt();atmosphere(dt);if(doorOpen&&camera.position.z<-41&& !ending)finish()}
  renderer.render(scene,camera);
}
tick();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.5))});
