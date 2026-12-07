// Временная проверка пайплайна: простая WebGL-сцена.
import * as THREE from 'three';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120c08);
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.2, 4);
scene.add(new THREE.HemisphereLight(0xffd9a0, 0x202830, 1.2));
const p = new THREE.PointLight(0xffa040, 40, 20);
p.position.set(2, 3, 2);
scene.add(p);
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1.4, 1.4, 1.4),
  new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 1, roughness: 0.35 }),
);
cube.position.y = 1;
scene.add(cube);
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 0.9 }),
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
let frames = 0;
function loop() {
  cube.rotation.y += 0.01;
  cube.rotation.x += 0.006;
  renderer.render(scene, camera);
  frames++;
  window.__frames = frames;
  requestAnimationFrame(loop);
}
loop();
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});
