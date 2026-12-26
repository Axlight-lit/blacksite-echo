import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import './style.css';

type State = 'menu'|'descent'|'playing'|'paused'|'complete';
const root=document.querySelector<HTMLDivElement>('#game');
if(!root) throw new Error('Missing game root');
root.innerHTML=`<canvas id="world"></canvas><section id="boot" class="boot"><div class="boot-mark">BLACKSITE <i>:</i> ECHO <span>/ 09</span></div><div class="boot-center"><small>INTAKE CONCOURSE / CONTRACTOR ARRIVAL</small><h2>ESTABLISHING<br><em>SECURE CONNECTION</em></h2><div class="boot-track"><i></i></div><div class="boot-status">VERIFYING FACILITY ACCESS <span>09</span></div></div><div class="boot-foot"><span>CONTRACTOR ID // ETHAN COLE</span><span>ENCRYPTED SESSION</span></div></section><div class="grain"></div><div class="vignette"></div>
<header class="hud"><b>BLACKSITE <i>:</i> ECHO</b><span>BLACKSITE-09 / INTAKE CONCOURSE</span></header>
<section class="objective"><small>ACTIVE ASSIGNMENT <i></i></small><p id="objective">Awaiting arrival at the Intake Concourse.</p></section>
<div id="crosshair"></div><div id="prompt"></div>
<footer class="foot"><span>ETHAN COLE / CONTRACTOR</span><span id="torch">FLASHLIGHT <b>OFF</b></span><span id="battery">BATTERY 100%</span></footer>
<section id="menu" class="screen menu"><div class="menu-shade"></div><div class="menu-top"><span>AXLIGHT / RESEARCH SYSTEMS</span><b>BLACKSITE <i>:</i> ECHO</b><small>BLACKSITE-09 / ACCESS RESTRICTED</small></div>
<div class="menu-main"><div class="menu-kicker"><i></i> CONTRACTOR INTAKE // 23:47 LOCAL</div><h1>BLACKSITE<br><em>ECHO</em></h1><p>Some jobs aren't worth the money.</p><div class="menu-location"><span>LOCATION <b>INTAKE CONCOURSE</b></span><span>ACCESS <b>CONTRACTOR / LEVEL 02</b></span></div><button id="begin">ACCEPT CONTRACT <b>↗</b></button><div class="controls">WASD MOVE <span>•</span> MOUSE LOOK <span>•</span> E INTERACT <span>•</span> SHIFT SPRINT <span>•</span> F FLASHLIGHT <span>•</span> &#96; PAUSE</div></div>
<aside class="menu-dossier"><div class="dossier-top">FACILITY DIRECTORY <b>09 / 01</b></div><div class="dossier-number">09</div><div class="dossier-rule"></div><p>SUBLEVEL RESEARCH COMPLEX<br>REMOTE SITE / RESTRICTED ACCESS</p><div class="dossier-status"><i></i> CONTAINMENT STATUS <b>UNKNOWN</b></div></aside>
<div class="menu-bottom"><span>CONTRACTOR: ETHAN COLE</span><span>BLACKSITE-09 / INTAKE CONCOURSE</span><span>BUILD 04.0 / REAL-WORLD LOBBY ASSETS</span></div></section>
<section id="pause" class="screen pause hidden"><div class="pause-panel"><small>BLACKSITE-09 // SESSION SUSPENDED</small><h2>CONTRACT<br><em>ON HOLD</em></h2><p>The facility is still listening.</p><button id="resume">RESUME CONTRACT <b>↗</b></button><span>PRESS &#96; TO RETURN</span></div></section>
<section id="complete" class="screen pause hidden"><div class="pause-panel"><small>SECURITY OVERRIDE ACCEPTED</small><h2>SECTOR B<br><em>UNSEALED</em></h2><p>The access route beyond the Intake Concourse is not on your maintenance map.</p><button id="continue">CONTINUE <b>↗</b></button></div></section>
<div id="toast"></div><div id="dialogue" class="dialogue hidden"><small>ETHAN COLE</small><p id="line"></p></div>`;
const $=<T extends HTMLElement>(s:string)=>{const e=root!.querySelector<T>(s);if(!e)throw Error('UI '+s);return e};
const boot=$('#boot');let bootHidden=false;const menu=$('#menu'),pause=$('#pause'),complete=$('#complete'),objective=$('#objective'),prompt=$('#prompt'),toast=$('#toast'),dialogue=$('#dialogue'),line=$('#line');
const scene=new THREE.Scene();scene.background=new THREE.Color('#080d0d');scene.fog=new THREE.FogExp2('#0b100e',.018);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.08,120);
const renderer=new THREE.WebGLRenderer({canvas:$('#world') as HTMLCanvasElement,antialias:true,powerPreference:'high-performance'});
const mem=(navigator as Navigator&{deviceMemory?:number}).deviceMemory??4,low=mem<=4||(navigator.hardwareConcurrency||4)<=4;
const QUALITY_LEVEL=7;renderer.setPixelRatio(Math.min((devicePixelRatio||1)*Math.min(QUALITY_LEVEL/5,1.5),2));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=!low;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.62;pmrem.dispose();
const world=new THREE.Group();scene.add(world);
const colliders:THREE.Box3[]=[];
function texture(base:string,seed:number,scale:number):THREE.CanvasTexture{
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d')!;x.fillStyle=base;x.fillRect(0,0,512,512);
 let n=seed;const r=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296};
 for(let i=0;i<14000;i++){const a=r();x.fillStyle=a>.5?'rgba(5,9,8,.10)':'rgba(210,213,196,.055)';const s=1+r()*5;x.fillRect(r()*512,r()*512,s,s)}
 for(let i=0;i<55;i++){x.strokeStyle='rgba(10,15,13,.12)';x.lineWidth=1+r()*3;x.beginPath();let px=r()*512,py=r()*512;x.moveTo(px,py);for(let j=0;j<6;j++){px+=r()*40-20;py+=r()*40-20;x.lineTo(px,py)}x.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(scale,scale);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;
}
const concreteTex=texture('#424943',11,4);const concrete=new THREE.MeshStandardMaterial({color:'#b7b9ad',map:concreteTex,bumpMap:concreteTex,bumpScale:.075,roughness:.97});
const floorTex=texture('#353c38',19,5);const floorMat=new THREE.MeshStandardMaterial({color:'#b6b8ae',map:floorTex,bumpMap:floorTex,bumpScale:.045,roughness:.92});
const paintTex=texture('#444c46',29,3);const paint=new THREE.MeshStandardMaterial({color:'#aeb3a9',map:paintTex,bumpMap:paintTex,bumpScale:.035,roughness:.88});
const metalTex=texture('#353d39',41,3);const metal=new THREE.MeshStandardMaterial({color:'#a6aaa0',map:metalTex,bumpMap:metalTex,bumpScale:.018,roughness:.48,metalness:.68});
const dark=new THREE.MeshStandardMaterial({color:'#171d1a',roughness:.72,metalness:.25});
const rust=new THREE.MeshStandardMaterial({color:'#79513c',map:texture('#4b3328',53,2),roughness:.95});
const rubber=new THREE.MeshStandardMaterial({color:'#090d0c',roughness:1});
const red=new THREE.MeshStandardMaterial({color:'#782e27',emissive:'#8e2119',emissiveIntensity:1.2});
const amber=new THREE.MeshStandardMaterial({color:'#c58d43',emissive:'#8d4c17',emissiveIntensity:.8});
const glass=new THREE.MeshPhysicalMaterial({color:'#43594f',roughness:.18,transparent:true,opacity:.22,metalness:.25});
const white=new THREE.MeshStandardMaterial({color:'#d4ddd3',emissive:'#b8d3c1',emissiveIntensity:1.1});
function box(p:THREE.Object3D,n:string,x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,cast=false){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.name=n;o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o}
function cyl(p:THREE.Object3D,n:string,x:number,y:number,z:number,r:number,len:number,m:THREE.Material,axis:'x'|'y'|'z'='x'){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,16),m);o.name=n;o.rotation[axis==='x'?'z':axis==='z'?'x':'y']=axis==='y'?0:Math.PI/2;o.position.set(x,y,z);p.add(o);return o}
function coll(x:number,z:number,w:number,d:number){colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,2.2,z+d/2)))}
scene.add(new THREE.HemisphereLight(0xc0cbbf,0x1c2520,.65));scene.add(new THREE.AmbientLight(0x87968b,.23));
const lamps:THREE.PointLight[]=[];
function lamp(x:number,y:number,z:number,color:number,intensity:number,range:number,blink=false){const l=new THREE.PointLight(color,intensity,range,2);l.position.set(x,y,z);l.userData={blink,base:intensity,phase:Math.random()*6};scene.add(l);lamps.push(l);return l}
// ATRIUM 09 — a new arrival concourse, replacing the old maintenance corridor.
scene.fog=new THREE.FogExp2('#0b1212',.0105);
const polished=new THREE.MeshStandardMaterial({color:'#aeb8b0',map:floorTex,bumpMap:floorTex,bumpScale:.016,roughness:.28,metalness:.2});
const architectural=new THREE.MeshStandardMaterial({color:'#929d96',map:concreteTex,bumpMap:concreteTex,bumpScale:.04,roughness:.76});
const satin=new THREE.MeshStandardMaterial({color:'#8a9992',map:metalTex,bumpMap:metalTex,bumpScale:.012,roughness:.26,metalness:.84});
const smokedGlass=new THREE.MeshPhysicalMaterial({color:'#18302d',roughness:.12,metalness:.35,transparent:true,opacity:.38,clearcoat:1,clearcoatRoughness:.08});
const warmLED=new THREE.MeshStandardMaterial({color:'#e6d3ad',emissive:'#d5a66c',emissiveIntensity:1.4});
const tealLED=new THREE.MeshStandardMaterial({color:'#9ac7bd',emissive:'#3f9f96',emissiveIntensity:1.2});
scene.add(new THREE.HemisphereLight(0xc9d8d2,0x17201f,.82));
const keyLight=new THREE.DirectionalLight(0xdbe6df,1.05);keyLight.position.set(-8,14,9);keyLight.castShadow=!low;keyLight.shadow.mapSize.set(low?512:1536,low?512:1536);scene.add(keyLight);
const fillLight=new THREE.DirectionalLight(0x829f9b,.4);fillLight.position.set(9,8,-18);scene.add(fillLight);
box(world,'Atrium stone floor',0,-.22,-5,30.2,.44,62,polished);
box(world,'Atrium ceiling',0,12.3,-5,30.2,.5,62,dark);
box(world,'Atrium north wall',0,6,-35.8,30.2,12.4,.7,architectural);
box(world,'Atrium west wall',-15.25,6,-5,.7,12.4,62,architectural);
box(world,'Atrium east wall',15.25,6,-5,.7,12.4,62,architectural);
box(world,'Elevator return wall',0,6,25.2,30.2,12.4,.7,architectural);
for(const x of [-14.65,14.65])for(const z of [-31,-23,-15,-7,1,9,17]){
 box(world,'Atrium structural pier',x,6,z,.72,12,.9,satin,true);
 box(world,'Pier base collar',x,.42,z,1.02,.72,1.16,dark);
 box(world,'Pier crown collar',x,11.25,z,1.04,.5,1.18,satin);
}
for(const z of [-32,-24,-16,-8,0,8,16]){
 box(world,'Ceiling cross beam',0,11.7,z,29.4,.36,.42,satin);
 box(world,'Beam light channel',0,11.48,z,20,.045,.07,tealLED);
}
for(const x of [-12,-8,-4,0,4,8,12])box(world,'Roof rib',x,12,-5,.16,.24,60,satin);
for(const z of [-28,-20,-12,-4,4,12,20]){
 box(world,'Floor brass inlay',0,.012,z,28.2,.025,.035,amber);
 for(const x of [-13.5,13.5])box(world,'Floor guide light',x,.02,z,.12,.035,.55,tealLED);
}
for(const side of [-1,1]){
 const x=side*14.84;
 for(let z=-29;z<=19;z+=6){
  box(world,'Atrium glass bay',x,6,z,.08,8.8,5.65,smokedGlass);
  box(world,'Window vertical mullion',x-side*.06,6,z-2.82,.14,9.2,.14,satin);
  box(world,'Window vertical mullion',x-side*.06,6,z+2.82,.14,9.2,.14,satin);
  box(world,'Window transom',x-side*.06,6,z,.16,.12,5.6,satin);
 }
 box(world,'Mezzanine balcony slab',side*10.2,6.45,-5,8.8,.42,54,dark);
 box(world,'Mezzanine fascia',side*10.2,6.12,-5,8.8,.3,54,satin);
 for(let z=-30;z<=20;z+=1.2)box(world,'Balcony glass baluster',side*6.05,7.05,z,.055,1.25,.055,smokedGlass);
 box(world,'Balcony top rail',side*6.05,7.72,-5,.18,.12,54,satin);
 for(const z of [-28,-12,4,18])box(world,'Mezzanine support',side*10.2,3.2,z,.42,6,.42,satin,true);
}
for(const z of [-30,-18,-6,6,18]){
 box(world,'Atrium light housing',0,11.35,z,7.8,.18,1.15,dark);
 box(world,'Atrium light diffuser',0,11.23,z,6.6,.055,.72,warmLED);
 lamp(0,10.9,z,0xe5c99b,3.6,17);
}
for(const x of [-11,11]){box(world,'Column uplight',x,.06,-5,.7,.08,1.2,tealLED);lamp(x,.7,-5,0x69b9ae,1.1,7)}
function makeSign(parent:THREE.Object3D,text:string,x:number,y:number,z:number,w:number,h:number,rot=0){
 const c=document.createElement('canvas');c.width=1024;c.height=384;const q=c.getContext('2d')!;
 q.fillStyle='#101b1a';q.fillRect(0,0,1024,384);q.fillStyle='#b64d3e';q.fillRect(42,48,12,288);
 q.fillStyle='#dce6dd';q.font='700 76px Arial';q.fillText(text,88,165);
 q.fillStyle='#8ca29a';q.font='28px monospace';q.fillText('BLACKSITE-09  /  RESTRICTED FACILITY',90,235);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
 m.position.set(x,y,z);m.rotation.y=rot;parent.add(m);return m;
}
makeSign(world,'ATRIUM 09  /  INTAKE',0,9.15,-35.36,13,4.9);
makeSign(world,'SECURITY & ACCESS',14.78,8.6,-22,6.8,2.4,-Math.PI/2);
const reception=new THREE.Group();reception.position.set(-4.2,0,-5.1);world.add(reception);
box(reception,'Reception desk plinth',0,.48,0,8.2,.96,2.25,dark,true);
box(reception,'Reception brushed fascia',0,.88,-1.13,8.1,.52,.08,satin);
box(reception,'Reception glass band',0,.9,-1.19,7.7,.22,.035,smokedGlass);
box(reception,'Reception stone counter',0,1.16,0,8.5,.2,2.48,polished,true);
box(reception,'Reception brass edge',0,1.27,-1.22,8.48,.035,.055,amber);
box(reception,'Reception logo plate',0,.9,-1.235,2.7,.24,.025,dark);
makeSign(reception,'BLACKSITE  /  09',0,.91,-1.26,2.45,.58);
for(const x of [-2.6,0,2.6]){
 box(reception,'Reception workstation',x,1.48,.35,1.12,.08,.7,dark);
 box(reception,'Reception display',x,1.91,.55,.95,.8,.08,dark);
 box(reception,'Reception display glass',x,1.92,.495,.82,.62,.025,tealLED);
}
const cardPos=new THREE.Vector3(-6.85,1.31,-4.55);
const card=new THREE.Group();card.position.set(cardPos.x,cardPos.y,cardPos.z);card.rotation.y=-.18;world.add(card);
const cardShape=new THREE.Shape();const cw=.47,ch=.29,cr=.055;
cardShape.moveTo(-cw+cr,-ch);cardShape.lineTo(cw-cr,-ch);cardShape.quadraticCurveTo(cw,-ch,cw,-ch+cr);cardShape.lineTo(cw,ch-cr);cardShape.quadraticCurveTo(cw,ch,cw-cr,ch);cardShape.lineTo(-cw+cr,ch);cardShape.quadraticCurveTo(-cw,ch,-cw,ch-cr);cardShape.lineTo(-cw,-ch+cr);cardShape.quadraticCurveTo(-cw,-ch,-cw+cr,-ch);
const cardBody=new THREE.Mesh(new THREE.ExtrudeGeometry(cardShape,{depth:.035,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.009,bevelThickness:.008}),new THREE.MeshStandardMaterial({color:'#d9dfd6',roughness:.34,metalness:.16}));
cardBody.rotation.x=-Math.PI/2;cardBody.castShadow=true;card.add(cardBody);
const cardCanvas=document.createElement('canvas');cardCanvas.width=768;cardCanvas.height=480;const cc=cardCanvas.getContext('2d')!;
cc.fillStyle='#d9dfd6';cc.fillRect(0,0,768,480);cc.fillStyle='#172421';cc.fillRect(0,0,768,118);cc.fillStyle='#dce8df';cc.font='bold 46px Arial';cc.fillText('BLACKSITE 09',36,74);
cc.fillStyle='#a94b3d';cc.fillRect(36,145,12,260);cc.fillStyle='#273632';cc.font='bold 34px Arial';cc.fillText('ETHAN COLE',72,205);
cc.fillStyle='#586b63';cc.font='24px monospace';cc.fillText('CONTRACTOR / MAINTENANCE',72,252);cc.fillText('ACCESS LEVEL 02',72,295);cc.fillText('ID 09-442-A',72,340);
cc.fillStyle='#c2a66f';cc.fillRect(585,170,132,96);cc.strokeStyle='#8b754d';cc.lineWidth=5;for(let i=0;i<3;i++)cc.strokeRect(600+i*35,185,25,65);
cc.fillStyle='#1a2824';cc.fillRect(72,374,300,7);cc.fillStyle='#7f9289';cc.font='18px monospace';cc.fillText('PROPERTY OF BLACKSITE-09',72,430);
const cardTex=new THREE.CanvasTexture(cardCanvas);cardTex.colorSpace=THREE.SRGBColorSpace;
const cardFace=new THREE.Mesh(new THREE.PlaneGeometry(.91,.55),new THREE.MeshStandardMaterial({map:cardTex,roughness:.55,metalness:.08}));
cardFace.rotation.x=-Math.PI/2;cardFace.position.y=.045;card.add(cardFace);
const cardChip=new THREE.Mesh(new THREE.BoxGeometry(.14,.009,.09),new THREE.MeshStandardMaterial({color:'#bca36f',metalness:.82,roughness:.25}));
cardChip.position.set(.29,.048,-.1);card.add(cardChip);
colliders.push(new THREE.Box3(new THREE.Vector3(-8.5,0,-6.4),new THREE.Vector3(.1,2.2,-3.85)));
function makeSeat(x:number,z:number){
 const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 box(g,'Waiting seat cushion',0,.58,0,1.05,.2,.92,dark);
 box(g,'Waiting seat back',0,1.08,-.38,1.05,.95,.18,satin);
 for(const sx of [-.4,.4])for(const sz of [-.32,.32])box(g,'Waiting seat leg',sx,.27,sz,.07,.54,.07,satin);
 box(g,'Seat upholstery',0,.7,0,.94,.06,.8,new THREE.MeshStandardMaterial({color:'#344641',roughness:.8}));
}
for(const z of [-11,-14,-17]){makeSeat(8.8,z);makeSeat(11.3,z)}
for(const [x,z] of [[-12,-9],[12,-9],[-12,10],[12,10]] as const){
 box(world,'Stone planter',x,.45,z,2.2,.9,2.2,dark);
 for(let i=0;i<5;i++){const stem=cyl(world,'Dry plant stem',x+(i-2)*.18,1.45,z+(i%2)*.16,.035,1.2,rust,'y');stem.rotation.z=(i-2)*.12;const leaf=box(world,'Dry leaf',x+(i-2)*.2,2.05,z+(i%2)*.16,.12,.65,.12,paint);leaf.rotation.z=(i-2)*.22}
}
const securityDesk=new THREE.Group();securityDesk.position.set(9.6,0,-23.8);world.add(securityDesk);
box(securityDesk,'Security plinth',0,.58,0,2.5,1.16,1.15,dark,true);
box(securityDesk,'Security console top',0,1.2,0,2.7,.16,1.3,satin);
box(securityDesk,'Security console screen',0,1.82,-.12,1.8,1.05,.09,dark);
box(securityDesk,'Security console display',0,1.84,-.18,1.58,.82,.025,red);
lamp(9.6,2.3,-23.2,0xc84b3d,1.6,6);
box(world,'Security portal frame',0,3,-27.1,9.2,6,.8,satin);
box(world,'Security portal inner trim',0,3,-26.65,8.3,5.25,.12,dark);
const gate=new THREE.Group();gate.position.set(0,0,-26.35);world.add(gate);
const gL=new THREE.Group(),gR=new THREE.Group();gL.position.x=-2.05;gR.position.x=2.05;gate.add(gL,gR);
for(const [g,sgn] of [[gL,-1],[gR,1]] as const){
 box(g,'Security bulkhead leaf',0,2.55,0,4.05,5.05,.34,paint,true);
 box(g,'Bulkhead central inset',0,2.55,.19,3.55,4.5,.055,dark);
 box(g,'Bulkhead status strip',sgn*1.62,2.55,.235,.055,4.1,.035,red);
 for(let y=.5;y<4.8;y+=.62)box(g,'Bulkhead reinforcement rib',sgn*1.28,y,.25,.06,.09,.05,satin);
}
box(world,'Gate floor threshold',0,.08,-26.3,8.2,.16,1.1,satin);
for(const side of [-1,1]){box(world,'Gate side wall',side*5.3,3,-26.5,1,6,1.1,architectural);lamp(side*4.65,4.5,-25.8,0x69b9ae,.65,4)}
box(world,'Beyond portal floor',0,-.15,-35.4,11,.3,18,floorMat);
box(world,'Beyond portal left wall',-5.7,2.5,-35.4,.4,5,18,dark);box(world,'Beyond portal right wall',5.7,2.5,-35.4,.4,5,18,dark);
box(world,'Beyond portal end wall',0,2.5,-44.5,11,5,.4,dark);
for(const z of [-30,-35,-40]){box(world,'Restricted wing ceiling strip',0,4.8,z,3,.08,.32,red);lamp(0,4.2,z,0xb84a3c,.5,7,true)}
box(world,'Elevator shaft rear',0,5.8,25,7.2,12,.6,dark);
for(const side of [-1,1])box(world,'Elevator shaft cheek',side*3.65,5.8,20.2,.45,12,10,satin);
const elevator=new THREE.Group();elevator.position.set(0,6,22);world.add(elevator);
box(elevator,'Elevator floor',0,0,0,5.8,.22,5.4,satin);
box(elevator,'Elevator ceiling',0,4.35,0,5.8,.2,5.4,dark);
box(elevator,'Elevator rear wall',0,2.15,2.55,5.8,4.3,.2,architectural);
for(const side of [-1,1]){box(elevator,'Elevator side wall',side*2.8,2.15,0,.2,4.3,5.3,satin);box(elevator,'Elevator handrail',side*2.65,1.18,.65,.08,.08,3.3,amber);for(let z=-2;z<2.5;z+=.42)box(elevator,'Elevator wall rib',side*2.68,2.2,z,.05,4,.04,dark)}
box(elevator,'Elevator ceiling light',0,4.22,-.2,2.4,.06,.6,warmLED);
const liftLamp=new THREE.PointLight(0xe4d0a9,4.2,8,2);liftLamp.position.set(0,3.95,-.2);elevator.add(liftLamp);
box(elevator,'Elevator control console',2.66,2.1,-1.3,.12,1.25,.5,dark);
for(let i=0;i<5;i++)box(elevator,'Elevator floor button',2.58,1.7+i*.18,-1.08,.05,.075,.1,i===4?amber:tealLED);
const liftDoors=new THREE.Group();elevator.add(liftDoors);
const lDoor=box(liftDoors,'Left elevator door',-.72,2.15,-2.57,1.42,4.25,.18,satin,true),rDoor=box(liftDoors,'Right elevator door',.72,2.15,-2.57,1.42,4.25,.18,satin,true);
for(const d of [lDoor,rDoor])box(d,'Elevator door inset',0,0,.1,.98,3.6,.025,dark);
box(world,'Elevator landing threshold',0,.12,19.25,3.2,.22,.8,satin);
for(const side of [-1,1])box(world,'Elevator landing jamb',side*1.65,2.2,19.05,.24,4.4,.3,amber);
makeSign(world,'ELEVATOR  /  ATRIUM 09',0,4.4,18.78,6.5,1.9);
const monitor=new THREE.Group();monitor.position.set(-14.55,3.3,-1);world.add(monitor);
box(monitor,'Maintenance monitor casing',0,0,0,.16,1.6,2.4,dark);
box(monitor,'Maintenance monitor glass',.095,0,0,.035,1.38,2.12,smokedGlass);
for(let i=0;i<6;i++)box(monitor,'Monitor data trace',.12,-.48+i*.18,0,.02,.025,1.55,tealLED);
coll(9.6,-23.8,2.6,1.2);
const player={x:0,z:-6.4,yaw:Math.PI,pitch:0,stamina:100};
const terminalPos=new THREE.Vector3(3.5,0,1.7),gatePosition=new THREE.Vector3(0,0,3.15);
let lobbyReady=false,lobbyFallback=false;
const beginButton=$('#begin') as HTMLButtonElement;beginButton.disabled=true;beginButton.innerHTML='LOADING FACILITY <b>…</b>';
const lobbyLoader=new GLTFLoader();
const lobbyStatus=boot.querySelector<HTMLElement>('.boot-status');if(lobbyStatus)lobbyStatus.innerHTML='LOADING INTAKE CONCOURSE <span>3D ASSETS</span>';
lobbyLoader.load('https://cdn.3dassets.dev/assets/26326/v1/model.glb',gltf=>{
 const lobby=gltf.scene;const bounds=new THREE.Box3().setFromObject(lobby);const centre=bounds.getCenter(new THREE.Vector3());lobby.position.x-=centre.x;lobby.position.z-=centre.z;lobby.position.y-=bounds.min.y;
 lobby.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(m instanceof THREE.MeshStandardMaterial){m.envMapIntensity=.78;m.color.multiplyScalar(.84);m.roughness=Math.max(.32,m.roughness)}}}});
 scene.add(lobby);
 for(const obj of [elevator,card,securityDesk,gate]){world.remove(obj);scene.add(obj)}
 world.visible=false;colliders.splice(0,colliders.length);
 elevator.scale.setScalar(.8);elevator.position.set(0,6,-6.4);elevator.rotation.y=Math.PI;
 cardPos.set(-2.35,1.17,-2.55);card.position.set(cardPos.x,cardPos.y,cardPos.z);
 securityDesk.scale.setScalar(.62);securityDesk.position.set(3.55,0,1.45);terminalPos.set(3.55,0,1.45);
 gate.scale.setScalar(.55);gate.position.copy(gatePosition);
 const gateFrame=new THREE.Group();scene.add(gateFrame);
 box(gateFrame,'Intake security portal lintel',0,2.95,3.15,5.35,.32,.48,satin,true);
 box(gateFrame,'Intake security portal left jamb',-2.55,1.5,3.15,.28,3,.48,satin,true);
 box(gateFrame,'Intake security portal right jamb',2.55,1.5,3.15,.28,3,.48,satin,true);
 box(gateFrame,'Intake security portal floor rail',0,.07,3.15,5.05,.14,.72,dark);
 box(gateFrame,'Portal status strip',0,2.72,2.89,4.6,.045,.035,red);
 const corridor=new THREE.Group();scene.add(corridor);
 box(corridor,'Restricted wing floor',0,-.12,9.65,7.55,.24,13.1,polished);
 box(corridor,'Restricted wing ceiling',0,4.18,9.65,7.55,.3,13.1,dark);
 box(corridor,'Restricted wing left wall',-3.88,2,9.65,.28,4,13.1,architectural);
 box(corridor,'Restricted wing right wall',3.88,2,9.65,.28,4,13.1,architectural);
 box(corridor,'Restricted wing end wall',0,2,16.15,7.55,4,.3,architectural);
 for(const z of [5.2,8.2,11.2,14.2]){box(corridor,'Wing ceiling beam',0,3.98,z,7.3,.18,.22,satin);box(corridor,'Wing ceiling diffuser',0,3.82,z,2.5,.045,.48,warmLED);lamp(0,3.5,z,0xd8c49e,1.7,8);for(const x of [-3.55,3.55])box(corridor,'Wing floor guide light',x,.03,z,.09,.045,.5,tealLED)}
 for(const x of [-3.2,3.2]){box(corridor,'Wing red warning beacon',x,3.2,5.4,.16,.16,.16,red);lamp(x,3.0,5.4,0xc84b3d,.8,5,true)}
 makeSign(corridor,'RESTRICTED WING / B',0,3.05,15.92,4.8,1.1,Math.PI);
 colliders.push(new THREE.Box3(new THREE.Vector3(-4.05,.1,4.2),new THREE.Vector3(-3.65,4,16.2)));
 colliders.push(new THREE.Box3(new THREE.Vector3(3.65,.1,4.2),new THREE.Vector3(4.05,4,16.2)));
 colliders.push(new THREE.Box3(new THREE.Vector3(3.0,.1,.85),new THREE.Vector3(4.25,2.1,2.05)));
 lamp(0,3.2,-.4,0xe0c89d,2.0,12);lamp(-4.8,2.8,1.7,0x9ac7bd,1.15,7);lamp(4.8,2.8,1.7,0x9ac7bd,1.15,7);
 scene.fog=new THREE.FogExp2('#0b100e',.016);
 lobbyReady=true;beginButton.disabled=false;beginButton.innerHTML='ACCEPT CONTRACT <b>↗</b>';
 if(lobbyStatus)lobbyStatus.innerHTML='INTAKE CONCOURSE READY <span>09</span>';
},undefined,error=>{console.error('Lobby asset failed to load',error);lobbyFallback=true;elevator.position.set(0,6,21.2);elevator.rotation.y=0;terminalPos.set(9.6,0,-23.8);gatePosition.set(0,0,-26.35);lobbyReady=true;beginButton.disabled=false;beginButton.innerHTML='ACCEPT CONTRACT <b>↗</b>';if(lobbyStatus)lobbyStatus.innerHTML='LOCAL FACILITY FALLBACK <span>READY</span>';notify('3D LOBBY UNAVAILABLE // FALLBACK ENVIRONMENT')});
let state:State='menu',liftT=0,doors=0,gotCard=false,gateOpen=false,gateT=0,torch=false,battery=100,last=performance.now(),toastT=0,dialogueT=0;
const held=new Set<string>();
const flashlight=new THREE.SpotLight(0xe4f0e7,0,30,Math.PI/6,.65,1.2);scene.add(flashlight,flashlight.target);
const fill=new THREE.PointLight(0xdce9df,0,6,2);scene.add(fill);
const audio={
 ambience:'https://heygen-product.s3-accelerate.amazonaws.com/gen_os/sfx/f36cf186798d8d4c.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20261226T100044Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=f4729a8b1a560711044ed2dd59f865967a9923d997122891264c1bef1cfdadab',
 door:'https://heygen-product.s3-accelerate.amazonaws.com/gen_os/sfx/cb87077cb49ffe34.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20261226T100105Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=fdcc85689b3dc91e42657647b84bab2ffd8b5f75505248aefa48b470458e07d5',
 walk:'https://heygen-product.s3-accelerate.amazonaws.com/gen_os/sfx/723e684e250440eb.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20261226T100949Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=056b2504d6e89fb5e65fa5f37158fbc5c3a68a46e5b24b154540d0f170bf3948',
 run:'https://heygen-product.s3-accelerate.amazonaws.com/gen_os/sfx/8d4ae3b6d7018833.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20261226T100949Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=2c1939509c97fe7403329798cda0102b723c26585af9a8ea839f0b8147e26498'
};
const sounds=new Map<string,HTMLAudioElement>();
function sound(k:keyof typeof audio,v:number,loop=false){let a=sounds.get(k);if(!a){a=new Audio(audio[k]);a.preload='auto';sounds.set(k,a)}a.volume=v;a.loop=loop;if(a.paused)void a.play().catch(()=>{})}
let audioContext:AudioContext|null=null,noiseBuffer:AudioBuffer|null=null,stepClock=0;
function initGameAudio(){if(!audioContext){audioContext=new AudioContext();noiseBuffer=audioContext.createBuffer(1,Math.floor(audioContext.sampleRate*.12),audioContext.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,1.7)}if(audioContext.state==='suspended')void audioContext.resume()}
function playFootstep(running:boolean){if(!audioContext||!noiseBuffer)return;const now=audioContext.currentTime;const osc=audioContext.createOscillator(),body=audioContext.createGain();osc.type='sine';osc.frequency.setValueAtTime(running?92:76,now);osc.frequency.exponentialRampToValueAtTime(38,now+.11);body.gain.setValueAtTime(.0001,now);body.gain.exponentialRampToValueAtTime(running?.22:.15,now+.008);body.gain.exponentialRampToValueAtTime(.0001,now+.14);osc.connect(body).connect(audioContext.destination);osc.start(now);osc.stop(now+.15);const src=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),grit=audioContext.createGain();src.buffer=noiseBuffer;filter.type='lowpass';filter.frequency.value=running?1100:720;grit.gain.setValueAtTime(.0001,now);grit.gain.exponentialRampToValueAtTime(running?.09:.055,now+.006);grit.gain.exponentialRampToValueAtTime(.0001,now+.1);src.connect(filter).connect(grit).connect(audioContext.destination);src.start(now);src.stop(now+.12)}
function stopSteps(){stepClock=0}
function dialogueReadTime(text:string){return Math.max(4.5,text.trim().split(/\\s+/).filter(Boolean).length/2.25+2.2)}
let voiceActive=false,pendingDialogue:string|null=null;
function say(text:string){
 if(voiceActive){pendingDialogue=text;return}
 line.textContent=text;dialogue.classList.remove('hidden');dialogueT=dialogueReadTime(text)
}
function hideToast(){toast.classList.remove('show')}
function notify(text:string){toast.textContent=text;toast.classList.add('show');toastT=2.6}
function setState(s:State){state=s;menu.classList.toggle('hidden',s!=='menu');pause.classList.toggle('hidden',s!=='paused');complete.classList.toggle('hidden',s!=='complete')}
const ethanVoice=new Audio('https://heygen-resources-prod.s3.amazonaws.com/text_to_speech/5788fc5504124de0bc3d547601a6be7a/99b8fc8814ac42c48b2b25784ca37070/id%3D16cc7eb81fd44bcea33b300ac1c9f62e.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20261226T104819Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=b6953da8d21585964451807e4ea96f383055cfbe78171607d9d402e7475d4ba8');ethanVoice.volume=.95;
ethanVoice.preload='auto';
ethanVoice.addEventListener('ended',()=>{voiceActive=false;dialogueT=1.25;if(pendingDialogue){const next=pendingDialogue;pendingDialogue=null;window.setTimeout(()=>say(next),1300)}});
ethanVoice.addEventListener('error',()=>{voiceActive=false;dialogueT=dialogueReadTime(line.textContent||'');notify('VOICE FILE UNAVAILABLE // SUBTITLES CONTINUE');if(pendingDialogue){const next=pendingDialogue;pendingDialogue=null;window.setTimeout(()=>say(next),dialogueT*1000+300)}});

