import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

// BESO FC — Phase 02 repair: visible keyboard movement + robust Gamepad polling.
const mount = document.querySelector('#game-view');
const loading = document.querySelector('#loading');
const inputStatus = document.querySelector('#input-status');
const playerIndicator = document.querySelector('#player-indicator');
const toast = document.querySelector('#toast');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07130f);
scene.fog = new THREE.Fog(0x07130f, 85, 170);

const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 260);
const cameraOffset = new THREE.Vector3(0, 39, 47);
camera.position.copy(cameraOffset);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.domElement.tabIndex = 0;
renderer.domElement.setAttribute('aria-label', 'BESO FC game area. Click here, then use WASD or a game controller.');
mount.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0, 0);
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 22;
controls.maxDistance = 90;
controls.update();

scene.add(new THREE.HemisphereLight(0xc9e8dc, 0x173021, 1.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(-22, 38, 18);
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(220,180),new THREE.MeshStandardMaterial({color:0x09150f,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-0.14;scene.add(ground);
const pitch=new THREE.Group();scene.add(pitch);
const grass=new THREE.Mesh(new THREE.PlaneGeometry(105,68),new THREE.MeshStandardMaterial({color:0x176b3b,roughness:0.96}));
grass.rotation.x=-Math.PI/2;pitch.add(grass);
for(let i=0;i<10;i++){const band=new THREE.Mesh(new THREE.PlaneGeometry(10.5,68),new THREE.MeshStandardMaterial({color:i%2?0x1b7542:0x155f35,roughness:1}));band.rotation.x=-Math.PI/2;band.position.set(-47.25+i*10.5,0.012,0);pitch.add(band);}
const lineMaterial=new THREE.MeshBasicMaterial({color:0xeaf5e9});
function line(x1,z1,x2,z2,width=0.13){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);const m=new THREE.Mesh(new THREE.BoxGeometry(width,0.035,len),lineMaterial);m.position.set((x1+x2)/2,0.045,(z1+z2)/2);m.rotation.y=Math.atan2(dx,dz);pitch.add(m);}
line(-52,-34,52,-34);line(-52,34,52,34);line(-52,-34,-52,34);line(52,-34,52,34);line(0,-34,0,34);
line(-52,-20,-36,-20);line(-36,-20,-36,20);line(-36,20,-52,20);line(52,-20,36,-20);line(36,-20,36,20);line(36,20,52,20);
line(-52,-10,-42,-10);line(-42,-10,-42,10);line(-42,10,-52,10);line(52,-10,42,-10);line(42,-10,42,10);line(42,10,52,10);
const circle=new THREE.Mesh(new THREE.RingGeometry(9.05,9.18,80),lineMaterial);circle.rotation.x=-Math.PI/2;circle.position.y=0.05;pitch.add(circle);
const spot=new THREE.Mesh(new THREE.CircleGeometry(0.22,20),lineMaterial);spot.rotation.x=-Math.PI/2;spot.position.y=0.052;pitch.add(spot);

function makeGoal(z){const g=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color:0xf1f4ee,metalness:0.25,roughness:0.4});const post=new THREE.CylinderGeometry(0.13,0.13,7.32,10);const l=new THREE.Mesh(post,mat);l.position.set(-3.66,3.66,z);const r=l.clone();r.position.x=3.66;const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,7.32,10),mat);bar.rotation.z=Math.PI/2;bar.position.set(0,7.32,z);const net=new THREE.Mesh(new THREE.BoxGeometry(7.2,3.6,2.8),new THREE.MeshBasicMaterial({color:0xe8eee9,wireframe:true,transparent:true,opacity:0.22}));net.position.set(0,1.8,z+(z<0?-1.4:1.4));g.add(l,r,bar,net);scene.add(g);}
makeGoal(-34);makeGoal(34);

