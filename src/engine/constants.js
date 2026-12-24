import * as THREE from 'three';

export const JOINT_DEFS = [
  { key: 'head',      label: 'Head',          min: [-60, -85, -45],   max: [60, 85, 45] },
  { key: 'torso',     label: 'Torso',         min: [-75, -75, -50],   max: [75, 75, 50] },
  { key: 'hips',      label: 'Hips / Pelvis', min: [-45, -60, -40],   max: [45, 60, 40] },
  { key: 'lShoulder', label: 'L Shoulder',    min: [-180, -90, -165], max: [90, 90, 45] },
  { key: 'lElbow',    label: 'L Elbow',       min: [-150, -60, -60],  max: [5, 60, 60] },
  { key: 'rShoulder', label: 'R Shoulder',    min: [-180, -90, -45],  max: [90, 90, 165] },
  { key: 'rElbow',    label: 'R Elbow',       min: [-150, -60, -60],  max: [5, 60, 60] },
  { key: 'lHip',      label: 'L Thigh',       min: [-135, -55, -70],  max: [65, 55, 25] },
  { key: 'lKnee',     label: 'L Knee',        min: [0, -25, -15],     max: [145, 25, 15] },
  { key: 'rHip',      label: 'R Thigh',       min: [-135, -55, -25],  max: [65, 55, 70] },
  { key: 'rKnee',     label: 'R Knee',        min: [0, -25, -15],     max: [145, 25, 15] },
];

export const ZERO_POSE = () => Object.fromEntries(JOINT_DEFS.map((j) => [j.key, [0, 0, 0]]));

export const POSE_PRESETS = {
  Idle: {
    head: [4, 0, 0], torso: [2, 0, 0], hips: [0, 0, 0],
    lShoulder: [6, 0, 10], lElbow: [-18, 0, 0],
    rShoulder: [6, 0, -10], rElbow: [-18, 0, 0],
    lHip: [-3, 6, -3], lKnee: [6, 0, 0],
    rHip: [-3, -6, 3], rKnee: [6, 0, 0],
  },
  'T-Pose': {
    head: [0, 0, 0], torso: [0, 0, 0], hips: [0, 0, 0],
    lShoulder: [0, 0, 88], lElbow: [0, 0, 0],
    rShoulder: [0, 0, -88], rElbow: [0, 0, 0],
    lHip: [0, 0, 0], lKnee: [0, 0, 0],
    rHip: [0, 0, 0], rKnee: [0, 0, 0],
  },
  Wave: {
    head: [-6, -12, 8], torso: [-4, -10, 4], hips: [0, 8, 0],
    lShoulder: [10, 0, 14], lElbow: [-22, 0, 0],
    rShoulder: [-15, 0, -142], rElbow: [-55, 0, 22],
    lHip: [-4, 8, -4], lKnee: [8, 0, 0],
    rHip: [4, -6, 5], rKnee: [2, 0, 0],
  },
  Walk: {
    head: [2, 4, 0], torso: [6, -10, 0], hips: [0, 8, 0],
    lShoulder: [-34, 0, 8], lElbow: [-35, 0, 0],
    rShoulder: [30, 0, -8], rElbow: [-22, 0, 0],
    lHip: [22, 0, 0], lKnee: [14, 0, 0],
    rHip: [-32, 0, 0], rKnee: [18, 0, 0],
  },
  Run: {
    head: [10, 0, 0], torso: [18, -16, 0], hips: [4, 14, 0],
    lShoulder: [-65, 0, 12], lElbow: [-95, 0, 0],
    rShoulder: [52, 0, -12], rElbow: [-85, 0, 0],
    lHip: [42, 0, 0], lKnee: [62, 0, 0],
    rHip: [-58, 0, 0], rKnee: [24, 0, 0],
  },
  Sit: {
    head: [5, 0, 0], torso: [-4, 0, 0], hips: [0, 0, 0],
    lShoulder: [-22, 10, 10], lElbow: [-48, 0, 0],
    rShoulder: [-22, -10, -10], rElbow: [-48, 0, 0],
    lHip: [-88, 8, -4], lKnee: [88, 0, 0],
    rHip: [-88, -8, 4], rKnee: [88, 0, 0],
  },
  Point: {
    head: [-4, -18, 0], torso: [4, -16, 0], hips: [0, 10, 0],
    lShoulder: [10, 0, 16], lElbow: [-32, 0, 0],
    rShoulder: [-88, -14, -8], rElbow: [-6, 0, 0],
    lHip: [-10, 12, -8], lKnee: [14, 0, 0],
    rHip: [12, -8, 8], rKnee: [6, 0, 0],
  },
  Cheer: {
    head: [-16, 0, 0], torso: [-10, 0, 0], hips: [0, 0, 0],
    lShoulder: [-150, 0, 28], lElbow: [-22, 0, 0],
    rShoulder: [-150, 0, -28], rElbow: [-22, 0, 0],
    lHip: [-10, 12, -10], lKnee: [18, 0, 0],
    rHip: [-10, -12, 10], rKnee: [18, 0, 0],
  },
  Hero: {
    head: [-12, 14, -4], torso: [34, -18, 8], hips: [10, 10, 0],
    lShoulder: [-20, 0, 34], lElbow: [-40, 0, 0],
    rShoulder: [-72, -18, -12], rElbow: [-12, 0, 0],
    lHip: [-98, 22, -16], lKnee: [102, 0, 0],
    rHip: [34, -18, 12], rKnee: [78, 0, 0],
  },
  Think: {
    head: [16, 12, 10], torso: [10, 6, 0], hips: [0, -6, 0],
    lShoulder: [-38, 28, 14], lElbow: [-108, 0, -28],
    rShoulder: [-56, -24, -12], rElbow: [-124, 0, 32],
    lHip: [-4, 8, -4], lKnee: [8, 0, 0],
    rHip: [-4, -8, 4], rKnee: [8, 0, 0],
  },
};

