import * as THREE from "https://unpkg.com/three@0.169.0/build/three.module.js";

const CONFIG = {
  corridorLength: 34,
  corridorWidth: 5.2,
  turnSpeed: 1.8,
  moveSpeed: 5.2,
  invertX: false,
  invertY: false,
  videoUrl: "./assets/chest.mp4",
  photos: {
    left: [
      "./assets/left-1.jpg",
      "./assets/left-2.jpg",
      "./assets/left-3.jpg"
    ],
    right: [
      "./assets/right-1.jpg",
      "./assets/right-2.jpg",
      "./assets/right-3.jpg"
    ]
  }
};

const container = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x100d22);
scene.fog = new THREE.Fog(0x100d22, 8, CONFIG.corridorLength + 6);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 80);
camera.position.set(0, 1.65, CONFIG.corridorLength / 2 - 2);

scene.add(new THREE.AmbientLight(0xffd7e8, 0.75));
const warmLight = new THREE.PointLight(0xffd166, 2.4, 24);
warmLight.position.set(0, 3.2, -CONFIG.corridorLength / 2 + 2);
scene.add(warmLight);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(CONFIG.corridorWidth, CONFIG.corridorLength + 6),
  new THREE.MeshStandardMaterial({ color: 0x241d42, roughness: 0.7 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const wallMat = new THREE.MeshStandardMaterial({ color: 0x35295e, roughness: 0.85 });
const wallGeo = new THREE.BoxGeometry(0.4, 4.2, CONFIG.corridorLength + 6);
const leftWall = new THREE.Mesh(wallGeo, wallMat);
leftWall.position.set(-CONFIG.corridorWidth / 2, 2.1, 0);
const rightWall = leftWall.clone();
rightWall.position.x = CONFIG.corridorWidth / 2;
scene.add(leftWall, rightWall);

const textureLoader = new THREE.TextureLoader();
const frameGeo = new THREE.PlaneGeometry(2.5, 1.7);

function addWallPhotos(sideUrls, sideSign) {
  const zStart = CONFIG.corridorLength / 2 - 6;
  const zStep = (CONFIG.corridorLength - 12) / Math.max(sideUrls.length - 1, 1);

  sideUrls.forEach((url, index) => {
    const tex = textureLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const mesh = new THREE.Mesh(frameGeo, mat);
    const z = zStart - index * zStep;
    const x = sideSign * (CONFIG.corridorWidth / 2 - 0.25);
    mesh.position.set(x, 2.0, z);
    mesh.rotation.y = sideSign < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(mesh);
  });
}

addWallPhotos(CONFIG.photos.left, -1);
addWallPhotos(CONFIG.photos.right, 1);

const flames = [];
const cakeGeo = new THREE.CylinderGeometry(0.55, 0.6, 0.45, 20);
const cakeMat = new THREE.MeshStandardMaterial({ color: 0xff6b9d });
const candleGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.35, 10);
const candleMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
const flameGeo = new THREE.SphereGeometry(0.09, 10, 10);
const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });

for (let z = CONFIG.corridorLength / 2 - 6; z > -CONFIG.corridorLength / 2 + 5; z -= 6) {
  for (const side of [-1, 1]) {
    const group = new THREE.Group();
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.75, 0.9, 16),
      new THREE.MeshStandardMaterial({ color: 0x49397a })
    );
    ped.position.y = 0.45;
    const cake = new THREE.Mesh(cakeGeo, cakeMat);
    cake.position.y = 1.12;
    const candle = new THREE.Mesh(candleGeo, candleMat);
    candle.position.y = 1.5;
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 1.74;
    group.add(ped, cake, candle, flame);
    group.position.set(side * (CONFIG.corridorWidth / 2 - 1.05), 0, z);
    scene.add(group);
    flames.push(flame);
  }
}

