import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

// BESO FC - Phase 02: controllable players and gamepad input.
const mount = document.querySelector('#game-view');
const loading = document.querySelector('#loading');
const inputStatus = document.querySelector('#input-status');
const playerIndicator = document.querySelector('#player-indicator');
const toast = document.querySelector('#toast');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07130f);
scene.fog = new THREE.Fog(0x07130f, 75, 155);

const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 260);
const defaultCameraPosition = new THREE.Vector3(0, 48, 58);
camera.position.copy(defaultCameraPosition);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
mount.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 0, 0);
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 28;
controls.maxDistance = 100;
controls.update();

scene.add(new THREE.HemisphereLight(0xc9e8dc, 0x173021, 1.8));
const sun = new THREE.DirectionalLight(0xffffff, 2.1);
sun.position.set(-22, 38, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -58; sun.shadow.camera.right = 58;
sun.shadow.camera.top = 42; sun.shadow.camera.bottom = -42;
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 180), new THREE.MeshStandardMaterial({ color: 0x09150f, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.14; ground.receiveShadow = true; scene.add(ground);
const pitch = new THREE.Group(); scene.add(pitch);
const grass = new THREE.Mesh(new THREE.PlaneGeometry(105, 68), new THREE.MeshStandardMaterial({ color: 0x176b3b, roughness: 0.96 }));
grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; pitch.add(grass);
for (let i = 0; i < 10; i++) {
  const band = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 68), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x1b7542 : 0x155f35, roughness: 1 }));
  band.rotation.x = -Math.PI / 2; band.position.set(-47.25 + i * 10.5, 0.012, 0); pitch.add(band);
}
const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xeaf5e9 });
function line(x1, z1, x2, z2, width = 0.13) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.035, len), lineMaterial);
  mesh.position.set((x1 + x2) / 2, 0.045, (z1 + z2) / 2); mesh.rotation.y = Math.atan2(dx, dz); pitch.add(mesh);
}
line(-52,-34,52,-34); line(-52,34,52,34); line(-52,-34,-52,34); line(52,-34,52,34); line(0,-34,0,34);
line(-52,-20,-36,-20); line(-36,-20,-36,20); line(-36,20,-52,20);
line(52,-20,36,-20); line(36,-20,36,20); line(36,20,52,20);
line(-52,-10,-42,-10); line(-42,-10,-42,10); line(-42,10,-52,10);
line(52,-10,42,-10); line(42,-10,42,10); line(42,10,52,10);
const centerCircle = new THREE.Mesh(new THREE.RingGeometry(9.05,9.18,80), lineMaterial);
centerCircle.rotation.x = -Math.PI/2; centerCircle.position.y = 0.05; pitch.add(centerCircle);
const centerSpot = new THREE.Mesh(new THREE.CircleGeometry(0.22,20), lineMaterial);
centerSpot.rotation.x = -Math.PI/2; centerSpot.position.y = 0.052; pitch.add(centerSpot);

function makeGoal(z) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xf1f4ee, metalness: 0.3, roughness: 0.35 });
  const postGeo = new THREE.CylinderGeometry(0.13,0.13,7.32,10);
  const l = new THREE.Mesh(postGeo,mat); l.position.set(-3.66,3.66,z);
  const r = l.clone(); r.position.x = 3.66;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,7.32,10),mat); bar.rotation.z=Math.PI/2; bar.position.set(0,7.32,z);
  const net = new THREE.Mesh(new THREE.BoxGeometry(7.2,3.6,2.8),new THREE.MeshBasicMaterial({color:0xe8eee9,wireframe:true,transparent:true,opacity:0.22}));
  net.position.set(0,1.8,z+(z<0?-1.4:1.4)); g.add(l,r,bar,net); scene.add(g);
}
makeGoal(-34); makeGoal(34);

const homeFormation = [[-45,0],[-30,-23],[-30,-8],[-30,8],[-30,23],[-12,-22],[-12,-7],[-12,7],[-12,22],[4,-10],[4,10]];
const awayFormation = [[45,0],[30,-23],[30,-8],[30,8],[30,23],[12,-22],[12,-7],[12,7],[12,22],[-4,-10],[-4,10]];
const homePlayers = [], awayPlayers = [];
const sharedBoot = new THREE.MeshStandardMaterial({color:0x111519,roughness:0.7});
function makePlayer(x,z,color,number,facing,team) {
  const root = new THREE.Group();
  const kit = new THREE.MeshStandardMaterial({color,roughness:0.72});
  const shorts = new THREE.MeshStandardMaterial({color:team==='home'?0x243b55:0x20252b});
  const skin = new THREE.MeshStandardMaterial({color:0xb9825b,roughness:0.9});
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.62,1.05,3,7),kit); torso.position.y=2.15; torso.castShadow=true; root.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39,12,10),skin); head.position.y=3.35; head.castShadow=true; root.add(head);
  const limbs = { legs: [], arms: [] };
  const legGeo = new THREE.CapsuleGeometry(0.19,0.75,2,6);
  for (const side of [-1,1]) {
    const leg = new THREE.Mesh(legGeo,shorts); leg.position.set(side*0.28,0.85,0); leg.castShadow=true; root.add(leg); limbs.legs.push(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.25,0.16,0.48),sharedBoot); boot.position.set(side*0.28,0.18,0.08); root.add(boot);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15,0.72,2,6),kit); arm.position.set(side*0.76,2.22,0); arm.rotation.z=side*-0.12; root.add(arm); limbs.arms.push(arm);
  }
  root.position.set(x,0,z); root.rotation.y=facing; root.traverse(o=>{if(o.isMesh)o.castShadow=true;}); scene.add(root);
  root.userData = { number, team, limbs, baseX:x, baseZ:z, facing, moving:false };
  return root;
}
homeFormation.forEach((p,i)=>homePlayers.push(makePlayer(p[0],p[1],0xf4f4ed,i+1,Math.PI/2,'home')));
awayFormation.forEach((p,i)=>awayPlayers.push(makePlayer(p[0],p[1],0xd83a42,i+1,-Math.PI/2,'away')));
let activeIndex = 9;
let activePlayer = homePlayers[activeIndex];

