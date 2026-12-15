import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

const mount = document.querySelector('#game-view');
const loading = document.querySelector('#loading');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07130f);
scene.fog = new THREE.Fog(0x07130f, 65, 145);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 250);
camera.position.set(0, 42, 54);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
mount.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 0);
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 28;
controls.maxDistance = 95;
controls.update();

scene.add(new THREE.HemisphereLight(0xc9e8dc, 0x173021, 2.0));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
keyLight.position.set(-22, 38, 18);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -48;
keyLight.shadow.camera.right = 48;
keyLight.shadow.camera.top = 36;
keyLight.shadow.camera.bottom = -36;
scene.add(keyLight);

const pitch = new THREE.Group();
scene.add(pitch);

const grass = new THREE.Mesh(
  new THREE.PlaneGeometry(105, 68),
  new THREE.MeshStandardMaterial({ color: 0x176b3b, roughness: 0.95 })
);
grass.rotation.x = -Math.PI / 2;
grass.receiveShadow = true;
pitch.add(grass);

// Alternating mowing bands.
for (let i = 0; i < 10; i++) {
  const band = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 68),
    new THREE.MeshStandardMaterial({ color: i % 2 ? 0x1b7542 : 0x155f35, roughness: 1 })
  );
  band.rotation.x = -Math.PI / 2;
  band.position.set(-47.25 + i * 10.5, 0.012, 0);
  pitch.add(band);
}

const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xeaf5e9 });
function line(x1, z1, x2, z2, width = 0.13) {
  const dx = x2 - x1, dz = z2 - z1;
  const length = Math.hypot(dx, dz);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.035, length), lineMaterial);
  mesh.position.set((x1 + x2) / 2, 0.045, (z1 + z2) / 2);
  mesh.rotation.y = Math.atan2(dx, dz);
  pitch.add(mesh);
}
line(-52, -34, 52, -34); line(-52, 34, 52, 34);
line(-52, -34, -52, 34); line(52, -34, 52, 34);
line(0, -34, 0, 34);
line(-52, -20, -36, -20); line(-36, -20, -36, 20); line(-36, 20, -52, 20);
line(52, -20, 36, -20); line(36, -20, 36, 20); line(36, 20, 52, 20);
line(-52, -10, -42, -10); line(-42, -10, -42, 10); line(-42, 10, -52, 10);
line(52, -10, 42, -10); line(42, -10, 42, 10); line(42, 10, 52, 10);

const centerCircle = new THREE.Mesh(new THREE.RingGeometry(9.05, 9.18, 96), lineMaterial);
centerCircle.rotation.x = -Math.PI / 2;
centerCircle.position.y = 0.05;
pitch.add(centerCircle);
const centerSpot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), lineMaterial);
centerSpot.rotation.x = -Math.PI / 2; centerSpot.position.y = 0.052; pitch.add(centerSpot);

function makeGoal(z) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: 0xf1f4ee, metalness: 0.35, roughness: 0.3 });
  const postGeo = new THREE.CylinderGeometry(0.13, 0.13, 7.32, 12);
  const left = new THREE.Mesh(postGeo, material); left.position.set(-3.66, 3.66, z);
  const right = left.clone(); right.position.x = 3.66;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 7.32, 12), material);
  bar.rotation.z = Math.PI / 2; bar.position.set(0, 7.32, z);
  group.add(left, right, bar);
  const net = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 3.6, 2.8),
    new THREE.MeshBasicMaterial({ color: 0xe8eee9, wireframe: true, transparent: true, opacity: 0.24 })
  );
  net.position.set(0, 1.8, z + (z < 0 ? -1.4 : 1.4));
  group.add(net);
  scene.add(group);
}
makeGoal(-34); makeGoal(34);

function makePlayer(x, z, color, number, facing) {
  const player = new THREE.Group();
  const kit = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
  const shorts = new THREE.MeshStandardMaterial({ color: color === 0xf4f4ed ? 0x243b55 : 0x20252b });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb9825b, roughness: 0.9 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.05, 4, 8), kit);
  torso.position.y = 2.15; torso.castShadow = true; player.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 16, 12), skin);
  head.position.y = 3.35; head.castShadow = true; player.add(head);
  const legGeo = new THREE.CapsuleGeometry(0.19, 0.75, 3, 7);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, shorts);
    leg.position.set(side * 0.28, 0.85, 0); leg.castShadow = true; player.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.48), new THREE.MeshStandardMaterial({ color: 0x111519 }));
    boot.position.set(side * 0.28, 0.18, 0.08); boot.castShadow = true; player.add(boot);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.72, 3, 7), kit);
    arm.position.set(side * 0.76, 2.22, 0); arm.rotation.z = side * -0.12; player.add(arm);
  }
  player.position.set(x, 0, z);
  player.rotation.y = facing;
  player.userData.jersey = number;
  scene.add(player);
  return player;
}

// Early formation layout: 10 outfield players and one goalkeeper per side.
const home = [
  [-45,0],[-30,-23],[-30,-8],[-30,8],[-30,23],[-12,-22],[-12,-7],[-12,7],[-12,22],[4,-10],[4,10]
];
const away = [
  [45,0],[30,-23],[30,-8],[30,8],[30,23],[12,-22],[12,-7],[12,7],[12,22],[-4,-10],[-4,10]
];
home.forEach((p, i) => makePlayer(p[0], p[1], 0xf4f4ed, i + 1, Math.PI / 2));
away.forEach((p, i) => makePlayer(p[0], p[1], 0xd83a42, i + 1, -Math.PI / 2));

const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.48, 24, 18),
  new THREE.MeshStandardMaterial({ color: 0xf7f7f1, roughness: 0.55 })
);
ball.position.set(0, 0.5, 0);
ball.castShadow = true;
scene.add(ball);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(220, 180),
  new THREE.MeshStandardMaterial({ color: 0x09150f, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.12;
scene.add(ground);

function resize() {
  const width = mount.clientWidth;
  const height = mount.clientHeight;
  if (!width || !height) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
const observer = new ResizeObserver(resize);
observer.observe(mount);
resize();
loading?.classList.add('hidden');

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  ball.position.y = 0.5 + Math.sin(elapsed * 2) * 0.035;
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('beforeunload', () => {
  observer.disconnect();
  controls.dispose();
  renderer.dispose();
});
