import * as THREE from 'three';
import './style.css';

type State = 'menu'|'descent'|'playing'|'paused'|'complete';
const root=document.querySelector<HTMLDivElement>('#game');
if(!root) throw new Error('Missing game root');
root.innerHTML=`
<canvas id="world"></canvas><section id="boot" class="boot"><div class="boot-mark">BLACKSITE <i>:</i> ECHO</div><div class="boot-center"><small>BLACKSITE-09 / SECURE ENVIRONMENT</small><h2>INITIALIZING<br><em>FACILITY SYSTEMS</em></h2><div class="boot-track"><i></i></div><div class="boot-status">CALIBRATING OPTICS <span>07</span></div></div><div class="boot-foot"><span>CONTRACTOR ACCESS // ETHAN COLE</span><span>PLEASE WAIT</span></div></section><div class="grain"></div><div class="vignette"></div>
<header class="hud"><b>BLACKSITE <i>:</i> ECHO</b><span>BLACKSITE-09 / MAINTENANCE DIVISION</span></header>
<section class="objective"><small>ACTIVE ASSIGNMENT <i></i></small><p id="objective">Awaiting elevator arrival.</p></section>
<div id="crosshair"></div><div id="prompt"></div>
<footer class="foot"><span>ETHAN COLE / CONTRACTOR</span><span id="torch">FLASHLIGHT <b>OFF</b></span><span id="battery">BATTERY 100%</span></footer>
<section id="menu" class="screen menu">
 <div class="menu-shade"></div><div class="menu-top"><span>AXLIGHT INDUSTRIES</span><b>BLACKSITE <i>:</i> ECHO</b><small>FACILITY 09 // RESTRICTED</small></div>
 <div class="menu-copy"><small>AN ATMOSPHERIC SURVIVAL HORROR EXPERIENCE</small><h1>BLACKSITE<br><em>ECHO</em></h1><p>Some jobs aren't worth the money.</p><button id="begin">BEGIN CONTRACT <b>↗</b></button><div class="controls">WASD MOVE <span>•</span> MOUSE LOOK <span>•</span> E INTERACT <span>•</span> SHIFT SPRINT <span>•</span> F FLASHLIGHT <span>•</span> &#96; PAUSE</div></div>
 <div class="menu-stamp"><b>09</b><span>CONTAINMENT STATUS<br><i>UNVERIFIED</i></span></div>
 <div class="menu-bottom"><span>CONTRACTOR: ETHAN COLE</span><span>FACILITY ENTRY — 23:47</span><span>BUILD 02.0 / INTERNAL PROTOTYPE</span></div>
</section>
<section id="pause" class="screen pause hidden"><div class="pause-panel"><small>BLACKSITE-09 // CONTRACT ON HOLD</small><h2>CONTRACT<br><em>PAUSED</em></h2><p>The facility is still listening.</p><button id="resume">RESUME CONTRACT <b>↗</b></button><span>PRESS &#96; TO RETURN</span></div></section>
<section id="complete" class="screen pause hidden"><div class="pause-panel"><small>SECURITY OVERRIDE ACCEPTED</small><h2>SECTOR B<br><em>UNSEALED</em></h2><p>The corridor beyond the door is not on your maintenance map.</p><button id="continue">CONTINUE <b>↗</b></button></div></section>
<div id="toast"></div><div id="dialogue" class="dialogue hidden"><small>ETHAN COLE</small><p id="line"></p></div>
`;
const $=<T extends HTMLElement>(s:string)=>{const e=root!.querySelector<T>(s);if(!e)throw Error('UI '+s);return e};
const boot=$('#boot');let bootHidden=false;const menu=$('#menu'),pause=$('#pause'),complete=$('#complete'),objective=$('#objective'),prompt=$('#prompt'),toast=$('#toast'),dialogue=$('#dialogue'),line=$('#line');
const scene=new THREE.Scene();scene.background=new THREE.Color('#080d0d');scene.fog=new THREE.FogExp2('#101614',.021);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.08,120);
const renderer=new THREE.WebGLRenderer({canvas:$('#world') as HTMLCanvasElement,antialias:true,powerPreference:'high-performance'});
const mem=(navigator as Navigator&{deviceMemory?:number}).deviceMemory??4,low=mem<=4||(navigator.hardwareConcurrency||4)<=4;
const QUALITY_LEVEL=7;renderer.setPixelRatio(Math.min((devicePixelRatio||1)*Math.min(QUALITY_LEVEL/5,1.5),2));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=!low;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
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
// The whole corridor is built to a single 4.6m ceiling grid; fixtures share a centreline.
box(world,'corridor floor',0,-.18,-17,12.4,.36,86,floorMat);
box(world,'corridor ceiling',0,4.75,-17,12.4,.35,86,dark);
box(world,'left structural wall',-6.15,2.25,-17,.42,4.5,86,concrete);
box(world,'right structural wall',6.15,2.25,-17,.42,4.5,86,concrete);
// Repeated structural bays, wall panels, conduit and skirting are aligned to a 6m module.
for(const z of [-45,-39,-33,-27,-21,-15,-9,-3,3,9,15,21]){
 for(const side of [-1,1]){
  const x=side*5.91;
  box(world,'column pier',x,2.25,z,.22,4.5,.32,metal);
  box(world,'wall inset panel',side*5.91,2.5,z+2.65,.035,3.1,4.9,paint);
  box(world,'wall kick plate',side*5.89,.17,z+2.65,.07,.28,4.9,dark);
  box(world,'wall label plate',side*5.84,3.55,z+2.65,.04,.38,1.25,dark);
  box(world,'label indicator',side*5.8,3.55,z+2.65,.045,.07,.42,amber);
 }
}
// Pipe racks, clamps and cable trays follow the ceiling grid.
for(const x of [-3.5,-2.95,2.95,3.5]){
 cyl(world,'main service pipe',x,4.23,-12,.085,74,metal,'z');
 cyl(world,'return pipe',x+(x<0?-.24:.24),4.02,-12,.052,74,rust,'z');
 for(const z of [-42,-30,-18,-6,6,18]){cyl(world,'pipe coupling',x,4.23,z,.12,.16,rust,'z');}
}
for(const x of [-5.25,5.25]){
 box(world,'cable tray',x,4.42,-12,.32,.12,74,dark);
 for(const z of [-42,-30,-18,-6,6,18])box(world,'tray bracket',x,4.5,z,.08,.22,.08,metal);
}
// Central drainage run and flush service plates, evenly spaced.
box(world,'drain run',0,.015,-12,.22,.035,72,dark);
for(let z=-47;z<=19;z+=3){box(world,'flush access plate',0,.015,z,1.65,.025,.78,metal);box(world,'plate inset',0,.032,z,.9,.012,.48,dark)}
// Wall access doors are inset in each bay, not floating props.
for(const side of [-1,1])for(const z of [-36,-18,0,18]){
 box(world,'door recess',side*5.89,1.95,z,.06,3.8,2.1,dark);
 box(world,'service door',side*5.83,1.95,z,.1,3.55,1.85,metal);
 box(world,'door centre inset',side*5.765,1.95,z,.035,2.8,1.25,dark);
 box(world,'door handle',side*5.72,1.85,z+.57,.04,.38,.07,rust);
 box(world,'door status lamp',side*5.72,2.75,z+.72,.04,.12,.12,red);
}
// Floor edge warning paint and a few worn hazard marks.
for(const side of [-1,1]){box(world,'yellow safety line',side*5.55,.018,-12,.07,.025,70,amber)}
// Light fixtures have identical positions, alternating failed and emergency units.
for(let i=0;i<12;i++){const z=18-i*6;box(world,'ceiling fixture housing',0,4.48,z,2.25,.16,.72,dark);box(world,'diffuser',0,4.385,z,1.8,.035,.42,i===3||i===8?red:white);lamp(0,4.12,z,i===3||i===8?0xc43b2e:0xc7d6c8,i===3||i===8?.55:5.8,i===3||i===8?8:13,i===3||i===8)}
for(const z of [-40,-16,8]){box(world,'red beacon housing',-5.78,4,z,.18,.48,.38,dark);box(world,'red beacon lens',-5.66,4,z,.07,.28,.22,red);lamp(-5.2,3.9,z,0xd02d22,.8,5,true)}
// Elevator shaft opening and a deep black shaft behind the cab.
box(world,'shaft rear',0,2.4,25,7,5,.4,dark);box(world,'shaft left',-3.5,2.4,19.5,.4,5,11,metal);box(world,'shaft right',3.5,2.4,19.5,.4,5,11,metal);
const elevator=new THREE.Group();elevator.position.set(0,6,22);world.add(elevator);
box(elevator,'elevator floor',0,0,0,5.8,.22,5.4,metal);
box(elevator,'elevator ceiling',0,4.35,0,5.8,.2,5.4,dark);
box(elevator,'elevator rear wall',0,2.15,2.55,5.8,4.3,.2,paint);
for(const side of [-1,1]){box(elevator,'elevator side wall',side*2.8,2.15,0,.2,4.3,5.3,metal);box(elevator,'handrail',side*2.65,1.18,.65,.08,.08,3.3,rust);for(let z=-2;z<2.5;z+=.42)box(elevator,'wall rib',side*2.68,2.2,z,.05,4,.04,dark)}
box(elevator,'elevator ceiling light',0,4.22,-.2,2.4,.06,.6,white);const liftLamp=new THREE.PointLight(0xd3e0d2,4.2,8,2);liftLamp.position.set(0,3.95,-.2);elevator.add(liftLamp);
box(elevator,'elevator control console',2.66,2.1,-1.3,.12,1.25,.5,dark);
for(let i=0;i<5;i++){box(elevator,'elevator floor button',2.58,1.7+i*.18,-1.08,.05,.075,.1,i===4?amber:metal)}
// Two heavy door leaves slide into the side pockets when the lift reaches its floor.
const liftDoors=new THREE.Group();elevator.add(liftDoors);
const lDoor=box(liftDoors,'left lift door',-.72,2.15,-2.57,1.42,4.25,.18,metal,true),rDoor=box(liftDoors,'right lift door',.72,2.15,-2.57,1.42,4.25,.18,metal,true);
for(const d of [lDoor,rDoor]){box(d,'door inset',0,0,.1,.98,3.6,.025,dark)}
box(world,'elevator landing threshold',0,.12,19.25,3.2,.22,.8,metal);
for(const side of [-1,1])box(world,'landing jamb',side*1.65,2.2,19.05,.24,4.4,.3,rust);
// Far corridor bulkhead and security terminal.
box(world,'far bulkhead',0,2.3,-50,12.4,4.6,.6,dark);
const gate=new THREE.Group();gate.position.set(0,0,-49.55);world.add(gate);
box(gate,'blast frame',0,2.25,0,7.2,4.5,.7,metal);
const gL=new THREE.Group(),gR=new THREE.Group();gL.position.x=-1.65;gR.position.x=1.65;gate.add(gL,gR);
for(const [g,sgn] of [[gL,-1],[gR,1]] as const){box(g,'blast leaf',0,2.1,0,3.25,4.15,.36,paint);box(g,'armour inset',0,2.1,.2,2.65,3.5,.06,dark);for(let y=.5;y<4;y+=.55)box(g,'armour rib',sgn*1.12,y,.24,.06,.08,.08,metal)}
box(world,'security terminal',4.85,1.35,-47.8,.65,1.55,.34,dark,true);box(world,'terminal screen',4.85,1.7,-47.6,.48,.62,.04,red);lamp(4.8,2,-47,0xb7352c,1.2,5);
const monitor=new THREE.Group();monitor.position.set(-5.78,2.9,-8);world.add(monitor);box(monitor,'monitor casing',0,0,0,.15,1.3,1.8,dark);box(monitor,'monitor glass',.09,0,0,.03,1.12,1.58,glass);for(let i=0;i<5;i++)box(monitor,'monitor data line',.115,-.38+i*.18,0,.018,.025,1.1,amber);
// Utility cart at human scale, placed in a marked maintenance bay.
const cart=new THREE.Group();cart.position.set(-3.85,0,-1);world.add(cart);
box(cart,'cart lower shelf',0,.32,0,1.25,.1,.72,metal);box(cart,'cart upper shelf',0,.92,0,1.25,.1,.72,rust);
for(const x of [-.52,.52])for(const z of [-.27,.27]){cyl(cart,'cart uprights',x,.62,z,.035,.65,metal,'y');const w=new THREE.Mesh(new THREE.TorusGeometry(.105,.027,8,16),rubber);w.position.set(x,.12,z);w.rotation.y=Math.PI/2;cart.add(w)}
box(cart,'tool case',0,1.23,-.02,.66,.42,.5,dark);box(cart,'tool case lid',0,1.45,-.02,.7,.06,.54,metal);
// Realistic plastic credential: rounded corners, dark edge, embedded chip and printed security details.
const card=new THREE.Group();card.position.set(0,1.52,0);cart.add(card);
const cardBase=new THREE.Mesh(new THREE.BoxGeometry(.86,.045,.54),new THREE.MeshStandardMaterial({color:'#d6d5c7',roughness:.4,metalness:.12}));cardBase.position.y=.025;card.add(cardBase);
box(card,'card black band',-.26,.052,0,.22,.009,.54,dark);box(card,'card chip',.18,.053,.1,.16,.01,.13,amber);
for(let i=0;i<3;i++)box(card,'card printed line',.16,.053,-.12+i*.07,.28-i*.035,.008,.018,metal);
const cardPos=new THREE.Vector3(-3.85,1.52,-1);
coll(-3.85,-1,1.25,.75);coll(4.85,-47.8,.9,.6);
const player={x:0,z:21.2,yaw:0,pitch:0,stamina:100};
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
function speakFallback(text:string){if(!('speechSynthesis' in window))return;window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='en-US';utterance.rate=.9;utterance.pitch=.78;utterance.volume=1;const choose=()=>{const voices=window.speechSynthesis.getVoices();const preferred=voices.find(v=>/^en-US/i.test(v.lang)&&/male|david|mark|daniel|guy|aaron/i.test(v.name))||voices.find(v=>/^en-US/i.test(v.lang))||voices.find(v=>/^en/i.test(v.lang));if(preferred)utterance.voice=preferred;window.speechSynthesis.speak(utterance)};if(window.speechSynthesis.getVoices().length)choose();else{window.speechSynthesis.addEventListener('voiceschanged',choose,{once:true});window.setTimeout(()=>{if(utterance.voice===null)choose()},900)}}
function say(text:string){line.textContent=text;dialogue.classList.remove('hidden');dialogueT=6;speakFallback(text)}
function hideToast(){toast.classList.remove('show')}
function notify(text:string){toast.textContent=text;toast.classList.add('show');toastT=2.6}
function setState(s:State){state=s;menu.classList.toggle('hidden',s!=='menu');pause.classList.toggle('hidden',s!=='paused');complete.classList.toggle('hidden',s!=='complete')}
const ethanVoice=new Audio('https://heygen-resources-prod.s3.amazonaws.com/text_to_speech/5788fc5504124de0bc3d547601a6be7a/99b8fc8814ac42c48b2b25784ca37070/id%3D16cc7eb81fd44bcea33b300ac1c9f62e.mp3?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA3FLD4S3A4KKUO6OV%2F20261226%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20261226T104819Z&X-Amz-Expires=604800&X-Amz-SignedHeaders=host&X-Amz-Signature=b6953da8d21585964451807e4ea96f383055cfbe78171607d9d402e7475d4ba8');ethanVoice.volume=.95;
function begin(){initGameAudio();setState('descent');sound('ambience',.25,true);const intro='Contract maintenance. Power systems, access controls, whatever they put on the work order. Finish the repairs, submit the report, collect the payment. That is the agreement.';line.textContent=intro;dialogue.classList.remove('hidden');dialogueT=9;window.speechSynthesis?.cancel();let voiceStarted=false;const fallbackTimer=window.setTimeout(()=>{if(!voiceStarted)speakFallback(intro)},850);ethanVoice.currentTime=0;ethanVoice.onplaying=()=>{voiceStarted=true;clearTimeout(fallbackTimer)};ethanVoice.onerror=()=>{clearTimeout(fallbackTimer);speakFallback(intro)};void ethanVoice.play().catch(()=>{clearTimeout(fallbackTimer);speakFallback(intro)});objective.textContent='Descending to BLACKSITE-09. Awaiting arrival at the maintenance level.'}
function resume(){setState('playing');try{renderer.domElement.requestPointerLock?.()}catch{}}
renderer.domElement.addEventListener('click',()=>{if(state==='playing')try{renderer.domElement.requestPointerLock?.()}catch{}});
$('#begin').addEventListener('click',begin);$('#resume').addEventListener('click',resume);
$('#continue').addEventListener('click',()=>{setState('playing');notify('RESEARCH SECTOR B // RADIO SIGNAL LOST')});
function blocked(x:number,z:number){if(x< -5.55||x>5.55||z>24.3||z< -53.5)return true;for(const b of colliders){const q=new THREE.Box3(new THREE.Vector3(x-.29,.1,z-.29),new THREE.Vector3(x+.29,1.9,z+.29));if(q.intersectsBox(b))return true}return false}
function interact(){if(!gotCard&&Math.hypot(player.x-cardPos.x,player.z-cardPos.z)<2.3){gotCard=true;card.visible=false;objective.textContent='Use the maintenance card at the security terminal.';notify('MAINTENANCE CREDENTIAL ACQUIRED');sound('door',.4);say('Maintenance access. Finally, something in this place works.');return}
 if(Math.hypot(player.x-4.85,player.z+47.8)<2.6){if(!gotCard){notify('ACCESS DENIED // CREDENTIAL REQUIRED');return}gateOpen=true;objective.textContent='Proceed through the security bulkhead.';notify('SECURITY BULKHEAD RELEASED');sound('door',.6);say('That is not on the floor plan.');return}notify('NOTHING WITHIN REACH')}
