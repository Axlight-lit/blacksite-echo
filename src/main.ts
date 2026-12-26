import * as THREE from 'three';
import './style.css';

type GameState = 'menu' | 'playing' | 'paused' | 'complete';
const root = document.querySelector<HTMLDivElement>('#game');
if (!root) throw new Error('Game root missing.');

root.innerHTML = [
'<canvas id="world"></canvas><div class="film-grain"></div><div class="vignette"></div>',
'<header class="hud-head"><b>BLACKSITE <i>:</i> ECHO</b><span>BLACKSITE-09 / MAINTENANCE</span></header>',
'<section class="objective"><small>ACTIVE ASSIGNMENT <i></i></small><p id="objective">Exit the elevator and enter the maintenance corridor.</p></section>',
'<div class="crosshair"><i></i></div><div id="prompt" class="prompt"></div>',
'<footer class="hud-foot"><span>ETHAN COLE / CONTRACTOR</span><span id="torch">FLASHLIGHT <b>OFF</b></span><span id="battery">BATTERY: 100%</span></footer>',
'<section id="boot" class="overlay boot"><div class="boot-noise"></div><div class="boot-brand">BLACKSITE <i>:</i> ECHO <span>FACILITY 09</span></div><div class="boot-side"><b>09</b><span>SECURE NETWORK</span><span>LOCAL NODE / ACTIVE</span><span>CONTAINMENT / UNKNOWN</span></div><div class="boot-title"><small>BLACKSITE-09 // NIGHT SHIFT INITIALIZATION</small><h1>FACILITY<br><em>OVERRIDE</em></h1><div class="boot-progress"><i></i></div><p><span>RESTORING LOCAL SYSTEMS</span><b>PLEASE WAIT</b></p></div><div class="boot-footer"><span>AXLIGHT INDUSTRIES / RESEARCH DIVISION</span><span>BUILD 1.2.0</span></div></section>',
'<section id="menu" class="overlay menu hidden"><div class="menu-backdrop"></div><div class="menu-top">BLACKSITE <i>:</i> ECHO <span>BLACKSITE-09 / RESTRICTED FACILITY</span></div><div class="menu-content"><small>EMPLOYEE INDUCTION // NIGHT SHIFT</small><h2>SOME JOBS<br>AREN’T WORTH<br><em>THE MONEY.</em></h2><p>ETHAN COLE // MAINTENANCE CONTRACTOR<br>You took the night shift because you needed the money.<br>You should have read the incident report.</p><button id="begin">BEGIN SHIFT <b>→</b></button><div class="menu-controls">WASD MOVE　 /　 MOUSE LOOK　 /　 E INTERACT　 /　 SHIFT SPRINT　 /　 F FLASHLIGHT　 /　 ` PAUSE</div></div><div class="menu-warning"><span>FACILITY STATUS</span><b>CONTAINMENT UNVERIFIED</b></div><div class="menu-index">09 <i>:</i> 01</div></section>',
'<section id="pause" class="overlay pause hidden"><div class="pause-card"><small>BLACKSITE-09 // SESSION INTERRUPTED</small><h2>DON’T<br><em>WANDER.</em></h2><p>There are things in this facility that respond when they hear you.</p><button id="resume">RETURN TO SHIFT <b>→</b></button><span>PRESS ` TO RESUME</span></div></section>',
'<section id="complete" class="overlay complete hidden"><div class="complete-card"><small>SECURITY OVERRIDE ACCEPTED</small><h2>SECTOR B<br><em>UNSEALED.</em></h2><p>The corridor beyond the door is not on your maintenance map.</p><button id="continue">PROCEED <b>→</b></button></div></section>',
'<div id="toast" class="toast"></div>'
].join('');

const $ = <T extends HTMLElement>(q:string):T => {
 const el=root!.querySelector<T>(q); if(!el) throw new Error('Missing UI: '+q); return el;
};
const boot=$('#boot'), menu=$('#menu'), pause=$('#pause'), complete=$('#complete');
const objective=$('#objective'), prompt=$('#prompt'), toast=$('#toast');

