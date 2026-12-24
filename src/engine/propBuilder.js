import * as THREE from 'three';
import { rad } from './constants.js';

export function buildPropMesh(type, color, id) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.08 });
  const tag = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData = { kind: 'prop', id };
    return m;
  };

  if (type === 'cube') {
    const m = tag(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat));
    m.position.y = 0.5;
    group.add(m);
  } else if (type === 'pillar') {
    const m = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 3.2, 20), mat));
    m.position.y = 1.6;
    group.add(m);
  } else if (type === 'wall') {
    const m = tag(new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.6, 0.24), mat));
    m.position.y = 1.3;
    group.add(m);
  } else if (type === 'table') {
    const top = tag(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.9), mat));
    top.position.y = 0.74;
    group.add(top);
    [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]].forEach(([x, z]) => {
      const leg = tag(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), mat));
      leg.position.set(x, 0.36, z);
      group.add(leg);
    });
  } else if (type === 'chair') {
    const seat = tag(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), mat));
    seat.position.y = 0.46;
    group.add(seat);
    const back = tag(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.52, 0.06), mat));
    back.position.set(0, 0.75, -0.22);
    group.add(back);
    [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([x, z]) => {
      const leg = tag(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), mat));
      leg.position.set(x, 0.225, z);
      group.add(leg);
    });
  } else if (type === 'stairs') {
    for (let i = 0; i < 6; i++) {
      const stepH = (i + 1) * 0.22;
      const s = tag(new THREE.Mesh(new THREE.BoxGeometry(1.4, stepH, 0.34), mat));
      s.position.set(0, stepH / 2, -i * 0.34);
      group.add(s);
    }
  }

  group.userData = { kind: 'prop', id };
  return { group, mat };
}

export function applyPropTransform(prop) {
  prop.mesh.position.fromArray(prop.position);
  prop.mesh.rotation.set(rad(prop.rotation[0]), rad(prop.rotation[1]), rad(prop.rotation[2]));
  prop.mesh.scale.fromArray(prop.scale);
  prop.mat.color.set(prop.color);
}

export function disposePropVisual(prop) {
  prop.mesh.traverse((child) => {
    if (child.isMesh && child.geometry) {
      child.geometry.dispose();
    }
  });
  prop.mat.dispose();
}
