import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { dragonAudio } from '../dragonShadow/audio';
import {
  DRAGON_CHARACTERS,
  DragonCharacterId,
  DragonHudSnapshot,
  getLevelTier,
  getLevelWeather,
  RealmMode,
} from '../dragonShadow/types';
import {
  ChineseDragonRig,
  createChineseDragonRig,
  createForestTree,
  createGhostSpirit,
  createStoneDragonStatue,
  createWarriorRig,
  updateWarriorAnimation,
  WarriorRig,
} from './models';
import { createProceduralTexturePack, ProceduralTexturePack } from './textures';

export interface Dragon3DEngineCallbacks {
  onHudUpdate: (hud: DragonHudSnapshot) => void;
  onLevelWin: (level: number, earnedGold: number, earnedCursed: number) => void;
  onLevelFail: (level: number, earnedGold: number, earnedCursed: number) => void;
  onDragonStumble?: () => void;
}

type ObstacleKind =
  | 'guillotine'
  | 'razor_beam'
  | 'geyser'
  | 'boulder'
  | 'fire_statue'
  | 'fireball'
  | 'gap'
  | 'collapse'
  | 'turn_left'
  | 'turn_right';

interface TrackSegment {
  zStart: number; // closer to player (larger Z, e.g. 0)
  zEnd: number;   // further forward (smaller Z, e.g. -20)
  group: THREE.Group;
  isGap?: boolean;
  isCollapse?: boolean;
  collapseTriggered?: boolean;
  collapseTimer?: number;
  collapsed?: boolean;
  collapseVel?: number;
  collapseMesh?: THREE.Object3D;
  collapseMat?: THREE.MeshStandardMaterial;
  fireGlow?: THREE.PointLight;
  turnDir?: 'left' | 'right';
  turnResolved?: boolean;
  waterfallMats?: THREE.MeshBasicMaterial[];
  lanterns?: THREE.Object3D[];
}

interface ObstacleEntity {
  kind: ObstacleKind;
  z: number;
  lane: number; // -1, 0, 1 (or 99 for full-width beam / guillotine)
  mesh: THREE.Group;
  activePart?: THREE.Object3D;
  fireLight?: THREE.PointLight;
  swingPhase?: number;
  swingSpeed?: number;
  boulderSpeed?: number;
  hit?: boolean;
  passed?: boolean;
}

interface CoinEntity {
  z: number;
  x: number;
  y: number;
  isCursed: boolean;
  collected: boolean;
  mesh: THREE.Group;
}

interface GhostEntity {
  mesh: THREE.Group;
  baseX: number;
  baseY: number;
  phase: number;
  speed: number;
}

const LANE_WIDTH = 2.6;
const ROAD_WIDTH = 8.4;
const SEG_LEN = 18;

const _tmpVec = new THREE.Vector3();
const _tmpColor = new THREE.Color();

