import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ASSETS } from './assetManifest';

type Mode = 'title'|'descent'|'playing'|'paused'|'options'|'credits'|'ending';
const app=document.querySelector<HTMLDivElement>('#game');
if(!app)throw new Error('Missing #game root');
app.innerHTML=[
'<canvas id="view"></canvas><div class="grain"></div><div class="vignette"></div><div class="edge-frame"></div>',
'<header class="game-brand"><div class="brand-symbol">B<span>/</span>E</div><div><b>BLACKSITE <i>:</i> ECHO</b><small>BLACKSITE-09 / RESEARCH DIVISION</small></div><span class="build-tag">FIELD BUILD 0.2</span></header>',
'<section id="title-screen" class="screen title-screen"><div class="title-topline"><span>CLASSIFIED FACILITY / ACCESS LEVEL 02</span><span>REMOTE SITE / NORTH SECTOR</span></div><div class="title-copy"><div class="eyebrow"><i></i> CONTRACTOR INTAKE // PERSONNEL VERIFIED</div><h1>BLACKSITE<span>:</span><br><em>ECHO</em></h1><p class="tagline">Some jobs are not worth the money.</p><div class="title-divider"></div><div class="contract-grid"><div><small>ASSIGNED TECHNICIAN</small><b>ETHAN COLE</b></div><div><small>CONTRACT</small><b>MAINTENANCE / SYSTEMS</b></div><div><small>FACILITY</small><b>BLACKSITE-09</b></div></div><div class="title-actions"><button id="new-game" class="action-primary"><span>START CONTRACT</span><b>↗</b></button><button id="open-options" class="action-secondary">OPTIONS</button><button id="open-credits" class="action-secondary">CREDITS</button></div><div class="title-footnote"><span>HEADPHONES RECOMMENDED</span><i></i><span>KEYBOARD + MOUSE</span><i></i><span>BACKTICK TO PAUSE</span></div></div><aside class="title-side"><div class="side-number">09</div><div class="side-rule"></div><b>RESEARCH COMPLEX</b><span>CONTAINMENT STATUS <em>UNKNOWN</em></span><span>LAST UPLINK <strong>04:17:09</strong></span><div class="signal-meter"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><small>UPLINK INTEGRITY / 04%</small></aside><footer class="screen-footer"><span>AXLIGHT INTERACTIVE</span><span>THE FACILITY IS LISTENING</span><span>© 2026 / BLACKSITE-09</span></footer></section>',
'<section id="pause-screen" class="screen pause-screen hidden"><div class="pause-layout"><div class="pause-main"><div class="eyebrow"><i class="amber-dot"></i> SESSION SUSPENDED / LOCAL HOLD</div><h2>PAUSED<span>.</span></h2><p>The lights are still on. Something is still moving.</p><button id="resume-game" class="action-primary"><span>RETURN TO FACILITY</span><b>↗</b></button><button id="pause-options" class="action-secondary">OPTIONS</button><button id="return-title" class="action-secondary">ABANDON CONTRACT</button></div><div class="field-card"><div class="card-heading"><b>FIELD REFERENCE</b><span>COLE / 001</span></div><div class="key-row"><kbd>W A S D</kbd><span>MOVE</span></div><div class="key-row"><kbd>MOUSE</kbd><span>LOOK</span></div><div class="key-row"><kbd>E</kbd><span>INTERACT</span></div><div class="key-row"><kbd>SHIFT</kbd><span>SPRINT</span></div><div class="key-row"><kbd>F</kbd><span>FLASHLIGHT</span></div><div class="key-row"><kbd>&#96;</kbd><span>PAUSE / RESUME</span></div><div class="card-note"><i></i> ESC ONLY RELEASES MOUSE CONTROL</div></div></div><footer class="screen-footer"><span>BLACKSITE-09</span><span>NO ACTIVE TRANSMISSION</span><span>CONTRACTOR: ETHAN COLE</span></footer></section>',
'<section id="options-screen" class="screen sub-screen hidden"><div class="sub-panel"><div class="eyebrow">SYSTEM CONFIGURATION / LOCAL</div><h2>OPTIONS</h2><label class="setting-row"><span>MASTER VOLUME</span><input id="volume" type="range" min="0" max="1" step=".01" value=".72"><b id="volume-value">72%</b></label><label class="setting-row"><span>MOUSE SENSITIVITY</span><input id="sensitivity" type="range" min=".6" max="2" step=".05" value="1"><b id="sensitivity-value">100%</b></label><label class="setting-row"><span>RENDER QUALITY</span><select id="quality"><option value="balanced">BALANCED</option><option value="performance">PERFORMANCE</option></select></label><label class="check-row"><input id="subtitles" type="checkbox" checked><span>SUBTITLES</span></label><label class="check-row"><input id="reduced-motion" type="checkbox"><span>REDUCED SCREEN MOTION</span></label><button id="options-back" class="action-primary"><span>BACK</span><b>↗</b></button></div></section>',
'<section id="credits-screen" class="screen sub-screen hidden"><div class="sub-panel"><div class="eyebrow">PROJECT RECORD / 09-001</div><h2>CREDITS</h2><p><b>BLACKSITE: ECHO</b><br>Original concept and game direction: Axlight Interactive<br>Engine: Three.js / WebGL<br>Audio: original browser effects and existing project assets<br>Character: Ethan Cole<br>Setting: BLACKSITE-09</p><button id="credits-back" class="action-primary"><span>BACK</span><b>↗</b></button></div></section>',
'<section id="ending-screen" class="screen ending-screen hidden"><div class="ending-panel"><div class="eyebrow">BLACKSITE-09 / SECURITY BULKHEAD</div><h2>ACCESS<br><em>GRANTED.</em></h2><p>The corridor beyond the checkpoint is not listed on your work order.</p><button id="restart" class="action-primary"><span>RETURN TO TITLE</span><b>↗</b></button></div></section>',
'<div id="hud" class="hud hidden"><div class="objective"><small><i></i> CURRENT ASSIGNMENT</small><p id="objective-text">Wait for elevator arrival.</p></div><div class="hud-status"><span id="torch-label">TORCH / OFF</span><div class="battery"><i id="battery-level"></i></div></div></div><div id="crosshair" class="crosshair"><i></i></div><div id="interact-prompt" class="interact-prompt"></div><div id="subtitle" class="subtitle"></div><div id="notice" class="notice"></div><div id="mouse-hint" class="mouse-hint hidden">CLICK TO CAPTURE MOUSE</div>'
].join('');
const $=<T extends HTMLElement>(s:string):T=>{const e=app!.querySelector<T>(s);if(!e)throw new Error('Missing '+s);return e;};
const canvas=$('canvas') as HTMLCanvasElement;
const title=$('#title-screen'),pause=$('#pause-screen'),options=$('#options-screen'),credits=$('#credits-screen'),ending=$('#ending-screen'),hud=$('#hud');
const objective=$('#objective-text'),prompt=$('#interact-prompt'),subtitle=$('#subtitle'),notice=$('#notice'),mouseHint=$('#mouse-hint'),torchLabel=$('#torch-label'),batteryLevel=$('#battery-level');

