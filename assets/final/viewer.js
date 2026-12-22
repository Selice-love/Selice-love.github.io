import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas = document.getElementById('viewer-canvas');
const shell = document.getElementById('viewer-shell');
const loading = document.getElementById('viewer-loading');
const resetBtn = document.getElementById('viewer-reset');
const rotateBtn = document.getElementById('viewer-rotate');
const wireBtn = document.getElementById('viewer-wire');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
  loading.innerHTML = '<p>当前浏览器不支持 WebGL，无法显示 3D 模型。</p>';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 100);
const defaultCam = new THREE.Vector3(3.4, 2.0, 3.8);
camera.position.copy(defaultCam);

scene.add(new THREE.HemisphereLight(0xffffff, 0x9c8f7c, 2.4));
const key = new THREE.DirectionalLight(0xffffff, 2.8);
key.position.set(4, 6, 5);
scene.add(key);
const fill = new THREE.DirectionalLight(0xd8ccff, 1.3);
fill.position.set(-5, 2, -3);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffd3a0, 1.0);
rim.position.set(0, -3, -5);
scene.add(rim);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.minDistance = 1.8;
controls.maxDistance = 12;
controls.enablePan = false;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.85;
controls.target.set(0, 0, 0);

let model = null;

function resize() {
  const w = shell.clientWidth;
  const h = shell.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(shell);
window.addEventListener('resize', resize);
resize();

const loader = new GLTFLoader();
loader.load(
  'assets/final/routek.glb',
  (gltf) => {
    model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    const maxSize = Math.max(size.x, size.y, size.z) || 1;
    model.scale.setScalar(2.6 / maxSize);
    scene.add(model);

    const fit = 2.6 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.18;
    defaultCam.set(fit * 0.92, fit * 0.48, fit * 0.55);
    camera.position.copy(defaultCam);
    controls.target.set(0, 0, 0);
    controls.update();
    loading.classList.add('is-hidden');
  },
  (xhr) => {
    if (xhr.total) {
      const bar = loading.querySelector('.bar span');
      if (bar) bar.style.width = Math.round((xhr.loaded / xhr.total) * 100) + '%';
    }
  },
  (err) => {
    console.error('3D 模型加载失败：', err);
    loading.innerHTML = '<p>模型加载失败，请确认 assets/final/routek.glb 已上传。</p>';
  }
);

controls.addEventListener('start', () => {
  if (controls.autoRotate) {
    controls.autoRotate = false;
    rotateBtn.setAttribute('aria-pressed', 'false');
  }
});

resetBtn.addEventListener('click', () => {
  camera.position.copy(defaultCam);
  controls.target.set(0, 0, 0);
  controls.update();
});

rotateBtn.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  rotateBtn.setAttribute('aria-pressed', String(controls.autoRotate));
});

wireBtn.addEventListener('click', () => {
  if (!model) return;
  const on = wireBtn.getAttribute('aria-pressed') !== 'true';
  model.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      m.wireframe = on;
      m.needsUpdate = true;
    });
  });
  wireBtn.setAttribute('aria-pressed', String(on));
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();

const posterDialog = document.getElementById('poster-dialog');
document.getElementById('poster-open').addEventListener('click', () => posterDialog.showModal());
document.getElementById('poster-close').addEventListener('click', () => posterDialog.close());
posterDialog.addEventListener('click', (e) => {
  if (e.target === posterDialog) posterDialog.close();
});