const scene=new THREE.Scene();
scene.background=new THREE.Color('#070b0b');
scene.fog=new THREE.FogExp2('#0b100f',0.017);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.08,100);
camera.position.set(0,1.68,25.15);
const renderer=new THREE.WebGLRenderer({canvas:$('#world') as HTMLCanvasElement,antialias:false,powerPreference:'high-performance'});
const deviceMemory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory ?? 4;
const lowPower=deviceMemory<=4 || (navigator.hardwareConcurrency||4)<=4;
const pixelRatio=Math.min(devicePixelRatio||1,lowPower?1:1.25);
renderer.setPixelRatio(pixelRatio); renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.28;
renderer.shadowMap.enabled=!lowPower; renderer.shadowMap.type=THREE.PCFSoftShadowMap;

const mat={
 floor:new THREE.MeshStandardMaterial({color:'#303936',roughness:.88,metalness:.12}),
 wall:new THREE.MeshStandardMaterial({color:'#252d2b',roughness:.93}),
 wall2:new THREE.MeshStandardMaterial({color:'#414946',roughness:.88}),
 metal:new THREE.MeshStandardMaterial({color:'#3b4542',roughness:.42,metalness:.72}),
 dark:new THREE.MeshStandardMaterial({color:'#080d0d',roughness:.48,metalness:.55}),
 rust:new THREE.MeshStandardMaterial({color:'#50372b',roughness:.9,metalness:.16}),
 rubber:new THREE.MeshStandardMaterial({color:'#090d0c',roughness:.98}),
 red:new THREE.MeshStandardMaterial({color:'#84372f',emissive:'#6a211a',emissiveIntensity:.8}),
 amber:new THREE.MeshStandardMaterial({color:'#c28b48',emissive:'#a65a1a',emissiveIntensity:1.5}),
 white:new THREE.MeshStandardMaterial({color:'#d7e0d8',emissive:'#d7e0d8',emissiveIntensity:1.45}),
 glass:new THREE.MeshPhysicalMaterial({color:'#40564e',roughness:.2,metalness:.25,transparent:true,opacity:.22}),
 card:new THREE.MeshStandardMaterial({color:'#c6c7b5',roughness:.48,metalness:.18})
};
function surfaceTexture(base:string,seed:number,repeatX:number,repeatY:number):THREE.CanvasTexture{
 const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d')!;
 g.fillStyle=base;g.fillRect(0,0,256,256);
 let n=seed;const rand=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};
 for(let i=0;i<5200;i++){const v=rand()>.5?18:0;g.fillStyle='rgba('+v+','+(v+2)+','+(v+1)+','+(0.04+rand()*.17)+')';const x=rand()*256,y=rand()*256,r=1+rand()*5;g.fillRect(x,y,r,r);}
 for(let i=0;i<22;i++){g.strokeStyle='rgba(12,16,14,.17)';g.lineWidth=1+rand()*2;g.beginPath();let x=rand()*256,y=rand()*256;g.moveTo(x,y);for(let j=0;j<5;j++){x+=rand()*22-11;y+=rand()*22-11;g.lineTo(x,y);}g.stroke();}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