const scene=new THREE.Scene();scene.background=new THREE.Color(0x070c0a);scene.fog=new THREE.FogExp2(0x080e0b,.022);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.08,90);
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=false;
let quality:'balanced'|'performance'='balanced',pixelScale=.9;
const applyResolution=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.05)*pixelScale);renderer.setSize(innerWidth,innerHeight,false);};
applyResolution();
const controls=new PointerLockControls(camera,canvas);scene.add(camera);camera.position.set(0,1.67,1.15);camera.lookAt(0,1.7,-18);
camera.rotation.order='YXZ';
const world=new THREE.Group();scene.add(world);
const mat=(c:number,r=.84,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const concrete=mat(0x5b625d,.96),floor=mat(0x343b36,.78),steel=mat(0x65706b,.42,.68),dark=mat(0x121a16,.74,.18),rust=mat(0x75483a,.88,.12),black=mat(0x080d0b,.5,.25);
const greenGlow=new THREE.MeshStandardMaterial({color:0x9abfb1,emissive:0x5b8e7c,emissiveIntensity:1.3});
const amber=new THREE.MeshStandardMaterial({color:0xb16b42,emissive:0x71371b,emissiveIntensity:1.1});
const red=new THREE.MeshStandardMaterial({color:0x7c332d,emissive:0x501a16,emissiveIntensity:1.2});
function box(parent:THREE.Object3D,name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:THREE.Material){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.name=name;m.position.set(x,y,z);parent.add(m);return m;}
const hemi=new THREE.HemisphereLight(0x9fb4a8,0x111713,.62);scene.add(hemi);scene.add(new THREE.AmbientLight(0x728078,.2));
const lights:THREE.PointLight[]=[];
function lamp(x:number,y:number,z:number,color:number,intensity:number,range:number){const l=new THREE.PointLight(color,intensity,range,2);l.position.set(x,y,z);scene.add(l);lights.push(l);box(world,'light housing',x,y+.13,z,2.1,.12,.42,dark);box(world,'light diffuser',x,y+.05,z,1.8,.025,.3,new THREE.MeshBasicMaterial({color}));}
const textures=new THREE.TextureLoader();
function texture(url:string,rx:number,ry:number,target:THREE.MeshStandardMaterial){textures.load(url,t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);target.map=t;target.needsUpdate=true;},undefined,()=>console.warn('Optional texture failed:',url));}
texture(ASSETS.floor,7,16,floor);texture(ASSETS.concrete,6,2,concrete);