function key(e:KeyboardEvent){const k=e.code;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();held.add(k);if(e.repeat)return;if(k==='Backquote'){if(state==='playing')setState('paused');else if(state==='paused')resume();return}if(state!=='playing')return;if(k==='KeyF'){torch=!torch;$('#torch').innerHTML='FLASHLIGHT <b>'+(torch?'ON':'OFF')+'</b>';notify(torch?'FLASHLIGHT ON':'FLASHLIGHT OFF')}if(k==='KeyE')interact()}
window.addEventListener('keydown',key);window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',()=>{held.clear();stopSteps();lastMouseX=null;lastMouseY=null});
let lastMouseX:number|null=null,lastMouseY:number|null=null;
document.addEventListener('pointermove',e=>{if(state!=='playing')return;let dx=0,dy=0;if(document.pointerLockElement===renderer.domElement){dx=e.movementX;dy=e.movementY}else if(e.pointerType==='mouse'){if(lastMouseX!==null){dx=e.clientX-lastMouseX;dy=e.clientY-(lastMouseY??e.clientY)}lastMouseX=e.clientX;lastMouseY=e.clientY}else{return}player.yaw-=dx*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch-dy*.0018,-1.1,1.1)});
document.addEventListener('pointerlockchange',()=>{lastMouseX=null;lastMouseY=null});
function updatePlayer(dt:number){const f=Number(held.has('KeyW')||held.has('ArrowUp'))-Number(held.has('KeyS')||held.has('ArrowDown'));const s=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));const moving=!!(f||s),run=moving&&(held.has('ShiftLeft')||held.has('ShiftRight'))&&player.stamina>0;if(run)player.stamina=Math.max(0,player.stamina-dt*23);else player.stamina=Math.min(100,player.stamina+dt*15);const v=run?5.3:3.45;const d=new THREE.Vector3(s,0,-f);if(d.lengthSq())d.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw);const nx=player.x+d.x*v*dt,nz=player.z+d.z*v*dt;if(!blocked(nx,player.z))player.x=nx;if(!blocked(player.x,nz))player.z=nz;if(moving){stepClock-=dt;if(stepClock<=0){playFootstep(run);stepClock=run?.31:.48}}else stopSteps();camera.position.set(player.x,1.72,player.z);camera.rotation.order='YXZ';camera.rotation.set(player.pitch,player.yaw,0);camera.updateMatrixWorld();camera.getWorldPosition(flashlight.position);camera.getWorldDirection(new THREE.Vector3()).normalize();const dir=new THREE.Vector3();camera.getWorldDirection(dir);flashlight.target.position.copy(flashlight.position).addScaledVector(dir,17);fill.position.copy(flashlight.position).addScaledVector(dir,1.2);if(torch){battery=Math.max(0,battery-dt*.2);flashlight.intensity=battery>0?260:0;fill.intensity=battery>0?4:0;if(!battery){torch=false;notify('FLASHLIGHT BATTERY DEPLETED')}}else{flashlight.intensity=0;fill.intensity=0}$('#battery').textContent='BATTERY '+Math.round(battery)+'%'}
function frame(now:number){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;const t=now*.001;
 if(state==='descent'){liftT=Math.min(1,liftT+dt/7.5);elevator.position.y=6*(1-THREE.MathUtils.smoothstep(liftT,0,1));camera.position.set(0,elevator.position.y+1.72,21.2);camera.rotation.set(0,0,0);if(liftT>.94){doors=THREE.MathUtils.damp(doors,1,1.6,dt);lDoor.position.x=-.72-doors*1.35;rDoor.position.x=.72+doors*1.35}if(liftT>=1&&doors>.96){setState('playing');player.z=21.2;camera.position.set(0,1.72,21.2);objective.textContent='Exit the elevator and inspect the maintenance corridor.';say('The access plans said the service lift stopped two levels above this.');}}
 if(state==='playing'){updatePlayer(dt);if(gateOpen){gateT=THREE.MathUtils.damp(gateT,1,1.5,dt);gL.position.x=-1.65-gateT*3;gR.position.x=1.65+gateT*3;if(gateT>.96&&player.z< -51){setState('complete');document.exitPointerLock?.()}}if(player.z<12&&objective.textContent.startsWith('Exit the elevator'))objective.textContent='Find the maintenance access card.';if(!gotCard&&Math.hypot(player.x-cardPos.x,player.z-cardPos.z)<2.3){prompt.textContent='[ E ]  PICK UP MAINTENANCE CREDENTIAL';prompt.classList.add('show')}else if(Math.hypot(player.x-4.85,player.z+47.8)<2.6){prompt.textContent=gotCard?'[ E ]  UNLOCK SECURITY BULKHEAD':'[ E ]  ACCESS DENIED';prompt.classList.add('show')}else prompt.classList.remove('show')}
 for(let i=0;i<lamps.length;i++){const l=lamps[i];if(l.userData.blink){const p=Math.sin(t*7+l.userData.phase);const dropout=Math.sin(t*2.3+l.userData.phase*2)>.94?.08:1;l.intensity=l.userData.base*(.7+.3*p)*dropout}}
 if(!bootHidden){bootHidden=true;window.setTimeout(()=>boot.classList.add('boot-out'),650)}if(toastT>0){toastT-=dt;if(toastT<=0)hideToast()}if(dialogueT>0){dialogueT-=dt;if(dialogueT<=0)dialogue.classList.add('hidden')}
 renderer.render(scene,camera)}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min((devicePixelRatio||1)*Math.min(QUALITY_LEVEL/5,1.5),2))});
requestAnimationFrame(frame);
