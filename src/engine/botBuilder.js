import * as THREE from 'three';
import { JOINT_DEFS, rad } from './constants.js';
import { drawVisorFace } from './visorTexture.js';

export function getFinishProps(finish) {
  switch (finish) {
    case 'matte':    return { roughness: 0.86, metalness: 0.04 };
    case 'glossy':   return { roughness: 0.16, metalness: 0.18 };
    case 'metallic': return { roughness: 0.28, metalness: 0.82 };
    default:         return { roughness: 0.42, metalness: 0.22 }; // satin
  }
}

function disposeGroupGeometries(group) {
  group.traverse((child) => {
    if (child.isMesh && child.geometry) {
      child.geometry.dispose();
    }
  });
}

export function buildBotVisual(bot) {
  const root = new THREE.Group();
  root.userData = { kind: 'bot', id: bot.id };

  const fp = getFinishProps(bot.finish);
  const matPrimary = new THREE.MeshStandardMaterial({ color: bot.colors.primary, ...fp });
  const matSecondary = new THREE.MeshStandardMaterial({ color: bot.colors.secondary, roughness: 0.55, metalness: 0.35 });
  const matAccent = new THREE.MeshStandardMaterial({
    color: bot.colors.accent,
    emissive: bot.colors.accent,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.2,
  });

  const visorCanvas = document.createElement('canvas');
  visorCanvas.width = 256;
  visorCanvas.height = 128;
  const visorCtx = visorCanvas.getContext('2d');
  drawVisorFace(visorCtx, 256, 128, bot.expression, bot.colors.accent);

  const visorTex = new THREE.CanvasTexture(visorCanvas);
  visorTex.colorSpace = THREE.SRGBColorSpace;
  const matVisor = new THREE.MeshStandardMaterial({
    map: visorTex,
    emissiveMap: visorTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.85,
    roughness: 0.15,
    metalness: 0.1,
  });

  const tagMesh = (mesh, jointKey = null) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { kind: 'bot', id: bot.id, jointKey };
    return mesh;
  };

  const joints = {};

  // HIPS / PELVIS (y = 0.88 so feet land cleanly at y = 0.00)
  const hips = new THREE.Group();
  hips.position.set(0, 0.88, 0);
  root.add(hips);
  joints.hips = hips;

  const pelvisMesh = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.20), matSecondary), 'hips');
  hips.add(pelvisMesh);

  const beltMesh = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.215), matAccent), 'hips');
  beltMesh.position.set(0, 0.035, 0);
  hips.add(beltMesh);

  // TORSO
  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0);
  hips.add(torso);
  joints.torso = torso;

  const waist = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.10, 16), matSecondary), 'torso');
  waist.position.set(0, 0.04, 0);
  torso.add(waist);

  const chest = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.34, 0.24), matPrimary), 'torso');
  chest.position.set(0, 0.25, 0);
  torso.add(chest);

  const core = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 20), matAccent), 'torso');
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 0.27, 0.12);
  torso.add(core);

  [-1, 1].forEach((side) => {
    const cap = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 12), matSecondary), 'torso');
    cap.position.set(side * 0.23, 0.35, 0);
    torso.add(cap);
  });

  // Back pack detail
  const pack = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.09), matSecondary), 'torso');
  pack.position.set(0, 0.27, -0.15);
  torso.add(pack);
  const packLed = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.025, 0.02), matAccent), 'torso');
  packLed.position.set(0, 0.33, -0.195);
  torso.add(packLed);

  // Neck + HEAD
  const neck = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 16), matSecondary), 'head');
  neck.position.set(0, 0.44, 0);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.48, 0);
  torso.add(head);
  joints.head = head;

  const headShapeGroup = new THREE.Group();
  head.add(headShapeGroup);
  const accessoryGroup = new THREE.Group();
  head.add(accessoryGroup);

  const buildHeadGeometry = () => {
    disposeGroupGeometries(headShapeGroup);
    headShapeGroup.clear();
    const st = bot.headStyle;
    if (st === 'boxy') {
      const h = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.27), matPrimary), 'head');
      h.position.set(0, 0.14, 0);
      headShapeGroup.add(h);
      const visor = tagMesh(new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), matVisor), 'head');
      visor.position.set(0, 0.14, 0.138);
      headShapeGroup.add(visor);
    } else if (st === 'dome') {
      const h = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 20), matPrimary), 'head');
      h.position.set(0, 0.16, 0);
      headShapeGroup.add(h);
      const collar = tagMesh(new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 10, 24), matSecondary), 'head');
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.015, 0);
      headShapeGroup.add(collar);
      const visor = tagMesh(
        new THREE.Mesh(
          new THREE.SphereGeometry(0.155, 22, 16, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.26, Math.PI * 0.42),
          matVisor
        ),
        'head'
      );
      visor.rotation.y = Math.PI * 0.5;
      visor.position.set(0, 0.16, 0.04);
      headShapeGroup.add(visor);
    } else if (st === 'sleek') {
      const h = tagMesh(new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.10, 12, 20), matPrimary), 'head');
      h.rotation.z = Math.PI / 2;
      h.position.set(0, 0.14, 0);
      headShapeGroup.add(h);
      const visor = tagMesh(new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.12), matVisor), 'head');
      visor.position.set(0, 0.14, 0.136);
      headShapeGroup.add(visor);
    } else {
      const h = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 20), matPrimary), 'head');
      h.scale.set(1.08, 0.94, 0.98);
      h.position.set(0, 0.145, 0);
      headShapeGroup.add(h);
      const bezel = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.15, 0.06), matSecondary), 'head');
      bezel.position.set(0, 0.145, 0.135);
      headShapeGroup.add(bezel);
      const visor = tagMesh(new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), matVisor), 'head');
      visor.position.set(0, 0.145, 0.168);
      headShapeGroup.add(visor);
    }
    [-1, 1].forEach((side) => {
      const ear = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 16), matSecondary), 'head');
      ear.rotation.z = Math.PI / 2;
      ear.position.set(side * 0.18, 0.14, 0);
      headShapeGroup.add(ear);
    });
  };

  const buildAccessory = () => {
    disposeGroupGeometries(accessoryGroup);
    accessoryGroup.clear();
    const acc = bot.accessory;
    const topY = bot.headStyle === 'dome' ? 0.34 : 0.295;
    if (acc === 'antenna') {
      const stem = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.14, 10), matSecondary), 'head');
      stem.position.set(0, topY + 0.05, 0);
      accessoryGroup.add(stem);
      const bulb = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), matAccent), 'head');
      bulb.position.set(0, topY + 0.13, 0);
      accessoryGroup.add(bulb);
    } else if (acc === 'headphones') {
      const band = tagMesh(new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.022, 10, 24, Math.PI), matSecondary), 'head');
      band.position.set(0, 0.15, 0);
      accessoryGroup.add(band);
      [-1, 1].forEach((side) => {
        const cup = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 16), matAccent), 'head');
        cup.rotation.z = Math.PI / 2;
        cup.position.set(side * 0.205, 0.14, 0);
        accessoryGroup.add(cup);
      });
    } else if (acc === 'tophat') {
      const brim = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.022, 24), matSecondary), 'head');
      brim.position.set(0, topY - 0.01, 0);
      accessoryGroup.add(brim);
      const crown = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.22, 24), matSecondary), 'head');
      crown.position.set(0, topY + 0.10, 0);
      accessoryGroup.add(crown);
      const ribbon = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.118, 0.04, 24), matAccent), 'head');
      ribbon.position.set(0, topY + 0.025, 0);
      accessoryGroup.add(ribbon);
    } else if (acc === 'cap') {
      const dome = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), matAccent), 'head');
      dome.position.set(0, topY - 0.08, 0);
      accessoryGroup.add(dome);
      const bill = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.16), matSecondary), 'head');
      bill.position.set(0, topY - 0.07, 0.15);
      bill.rotation.x = 0.08;
      accessoryGroup.add(bill);
    } else if (acc === 'crown') {
      const base = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.07, 16), matAccent), 'head');
      base.position.set(0, topY + 0.01, 0);
      accessoryGroup.add(base);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = tagMesh(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 6), matAccent), 'head');
        spike.position.set(Math.sin(a) * 0.105, topY + 0.08, Math.cos(a) * 0.105);
        accessoryGroup.add(spike);
      }
    } else if (acc === 'catears') {
      [-1, 1].forEach((side) => {
        const ear = tagMesh(new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 4), matPrimary), 'head');
        ear.position.set(side * 0.11, topY + 0.01, 0);
        ear.rotation.z = -side * 0.25;
        ear.rotation.y = Math.PI / 4;
        accessoryGroup.add(ear);
        const inner = tagMesh(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 4), matAccent), 'head');
        inner.position.set(side * 0.11, topY, 0.022);
        inner.rotation.z = -side * 0.25;
        inner.rotation.y = Math.PI / 4;
        accessoryGroup.add(inner);
      });
    }
  };

  buildHeadGeometry();
  buildAccessory();

  // ARMS (facing +Z => +X is character's LEFT)
  const buildArmAnatomical = (isLeft) => {
    const side = isLeft ? 1 : -1;
    const prefix = isLeft ? 'l' : 'r';

    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.275, 0.35, 0);
    torso.add(shoulder);
    joints[prefix + 'Shoulder'] = shoulder;

    const upper = tagMesh(new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.17, 8, 14), matPrimary), prefix + 'Shoulder');
    upper.position.set(0, -0.135, 0);
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);
    joints[prefix + 'Elbow'] = elbow;

    const elbowBall = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), matSecondary), prefix + 'Elbow');
    elbow.add(elbowBall);

    const forearm = tagMesh(new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 8, 14), matPrimary), prefix + 'Elbow');
    forearm.position.set(0, -0.13, 0);
    elbow.add(forearm);

    const cuff = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.05, 0.04, 12), matSecondary), prefix + 'Elbow');
    cuff.position.set(0, -0.23, 0);
    elbow.add(cuff);

    const hand = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.10, 0.065), matSecondary), prefix + 'Elbow');
    hand.position.set(0, -0.295, 0);
    elbow.add(hand);

    const thumb = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.05, 0.035), matAccent), prefix + 'Elbow');
    thumb.position.set(-side * 0.048, -0.28, 0.025);
    elbow.add(thumb);
  };
  buildArmAnatomical(true);
  buildArmAnatomical(false);

  // LEGS (facing +Z => +X is character's LEFT)
  const buildLeg = (isLeft) => {
    const side = isLeft ? 1 : -1;
    const prefix = isLeft ? 'l' : 'r';

    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.03, 0);
    hips.add(hip);
    joints[prefix + 'Hip'] = hip;

    const hipBall = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), matSecondary), prefix + 'Hip');
    hip.add(hipBall);

    const thigh = tagMesh(new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 8, 14), matPrimary), prefix + 'Hip');
    thigh.position.set(0, -0.19, 0);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    hip.add(knee);
    joints[prefix + 'Knee'] = knee;

    const kneeBall = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), matSecondary), prefix + 'Knee');
    knee.add(kneeBall);

    const shin = tagMesh(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 8, 14), matPrimary), prefix + 'Knee');
    shin.position.set(0, -0.19, 0);
    knee.add(shin);

    // Foot bottom lands exactly at world y = 0.88 - 0.03 - 0.38 - 0.47 = 0.00
    const foot = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.09, 0.24), matSecondary), prefix + 'Knee');
    foot.position.set(0, -0.425, 0.05);
    knee.add(foot);

    const toe = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.06), matAccent), prefix + 'Knee');
    toe.position.set(0, -0.445, 0.16);
    knee.add(toe);
  };
  buildLeg(true);
  buildLeg(false);

  return {
    root,
    joints,
    matPrimary,
    matSecondary,
    matAccent,
    matVisor,
    visorCanvas,
    visorCtx,
    visorTex,
    buildHeadGeometry,
    buildAccessory,
  };
}