// Elevator: enclosed start position, doors slide apart after the descent.
const elevator=new THREE.Group();world.add(elevator);
box(elevator,'lift floor',0,0,-.2,5.2,.22,5.2,steel);box(elevator,'lift ceiling',0,4.15,-.2,5.2,.18,5.2,black);box(elevator,'lift rear',0,2.08,2.35,5.2,4.15,.2,concrete);
for(const x of [-2.48,2.48]){box(elevator,'lift side',x,2.08,-.2,.18,4.15,5.1,steel);box(elevator,'handrail',x*.94,1.05,-.15,.07,.07,3.4,amber);}
const liftLeft=box(elevator,'lift door left',-.72,2.08,-2.65,1.42,4,.15,steel),liftRight=box(elevator,'lift door right',.72,2.08,-2.65,1.42,4,.15,steel);
lamp(0,3.85,-.3,0xa9d6c6,1.45,8);

// Intake concourse.
const hall=new THREE.Group();world.add(hall);
box(hall,'hall floor',0,-.18,-18,24,.36,34,floor);box(hall,'hall ceiling',0,8.6,-18,24,.3,34,black);for(const x of [-8,8])box(hall,'hall rear wall',x,4.25,-35,8,8.5,.4,concrete);box(hall,'rear wall header',0,6.95,-35,8,3.1,.4,concrete);
for(const x of [-12,12])box(hall,'hall side wall',x,4.25,-18,.4,8.5,34,concrete);
for(const x of [-10,-6,-2,2,6,10]){box(hall,'ceiling beam',x,8.35,-18,.13,.22,33,steel);box(hall,'service pipe',x,7.95,-18,.1,.1,33,rust);}
for(const z of [-5,-11,-17,-23,-29])lamp(0,8.1,z,0x9fc8b9,1.35,13);
for(const x of [-11.45,11.45])for(const z of [-7,-15,-23,-31]){box(hall,'reinforced pillar',x,4.2,z,.58,8.4,.7,steel);box(hall,'pillar foot',x,.22,z,.82,.44,.92,dark);}
for(const x of [-8.8,8.8]){box(hall,'pipe chase',x,6.9,-18,.42,.48,32,rust);box(hall,'pipe',x,6.55,-18,.09,.09,32,steel);}
const desk=new THREE.Group();desk.position.set(-5,0,-13);hall.add(desk);
box(desk,'reception plinth',0,.68,0,6.2,1.36,1.7,dark);box(desk,'desk face',0,.82,-.87,6,.6,.08,steel);box(desk,'counter',0,1.42,0,6.5,.16,1.9,steel);
for(const x of [-1.9,0,1.9]){box(desk,'monitor body',x,1.95,.38,.86,.86,.12,black);box(desk,'monitor display',x,1.95,.31,.75,.68,.018,greenGlow);box(desk,'keyboard',x,1.52,-.18,.62,.035,.22,dark);}
for(const x of [8.9,10.25]){box(hall,'utility rack',x,2.1,-10,1.15,4.2,.65,dark);for(let y=.8;y<3.7;y+=1.05){box(hall,'shelf',x,y,-9.62,1.2,.08,.8,steel);box(hall,'stored equipment',x,y+.34,-10,.72,.55,.48,rust);}}
for(let i=0;i<12;i++){const d=box(hall,'floor debris',-9.4+(i%4)*.42,.03,-7-Math.floor(i/4)*.55,.24,.05,.18,rust);d.rotation.y=i*1.7;}