const homeFormation=[[-45,0],[-30,-23],[-30,-8],[-30,8],[-30,23],[-12,-22],[-12,-7],[-12,7],[-12,22],[4,-10],[4,10]];
const awayFormation=[[45,0],[30,-23],[30,-8],[30,8],[30,23],[12,-22],[12,-7],[12,7],[12,22],[-4,-10],[-4,10]];
const homePlayers=[],awayPlayers=[];
const bootMat=new THREE.MeshStandardMaterial({color:0x10151a});
function makePlayer(x,z,color,number,team){
 const root=new THREE.Group(),kit=new THREE.MeshStandardMaterial({color,roughness:0.72}),shorts=new THREE.MeshStandardMaterial({color:team==='home'?0x243b55:0x20252b}),skin=new THREE.MeshStandardMaterial({color:0xb9825b});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(0.62,1.05,3,7),kit);torso.position.y=2.15;root.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(0.39,12,10),skin);head.position.y=3.35;root.add(head);
 const legs=[],arms=[];const legGeo=new THREE.CapsuleGeometry(0.19,0.75,2,6);
 for(const side of [-1,1]){const leg=new THREE.Mesh(legGeo,shorts);leg.position.set(side*0.28,0.85,0);root.add(leg);legs.push(leg);const shoe=new THREE.Mesh(new THREE.BoxGeometry(0.25,0.16,0.48),bootMat);shoe.position.set(side*0.28,0.18,0.08);root.add(shoe);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(0.15,0.72,2,6),kit);arm.position.set(side*0.76,2.22,0);root.add(arm);arms.push(arm);}
 root.position.set(x,0,z);scene.add(root);root.userData={number,team,legs,arms};return root;
}
homeFormation.forEach((p,i)=>homePlayers.push(makePlayer(p[0],p[1],0xf4f4ed,i+1,'home')));
awayFormation.forEach((p,i)=>awayPlayers.push(makePlayer(p[0],p[1],0xd83a42,i+1,'away')));
let activeIndex=9,activePlayer=homePlayers[activeIndex];

const selectionRing=new THREE.Mesh(new THREE.RingGeometry(0.9,1.12,32),new THREE.MeshBasicMaterial({color:0xb8f36b,side:THREE.DoubleSide}));
selectionRing.rotation.x=-Math.PI/2;selectionRing.position.y=0.08;scene.add(selectionRing);
const ball=new THREE.Mesh(new THREE.SphereGeometry(0.48,18,14),new THREE.MeshStandardMaterial({color:0xf7f7f1,roughness:0.55}));
ball.position.set(0,0.48,0);scene.add(ball);

const keys=new Set();
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' ','tab'].includes(k))e.preventDefault();keys.add(k);if(k==='tab'&&!e.repeat)switchPlayer();if(k==='v')resetCamera();});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
renderer.domElement.addEventListener('pointerdown',()=>renderer.domElement.focus());
function updateLabel(){playerIndicator.textContent='PLAYER '+String(activePlayer.userData.number).padStart(2,'0')+' · CONTROLLED';}
function switchPlayer(){activeIndex=(activeIndex+1)%homePlayers.length;activePlayer=homePlayers[activeIndex];updateLabel();}
function resetCamera(){controls.target.set(activePlayer.position.x,0,activePlayer.position.z);camera.position.set(activePlayer.position.x,0,activePlayer.position.z).add(cameraOffset);controls.update();}

