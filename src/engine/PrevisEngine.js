import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import {
  COLOR_SWATCHES,
  DEFAULT_BOT_NAMES,
  DEFAULT_CAMERA_MAN,
  LIGHTING_MOODS,
  POSE_PRESETS,
  ZERO_POSE,
  cloneJoints,
  deg,
  rad,
  round2,
  round3,
  uid,
} from './constants.js';
import {
  applyBotAppearance,
  applyBotTransforms,
  buildBotVisual,
  disposeBotVisual,
} from './botBuilder.js';
import {
  buildCameraRig,
  disposeCameraRig,
  syncCameraRig,
} from './cameraRig.js';
import {
  applyPropTransform,
  buildPropMesh,
  disposePropVisual,
} from './propBuilder.js';
import { downloadShot, triggerDownload } from '../utils/file.js';

function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export class PrevisEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.onToast = callbacks.onToast || (() => {});
    this.onFlash = callbacks.onFlash || (() => {});
    this.onEscape = callbacks.onEscape || (() => false);
    this.listeners = new Set();

    // Scene state
    this.state = {
      bots: [],
      cameras: [],
      props: [],
      screenshots: [],
      cameraMan: DEFAULT_CAMERA_MAN(),
      activeCameraId: 'cameraman',
      selected: null,
      selectedJoint: 'rShoulder',
      showAllJoints: false,
      gizmoMode: 'translate',
      mood: 'studio',
      showGrid: true,
      keepGridInShot: true,
      showCameraRigs: true,
      autoDownload: false,
      frameGuide: 'none',
      showThirds: false,
      hudHidden: false,
      isPointerLocked: false,
      isRightDragging: false,
      botCounter: 1,
      camCounter: 1,
      propCounter: 1,
    };

    // Input helpers
    this.keys = new Set();
    this.pointerDownPos = { x: 0, y: 0 };
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.forwardVec = new THREE.Vector3();
    this.rightVec = new THREE.Vector3();
    this.moveVec = new THREE.Vector3();
    this.clock = new THREE.Clock();
    this.rafId = 0;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(LIGHTING_MOODS.studio.bg);
    this.scene.fog = new THREE.Fog(LIGHTING_MOODS.studio.fog, 28, 85);

    // Camera
    this.viewCamera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.08, 250);
    this.viewCamera.rotation.order = 'YXZ';

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1f2430, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff3e0, 2.1);
    this.keyLight.position.set(9, 14, 10);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 55;
    const sc = 16;
    this.keyLight.shadow.camera.left = -sc;
    this.keyLight.shadow.camera.right = sc;
    this.keyLight.shadow.camera.top = sc;
    this.keyLight.shadow.camera.bottom = -sc;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    this.fillLight.position.set(-10, 7, 5);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0xfbbf24, 0.9);
    this.rimLight.position.set(-4, 8, -11);
    this.scene.add(this.rimLight);

    // Floor & Grid
    const floorGeo = new THREE.PlaneGeometry(160, 160);
    this.floorMat = new THREE.MeshStandardMaterial({
      color: LIGHTING_MOODS.studio.floor,
      roughness: 0.88,
      metalness: 0.08,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, this.floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.floorMesh.userData = { isFloor: true };
    this.scene.add(this.floorMesh);

    this.gridHelper = new THREE.GridHelper(60, 60, LIGHTING_MOODS.studio.grid1, LIGHTING_MOODS.studio.grid2);
    this.gridHelper.position.y = 0.004;
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.72;
    this.scene.add(this.gridHelper);

    // Selection Ring
    const selRingGeo = new THREE.RingGeometry(0.46, 0.54, 48);
    this.selRingMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.selectionRing = new THREE.Mesh(selRingGeo, this.selRingMat);
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.012;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    // TransformControls Gizmo
    this.transformControls = new TransformControls(this.viewCamera, canvas);
    this.transformControls.setSize(0.75);
    this.transformControls.setMode('translate');
    this.transformControls.setSpace('local');
    this.tcHelper = typeof this.transformControls.getHelper === 'function'
      ? this.transformControls.getHelper()
      : this.transformControls;
    this.scene.add(this.tcHelper);

    this._bindEvents();
    this.loadStarterScene();
    this._animate();
  }

  /* --------------------------------------------------------------------------
     Subscription / Snapshot for React
  -------------------------------------------------------------------------- */

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  getSnapshot() {
    const s = this.state;
    return {
      bots: s.bots.map((b) => ({
        id: b.id,
        name: b.name,
        visible: b.visible,
        position: [...b.position],
        rotationY: b.rotationY,
        scale: b.scale,
        colors: { ...b.colors },
        finish: b.finish,
        headStyle: b.headStyle,
        expression: b.expression,
        accessory: b.accessory,
        joints: cloneJoints(b.joints),
      })),
      cameras: s.cameras.map((c) => ({
        id: c.id,
        name: c.name,
        position: [...c.position],
        yaw: c.yaw,
        pitch: c.pitch,
        roll: c.roll || 0,
        fov: c.fov,
      })),
      props: s.props.map((p) => ({
        id: p.id,
        name: p.name,
        type: p.type,
        color: p.color,
        position: [...p.position],
        rotation: [...p.rotation],
        scale: [...p.scale],
      })),
      screenshots: [...s.screenshots],
      cameraMan: {
        ...s.cameraMan,
        position: [...s.cameraMan.position],
      },
      activeCameraId: s.activeCameraId,
      selected: s.selected ? { ...s.selected } : null,
      selectedJoint: s.selectedJoint,
      showAllJoints: s.showAllJoints,
      gizmoMode: s.gizmoMode,
      mood: s.mood,
      showGrid: s.showGrid,
      keepGridInShot: s.keepGridInShot,
      showCameraRigs: s.showCameraRigs,
      autoDownload: s.autoDownload,
      frameGuide: s.frameGuide,
      showThirds: s.showThirds,
      hudHidden: s.hudHidden,
      isPointerLocked: s.isPointerLocked,
    };
  }

  /* --------------------------------------------------------------------------
     Event Binding & Cleanup
  -------------------------------------------------------------------------- */

  _bindEvents() {
    this._handleObjectChange = () => {
      const sel = this.state.selected;
      if (!sel) return;
      if (sel.kind === 'bot') {
        const bot = this.state.bots.find((b) => b.id === sel.id);
        if (!bot) return;
        if (this.state.gizmoMode === 'translate') {
          bot.position = [
            round2(bot.visual.root.position.x),
            round2(bot.visual.root.position.y),
            round2(bot.visual.root.position.z),
          ];
          this.selectionRing.position.set(bot.position[0], 0.014, bot.position[2]);
        } else if (this.state.gizmoMode === 'rotate') {
          bot.rotationY = Math.round(deg(bot.visual.root.rotation.y));
        } else if (this.state.gizmoMode === 'joint') {
          const jObj = bot.visual.joints[this.state.selectedJoint];
          if (jObj) {
            bot.joints[this.state.selectedJoint] = [
              Math.round(deg(jObj.rotation.x)),
              Math.round(deg(jObj.rotation.y)),
              Math.round(deg(jObj.rotation.z)),
            ];
          }
        }
        this.emit();
      } else if (sel.kind === 'cam') {
        const cam = this.state.cameras.find((c) => c.id === sel.id);
        if (!cam) return;
        cam.position = [
          round2(cam.rig.group.position.x),
          round2(cam.rig.group.position.y),
          round2(cam.rig.group.position.z),
        ];
        cam.yaw = cam.rig.group.rotation.y;
        cam.pitch = cam.rig.group.rotation.x;
        cam.roll = cam.rig.group.rotation.z;
        this.emit();
      } else if (sel.kind === 'prop') {
        const prop = this.state.props.find((p) => p.id === sel.id);
        if (!prop) return;
        prop.position = [
          round2(prop.mesh.position.x),
          round2(prop.mesh.position.y),
          round2(prop.mesh.position.z),
        ];
        prop.rotation = [
          Math.round(deg(prop.mesh.rotation.x)),
          Math.round(deg(prop.mesh.rotation.y)),
          Math.round(deg(prop.mesh.rotation.z)),
        ];
        this.emit();
      }
    };
    this.transformControls.addEventListener('objectChange', this._handleObjectChange);

    this._handlePointerLockChange = () => {
      this.state.isPointerLocked = document.pointerLockElement === this.canvas;
      this.canvas.classList.toggle('fps-locked', this.state.isPointerLocked);
      this._refreshSelectionVisuals();
      this.emit();
    };

    this._handlePointerLockError = () => {
      this.onToast('Pointer lock unavailable — drag with Right Mouse + WASD to move!', 'cyan');
    };

    this._handleMouseMove = (e) => {
      const sensitivity = 0.0022;
      if (this.state.isPointerLocked) {
        this._rotateActiveCamera(-e.movementX * sensitivity, -e.movementY * sensitivity);
      } else if (this.state.isRightDragging) {
        this._rotateActiveCamera(-e.movementX * sensitivity * 1.15, -e.movementY * sensitivity * 1.15);
      }
    };

    this._handleWheel = (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      this.state.cameraMan.speed = THREE.MathUtils.clamp(
        Math.round(this.state.cameraMan.speed * factor * 10) / 10,
        1.0,
        28.0
      );
      this.emit();
    };

    this._handleContextMenu = (e) => e.preventDefault();

    this._handleMouseDown = (e) => {
      if (this.state.isPointerLocked) return;
      if (e.button === 2 || e.button === 1) {
        this.state.isRightDragging = true;
        return;
      }
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    this._handleMouseUp = (e) => {
      if (e.button === 2 || e.button === 1) {
        this.state.isRightDragging = false;
      }
    };

    this._handleClick = (e) => {
      if (this.state.isPointerLocked || this.transformControls.dragging) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 5) return;

      this.pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.viewCamera);

      const pickables = [];
      this.state.bots.forEach((b) => {
        if (b.visible) pickables.push(b.visual.root);
      });
      if (this.state.showCameraRigs) {
        this.state.cameras.forEach((c) => {
          if (c.rig.group.visible) pickables.push(c.rig.group);
        });
      }
      this.state.props.forEach((p) => pickables.push(p.mesh));

      const hits = this.raycaster.intersectObjects(pickables, true);
      const validHit = hits.find((h) => !h.object.userData?.isHelper && h.object.userData?.kind);
      if (validHit) {
        const { kind, id, jointKey } = validHit.object.userData;
        if (kind === 'bot' && jointKey) {
          this.state.selectedJoint = jointKey;
        }
        this.selectEntity(kind, id);
      } else {
        this.selectEntity(null, null);
      }
    };

    this._handleDblClick = () => {
      if (!this.state.isPointerLocked) this.enterFPSMode();
    };

    this._handleKeyDown = (e) => {
      const typing = isTypingTarget(e.target);

      // Drop stationary camera hotkey: Ctrl+G OR Ctrl+Enter (works EVEN while in FPS pointer lock)
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyG' || e.code === 'Enter')) {
        e.preventDefault();
        e.stopPropagation();
        this.dropStationaryCamera();
        return;
      }

      if (e.code === 'Escape') {
        this.onEscape();
        return;
      }

      if (typing) return;

      if (e.code === 'Space') e.preventDefault();

      this.keys.add(e.code);

      if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.captureScreenshot();
        return;
      }

      if (e.code === 'KeyH' && !e.ctrlKey && !e.metaKey) {
        this.toggleHUD();
        return;
      }

      if (e.code === 'KeyT' && !e.ctrlKey) { this.setGizmoMode('translate'); return; }
      if (e.code === 'KeyR' && !e.ctrlKey) { this.setGizmoMode('rotate'); return; }
      if (e.code === 'KeyJ' && !e.ctrlKey) { this.setGizmoMode('joint'); return; }

      if (e.code.startsWith('Digit') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const num = parseInt(e.code.replace('Digit', ''), 10);
        if (num === 1) {
          this.setActiveCamera('cameraman');
          this.onToast('Switched to Camera Man (Main FPS)', 'cyan');
        } else if (num >= 2 && num - 2 < this.state.cameras.length) {
          const targetCam = this.state.cameras[num - 2];
          this.setActiveCamera(targetCam.id);
          this.onToast(`Switched to ${targetCam.name}`, 'cyan');
        }
      }
    };

    this._handleKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._handleBlur = () => {
      this.keys.clear();
      this.state.isRightDragging = false;
    };

    this._handleResize = () => {
      this.viewCamera.aspect = window.innerWidth / window.innerHeight;
      this.viewCamera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    };

    document.addEventListener('pointerlockchange', this._handlePointerLockChange);
    document.addEventListener('pointerlockerror', this._handlePointerLockError);
    document.addEventListener('mousemove', this._handleMouseMove);
    this.canvas.addEventListener('wheel', this._handleWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this._handleContextMenu);
    this.canvas.addEventListener('mousedown', this._handleMouseDown);
    window.addEventListener('mouseup', this._handleMouseUp);
    this.canvas.addEventListener('click', this._handleClick);
    this.canvas.addEventListener('dblclick', this._handleDblClick);
    window.addEventListener('keydown', this._handleKeyDown);
    window.addEventListener('keyup', this._handleKeyUp);
    window.addEventListener('blur', this._handleBlur);
    window.addEventListener('resize', this._handleResize);
  }

  dispose() {
    cancelAnimationFrame(this.rafId);

    this.transformControls.removeEventListener('objectChange', this._handleObjectChange);
    document.removeEventListener('pointerlockchange', this._handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this._handlePointerLockError);
    document.removeEventListener('mousemove', this._handleMouseMove);
    this.canvas.removeEventListener('wheel', this._handleWheel);
    this.canvas.removeEventListener('contextmenu', this._handleContextMenu);
    this.canvas.removeEventListener('mousedown', this._handleMouseDown);
    window.removeEventListener('mouseup', this._handleMouseUp);
    this.canvas.removeEventListener('click', this._handleClick);
    this.canvas.removeEventListener('dblclick', this._handleDblClick);
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
    window.removeEventListener('blur', this._handleBlur);
    window.removeEventListener('resize', this._handleResize);

    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }

    this._clearSceneEntities();
    this.transformControls.dispose();
    this.floorMesh.geometry.dispose();
    this.floorMat.dispose();
    this.gridHelper.geometry.dispose();
    this.gridHelper.material.dispose();
    this.selectionRing.geometry.dispose();
    this.selRingMat.dispose();
    this.renderer.dispose();
    this.listeners.clear();
  }

  /* --------------------------------------------------------------------------
     Animation & Movement Loop
  -------------------------------------------------------------------------- */

  _animate = () => {
    this.rafId = requestAnimationFrame(this._animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this._updateCameraMovement(dt);
    this.renderer.render(this.scene, this.viewCamera);
  };

  _updateCameraMovement(dt) {
    if (isTypingTarget(document.activeElement)) return;

    const forward = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0)
      - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const strafe = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0)
      - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const up = (this.keys.has('Space') ? 1 : 0)
      - (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0);

    if (forward === 0 && strafe === 0 && up === 0) return;

    const pose = this._getActivePoseData();
    const boost = this.keys.has('AltLeft') || this.keys.has('AltRight') ? 2.4 : 1.0;
    const speed = this.state.cameraMan.speed * boost;

    const sinY = Math.sin(pose.yaw);
    const cosY = Math.cos(pose.yaw);
    this.forwardVec.set(-sinY, 0, -cosY);
    this.rightVec.set(cosY, 0, -sinY);

    this.moveVec.set(0, 0, 0);
    this.moveVec.addScaledVector(this.forwardVec, forward);
    this.moveVec.addScaledVector(this.rightVec, strafe);
    if (this.moveVec.lengthSq() > 0) this.moveVec.normalize();
    this.moveVec.y = up;

    pose.position[0] = round3(pose.position[0] + this.moveVec.x * speed * dt);
    pose.position[1] = round3(Math.max(0.12, pose.position[1] + this.moveVec.y * speed * dt));
    pose.position[2] = round3(pose.position[2] + this.moveVec.z * speed * dt);

    this._applyViewCamera();
    if (this.state.activeCameraId !== 'cameraman') {
      const cam = this.state.cameras.find((c) => c.id === this.state.activeCameraId);
      if (cam) this._syncRig(cam);
      this.emit();
    }
  }

  _rotateActiveCamera(deltaYaw, deltaPitch) {
    const pose = this._getActivePoseData();
    pose.yaw += deltaYaw;
    pose.pitch = THREE.MathUtils.clamp(pose.pitch + deltaPitch, rad(-89), rad(89));
    this._applyViewCamera();
    if (this.state.activeCameraId !== 'cameraman') {
      const cam = this.state.cameras.find((c) => c.id === this.state.activeCameraId);
      if (cam) this._syncRig(cam);
      this.emit();
    }
  }

  /* --------------------------------------------------------------------------
     Internal Helpers
  -------------------------------------------------------------------------- */

  _getActivePoseData() {
    if (this.state.activeCameraId === 'cameraman') {
      return this.state.cameraMan;
    }
    return this.state.cameras.find((x) => x.id === this.state.activeCameraId) || this.state.cameraMan;
  }

  _applyViewCamera() {
    const pose = this._getActivePoseData();
    this.viewCamera.position.fromArray(pose.position);
    this.viewCamera.rotation.set(pose.pitch, pose.yaw, pose.roll || 0, 'YXZ');
    if (Math.abs(this.viewCamera.fov - pose.fov) > 0.01) {
      this.viewCamera.fov = pose.fov;
      this.viewCamera.updateProjectionMatrix();
    }
  }

  _syncRig(cam) {
    syncCameraRig(cam, this.state.activeCameraId, this.state.selected, this.state.showCameraRigs);
  }

  _syncAllRigs() {
    this.state.cameras.forEach((c) => this._syncRig(c));
  }

  _refreshSelectionVisuals() {
    this.selectionRing.visible = false;
    this.transformControls.detach();

    if (!this.state.selected || this.state.isPointerLocked) return;

    if (this.state.selected.kind === 'bot') {
      const bot = this.state.bots.find((b) => b.id === this.state.selected.id);
      if (!bot) return;
      this.selectionRing.visible = bot.visible;
      this.selectionRing.position.set(bot.position[0], 0.014, bot.position[2]);
      const r = Math.max(0.45, bot.scale);
      this.selectionRing.scale.set(r, r, 1);

      if (this.state.gizmoMode === 'translate') {
        this.transformControls.setMode('translate');
        this.transformControls.setSpace('world');
        this.transformControls.attach(bot.visual.root);
      } else if (this.state.gizmoMode === 'rotate') {
        this.transformControls.setMode('rotate');
        this.transformControls.setSpace('local');
        this.transformControls.attach(bot.visual.root);
      } else if (this.state.gizmoMode === 'joint') {
        this.transformControls.setMode('rotate');
        this.transformControls.setSpace('local');
        const j = bot.visual.joints[this.state.selectedJoint];
        if (j) this.transformControls.attach(j);
      }
    } else if (this.state.selected.kind === 'cam') {
      const cam = this.state.cameras.find((c) => c.id === this.state.selected.id);
      if (!cam) return;
      if (this.state.activeCameraId !== cam.id && this.state.gizmoMode !== 'none') {
        this.transformControls.setMode(this.state.gizmoMode === 'rotate' ? 'rotate' : 'translate');
        this.transformControls.setSpace('world');
        this.transformControls.attach(cam.rig.group);
      }
    } else if (this.state.selected.kind === 'prop') {
      const prop = this.state.props.find((p) => p.id === this.state.selected.id);
      if (!prop) return;
      if (this.state.gizmoMode !== 'none') {
        this.transformControls.setMode(this.state.gizmoMode === 'rotate' ? 'rotate' : 'translate');
        this.transformControls.setSpace(this.state.gizmoMode === 'rotate' ? 'local' : 'world');
        this.transformControls.attach(prop.mesh);
      }
    }
  }

  _clearSceneEntities() {
    this.transformControls.detach();
    this.state.bots.forEach((b) => {
      this.scene.remove(b.visual.root);
      disposeBotVisual(b.visual);
    });
    this.state.cameras.forEach((c) => {
      this.scene.remove(c.rig.group);
      disposeCameraRig(c.rig);
    });
    this.state.props.forEach((p) => {
      this.scene.remove(p.mesh);
      disposePropVisual(p);
    });
    this.state.bots = [];
    this.state.cameras = [];
    this.state.props = [];
    this.state.selected = null;
  }

  _groundBotObj(bot) {
    bot.visual.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(bot.visual.root);
    if (isFinite(box.min.y)) {
      bot.position[1] = round2(bot.position[1] - box.min.y);
      applyBotTransforms(bot);
      this._refreshSelectionVisuals();
    }
  }

  /* --------------------------------------------------------------------------
     Public Camera Actions
  -------------------------------------------------------------------------- */

  enterFPSMode() {
    if (document.pointerLockElement !== this.canvas) {
      try {
        const p = this.canvas.requestPointerLock?.();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            this.onToast('Pointer lock blocked in this view — hold Right Mouse to look & use WASD to fly!', 'cyan');
          });
        }
      } catch {
        this.onToast('Hold Right Mouse Button to look & use WASD to fly!', 'cyan');
      }
    }
  }

  setActiveCamera(camId, autoSelectCam = true) {
    this.state.activeCameraId = camId;
    this._syncAllRigs();
    this._applyViewCamera();
    if (camId !== 'cameraman' && autoSelectCam) {
      this.state.selected = { kind: 'cam', id: camId };
      this._syncAllRigs();
    }
    this._refreshSelectionVisuals();
    this.emit();
  }

  createStationaryCamera(config = {}, switchToIt = false, silent = true) {
    const src = this._getActivePoseData();
    const idx = this.state.camCounter++;
    const cam = {
      id: config.id || uid('cam'),
      name: config.name || `Cam ${idx}`,
      position: config.position ? [...config.position] : [...src.position],
      yaw: config.yaw ?? src.yaw,
      pitch: config.pitch ?? src.pitch,
      roll: config.roll ?? src.roll ?? 0,
      fov: config.fov ?? src.fov,
    };
    cam.rig = buildCameraRig(cam);
    this.scene.add(cam.rig.group);
    this.state.cameras.push(cam);
    this._syncRig(cam);

    if (switchToIt) {
      this.setActiveCamera(cam.id);
    } else if (!silent) {
      this.emit();
    }
    return cam;
  }

  dropStationaryCamera() {
    const newCam = this.createStationaryCamera({}, false, false);
    this._syncAllRigs();
    this.onToast(`Saved POV as "${newCam.name}" — keep walking to find more angles!`, 'cyan');
    this.emit();
    return newCam;
  }

  updateCamera(id, patch) {
    const cam = this.state.cameras.find((c) => c.id === id);
    if (!cam) return;
    if (patch.name !== undefined) cam.name = patch.name;
    if (patch.position !== undefined) cam.position = [...patch.position];
    if (patch.yaw !== undefined) cam.yaw = patch.yaw;
    if (patch.pitch !== undefined) cam.pitch = patch.pitch;
    if (patch.roll !== undefined) cam.roll = patch.roll;
    if (patch.fov !== undefined) cam.fov = patch.fov;
    this._syncRig(cam);
    if (this.state.activeCameraId === cam.id) this._applyViewCamera();
    this.emit();
  }

  deleteCamera(id) {
    const cam = this.state.cameras.find((c) => c.id === id);
    if (!cam) return;
    this.scene.remove(cam.rig.group);
    disposeCameraRig(cam.rig);
    this.state.cameras = this.state.cameras.filter((c) => c.id !== id);
    if (this.state.activeCameraId === id) {
      this.state.activeCameraId = 'cameraman';
      this._applyViewCamera();
    }
    if (this.state.selected?.id === id) {
      this.state.selected = null;
    }
    this._syncAllRigs();
    this._refreshSelectionVisuals();
    this.emit();
    this.onToast(`Deleted "${cam.name}"`);
  }

  pilotCamera(id) {
    this.setActiveCamera(id);
    this.enterFPSMode();
  }

  matchCameraToCamMan(id) {
    const cam = this.state.cameras.find((c) => c.id === id);
    if (!cam) return;
    cam.position = [...this.state.cameraMan.position];
    cam.yaw = this.state.cameraMan.yaw;
    cam.pitch = this.state.cameraMan.pitch;
    cam.roll = 0;
    cam.fov = this.state.cameraMan.fov;
    this._syncRig(cam);
    if (this.state.activeCameraId === cam.id) this._applyViewCamera();
    this.emit();
    this.onToast(`Updated "${cam.name}" to Camera Man's POV`, 'cyan');
  }

  aimCameraAtBot(id) {
    const cam = this.state.cameras.find((c) => c.id === id);
    if (!cam) return;
    if (!this.state.bots.length) {
      this.onToast('No bots in scene to aim at', 'red');
      return;
    }
    const targetBot = this.state.bots.reduce((best, b) => {
      const d = Math.hypot(b.position[0] - cam.position[0], b.position[2] - cam.position[2]);
      return !best || d < best.d ? { b, d } : best;
    }, null).b;

    const dx = cam.position[0] - targetBot.position[0];
    const dy = cam.position[1] - (targetBot.position[1] + 1.15 * targetBot.scale);
    const dz = cam.position[2] - targetBot.position[2];
    const len = Math.max(0.001, Math.hypot(dx, dy, dz));
    cam.yaw = Math.atan2(dx, dz);
    cam.pitch = -Math.asin(THREE.MathUtils.clamp(dy / len, -0.99, 0.99));
    this._syncRig(cam);
    if (this.state.activeCameraId === cam.id) this._applyViewCamera();
    this.emit();
    this.onToast(`Aimed "${cam.name}" at ${targetBot.name}`, 'cyan');
  }

  /* --------------------------------------------------------------------------
     Public Bot Actions
  -------------------------------------------------------------------------- */

  summonBot(config = {}, selectIt = true, silent = false) {
    const idx = this.state.botCounter++;
    const palette = COLOR_SWATCHES[(idx - 1) % COLOR_SWATCHES.length];
    const offsetX = ((idx - 1) % 5) * 1.15 - (idx > 1 ? 0.6 : 0);

    const bot = {
      id: config.id || uid('bot'),
      name: config.name || `${DEFAULT_BOT_NAMES[(idx - 1) % DEFAULT_BOT_NAMES.length]}${idx > DEFAULT_BOT_NAMES.length ? ' ' + idx : ''}`,
      visible: config.visible !== false,
      position: config.position ? [...config.position] : [offsetX, 0, Math.floor((idx - 1) / 5) * -1.2],
      rotationY: config.rotationY ?? 0,
      scale: config.scale ?? 1,
      colors: {
        primary: config.colors?.primary || palette,
        secondary: config.colors?.secondary || '#1e293b',
        accent: config.colors?.accent || '#fef08a',
      },
      finish: config.finish || 'satin',
      headStyle: config.headStyle || 'round',
      expression: config.expression || 'happy',
      accessory: config.accessory || 'antenna',
      joints: cloneJoints(config.joints || POSE_PRESETS.Idle),
    };

    bot.visual = buildBotVisual(bot);
    applyBotTransforms(bot);
    this.scene.add(bot.visual.root);
    this.state.bots.push(bot);

    if (selectIt) {
      this.state.selected = { kind: 'bot', id: bot.id };
      this._syncAllRigs();
      this._refreshSelectionVisuals();
    }
    if (!silent) {
      this.emit();
      this.onToast(`Summoned bot buddy "${bot.name}"!`, 'green');
    }
    return bot;
  }

  updateBot(id, patch) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot) return;
    let transformChanged = false;
    let appearanceChanged = false;
    let headChanged = false;
    let accChanged = false;

    if (patch.name !== undefined) bot.name = patch.name;
    if (patch.position !== undefined) { bot.position = [...patch.position]; transformChanged = true; }
    if (patch.rotationY !== undefined) { bot.rotationY = patch.rotationY; transformChanged = true; }
    if (patch.scale !== undefined) { bot.scale = patch.scale; transformChanged = true; }
    if (patch.visible !== undefined) { bot.visible = patch.visible; transformChanged = true; }

    if (patch.colors !== undefined) {
      bot.colors = { ...bot.colors, ...patch.colors };
      appearanceChanged = true;
    }
    if (patch.finish !== undefined) { bot.finish = patch.finish; appearanceChanged = true; }
    if (patch.expression !== undefined) { bot.expression = patch.expression; appearanceChanged = true; }
    if (patch.headStyle !== undefined) { bot.headStyle = patch.headStyle; headChanged = true; accChanged = true; }
    if (patch.accessory !== undefined) { bot.accessory = patch.accessory; accChanged = true; }

    if (transformChanged) {
      applyBotTransforms(bot);
      this._refreshSelectionVisuals();
    }
    if (appearanceChanged) applyBotAppearance(bot);
    if (headChanged) bot.visual.buildHeadGeometry();
    if (accChanged) bot.visual.buildAccessory();

    this.emit();
  }

  updateBotJoint(id, jointKey, axis, value) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot || !bot.joints[jointKey]) return;
    bot.joints[jointKey][axis] = value;
    applyBotTransforms(bot);
    this.emit();
  }

  resetBotJoint(id, jointKey) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot || !bot.joints[jointKey]) return;
    bot.joints[jointKey] = [0, 0, 0];
    applyBotTransforms(bot);
    this.emit();
  }

  applyPosePreset(id, presetName) {
    const bot = this.state.bots.find((b) => b.id === id);
    const preset = POSE_PRESETS[presetName];
    if (!bot || !preset) return;
    bot.joints = cloneJoints(preset);
    applyBotTransforms(bot);
    this._groundBotObj(bot);
    this.emit();
    this.onToast(`Applied "${presetName}" pose to ${bot.name}`);
  }

  resetBotPose(id) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot) return;
    bot.joints = ZERO_POSE();
    applyBotTransforms(bot);
    this._groundBotObj(bot);
    this.emit();
  }

  mirrorBotPose(id) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot) return;
    const mirror = (src) => [src[0], -src[1], -src[2]];
    bot.joints.lShoulder = mirror(bot.joints.rShoulder);
    bot.joints.lElbow = mirror(bot.joints.rElbow);
    bot.joints.lHip = mirror(bot.joints.rHip);
    bot.joints.lKnee = mirror(bot.joints.rKnee);
    applyBotTransforms(bot);
    this.emit();
    this.onToast('Mirrored Right → Left limbs');
  }

  groundBot(id) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot) return;
    this._groundBotObj(bot);
    this.emit();
    this.onToast(`Snapped "${bot.name}" to floor`);
  }

  frameBot(id) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot) return;
    const pose = this._getActivePoseData();
    const target = new THREE.Vector3(bot.position[0], bot.position[1] + 1.05 * bot.scale, bot.position[2]);
    const dir = new THREE.Vector3(
      pose.position[0] - target.x,
      pose.position[1] - target.y,
      pose.position[2] - target.z
    );
    if (dir.lengthSq() < 0.01) dir.set(0, 0.3, 1);
    dir.normalize();
    pose.yaw = Math.atan2(dir.x, dir.z);
    pose.pitch = -Math.asin(THREE.MathUtils.clamp(dir.y, -0.99, 0.99));
    this._applyViewCamera();
    if (this.state.activeCameraId !== 'cameraman') {
      const c = this.state.cameras.find((x) => x.id === this.state.activeCameraId);
      if (c) this._syncRig(c);
      this.emit();
    }
  }

  toggleBotVisibility(id) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot) return;
    bot.visible = !bot.visible;
    applyBotTransforms(bot);
    this._refreshSelectionVisuals();
    this.emit();
  }

  duplicateBot(id) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot) return;
    const clone = this.summonBot(
      {
        ...bot,
        id: undefined,
        name: `${bot.name} Copy`,
        position: [bot.position[0] + 0.9, bot.position[1], bot.position[2]],
        colors: { ...bot.colors },
        joints: cloneJoints(bot.joints),
      },
      true,
      true
    );
    this.emit();
    this.onToast(`Duplicated "${clone.name}"`);
  }

  deleteBot(id) {
    const bot = this.state.bots.find((b) => b.id === id);
    if (!bot) return;
    this.scene.remove(bot.visual.root);
    disposeBotVisual(bot.visual);
    this.state.bots = this.state.bots.filter((b) => b.id !== id);
    if (this.state.selected?.id === id) {
      this.state.selected = null;
      this._refreshSelectionVisuals();
    }
    this.emit();
    this.onToast(`Removed "${bot.name}"`);
  }

  /* --------------------------------------------------------------------------
     Public Prop Actions
  -------------------------------------------------------------------------- */

  addProp(type, config = {}, selectIt = true, silent = true) {
    const idx = this.state.propCounter++;
    const id = config.id || uid('prop');
    const label = config.name || `${type[0].toUpperCase() + type.slice(1)} ${idx}`;
    const color = config.color || '#64748b';
    const built = buildPropMesh(type, color, id);

    let position = config.position ? [...config.position] : null;
    if (!position) {
      const pose = this._getActivePoseData();
      const dropDist = 3.2;
      position = [
        round2(pose.position[0] - Math.sin(pose.yaw) * dropDist),
        0,
        round2(pose.position[2] - Math.cos(pose.yaw) * dropDist),
      ];
    }

    const prop = {
      id,
      name: label,
      type,
      color,
      position,
      rotation: config.rotation ? [...config.rotation] : [0, 0, 0],
      scale: config.scale ? [...config.scale] : [1, 1, 1],
      mesh: built.group,
      mat: built.mat,
    };
    applyPropTransform(prop);
    this.scene.add(prop.mesh);
    this.state.props.push(prop);
    if (selectIt) {
      this.state.selected = { kind: 'prop', id: prop.id };
      this._syncAllRigs();
      this._refreshSelectionVisuals();
    }
    if (!silent) {
      this.emit();
      this.onToast(`Added stage prop: ${type}`);
    }
    return prop;
  }

  updateProp(id, patch) {
    const prop = this.state.props.find((p) => p.id === id);
    if (!prop) return;
    if (patch.name !== undefined) prop.name = patch.name;
    if (patch.color !== undefined) prop.color = patch.color;
    if (patch.position !== undefined) prop.position = [...patch.position];
    if (patch.rotation !== undefined) prop.rotation = [...patch.rotation];
    if (patch.scale !== undefined) prop.scale = [...patch.scale];
    applyPropTransform(prop);
    this.emit();
  }

  deleteProp(id) {
    const prop = this.state.props.find((p) => p.id === id);
    if (!prop) return;
    this.scene.remove(prop.mesh);
    disposePropVisual(prop);
    this.state.props = this.state.props.filter((p) => p.id !== id);
    if (this.state.selected?.id === id) {
      this.state.selected = null;
      this._refreshSelectionVisuals();
    }
    this.emit();
  }

  /* --------------------------------------------------------------------------
     Selection, Gizmos & Scene Options
  -------------------------------------------------------------------------- */

  selectEntity(kind, id) {
    this.state.selected = kind && id ? { kind, id } : null;
    this._syncAllRigs();
    this._refreshSelectionVisuals();
    this.emit();
  }

  setSelectedJoint(jointKey) {
    this.state.selectedJoint = jointKey;
    this._refreshSelectionVisuals();
    this.emit();
  }

  setGizmoMode(mode) {
    this.state.gizmoMode = mode;
    this._refreshSelectionVisuals();
    this.emit();
  }

  setMood(moodKey, silent = false) {
    const m = LIGHTING_MOODS[moodKey] || LIGHTING_MOODS.studio;
    this.state.mood = LIGHTING_MOODS[moodKey] ? moodKey : 'studio';
    this.scene.background.setHex(m.bg);
    this.scene.fog.color.setHex(m.fog);
    this.scene.fog.near = m.fogNear;
    this.scene.fog.far = m.fogFar;
    this.floorMat.color.setHex(m.floor);

    this.hemiLight.color.setHex(m.hemiSky);
    this.hemiLight.groundColor.setHex(m.hemiGround);
    this.hemiLight.intensity = m.hemiInt;
    this.keyLight.color.setHex(m.keyColor);
    this.keyLight.intensity = m.keyInt;
    this.keyLight.position.set(...m.keyPos);
    this.fillLight.color.setHex(m.fillColor);
    this.fillLight.intensity = m.fillInt;
    this.fillLight.position.set(...m.fillPos);
    this.rimLight.color.setHex(m.rimColor);
    this.rimLight.intensity = m.rimInt;
    this.rimLight.position.set(...m.rimPos);

    this.scene.remove(this.gridHelper);
    this.gridHelper.geometry.dispose();
    this.gridHelper.material.dispose();
    this.gridHelper = new THREE.GridHelper(60, 60, m.grid1, m.grid2);
    this.gridHelper.position.y = 0.004;
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = this.state.mood === 'daylight' ? 0.55 : 0.72;
    this.gridHelper.visible = this.state.showGrid;
    this.scene.add(this.gridHelper);

    if (!silent) this.emit();
  }

  setSceneOption(key, value) {
    this.state[key] = value;
    if (key === 'showGrid') {
      this.gridHelper.visible = value;
    } else if (key === 'showCameraRigs') {
      this._syncAllRigs();
    }
    this.emit();
  }

  toggleHUD() {
    this.state.hudHidden = !this.state.hudHidden;
    this.emit();
    if (this.state.hudHidden) {
      this.onToast('HUD hidden — press H to restore', 'cyan');
    }
  }

  /* --------------------------------------------------------------------------
     Screenshots
  -------------------------------------------------------------------------- */

  captureScreenshot(targetCamId = null) {
    const camObj = targetCamId && targetCamId !== 'cameraman'
      ? this.state.cameras.find((c) => c.id === targetCamId)
      : (this.state.activeCameraId !== 'cameraman'
          ? this.state.cameras.find((c) => c.id === this.state.activeCameraId)
          : null);

    const camName = camObj ? camObj.name : 'Camera Man';

    // Backup state
    const prevPos = this.viewCamera.position.clone();
    const prevRot = this.viewCamera.rotation.clone();
    const prevFov = this.viewCamera.fov;
    const prevRingVis = this.selectionRing.visible;
    const prevTcVis = this.tcHelper.visible;
    const prevGridVis = this.gridHelper.visible;
    const prevRigVis = this.state.cameras.map((c) => c.rig.group.visible);

    // Hide helpers/gizmos/rigs for clean capture
    this.selectionRing.visible = false;
    this.tcHelper.visible = false;
    if (!this.state.keepGridInShot) this.gridHelper.visible = false;
    this.state.cameras.forEach((c) => {
      c.rig.group.visible = false;
    });

    if (camObj) {
      this.viewCamera.position.fromArray(camObj.position);
      this.viewCamera.rotation.set(camObj.pitch, camObj.yaw, camObj.roll || 0, 'YXZ');
      this.viewCamera.fov = camObj.fov;
      this.viewCamera.updateProjectionMatrix();
    }

    this.renderer.render(this.scene, this.viewCamera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');
    const width = this.renderer.domElement.width;
    const height = this.renderer.domElement.height;

    // Restore immediately
    this.viewCamera.position.copy(prevPos);
    this.viewCamera.rotation.copy(prevRot);
    this.viewCamera.fov = prevFov;
    this.viewCamera.updateProjectionMatrix();
    this.selectionRing.visible = prevRingVis;
    this.tcHelper.visible = prevTcVis;
    this.gridHelper.visible = prevGridVis;
    this.state.cameras.forEach((c, i) => {
      c.rig.group.visible = prevRigVis[i];
    });
    this.renderer.render(this.scene, this.viewCamera);

    const shot = {
      id: uid('shot'),
      dataUrl,
      cameraName: camName,
      timestamp: new Date().toLocaleTimeString(),
      fileSafeTime: new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19),
      width,
      height,
    };
    this.state.screenshots.unshift(shot);
    this.onFlash();
    this.emit();

    if (this.state.autoDownload) {
      downloadShot(shot);
      this.onToast(`Screenshot saved & downloaded (${camName})`, 'green');
    } else {
      this.onToast(`Saved "${camName}" → Takes (${this.state.screenshots.length})`, 'green');
    }
  }

  deleteScreenshot(id) {
    this.state.screenshots = this.state.screenshots.filter((s) => s.id !== id);
    this.emit();
  }

  clearScreenshots() {
    this.state.screenshots = [];
    this.emit();
  }

  downloadAllScreenshots() {
    const shots = this.state.screenshots;
    if (!shots.length) return;
    shots.forEach((s, idx) => {
      setTimeout(() => downloadShot(s), idx * 240);
    });
    this.onToast(`Downloading ${shots.length} screenshot(s)...`, 'cyan');
  }

  /* --------------------------------------------------------------------------
     Project Save / Load / Reset
  -------------------------------------------------------------------------- */

  serializeProject() {
    const s = this.state;
    return {
      version: 1,
      app: 'PrevisBot',
      savedAt: new Date().toISOString(),
      scene: {
        mood: s.mood,
        showGrid: s.showGrid,
        keepGridInShot: s.keepGridInShot,
        showCameraRigs: s.showCameraRigs,
        frameGuide: s.frameGuide,
        showThirds: s.showThirds,
      },
      cameraMan: {
        position: [...s.cameraMan.position],
        yaw: s.cameraMan.yaw,
        pitch: s.cameraMan.pitch,
        roll: s.cameraMan.roll || 0,
        fov: s.cameraMan.fov,
        speed: s.cameraMan.speed,
      },
      activeCameraId: s.activeCameraId,
      cameras: s.cameras.map((c) => ({
        id: c.id,
        name: c.name,
        position: [...c.position],
        yaw: c.yaw,
        pitch: c.pitch,
        roll: c.roll || 0,
        fov: c.fov,
      })),
      bots: s.bots.map((b) => ({
        id: b.id,
        name: b.name,
        visible: b.visible,
        position: [...b.position],
        rotationY: b.rotationY,
        scale: b.scale,
        colors: { ...b.colors },
        finish: b.finish,
        headStyle: b.headStyle,
        expression: b.expression,
        accessory: b.accessory,
        joints: cloneJoints(b.joints),
      })),
      props: s.props.map((p) => ({
        id: p.id,
        name: p.name,
        type: p.type,
        color: p.color,
        position: [...p.position],
        rotation: [...p.rotation],
        scale: [...p.scale],
      })),
    };
  }

  saveProjectFile() {
    const json = JSON.stringify(this.serializeProject(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    triggerDownload(url, `previs-project-${stamp}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.onToast('Project exported as JSON!', 'green');
  }

  loadProjectData(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.bots)) {
      throw new Error('Invalid Previs Bot project file');
    }
    this._clearSceneEntities();

    this.state.botCounter = 1;
    this.state.camCounter = 1;
    this.state.propCounter = 1;

    if (data.scene) {
      this.state.showGrid = data.scene.showGrid ?? true;
      this.state.keepGridInShot = data.scene.keepGridInShot ?? true;
      this.state.showCameraRigs = data.scene.showCameraRigs ?? true;
      this.state.frameGuide = data.scene.frameGuide || 'none';
      this.state.showThirds = !!data.scene.showThirds;
      this.setMood(data.scene.mood || 'studio', true);
    }

    if (data.cameraMan) {
      Object.assign(this.state.cameraMan, {
        position: data.cameraMan.position ? [...data.cameraMan.position] : [0, 1.72, 5.4],
        yaw: data.cameraMan.yaw ?? 0,
        pitch: data.cameraMan.pitch ?? -0.07,
        roll: data.cameraMan.roll ?? 0,
        fov: data.cameraMan.fov ?? 50,
        speed: data.cameraMan.speed ?? 6.0,
      });
    }

    (data.props || []).forEach((p) => this.addProp(p.type || 'cube', p, false, true));
    (data.bots || []).forEach((b) => this.summonBot(b, false, true));
    (data.cameras || []).forEach((c) => this.createStationaryCamera(c, false, true));

    this.state.botCounter = this.state.bots.length + 1;
    this.state.camCounter = this.state.cameras.length + 1;
    this.state.propCounter = this.state.props.length + 1;

    const targetActive =
      data.activeCameraId &&
      (data.activeCameraId === 'cameraman' || this.state.cameras.some((c) => c.id === data.activeCameraId))
        ? data.activeCameraId
        : 'cameraman';

    this.state.activeCameraId = targetActive;
    this._syncAllRigs();
    this._applyViewCamera();

    if (this.state.bots.length) {
      this.state.selected = { kind: 'bot', id: this.state.bots[0].id };
    }
    this._refreshSelectionVisuals();
    this.emit();
  }

  loadStarterScene() {
    this.addProp(
      'cube',
      { name: 'Riser Box', color: '#475569', position: [-2.1, 0, -1.6], scale: [1.4, 0.7, 1.4] },
      false,
      true
    );
    this.addProp(
      'pillar',
      { name: 'Stage Pillar', color: '#334155', position: [3.2, 0, -3.5], scale: [1, 1, 1] },
      false,
      true
    );

    const nova = this.summonBot(
      {
        name: 'Nova',
        position: [-0.85, 0, 0.2],
        rotationY: 20,
        colors: { primary: '#38bdf8', secondary: '#1e293b', accent: '#fef08a' },
        headStyle: 'round',
        expression: 'happy',
        accessory: 'antenna',
        joints: cloneJoints(POSE_PRESETS.Wave),
      },
      false,
      true
    );

    this.summonBot(
      {
        name: 'Atlas',
        position: [0.95, 0, -0.35],
        rotationY: -26,
        colors: { primary: '#f59e0b', secondary: '#1c1917', accent: '#7dd3fc' },
        headStyle: 'boxy',
        expression: 'sunglasses',
        accessory: 'headphones',
        joints: cloneJoints(POSE_PRESETS.Think),
      },
      false,
      true
    );

    this.createStationaryCamera(
      {
        name: 'Wide Master',
        position: [-3.4, 1.55, 3.6],
        yaw: -0.78,
        pitch: -0.08,
        roll: 0,
        fov: 42,
      },
      false,
      true
    );

    this.state.activeCameraId = 'cameraman';
    this.state.selected = { kind: 'bot', id: nova.id };
    this._syncAllRigs();
    this._applyViewCamera();
    this._refreshSelectionVisuals();
    this.emit();
  }

  resetScene() {
    this._clearSceneEntities();
    this.state.botCounter = 1;
    this.state.camCounter = 1;
    this.state.propCounter = 1;
    this.state.cameraMan = DEFAULT_CAMERA_MAN();
    this.setMood('studio', true);
    this.loadStarterScene();
    this.onToast('Reset to default studio scene', 'cyan');
  }
}