// Restricted checkpoint and corridor.
const gate=new THREE.Group();gate.position.set(0,0,-34.4);hall.add(gate);
for(const x of [-5.45,5.45])box(gate,'frame post',x,3.3,0,3.1,6.6,.65,steel);box(gate,'frame header',0,6.15,0,7.8,.9,.65,steel);
const gateLeft=box(gate,'bulkhead left',-1.95,2.85,.06,3.85,5.7,.35,steel),gateRight=box(gate,'bulkhead right',1.95,2.85,.06,3.85,5.7,.35,steel);
box(gate,'bulkhead threshold',0,.08,.12,8,.16,1.2,amber);
for(const x of [-4.55,4.55]){box(gate,'warning strip',x,4.2,.37,.11,3.8,.08,red);lamp(x,4.1,-34.1,0xb34e3f,.45,4);}
const corridor=new THREE.Group();corridor.position.z=-35;hall.add(corridor);
box(corridor,'restricted floor',0,-.16,-7,8,.32,16,floor);box(corridor,'restricted ceiling',0,5.4,-7,8,.25,16,black);box(corridor,'corridor end',0,2.6,-15,8,5.2,.35,concrete);
for(const x of [-4,4])box(corridor,'corridor side',x,2.6,-7,.3,5.2,16,concrete);
for(const z of [-3,-8,-13]){box(corridor,'corridor strip light',0,5.1,z,2.4,.08,.3,greenGlow);lamp(0,4.8,z-35,0x8eb8a9,.4,5);}

// Signage and interactables.
const sign=box(hall,'intake sign',0,7.1,-34.1,7.5,1,.12,black);
const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=180;const ctx=signCanvas.getContext('2d')!;
ctx.fillStyle='#101a15';ctx.fillRect(0,0,1024,180);ctx.fillStyle='#a74b3f';ctx.fillRect(25,20,9,140);ctx.fillStyle='#dce5dc';ctx.font='bold 62px Arial';ctx.fillText('INTAKE / SECURITY',65,83);ctx.fillStyle='#8fa399';ctx.font='25px monospace';ctx.fillText('BLACKSITE-09 / SUBLEVEL 02',68,130);
const signMap=new THREE.CanvasTexture(signCanvas);signMap.colorSpace=THREE.SRGBColorSpace;sign.material=new THREE.MeshBasicMaterial({map:signMap});
const cardGroup=new THREE.Group();cardGroup.position.set(-3.8,1.512,-12.25);cardGroup.rotation.y=-.18;hall.add(cardGroup);
const card=box(cardGroup,'maintenance credential',0,0,0,.17,.012,.11,new THREE.MeshStandardMaterial({color:0xd9ded5,roughness:.42,metalness:.15}));
box(cardGroup,'credential stripe',0,.008,-.033,.17,.003,.022,red);box(cardGroup,'credential chip',.045,.008,.018,.028,.003,.022,amber);
const cardHit=box(cardGroup,'card hit area',0,.1,0,.4,.3,.35,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
cardHit.userData.action='card';cardHit.userData.label='PICK UP MAINTENANCE KEYCARD';
const terminal=box(hall,'access terminal',4.9,1.5,-15.2,.7,2.4,.45,dark);terminal.userData.action='terminal';terminal.userData.label='INSPECT ACCESS TERMINAL';
const gateTarget=box(world,'bulkhead interaction',0,2.6,-34.2,6.4,5.4,.4,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
gateTarget.userData.action='door';gateTarget.userData.label='AUTHORIZE SECURITY BULKHEAD';

// GLB props load asynchronously; fallback geometry keeps the route playable.
const gltf=new GLTFLoader();
let revealEcho=false,echoProp:THREE.Group|null=null;
function loadProp(url:string,x:number,y:number,z:number,height:number,fallback:()=>void,visible=true){gltf.load(url,g=>{const model=g.scene;const bounds=new THREE.Box3().setFromObject(model);const size=bounds.getSize(new THREE.Vector3());if(size.y>0)model.scale.setScalar(height/size.y);const scaled=new THREE.Box3().setFromObject(model),center=scaled.getCenter(new THREE.Vector3());model.position.set(x-center.x,y-scaled.min.y,z-center.z);model.visible=visible||(url===ASSETS.echo&&revealEcho);if(url===ASSETS.echo)echoProp=model;world.add(model);},undefined,()=>fallback());}
loadProp(ASSETS.console,-5,0,-13.5,1.7,()=>{});
loadProp(ASSETS.locker,9.5,0,-20,2.6,()=>{});
loadProp(ASSETS.echo,0,0,-49,2.6,()=>{const shadow=new THREE.Mesh(new THREE.CapsuleGeometry(.42,1.25,4,8),new THREE.MeshStandardMaterial({color:0x080b09,roughness:1}));shadow.position.set(0,1.25,-49);shadow.visible=revealEcho;world.add(shadow);},false);

// Sparse drifting dust.
const dustCount=100,dustData=new Float32Array(dustCount*3);for(let i=0;i<dustCount;i++){dustData[i*3]=(Math.random()-.5)*21;dustData[i*3+1]=Math.random()*7;dustData[i*3+2]=-Math.random()*39;}
const dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(dustData,3));world.add(new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xb2c4b6,size:.025,transparent:true,opacity:.22,depthWrite:false})));

