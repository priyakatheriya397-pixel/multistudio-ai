import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SchoolAudio } from './audio';
import { buildCampus, BuiltCampus } from './campusBuilder';
import {
  applyUniformModeToCharacter,
  buildCharacter,
  CharacterMaterials,
  CharacterRig,
  createUniformTexturePool,
  poseCharacterChat,
  poseCharacterIdle,
  poseCharacterSeated,
  poseCharacterWalk,
} from './character';
import { createTextureBundle, TextureBundle } from './textures';
import {
  CAMPUS_ZONES,
  CampusZone,
  CameraMode,
  ColliderBox,
  GamePhase,
  HouseId,
  HudSnapshot,
  SaveState,
  SCHOOL_TASKS,
  SchoolTask,
  TaskId,
  TimeOfDay,
  UniformMode,
} from './types';

const SAVE_KEY = 'jps_rudrapur_sim_v1';

// Pre-allocated scratch helpers (Zero GC inside render loop)
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function loadSave(): SaveState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<SaveState>;
      return {
        completedTasks: Array.isArray(p.completedTasks) ? p.completedTasks : [],
        housePoints: Number(p.housePoints) || 0,
        goalsScored: Number(p.goalsScored) || 0,
        uniformMode: p.uniformMode === 'tracksuit' ? 'tracksuit' : 'regular',
        houseId: p.houseId === 'raman' || p.houseId === 'tagore' || p.houseId === 'ashoka' || p.houseId === 'shivaji' ? p.houseId : 'tagore',
        timeOfDay: p.timeOfDay === 'noon' || p.timeOfDay === 'golden' || p.timeOfDay === 'night' ? p.timeOfDay : 'morning',
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    completedTasks: [],
    housePoints: 0,
    goalsScored: 0,
    uniformMode: 'regular',
    houseId: 'tagore',
    timeOfDay: 'morning',
  };
}

function persistSave(save: SaveState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore
  }
}

export class SchoolSimEngine {
  private container: HTMLElement;
  private onHud: (snap: HudSnapshot) => void;
  private onOpenTask: (task: SchoolTask) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  // Smooth lighting interpolation targets
  private targetBg = new THREE.Color(0xb8dbf7);
  private targetFogColor = new THREE.Color(0xcce4f8);
  private targetFogDensity = 0.0046;
  private targetKeyColor = new THREE.Color(0xfff1d6);
  private targetKeyIntensity = 2.0;
  private targetKeyPos = new THREE.Vector3(42, 62, 54);
  private targetHemiSky = new THREE.Color(0xdaf0ff);
  private targetHemiGround = new THREE.Color(0x5b7c46);
  private targetHemiIntensity = 0.85;
  private targetRimColor = new THREE.Color(0xbdd9f7);
  private targetRimIntensity = 0.45;
  private targetNightFactor = 0; // 0 = bright day, 1 = glowing Evening Tech Fest Lights
  private nightFactor = 0;

  // Portal camera focus override
  private portalFocusPos: THREE.Vector3 | null = null;
  private portalFocusLook: THREE.Vector3 | null = null;

  private textures: TextureBundle;
  private uniformPool: CharacterMaterials;
  private campus: BuiltCampus;
  private player: CharacterRig;
  private audio = new SchoolAudio();

  private phase: GamePhase = 'menu';
  private save: SaveState;
  private cameraMode: CameraMode = 'third_person';
  private energy = 92;
  private gameMinutes = 7 * 60 + 50; // 7:50 AM Morning Assembly time

  // Player kinematics
  private playerX = 0;
  private playerZ = 47;
  private playerYaw = Math.PI; // Facing North into campus!
  private playerRadius = 0.42;

  // Orbit camera state
  private camYaw = Math.PI;
  private camPitch = 0.34;
  private camDist = 6.8;
  private menuOrbitAngle = 0.42;

  // Football physics
  private ballVelX = 0;
  private ballVelY = 0;
  private ballVelZ = 0;

  // Input state
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private touchSprint = false;
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Loop & UI throttle
  private frameId = 0;
  private disposed = false;
  private elapsed = 0;
  private lastTimestamp = 0;
  private lastHudPush = 0;
  private toast: string | null = null;
  private toastUntil = 0;
  private lastZoneId = '';
  private modalOpen = false;
  private currentZone: CampusZone = CAMPUS_ZONES[0];