mat.floor.map=surfaceTexture('#424943',11,5,24);mat.floor.color.set('#b9beb3');mat.floor.needsUpdate=true;
mat.wall.map=surfaceTexture('#3b423d',23,4,18);mat.wall.color.set('#b6b9af');mat.wall.needsUpdate=true;
mat.wall2.map=surfaceTexture('#50564e',37,3,5);mat.wall2.color.set('#b9b8a9');mat.wall2.needsUpdate=true;
mat.metal.map=surfaceTexture('#39413d',51,3,3);mat.metal.color.set('#b3b5aa');mat.metal.needsUpdate=true;
mat.rust.map=surfaceTexture('#503b30',71,2,4);mat.rust.color.set('#b6a18b');mat.rust.needsUpdate=true;
const world=new THREE.Group(); scene.add(world);
const colliders:THREE.Box3[]=[];
function box(parent:THREE.Object3D,name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,cast=false):THREE.Mesh{
 const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.name=name;o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o;
}
function cylinder(parent:THREE.Object3D,name:string,x:number,y:number,z:number,r:number,len:number,m:THREE.Material,axis:'x'|'y'|'z'='x'):THREE.Mesh{
 const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,10),m);o.name=name;o.rotation[axis==='x'?'z':axis==='z'?'x':'y']=axis==='y'?0:Math.PI/2;o.position.set(x,y,z);parent.add(o);return o;
}
function collider(x:number,z:number,w:number,d:number):void{
 colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,2.1,z+d/2)));
}
scene.add(new THREE.HemisphereLight(0xaab9ae,0x252a27,.72));
const ambient=new THREE.AmbientLight(0x9aa99e,.38);scene.add(ambient);
const ceilingLightPositions=[-12,-3,6,15,24,33];
const practicals:THREE.PointLight[]=[];
function practical(x:number,y:number,z:number,color:number,intensity:number,distance:number):THREE.PointLight{
 const l=new THREE.PointLight(color,intensity,distance,2);l.position.set(x,y,z);scene.add(l);practicals.push(l);return l;
}
function createCorridor():THREE.Group{
 // Long, narrow service corridor: no reception furniture, no open atrium.
 box(world,'concrete floor',0,-.2,0,13,.4,62,mat.floor);
 box(world,'ceiling slab',0,5.8,0,13,.45,62,mat.wall);
 box(world,'left concrete wall',-6.55,2.8,0,.55,5.6,62,mat.wall);
 box(world,'right concrete wall',6.55,2.8,0,.55,5.6,62,mat.wall);
 // Recessed wall bays, service doors and exposed structural ribs.
 for(const z of [-25,-15,-5,5,15,25]){
  for(const x of [-6.17,6.17]){
   box(world,'wall structural rib',x,2.8,z,.18,5.5,.28,mat.metal);
   box(world,'wall cable trunk',x*.97,4.85,z,.16,.22,7.5,mat.dark);
  }
 }
 // Cable trays and thick utility pipes follow the corridor axis.
 for(const x of [-2.9,-2.25,2.25,2.9]){
  cylinder(world,'overhead utility pipe',x,5.23,0,.105,60,mat.metal,'z');
  cylinder(world,'overhead insulated pipe',x+(x<0?-.28:.28),5.04,0,.07,60,mat.rubber,'z');
 }
 for(const x of [-5.7,5.7]){
  box(world,'upper cable tray',x,5.35,0,.28,.18,60,mat.dark);
  for(const z of [-26,-16,-6,4,14,24])box(world,'cable tray hanger',x,5.48,z,.08,.38,.08,mat.metal);
 }
 // Floor drainage channel, grated service plates and warning paint.
 box(world,'drainage channel',0,.012,0,.28,.035,59,mat.dark);
 for(let z=-27;z<=27;z+=3){
  box(world,'floor service plate',0,.014,z,2.2,.025,.9,mat.wall2);
  box(world,'plate seam',0,.03,z-.43,2.15,.012,.025,mat.metal);
 }
 for(const side of [-1,1]){
  for(let z=-25;z<=25;z+=10){
   box(world,'yellow floor hazard stripe',side*5.55,.015,z,.08,.018,4.2,mat.amber);
  }
 }
 // The entry end has a heavy blast shutter and an inset service access.
 box(world,'entry shutter frame',0,3,29.7,8,5.8,.55,mat.dark,true);
 box(world,'entry shutter',0,2.7,29.35,7.4,5.1,.25,mat.metal,true);
 for(let y=.45;y<5;y+=.55)box(world,'shutter horizontal rib',0,y,29.18,7.1,.055,.06,mat.dark);
 // Recessed side doors make the corridor feel like part of a working complex.
 for(const side of [-1,1]){
  for(const z of [-18,0,18]){
   box(world,'sealed side door',side*6.2,2.3,z, .16,4.3,2.4,mat.dark);
   box(world,'side door frame',side*6.08,2.3,z, .16,4.65,2.72,mat.metal);
   box(world,'door access strip',side*5.98,2.5,z+1.05,.045,.48,.1,mat.red);
  }
 }
 // Red emergency fixtures, broken white lamps and sparse pools of light.
 for(let i=0;i<ceilingLightPositions.length;i++){
  const z=ceilingLightPositions[i];
  box(world,'lamp housing',0,5.48,z,2.5,.18,.55,mat.dark);
  box(world,'lamp diffuser',0,5.37,z,1.9,.035,.22,i===1||i===4?mat.red:mat.white);
  if(i===1||i===4){
   const l=practical(0,4.9,z,0xc12b20,.35,7);l.userData.flicker=true;
  }else practical(0,4.95,z,0xd5e1d8,8.5,15);
 }
 for(const z of [-22,-2,18]){
  box(world,'emergency beacon housing',-5.95,4.8,z,.2,.55,.35,mat.dark);
  box(world,'emergency beacon lens',-5.82,4.8,z,.08,.3,.23,mat.red);
  const l=practical(-5.45,4.7,z,0xb51e16,.22,4);l.userData.flicker=true;
 }
 // One observation window at the far end, with an indistinct shape behind it.
 box(world,'observation window frame',0,2.75,-27.6,4.6,3.3,.25,mat.dark);
 box(world,'observation glass',0,2.75,-27.42,4.15,2.9,.045,mat.glass);
 const silhouette=new THREE.Group();silhouette.position.set(.55,0,-27.15);world.add(silhouette);
 const shadowMat=new THREE.MeshBasicMaterial({color:0x030505});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,1.65,4,7),shadowMat);torso.position.set(0,2.15,0);silhouette.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.29,8,7),shadowMat);head.position.set(.08,3.25,.02);silhouette.add(head);
 silhouette.scale.set(.78,1.15,.55);
 // The player begins inside a battered service elevator, facing the corridor.
 const lift=new THREE.Group();lift.position.set(0,0,26.2);world.add(lift);
 box(lift,'lift rear wall',0,2.8,2.45,5.8,5.6,.28,mat.wall2,true);
 box(lift,'lift left wall',-2.85,2.8,0,.25,5.6,5.1,mat.metal);
 box(lift,'lift right wall',2.85,2.8,0,.25,5.6,5.1,mat.metal);
 box(lift,'lift ceiling',0,5.55,0,5.7,.22,5.1,mat.dark);
 box(lift,'lift floor',0,.02,0,5.7,.18,5.1,mat.metal);
 for(let x=-2.3;x<=2.3;x+=.46)box(lift,'lift wall seam',x,2.8,2.28,.025,5.1,.025,mat.rust);
 box(lift,'lift handrail',0,1.18,2.12,4.4,.08,.1,mat.rust);
 box(lift,'lift threshold',0,.13,-2.5,2.9,.22,.55,mat.metal);
 for(const side of [-1,1]){
  box(lift,'lift door frame',side*1.42,2.65,-2.42,.2,5.25,.28,mat.rust);
  const leaf=box(lift,'lift door leaf',side*.67,2.62,-2.37,1.3,5.1,.14,mat.metal);leaf.userData.side=side;
  box(lift,'lift door seam',side*.67,2.62,-2.27,.025,4.9,.02,mat.dark);
 }
 box(lift,'lift control panel',2.58,2.35,-1.2,.12,1.25,.48,mat.dark);
 for(let y=1.95;y<2.85;y+=.22)box(lift,'lift control button',2.5,y,-1.1,.04,.09,.1,mat.amber);
 practical(0,5.05,26.2,0xcbd5c6,2.6,7);
 // A trolley and wall-mounted tool locker provide the card pickup location.
 const cart=new THREE.Group();cart.position.set(-3.75,0,5.3);world.add(cart);
 box(cart,'maintenance trolley lower shelf',0,.35,0,1.45,.12,.82,mat.metal,true);
 box(cart,'maintenance trolley upper tray',0,.95,0,1.45,.1,.82,mat.rust,true);
 for(const x of [-.58,.58])for(const z of [-.29,.29]){
  cylinder(cart,'trolley legs',x,.53,z,.045,.58,mat.metal,'y');
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.12,.035,6,12),mat.rubber);wheel.position.set(x,.14,z);wheel.rotation.y=Math.PI/2;cart.add(wheel);
 }
 const toolbox=box(cart,'toolbox',0,1.22,-.05,.7,.42,.48,mat.dark,true);
 box(cart,'toolbox lid',0,1.44,-.05,.73,.06,.5,mat.metal);
 const cardGroup=new THREE.Group();cardGroup.position.set(.16,1.51,.05);cart.add(cardGroup);
 box(cardGroup,'maintenance access card',0,0,0,.78,.018,.48,mat.card,true);
 box(cardGroup,'card stripe',-.2,.012,0,.14,.006,.4,mat.dark);
 // The cart is decorative and does not block the approach to the card.
 // Service lockers and a damaged wall monitor.
 box(world,'maintenance locker',-5.65,1.45,8.5,.72,2.8,1.4,mat.dark,true);
 box(world,'locker door',-5.24,1.45,8.5,.045,2.58,1.18,mat.metal);
 box(world,'locker handle',-5.17,1.45,8.2,.06,.34,.08,mat.rust);
 const monitorMat=new THREE.ShaderMaterial({
  uniforms:{time:{value:0},tint:{value:new THREE.Color('#7da38b')}},
  vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform float time; uniform vec3 tint; varying vec2 vUv; void main(){float scan=0.82+0.18*sin(vUv.y*180.0+time*5.0);float noise=fract(sin(dot(vUv*vec2(91.7,173.3),vec2(12.9898,78.233)))*43758.5453);float flick=step(0.992,fract(time*0.37));vec3 c=tint*(scan*(0.65+noise*0.12))*(1.0-flick*0.55);gl_FragColor=vec4(c,1.0);}'
 });
 const monitor=box(world,'maintenance monitor',-5.8,3.15,4.2,.09,1.3,1.8,mat.dark);
 const screen=box(world,'monitor screen',-5.74,3.15,4.2,.025,1.12,1.6,monitorMat);
 screen.rotation.y=Math.PI/2;
 // Small pipes, valves and vent grilles add readable industrial detail.
 for(const z of [-12,8,28]){
  cylinder(world,'wall hydraulic pipe',-5.95,2.5,z,.11,4.4,mat.rust,'y');
  const valve=new THREE.Mesh(new THREE.TorusGeometry(.22,.035,6,12),mat.metal);valve.position.set(-5.68,2.5,z);valve.rotation.y=Math.PI/2;world.add(valve);
  box(world,'vent grille',5.95,3.5,z,.08,1.2,1.8,mat.dark);
  for(let y=3.05;y<=3.95;y+=.15)box(world,'vent slat',5.88,y,z,.05,.035,1.6,mat.metal);
 }
 // Blast door at the far end of the service corridor.
 const gate=new THREE.Group();gate.position.set(0,0,-30.2);world.add(gate);
 box(gate,'blast door surround',0,2.8,0,7.4,5.6,.7,mat.dark,true);
 box(gate,'blast door inner frame',0,2.8,.4,6.8,5.1,.18,mat.metal);
 const left=new THREE.Group(),right=new THREE.Group();left.position.set(-1.65,0,.58);right.position.set(1.65,0,.58);gate.add(left,right);
 box(left,'left blast leaf',0,2.5,0,3.25,5,.4,mat.wall2,true);
 box(right,'right blast leaf',0,2.5,0,3.25,5,.4,mat.wall2,true);
 for(const [g,sign] of [[left,-1],[right,1]] as const){
  box(g,'door armored inset',0,2.5,.22,2.65,4.5,.05,mat.dark);
  for(let y=.5;y<4.7;y+=.55)box(g,'door reinforcement rib',sign*1.15,y,.27,.07,.08,.08,mat.metal);
  box(g,'door hazard band',0,.38,.3,2.6,.1,.04,mat.amber);
 }
 const terminal=new THREE.Group();terminal.position.set(4.9,1.2,-28.9);world.add(terminal);
 box(terminal,'security terminal housing',0,.7,0,.7,1.4,.3,mat.dark,true);
 box(terminal,'security terminal screen',0,.9,.18,.5,.58,.035,mat.red);
 box(terminal,'terminal lower key strip',0,.38,.19,.36,.08,.03,mat.metal);
 practical(4.9,2.1,-28.2,0xa12b20,1.4,4);
 return gate;
}
const gate=createCorridor();
const leftLeaf=gate.children[2] as THREE.Group;
const rightLeaf=gate.children[3] as THREE.Group;
collider(-3.75,5.3,1.45,.9);collider(-5.65,8.5,.85,1.5);
const cardMesh=world.getObjectByName('maintenance access card') as THREE.Mesh;
const cardGroup=cardMesh.parent!;