// Camera torch with a scene-space target.
const flashlight=new THREE.SpotLight(0xdce9df,0,25,Math.PI/7,.55,1.35);flashlight.position.set(0,0,0);camera.add(flashlight);scene.add(flashlight.target);
const torchFill=new THREE.PointLight(0xc8e1d3,0,5,2);camera.add(torchFill);

class AudioDirector{
  private context:AudioContext|null=null;private master:GainNode|null=null;private drone:HTMLAudioElement|null=null;private relay:HTMLAudioElement|null=null;private volume=.72;private voiceToken=0;private hum:GainNode|null=null;
  unlock(){if(!this.context){const C=window.AudioContext||(window as typeof window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(C){this.context=new C();this.master=this.context.createGain();this.master.gain.value=this.volume;this.master.connect(this.context.destination);}}
    if(this.context?.state==='suspended')void this.context.resume();
    if(!this.drone){this.drone=new Audio(ASSETS.drone);this.drone.loop=true;this.drone.volume=this.volume*.3;this.drone.preload='auto';}
    if(!this.relay){this.relay=new Audio(ASSETS.relay);this.relay.volume=this.volume*.7;this.relay.preload='auto';}
    if(!this.hum&&this.context&&this.master){this.hum=this.context.createGain();this.hum.gain.value=.035;this.hum.connect(this.master);for(const f of [55,110.7]){const o=this.context.createOscillator();o.type='triangle';o.frequency.value=f;o.connect(this.hum);o.start();}}
    void this.drone.play().catch(()=>console.warn('Ambience file unavailable'));
  }
  setVolume(v:number){this.volume=THREE.MathUtils.clamp(v,0,1);if(this.master)this.master.gain.setTargetAtTime(this.volume,this.context?.currentTime??0,.04);if(this.drone)this.drone.volume=this.volume*.3;if(this.relay)this.relay.volume=this.volume*.7;}
  private tone(f:number,d:number,type:OscillatorType='sine',g=.08,end?:number){if(!this.context||!this.master)return;const o=this.context.createOscillator(),a=this.context.createGain();o.type=type;o.frequency.setValueAtTime(f,this.context.currentTime);if(end)o.frequency.exponentialRampToValueAtTime(Math.max(1,end),this.context.currentTime+d);a.gain.setValueAtTime(.0001,this.context.currentTime);a.gain.exponentialRampToValueAtTime(g,this.context.currentTime+.012);a.gain.exponentialRampToValueAtTime(.0001,this.context.currentTime+d);o.connect(a);a.connect(this.master);o.start();o.stop(this.context.currentTime+d+.02);}
  private thump(d=.11,g=.07,cut=230){if(!this.context||!this.master)return;const n=Math.floor(this.context.sampleRate*d),b=this.context.createBuffer(1,n,this.context.sampleRate),data=b.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/n,4);const s=this.context.createBufferSource();s.buffer=b;const f=this.context.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;const a=this.context.createGain();a.gain.value=g;s.connect(f);f.connect(a);a.connect(this.master);s.start();}
  ui(){this.tone(640,.05,'sine',.035,430);}pickup(){this.tone(530,.11,'sine',.1,810);setTimeout(()=>this.tone(810,.15,'sine',.075,1030),100);}denied(){this.tone(130,.2,'square',.05,82);}
  step(run:boolean){this.thump(.09,run?.3:.2,run?1100:850);this.tone(run?74:58,.09,'sine',.075,38);}
  door(){if(this.relay){this.relay.currentTime=0;void this.relay.play().catch(()=>{});}this.thump(.65,.18);this.tone(48,1.2,'sawtooth',.07,29);}
  elevator(){this.tone(48,5,'sawtooth',.055,34);this.thump(1,.05);}
  voice(text:string){
    if(!('speechSynthesis'in window)||typeof SpeechSynthesisUtterance==='undefined'){showNotice('VOICE ENGINE UNAVAILABLE — SUBTITLES REMAIN ON');return;}
    const synth=window.speechSynthesis;const token=++this.voiceToken;let attempted=false;
    const speak=()=>{if(attempted||token!==this.voiceToken)return;attempted=true;const voices=synth.getVoices();const english=voices.filter(v=>/^en([-_]|$)/i.test(v.lang));const chosen=english.find(v=>/daniel|david|mark|guy|alex|male/i.test(v.name))||english.find(v=>v.default)||english[0]||voices.find(v=>v.default)||voices[0];
      const u=new SpeechSynthesisUtterance(text);u.lang=chosen?.lang||'en-US';if(chosen)u.voice=chosen;u.rate=.91;u.pitch=.82;u.volume=this.volume;
      u.onerror=()=>{if(token===this.voiceToken)showNotice('VOICE PLAYBACK FAILED — CHECK DEVICE TEXT-TO-SPEECH');};synth.cancel();synth.resume();synth.speak(u);
    };
    if(synth.getVoices().length)speak();else{const previous=synth.onvoiceschanged;synth.onvoiceschanged=()=>{synth.onvoiceschanged=previous;speak();};window.setTimeout(speak,900);}
  }
  pause(){if(this.drone)this.drone.volume=0;if(this.context?.state==='running')void this.context.suspend();window.speechSynthesis?.pause();}
  resume(){if(this.context?.state==='suspended')void this.context.resume();if(this.drone){this.drone.volume=this.volume*.3;void this.drone.play().catch(()=>{});}window.speechSynthesis?.resume();}
  stop(){this.voiceToken++;this.drone?.pause();if(this.drone)this.drone.currentTime=0;if(this.context?.state==='running')void this.context.suspend();window.speechSynthesis?.cancel();}
}
const audio=new AudioDirector();
let mode:Mode='title',previousScreen:Mode='title',hasCard=false,doorTarget=0,doorAmount=0,liftAmount=0,torchOn=false,battery=100,sensitivity=1,subtitlesOn=true,reducedMotion=false;
function updateMouseHint(){const show=mode==='playing'&&!controls.isLocked;mouseHint.classList.toggle('visible',show);mouseHint.classList.toggle('hidden',!show);}
const held=new Set<string>(),raycaster=new THREE.Raycaster(),center=new THREE.Vector2();
let activeTarget:THREE.Object3D|null=null,stepClock=0,elapsed=0,noticeTimer=0,subtitleTimer=0,fpsTime=0,fpsFrames=0,lowFps=0;
const player={x:0,z:1.15,velocity:new THREE.Vector3(),bob:0};
function showNotice(t:string){notice.textContent=t;notice.classList.add('visible');noticeTimer=2.3;}
function showSubtitle(t:string,d=4.5){if(!subtitlesOn)return;subtitle.textContent=t;subtitle.classList.add('visible');subtitleTimer=d;}
let resumeMode:Mode='playing';
function setMode(next:Mode){if(next==='paused'&&(mode==='playing'||mode==='descent'))resumeMode=mode;mode=next;if(next!=='playing'&&next!=='descent')held.clear();title.classList.toggle('hidden',next!=='title');pause.classList.toggle('hidden',next!=='paused');options.classList.toggle('hidden',next!=='options');credits.classList.toggle('hidden',next!=='credits');ending.classList.toggle('hidden',next!=='ending');hud.classList.toggle('hidden',!['descent','playing'].includes(next));
  if(['paused','title','options','credits','ending'].includes(next)&&controls.isLocked)controls.unlock();
  if(['paused','options','credits'].includes(next))audio.pause();if(next==='playing'||next==='descent'){audio.resume();updateMouseHint();}else updateMouseHint();}
