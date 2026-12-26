import * as THREE from 'three';
import './style.css';

type GameState = 'menu' | 'playing' | 'paused' | 'complete';
const mount = document.querySelector<HTMLDivElement>('#game');
if (!mount) throw new Error('Missing game mount.');

mount.innerHTML = `
  <canvas id="world" aria-label="BLACKSITE-09 research facility"></canvas>
  <div class="grain"></div>
  <header class="hud-head"><div class="wordmark">BLACKSITE <i>:</i> ECHO</div><div class="facility-tag">BLACKSITE-09 <span> / </span> MAINTENANCE DIVISION</div></header>
  <section class="objective"><div class="micro">CURRENT ASSIGNMENT <b></b></div><p id="objective">Retrieve your maintenance access card from reception.</p></section>
  <div class="reticle"><i></i></div><div id="prompt" class="interaction"></div>
  <footer class="hud-foot"><span>ETHAN COLE <i>—</i> CONTRACTOR</span><span id="torch">FLASHLIGHT <b>OFF</b></span><span id="battery">BATTERY 100%</span></footer>
  <section class="screen boot" id="boot"><div class="boot-mark">B<span>:</span>E</div><div class="boot-copy"><span>BLACKSITE-09 // SECURE CONNECTION</span><strong>FACILITY<br><em>INITIALIZATION</em></strong><i>RENDER SYSTEMS ONLINE</i></div><div class="boot-line"><i></i></div><small>INTERNAL RESEARCH DIVISION <b>BUILD 1.0.0</b></small></section>
  <section class="screen menu" id="menu"><div class="menu-grids"></div><div class="menu-brand">BLACKSITE<span>:</span>ECHO</div><div class="menu-side">RESEARCH FACILITY <b>09</b><i>SECURITY STATUS: RESTRICTED</i></div><div class="menu-main"><div class="eyebrow"><i></i> A FIRST-PERSON PSYCHOLOGICAL HORROR EXPERIENCE</div><h1>SOME JOBS<br>AREN'T WORTH<br><em>THE MONEY.</em></h1><p>An ordinary maintenance shift at an isolated research facility.<br>Nothing about this place is ordinary.</p><button id="begin">BEGIN SHIFT <b>→</b></button><div class="menu-note">ETHAN COLE <span> / </span> CONTRACTOR INDUCTION <span> / </span> NIGHT SHIFT</div></div><div class="menu-bottom"><span>W A S D <i>MOVE</i></span><span>MOUSE <i>LOOK</i></span><span>E <i>INTERACT</i></span><span>SHIFT <i>SPRINT</i></span><span>F <i>FLASHLIGHT</i></span><span>ESC <i>PAUSE</i></span></div></section>
  <section class="screen pause hidden" id="pause"><div class="pause-card"><div class="eyebrow">BLACKSITE-09 <span>// SESSION SUSPENDED</span></div><h2>SHIFT<br><em>ON HOLD.</em></h2><p>The facility remains active.</p><button id="resume">RESUME SHIFT <b>→</b></button><small>ESC TO RETURN TO YOUR ASSIGNMENT</small></div></section>
  <section class="screen complete hidden" id="complete"><div class="complete-card"><span>ACCESS GRANTED // SECTOR B</span><h2>THE NEXT<br>DOOR IS OPEN.</h2><p>The maintenance lift is waiting beyond security.</p><button id="continue">CONTINUE <b>→</b></button></div></section>
  <div class="toast" id="toast"></div>
`;

