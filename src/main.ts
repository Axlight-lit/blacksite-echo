import * as THREE from 'three';
import './style.css';
type Mode='menu'|'descent'|'playing'|'paused'|'ended';
const root=document.querySelector<HTMLDivElement>('#game');if(!root)throw Error('Missing game root');
root.innerHTML=`<canvas id="world"></canvas><div class="grain"></div><div class="vignette"></div>
<header class="brand">BLACKSITE <i>:</i> ECHO <span>BLACKSITE-09 / SUBLEVEL INTAKE</span></header>
<section id="menu" class="screen menu"><div class="menu-copy"><small> A CONTRACTOR'S FIRST NIGHT / BLACKSITE-09</small><h1>BLACKSITE<br><em>ECHO</em></h1><p>Some jobs aren't worth the money.</p><div class="meta">LOCATION <b>BLACKSITE-09</b>　　ASSIGNMENT <b>MAINTENANCE CONTRACT</b></div><button id="start">BEGIN DESCENT <b>↗</b></button><label>WASD MOVE · MOUSE LOOK · E INTERACT · SHIFT SPRINT · F FLASHLIGHT · \` PAUSE</label></div><aside>09<hr>REMOTE RESEARCH COMPLEX<br>ACCESS RESTRICTED<br>CONTAINMENT STATUS: UNKNOWN</aside><footer>ETHAN COLE / CONTRACTOR <span>AXLIGHT INTERACTIVE</span></footer></section>
<section id="pause" class="screen modal hidden"><div class="panel"><small>BLACKSITE-09 / SESSION SUSPENDED</small><h2>CONTRACT<br><em>ON HOLD</em></h2><p>The facility is still listening.</p><button id="resume">RESUME CONTRACT <b>↗</b></button></div></section>
<section id="end" class="screen modal hidden"><div class="panel"><small>ACCESS CONTROL / BLACKSITE-09</small><h2>ROUTE<br><em>UNSEALED</em></h2><p>The corridor beyond the security door is not listed on your work order.</p><button id="again">RETURN TO TITLE <b>↗</b></button></div></section>
<div class="hud"><div><small>ACTIVE ASSIGNMENT</small><p id="objective">Awaiting elevator arrival.</p></div><span id="status">FLASHLIGHT OFF</span></div><div id="crosshair"></div><div id="prompt"></div><div id="subtitle"></div><div id="toast"></div>`;
const $=<T extends HTMLElement>(s:string)=>{const e=root!.querySelector<T>(s);if(!e)throw Error(s);return e};
const menu=$('#menu'),pause=$('#pause'),end=$('#end'),objective=$('#objective'),prompt=$('#prompt');
const scene=new THREE.Scene();scene.background=new THREE.Color('#090f0d');scene.fog=new THREE.FogExp2('#090f0d',.022);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.08,100);
const renderer=new THREE.WebGLRenderer({canvas:$('#world') as HTMLCanvasElement,antialias:false,powerPreference:'high-performance'});
const memory=(navigator as Navigator&{deviceMemory?:number}).deviceMemory??4,scale=memory<=4?Math.min(devicePixelRatio,.9):Math.min(devicePixelRatio,1.25);
renderer.setPixelRatio(scale);renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const world=new THREE.Group();scene.add(world);
const material=(c:string,r=.8,m=0,e?:string)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...(e?{emissive:e,emissiveIntensity:.8}:{})});
const concrete=material('#59625c',.96),floor=material('#39433e',.42,.16),steel=material('#69746e',.34,.8),dark=material('#151e1a',.72,.2),amber=material('#bd8243',.35,.3,'#714019'),cyan=material('#a8d8cc',.3,.1,'#68b7a8'),red=material('#873d34',.5,.2,'#5b1b16');
function box(p:THREE.Object3D,n:string,x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.name=n;o.position.set(x,y,z);p.add(o);return o}
function lamp(x:number,y:number,z:number,c:number,i:number,range:number){const l=new THREE.PointLight(c,i,range,2);l.position.set(x,y,z);scene.add(l)}
scene.add(new THREE.HemisphereLight(0x9aaba1,0x151b18,.4));const key=new THREE.DirectionalLight(0xb8c6bb,.45);key.position.set(-5,12,8);scene.add(key);
// Elevator — opening location.
const lift=new THREE.Group();world.add(lift);
box(lift,'lift floor',0,0,0,5.4,.22,5.2,steel);box(lift,'lift ceiling',0,4.1,0,5.4,.18,5.2,dark);box(lift,'rear panel',0,2.05,2.48,5.4,4.1,.18,concrete);
for(const x of [-2.58,2.58]){box(lift,'side wall',x,2.05,0,.18,4.1,5,steel);box(lift,'handrail',x*.94,1.1,.2,.07,.07,3.6,amber)}
box(lift,'ceiling diffuser',0,4,-.3,2.1,.04,.7,cyan);lamp(0,3.7,-.2,0xa8d8ce,1.8,8);
box(lift,'inner door left',-.72,2.05,-2.49,1.42,4,.13,steel);box(lift,'inner door right',.72,2.05,-2.49,1.42,4,.13,steel);
// Fresh intake concourse.
const lobby=new THREE.Group();world.add(lobby);lobby.position.z=-22;
box(lobby,'lobby floor',0,-.18,-5,28,.36,34,floor);box(lobby,'lobby ceiling',0,9.2,-5,28,.35,34,dark);box(lobby,'rear wall',0,4.5,-22,28,9,.5,concrete);
for(const x of [-13.8,13.8])box(lobby,'side wall',x,4.5,-5,.4,9,34,concrete);
for(const x of [-12,-8,-4,0,4,8,12])box(lobby,'ceiling beam',x,8.9,-5,.13,.22,33,steel);
for(const z of [-17,-10,-3,4,11]){box(lobby,'light housing',0,8.85,z,5.2,.12,.85,dark);box(lobby,'diffuser',0,8.76,z,4.5,.035,.52,cyan);lamp(0,8.1,z,0x9bcfc4,2,13)}
for(const x of [-12.9,12.9])for(const z of [-17,-9,-1,7]){box(lobby,'structural pier',x,4.5,z,.62,9,.72,steel);box(lobby,'pier foot',x,.25,z,.9,.5,1,dark)}
const reception=new THREE.Group();reception.position.set(-4.5,0,-8);lobby.add(reception);
box(reception,'desk base',0,.62,0,7.2,1.24,1.7,dark);box(reception,'desk front',0,.9,-.88,7.05,.5,.08,steel);box(reception,'countertop',0,1.3,0,7.5,.16,1.95,steel);
for(const x of [-2.2,0,2.2]){box(reception,'monitor base',x,1.43,.25,.65,.06,.42,dark);box(reception,'monitor',x,1.82,.42,.8,.72,.08,dark);box(reception,'screen',x,1.82,.37,.69,.59,.025,cyan)}
const card=new THREE.Group();card.position.set(-6.1,1.42,-7.1);card.rotation.y=-.3;lobby.add(card);
box(card,'maintenance credential',0,0,0,.76,.045,.48,material('#dce2d9',.35,.1));box(card,'credential stripe',0,.026,-.15,.72,.012,.09,red);box(card,'credential chip',.22,.03,.1,.12,.012,.1,amber);
box(lobby,'security frame',0,3.3,-20.7,8.8,6.6,.8,steel);const gate=new THREE.Group();gate.position.set(0,0,-20.3);lobby.add(gate);
const left=box(gate,'left bulkhead leaf',-2.05,2.8,0,4,5.6,.35,steel),right=box(gate,'right bulkhead leaf',2.05,2.8,0,4,5.6,.35,steel);
box(gate,'left inset',-2.05,2.8,.19,3.55,5.1,.06,dark);box(gate,'right inset',2.05,2.8,.19,3.55,5.1,.06,dark);box(lobby,'threshold',0,.08,-20.2,8.2,.16,1.1,amber);
for(const x of [-4.9,4.9]){box(lobby,'portal warning light',x,4.8,-20.2,.12,3.8,.1,red);lamp(x,4.2,-19.6,0xc15d48,.7,5)}
box(lobby,'restricted corridor floor',0,-.15,-29,8,.3,17,floor);box(lobby,'corridor end wall',0,2.6,-37,8,5.2,.35,concrete);
for(const x of [-4.1,4.1])box(lobby,'corridor wall',x,2.6,-29,.3,5.2,17,concrete);
for(const z of [-24,-29,-34]){box(lobby,'warning strip',0,5.05,z,2.4,.06,.16,red);lamp(0,4.4,z,0xb74b3d,.35,5)}
const sign=box(lobby,'intake sign',0,7.1,-21.7,8,.9,.08,dark);const cv=document.createElement('canvas');cv.width=1024;cv.height=180;const cx=cv.getContext('2d')!;cx.fillStyle='#111b18';cx.fillRect(0,0,1024,180);cx.fillStyle='#b65a48';cx.fillRect(30,25,10,130);cx.fillStyle='#dce5dd';cx.font='bold 64px Arial';cx.fillText('INTAKE / SECURITY',70,85);cx.fillStyle='#8fa49a';cx.font='24px monospace';cx.fillText('BLACKSITE-09 / SUBLEVEL 02',72,130);const st=new THREE.CanvasTexture(cv);st.colorSpace=THREE.SRGBColorSpace;sign.material=new THREE.MeshBasicMaterial({map:st});
const flashlight=new THREE.SpotLight(0xd9e8dc,0,30,Math.PI/7,.55,1.4);flashlight.position.set(0,0,0);camera.add(flashlight);scene.add(flashlight.target);const torchFill=new THREE.PointLight(0xcfe5d8,0,6,2);torchFill.position.set(0,0,0);camera.add(torchFill);scene.add(camera);
const player={x:0,z:0,yaw:0,pitch:0};let mode:Mode='menu',descent=0,hasCard=false,unlocked=false,door=0,torch=false,battery=100,toastTime=0,subTime=0;
const held=new Set<string>();let last=performance.now(),mx:number|null=null,my:number|null=null;
function say(t:string){$('#subtitle').textContent=t;$('#subtitle').classList.add('show');subTime=4}
function notify(t:string){$('#toast').textContent=t;$('#toast').classList.add('show');toastTime=2}
function setMode(m:Mode){mode=m;menu.classList.toggle('hidden',m!=='menu');pause.classList.toggle('hidden',m!=='paused');end.classList.toggle('hidden',m!=='ended');if(m!=='playing')document.exitPointerLock?.()}
function begin(){setMode('descent');descent=0;lift.position.set(0,0,0);say('Contract maintenance. Power systems, access controls, whatever they put on the work order. Finish the repairs, submit the report, collect the payment. That is the agreement.')}
$('#start').addEventListener('click',begin);$('#resume').addEventListener('click',()=>setMode('playing'));$('#again').addEventListener('click',()=>setMode('menu'));
function interact(){const p=new THREE.Vector2(player.x,player.z);if(!hasCard&&p.distanceTo(new THREE.Vector2(-6.1,-29.1))<2.5){hasCard=true;card.visible=false;objective.textContent='Use the maintenance credential at the security bulkhead.';notify('MAINTENANCE CREDENTIAL ACQUIRED');say('At least the paperwork is where they said it would be.');return}if(p.distanceTo(new THREE.Vector2(0,-42.5))<3.4){if(!hasCard){notify('ACCESS DENIED / CREDENTIAL REQUIRED');return}unlocked=true;objective.textContent='Proceed through the security bulkhead.';notify('SECURITY BULKHEAD RELEASED');say('That door is heavier than it needs to be.');return}notify('NOTHING WITHIN REACH')}
window.addEventListener('keydown',e=>{if(['KeyW','KeyA','KeyS','KeyD','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();held.add(e.code);if(e.repeat)return;if(e.code==='Backquote'){if(mode==='playing')setMode('paused');else if(mode==='paused')setMode('playing');return}if(mode!=='playing')return;if(e.code==='KeyE')interact();if(e.code==='KeyF'){torch=!torch;$('#status').textContent='FLASHLIGHT '+(torch?'ON':'OFF');notify(torch?'FLASHLIGHT ON':'FLASHLIGHT OFF')}});
window.addEventListener('keyup',e=>held.delete(e.code));
document.addEventListener('pointermove',e=>{if(mode!=='playing')return;let dx=0,dy=0;if(document.pointerLockElement===$('#world')){dx=e.movementX;dy=e.movementY}else if(e.pointerType==='mouse'){if(mx!==null){dx=e.clientX-mx;dy=e.clientY-(my??e.clientY)}mx=e.clientX;my=e.clientY}else return;player.yaw-=dx*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch-dy*.0018,-1.05,1.05)});
document.addEventListener('pointerlockchange',()=>{mx=null;my=null});$('#world').addEventListener('click',()=>{if(mode==='playing')($('#world') as HTMLCanvasElement).requestPointerLock?.()});
function blocked(x:number,z:number){if(z>2.2||x>12.8||x< -12.8||z< -46)return true;if(!unlocked&&z< -41&&Math.abs(x)<4.1)return true;return false}
function update(dt:number){const f=Number(held.has('KeyW'))-Number(held.has('KeyS')),s=Number(held.has('KeyD'))-Number(held.has('KeyA'));if(f||s){const speed=held.has('ShiftLeft')||held.has('ShiftRight')?4.7:3.15,v=new THREE.Vector3(s,0,-f).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw),nx=player.x+v.x*speed*dt,nz=player.z+v.z*speed*dt;if(!blocked(nx,player.z))player.x=nx;if(!blocked(player.x,nz))player.z=nz}
camera.position.set(player.x,1.68,player.z);camera.rotation.order='YXZ';camera.rotation.set(player.pitch,player.yaw,0);camera.updateMatrixWorld(true);const d=new THREE.Vector3();camera.getWorldDirection(d);flashlight.target.position.copy(camera.position).addScaledVector(d,18);flashlight.target.updateMatrixWorld(true);
if(torch){battery=Math.max(0,battery-dt*.12);flashlight.intensity=battery>0?150:0;torchFill.intensity=battery>0?2.8:0;if(!battery){torch=false;$('#status').textContent='FLASHLIGHT OFF';notify('FLASHLIGHT BATTERY DEPLETED')}}else{flashlight.intensity=0;torchFill.intensity=0;}
if(!hasCard&&Math.hypot(player.x+6.1,player.z+29.1)<2.6){prompt.textContent='[ E ] PICK UP MAINTENANCE CREDENTIAL';prompt.classList.add('show')}else if(Math.hypot(player.x,player.z+42.5)<3.5){prompt.textContent=hasCard?'[ E ] AUTHORIZE SECURITY BULKHEAD':'[ E ] ACCESS DENIED';prompt.classList.add('show')}else prompt.classList.remove('show');
if(unlocked){door=THREE.MathUtils.damp(door,1,1.2,dt);left.position.x=-2.05-door*3.5;right.position.x=2.05+door*3.5;if(door>.98&&player.z< -43.8)setMode('ended')}}
function frame(now:number){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;if(mode==='descent'){descent=Math.min(1,descent+dt/7);lift.position.y=-descent*6;camera.position.set(0,lift.position.y+1.68,0);camera.rotation.set(0,0,0);if(descent>=1){setMode('playing');player.z=1.2;objective.textContent='Exit the elevator and inspect the Intake Concourse.';say('The access plans said this level was decommissioned.')}}if(mode==='playing')update(dt);if(toastTime>0&&(toastTime-=dt)<=0)$('#toast').classList.remove('show');if(subTime>0&&(subTime-=dt)<=0)$('#subtitle').classList.remove('show');renderer.render(scene,camera)}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(scale)});requestAnimationFrame(frame);