const chestZ = -CONFIG.corridorLength / 2 + 2.4;
const chest = new THREE.Group();
const base = new THREE.Mesh(
  new THREE.BoxGeometry(1.7, 0.95, 1.1),
  new THREE.MeshStandardMaterial({ color: 0x8d4925, roughness: 0.5 })
);
base.position.y = 0.48;
const lid = new THREE.Mesh(
  new THREE.BoxGeometry(1.76, 0.45, 1.16),
  new THREE.MeshStandardMaterial({ color: 0xb56532, roughness: 0.45 })
);
lid.position.set(0, 1.12, 0);
const trim = new THREE.Mesh(
  new THREE.BoxGeometry(1.82, 0.14, 1.22),
  new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.6, roughness: 0.25 })
);
trim.position.set(0, 0.95, 0);
chest.add(base, lid, trim);
chest.position.set(0, 0, chestZ);
scene.add(chest);

const joy = document.getElementById("joy");
const knob = document.getElementById("knob");
const joyVec = { x: 0, y: 0 };
let activePointerId = null;
const maxR = 40;

function updateKnob(clientX, clientY) {
  const rect = joy.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const len = Math.hypot(dx, dy);
  if (len > maxR) {
    dx = (dx / len) * maxR;
    dy = (dy / len) * maxR;
  }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyVec.x = dx / maxR;
  joyVec.y = dy / maxR;
}

joy.addEventListener("pointerdown", (e) => {
  activePointerId = e.pointerId;
  joy.setPointerCapture(e.pointerId);
  updateKnob(e.clientX, e.clientY);
});
joy.addEventListener("pointermove", (e) => {
  if (e.pointerId === activePointerId) updateKnob(e.clientX, e.clientY);
});
function resetJoy(e) {
  if (e.pointerId !== activePointerId) return;
  activePointerId = null;
  joyVec.x = 0;
  joyVec.y = 0;
  knob.style.transform = "translate(0px, 0px)";
}
joy.addEventListener("pointerup", resetJoy);
joy.addEventListener("pointercancel", resetJoy);

const openBtn = document.getElementById("openChestBtn");
const modal = document.getElementById("videoModal");
const video = document.getElementById("wishVideo");
video.src = CONFIG.videoUrl;
video.load();
const closeBtn = document.getElementById("closeModalBtn");

let yaw = 0;
let chestOpened = false;
const clock = new THREE.Clock();

openBtn.addEventListener("click", async () => {
  chestOpened = true;
  joy.style.display = "none";
  openBtn.classList.remove("show");
  modal.classList.add("show");
  try { await video.play(); } catch (_) {}
});

closeBtn.addEventListener("click", () => {
  video.pause();
  modal.classList.remove("show");
  joy.style.display = "block";
});

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (!modal.classList.contains("show")) {
    const turnInput = CONFIG.invertX ? -joyVec.x : joyVec.x;
    const moveInput = CONFIG.invertY ? -joyVec.y : joyVec.y;

    yaw -= turnInput * CONFIG.turnSpeed * dt;

    const speed = -moveInput * CONFIG.moveSpeed * dt;
    const nextX = camera.position.x - Math.sin(yaw) * speed;
    const nextZ = camera.position.z - Math.cos(yaw) * speed;

    const halfW = CONFIG.corridorWidth / 2 - 0.7;
    const halfL = CONFIG.corridorLength / 2 - 1.2;
    camera.position.x = Math.max(-halfW, Math.min(halfW, nextX));
    camera.position.z = Math.max(-halfL, Math.min(halfL, nextZ));
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
  }

  flames.forEach((f, idx) => {
    const s = 0.85 + Math.sin(t * 12 + idx) * 0.22;
    f.scale.set(s, s * 1.25, s);
  });

  if (chestOpened && lid.rotation.x > -1.35) {
    lid.rotation.x -= 2.4 * dt;
  }

  const dist = Math.hypot(camera.position.x, camera.position.z - chestZ);
  openBtn.classList.toggle("show", dist < 3.6 && !modal.classList.contains("show"));

  renderer.render(scene, camera);
}
animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