const ball = new THREE.Mesh(new THREE.SphereGeometry(0.48,20,16),new THREE.MeshStandardMaterial({color:0xf7f7f1,roughness:0.55}));
ball.position.set(0,0.5,0); ball.castShadow=true; scene.add(ball);

const keys = new Set();
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.key==='Tab'){e.preventDefault();switchPlayer();}if(e.key.toLowerCase()==='v')resetCamera();});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
let lastSwitch=0;
function switchPlayer() {
  activeIndex=(activeIndex+1)%homePlayers.length; activePlayer=homePlayers[activeIndex]; updatePlayerLabel();
}
function updatePlayerLabel(){playerIndicator.innerHTML='PLAYER '+String(activePlayer.userData.number).padStart(2,'0')+' <span>● CONTROLLED</span>';}
function resetCamera(){camera.position.copy(defaultCameraPosition);controls.target.set(0,0,0);controls.update();}
function getGamepad(){
  const pads= navigator.getGamepads ? navigator.getGamepads() : [];
  for(let i=0;i<pads.length;i++)if(pads[i])return pads[i];
  return null;
}
function readInput(){
  let x=0,z=0,sprint=keys.has('shift');
  if(keys.has('a')||keys.has('arrowleft'))x-=1;
  if(keys.has('d')||keys.has('arrowright'))x+=1;
  if(keys.has('w')||keys.has('arrowup'))z-=1;
  if(keys.has('s')||keys.has('arrowdown'))z+=1;
  const pad=getGamepad();
  if(pad){
    const ax=pad.axes?.[0]||0, az=pad.axes?.[1]||0;
    if(Math.abs(ax)>0.16||Math.abs(az)>0.16){x=ax;z=az;}
    sprint=sprint||!!pad.buttons?.[7]?.pressed;
    const switchPressed=!!pad.buttons?.[5]?.pressed;
    if(switchPressed&&!readInput.wasSwitch&&performance.now()-lastSwitch>350){switchPlayer();lastSwitch=performance.now();}
    readInput.wasSwitch=switchPressed;
    inputStatus.textContent='CONTROLLER CONNECTED · '+(pad.id||'GAMEPAD');
  } else inputStatus.textContent='KEYBOARD READY · SEARCHING FOR CONTROLLER';
  const len=Math.hypot(x,z); if(len>1){x/=len;z/=len;}
  return {x,z,sprint};
}
function updatePlayer(player,dt,elapsed,moving,speed) {
  const swing=moving?Math.sin(elapsed*(speed>8?13:8))*0.58:Math.sin(elapsed*1.8)*0.025;
  player.userData.limbs.legs[0].rotation.x=swing;
  player.userData.limbs.legs[1].rotation.x=-swing;
  player.userData.limbs.arms[0].rotation.x=-swing*0.55;
  player.userData.limbs.arms[1].rotation.x=swing*0.55;
  player.userData.moving=moving;
}
const clock=new THREE.Clock();
let elapsedMatch=0;
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),0.04), elapsed=clock.elapsedTime;
  const input=readInput();
  const moving=Math.hypot(input.x,input.z)>0.05;
  const speed=input.sprint?10.2:6.2;
  if(moving){
    activePlayer.position.x=THREE.MathUtils.clamp(activePlayer.position.x+input.x*speed*dt,-49,49);
    activePlayer.position.z=THREE.MathUtils.clamp(activePlayer.position.z+input.z*speed*dt,-31,31);
    activePlayer.rotation.y=Math.atan2(input.x,input.z);
  }
  updatePlayer(activePlayer,dt,elapsed,moving,speed);
  // Other teammates hold their shape with a subtle idle animation.
  homePlayers.forEach((p,i)=>{if(p!==activePlayer)updatePlayer(p,dt,elapsed+ i*0.17,false,0);});
  awayPlayers.forEach((p,i)=>updatePlayer(p,dt,elapsed+i*0.13,false,0));
  // Keep the training ball near the selected player for this movement-only phase.
  const ballTarget=new THREE.Vector3(activePlayer.position.x,0.5,activePlayer.position.z+1.25);
  ball.position.lerp(ballTarget,moving?Math.min(dt*5,1):Math.min(dt*1.2,1));
  ball.position.y=0.5+Math.sin(elapsed*2)*0.025;
  if(moving){toast.classList.add('hidden');}else if(elapsed<8){toast.classList.remove('hidden');}
  controls.update();
  renderer.render(scene,camera);
}
function resize(){const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
const observer=new ResizeObserver(resize);observer.observe(mount);resize();
window.addEventListener('gamepadconnected',e=>{inputStatus.textContent='CONTROLLER CONNECTED · '+e.gamepad.id;});
window.addEventListener('gamepaddisconnected',()=>{inputStatus.textContent='CONTROLLER DISCONNECTED · KEYBOARD READY';});
updatePlayerLabel();loading?.classList.add('hidden');animate();
window.addEventListener('beforeunload',()=>{observer.disconnect();controls.dispose();renderer.dispose();});