function begin(){if(!lobbyReady)return;initGameAudio();player.x=0;player.z=elevator.position.z;player.yaw=lobbyFallback?0:Math.PI;setState('descent');sound('ambience',.25,true);const intro='Contract maintenance. Power systems, access controls, whatever they put on the work order. Finish the repairs, submit the report, collect the payment. That is the agreement.';pendingDialogue=null;line.textContent=intro;dialogue.classList.remove('hidden');dialogueT=0;ethanVoice.currentTime=0;voiceActive=true;void ethanVoice.play().catch(()=>{voiceActive=false;dialogueT=dialogueReadTime(intro);notify('VOICE FILE UNAVAILABLE // SUBTITLES CONTINUE')});objective.textContent='Descending to the Intake Concourse.'}
function resume(){setState('playing');try{renderer.domElement.requestPointerLock?.()}catch{}}
renderer.domElement.addEventListener('click',()=>{if(state==='playing')try{renderer.domElement.requestPointerLock?.()}catch{}});
$('#begin').addEventListener('click',begin);$('#resume').addEventListener('click',resume);
$('#continue').addEventListener('click',()=>{setState('playing');notify('RESEARCH SECTOR B // ACCESS ROUTE OPEN')});
function blocked(x:number,z:number){if(lobbyFallback){if(x< -13.7||x>13.7||z>24.3||z< -43.7)return true}else{if(x< -6.15||x>6.15||z>16.7||z< -7.55)return true;if(!gateOpen&&z>gatePosition.z-.32&&z<gatePosition.z+.32&&Math.abs(x-gatePosition.x)<2.55)return true}for(const b of colliders){const q=new THREE.Box3(new THREE.Vector3(x-.29,.1,z-.29),new THREE.Vector3(x+.29,1.9,z+.29));if(q.intersectsBox(b))return true}return false}
function interact(){if(!gotCard&&Math.hypot(player.x-cardPos.x,player.z-cardPos.z)<2.35){gotCard=true;card.visible=false;objective.textContent='Present your credential at the Intake Concourse security portal.';notify('MAINTENANCE CREDENTIAL ACQUIRED');sound('door',.4);say('Maintenance access. Finally, something in this place works.');return}
 if(Math.hypot(player.x-terminalPos.x,player.z-terminalPos.z)<2.8){if(!gotCard){notify('ACCESS DENIED // CREDENTIAL REQUIRED');return}gateOpen=true;objective.textContent='Proceed through the security bulkhead into the restricted wing.';notify('SECURITY BULKHEAD RELEASED');sound('door',.6);say('That is not on the floor plan.');return}notify('NOTHING WITHIN REACH')}