const player={position:new THREE.Vector3(0,1.68,25.15),yaw:0,pitch:0,stamina:100};
camera.position.copy(player.position);
const pressed=new Set<string>();
let state:GameState='menu',hasCard=false,doorOpen=false,doorProgress=0,liftProgress=0,torch=false,battery=100,lastFrame=performance.now(),toastTimer=0;
const flashlight=new THREE.SpotLight(0xf0f6ee,0,28,Math.PI/5,.62,1.15);
scene.add(flashlight,flashlight.target);
const flashlightFill=new THREE.PointLight(0xdce9df,0,7,1.8);scene.add(flashlightFill);
const flashDirection=new THREE.Vector3();

const sounds={
 ambience:'https://heygen-product.s3-accelerate.amazonaws.com/gen_os/sfx/f36cf186798d8d4c.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20261226T100044Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=f4729a8b1a560711044ed2dd59f865967a9923d997122891264c1bef1cfdadab',
 door:'https://heygen-product.s3-accelerate.amazonaws.com/gen_os/sfx/cb87077cb49ffe34.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20261226T100105Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=fdcc85689b3dc91e42657647b84bab2ffd8b5f75505248aefa48b470458e07d5',
 thud:'https://heygen-product.s3-accelerate.amazonaws.com/gen_os/sfx/8d4ae3b6d7018833.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20261226T100105Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=dbbec6a3727f220a4ca2cd58d1b5e2fd2650523957905e952e7c5d081139101a',
 walk:'https://heygen-product.s3-accelerate.amazonaws.com/gen_os/sfx/723e684e250440eb.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fs3%2Faws4_request&X-Amz-Date=20261226T100949Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=056b2504d6e89fb5e65fa5f37158fbc5c3a68a46e5b24b154540d0f170bf3948',
 run:'https://heygen-product.s3-accelerate.amazonaws.com/gen_os/sfx/8d4ae3b6d7018833.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fs3%2Faws4_request&X-Amz-Date=20261226T100949Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=2c1939509c97fe7403329798cda0102b723c26585af9a8ea839f0b8147e26498'
};
const audio=new Map<string,HTMLAudioElement>();
function playSound(name:keyof typeof sounds,volume:number,loop=false):void{
 try{
  let a=audio.get(name);
  if(!a){a=new Audio(sounds[name]);a.preload='auto';audio.set(name,a);}
  a.volume=volume;a.loop=loop;
  if(a.paused){a.currentTime=0;void a.play().catch(()=>{});}
 }catch{/* Sound never blocks gameplay. */}
}
let audioStarted=false;
const walkAudio=new Audio(sounds.walk);walkAudio.preload='auto';walkAudio.loop=true;walkAudio.volume=.24;
const runAudio=[new Audio(sounds.run),new Audio(sounds.run)];runAudio.forEach(a=>{a.preload='auto';a.volume=.28;});
let runAudioIndex=0,footstepClock=0,footstepMode:'none'|'walk'|'run'='none';
function stopFootsteps():void{walkAudio.pause();runAudio.forEach(a=>a.pause());footstepMode='none';footstepClock=0;}
function updateFootsteps(moving:boolean,sprinting:boolean,dt:number):void{
 const mode=(!moving||state!=='playing')?'none':sprinting?'run':'walk';
 if(mode!==footstepMode){walkAudio.pause();runAudio.forEach(a=>a.pause());footstepMode=mode;footstepClock=0;
  if(mode==='walk'){walkAudio.currentTime=0;void walkAudio.play().catch(()=>{});}
 }
 if(mode==='run'){
  footstepClock-=dt;
  if(footstepClock<=0){const a=runAudio[runAudioIndex++%runAudio.length];a.currentTime=0;a.playbackRate=1.08+Math.random()*.08;void a.play().catch(()=>{});footstepClock=.39;}
 }
}
function startAudio():void{
 if(audioStarted)return;audioStarted=true;
 playSound('ambience',.16,true);
}
function showToast(s:string):void{
 toast.textContent=s;toast.classList.add('visible');window.clearTimeout(toastTimer);
 toastTimer=window.setTimeout(()=>toast.classList.remove('visible'),2300);
}
function unlockAudio():void{startAudio();}
function setState(next:GameState):void{
 state=next;
 pause.classList.toggle('hidden',next!=='paused');
 complete.classList.toggle('hidden',next!=='complete');
 menu.classList.toggle('hidden',next!=='menu');
}
function startGame():void{
 setState('playing');unlockAudio();showToast('NIGHT SHIFT STARTED // KEEP YOUR RADIO CLOSE');
 renderer.domElement.focus();
 try{const p=(renderer.domElement as HTMLCanvasElement & {requestPointerLock?:()=>void}).requestPointerLock?.();if(p&&'catch'in p)(p as Promise<void>).catch(()=>{});}catch{/* Keyboard remains fully usable without pointer lock. */}
}
function pauseGame():void{if(state!=='playing')return;stopFootsteps();setState('paused');document.exitPointerLock?.();}
function resumeGame():void{if(state!=='paused')return;setState('playing');renderer.domElement.focus();try{renderer.domElement.requestPointerLock?.();}catch{/* no pointer lock needed */}}
$('#begin').addEventListener('click',startGame);
$('#resume').addEventListener('click',resumeGame);
$('#continue').addEventListener('click',()=>{setState('playing');showToast('RESEARCH SECTOR B // RADIO SIGNAL LOST');});
renderer.domElement.addEventListener('click',()=>{if(state==='playing'&&!document.pointerLockElement){try{renderer.domElement.requestPointerLock?.();}catch{/* optional */}}});
document.addEventListener('pointerlockchange',()=>{/* Pointer lock is optional: never pause the game because a browser refuses it. */});
function normalizeKey(e:KeyboardEvent):string{
 if(e.code.startsWith('Key'))return e.code;
 if(e.code.startsWith('Shift'))return e.code;
 return e.code||e.key;
}
window.addEventListener('keydown',(e)=>{
 const k=normalizeKey(e);
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();
 pressed.add(k);
 if(e.repeat)return;
 if(k==='Backquote'){if(state==='playing')pauseGame();else if(state==='paused')resumeGame();return;}
 if(state!=='playing')return;
 if(k==='KeyF'){torch=!torch;$('#torch').innerHTML='FLASHLIGHT <b>'+(torch?'ON':'OFF')+'</b>';showToast(torch?'FLASHLIGHT ON':'FLASHLIGHT OFF');}
 if(k==='KeyE')interact();
});
window.addEventListener('keyup',(e)=>pressed.delete(normalizeKey(e)));
window.addEventListener('blur',()=>{pressed.clear();stopFootsteps();});
document.addEventListener('mousemove',(e)=>{
 if(state!=='playing')return;
 // Works with pointer lock and with an ordinary Bluetooth mouse when pointer lock is unsupported.
 const locked=document.pointerLockElement===renderer.domElement;
 if(locked || e.target===renderer.domElement || !('movementX'in e)){
  const dx=locked?e.movementX:(e.movementX||0);
  const dy=locked?e.movementY:(e.movementY||0);
  player.yaw-=dx*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch-dy*.0018,-1.2,1.2);
 }
});
function blocked(x:number,z:number):boolean{
 const p=new THREE.Box3(new THREE.Vector3(x-.3,.1,z-.3),new THREE.Vector3(x+.3,1.9,z+.3));
 for(const c of colliders)if(p.intersectsBox(c))return true;
 if(x < -5.95 || x > 5.95 || z > 28.8)return true;
 if(z < -30.5 && !(doorOpen&&doorProgress>.96))return true;
 if(!doorOpen&&z<-29.2&&Math.abs(x)<3.25)return true;
 return false;
}
const cardPosition=new THREE.Vector3(-3.59,1.51,5.35);
const terminalPosition=new THREE.Vector3(4.9,1.9,-28.9);
function interact():void{
 if(!hasCard && player.position.distanceTo(cardPosition)<2.5){
  hasCard=true;cardGroup.visible=false;
  objective.textContent='Reach the security terminal at the far end of the corridor.';
  showToast('MAINTENANCE ACCESS CARD ACQUIRED');playSound('door',.25);return;
 }
 if(player.position.distanceTo(terminalPosition)<2.8){
  if(!hasCard){showToast('ACCESS DENIED // MAINTENANCE CARD REQUIRED');return;}
  if(!doorOpen){doorOpen=true;objective.textContent='The blast door is opening. Proceed into Research Sector B.';showToast('CONTAINMENT DOOR RELEASED');playSound('door',.65);return;}
 }
 showToast('NOTHING WITHIN REACH');
}
function updatePlayer(dt:number):void{
 const f=Number(pressed.has('KeyW')||pressed.has('ArrowUp'))-Number(pressed.has('KeyS')||pressed.has('ArrowDown'));
 const s=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'));
 const moving=f!==0||s!==0,sprint=(pressed.has('ShiftLeft')||pressed.has('ShiftRight'))&&player.stamina>0;
 if(sprint&&moving)player.stamina=Math.max(0,player.stamina-dt*26);else player.stamina=Math.min(100,player.stamina+dt*17);
 const speed=sprint?5.8:3.8;
 const dir=new THREE.Vector3(s,0,-f);if(dir.lengthSq()>0)dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw);
 const nx=player.position.x+dir.x*speed*dt,nz=player.position.z+dir.z*speed*dt;
 if(!blocked(nx,player.position.z))player.position.x=nx;
 if(!blocked(player.position.x,nz))player.position.z=nz;
 camera.position.copy(player.position);camera.rotation.order='YXZ';camera.rotation.set(player.pitch,player.yaw,0);camera.updateMatrixWorld();
 camera.getWorldPosition(flashlight.position);camera.getWorldDirection(flashDirection);
 flashlight.target.position.copy(flashlight.position).addScaledVector(flashDirection,16);
 flashlightFill.position.copy(flashlight.position).addScaledVector(flashDirection,1.1);
 if(torch){battery=Math.max(0,battery-dt*.22);flashlight.intensity=battery>0?320:0;flashlightFill.intensity=battery>0?5.5:0;if(battery<=0){torch=false;$('#torch').innerHTML='FLASHLIGHT <b>OFF</b>';showToast('FLASHLIGHT BATTERY DEPLETED');}}
 else{flashlight.intensity=0;flashlightFill.intensity=0;}
 updateFootsteps(moving,sprint&&moving,dt);
 $('#battery').textContent='BATTERY: '+Math.round(battery)+'%';
}
function updateDoor(dt:number):void{
 doorProgress=THREE.MathUtils.damp(doorProgress,doorOpen?1:0,1.5,dt);
 leftLeaf.position.x=-1.65-doorProgress*3.2;rightLeaf.position.x=1.65+doorProgress*3.2;
 if(doorOpen&&doorProgress>.96&&player.position.z<-31.8&&state==='playing'){
  setState('complete');document.exitPointerLock?.();
 }
}
function updatePrompt():void{
 if(!hasCard&&player.position.distanceTo(cardPosition)<2.5){prompt.textContent='[ E ]  PICK UP MAINTENANCE CARD';prompt.classList.add('visible');return;}
 if(player.position.distanceTo(terminalPosition)<2.8){prompt.textContent=hasCard?'[ E ]  UNLOCK BLAST DOOR':'[ E ]  ACCESS DENIED';prompt.classList.add('visible');return;}
 prompt.classList.remove('visible');
}
function animate(now:number):void{
 requestAnimationFrame(animate);
 const dt=Math.min((now-lastFrame)/1000,.04);lastFrame=now;
 if(state==='playing'){updatePlayer(dt);updateDoor(dt);updatePrompt();liftProgress=THREE.MathUtils.damp(liftProgress,1,1.25,dt);world.traverse(o=>{if(o.name==='lift door leaf'){const side=o.userData.side as number;o.position.x=side*(.67+liftProgress*1.28);}});if(player.position.z<21&&objective.textContent?.startsWith('Exit the elevator'))objective.textContent='Find the maintenance access card.';}
 const t=now*.001;
 monitorTime(t);
 for(let i=0;i<practicals.length;i++){
  const l=practicals[i];if(l.userData.flicker){const pulse=Math.sin(t*8+i*17)*.12;const skip=Math.sin(t*2.1+i*9)>.985?0.18:1;l.intensity=(i%2?.28:.22)*(1+pulse)*skip;}
 }
 renderer.render(scene,camera);
}
const monitorMaterial= (world.getObjectByName('monitor screen') as THREE.Mesh).material as THREE.ShaderMaterial;
function monitorTime(t:number):void{monitorMaterial.uniforms.time.value=t;}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(pixelRatio);renderer.setSize(innerWidth,innerHeight);});
$('#battery').textContent='BATTERY: 100%';
requestAnimationFrame(()=>{boot.classList.add('boot-out');window.setTimeout(()=>{boot.classList.add('hidden');menu.classList.remove('hidden');},1650);});
requestAnimationFrame(animate);