export function applyBotTransforms(bot) {
  bot.visual.root.position.fromArray(bot.position);
  bot.visual.root.rotation.set(0, rad(bot.rotationY), 0);
  bot.visual.root.scale.setScalar(bot.scale);
  bot.visual.root.visible = bot.visible;
  for (const def of JOINT_DEFS) {
    const arr = bot.joints[def.key] || [0, 0, 0];
    bot.visual.joints[def.key].rotation.set(rad(arr[0]), rad(arr[1]), rad(arr[2]), 'XYZ');
  }
}

export function applyBotAppearance(bot) {
  const fp = getFinishProps(bot.finish);
  bot.visual.matPrimary.color.set(bot.colors.primary);
  bot.visual.matPrimary.roughness = fp.roughness;
  bot.visual.matPrimary.metalness = fp.metalness;
  bot.visual.matSecondary.color.set(bot.colors.secondary);
  bot.visual.matAccent.color.set(bot.colors.accent);
  bot.visual.matAccent.emissive.set(bot.colors.accent);
  drawVisorFace(bot.visual.visorCtx, 256, 128, bot.expression, bot.colors.accent);
  bot.visual.visorTex.needsUpdate = true;
}

export function disposeBotVisual(visual) {
  disposeGroupGeometries(visual.root);
  visual.matPrimary.dispose();
  visual.matSecondary.dispose();
  visual.matAccent.dispose();
  visual.matVisor.dispose();
  visual.visorTex.dispose();
}
