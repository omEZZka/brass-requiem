import * as THREE from 'three';
export const NPC_LOOKS = {};
export function createNPC(look, P) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, look.height || 1.7, 10), new THREE.MeshStandardMaterial({ color: 0x6a5a4a }));
  m.position.y = (look.height || 1.7) / 2;
  g.add(m);
  g.userData.height = look.height || 1.7;
  g.userData.update = () => {};
  g.userData.setTalking = () => {};
  return g;
}