function seededRand(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class DragonShadow3DEngine {
  private container: HTMLElement;
  private cb: Dragon3DEngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTexturePack;
  private envTex: THREE.Texture | null = null;

  private skyDome!: THREE.Mesh;
  private fog!: THREE.FogExp2;
  private moonLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private lightningLight!: THREE.PointLight;
  private lightningBolt!: THREE.Line;
  private weatherPoints!: THREE.Points;
  private emberPoints!: THREE.Points;

  private warrior!: WarriorRig;
  private warriorShadow!: THREE.Mesh;
  private dragon!: ChineseDragonRig;

  private worldGroup = new THREE.Group();
  private segments: TrackSegment[] = [];
  private obstacles: ObstacleEntity[] = [];
  private coins: CoinEntity[] = [];
  private ghosts: GhostEntity[] = [];
  private finishGate: THREE.Group | null = null;
  private finishZ = -480;

  // Shared materials
  private stoneMat!: THREE.MeshStandardMaterial;
  private cliffMat!: THREE.MeshStandardMaterial;
  private darkWoodMat!: THREE.MeshStandardMaterial;
  private crimsonLanternMat!: THREE.MeshStandardMaterial;
  private metalBladeMat!: THREE.MeshStandardMaterial;
  private goldCoinMat!: THREE.MeshStandardMaterial;
  private cursedCoinMat!: THREE.MeshStandardMaterial;
  private coinHoleMat!: THREE.MeshStandardMaterial;
  private goldCoinGeo!: THREE.TorusGeometry;
  private cursedCoinGeo!: THREE.TorusGeometry;
  private goldDiscGeo!: THREE.CylinderGeometry;
  private cursedDiscGeo!: THREE.CylinderGeometry;
  private coinHoleGeo!: THREE.BoxGeometry;

  // Game State
  private phase: DragonHudSnapshot['phase'] = 'lobby';
  private level = 1;
  private characterId: DragonCharacterId = 'ronin';
  private realm: RealmMode = 'golden';
  private realmTimer = 0;
  private shiftCooldown = 0;
  private shieldReady = false;

  private distanceTraveled = 0;
  private levelDistance = 420;
  private runSpeed = 24;
  private targetLane = 0; // -1, 0, 1
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private jumpsUsed = 0;
  private slideTimer = 0;
  private stumbleTimer = 0;
  private laneVel = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;

  // Dragon Chase Threat System (HIDDEN until stumble! Bursts out for ~9s on minor collision)
  private dragonThreat = 0;
  private dragonRecoveryTimer = 0;
  private dragonFireBurst = 0;
  private dragonLungeOffset = 0;
  private dragonZ = 16.8;
  private heartbeatTimer = 0;
  private fallingDefeat = false;
  private shakeIntensity = 0;
  private turnYawWhip = 0;
  private turnRollWhip = 0;

  private runGoldCoins = 0;
  private runCursedCoins = 0;
  private nearMissCount = 0;
  private deathReason = '';

  private lightningTimer = 4.2;
  private lightningFlash = 0;
  private elapsed = 0;
  private lastHudPush = 0;
  private lastTime = 0;
  private frameId = 0;
  private disposed = false;

  // Touch / Swipe tracking
  private swipeStartX = 0;
  private swipeStartY = 0;
  private swipeActive = false;

  // Bound event listeners
  private onResizeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;

  constructor(container: HTMLElement, callbacks: Dragon3DEngineCallbacks) {
    this.container = container;
    this.cb = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    // Renderer configured per Three.js Studio PBR Standards
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x05070d, 1);

    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(240, container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Scene & Pitch-Dark Storm Sky (#05070D)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070d);
    this.fog = new THREE.FogExp2(0x05070d, 0.0145);
    this.scene.fog = this.fog;

    // RoomEnvironment PMREM for authentic brushed metal/armor & blade specular reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.envTex = envTarget.texture;
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    // True 3D Over-the-Shoulder Behind-the-Back Chase Camera (Temple Run 2 style)
    this.camera = new THREE.PerspectiveCamera(64, w / h, 0.25, 220);
    this.camera.position.set(0, 6.2, 12.2);
    this.camera.lookAt(0, 2.0, -22);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTexturePack(maxAniso);

    this.initMaterials();
    this.initLightingAndSky();
    this.initWeatherAndEmbers();
    this.scene.add(this.worldGroup);

    // Build initial warrior & giant terrifying Chinese Dragon chasing right behind!
    this.buildActors('ronin');
    this.buildCourse(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.onResizeBound = () => this.resize();
    this.onPointerDownBound = (e: PointerEvent) => {
      this.swipeActive = true;
      this.swipeStartX = e.clientX;
      this.swipeStartY = e.clientY;
    };
    this.onPointerUpBound = (e: PointerEvent) => {
      if (!this.swipeActive) return;
      this.swipeActive = false;
      const dx = e.clientX - this.swipeStartX;
      const dy = e.clientY - this.swipeStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (Math.max(absX, absY) < 28) return;
      if (absX > absY) {
        if (dx < 0) this.triggerLaneShift(-1);
        else this.triggerLaneShift(1);
      } else {
        if (dy < 0) this.triggerJump();
        else this.triggerSlide();
      }
    };

    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
  }

  private initMaterials(): void {
    this.stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.stoneColor,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.08,
      roughnessMap: this.textures.stoneRoughness,
      roughness: 0.72,
      metalness: 0.14,
    });

    this.cliffMat = new THREE.MeshStandardMaterial({
      map: this.textures.cliffColor,
      bumpMap: this.textures.cliffBump,
      bumpScale: 0.25,
      roughness: 0.92,
      metalness: 0.08,
    });

    this.darkWoodMat = new THREE.MeshStandardMaterial({
      color: 0x3b1815,
      roughness: 0.68,
      metalness: 0.12,
    });

    this.crimsonLanternMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xff2211,
      emissiveIntensity: 2.2,
      roughness: 0.45,
    });

    this.metalBladeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.94,
      roughness: 0.16,
      emissive: 0x331111,
      emissiveIntensity: 0.15,
    });

    this.goldCoinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.85,
      metalness: 0.96,
      roughness: 0.14,
    });

    this.cursedCoinMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xff2a00,
      emissiveIntensity: 1.9,
      metalness: 0.86,
      roughness: 0.16,
    });

    this.coinHoleMat = new THREE.MeshStandardMaterial({
      color: 0x1a0f08,
      metalness: 0.55,
      roughness: 0.65,
    });

    this.goldCoinGeo = new THREE.TorusGeometry(0.42, 0.095, 10, 22);
    this.cursedCoinGeo = new THREE.TorusGeometry(0.5, 0.115, 10, 22);
    this.goldDiscGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.085, 20);
    this.cursedDiscGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.1, 20);
    this.coinHoleGeo = new THREE.BoxGeometry(0.19, 0.19, 0.125);
  }

  private initLightingAndSky(): void {
    // Pitch-dark stormy sky dome surrounding entire mountain valley
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(185, 24, 16),
      new THREE.MeshBasicMaterial({
        map: this.textures.skyDomeTex,
        side: THREE.BackSide,
        fog: false,
      })
    );
    this.scene.add(this.skyDome);

    // Cool moonlight / stormy sky + dark warm mountain ground hemisphere fill
    this.hemiLight = new THREE.HemisphereLight(0x4b6b9e, 0x261212, 1.05);
    this.scene.add(this.hemiLight);

    // Primary cold moonlight directional key casting shadows
    this.moonLight = new THREE.DirectionalLight(0x9fbce8, 2.05);
    this.moonLight.position.set(16, 28, 14);
    this.moonLight.castShadow = !this.isSoftwareGl;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.near = 2;
    this.moonLight.shadow.camera.far = 90;
    this.moonLight.shadow.camera.left = -22;
    this.moonLight.shadow.camera.right = 22;
    this.moonLight.shadow.camera.top = 28;
    this.moonLight.shadow.camera.bottom = -28;
    this.moonLight.shadow.bias = -0.0005;
    this.moonLight.shadow.normalBias = 0.02;
    this.scene.add(this.moonLight);

    // Thunder lightning flash light high in the stormy sky
    this.lightningLight = new THREE.PointLight(0xdbeafe, 0, 220, 1.0);
    this.lightningLight.position.set(-12, 42, -85);
    this.scene.add(this.lightningLight);

    // Jagged 3D lightning bolt mesh hidden until storm strike
    const boltPts = [
      new THREE.Vector3(0, 58, -115),
      new THREE.Vector3(-4, 44, -114),
      new THREE.Vector3(2, 33, -114),
      new THREE.Vector3(-5, 22, -113),
      new THREE.Vector3(1, 10, -112),
    ];
    const boltGeo = new THREE.BufferGeometry().setFromPoints(boltPts);
    this.lightningBolt = new THREE.Line(
      boltGeo,
      new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, fog: false })
    );
    this.scene.add(this.lightningBolt);
  }

  private initWeatherAndEmbers(): void {
    // Driving rain / blizzard streaks
    const rainCount = 420;
    const rPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rPos[i * 3] = (Math.random() - 0.5) * 44;
      rPos[i * 3 + 1] = Math.random() * 24;
      rPos[i * 3 + 2] = -Math.random() * 75 + 14;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    this.weatherPoints = new THREE.Points(
      rGeo,
      new THREE.PointsMaterial({
        color: 0xcbd5e1,
        size: 0.14,
        transparent: true,
        opacity: 0.58,
      })
    );
    this.scene.add(this.weatherPoints);

    // Drifting blood-orange dragon embers floating through the dark fog
    const embCount = 90;
    const ePos = new Float32Array(embCount * 3);
    for (let i = 0; i < embCount; i++) {
      ePos[i * 3] = (Math.random() - 0.5) * 28;
      ePos[i * 3 + 1] = Math.random() * 11;
      ePos[i * 3 + 2] = -Math.random() * 68 + 12;
    }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    this.emberPoints = new THREE.Points(
      eGeo,
      new THREE.PointsMaterial({
        map: this.textures.emberGlow,
        size: 0.48,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.scene.add(this.emberPoints);
  }

  private buildActors(characterId: DragonCharacterId): void {
    if (this.warrior) this.scene.remove(this.warrior.root);
    if (this.warriorShadow) this.scene.remove(this.warriorShadow);
    if (this.dragon) this.scene.remove(this.dragon.root);

    this.warrior = createWarriorRig(characterId);
    this.warrior.root.position.set(0, 0, 0);
    this.scene.add(this.warrior.root);

    // Grounded soft contact shadow under runner
    this.warriorShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 2.2),
      new THREE.MeshBasicMaterial({
        map: this.textures.shadowDisc,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    this.warriorShadow.rotation.x = -Math.PI / 2;
    this.warriorShadow.position.set(0, 0.03, 0);
    this.scene.add(this.warriorShadow);

    // Massive carved-stone magma-cracked Chinese Dragon (HIDDEN until stumble!)
    this.dragon = createChineseDragonRig(this.textures);
    this.dragon.root.position.set(0, 4.2, 16.8);
    this.dragon.root.visible = false;
    this.dragonZ = 16.8;
    this.scene.add(this.dragon.root);
  }

  public setCharacter(characterId: DragonCharacterId): void {
    this.characterId = characterId;
    if (this.warrior) this.scene.remove(this.warrior.root);
    this.warrior = createWarriorRig(characterId);
    this.warrior.root.position.set(this.playerX, this.playerY, 0);
    this.scene.add(this.warrior.root);
    this.shieldReady = DRAGON_CHARACTERS[characterId].hasShieldPulse;
  }

  private clearCourse(): void {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.segments = [];
    this.obstacles = [];
    this.coins = [];
    this.ghosts = [];
    this.finishGate = null;
  }

  private buildPagodaGate(zLocal: number, lanternList: THREE.Object3D[]): THREE.Group {
    const gate = new THREE.Group();
    gate.position.z = zLocal;

    // Thick carved stone & lacquered timber pillars flanking the 3-lane track
    [-ROAD_WIDTH / 2 - 0.55, ROAD_WIDTH / 2 + 0.55].forEach((px) => {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.48, 7.6, 10),
        this.darkWoodMat
      );
      pillar.position.set(px, 3.8, 0);
      pillar.castShadow = true;
      gate.add(pillar);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.78, 0.8, 8),
        this.stoneMat
      );
      base.position.set(px, 0.4, 0);
      gate.add(base);

      // Swaying blood-red Chinese paper lantern hanging from bracket arm
      const lanternPivot = new THREE.Group();
      lanternPivot.position.set(px > 0 ? px - 0.95 : px + 0.95, 5.4, 0);
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        this.crimsonLanternMat
      );
      body.scale.set(0.86, 1.15, 0.86);
      body.position.y = -0.58;
      lanternPivot.add(body);

      const tassel = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.42, 6),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      tassel.rotation.x = Math.PI;
      tassel.position.y = -1.16;
      lanternPivot.add(tassel);

      gate.add(lanternPivot);
      lanternList.push(lanternPivot);
    });

    // Swept curved Oriental pagoda lintel roof (ExtrudeGeometry silhouette, not a flat box!)
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-6.8, 0.15);
    roofShape.quadraticCurveTo(-5.2, 0.8, 0, 1.45);
    roofShape.quadraticCurveTo(5.2, 0.8, 6.8, 0.15);
    roofShape.lineTo(5.8, -0.35);
    roofShape.lineTo(-5.8, -0.35);
    roofShape.closePath();

    const roof = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roofShape, { depth: 1.1, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }),
      this.darkWoodMat
    );
    roof.position.set(0, 7.1, -0.55);
    gate.add(roof);

    // Subtle warm crimson lantern pool lighting the gate arch
    const gateLight = new THREE.PointLight(0xff3322, 6.2, 16, 1.6);
    gateLight.position.set(0, 4.9, 0);
    gate.add(gateLight);

    return gate;
  }

  private buildCliffCrag(side: -1 | 1, zLocal: number, rand: () => number, withWaterfall: boolean): THREE.Group {
    const g = new THREE.Group();
    const xBase = side * (ROAD_WIDTH / 2 + 8 + rand() * 7);
    const height = 18 + rand() * 26;
    const radius = 5.5 + rand() * 5;

    // Multi-faceted jagged Himalayan peak
    const peakGeo = new THREE.ConeGeometry(radius, height, 7, 3);
    const pos = peakGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < height * 0.45) {
        pos.setX(i, pos.getX(i) + (rand() - 0.5) * 1.8);
        pos.setZ(i, pos.getZ(i) + (rand() - 0.5) * 1.8);
      }
    }
    peakGeo.computeVertexNormals();
    const peak = new THREE.Mesh(peakGeo, this.cliffMat);
    peak.position.set(xBase, height * 0.34 - 8, zLocal);
    g.add(peak);

    // Occasional distant ruined pagoda watchtower on cliff ledge
    if (rand() > 0.68) {
      const tower = new THREE.Group();
      tower.position.set(xBase - side * 2.5, 4 + rand() * 5, zLocal);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 6.5, 6), this.cliffMat);
      tower.add(body);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.2, 6), this.darkWoodMat);
      cap.position.y = 4.2;
      tower.add(cap);
      g.add(tower);
    }

    // Roaring Himalayan Waterfall plunging into the abyss beside the bridge!
    if (withWaterfall) {
      const wfMat = new THREE.MeshBasicMaterial({
        map: this.textures.waterfallTex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      });
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 36), wfMat);
      wf.position.set(side * (ROAD_WIDTH / 2 + 5.8), -8, zLocal);
      wf.rotation.y = side * -Math.PI * 0.42;
      g.add(wf);
      g.userData.wfMat = wfMat;
    }

    return g;
  }

  private buildCourse(level: number): void {
    this.clearCourse();
    const rand = seededRand(level * 9973 + 131);
    const numSegs = 22 + Math.min(20, Math.floor(level / 4));
    this.levelDistance = numSegs * SEG_LEN;
    this.finishZ = -this.levelDistance;

    // Difficulty scales aggressively across 100 levels!
    const difficulty = Math.min(1, (level - 1) / 99);
    const trapChance = 0.56 + difficulty * 0.36;

    for (let i = 0; i < numSegs; i++) {
      const zStart = -i * SEG_LEN;
      const zEnd = zStart - SEG_LEN;
      const zMid = -SEG_LEN * 0.5;
      const segGroup = new THREE.Group();
      segGroup.position.z = zStart;

      const lanterns: THREE.Object3D[] = [];
      const waterfallMats: THREE.MeshBasicMaterial[] = [];

      const isSafeStart = i < 2;
      const isFinishApproach = i >= numSegs - 2;
      const roll = rand();

      let isGap = false;
      let isCollapse = false;
      let collapseMesh: THREE.Object3D | undefined;
      let collapseMat: THREE.MeshStandardMaterial | undefined;
      let fireGlow: THREE.PointLight | undefined;
      let turnDir: 'left' | 'right' | undefined;

      if (!isSafeStart && !isFinishApproach) {
        if (roll < 0.13 + difficulty * 0.06 && i > 3) {
          isGap = true;
        } else if (roll < 0.27 + difficulty * 0.08 && i > 2) {
          isCollapse = true;
        } else if (roll < 0.37 && i > 4 && i < numSegs - 3) {
          turnDir = rand() > 0.5 ? 'left' : 'right';
        }
      }

      // Main 3-lane weathered Himalayan stone temple bridge deck
      if (!isGap) {
        if (isCollapse) {
          collapseMat = this.stoneMat.clone();
          collapseMat.emissive.setHex(0x9a1f0a);
          collapseMat.emissiveIntensity = 0.45;
        }
        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(ROAD_WIDTH, 1.4, SEG_LEN + 0.12),
          isCollapse && collapseMat ? collapseMat : this.stoneMat
        );
        deck.position.set(0, -0.7, zMid);
        deck.receiveShadow = true;

        // Raised carved stone curb rails (left & right)
        [-ROAD_WIDTH / 2 + 0.25, ROAD_WIDTH / 2 - 0.25].forEach((cx) => {
          const curb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.36, SEG_LEN, 6),
            isCollapse && collapseMat ? collapseMat : this.cliffMat
          );
          curb.rotation.x = Math.PI / 2;
          curb.position.set(cx, 0.25, zMid);
          deck.add(curb);
        });

        segGroup.add(deck);
        if (isCollapse) {
          collapseMesh = deck;
          fireGlow = new THREE.PointLight(0xff4a10, 2.5, 18, 1.4);
          fireGlow.position.set(0, 0.4, zMid);
          segGroup.add(fireGlow);
        }
      } else {
        // Broken chasm edge stones hinting a leap over bottomless dark abyss!
        [-1, 1].forEach((edge) => {
          const ledge = new THREE.Mesh(
            new THREE.BoxGeometry(ROAD_WIDTH, 1.4, 3.6),
            this.stoneMat
          );
          ledge.position.set(0, -0.7, edge === -1 ? -1.8 : -SEG_LEN + 1.8);
          segGroup.add(ledge);
        });
        // Coin jump arc guiding player across chasm!
        for (let c = 0; c < 5; c++) {
          const t = c / 4;
          this.spawnCoin(0, 1.4 + Math.sin(t * Math.PI) * 2.5, zStart - 3 - t * 12, false);
        }
      }

      // Flanking rugged Himalayan cliffs, lush green pine/cedar forest trees & roaring waterfalls
      if (i % 2 === 0 || isGap) {
        const leftCliff = this.buildCliffCrag(-1, zMid, rand, isGap || rand() > 0.68);
        const rightCliff = this.buildCliffCrag(1, zMid, rand, isGap || rand() > 0.68);
        if (leftCliff.userData.wfMat) waterfallMats.push(leftCliff.userData.wfMat);
        if (rightCliff.userData.wfMat) waterfallMats.push(rightCliff.userData.wfMat);
        segGroup.add(leftCliff, rightCliff);
      }

      // Lush realistic green forest canopy flanking the mountain temple bridge
      const treePalette = [0x164e2e, 0x1e5c35, 0x123b24, 0x22663b, 0x1a5632];
      ([-1, 1] as const).forEach((side) => {
        const count = rand() > 0.4 ? 2 : 1;
        for (let t = 0; t < count; t++) {
          const tint = treePalette[Math.floor(rand() * treePalette.length)];
          const tree = createForestTree(0.75 + rand() * 0.72, tint);
          tree.position.set(
            side * (ROAD_WIDTH / 2 + 2.8 + rand() * 5.2),
            -2.4 + rand() * 1.4,
            -rand() * SEG_LEN
          );
          tree.rotation.y = rand() * Math.PI * 2;
          segGroup.add(tree);
        }
      });

      // Eerie roaming translucent ghosts drifting among the trees & temple ruins!
      if (!isSafeStart && i % 2 === 1 && rand() > 0.35) {
        const side = rand() > 0.5 ? 1 : -1;
        const ghost = createGhostSpirit();
        const baseX = side * (ROAD_WIDTH / 2 + 2.4 + rand() * 4.5);
        const baseY = 2.6 + rand() * 2.8;
        ghost.position.set(baseX, baseY, zMid + (rand() - 0.5) * 6);
        segGroup.add(ghost);
        this.ghosts.push({
          mesh: ghost,
          baseX,
          baseY,
          phase: rand() * Math.PI * 2,
          speed: 1.1 + rand() * 1.1,
        });
      }

      // Ancient ruined pagoda gate with swaying blood-red Chinese lanterns
      if (i % 3 === 1 && !turnDir) {
        segGroup.add(this.buildPagodaGate(zMid, lanterns));
      }

      // Sharp 90° Temple Run 2 Corner Junction / T-Junction with glowing directional rune sign!
      if (turnDir) {
        const sideSign = turnDir === 'left' ? -1 : 1;
        // Branching cross-bridge extending into the fog
        const branch = new THREE.Mesh(
          new THREE.BoxGeometry(22, 1.4, ROAD_WIDTH),
          this.stoneMat
        );
        branch.position.set(sideSign * 11, -0.7, zMid);
        segGroup.add(branch);

        // Occasional T-Junction showing both flanking stone bridges while rune arrow demands right turn!
        if (rand() > 0.58) {
          const oppBranch = new THREE.Mesh(
            new THREE.BoxGeometry(16, 1.4, ROAD_WIDTH),
            this.stoneMat
          );
          oppBranch.position.set(-sideSign * 9.5, -0.7, zMid);
          segGroup.add(oppBranch);
        }

        // Glowing turn sign banner facing runner
        const signMat = new THREE.MeshBasicMaterial({
          map: turnDir === 'left' ? this.textures.runeArrowLeft : this.textures.runeArrowRight,
          transparent: true,
          side: THREE.DoubleSide,
        });
        const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), signMat);
        signPlane.position.set(0, 4.6, zMid - 4.2);
        segGroup.add(signPlane);

        // Stone cliff dead-end wall straight ahead beyond the turn
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(ROAD_WIDTH + 4, 9, 2.5),
          this.cliffMat
        );
        wall.position.set(0, 3.8, zMid - 7.5);
        segGroup.add(wall);

        this.obstacles.push({
          kind: turnDir === 'left' ? 'turn_left' : 'turn_right',
          z: zStart + zMid,
          lane: 99,
          mesh: segGroup,
        });
      }

      // Extreme lethal horror traps on non-gap, non-turn segments
      if (!isSafeStart && !isFinishApproach && !isGap && !turnDir && rand() < trapChance) {
        const trapRoll = rand();
        const obsZ = zStart + zMid;
        if (trapRoll < 0.19) {
          this.spawnGuillotine(segGroup, obsZ, zMid, difficulty, rand);
        } else if (trapRoll < 0.36) {
          this.spawnRazorBeam(segGroup, obsZ, zMid);
        } else if (trapRoll < 0.54) {
          const lane = Math.floor(rand() * 3) - 1;
          this.spawnFireGeyser(segGroup, obsZ, zMid, lane);
          const cursedLane = lane === 0 ? (rand() > 0.5 ? 1 : -1) : -lane;
          this.spawnCoin(cursedLane * LANE_WIDTH, 1.35, obsZ, true);
        } else if (trapRoll < 0.72) {
          this.spawnFireStatue(segGroup, obsZ, zMid, rand);
        } else if (trapRoll < 0.87) {
          const lane = Math.floor(rand() * 3) - 1;
          this.spawnFireball(segGroup, obsZ, zMid, lane, difficulty);
        } else {
          const lane = Math.floor(rand() * 3) - 1;
          this.spawnBoulder(segGroup, obsZ, zMid, lane, difficulty);
        }
      } else if (!isGap && !isSafeStart && rand() > 0.24) {
        // Arcing gleaming 3D Gold Yuan Coin line in a lane
        const coinLane = (Math.floor(rand() * 3) - 1) * LANE_WIDTH;
        for (let k = 0; k < 4; k++) {
          this.spawnCoin(coinLane, 1.25, zStart - 3.5 - k * 3.2, rand() > 0.88);
        }
      }

      this.worldGroup.add(segGroup);
      this.segments.push({
        zStart,
        zEnd,
        group: segGroup,
        isGap,
        isCollapse,
        collapseMesh,
        collapseMat,
        fireGlow,
        turnDir,
        lanterns,
        waterfallMats,
      });
    }

    // Illuminated Golden Dragon Shrine Finish Gate at 100% distance!
    const finish = new THREE.Group();
    finish.position.set(0, 0, this.finishZ);
    const dummyLanterns: THREE.Object3D[] = [];
    finish.add(this.buildPagodaGate(0, dummyLanterns));
    const portal = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.32, 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.5,
      })
    );
    portal.position.y = 4.0;
    finish.add(portal);
    const shrineLight = new THREE.PointLight(0xfacc15, 16, 40, 1.3);
    shrineLight.position.set(0, 4.5, 2);
    finish.add(shrineLight);
    this.worldGroup.add(finish);
    this.finishGate = finish;
  }

  private spawnGuillotine(
    segGroup: THREE.Group,
    worldZ: number,
    localZ: number,
    difficulty: number,
    rand: () => number
  ): void {
    const holder = new THREE.Group();
    holder.position.set(0, 0, localZ);

    // Overhead support arch
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, ROAD_WIDTH + 1.8, 8), this.darkWoodMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.y = 6.9;
    holder.add(beam);

    // Swinging pendulum arm + curved crescent metallic axe blade!
    const pivot = new THREE.Group();
    pivot.position.y = 6.9;

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.2, 8), this.metalBladeMat);
    rod.position.y = -2.6;
    pivot.add(rod);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-1.45, 0.5);
    bladeShape.quadraticCurveTo(0, -1.05, 1.45, 0.5);
    bladeShape.quadraticCurveTo(0, 0.05, -1.45, 0.5);
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, -0.07);
    const blade = new THREE.Mesh(bladeGeo, this.metalBladeMat);
    blade.position.y = -5.1;
    pivot.add(blade);

    holder.add(pivot);
    segGroup.add(holder);

    this.obstacles.push({
      kind: 'guillotine',
      z: worldZ,
      lane: 99,
      mesh: holder,
      activePart: pivot,
      swingPhase: rand() * Math.PI * 2,
      swingSpeed: 2.3 + difficulty * 1.4,
    });
  }

  private spawnRazorBeam(segGroup: THREE.Group, worldZ: number, localZ: number): void {
    const g = new THREE.Group();
    g.position.set(0, 0, localZ);

    // Side iron brackets holding low razor gate (player MUST SLIDE underneath!)
    [-ROAD_WIDTH / 2 + 0.1, ROAD_WIDTH / 2 - 0.1].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 4.2, 8), this.darkWoodMat);
      post.position.set(px, 2.1, 0);
      g.add(post);
    });

    // Low horizontal spinning/spiked cursed barrier hovering at y = 1.65..2.8 (safe to slide under!)
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, ROAD_WIDTH, 10), this.metalBladeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 2.05;
    g.add(bar);

    for (let sx = -3.2; sx <= 3.2; sx += 0.9) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 6), this.crimsonLanternMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(sx, 1.62, 0);
      g.add(tooth);
    }

    segGroup.add(g);
    this.obstacles.push({
      kind: 'razor_beam',
      z: worldZ,
      lane: 99,
      mesh: g,
      activePart: bar,
    });
  }

  private spawnFireGeyser(
    segGroup: THREE.Group,
    worldZ: number,
    localZ: number,
    lane: number
  ): void {
    const g = new THREE.Group();
    g.position.set(lane * LANE_WIDTH, 0, localZ);

    // Scorched bronze grate ring
    const grate = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.14, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x292524, metalness: 0.78, roughness: 0.4 })
    );
    grate.rotation.x = Math.PI / 2;
    grate.position.y = 0.08;
    g.add(grate);

    // Roaring vertical flame column (Shadow Shift phases right through it!)
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.98, 5.2, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xff5a12,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    flame.position.y = 2.6;
    g.add(flame);

    const fLight = new THREE.PointLight(0xff4a10, 9, 12, 1.8);
    fLight.position.y = 2.0;
    g.add(fLight);

    segGroup.add(g);
    this.obstacles.push({
      kind: 'geyser',
      z: worldZ,
      lane,
      mesh: g,
      activePart: flame,
      fireLight: fLight,
    });
  }

  private spawnBoulder(
    segGroup: THREE.Group,
    worldZ: number,
    localZ: number,
    lane: number,
    difficulty: number
  ): void {
    const g = new THREE.Group();
    g.position.set(lane * LANE_WIDTH, 1.15, localZ);

    const rockGeo = new THREE.DodecahedronGeometry(1.12, 1);
    const rMesh = new THREE.Mesh(rockGeo, this.cliffMat);
    rMesh.castShadow = true;
    g.add(rMesh);

    segGroup.add(g);
    this.obstacles.push({
      kind: 'boulder',
      z: worldZ,
      lane,
      mesh: g,
      activePart: rMesh,
      boulderSpeed: 4 + difficulty * 6,
    });
  }

  private spawnFireStatue(
    segGroup: THREE.Group,
    worldZ: number,
    localZ: number,
    rand: () => number
  ): void {
    const side: -1 | 1 = rand() > 0.5 ? 1 : -1;
    const { group, flame, light } = createStoneDragonStatue(side, this.textures);
    group.position.set(side * (ROAD_WIDTH / 2 + 0.52), 0, localZ);
    segGroup.add(group);

    this.obstacles.push({
      kind: 'fire_statue',
      z: worldZ,
      lane: side,
      mesh: group,
      activePart: flame,
      fireLight: light,
      swingPhase: rand() * Math.PI * 2,
    });
  }

  private spawnFireball(
    segGroup: THREE.Group,
    worldZ: number,
    localZ: number,
    lane: number,
    difficulty: number
  ): void {
    const g = new THREE.Group();
    g.position.set(lane * LANE_WIDTH, 1.15, localZ);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(1.02, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xff6a12,
        emissive: 0xff3b00,
        emissiveIntensity: 2.1,
        roughness: 0.35,
        metalness: 0.15,
      })
    );
    g.add(core);

    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(1.28, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xff8a18,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    g.add(aura);

    const light = new THREE.PointLight(0xff4a10, 12, 14, 1.5);
    g.add(light);

    segGroup.add(g);
    this.obstacles.push({
      kind: 'fireball',
      z: worldZ,
      lane,
      mesh: g,
      activePart: core,
      fireLight: light,
      boulderSpeed: 9.5 + difficulty * 8.5,
    });
  }

  private spawnCoin(x: number, y: number, z: number, isCursed: boolean): void {
    const group = new THREE.Group();
    const mat = isCursed ? this.cursedCoinMat : this.goldCoinMat;

    // Outer beveled metallic coin rim
    const rim = new THREE.Mesh(isCursed ? this.cursedCoinGeo : this.goldCoinGeo, mat);
    group.add(rim);

    // Solid gleaming 3D coin face disc standing upright
    const disc = new THREE.Mesh(isCursed ? this.cursedDiscGeo : this.goldDiscGeo, mat);
    disc.rotation.x = Math.PI / 2;
    group.add(disc);

    // Classic ancient imperial square-hole coin center collar
    const hole = new THREE.Mesh(this.coinHoleGeo, this.coinHoleMat);
    group.add(hole);

    group.position.set(x, y, z);
    group.rotation.y = z * 0.25;
    this.worldGroup.add(group);
    this.coins.push({ x, y, z, isCursed, collected: false, mesh: group });
  }

  public startLoop(): void {
    this.lastTime = performance.now();
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      this.update(rawDt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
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

  public startLevel(level: number, characterId: DragonCharacterId): void {
    this.level = Math.max(1, Math.min(100, level));
    this.setCharacter(characterId);
    this.buildCourse(this.level);

    const profile = DRAGON_CHARACTERS[characterId];
    const diff = Math.min(1, (this.level - 1) / 99);
    this.runSpeed = (22 + diff * 13.5) * profile.speedMult;

    this.distanceTraveled = 0;
    this.targetLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.jumpsUsed = 0;
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.laneVel = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.realm = 'golden';
    this.realmTimer = 0;
    this.shiftCooldown = 0;
    this.shieldReady = profile.hasShieldPulse;

    this.dragonThreat = 0;
    this.dragonRecoveryTimer = 0;
    this.dragonFireBurst = 0;
    this.dragonLungeOffset = 0;
    this.dragonZ = 16.8;
    this.dragon.root.position.set(0, 4.2, 16.8);
    this.dragon.root.visible = false;
    this.heartbeatTimer = 0;
    this.fallingDefeat = false;
    this.shakeIntensity = 0;
    this.turnYawWhip = 0;
    this.turnRollWhip = 0;

    this.runGoldCoins = 0;
    this.runCursedCoins = 0;
    this.nearMissCount = 0;
    this.deathReason = '';
    this.phase = 'playing';

    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
    else if (this.phase === 'paused') this.phase = 'playing';
    this.pushHud(true);
  }

  public triggerLaneShift(dir: -1 | 1): void {
    if (this.phase !== 'playing') return;

    // Check if inside a Sharp 90° Turn Junction zone!
    const nearTurn = this.obstacles.find(
      (o) =>
        (o.kind === 'turn_left' || o.kind === 'turn_right') &&
        !o.passed &&
        Math.abs(o.z + this.distanceTraveled) < 11.5
    );
    if (nearTurn) {
      const wantDir = nearTurn.kind === 'turn_left' ? -1 : 1;
      if (dir === wantDir) {
        nearTurn.passed = true;
        this.turnYawWhip = dir * 0.42;
        this.turnRollWhip = -dir * 0.22;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
        this.nearMissCount += 1;
        dragonAudio.playTurnWhoosh();
        return;
      }
    }

    const next = THREE.MathUtils.clamp(this.targetLane + dir, -1, 1);
    if (next !== this.targetLane) {
      this.targetLane = next;
      dragonAudio.playTurnWhoosh();
    }
  }

  public triggerJump(): void {
    if (this.phase !== 'playing') return;
    this.jumpBufferTimer = 0.14;
    this.slideTimer = 0;
  }

  public triggerSlide(): void {
    if (this.phase !== 'playing') return;
    this.slideTimer = 0.68;
    if (this.playerY > 0.2) this.playerVy = -26; // fast slam drop to slide immediately
    dragonAudio.playSlide();
  }

  public triggerShadowShift(): void {
    if (this.phase !== 'playing') return;
    if (this.realm === 'golden' && this.shiftCooldown > 0) return;
    const toShadow = this.realm === 'golden';
    this.realm = toShadow ? 'shadow' : 'golden';
    this.realmTimer = toShadow ? (DRAGON_CHARACTERS[this.characterId].hasFastDash ? 4.2 : 3.2) : 0;
    if (!toShadow) this.shiftCooldown = 2.6;
    dragonAudio.playShadowShift(toShadow);
    this.pushHud(true);
  }

  private handleStumble(reason: string): void {
    if (this.shieldReady) {
      this.shieldReady = false;
      this.stumbleTimer = 0.45;
      this.shakeIntensity = 0.5;
      dragonAudio.playShadowShift(false);
      this.pushHud(true);
      return;
    }

    // First stumble: carved-stone dragon bursts out behind the runner for 9 seconds!
    if (this.dragonThreat === 0) {
      this.dragonThreat = 1;
      this.dragonRecoveryTimer = 9.0;
      this.dragon.root.visible = true;
      this.dragonZ = 11.2;
      this.dragonLungeOffset = 3.2;
      this.dragonFireBurst = 1.9;
      this.heartbeatTimer = 0.62;
      this.stumbleTimer = 0.9;
      this.shakeIntensity = 1.05;
      dragonAudio.playStumbleImpact();
      dragonAudio.playDragonRoar();
      dragonAudio.playFireBlast();
      this.cb.onDragonStumble?.();
      this.pushHud(true);
      return;
    }

    this.triggerDefeat(reason, false);
  }

  private triggerDefeat(reason: string, isFall = false): void {
    if (this.phase === 'gameover') return;
    this.phase = 'gameover';
    this.deathReason = reason;
    this.fallingDefeat = isFall;
    this.shakeIntensity = 1.3;
    if (isFall) {
      this.playerVy = Math.min(this.playerVy, -4);
      dragonAudio.playFallingScream();
    } else {
      this.dragonThreat = 1;
      this.dragon.root.visible = true;
      this.dragonZ = 5.4;
      this.dragonLungeOffset = 4.4;
      this.dragonFireBurst = 2.4;
      dragonAudio.playDragonRoar();
      dragonAudio.playFireBlast();
      dragonAudio.playFallingScream();
      dragonAudio.playDefeat();
    }
    this.cb.onLevelFail(this.level, this.runGoldCoins, this.runCursedCoins);
    this.pushHud(true);
  }

  private triggerVictory(): void {
    if (this.phase === 'victory') return;
    this.phase = 'victory';
    dragonAudio.playVictoryGong();
    this.cb.onLevelWin(this.level, this.runGoldCoins, this.runCursedCoins);
    this.pushHud(true);
  }

  private update(dt: number): void {
    this.elapsed += dt;

    // Storm Lightning Flashes (always alive even on lobby screen!)
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = 3.8 + Math.random() * 6.5;
      this.lightningFlash = 1.0;
      const bx = (Math.random() - 0.5) * 42;
      this.lightningBolt.position.x = bx;
      this.lightningLight.position.x = bx;
      if (this.phase === 'playing') dragonAudio.playThunderCrack();
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
    this.lightningLight.intensity = this.lightningFlash * 28;
    (this.lightningBolt.material as THREE.LineBasicMaterial).opacity =
      this.lightningFlash > 0.35 ? this.lightningFlash : 0;

    // Animate scrolling waterfalls, swaying blood-red Chinese lanterns & roaming translucent ghosts
    this.textures.waterfallTex.offset.y -= dt * 1.35;
    for (const seg of this.segments) {
      if (seg.lanterns) {
        seg.lanterns.forEach((l, idx) => {
          l.rotation.z = Math.sin(this.elapsed * 2.8 + idx * 1.7 + seg.zStart) * 0.22;
        });
      }
    }
    for (const g of this.ghosts) {
      g.mesh.position.x = g.baseX + Math.sin(this.elapsed * g.speed + g.phase) * 1.65;
      g.mesh.position.y = g.baseY + Math.cos(this.elapsed * (g.speed * 0.85) + g.phase) * 0.95;
      g.mesh.rotation.y = Math.sin(this.elapsed * 0.9 + g.phase) * 0.35;
    }

    // Update driving rain / mountain blizzard & embers
    const wPos = this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
    const isBlizzard = getLevelWeather(this.level) === 'blizzard';
    for (let i = 0; i < wPos.count; i++) {
      let y = wPos.getY(i) - dt * (isBlizzard ? 11 : 22);
      let x = wPos.getX(i) + (isBlizzard ? dt * 6 : 0);
      if (y < 0) {
        y = 22;
        x = (Math.random() - 0.5) * 44;
      }
      wPos.setXY(i, x, y);
    }
    wPos.needsUpdate = true;

    const ePos = this.emberPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ePos.count; i++) {
      let y = ePos.getY(i) + dt * 2.4;
      if (y > 12) y = 0.2;
      ePos.setY(i, y);
    }
    ePos.needsUpdate = true;

    // Smooth atmospheric Dual-Realm fog transition (#05070D storm night <-> haunted obsidian-violet Shadow Realm)
    const targetFogColor = this.realm === 'shadow' ? 0x160726 : 0x05070d;
    _tmpColor.setHex(targetFogColor);
    this.fog.color.lerp(_tmpColor, 1 - Math.exp(-6 * dt));
    this.scene.background = this.fog.color;

    if (this.phase === 'playing') {
      this.stepGameplay(dt);
    } else if (this.phase === 'lobby') {
      // Dramatic living 3D preview behind lobby title!
      this.playerX = Math.sin(this.elapsed * 0.5) * 1.2;
      this.warrior.root.position.set(this.playerX, 0, 0);
      updateWarriorAnimation(
        this.warrior,
        this.elapsed,
        {
          grounded: true,
          sliding: false,
          laneVel: Math.cos(this.elapsed * 0.5) * 2,
          speedRatio: 0.4,
          stumbleTime: 0,
          realmShadow: false,
          shieldReady: this.shieldReady,
        },
        dt
      );
      this.updateDragonVisuals(dt, 0);
    } else {
      if (this.fallingDefeat && this.phase === 'gameover') {
        this.playerVy -= 28 * dt;
        this.playerY = Math.max(-22, this.playerY + this.playerVy * dt);
        this.warrior.root.position.y = this.playerY;
        this.warrior.root.rotation.x = Math.min(1.1, this.warrior.root.rotation.x + dt * 2.4);
      }
      this.updateDragonVisuals(dt, this.dragonThreat);
    }

    // Smooth Over-the-Shoulder Chase Camera with Screen Shake & 90° Turn Whip
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.8);
    this.turnYawWhip = THREE.MathUtils.damp(this.turnYawWhip, 0, 8, dt);
    this.turnRollWhip = THREE.MathUtils.damp(this.turnRollWhip, 0, 8, dt);

    const shakeX = (Math.random() - 0.5) * this.shakeIntensity * 0.7;
    const shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.55;

    const camTargetX = this.playerX * 0.56 + shakeX;
    const camTargetY = 6.25 + this.playerY * 0.36 + shakeY;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camTargetX, 9, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camTargetY, 9, dt);
    this.camera.position.z = 12.2;

    this.camera.lookAt(
      this.playerX * 0.42 + Math.sin(this.turnYawWhip) * 16,
      1.95 + this.playerY * 0.28,
      -22
    );
    this.camera.rotation.z += this.turnRollWhip;

    this.skyDome.position.z = this.camera.position.z - 20;
    this.pushHud(false);
  }

  private stepGameplay(dt: number): void {
    const profile = DRAGON_CHARACTERS[this.characterId];
    this.distanceTraveled += this.runSpeed * dt;
    this.worldGroup.position.z = this.distanceTraveled;

    // Shadow Realm timers
    if (this.realm === 'shadow') {
      this.realmTimer -= dt;
      if (this.realmTimer <= 0) {
        this.realm = 'golden';
        this.shiftCooldown = 2.4;
        dragonAudio.playShadowShift(false);
      }
    } else if (this.shiftCooldown > 0) {
      this.shiftCooldown = Math.max(0, this.shiftCooldown - dt);
    }

    // Stone dragon chase recovery & intense heartbeat thumps while chasing!
    if (this.dragonThreat > 0) {
      this.dragonRecoveryTimer -= dt;
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        dragonAudio.playHeartbeat();
        this.heartbeatTimer = 0.6 + (1 - Math.min(1, Math.max(0, this.dragonRecoveryTimer) / 9.0)) * 0.25;
      }
      if (this.dragonRecoveryTimer <= 0) {
        this.dragonThreat = 0;
      }
    }
    this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);

    // Smooth Lane Switching
    const targetX = this.targetLane * LANE_WIDTH;
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, 15, dt);
    this.laneVel = (this.playerX - prevX) / dt;

    // Jump Buffer & Coyote Time
    if (this.playerY <= 0.02) this.coyoteTimer = 0.1;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || this.jumpsUsed < 2)) {
      const isDouble = this.coyoteTimer <= 0 && this.jumpsUsed >= 1;
      this.playerVy = (isDouble ? 13.8 : 15.2) * profile.jumpBoost;
      this.jumpsUsed = isDouble ? 2 : 1;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      dragonAudio.playJump(isDouble);
    }

    // Gravity & Slide
    this.playerVy -= 39 * dt;
    this.playerY += this.playerVy * dt;
    if (this.playerY < 0) {
      this.playerY = 0;
      this.playerVy = 0;
      this.jumpsUsed = 0;
    }
    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);

    this.warrior.root.position.set(this.playerX, this.playerY, 0);
    this.warriorShadow.position.set(this.playerX, 0.03, 0);
    const shScale = Math.max(0.35, 1 - this.playerY * 0.12);
    this.warriorShadow.scale.setScalar(shScale);

    if (this.playerY <= 0.05 && this.slideTimer <= 0) dragonAudio.playFootstep();

    updateWarriorAnimation(
      this.warrior,
      this.elapsed,
      {
        grounded: this.playerY <= 0.06,
        sliding: this.slideTimer > 0,
        laneVel: this.laneVel,
        speedRatio: Math.min(1.3, this.runSpeed / 30),
        stumbleTime: this.stumbleTimer,
        realmShadow: this.realm === 'shadow',
        shieldReady: this.shieldReady,
      },
      dt
    );

    this.updateDragonVisuals(dt, this.dragonThreat);

    // Check Floor Gaps & Timed 0.8s Burning Collapsing Bridges!
    for (const seg of this.segments) {
      const zS = seg.zStart + this.distanceTraveled;
      const zE = seg.zEnd + this.distanceTraveled;

      if (seg.isCollapse && !seg.collapsed) {
        if (!seg.collapseTriggered && zS > -0.6 && zE < 0) {
          seg.collapseTriggered = true;
          seg.collapseTimer = 0;
        }
        if (seg.collapseTriggered) {
          seg.collapseTimer = (seg.collapseTimer || 0) + dt;
          const heat = Math.min(1, seg.collapseTimer / 0.8);
          if (seg.collapseMat) {
            seg.collapseMat.emissiveIntensity = 0.45 + heat * 2.2;
          }
          if (seg.fireGlow) {
            seg.fireGlow.intensity = 3 + heat * 20;
          }
          if (seg.collapseMesh) {
            seg.collapseMesh.position.x = (Math.random() - 0.5) * 0.14 * heat;
          }
          if (seg.collapseTimer >= 0.8) {
            seg.collapsed = true;
            seg.collapseVel = 0;
            dragonAudio.playStoneCollapse();
          }
        }
      }

      if (seg.collapsed && seg.collapseMesh) {
        seg.collapseVel = (seg.collapseVel || 0) - 24 * dt;
        seg.collapseMesh.position.y += seg.collapseVel * dt;
        seg.collapseMesh.rotation.x += dt * 0.72;
        if (zS > 0.6 && zE < -0.6 && this.playerY < 0.45) {
          this.triggerDefeat('The burning bridge crumbled beneath your feet!', true);
          return;
        }
      }

      if (seg.isGap && zS > 0 && zE < 0) {
        // Check if over the missing bridge center (safe margin 3.5m at start & end)
        const distIntoSeg = zS;
        if (distIntoSeg > 3.6 && distIntoSeg < SEG_LEN - 3.6 && this.playerY < 0.35) {
          this.triggerDefeat('Plunged into the bottomless Himalayan chasm.', true);
          return;
        }
      }
    }

    // Animate & Collide Traps & Obstacles
    for (const obs of this.obstacles) {
      const relZ = obs.z + this.distanceTraveled;

      if (obs.kind === 'guillotine' && obs.activePart) {
        const ang = Math.sin(this.elapsed * (obs.swingSpeed || 2.6) + (obs.swingPhase || 0)) * 1.05;
        obs.activePart.rotation.z = ang;
        if (Math.abs(relZ) < 0.9 && !obs.hit) {
          const bladeX = Math.sin(ang) * 5.1;
          if (Math.abs(this.playerX - bladeX) < 1.35 && this.slideTimer <= 0 && this.playerY < 2.2) {
            obs.hit = true;
            dragonAudio.playBladeWhoosh();
            this.handleStumble('Sliced by a swinging temple guillotine blade.');
          }
        }
      } else if (obs.kind === 'razor_beam' && obs.activePart) {
        obs.activePart.rotation.x += dt * 8;
        if (Math.abs(relZ) < 0.95 && !obs.hit) {
          if (this.slideTimer <= 0 && this.playerY < 2.2) {
            obs.hit = true;
            this.handleStumble('Struck an overhead cursed razor gate — slide underneath!');
          }
        }
      } else if (obs.kind === 'geyser' && obs.activePart) {
        obs.activePart.rotation.y += dt * 10;
        const pulse = 0.85 + Math.sin(this.elapsed * 9 + obs.z) * 0.25;
        obs.activePart.scale.set(pulse, 0.92 + pulse * 0.14, pulse);
        if (Math.abs(relZ) < 1.15 && !obs.hit) {
          const laneX = obs.lane * LANE_WIDTH;
          if (Math.abs(this.playerX - laneX) < 1.25 && this.realm !== 'shadow') {
            obs.hit = true;
            dragonAudio.playFireBlast();
            this.handleStumble('Scorched by an erupting fire geyser — dodge or Shadow Shift!');
          }
        }
      } else if (obs.kind === 'fire_statue' && obs.activePart) {
        const wave = Math.sin(this.elapsed * 2.15 + (obs.swingPhase || 0));
        const firing = wave > -0.1;
        obs.activePart.visible = firing;
        if (firing) {
          const pulse = 0.85 + Math.sin(this.elapsed * 24 + obs.z) * 0.16;
          obs.activePart.scale.set(pulse, pulse, 0.72 + Math.max(0, wave) * 0.42);
        }
        if (obs.fireLight) obs.fireLight.intensity = firing ? 13 : 1.5;
        if (Math.abs(relZ) < 1.15 && firing && !obs.hit) {
          if (this.slideTimer <= 0 && this.playerY < 2.15 && this.realm !== 'shadow') {
            obs.hit = true;
            dragonAudio.playFireBlast();
            this.handleStumble('Scorched by a fire-breathing stone dragon statue!');
          }
        }
      } else if (obs.kind === 'fireball' && obs.activePart) {
        obs.activePart.rotation.x += dt * 7.5;
        if (relZ > -56 && relZ < 12) {
          obs.z += (obs.boulderSpeed || 11) * dt;
          obs.mesh.position.z += (obs.boulderSpeed || 11) * dt;
        }
        if (Math.abs(relZ) < 1.25 && !obs.hit) {
          const laneX = obs.lane * LANE_WIDTH;
          if (Math.abs(this.playerX - laneX) < 1.32 && this.playerY < 1.85 && this.realm !== 'shadow') {
            obs.hit = true;
            dragonAudio.playFireBlast();
            this.handleStumble('Blasted by a blazing rolling fireball!');
          }
        }
      } else if (obs.kind === 'boulder' && obs.activePart) {
        obs.activePart.rotation.x += dt * 5.2;
        if (relZ > -42 && relZ < 10) {
          obs.z += (obs.boulderSpeed || 5) * dt;
          obs.mesh.position.z += (obs.boulderSpeed || 5) * dt;
        }
        if (Math.abs(relZ) < 1.25 && !obs.hit) {
          const laneX = obs.lane * LANE_WIDTH;
          if (Math.abs(this.playerX - laneX) < 1.35 && this.playerY < 1.75) {
            obs.hit = true;
            this.handleStumble('Crushed by a falling Himalayan boulder.');
          }
        }
      } else if ((obs.kind === 'turn_left' || obs.kind === 'turn_right') && !obs.passed) {
        if (relZ > 4.2) {
          obs.passed = true;
          this.handleStumble(
            `Missed the sharp ${obs.kind === 'turn_left' ? 'LEFT' : 'RIGHT'} temple turn!`
          );
        }
      }
    }

    // Collect gleaming 3D Gold Yuan & Cursed Fire Dragon Coins (with Shadow magnet!)
    const magnetRange = this.realm === 'shadow' ? 4.4 : 1.55;
    for (const c of this.coins) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 4.4;
      c.mesh.position.y = c.y + Math.sin(this.elapsed * 3.8 + c.z * 0.4) * 0.14;
      const relZ = c.z + this.distanceTraveled;
      if (Math.abs(relZ) < 2.2) {
        const dx = this.playerX - c.x;
        const dy = this.playerY + 1.0 - c.y;
        const dist = Math.hypot(dx, dy, relZ);
        if (dist < magnetRange) {
          c.collected = true;
          c.mesh.visible = false;
          if (c.isCursed) this.runCursedCoins += 1;
          else this.runGoldCoins += 1;
          dragonAudio.playCoinChime(c.isCursed);
        }
      }
    }

    // Finish Shrine Victory Check
    if (this.distanceTraveled >= this.levelDistance - 2) {
      this.triggerVictory();
    }
  }

  private updateDragonVisuals(dt: number, threat: number): void {
    const activeChase = threat > 0 || (this.phase === 'gameover' && !this.fallingDefeat);
    const targetZ = activeChase ? 5.4 - Math.max(this.dragonLungeOffset, threat * 2.1) : 16.8;
    this.dragonZ = THREE.MathUtils.damp(this.dragonZ, targetZ, activeChase ? 5.8 : 2.1, dt);
    this.dragonLungeOffset = THREE.MathUtils.damp(this.dragonLungeOffset, threat * 2.1, 5, dt);
    this.dragonFireBurst = Math.max(0, this.dragonFireBurst - dt * 1.15);

    if (!activeChase && this.dragonZ > 15.5) {
      this.dragon.root.visible = false;
      return;
    }
    this.dragon.root.visible = true;

    const weaveX = Math.sin(this.elapsed * 2.1) * (threat > 0 ? 0.75 : 2.15) + this.playerX * 0.65;
    const weaveY = 4.45 + Math.cos(this.elapsed * 3.1) * 0.5 - threat * 0.9;

    this.dragon.root.position.x = THREE.MathUtils.damp(this.dragon.root.position.x, weaveX, 6, dt);
    this.dragon.root.position.y = THREE.MathUtils.damp(this.dragon.root.position.y, weaveY, 6, dt);
    this.dragon.root.position.z = this.dragonZ;

    // Dragon head (-Z snout) locks fiercely onto the running warrior's back!
    _tmpVec.set(this.playerX, this.playerY + 1.25, -1.6);
    this.dragon.headGroup.lookAt(_tmpVec);
    this.dragon.headGroup.rotateY(Math.PI);

    // Lower jaw snaps open wide when roaring/breathing fire!
    const roarOpen = Math.max(0.18 + Math.sin(this.elapsed * 5.2) * 0.08, this.dragonFireBurst * 0.45);
    this.dragon.lowerJaw.rotation.x = roarOpen;

    // Undulating serpentine body arching dramatically over the camera chase view
    this.dragon.segments.forEach((seg, idx) => {
      seg.position.x = Math.sin(this.elapsed * 5.2 - idx * 0.56) * (0.45 + idx * 0.14);
      seg.position.y = 0.45 + idx * 0.28 + Math.cos(this.elapsed * 4.2 - idx * 0.48) * 0.42;
    });

    // Reaching clawed forelimbs
    this.dragon.leftClaw.rotation.x = Math.sin(this.elapsed * 4.4) * 0.3;
    this.dragon.rightClaw.rotation.x = Math.cos(this.elapsed * 4.4) * 0.3;

    // Scorching fire breath cone & point light illuminating runner's back & road!
    const fireAlpha = THREE.MathUtils.clamp(this.dragonFireBurst * 0.65, 0, 0.85);
    (this.dragon.fireCone.material as THREE.MeshBasicMaterial).opacity = fireAlpha;
    this.dragon.fireCone.scale.setScalar(0.85 + fireAlpha * 0.55 + Math.sin(this.elapsed * 26) * 0.08);
    this.dragon.fireLight.intensity = fireAlpha * 28;
    this.dragon.eyeLight.intensity = threat > 0 ? 15 : 8.5;

    const fPos = this.dragon.fireParticles.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fPos.count; i++) {
      let z = fPos.getZ(i) - dt * (11 + fireAlpha * 16);
      if (z < -8.5) z = -2.0;
      fPos.setZ(i, z);
    }
    fPos.needsUpdate = true;
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 90) return;
    this.lastHudPush = now;

    this.cb.onHudUpdate({
      phase: this.phase,
      level: this.level,
      tier: getLevelTier(this.level),
      weather: getLevelWeather(this.level),
      realm: this.realm,
      progress: Math.min(1, Math.max(0, this.distanceTraveled / Math.max(1, this.levelDistance))),
      runGoldCoins: this.runGoldCoins,
      runCursedCoins: this.runCursedCoins,
      targetGoldCoins: 10 + Math.floor(this.level * 0.5),
      shieldReady: this.shieldReady,
      shiftCooldownRatio: Math.min(1, this.shiftCooldown / 2.6),
      slowMoActive: this.dragonThreat > 0,
      characterId: this.characterId,
      deathReason: this.deathReason,
      nearMissCount: this.nearMissCount,
    });
  }

  public resize(): void {
    const w = Math.max(320, this.container.clientWidth || window.innerWidth);
    const h = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });

    this.textures.dispose();
    this.envTex?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