  // Bound event listeners
  private handleResize: () => void;
  private handleKeyDown: (e: KeyboardEvent) => void;
  private handleKeyUp: (e: KeyboardEvent) => void;
  private handlePointerDown: (e: PointerEvent) => void;
  private handlePointerMove: (e: PointerEvent) => void;
  private handlePointerUp: () => void;
  private handleWheel: (e: WheelEvent) => void;
  private handleContextLost: (e: Event) => void;
  private handleContextRestored: () => void;

  constructor(
    container: HTMLElement,
    onHud: (snap: HudSnapshot) => void,
    onOpenTask: (task: SchoolTask) => void
  ) {
    this.container = container;
    this.onHud = onHud;
    this.onOpenTask = onOpenTask;
    this.save = loadSave();

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0xcfe4f7, 0.0052);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0xb8d9f5);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.15,
      260
    );

    // 3-point warm Indian daylight rig
    this.hemiLight = new THREE.HemisphereLight(0xd9edff, 0x5c7c48, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
    this.keyLight.position.set(42, 68, 52);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.camera.left = -74;
      this.keyLight.shadow.camera.right = 74;
      this.keyLight.shadow.camera.top = 68;
      this.keyLight.shadow.camera.bottom = -68;
      this.keyLight.shadow.camera.near = 10;
      this.keyLight.shadow.camera.far = 175;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.03;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xbdd9f7, 0.45);
    this.rimLight.position.set(-48, 26, -42);
    this.scene.add(this.rimLight);

    // Build textures, uniform pool, campus & player before applying lighting targets
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createTextureBundle(maxAniso);
    this.uniformPool = createUniformTexturePool(this.textures);
    this.campus = buildCampus(this.textures, this.uniformPool, this.save.uniformMode);
    this.scene.add(this.campus.group);

    this.applyTimeOfDay(this.save.timeOfDay, false, true);

    this.player = buildCharacter({
      role: 'player',
      gender: 'boy',
      houseId: this.save.houseId,
      seed: 1,
      withBackpack: true,
      uniformMode: this.save.uniformMode,
      uniformPool: this.uniformPool,
      scale: 0.98,
    });
    this.player.root.position.set(this.playerX, 0, this.playerZ);
    this.player.root.rotation.y = this.playerYaw;
    this.scene.add(this.player.root);

    this.syncTaskMarkers();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.handleResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    this.handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
      if (this.phase !== 'playing' || e.repeat) return;

      if (e.code === 'KeyE' || e.code === 'Space') {
        this.triggerInteract();
      } else if (e.code === 'KeyV') {
        this.toggleCameraMode();
      } else if (e.code === 'KeyU') {
        this.toggleUniformMode();
      }
    };

    this.handleKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    this.handlePointerDown = (e: PointerEvent) => {
      if (e.target !== this.renderer.domElement) return;
      this.audio.unlock();
      this.dragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };

    this.handlePointerMove = (e: PointerEvent) => {
      if (!this.dragging || this.phase !== 'playing') return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0062;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.005, 0.08, 1.15);
    };

    this.handlePointerUp = () => {
      this.dragging = false;
    };

    this.handleWheel = (e: WheelEvent) => {
      if (this.phase !== 'playing') return;
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.006, 3.2, 14.5);
    };

    this.handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    this.handleContextRestored = () => {
      this.pushHud(true);
    };

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.lastTimestamp = performance.now();
    this.pushHud(true);
    this.scheduleTick();
  }

  // Public API for React UI
  startGame() {
    this.audio.unlock();
    this.audio.playSchoolBell();
    this.phase = 'playing';
    this.camYaw = this.playerYaw;
    this.camPitch = 0.28;
    this.camDist = 6.8;
    this.showToast('Welcome to Jaycees Public School, Rudrapur! Walk North through the gate.');
    this.pushHud(true);
  }

  returnToMenu() {
    this.audio.playClick();
    this.phase = 'menu';
    this.modalOpen = false;
    this.pushHud(true);
  }

  setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) this.keys.clear();
  }

  setTouchMove(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  setTouchSprint(s: boolean) {
    this.touchSprint = s;
  }

  toggleUniformMode() {
    this.audio.playClick();
    const next: UniformMode = this.save.uniformMode === 'regular' ? 'tracksuit' : 'regular';
    this.save.uniformMode = next;
    applyUniformModeToCharacter(this.player, next, this.uniformPool, this.save.houseId);
    this.campus.npcs.forEach((n) => {
      if (n.rig.role === 'student') {
        applyUniformModeToCharacter(n.rig, next, this.uniformPool);
      }
    });
    persistSave(this.save);
    this.showToast(next === 'tracksuit' ? 'Saturday House Tracksuit Mode Enabled' : 'Official JPS Sky Blue Uniform Equipped');
    this.pushHud(true);
  }

  setHouse(houseId: HouseId) {
    this.audio.playClick();
    this.save.houseId = houseId;
    if (this.save.uniformMode === 'tracksuit') {
      applyUniformModeToCharacter(this.player, 'tracksuit', this.uniformPool, houseId);
    }
    persistSave(this.save);
    this.pushHud(true);
  }

  toggleCameraMode() {
    this.audio.playClick();
    this.cameraMode = this.cameraMode === 'third_person' ? 'first_person' : 'third_person';
    this.player.root.visible = this.cameraMode === 'third_person';
    this.showToast(this.cameraMode === 'first_person' ? 'First-Person Walkthrough' : 'Third-Person View');
    this.pushHud(true);
  }

  toggleMute() {
    this.audio.toggleMute();
    this.pushHud(true);
  }

  focusPortalZone(zoneId: string | null) {
    if (!zoneId) {
      this.portalFocusPos = null;
      this.portalFocusLook = null;
      return;
    }
    const z = CAMPUS_ZONES.find((c) => c.id === zoneId);
    if (!z) return;
    const cx = (z.minX + z.maxX) / 2;
    const cz = (z.minZ + z.maxZ) / 2;
    this.portalFocusLook = new THREE.Vector3(cx, 2.5, cz);
    this.portalFocusPos = new THREE.Vector3(cx + 18, 16, cz + 26);
  }

  awardBonusPoints(points: number, reason: string) {
    this.save.housePoints += points;
    persistSave(this.save);
    this.showToast(`${reason} (+${points} House Points)`);
    this.pushHud(true);
  }

  applyTimeOfDay(tod: TimeOfDay, saveIt = true, immediate = false) {
    this.save.timeOfDay = tod;
    if (tod === 'morning') {
      this.targetBg.setHex(0xb8dbf7);
      this.targetFogColor.setHex(0xcce4f8);
      this.targetFogDensity = 0.0046;
      this.targetKeyColor.setHex(0xfff1d6);
      this.targetKeyIntensity = 2.0;
      this.targetKeyPos.set(42, 62, 54);
      this.targetHemiSky.setHex(0xdaf0ff);
      this.targetHemiGround.setHex(0x5b7c46);
      this.targetHemiIntensity = 0.85;
      this.targetRimColor.setHex(0xbdd9f7);
      this.targetRimIntensity = 0.45;
      this.targetNightFactor = 0;
    } else if (tod === 'noon') {
      this.targetBg.setHex(0x9fd0f5);
      this.targetFogColor.setHex(0xc2e0f7);
      this.targetFogDensity = 0.0038;
      this.targetKeyColor.setHex(0xfffaf0);
      this.targetKeyIntensity = 2.25;
      this.targetKeyPos.set(16, 86, 28);
      this.targetHemiSky.setHex(0xe8f5ff);
      this.targetHemiGround.setHex(0x63844e);
      this.targetHemiIntensity = 0.92;
      this.targetRimColor.setHex(0xdbeafe);
      this.targetRimIntensity = 0.48;
      this.targetNightFactor = 0;
    } else if (tod === 'golden') {
      this.targetBg.setHex(0xf0c292);
      this.targetFogColor.setHex(0xebbea0);
      this.targetFogDensity = 0.0062;
      this.targetKeyColor.setHex(0xffc985);
      this.targetKeyIntensity = 2.15;
      this.targetKeyPos.set(-64, 28, 38);
      this.targetHemiSky.setHex(0xffdfc2);
      this.targetHemiGround.setHex(0x4c5838);
      this.targetHemiIntensity = 0.72;
      this.targetRimColor.setHex(0x93c5fd);
      this.targetRimIntensity = 0.5;
      this.targetNightFactor = 0.35;
    } else {
      // Evening Tech Fest Lights (deep midnight navy sky + luminous cyan/gold accents)
      this.targetBg.setHex(0x071329);
      this.targetFogColor.setHex(0x091833);
      this.targetFogDensity = 0.0068;
      this.targetKeyColor.setHex(0x7cb9ff);
      this.targetKeyIntensity = 0.78;
      this.targetKeyPos.set(-48, 52, 46);
      this.targetHemiSky.setHex(0x1d4075);
      this.targetHemiGround.setHex(0x162133);
      this.targetHemiIntensity = 0.42;
      this.targetRimColor.setHex(0x38bdf8);
      this.targetRimIntensity = 0.75;
      this.targetNightFactor = 1.0;
    }

    if (immediate) {
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.copy(this.targetBg);
      } else {
        this.scene.background = this.targetBg.clone();
      }
      this.fog.color.copy(this.targetFogColor);
      this.fog.density = this.targetFogDensity;
      this.keyLight.color.copy(this.targetKeyColor);
      this.keyLight.intensity = this.targetKeyIntensity;
      this.keyLight.position.copy(this.targetKeyPos);
      this.hemiLight.color.copy(this.targetHemiSky);
      this.hemiLight.groundColor.copy(this.targetHemiGround);
      this.hemiLight.intensity = this.targetHemiIntensity;
      this.rimLight.color.copy(this.targetRimColor);
      this.rimLight.intensity = this.targetRimIntensity;
      this.nightFactor = this.targetNightFactor;
      this.applyNightFx(this.nightFactor);
    }

    if (saveIt) {
      this.audio.playClick();
      persistSave(this.save);
      this.pushHud(true);
    }
  }

  private applyNightFx(nf: number) {
    const fx = this.campus?.nightFx;
    if (!fx) return;
    fx.glassMat.emissiveIntensity = nf * 0.95;
    fx.goldStripMat.emissiveIntensity = 0.08 + nf * 1.9;
    fx.cyanStripMat.emissiveIntensity = 0.08 + nf * 2.1;
    fx.lampBulbMat.emissiveIntensity = 0.1 + nf * 2.2;
    fx.festoonMat.emissiveIntensity = 0.06 + nf * 2.0;
    fx.starMat.opacity = THREE.MathUtils.clamp((nf - 0.15) * 1.1, 0, 0.92);
    for (let i = 0; i < fx.lampLights.length; i++) {
      fx.lampLights[i].intensity = nf * 18;
    }
  }

  teleportToZone(zoneId: string) {
    const z = CAMPUS_ZONES.find((c) => c.id === zoneId);
    if (!z) return;
    this.audio.playClick();
    this.playerX = z.teleportX;
    this.playerZ = z.teleportZ;
    this.playerYaw = z.teleportYaw;
    this.camYaw = z.teleportYaw;
    this.player.root.position.set(this.playerX, 0, this.playerZ);
    this.player.root.rotation.y = this.playerYaw;
    this.showToast(`Arrived at ${z.name}`);
    this.pushHud(true);
  }

  completeTask(taskId: TaskId) {
    const task = SCHOOL_TASKS.find((t) => t.id === taskId);
    if (!task) return;

    if (taskId === 'canteen') {
      this.energy = 100;
    }
    if (taskId === 'sports') {
      this.kickFootball(true);
    }
    if (taskId === 'auditorium') {
      this.audio.playCheer();
    } else if (taskId === 'assembly') {
      this.audio.playSchoolBell();
    } else {
      this.audio.playTaskComplete();
    }

    if (!this.save.completedTasks.includes(taskId)) {
      this.save.completedTasks.push(taskId);
      this.save.housePoints += task.points;
      this.gameMinutes += 25;
      persistSave(this.save);
      this.syncTaskMarkers();
      this.showToast(`Completed: ${task.title} (+${task.points} House Points)`);
    } else {
      this.showToast(`${task.title} practiced again!`);
    }
    this.pushHud(true);
  }

  resetDayProgress() {
    this.audio.playSchoolBell();
    this.save.completedTasks = [];
    this.save.housePoints = 0;
    this.save.goalsScored = 0;
    this.energy = 92;
    this.gameMinutes = 7 * 60 + 50;
    persistSave(this.save);
    this.syncTaskMarkers();
    this.showToast('New School Day started! Morning bell rings.');
    this.pushHud(true);
  }

  triggerInteract() {
    if (this.phase !== 'playing' || this.modalOpen) return;

    // Check proximity to football first for instant joyful kicking
    const bx = this.campus.football.position.x;
    const bz = this.campus.football.position.z;
    const bDist = Math.hypot(this.playerX - bx, this.playerZ - bz);
    if (bDist < 2.6) {
      this.kickFootball(false);
      return;
    }

    const near = this.findNearbyTask();
    if (near) {
      this.audio.playClick();
      this.onOpenTask(near);
    }
  }

  private kickFootball(forceTowardGoal: boolean) {
    this.audio.playKick();
    let dirX = Math.sin(this.playerYaw);
    let dirZ = Math.cos(this.playerYaw);
    if (forceTowardGoal) {
      const gx = -62.5 - this.campus.football.position.x;
      const gz = 38.5 - this.campus.football.position.z;
      const len = Math.max(0.01, Math.hypot(gx, gz));
      dirX = gx / len;
      dirZ = gz / len;
    }
    const power = forceTowardGoal ? 16 : 12.5;
    this.ballVelX = dirX * power;
    this.ballVelZ = dirZ * power;
    this.ballVelY = 3.2;
  }

  private syncTaskMarkers() {
    Object.entries(this.campus.taskMarkers).forEach(([id, grp]) => {
      grp.visible = !this.save.completedTasks.includes(id as TaskId);
    });
  }

  private findNearbyTask(): SchoolTask | null {
    let best: SchoolTask | null = null;
    let bestD = Infinity;
    for (const t of SCHOOL_TASKS) {
      const tx = t.id === 'sports' ? this.campus.football.position.x : t.x;
      const tz = t.id === 'sports' ? this.campus.football.position.z : t.z;
      const d = Math.hypot(this.playerX - tx, this.playerZ - tz);
      if (d <= t.radius && d < bestD) {
        best = t;
        bestD = d;
      }
    }
    return best;
  }

  private detectZone(x: number, z: number): CampusZone {
    // Prefer specific interior rooms over broad courtyard
    for (let i = CAMPUS_ZONES.length - 1; i >= 0; i--) {
      const zone = CAMPUS_ZONES[i];
      if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
        return zone;
      }
    }
    return CAMPUS_ZONES[1];
  }

  private collidesAt(x: number, z: number, r: number): boolean {
    if (x < -67.5 || x > 67.5 || z < -32.8 || z > 64) return true;
    const cols: ColliderBox[] = this.campus.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private showToast(msg: string) {
    this.toast = msg;
    this.toastUntil = performance.now() + 3400;
  }

  private formatClock(): string {
    const mins = Math.floor(this.gameMinutes) % (24 * 60);
    let h = Math.floor(mins / 60);
    const m = mins % 60;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
  }

  private pushHud(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 110) return;
    this.lastHudPush = now;

    if (this.toast && now > this.toastUntil) {
      this.toast = null;
    }

    const nearby = this.phase === 'playing' ? this.findNearbyTask() : null;
    let nearbyLabel: string | null = null;
    if (nearby) {
      const done = this.save.completedTasks.includes(nearby.id);
      nearbyLabel = nearby.id === 'sports'
        ? 'Kick Football (E)'
        : done
          ? `${nearby.title} (E)`
          : `${nearby.title} · +${nearby.points} pts (E)`;
    }

    this.onHud({
      phase: this.phase,
      zoneId: this.currentZone.id,
      zoneName: this.currentZone.name,
      zoneWing: this.currentZone.wing,
      zoneInterior: this.currentZone.interior,
      clockLabel: this.formatClock(),
      completedTasks: [...this.save.completedTasks],
      totalTasks: SCHOOL_TASKS.length,
      housePoints: this.save.housePoints,
      goalsScored: this.save.goalsScored,
      energy: Math.round(this.energy),
      uniformMode: this.save.uniformMode,
      houseId: this.save.houseId,
      cameraMode: this.cameraMode,
      timeOfDay: this.save.timeOfDay,
      muted: this.audio.isMuted(),
      nearbyTask: nearby,
      nearbyLabel,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      toast: this.toast,
      allDone: this.save.completedTasks.length >= SCHOOL_TASKS.length,
    });
  }

  private updateWorld(dt: number) {
    this.elapsed += dt;

    // Smooth exponential Day / Night Campus Lighting interpolation
    const ld = 1 - Math.exp(-3.2 * dt);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(this.targetBg, ld);
    }
    this.fog.color.lerp(this.targetFogColor, ld);
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, this.targetFogDensity, ld);
    this.keyLight.color.lerp(this.targetKeyColor, ld);
    this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, this.targetKeyIntensity, ld);
    this.keyLight.position.lerp(this.targetKeyPos, ld);
    this.hemiLight.color.lerp(this.targetHemiSky, ld);
    this.hemiLight.groundColor.lerp(this.targetHemiGround, ld);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, this.targetHemiIntensity, ld);
    this.rimLight.color.lerp(this.targetRimColor, ld);
    this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, this.targetRimIntensity, ld);
    if (Math.abs(this.nightFactor - this.targetNightFactor) > 0.001) {
      this.nightFactor = THREE.MathUtils.lerp(this.nightFactor, this.targetNightFactor, ld);
      this.applyNightFx(this.nightFactor);
    }

    // Gentle campus clock progression during gameplay
    if (this.phase === 'playing') {
      this.gameMinutes += dt * 0.25;
    }

    // 1. Spin all classroom & corridor ceiling fans
    for (let i = 0; i < this.campus.ceilingFans.length; i++) {
      this.campus.ceilingFans[i].rotation.y += dt * 6.4;
    }

    // 2. Wave the Indian Tricolor flag vertices
    const fAttr = this.campus.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.campus.flagBasePos;
    for (let i = 0; i < fAttr.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const dist = bx / 3.6;
      const wave = Math.sin(this.elapsed * 4.2 - bx * 1.9 + by * 0.35) * 0.19 * dist;
      fAttr.setZ(i, wave);
    }
    fAttr.needsUpdate = true;

    // 3. Autonomous ATL Robotics Rover driving gently around the oval track
    const ra = this.elapsed * 1.1;
    const rx = 38 + Math.cos(ra) * 0.82;
    const rz = 8 + Math.sin(ra) * 0.82;
    this.campus.roverBot.position.set(rx, 0.96, rz);
    this.campus.roverBot.rotation.y = -ra;

    // 4. Gently bob & spin objective diamond markers
    Object.values(this.campus.taskMarkers).forEach((mg, idx) => {
      if (!mg.visible) return;
      const gem = mg.children[1];
      if (gem) {
        gem.position.y = 2.3 + Math.sin(this.elapsed * 2.5 + idx) * 0.18;
        gem.rotation.y += dt * 1.4;
      }
    });

    // 5. Football physics & goal detection
    const ball = this.campus.football;
    if (Math.abs(this.ballVelX) > 0.05 || Math.abs(this.ballVelZ) > 0.05 || ball.position.y > 0.285) {
      ball.position.x += this.ballVelX * dt;
      ball.position.z += this.ballVelZ * dt;
      ball.position.y += this.ballVelY * dt;
      this.ballVelY -= 12.5 * dt;
      ball.rotation.x += this.ballVelZ * dt * 2.2;
      ball.rotation.z -= this.ballVelX * dt * 2.2;

      if (ball.position.y <= 0.28) {
        ball.position.y = 0.28;
        if (Math.abs(this.ballVelY) > 1.2) {
          this.ballVelY = -this.ballVelY * 0.45;
        } else {
          this.ballVelY = 0;
        }
        const damp = Math.exp(-2.1 * dt);
        this.ballVelX *= damp;
        this.ballVelZ *= damp;
      }

      // Check goal!
      const gz = this.campus.goalZone;
      if (
        ball.position.x >= gz.minX &&
        ball.position.x <= gz.maxX &&
        ball.position.z >= gz.minZ &&
        ball.position.z <= gz.maxZ
      ) {
        this.save.goalsScored += 1;
        this.audio.playCheer();
        this.ballVelX = 0;
        this.ballVelY = 0;
        this.ballVelZ = 0;
        ball.position.set(-45, 0.28, 38.5);
        this.showToast(`GOAL! (${this.save.goalsScored} scored on the JPS ground)`);
        if (!this.save.completedTasks.includes('sports')) {
          this.completeTask('sports');
        } else {
          persistSave(this.save);
          this.pushHud(true);
        }
      }

      // Keep football inside sports field bounds
      if (ball.position.x < -66 || ball.position.x > -28 || ball.position.z < 26 || ball.position.z > 50) {
        ball.position.set(-45, 0.28, 38.5);
        this.ballVelX = 0;
        this.ballVelY = 0;
        this.ballVelZ = 0;
      }

      // Keep task marker following the football
      const sm = this.campus.taskMarkers.sports;
      if (sm) sm.position.set(ball.position.x, 0, ball.position.z);
    }

    // 6. Animate NPCs (walkers, chatters, seated writers, teachers, sports players)
    for (let i = 0; i < this.campus.npcs.length; i++) {
      const n = this.campus.npcs[i];
      if (n.mode === 'seated') {
        poseCharacterSeated(n.rig, this.elapsed);
      } else if (n.mode === 'chat' || n.mode === 'teacher') {
        poseCharacterChat(n.rig, this.elapsed);
      } else if (n.mode === 'vendor') {
        poseCharacterIdle(n.rig, this.elapsed);
      } else if (n.mode === 'sports') {
        const osc = Math.sin(this.elapsed * 1.4 + n.rig.phase);
        n.rig.root.position.x = n.baseX + osc * 1.4;
        n.rig.root.position.z = n.baseZ + Math.cos(this.elapsed * 1.1 + n.rig.phase) * 0.9;
        poseCharacterWalk(n.rig, this.elapsed, 1.1);
      } else if (n.mode === 'walk_path' && n.waypoints && n.waypoints.length >= 2) {
        const idx = n.wpIndex ?? 0;
        const target = n.waypoints[idx];
        const dx = target.x - n.rig.root.position.x;
        const dz = target.z - n.rig.root.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.45) {
          n.wpIndex = (idx + 1) % n.waypoints.length;
        } else {
          const sp = (n.speed ?? 2.0) * dt;
          n.rig.root.position.x += (dx / d) * sp;
          n.rig.root.position.z += (dz / d) * sp;
          n.rig.root.rotation.y = Math.atan2(dx, dz);
        }
        poseCharacterWalk(n.rig, this.elapsed, 0.92);
      }
    }

    // 7. Player Movement (when playing & modal closed)
    if (this.phase === 'playing' && !this.modalOpen) {
      let inputX = this.touchMove.x;
      let inputY = this.touchMove.y;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputY -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputY += 1;

      const sprinting = this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const mag = Math.hypot(inputX, inputY);
      if (mag > 0.08) {
        const nx = inputX / Math.max(1, mag);
        const ny = inputY / Math.max(1, mag);

        // Rotate input relative to camera yaw
        const forwardX = Math.sin(this.camYaw);
        const forwardZ = Math.cos(this.camYaw);
        const rightX = -Math.cos(this.camYaw);
        const rightZ = Math.sin(this.camYaw);

        const moveDirX = forwardX * (-ny) + rightX * nx;
        const moveDirZ = forwardZ * (-ny) + rightZ * nx;
        const speed = (sprinting ? 8.8 : 5.4) * dt;

        // Slide along walls independently on X and Z
        const nextX = this.playerX + moveDirX * speed;
        if (!this.collidesAt(nextX, this.playerZ, this.playerRadius)) {
          this.playerX = nextX;
        }
        const nextZ = this.playerZ + moveDirZ * speed;
        if (!this.collidesAt(this.playerX, nextZ, this.playerRadius)) {
          this.playerZ = nextZ;
        }

        const targetYaw = Math.atan2(moveDirX, moveDirZ);
        let deltaYaw = targetYaw - this.playerYaw;
        while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
        while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
        this.playerYaw += deltaYaw * Math.min(1, dt * 12);

        this.player.root.position.set(this.playerX, 0, this.playerZ);
        this.player.root.rotation.y = this.playerYaw;
        poseCharacterWalk(this.player, this.elapsed, sprinting ? 1.4 : 1.0);
        this.audio.playFootstep(this.currentZone.interior, sprinting);

        if (sprinting) {
          this.energy = Math.max(18, this.energy - dt * 1.4);
        }

        // Gentle push-kick if player runs right into the football
        const ballDist = Math.hypot(this.playerX - ball.position.x, this.playerZ - ball.position.z);
        if (ballDist < 0.85) {
          this.ballVelX = moveDirX * (sprinting ? 9.5 : 5.8);
          this.ballVelZ = moveDirZ * (sprinting ? 9.5 : 5.8);
          this.ballVelY = 1.6;
          this.audio.playKick();
        }
      } else {
        poseCharacterIdle(this.player, this.elapsed);
      }

      // Keyboard camera turn fallback (Q / R)
      if (this.keys.has('KeyQ')) this.camYaw += dt * 1.8;
      if (this.keys.has('KeyR')) this.camYaw -= dt * 1.8;

      // Zone detection & subtle roof cutaway inside classrooms for crisp top-down clarity
      this.currentZone = this.detectZone(this.playerX, this.playerZ);
      if (this.currentZone.id !== this.lastZoneId) {
        this.lastZoneId = this.currentZone.id;
      }
      this.campus.roofGroups.forEach((roof) => {
        roof.visible = !this.currentZone.interior;
      });
    } else {
      poseCharacterIdle(this.player, this.elapsed);
    }

    // 8. Smooth Camera Choreography
    if (this.phase === 'menu') {
      const damp = 1 - Math.exp(-2.8 * dt);
      if (this.portalFocusPos && this.portalFocusLook) {
        this.camera.position.lerp(this.portalFocusPos, damp);
        _lookAt.copy(this.portalFocusLook);
        this.camera.lookAt(_lookAt);
      } else {
        // Majestic sweeping aerial hero framing showing the Main Gate, Courtyard, Tricolor Flag & Senior Wing!
        this.menuOrbitAngle += dt * 0.075;
        const ox = Math.sin(this.menuOrbitAngle) * 20;
        const oz = 68 + Math.cos(this.menuOrbitAngle) * 6;
        _desiredCamPos.set(ox, 15.5, oz);
        this.camera.position.lerp(_desiredCamPos, damp);
        this.camera.lookAt(0, 4.2, 20);
      }
    } else if (this.cameraMode === 'first_person') {
      const eyeY = 1.68;
      this.camera.position.set(this.playerX, eyeY, this.playerZ);
      _lookAt.set(
        this.playerX + Math.sin(this.camYaw) * Math.cos(this.camPitch) * 6,
        eyeY - Math.sin(this.camPitch) * 6 + 0.5,
        this.playerZ + Math.cos(this.camYaw) * Math.cos(this.camPitch) * 6
      );
      this.camera.lookAt(_lookAt);
    } else {
      // Adaptive distance when indoors so camera sits comfortably inside rooms
      const effectiveDist = this.currentZone.interior ? Math.min(this.camDist, 5.2) : this.camDist;
      const effectivePitch = this.currentZone.interior ? Math.max(this.camPitch, 0.56) : this.camPitch;
      _camTarget.set(this.playerX, 1.45, this.playerZ);
      _desiredCamPos.set(
        _camTarget.x - Math.sin(this.camYaw) * Math.cos(effectivePitch) * effectiveDist,
        _camTarget.y + Math.sin(effectivePitch) * effectiveDist + 0.4,
        _camTarget.z - Math.cos(this.camYaw) * Math.cos(effectivePitch) * effectiveDist
      );
      const damp = 1 - Math.exp(-8.5 * dt);
      this.camera.position.lerp(_desiredCamPos, damp);
      this.camera.lookAt(_camTarget);
    }

    this.pushHud(false);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    this.updateWorld(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private scheduleTick() {
    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(this.tick, 16);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.audio.dispose();
    this.textures.dispose();
    this.uniformPool.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