function begin(){audio.unlock();audio.ui();audio.elevator();elevator.position.y=5;revealEcho=false;if(echoProp)echoProp.visible=false;hasCard=false;liftLeft.position.x=-.72;liftRight.position.x=.72;camera.rotation.set(0,0,0);held.clear();torchLabel.textContent='TORCH / OFF';subtitleTimer=0;doorTarget=0;doorAmount=0;liftAmount=0;torchOn=false;battery=100;player.x=0;player.z=1.15;player.velocity.set(0,0,0);cardGroup.visible=true;setObjective('Wait for the elevator to finish its descent.');setMode('descent');controls.lock();showSubtitle('Contract maintenance. Power systems, access controls, whatever they put on the work order. Finish the repairs, submit the report, collect the payment. That is the agreement.',10);audio.voice('Contract maintenance. Power systems, access controls, whatever they put on the work order. Finish the repairs, submit the report, collect the payment. That is the agreement.');}
function setObjective(t:string){objective.textContent=t;}
$('#new-game').addEventListener('click',begin);
$('#resume-game').addEventListener('click',()=>{audio.ui();setMode(resumeMode);controls.lock();});
$('#return-title').addEventListener('click',()=>{audio.stop();torchOn=false;setMode('title');});
$('#restart').addEventListener('click',()=>{audio.stop();setMode('title');});
function openOptions(from:Mode){previousScreen=from;setMode('options');}
$('#open-options').addEventListener('click',()=>{audio.ui();openOptions('title');});
$('#pause-options').addEventListener('click',()=>{audio.ui();openOptions('paused');});
$('#open-credits').addEventListener('click',()=>{audio.ui();setMode('credits');});
$('#options-back').addEventListener('click',()=>{audio.ui();setMode(previousScreen);});
$('#credits-back').addEventListener('click',()=>{audio.ui();setMode('title');});
$('#volume').addEventListener('input',e=>{const v=Number((e.target as HTMLInputElement).value);audio.setVolume(v);$('#volume-value').textContent=Math.round(v*100)+'%';});
$('#sensitivity').addEventListener('input',e=>{sensitivity=Number((e.target as HTMLInputElement).value);controls.pointerSpeed=sensitivity;$('#sensitivity-value').textContent=Math.round(sensitivity*100)+'%';});
$('#quality').addEventListener('change',e=>{quality=(e.target as HTMLSelectElement).value as 'balanced'|'performance';pixelScale=quality==='balanced'?.9:.72;applyResolution();});
$('#subtitles').addEventListener('change',e=>{subtitlesOn=(e.target as HTMLInputElement).checked;if(!subtitlesOn)subtitle.classList.remove('visible');});
$('#reduced-motion').addEventListener('change',e=>{reducedMotion=(e.target as HTMLInputElement).checked;});