function key(e:KeyboardEvent){const k=e.code;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();held.add(k);if(e.repeat)return;if(k==='Backquote'){if(state==='playing')setState('paused');else if(state==='paused')resume();return}if(state!=='playing')return;if(k==='KeyF'){torch=!torch;$('#torch').innerHTML='FLASHLIGHT <b>'+(torch?'ON':'OFF')+'</b>';notify(torch?'FLASHLIGHT ON':'FLASHLIGHT OFF')}if(k==='KeyE')interact()}
window.addEventListener('keydown',key);window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',()=>{held.clear();stopSteps();lastMouseX=null;lastMouseY=null});
let lastMouseX:number|null=null,lastMouseY:number|null=null;
document.addEventListener('pointermove',e=>{if(state!=='playing')return;let dx=0,dy=0;if(document.pointerLockElement===renderer.domElement){dx=e.movementX;dy=e.movementY}else if(e.pointerType==='mouse'){if(lastMouseX!==null){dx=e.clientX-lastMouseX;dy=e.clientY-(lastMouseY??e.clientY)}lastMouseX=e.clientX;lastMouseY=e.clientY}else{return}player.yaw-=dx*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch-dy*.0018,-1.1,1.1)});
document.addEventListener('pointerlockchange',()=>{lastMouseX=null;lastMouseY=null});
function updatePlayer(dt:number){const f=Number(held.has('KeyW')||held.has('ArrowUp'))-Number(held.has('KeyS')||held.has('ArrowDown'));const s=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));const moving=!!(f||s),run=moving&&(held.has('ShiftLeft')||held.has('ShiftRight'))&&player.stamina>0;if(run)player.stamina=Math.max(0,player.stamina-dt*23);else player.stamina=Math.min(100,player.stamina+dt*15);const v=run?5.3:3.45;const d=new THREE.Vector3(s,0,-f);if(d.lengthSq())d.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw);const nx=player.x+d.x*v*dt,nz=player.z+d.z*v*dt;if(!blocked(nx,player.z))player.x=nx;if(!blocked(player.x,nz))player.z=nz;if(moving){stepClock-=dt;if(stepClock<=0){playFootstep(run);stepClock=run?.31:.48}}else stopSteps();camera.position.set(player.x,1.72,player.z);camera.rotation.order='YXZ';camera.rotation.set(player.pitch,player.yaw,0);camera.updateMatrixWorld();camera.getWorldPosition(flashlight.position);camera.getWorldDirection(new THREE.Vector3()).normalize();const dir=new THREE.Vector3();camera.getWorldDirection(dir);flashlight.target.position.copy(flashlight.position).addScaledVector(dir,17);fill.position.copy(flashlight.position).addScaledVector(dir,1.2);if(torch){battery=Math.max(0,battery-dt*.2);flashlight.intensity=battery>0?260:0;fill.intensity=battery>0?4:0;if(!battery){torch=false;notify('FLASHLIGHT BATTERY DEPLETED')}}else{flashlight.intensity=0;fill.intensity=0}$('#battery').textContent='BATTERY '+Math.round(battery)+'%'}
function frame(now:number){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;const t=now*.001;
 if(state==='descent'){liftT=Math.min(1,liftT+dt/7.5);elevator.position.y=6*(1-THREE.MathUtils.smoothstep(liftT,0,1));camera.position.set(0,elevator.position.y+1.72,elevator.position.z);camera.rotation.set(0,lobbyFallback?0:Math.PI,0);if(liftT>.94){doors=THREE.MathUtils.damp(doors,1,1.6,dt);lDoor.position.x=-.72-doors*1.35;rDoor.position.x=.72+doors*1.35}if(liftT>=1&&doors>.96){setState('playing');player.z=elevator.position.z;player.yaw=lobbyFallback?0:Math.PI;camera.position.set(0,1.72,elevator.position.z);camera.rotation.set(0,lobbyFallback?0:Math.PI,0);objective.textContent='Exit the elevator and inspect the Intake Concourse reception.';say('The access plans said the service lift stopped two levels above this.');}}
 if(state==='playing'){updatePlayer(dt);if(gateOpen){gateT=THREE.MathUtils.damp(gateT,1,1.5,dt);gL.position.x=-2.05-gateT*3.2;gR.position.x=2.05+gateT*3.2;if(gateT>.96&&(lobbyFallback?player.z< -42:player.z>14.1)){setState('complete');document.exitPointerLock?.()}}if((lobbyFallback?player.z<12:player.z> -5.5)&&objective.textContent.startsWith('Exit the elevator'))objective.textContent='Retrieve your maintenance credential from reception.';if(!gotCard&&Math.hypot(player.x-cardPos.x,player.z-cardPos.z)<2.3){prompt.textContent='[ E ]  PICK UP MAINTENANCE CREDENTIAL';prompt.classList.add('show')}else if(Math.hypot(player.x-terminalPos.x,player.z-terminalPos.z)<2.6){prompt.textContent=gotCard?'[ E ]  UNLOCK SECURITY PORTAL':'[ E ]  ACCESS DENIED';prompt.classList.add('show')}else prompt.classList.remove('show')}
 for(let i=0;i<lamps.length;i++){const l=lamps[i];if(l.userData.blink){const p=Math.sin(t*7+l.userData.phase);const dropout=Math.sin(t*2.3+l.userData.phase*2)>.94?.08:1;l.intensity=l.userData.base*(.7+.3*p)*dropout}}
 if(!bootHidden&&lobbyReady){bootHidden=true;window.setTimeout(()=>boot.classList.add('boot-out'),450)}if(toastT>0){toastT-=dt;if(toastT<=0)hideToast()}if(dialogueT>0){dialogueT-=dt;if(dialogueT<=0)dialogue.classList.add('hidden')}
 renderer.render(scene,camera)}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min((devicePixelRatio||1)*Math.min(QUALITY_LEVEL/5,1.5),2))});
requestAnimationFrame(frame);