const $ = <T extends HTMLElement>(selector: string) => {
  const node = mount!.querySelector<T>(selector);
  if (!node) throw new Error(`Missing UI element: ${selector}`);
  return node;
};
const boot = $('#boot'), menu = $('#menu'), pause = $('#pause'), complete = $('#complete');
const objective = $('#objective'), prompt = $('#prompt'), toast = $('#toast');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#101715');
scene.fog = new THREE.FogExp2('#101715', 0.0125);
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, .08, 110);
camera.position.set(0, 1.72, 10.5);
const renderer = new THREE.WebGLRenderer({ canvas: $('#world') as HTMLCanvasElement, antialias: true, powerPreference: 'high-performance' });
const lowPower = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4 || navigator.hardwareConcurrency <= 4;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowPower ? 1.05 : 1.25));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = !lowPower;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const mats = {
  concrete: new THREE.MeshStandardMaterial({ color: '#303a36', roughness: .94 }),
  floor: new THREE.MeshStandardMaterial({ color: '#38423e', roughness: .58, metalness: .12 }),
  wall: new THREE.MeshStandardMaterial({ color: '#202a27', roughness: .84 }),
  panel: new THREE.MeshStandardMaterial({ color: '#3a4540', roughness: .72, metalness: .18 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: '#101815', roughness: .42, metalness: .72 }),
  metal: new THREE.MeshStandardMaterial({ color: '#68736c', roughness: .34, metalness: .78 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#6b8c83', roughness: .12, metalness: .18, transparent: true, opacity: .24 }),
  brass: new THREE.MeshStandardMaterial({ color: '#a88a5c', roughness: .38, metalness: .65 }),
  seat: new THREE.MeshStandardMaterial({ color: '#303b38', roughness: .88 }),
  light: new THREE.MeshStandardMaterial({ color: '#dce8d5', emissive: '#d5e8d4', emissiveIntensity: 2.1 }),
  amber: new THREE.MeshStandardMaterial({ color: '#c58b4d', emissive: '#c58b4d', emissiveIntensity: 1.3 })
};
function box(parent: THREE.Object3D, name: string, x:number,y:number,z:number,w:number,h:number,d:number, material:THREE.Material, cast=false, receive=false): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  mesh.name=name; mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=receive; parent.add(mesh); return mesh;
}
function light(x:number,y:number,z:number,color:number,intensity:number,distance:number,angle?:number): THREE.SpotLight {
  const l = new THREE.SpotLight(color,intensity,distance,angle ?? Math.PI/3,.55,1.5);
  l.position.set(x,y,z); l.target.position.set(x,0,z-1); l.castShadow=false; scene.add(l,l.target); return l;
}
scene.add(new THREE.HemisphereLight(0xc7d6cb,0x202a26,.78));
const fill = new THREE.AmbientLight(0x9aa99e,.28); scene.add(fill);
const key = new THREE.DirectionalLight(0xd5e0d2,1.15); key.position.set(-7,12,8); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.camera.left=-18;key.shadow.camera.right=18;key.shadow.camera.top=22;key.shadow.camera.bottom=-22;key.shadow.bias=-.0002;scene.add(key);

const world = new THREE.Group(); scene.add(world);
const collision: THREE.Box3[] = [];
function solid(x:number,z:number,w:number,d:number):void {
  collision.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,2.5,z+d/2)));
}
function createRoom():void {
  box(world,'monolithic floor',0,-.18,0,27,.36,34,mats.floor,false,true);
  box(world,'ceiling',0,7.25,0,27,.45,34,mats.concrete,false,true);
  box(world,'west wall',-13.35,3.5,0,.7,7,34,mats.wall,false,true);
  box(world,'east wall',13.35,3.5,0,.7,7,34,mats.wall,false,true);
  box(world,'north wall west',-9.65,3.5,-16.8,7.7,7,.7,mats.wall,false,true);\n  box(world,'north wall east',9.65,3.5,-16.8,7.7,7,.7,mats.wall,false,true);\n  box(world,'north wall lintel',0,6.55,-16.8,8.6,.9,.7,mats.wall,false,true);
  box(world,'south wall',0,3.5,16.8,27,7,.7,mats.wall,false,true);
  // Deep architectural reveals and continuous wall cladding.
  for (const side of [-1,1]) {
    for (let z=-13;z<=13;z+=4.3) {
      box(world,'wall pilaster',side*12.92,3.3,z,.22,6.5,.34,mats.panel);
      box(world,'wall base reveal',side*12.91,.38,z,.25,.16,3.7,mats.darkMetal);
      box(world,'wall light housing',side*12.88,5.55,z,.18,.12,1.35,mats.darkMetal);
      box(world,'wall light diffuser',side*12.77,5.55,z,.035,.07,1.12,mats.light);
    }
  }
  // Ceiling coffers, structural beams, and recessed linear luminaires.
  for(let z=-14;z<=14;z+=4.6){
    box(world,'ceiling cross beam',0,6.95,z,26,.22,.22,mats.darkMetal);
    for(const x of [-8,-2,4,10]){
      box(world,'recessed light channel',x,6.99,z-1.35,2.2,.08,.28,mats.darkMetal);
      box(world,'diffused ceiling panel',x,6.93,z-1.35,1.92,.025,.16,mats.light);
      if (!lowPower && (x===-2 || x===4) && (Math.abs(z)<.3 || Math.abs(z-4.4)<.3 || Math.abs(z+4.8)<.3)) { const area=new THREE.PointLight(0xd5e4d5,18,9,2);area.position.set(x,6.55,z-1.35);scene.add(area); }
    }
  }
  // A restrained central floor inlay gives the room a clear axis.
  box(world,'central floor inlay',0,.008,0,.12,.018,29,mats.brass);
  for(const z of [-14,-10,-6,-2,2,6,10,14]){
    box(world,'floor expansion joint',0,.009,z,25,.012,.025,mats.darkMetal);
  }
  // Entrance portal at the arrival end.
  box(world,'entry portal header',0,5.8,15.9,7.2,2.4,.5,mats.darkMetal);
  box(world,'entry portal left',-3.6,3,15.9,.48,5.6,.5,mats.metal);
  box(world,'entry portal right',3.6,3,15.9,.48,5.6,.5,mats.metal);
  box(world,'entry door left',-1.72,2.55,16.1,3.25,5.1,.22,mats.panel);
  box(world,'entry door right',1.72,2.55,16.1,3.25,5.1,.22,mats.panel);
  box(world,'entry door seam',0,2.55,15.96,.035,5,.04,mats.darkMetal);
  solid(0,16,7.5,.5);
}
function createReception():void {
  // One intentional reception composition on the west side; central circulation remains clear.
  const desk = new THREE.Group();desk.position.set(-7.1,0,-1.2);world.add(desk);
  box(desk,'reception plinth',0,.72,0,6.5,1.35,2.05,mats.darkMetal,true,true);
  box(desk,'reception counter top',0,1.45,.02,6.85,.16,2.28,mats.panel,true,true);
  box(desk,'brushed brass counter trim',0,1.32,1.05,6.65,.055,.045,mats.brass);
  box(desk,'front inset panel',0,.75,1.04,5.8,.65,.035,mats.panel);
  box(desk,'reception monitor stand',-1.75,1.56,-.48,.16,.22,.16,mats.darkMetal);
  box(desk,'reception monitor',-1.75,1.95,-.48,1.4,.78,.12,mats.darkMetal);
  box(desk,'monitor screen',-1.75,1.96,-.405,1.22,.59,.018,new THREE.MeshStandardMaterial({color:'#172a25',emissive:'#284b3c',emissiveIntensity:.8,roughness:.35}));
  // Card is a real interactable object, deliberately visible on the counter.
  const card = new THREE.Group();card.position.set(.95,1.57,-.12);desk.add(card);
  box(card,'maintenance access card',0,0,0,.78,.045,.48,new THREE.MeshStandardMaterial({color:'#d6d7c6',roughness:.48,metalness:.16}),true);
  box(card,'card stripe',-.16,.025,0,.19,.008,.4,mats.brass);
  box(card,'card label',.13,.026,0,.28,.008,.08,mats.darkMetal);
  // Small orderly document stack.
  for(let i=0;i<3;i++)box(desk,'maintenance folders',2.05,1.56+i*.025,-.45,.68,.025,.48,new THREE.MeshStandardMaterial({color:i===1?'#626e64':'#9b9b83',roughness:.92}));
  solid(-7.1,-1.2,7.1,2.7);
  // A single wall identity sign, centered over the desk.
  box(world,'reception sign backing',-7.1,4.05,-2.95,7.4,1.45,.12,mats.darkMetal);
  box(world,'reception sign inset',-7.1,4.05,-2.87,7.12,1.2,.025,mats.panel);
  box(world,'sign illuminated rule',-7.1,3.45,-2.84,6.6,.035,.02,mats.light);
  // Waiting area: all seats face west, toward the reception counter.
  for(const z of [3.3,7.1]){
    const bench=new THREE.Group();bench.position.set(7.2,0,z);world.add(bench);
    box(bench,'bench seat',0,.72,0,3.9,.22,1.05,mats.seat,true,true);
    box(bench,'bench back',0,1.35,-.43,3.9,1.05,.18,mats.seat,true,true);
    for(const x of [-1.55,0,1.55]){
      box(bench,'seat cushion seam',x,.845,.02,.018,.018,.86,mats.darkMetal);
    }
    for(const x of [-1.55,1.55]){
      box(bench,'bench support',x,.34,0,.13,.68,.13,mats.metal);
      box(bench,'bench foot',x,.08,0,.48,.08,.38,mats.darkMetal);
    }
    // Bench is clear of the central route and oriented toward the reception desk.
    solid(7.2,z,4.25,1.65);
  }
  // Structural columns aligned to the ceiling grid, not scattered clutter.
  for(const [x,z] of [[-10,-8],[-10,8],[10,-8],[10,0],[10,8]] as const){
    box(world,'structural column',x,3.35,z,.62,6.7,.62,mats.panel,true,true);
    box(world,'column foot',x,.28,z,.9,.56,.9,mats.darkMetal);
    box(world,'column cap',x,6.48,z,.82,.2,.82,mats.metal);
    solid(x,z,.9,.9);
  }
}
function createSecurityDoor():THREE.Group {
  const gate=new THREE.Group();gate.position.set(0,0,-15.95);world.add(gate);
  box(gate,'security portal surround',0,3.45,0,8.6,6.9,.7,mats.darkMetal,true,true);
  box(gate,'portal inner frame',0,3.45,.39,7.9,6.3,.16,mats.metal);
  box(gate,'door upper lintel',0,6.1,.5,7.4,.55,.3,mats.darkMetal);
  const left=new THREE.Group(),right=new THREE.Group();left.position.set(-1.8,0,.58);right.position.set(1.8,0,.58);gate.add(left,right);
  box(left,'left blast door',0,2.75,0,3.55,5.45,.42,mats.panel,true,true);
  box(right,'right blast door',0,2.75,0,3.55,5.45,.42,mats.panel,true,true);
  for(const [g,sign] of [[left,-1],[right,1]] as const){
    box(g,'door inset',0,2.75,.23,2.9,4.8,.035,mats.darkMetal);
    box(g,'door vertical rib',sign*1.2,2.75,.27,.08,4.5,.06,mats.metal);
    box(g,'door warning strip',0,.35,.28,2.7,.08,.05,mats.amber);
  }
  const panel= new THREE.Group();panel.position.set(4.75,1.35,-14.85);world.add(panel);
  box(panel,'access terminal housing',0,.65,0,.65,1.3,.22,mats.darkMetal,true);
  box(panel,'access terminal screen',0,.83,.13,.48,.45,.025,new THREE.MeshStandardMaterial({color:'#19352b',emissive:'#376d4d',emissiveIntensity:.75}));
  box(panel,'access terminal indicator',0,.32,.145,.13,.06,.025,mats.amber);
  solid(4.75,-14.85,.8,.5);
  const glow=new THREE.PointLight(0x6fae83,1.6,4);glow.position.set(4.75,2,-14.1);scene.add(glow);
  return gate;
}
createRoom();createReception();
const gate=createSecurityDoor();
const doorLeaves=gate.children.filter(o=>o.name==='');
const leftLeaf=gate.children[4] as THREE.Group;
const rightLeaf=gate.children[5] as THREE.Group;