// Poll every frame. Some browsers fire gamepadconnected only after a button is pressed.
let connectedPadIndex=null,lastButtons=[],lastSwitch=0;
function getPad(){if(!navigator.getGamepads)return null;const pads=navigator.getGamepads();if(connectedPadIndex!==null&&pads[connectedPadIndex])return pads[connectedPadIndex];for(let i=0;i<pads.length;i++){if(pads[i]){connectedPadIndex=i;return pads[i];}}connectedPadIndex=null;return null;}
function buttonDown(pad,index){return !!pad?.buttons?.[index]?.pressed;}
function buttonValue(pad,index){const b=pad?.buttons?.[index];return typeof b==='number'?b:(b?.value??(b?.pressed?1:0));}
function edgePressed(pad,index){const now=buttonDown(pad,index),was=!!lastButtons[index];lastButtons[index]=now;return now&&!was;}
function axisValue(v){return Math.abs(v)<0.18?0:(Math.abs(v)-0.18)/0.82*Math.sign(v);}
function readInput(){
 let x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
 let z=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
 let sprint=keys.has('shift'),source='KEYBOARD';
 const pad=getPad();
 if(pad){
   source='CONTROLLER';
   const ax=axisValue(pad.axes?.[0]??0),az=axisValue(pad.axes?.[1]??0);
   if(ax!==0||az!==0){x=ax;z=az;}
   sprint=sprint||buttonValue(pad,7)>0.35||buttonValue(pad,9)>0.35;
   // Standard mapping: LB/L1 = button 4; RB/R1 = button 5.
   if(edgePressed(pad,4)&&performance.now()-lastSwitch>250){switchPlayer();lastSwitch=performance.now();}
   if(edgePressed(pad,5)&&performance.now()-lastSwitch>250){switchPlayer();lastSwitch=performance.now();}
   inputStatus.textContent='CONNECTED: '+(pad.id||'GAMEPAD')+' · AXES '+(pad.axes?.length??0)+' · BUTTONS '+(pad.buttons?.length??0);
 }else{lastButtons=[];inputStatus.textContent='NO CONTROLLER · PRESS ANY CONTROLLER BUTTON AFTER CONNECTING';}
 const len=Math.hypot(x,z);if(len>1){x/=len;z/=len;}
 return{x,z,sprint,source};
}
function animateLimbs(player,t,moving,speed){const swing=moving?Math.sin(t*(speed>8?13:8))*0.58:Math.sin(t*1.8)*0.025;player.userData.legs[0].rotation.x=swing;player.userData.legs[1].rotation.x=-swing;player.userData.arms[0].rotation.x=-swing*0.55;player.userData.arms[1].rotation.x=swing*0.55;}
const clock=new THREE.Clock();let lastToast=0;
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),0.04),t=clock.elapsedTime,input=readInput();
 const moving=Math.hypot(input.x,input.z)>0.035,speed=input.sprint?10:6.5;
 if(moving){activePlayer.position.x=THREE.MathUtils.clamp(activePlayer.position.x+input.x*speed*dt,-49,49);activePlayer.position.z=THREE.MathUtils.clamp(activePlayer.position.z+input.z*speed*dt,-31,31);activePlayer.rotation.y=Math.atan2(input.x,input.z);}
 homePlayers.forEach((p,i)=>animateLimbs(p,t+i*0.12,p===activePlayer&&moving,speed));
 awayPlayers.forEach((p,i)=>animateLimbs(p,t+i*0.1,false,0));
 selectionRing.position.x=activePlayer.position.x;selectionRing.position.z=activePlayer.position.z;
 // Camera follows the controlled footballer, making movement immediately visible.
 const target=new THREE.Vector3(activePlayer.position.x,0,activePlayer.position.z);
 const delta=target.clone().sub(controls.target);
 controls.target.addScaledVector(delta,Math.min(dt*4,1));
 camera.position.addScaledVector(delta,Math.min(dt*4,1));
 if(input.source==='CONTROLLER'&&moving){toast.textContent='CONTROLLER INPUT RECEIVED · PLAYER MOVING';toast.classList.add('active');}
 else if(moving){toast.textContent='PLAYER MOVING · SHIFT TO SPRINT';toast.classList.add('active');}
 else if(t-lastToast>1){toast.textContent=input.source==='CONTROLLER'?'CONTROLLER READY · MOVE THE LEFT STICK':'WASD / ARROWS TO MOVE · SHIFT TO SPRINT · TAB TO SWITCH';toast.classList.remove('active');lastToast=t;}
 controls.update();renderer.render(scene,camera);
}
function resize(){const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
const observer=new ResizeObserver(resize);observer.observe(mount);resize();
window.addEventListener('gamepadconnected',e=>{connectedPadIndex=e.gamepad.index;inputStatus.textContent='CONTROLLER DETECTED · '+e.gamepad.id+' · MOVE LEFT STICK';});
window.addEventListener('gamepaddisconnected',e=>{if(connectedPadIndex===e.gamepad.index)connectedPadIndex=null;inputStatus.textContent='CONTROLLER DISCONNECTED';lastButtons=[];});
updateLabel();loading?.classList.add('hidden');animate();
window.addEventListener('beforeunload',()=>{observer.disconnect();controls.dispose();renderer.dispose();});