function blocked(x:number,z:number){if(x< -10.9||x>10.9||z>2.1||z< -51)return true;const solids=[{x:0,z:2.35,rx:2.55,rz:.16},{x:-2.48,z:-.2,rx:.16,rz:2.45},{x:2.48,z:-.2,rx:.16,rz:2.45},{x:-5,z:-13,rx:3.25,rz:1.05},{x:9.55,z:-10,rx:1.5,rz:.58},{x:9.5,z:-20,rx:.55,rz:.6},{x:4.9,z:-15.2,rx:.48,rz:.34}];for(const b of solids)if(Math.abs(x-b.x)<b.rx+.32&&Math.abs(z-b.z)<b.rz+.32)return true;if(z< -33.1&&Math.abs(x)<3.75&&doorAmount<.94)return true;if(z< -34.6&&Math.abs(x)>3.75)return true;return false;}
function interact(){if(!activeTarget){audio.denied();showNotice('NO INTERACTION AVAILABLE');return;}const action=activeTarget.userData.action;
  if(action==='card'){hasCard=true;cardGroup.visible=false;audio.pickup();setObjective('Use the maintenance credential at the security bulkhead.');showNotice('MAINTENANCE CREDENTIAL ACQUIRED');showSubtitle('A maintenance card. Good. One less thing to explain on the invoice.');audio.voice('A maintenance card. Good. One less thing to explain on the invoice.');}
  else if(action==='terminal'){audio.ui();showNotice('ACCESS TERMINAL / NETWORK OFFLINE');showSubtitle('No network. No staff directory. Nothing useful.');audio.voice('No network. No staff directory. Nothing useful.');}
  else if(action==='door'){if(!hasCard){audio.denied();showNotice('ACCESS DENIED / CREDENTIAL REQUIRED');return;}doorTarget=1;audio.door();setObjective('Proceed through the restricted corridor.');showNotice('SECURITY BULKHEAD RELEASED');showSubtitle('That door is heavier than it needs to be.');audio.voice('That door is heavier than it needs to be.');}}
function updateTarget(){raycaster.setFromCamera(center,camera);const hits=raycaster.intersectObjects([...(hasCard?[]:[cardHit]),terminal,...(doorTarget?[]:[gateTarget])],false).find(h=>h.distance<3.1);activeTarget=hits?.object||null;if(activeTarget){prompt.textContent='[ E ]  '+String(activeTarget.userData.label);prompt.classList.add('visible');}else prompt.classList.remove('visible');}

window.addEventListener('keydown',e=>{if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(e.code==='Backquote'){e.preventDefault();if(mode==='playing'||mode==='descent'){audio.ui();setMode('paused');}else if(mode==='paused'){setMode(resumeMode);controls.lock();audio.ui();}return;}
  if(e.code==='Escape')return;held.add(e.code);if(e.repeat||mode!=='playing')return;
  if(e.code==='KeyE')interact();if(e.code==='KeyF'){torchOn=!torchOn;audio.ui();torchLabel.textContent='TORCH / '+(torchOn?'ON':'OFF');showNotice(torchOn?'FLASHLIGHT ON':'FLASHLIGHT OFF');}
});
window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',()=>held.clear());
document.addEventListener('pointerlockchange',updateMouseHint);
controls.addEventListener('unlock',updateMouseHint);
canvas.addEventListener('click',()=>{if((mode==='playing'||mode==='descent')&&!controls.isLocked)controls.lock();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){held.clear();if(mode==='playing')setMode('paused');}});