const player={position:new THREE.Vector3(0,1.72,10.5),yaw:0,pitch:0,speed:4.1,stamina:100};
camera.position.copy(player.position);
const keys=new Set<string>();
let state:GameState='menu',hasCard=false,doorOpen=false,doorProgress=0,torch=false,battery=100,lastTime=performance.now(),toastTimer=0;\nlet audioContext:AudioContext|null=null;
const flashlight=new THREE.SpotLight(0xe1eddf,0,24,Math.PI/7.5,.48,1.35);
flashlight.position.set(0,0,0);flashlight.target.position.set(0,0,-1);camera.add(flashlight,flashlight.target);
const flashlightFill=new THREE.PointLight(0xc8dfd0,0,3.8);camera.add(flashlightFill);flashlightFill.position.set(0,-.1,-.2);
const cardWorld=new THREE.Vector3(-6.15,1.65,-1.32);
const cardMesh=world.getObjectByName('maintenance access card') as THREE.Mesh;
const cardGroup=cardMesh.parent!;
const cardBounds=new THREE.Box3();
const interactables:{name:string;position:THREE.Vector3;action:()=>void;range:number}[]=[];
interactables.push({name:'MAINTENANCE ACCESS CARD',position:cardWorld,range:2.8,action:()=>{hasCard=true;cardGroup.visible=false;objective.textContent='Use the access terminal beside the sealed security door.';showToast('MAINTENANCE ACCESS CARD ACQUIRED');sound('card');}});
interactables.push({name:'SECURITY ACCESS TERMINAL',position:new THREE.Vector3(4.75,1.3,-14.85),range:2.3,action:()=>{if(!hasCard){showToast('ACCESS DENIED — MAINTENANCE CARD REQUIRED');sound('denied');return;}if(!doorOpen){doorOpen=true;objective.textContent='The security door is open. Proceed into Research Sector B.';showToast('SECURITY LOCK RELEASED');sound('unlock');}else{state='complete';complete.classList.remove('hidden');document.exitPointerLock?.();}}});
function showToast(message:string):void{toast.textContent=message;toast.classList.add('visible');window.clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>toast.classList.remove('visible'),2400);}
function sound(kind:'card'|'denied'|'unlock'|'step'|'toggle'):void{
  try{
    const Ctx=window.AudioContext;const ctx=(sound as typeof sound & {ctx?:AudioContext}).ctx??=((sound as typeof sound & {ctx?:AudioContext}).ctx=new Ctx());
    if(ctx.state==='suspended')void ctx.resume();
    const now=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type=kind==='denied'?'square':'sine';
    const f=kind==='unlock'?180:kind==='denied'?95:kind==='step'?70:kind==='toggle'?420:640;
    osc.frequency.setValueAtTime(f,now);osc.frequency.exponentialRampToValueAtTime(kind==='unlock'?520:Math.max(45,f*.65),now+.16);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(kind==='step'?.025:.055,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+.2);
    osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.22);
  }catch{/* Audio is an enhancement; gameplay must continue if unavailable. */}
}
function startGame():void{state='playing';menu.classList.add('hidden');document.body.classList.add('active');showToast('WELCOME TO BLACKSITE-09, ETHAN COLE');renderer.domElement.requestPointerLock?.();}
function pauseGame():void{if(state!=='playing')return;state='paused';pause.classList.remove('hidden');document.exitPointerLock?.();}
function resumeGame():void{if(state!=='paused')return;state='playing';pause.classList.add('hidden');renderer.domElement.requestPointerLock?.();}
$('#begin').addEventListener('click',startGame);
$('#resume').addEventListener('click',resumeGame);
$('#continue').addEventListener('click',()=>{complete.classList.add('hidden');state='playing';showToast('RESEARCH SECTOR B // CONNECTION LOST');renderer.domElement.requestPointerLock?.();});
renderer.domElement.addEventListener('click',()=>{if(state==='playing'&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.();});
document.addEventListener('pointerlockchange',()=>{if(state==='playing'&&document.pointerLockElement!==renderer.domElement)pauseGame();});
document.addEventListener('keydown',(e)=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Escape'){if(state==='playing')pauseGame();else if(state==='paused')resumeGame();}if(e.code==='KeyF'&&state==='playing'){torch=!torch;$('#torch').innerHTML=`FLASHLIGHT <b>${torch?'ON':'OFF'}</b>`;sound('toggle');}if(e.code==='KeyE'&&state==='playing')interact();});
document.addEventListener('keyup',(e)=>keys.delete(e.code));
document.addEventListener('mousemove',(e)=>{if(state!=='playing'||document.pointerLockElement!==renderer.domElement)return;player.yaw-=e.movementX*.0021;player.pitch-=e.movementY*.0018;player.pitch=THREE.MathUtils.clamp(player.pitch,-1.25,1.25);});
function interact():void{let nearest:typeof interactables[number]|undefined,dist=Infinity;for(const item of interactables){const d=player.position.distanceTo(item.position);if(d<item.range&&d<dist){nearest=item;dist=d;}}if(nearest)nearest.action();}
function collides(x:number,z:number):boolean{
  const p=new THREE.Box3(new THREE.Vector3(x-.32,.1,z-.32),new THREE.Vector3(x+.32,2,z+.32));
  for(const b of collision)if(p.intersectsBox(b))return true;
  if(!doorOpen&&z<-15.3&&Math.abs(x)<3.55)return true;
  return false;
}
function updatePlayer(dt:number):void{
  const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
  const strafe=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  const moving=forward!==0||strafe!==0,sprinting=keys.has('ShiftLeft')||keys.has('ShiftRight');
  if(sprinting&&moving&&player.stamina>1)player.stamina=Math.max(0,player.stamina-dt*27);else player.stamina=Math.min(100,player.stamina+dt*17);
  const velocity=(sprinting&&player.stamina>0?6.2:4.1)*dt;
  const direction=new THREE.Vector3(strafe,0,-forward).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw);
  const nx=player.position.x+direction.x*velocity,nz=player.position.z+direction.z*velocity;
  if(!collides(nx,player.position.z))player.position.x=nx;
  if(!collides(player.position.x,nz))player.position.z=nz;
  camera.position.copy(player.position);camera.rotation.order='YXZ';camera.rotation.set(player.pitch,player.yaw,0);
  $('#battery').textContent=`BATTERY ${Math.round(battery)}%`;
  if(torch){battery=Math.max(0,battery-dt*.42);flashlight.intensity=battery>0?95:0;flashlightFill.intensity=battery>0?1.5:0;if(battery===0){torch=false;$('#torch').innerHTML='FLASHLIGHT <b>OFF</b>';showToast('FLASHLIGHT BATTERY DEPLETED');}}
  else{flashlight.intensity=0;flashlightFill.intensity=0;}
}
function updateInteraction():void{
  let nearest:typeof interactables[number]|undefined,dist=Infinity;
  for(const item of interactables){const d=player.position.distanceTo(item.position);if(d<item.range&&d<dist){nearest=item;dist=d;}}
  if(nearest){prompt.textContent=`[ E ]  ${nearest.name}`;prompt.classList.add('visible');}
  else prompt.classList.remove('visible');
}
function updateDoor(dt:number):void{
  const target=doorOpen?1:0;doorProgress=THREE.MathUtils.damp(doorProgress,target,2.4,dt);
  leftLeaf.position.x=-1.8-doorProgress*3.5;rightLeaf.position.x=1.8+doorProgress*3.5;
  const isThrough=doorOpen&&player.position.z<-16.8;
  if(isThrough&&state==='playing'){state='complete';complete.classList.remove('hidden');document.exitPointerLock?.();}
}
function animate(now:number):void{
  requestAnimationFrame(animate);const dt=Math.min((now-lastTime)/1000,.04);lastTime=now;
  if(state==='playing'){updatePlayer(dt);updateInteraction();updateDoor(dt);}
  const t=now*.001;
  // A subtle breathing light fluctuation, never a full blackout.
  fill.intensity=.26+Math.sin(t*.65)*.018;
  renderer.render(scene,camera);
}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,lowPower?1.05:1.25));renderer.setSize(innerWidth,innerHeight);});
$('#battery').textContent='BATTERY 100%';
requestAnimationFrame(()=>{boot.classList.add('boot-out');window.setTimeout(()=>{boot.classList.add('hidden');menu.classList.remove('hidden');},850);});
requestAnimationFrame(animate);