export const COLOR_SWATCHES = [
  '#38bdf8', '#f59e0b', '#f43f5e', '#22c55e',
  '#a855f7', '#fb923c', '#e2e8f0', '#334155',
  '#14b8a6', '#eab308', '#ec4899', '#6366f1',
];

export const PROP_SWATCHES = [
  '#64748b', '#475569', '#94a3b8', '#78716c',
  '#b45309', '#0f766e', '#334155', '#e2e8f0',
];

export const LENS_PRESETS = [
  { label: '18mm', fov: 67 },
  { label: '24mm', fov: 53 },
  { label: '35mm', fov: 38 },
  { label: '50mm', fov: 27 },
  { label: '85mm', fov: 16 },
];

export const LIGHTING_MOODS = {
  studio: {
    label: 'Studio',
    bg: 0x1a1f29,
    fog: 0x1a1f29,
    fogNear: 28, fogFar: 85,
    floor: 0x262c38,
    grid1: 0x455066, grid2: 0x2f3747,
    hemiSky: 0xdbeafe, hemiGround: 0x1f2430, hemiInt: 0.72,
    keyColor: 0xfff3e0, keyInt: 2.1, keyPos: [9, 14, 10],
    fillColor: 0x7dd3fc, fillInt: 0.75, fillPos: [-10, 7, 5],
    rimColor: 0xfbbf24, rimInt: 0.9, rimPos: [-4, 8, -11],
  },
  daylight: {
    label: 'Daylight',
    bg: 0x9ec5e8,
    fog: 0xbad6ef,
    fogNear: 35, fogFar: 110,
    floor: 0xd6d2c8,
    grid1: 0xa49e90, grid2: 0xc2bdb2,
    hemiSky: 0xffffff, hemiGround: 0x8f8878, hemiInt: 0.95,
    keyColor: 0xfff8e7, keyInt: 2.6, keyPos: [14, 22, 12],
    fillColor: 0x93c5fd, fillInt: 0.5, fillPos: [-10, 8, -6],
    rimColor: 0xffffff, rimInt: 0.35, rimPos: [0, 10, -14],
  },
  golden: {
    label: 'Golden Hr',
    bg: 0x3b2a34,
    fog: 0x5c3c3a,
    fogNear: 26, fogFar: 85,
    floor: 0x4a3b38,
    grid1: 0x806055, grid2: 0x574540,
    hemiSky: 0xffb38a, hemiGround: 0x2b2029, hemiInt: 0.65,
    keyColor: 0xff9f45, keyInt: 2.9, keyPos: [18, 6.5, 8],
    fillColor: 0x60a5fa, fillInt: 0.65, fillPos: [-12, 9, -6],
    rimColor: 0xfde68a, rimInt: 1.0, rimPos: [-8, 5, -12],
  },
  soundstage: {
    label: 'Dark Stage',
    bg: 0x07080c,
    fog: 0x07080c,
    fogNear: 20, fogFar: 65,
    floor: 0x12141a,
    grid1: 0x2a3040, grid2: 0x191d26,
    hemiSky: 0x64748b, hemiGround: 0x090a0d, hemiInt: 0.32,
    keyColor: 0xf8fafc, keyInt: 2.4, keyPos: [5, 11, 7],
    fillColor: 0x38bdf8, fillInt: 0.55, fillPos: [-9, 4, 2],
    rimColor: 0xf59e0b, rimInt: 1.25, rimPos: [0, 6, -9],
  },
};

export const DEFAULT_BOT_NAMES = [
  'Nova', 'Atlas', 'Pixel', 'Kiro', 'Echo',
  'Bolt', 'Miso', 'Ziggy', 'Vega', 'Orbi',
];

export const DEFAULT_CAMERA_MAN = () => ({
  position: [0, 1.72, 5.4],
  yaw: 0,
  pitch: -0.07,
  roll: 0,
  fov: 50,
  speed: 6.0,
});

export const PROP_TYPES = [
  { type: 'cube', label: '+ Block' },
  { type: 'pillar', label: '+ Pillar' },
  { type: 'table', label: '+ Table' },
  { type: 'chair', label: '+ Chair' },
  { type: 'stairs', label: '+ Stairs' },
  { type: 'wall', label: '+ Wall' },
];

export const uid = (prefix) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

export const deg = (r) => THREE.MathUtils.radToDeg(r);
export const rad = (d) => THREE.MathUtils.degToRad(d);
export const round2 = (n) => Math.round(n * 100) / 100;
export const round3 = (n) => Math.round(n * 1000) / 1000;

export const cloneJoints = (joints) => {
  const src = joints || POSE_PRESETS.Idle;
  const out = {};
  for (const def of JOINT_DEFS) {
    const arr = src[def.key];
    out[def.key] = Array.isArray(arr) ? [Number(arr[0]) || 0, Number(arr[1]) || 0, Number(arr[2]) || 0] : [0, 0, 0];
  }
  return out;
};