function updatePlayer(dt:number){const f=Number(held.has('KeyW'))-Number(held.has('KeyS')),s=Number(held.has('KeyD'))-Number(held.has('KeyA')),moving=!!(f||s),run=held.has('ShiftLeft')||held.has('ShiftRight');
  const dir=new THREE.Vector3(s,0,-f);if(dir.lengthSq())dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),camera.rotation.y);
  const speed=run?4.35:2.85;player.velocity.x=THREE.MathUtils.damp(player.velocity.x,dir.x*speed,12,dt);player.velocity.z=THREE.MathUtils.damp(player.velocity.z,dir.z*speed,12,dt);
  const nx=player.x+player.velocity.x*dt,nz=player.z+player.velocity.z*dt;if(!blocked(nx,player.z))player.x=nx;else player.velocity.x=0;if(!blocked(player.x,nz))player.z=nz;else player.velocity.z=0;
  if(moving&&Math.hypot(player.velocity.x,player.velocity.z)>.4){player.bob+=dt*(run?12:8);stepClock-=dt;if(stepClock<=0){audio.step(run);stepClock=run?.34:.49;}}else{stepClock=0;player.bob=THREE.MathUtils.damp(player.bob,0,7,dt);}
  camera.position.set(player.x,1.67+(reducedMotion?0:Math.sin(player.bob)*.025),player.z);camera.updateMatrixWorld(true);
  const d=new THREE.Vector3();camera.getWorldDirection(d);flashlight.target.position.copy(camera.position).addScaledVector(d,17);flashlight.target.updateMatrixWorld(true);
  if(torchOn){battery=Math.max(0,battery-dt*.075);flashlight.intensity=battery>0?125:0;torchFill.intensity=battery>0?2.2:0;if(!battery){torchOn=false;torchLabel.textContent='TORCH / EMPTY';showNotice('FLASHLIGHT BATTERY DEPLETED');}}else{flashlight.intensity=0;torchFill.intensity=0;}
  batteryLevel.style.width=battery+'%';batteryLevel.style.opacity=battery<18?'.5':'1';updateTarget();
  if(doorAmount>.98&&player.z< -48.2){setMode('ending');audio.pause();}}
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;
  if(mode==='descent'){liftAmount=Math.min(1,liftAmount+dt/5.5);elevator.position.y=5*(1-liftAmount);camera.position.set(0,1.67+elevator.position.y+Math.sin(elapsed*8)*.012,1.15);if(liftAmount>.85)liftLeft.position.x=THREE.MathUtils.damp(liftLeft.position.x,-2.2,2.5,dt);if(liftAmount>.85)liftRight.position.x=THREE.MathUtils.damp(liftRight.position.x,2.2,2.5,dt);if(liftAmount>=1){setMode('playing');setObjective('Exit the elevator and inspect the Intake Concourse.');showSubtitle('The access plans said this level was decommissioned.');}}
  if(mode==='playing')updatePlayer(dt);
  if(mode==='playing')doorAmount=THREE.MathUtils.damp(doorAmount,doorTarget,1.25,dt);if(doorAmount>.96&&!revealEcho){revealEcho=true;if(echoProp)echoProp.visible=true;showSubtitle('...No. That is not a person.');audio.voice('...No. That is not a person.');}gateLeft.position.x=-1.95-doorAmount*3.15;gateRight.position.x=1.95+doorAmount*3.15;
  for(let i=0;i<lights.length;i++)if(i===4||i===8)lights[i].intensity=Math.max(.2,1.1*(1+Math.sin(elapsed*18+i)*.04+(Math.sin(elapsed*42+i*3)>.994?-.55:0)));
  const p=dustGeo.attributes.position as THREE.BufferAttribute;for(let i=0;i<dustCount;i++){let y=p.getY(i)+dt*.04;if(y>7)y=0;p.setY(i,y);}p.needsUpdate=true;
  if(mode!=='paused'&&noticeTimer>0&&(noticeTimer-=dt)<=0)notice.classList.remove('visible');if(mode!=='paused'&&subtitleTimer>0&&(subtitleTimer-=dt)<=0)subtitle.classList.remove('visible');
  fpsTime+=dt;fpsFrames++;if(fpsTime>2){const fps=fpsFrames/fpsTime;fpsTime=0;fpsFrames=0;if(fps<27){lowFps+=2;if(lowFps>4&&pixelScale>.68){pixelScale=Math.max(.68,pixelScale-.08);applyResolution();lowFps=0;}}else if(fps>49&&pixelScale<.9&&quality==='balanced'){pixelScale=Math.min(.9,pixelScale+.04);applyResolution();}}
  renderer.render(scene,camera);}
requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();applyResolution();});
