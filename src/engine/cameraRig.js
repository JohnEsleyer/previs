import * as THREE from 'three';
import { rad } from './constants.js';

export function buildCameraRig(cam) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  group.userData = { kind: 'cam', id: cam.id };

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.45, metalness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.5, roughness: 0.3 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.9 });
  const tallyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.9 });

  const tag = (m) => {
    m.userData = { kind: 'cam', id: cam.id };
    m.castShadow = true;
    return m;
  };

  // Camera body facing -Z
  const body = tag(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.36), bodyMat));
  group.add(body);

  // Top handle
  const handle = tag(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.24), bodyMat));
  handle.position.set(0, 0.14, 0.02);
  group.add(handle);

  // Lens barrel facing -Z
  const barrel = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.18, 20), bodyMat));
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, -0.01, -0.25);
  group.add(barrel);

  // Accent ring
  const ring = tag(new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 8, 24), trimMat));
  ring.position.set(0, -0.01, -0.32);
  group.add(ring);

  // Matte box hood
  const hood = tag(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.09), bodyMat));
  hood.position.set(0, -0.01, -0.36);
  group.add(hood);

  // Front glass
  const glass = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.02, 20), lensMat));
  glass.rotation.x = Math.PI / 2;
  glass.position.set(0, -0.01, -0.35);
  group.add(glass);

  // Tally light
  const tally = tag(new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), tallyMat));
  tally.position.set(0.11, 0.11, -0.14);
  group.add(tally);

  // Frustum wireframe preview
  const frustumMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
  const frustumGeo = new THREE.BufferGeometry();
  const frustumLines = new THREE.LineSegments(frustumGeo, frustumMat);
  frustumLines.userData = { isHelper: true };
  group.add(frustumLines);

  const updateFrustum = (fovDeg) => {
    const d = 2.0;
    const h = Math.tan(rad(fovDeg) * 0.5) * d;
    const w = h * (16 / 9);
    const pts = [
      0, 0, 0, -w,  h, -d,   0, 0, 0,  w,  h, -d,
      0, 0, 0,  w, -h, -d,   0, 0, 0, -w, -h, -d,
      -w,  h, -d,  w,  h, -d,   w,  h, -d,  w, -h, -d,
       w, -h, -d, -w, -h, -d,  -w, -h, -d, -w,  h, -d,
    ];
    frustumGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  };
  updateFrustum(cam.fov);

  return { group, updateFrustum, bodyMat, trimMat, lensMat, tallyMat, frustumMat, frustumGeo };
}

export function syncCameraRig(cam, activeCameraId, selected, showCameraRigs) {
  cam.rig.group.position.fromArray(cam.position);
  cam.rig.group.rotation.set(cam.pitch, cam.yaw, cam.roll || 0, 'YXZ');
  cam.rig.updateFrustum(cam.fov);
  const isViewingThis = activeCameraId === cam.id;
  const isSelected = selected?.kind === 'cam' && selected.id === cam.id;
  cam.rig.group.visible = showCameraRigs && !isViewingThis;
  const col = isSelected ? 0xf59e0b : 0x38bdf8;
  cam.rig.trimMat.color.setHex(col);
  cam.rig.trimMat.emissive.setHex(col);
  cam.rig.frustumMat.color.setHex(col);
  cam.rig.frustumMat.opacity = isSelected ? 0.85 : 0.38;
}

export function disposeCameraRig(rig) {
  rig.group.traverse((child) => {
    if ((child.isMesh || child.isLineSegments) && child.geometry) {
      child.geometry.dispose();
    }
  });
  rig.bodyMat.dispose();
  rig.trimMat.dispose();
  rig.lensMat.dispose();
  rig.tallyMat.dispose();
  rig.frustumMat.dispose();
}
