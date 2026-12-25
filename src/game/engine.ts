import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FighterAI, FighterInput } from './ai';
import { ArenaHandle, buildArena } from './arena';
import { SoundEngine } from './audio';
import { updateFighterPose } from './fighterAnim';
import { buildFighterRig, FighterRig } from './fighterMesh';
import { renderFighterPortraits } from './portraitRenderer';
import { ArenaTextures, createArenaTextures } from './textures';
import {
  ActionState,
  ARENA_RADIUS,
  CalloutEvent,
  DamagePopup,
  FIGHTER_MIN_SEP,
  FIGHTER_ORDER,
  FIGHTER_PROFILES,
  FIGHT_MODES,
  FighterId,
  FighterProfile,
  GameModeId,
  GamePhase,
  GRAVITY,
  HudSnapshot,
  MATCH_WIN_COINS,
  MatchStats,
  MAX_ROUNDS_TO_WIN,
  MOVE_SPECS,
  MoveId,
  PARRY_WINDOW,
  ROUND_TIME,
  SaveData,
  TOTAL_BOUTS,
} from './types';
import { VfxPool } from './vfx';

const SAVE_KEY = 'iron_bell_save_v3';

interface FighterState {
  profile: FighterProfile;
  isShadowMaster: boolean;
  isPlayer: boolean;
  rig: FighterRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  trailHp: number;
  energy: number;
  rounds: number;
  action: ActionState;
  actionTime: number;
  actionDuration: number;
  hasHitThisMove: boolean;
  flashTimer: number;
  blockPressTimer: number; // counts down from PARRY_WINDOW for perfect parry
  invulnTimer: number;
  landingSquash: number;
  comboCount: number;
  comboTimer: number;
  dashDir: THREE.Vector3;
  queuedMove: MoveId | null;
}

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _toEnemy = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _hitPos = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _proj = new THREE.Vector3();

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const unlocked: FighterId[] = Array.isArray(parsed.unlockedFighters)
        ? parsed.unlockedFighters.filter((id): id is FighterId => id in FIGHTER_PROFILES)
        : ['kaze'];
      if (!unlocked.includes('kaze')) unlocked.unshift('kaze');
      const equipped: FighterId =
        parsed.equippedFighter && parsed.equippedFighter in FIGHTER_PROFILES && unlocked.includes(parsed.equippedFighter)
          ? parsed.equippedFighter
          : 'kaze';
      return {
        coins: Math.max(0, Number(parsed.coins) || 0),
        unlockedFighters: Array.from(new Set<FighterId>(unlocked)),
        equippedFighter: equipped,
        bestStreak: Number(parsed.bestStreak) || 0,
        bestCombo: Number(parsed.bestCombo) || 0,
        totalWins: Number(parsed.totalWins) || 0,
        muted: Boolean(parsed.muted),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    coins: 0,
    unlockedFighters: ['kaze'],
    equippedFighter: 'kaze',
    bestStreak: 0,
    bestCombo: 0,
    totalWins: 0,
    muted: false,
  };
}

function writeSave(data: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function isMoveState(a: ActionState): a is MoveId {
  return a === 'light_1' || a === 'light_2' || a === 'light_3' || a === 'heavy' || a === 'special';
}

export class IronBellEngine {
  private container: HTMLElement;
  private onHud: (snap: HudSnapshot) => void;
  private onPortraits?: (portraits: Record<FighterId, string>) => void;
  private onSaveChange?: (save: SaveData) => void;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ArenaTextures;
  private arena: ArenaHandle;
  private vfx: VfxPool;
  private sound = new SoundEngine();
  private ai = new FighterAI();

  private p1!: FighterState;
  private p2!: FighterState;

  private phase: GamePhase = 'title';
  private modeId: GameModeId = 'mma';
  private playerId: FighterId = 'kaze';
  private boutNumber = 1;
  private roundNumber = 1;
  private timer = ROUND_TIME;
  private phaseTimer = 0;
  private hitstop = 0;
  private shakeTrauma = 0;
  private shakeDir = new THREE.Vector3(1, 0.3, 0);
  private slowMoTimer = 0;
  private elapsed = 0;
  private lastTs = 0;
  private frameId = 0;
  private disposed = false;
  private hudEmitAccum = 0;
  private lastWinner: 'player' | 'enemy' | 'draw' | null = null;
  private perfectRound = false;
  private calloutId = 1;
  private callout: CalloutEvent | null = null;
  private calloutTimer = 0;
  private popupId = 1;
  private popups: { data: DamagePopup; life: number }[] = [];
  private crowdExcitement = 0.25;
  private currentStreak = 0;
  private save: SaveData = loadSave();

  private stats: MatchStats = {
    damageDealt: 0,
    maxCombo: 0,
    parries: 0,
    hitsLanded: 0,
    roundsWon: 0,
    roundsLost: 0,
    coinsEarned: 0,
  };

  // Input state
  private held = new Set<string>();
  private justPressed = new Set<string>();
  private bufferMove: { key: 'light' | 'heavy' | 'special' | 'jump' | 'dash'; timer: number } | null = null;
  private touchHeld = new Set<string>();

  private camPosCurrent = new THREE.Vector3(0, 3.6, 8.8);
  private camLookCurrent = new THREE.Vector3(0, 1.35, 0);

  constructor(
    container: HTMLElement,
    onHud: (snap: HudSnapshot) => void,
    onPortraits?: (portraits: Record<FighterId, string>) => void
  ) {
    this.container = container;
    this.onHud = onHud;
    this.onPortraits = onPortraits;
    this.playerId = this.save.equippedFighter || 'kaze';
    this.sound.setMuted(this.save.muted);

    // Software WebGL detection (SwiftShader / llvmpipe / WARP) for render-cost tuning only
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c090b);
    this.scene.fog = new THREE.FogExp2(0x0d0a0c, 0.0065);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.15, 90);
    this.camera.position.copy(this.camPosCurrent);

    // Subtle crisp environment reflection map for sweat-sheen skin & metallic katana steel
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.48;
    pmrem.dispose();

    // High-contrast underground fight club lighting (no milky washout!)
    const keyLight = new THREE.DirectionalLight(0xffd08f, 3.15);
    keyLight.position.set(-3.2, 11.4, 4.6);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -10.5;
    keyLight.shadow.camera.right = 10.5;
    keyLight.shadow.camera.top = 10.5;
    keyLight.shadow.camera.bottom = -10.5;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    this.scene.add(keyLight);

    // Focused overhead ring pool accentuating musculature and chalk scuff marks
    const pitSpot = new THREE.PointLight(0xffd28d, 18, 20, 1.5);
    pitSpot.position.set(0, 7.2, 0.3);
    this.scene.add(pitSpot);

    const hemiLight = new THREE.HemisphereLight(0x465d82, 0x1c1410, 0.42);
    this.scene.add(hemiLight);

    // Sharp warm golden rim light sculpting shoulders against dark brick walls
    const goldRimLight = new THREE.DirectionalLight(0xffb14e, 2.05);
    goldRimLight.position.set(-9.5, 6.2, -9.5);
    this.scene.add(goldRimLight);

    // Crisp cool steel-blue opposite rim light for strong figure-ground separation
    const coolRimLight = new THREE.DirectionalLight(0x6ea6ea, 1.45);
    coolRimLight.position.set(10.2, 5.4, -8.8);
    this.scene.add(coolRimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createArenaTextures(maxAniso);
    this.arena = buildArena(this.scene, this.textures);
    this.vfx = new VfxPool(this.scene);

    this.spawnFighters(this.playerId, this.getEnemyForBout(this.playerId, 1));

    // Render crisp 3D upper-body portrait snapshots for all 10 Store cards (never fails or 404s!)
    try {
      const portraits = renderFighterPortraits(
        this.renderer,
        this.scene.environment,
        this.textures.fabricMap,
        this.textures.contactShadow
      );
      this.onPortraits?.(portraits);
    } catch {
      // ignore if software WebGL denies readPixels
    }

    // Tight high-threshold bloom so only blade glints & specials glow (zero foggy washout)
    if (!this.isSoftwareGl) {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.18, 0.25, 0.96);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud();

    this.lastTs = performance.now();
    this.scheduleNextFrame();
  }

  private getEnemyForBout(playerId: FighterId, bout: number): { id: FighterId; isShadowMaster: boolean } {
    if (bout === TOTAL_BOUTS) {
      // Grand Champion finale uses Ryuji (or shadow mirror if player is Ryuji)
      return playerId === 'ryuji'
        ? { id: 'ryuji', isShadowMaster: true }
        : { id: 'ryuji', isShadowMaster: false };
    }
    const others = FIGHTER_ORDER.filter((id) => id !== playerId && id !== 'ryuji');
    const idx = Math.min(others.length - 1, Math.max(0, bout === 1 ? 0 : 2 + (Math.floor(Math.random() * 4))));
    return { id: others[idx], isShadowMaster: false };
  }

  private spawnFighters(p1Id: FighterId, enemy: { id: FighterId; isShadowMaster: boolean }) {
    if (this.p1) {
      this.scene.remove(this.p1.rig.root);
      this.p1.rig.dispose();
    }
    if (this.p2) {
      this.scene.remove(this.p2.rig.root);
      this.p2.rig.dispose();
    }

    const p1Profile = FIGHTER_PROFILES[p1Id];
    const p2Profile = FIGHTER_PROFILES[enemy.id];

    const makeState = (
      profile: FighterProfile,
      isPlayer: boolean,
      isShadowMaster: boolean,
      startX: number,
      yaw: number
    ): FighterState => {
      const rig = buildFighterRig(profile, this.textures.fabricMap, this.textures.contactShadow, isShadowMaster);
      rig.weaponGroup.visible = FIGHT_MODES[this.modeId].useWeapon;
      rig.root.position.set(startX, 0, 0);
      rig.root.rotation.y = yaw;
      this.scene.add(rig.root);
      return {
        profile,
        isShadowMaster,
        isPlayer,
        rig,
        pos: new THREE.Vector3(startX, 0, 0),
        vel: new THREE.Vector3(),
        yaw,
        hp: profile.maxHp,
        trailHp: profile.maxHp,
        energy: 25,
        rounds: 0,
        action: 'idle',
        actionTime: 0,
        actionDuration: 0,
        hasHitThisMove: false,
        flashTimer: 0,
        blockPressTimer: 0,
        invulnTimer: 0,
        landingSquash: 0,
        comboCount: 0,
        comboTimer: 0,
        dashDir: new THREE.Vector3(),
        queuedMove: null,
      };
    };

    this.p1 = makeState(p1Profile, true, false, -2.2, Math.PI / 2);
    this.p2 = makeState(p2Profile, false, enemy.isShadowMaster, 2.2, -Math.PI / 2);
  }

  public setSaveListener(cb?: (save: SaveData) => void) {
    this.onSaveChange = cb;
  }

  public getSaveData(): SaveData {
    return {
      ...this.save,
      unlockedFighters: [...this.save.unlockedFighters],
    };
  }

  public applyRemoteSave(remote: SaveData) {
    const unlocked: FighterId[] = Array.isArray(remote.unlockedFighters)
      ? remote.unlockedFighters.filter((id): id is FighterId => id in FIGHTER_PROFILES)
      : ['kaze'];
    if (!unlocked.includes('kaze')) unlocked.unshift('kaze');
    const equipped: FighterId = unlocked.includes(remote.equippedFighter) ? remote.equippedFighter : 'kaze';
    this.save = {
      coins: Math.max(0, Number(remote.coins) || 0),
      unlockedFighters: Array.from(new Set<FighterId>(unlocked)),
      equippedFighter: equipped,
      bestStreak: Math.max(0, Number(remote.bestStreak) || 0),
      bestCombo: Math.max(0, Number(remote.bestCombo) || 0),
      totalWins: Math.max(0, Number(remote.totalWins) || 0),
      muted: Boolean(remote.muted),
    };
    writeSave(this.save);
    this.sound.setMuted(this.save.muted);
    if (this.playerId !== equipped) {
      this.playerId = equipped;
      this.spawnFighters(equipped, this.getEnemyForBout(equipped, 1));
    }
    this.emitHud();
  }

  private persistSave() {
    writeSave(this.save);
    this.onSaveChange?.(this.getSaveData());
  }

  public selectFighter(id: FighterId) {
    this.sound.unlock();
    if (!this.save.unlockedFighters.includes(id)) {
      return false;
    }
    this.playerId = id;
    this.save.equippedFighter = id;
    this.persistSave();
    this.spawnFighters(id, this.getEnemyForBout(id, 1));
    this.sound.playWhoosh(0.4);
    this.emitHud();
    return true;
  }

  public unlockFighter(id: FighterId): boolean {
    this.sound.unlock();
    if (this.save.unlockedFighters.includes(id)) {
      this.selectFighter(id);
      return true;
    }
    const cost = FIGHTER_PROFILES[id].unlockCost;
    if (this.save.coins < cost) {
      return false;
    }
    this.save.coins -= cost;
    this.save.unlockedFighters = [...this.save.unlockedFighters, id];
    this.save.equippedFighter = id;
    this.persistSave();
    this.playerId = id;
    this.spawnFighters(id, this.getEnemyForBout(id, 1));
    this.sound.playBell(1.25, 0.42, 1.8);
    this.sound.playVictory();
    this.emitHud();
    return true;
  }

  public setGameMode(mode: GameModeId) {
    this.modeId = mode;
    const useWeapon = FIGHT_MODES[mode].useWeapon;
    if (this.p1) this.p1.rig.weaponGroup.visible = useWeapon;
    if (this.p2) this.p2.rig.weaponGroup.visible = useWeapon;
    this.emitHud();
  }

  public startNewTournament(mode?: GameModeId) {
    this.sound.unlock();
    if (mode) {
      this.modeId = mode;
    }
    if (!this.save.unlockedFighters.includes(this.playerId)) {
      this.playerId = 'kaze';
    }
    this.boutNumber = 1;
    this.currentStreak = 0;
    this.startBout(1);
  }

  public nextBout() {
    this.sound.unlock();
    if (this.boutNumber < TOTAL_BOUTS) {
      this.boutNumber += 1;
      this.startBout(this.boutNumber);
    } else {
      this.startNewTournament();
    }
  }

  public rematchBout() {
    this.sound.unlock();
    this.startBout(this.boutNumber);
  }

  private startBout(bout: number) {
    this.boutNumber = bout;
    this.roundNumber = 1;
    this.lastWinner = null;
    this.perfectRound = false;
    this.slowMoTimer = 0;
    this.popups = [];
    this.stats = {
      damageDealt: 0,
      maxCombo: 0,
      parries: 0,
      hitsLanded: 0,
      roundsWon: 0,
      roundsLost: 0,
      coinsEarned: 0,
    };
    const enemy = this.getEnemyForBout(this.playerId, bout);
    this.spawnFighters(this.playerId, enemy);
    this.p1.rounds = 0;
    this.p2.rounds = 0;
    this.beginRound();
  }

  private beginRound() {
    this.vfx.clear();
    this.ai.reset();
    this.hitstop = 0;
    this.shakeTrauma = 0;
    this.timer = ROUND_TIME;
    this.bufferMove = null;
    this.justPressed.clear();

    const resetF = (f: FighterState, x: number, yaw: number) => {
      f.pos.set(x, 0, 0);
      f.vel.set(0, 0, 0);
      f.yaw = yaw;
      f.hp = f.profile.maxHp;
      f.trailHp = f.profile.maxHp;
      f.energy = Math.max(25, f.energy * 0.5);
      f.action = 'idle';
      f.actionTime = 0;
      f.actionDuration = 0;
      f.hasHitThisMove = false;
      f.flashTimer = 0;
      f.blockPressTimer = 0;
      f.invulnTimer = 0;
      f.landingSquash = 0;
      f.comboCount = 0;
      f.comboTimer = 0;
      f.queuedMove = null;
      f.rig.root.position.copy(f.pos);
      f.rig.root.rotation.y = f.yaw;
    };

    resetF(this.p1, -2.35, Math.PI / 2);
    resetF(this.p2, 2.35, -Math.PI / 2);

    this.phase = 'round_intro';
    this.phaseTimer = 1.45;
    this.triggerCallout(`ROUND ${this.roundNumber}`, this.boutNumber === TOTAL_BOUTS ? 'FINAL BOUT' : undefined, 'gold', 'hero', 1.15);
    this.sound.playTaiko(0.45);
    this.emitHud();
  }

  public togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.held.clear();
      this.touchHeld.clear();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle() {
    this.phase = 'title';
    this.held.clear();
    this.touchHeld.clear();
    this.callout = null;
    this.boutNumber = 1;
    this.spawnFighters(this.playerId, this.getEnemyForBout(this.playerId, 1));
    this.emitHud();
  }

  public toggleMute() {
    this.sound.unlock();
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    this.save.muted = next;
    this.persistSave();
    this.emitHud();
  }

  public setTouchInput(code: string, down: boolean) {
    this.sound.unlock();
    if (down) {
      if (!this.touchHeld.has(code)) {
        this.justPressed.add(code);
      }
      this.touchHeld.add(code);
    } else {
      this.touchHeld.delete(code);
    }
  }

  private triggerCallout(
    text: string,
    subtext: string | undefined,
    tone: CalloutEvent['tone'],
    size: CalloutEvent['size'],
    duration: number
  ) {
    this.callout = { id: this.calloutId++, text, subtext, tone, size };
    this.calloutTimer = duration;
  }

  private isDown(...codes: string[]): boolean {
    for (const c of codes) {
      if (this.held.has(c) || this.touchHeld.has(c)) return true;
    }
    return false;
  }

  private consumeJust(...codes: string[]): boolean {
    let hit = false;
    for (const c of codes) {
      if (this.justPressed.has(c)) {
        this.justPressed.delete(c);
        hit = true;
      }
    }
    return hit;
  }

  private readPlayerInput(): FighterInput {
    const fwd = (this.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (this.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    const side = (this.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (this.isDown('KeyW', 'ArrowUp') ? 1 : 0);

    // Orient left/right controls intuitively with screen space!
    const toEnemyX = this.p2.pos.x - this.p1.pos.x;
    const toEnemyZ = this.p2.pos.z - this.p1.pos.z;
    const camRight = _right.set(this.camera.position.z - _mid.z, 0, -(this.camera.position.x - _mid.x)).normalize();
    const facingDot = camRight.x * toEnemyX + camRight.z * toEnemyZ >= 0 ? 1 : -1;

    const justLight = this.consumeJust('KeyJ', 'KeyZ');
    const justHeavy = this.consumeJust('KeyK', 'KeyX');
    const justSpecial = this.consumeJust('KeyI', 'KeyV');
    const justJump = this.consumeJust('Space');
    const justDash = this.consumeJust('ShiftLeft', 'ShiftRight');
    const justBlock = this.consumeJust('KeyL', 'KeyC');
    const block = this.isDown('KeyL', 'KeyC');

    if (justLight) this.bufferMove = { key: 'light', timer: 0.16 };
    else if (justHeavy) this.bufferMove = { key: 'heavy', timer: 0.16 };
    else if (justSpecial) this.bufferMove = { key: 'special', timer: 0.18 };
    else if (justJump) this.bufferMove = { key: 'jump', timer: 0.12 };
    else if (justDash) this.bufferMove = { key: 'dash', timer: 0.14 };

    return {
      fwd: fwd * facingDot,
      side,
      block,
      justLight,
      justHeavy,
      justSpecial,
      justJump,
      justDash,
      justBlock,
    };
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTs) / 1000;
    this.lastTs = now;
    const baseDt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(baseDt);
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.scheduleNextFrame();
  }

  private stepSimulation(rawDt: number) {
    let dt = rawDt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      dt = rawDt * 0.28;
    }

    this.elapsed += dt;
    this.crowdExcitement = THREE.MathUtils.damp(this.crowdExcitement, this.phase === 'playing' ? 0.25 : 0.18, 1.4, rawDt);
    this.arena.update(dt, this.elapsed, this.crowdExcitement);

    // Tick floating damage popups in real time
    if (this.popups.length > 0) {
      let dirty = false;
      for (let i = this.popups.length - 1; i >= 0; i--) {
        this.popups[i].life -= rawDt;
        if (this.popups[i].life <= 0) {
          this.popups.splice(i, 1);
          dirty = true;
        }
      }
      if (dirty) this.emitHud();
    }

    if (this.calloutTimer > 0) {
      this.calloutTimer -= rawDt;
      if (this.calloutTimer <= 0) {
        this.callout = null;
        this.emitHud();
      }
    }

    if (this.phase === 'paused') {
      this.updateCamera(rawDt);
      return;
    }

    // Decay hitstop & camera shake
    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);
    }

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      // Keep hit flashes & sparks subtly vibrating during freeze-frame impact
      this.updateCamera(dt);
      this.updateFighterVisuals(this.p1, dt * 0.25);
      this.updateFighterVisuals(this.p2, dt * 0.25);
      return;
    }

    if (this.phase === 'title') {
      // Atmospheric live-world idle duel stance
      this.faceEachOther(this.p1, this.p2, dt);
      this.faceEachOther(this.p2, this.p1, dt);
      this.updateFighterVisuals(this.p1, dt);
      this.updateFighterVisuals(this.p2, dt);
      this.vfx.update(dt, this.camera.position);
      this.updateCamera(dt);
      return;
    }

    if (this.phase === 'round_intro') {
      this.phaseTimer -= dt;
      this.faceEachOther(this.p1, this.p2, dt);
      this.faceEachOther(this.p2, this.p1, dt);
      this.updateFighterVisuals(this.p1, dt);
      this.updateFighterVisuals(this.p2, dt);
      this.vfx.update(dt, this.camera.position);
      this.updateCamera(dt);
      if (this.phaseTimer <= 0) {
        this.phase = 'playing';
        this.triggerCallout('FIGHT', undefined, 'crimson', 'hero', 0.8);
        this.sound.playBell(1.05, 0.32, 1.35);
        this.emitHud();
      }
      return;
    }

    if (this.phase === 'playing') {
      // Update buffer decay
      if (this.bufferMove) {
        this.bufferMove.timer -= dt;
        if (this.bufferMove.timer <= 0) this.bufferMove = null;
      }

      this.timer = Math.max(0, this.timer - dt);
      if (this.timer <= 0) {
        this.resolveTimeOut();
      }

      // Compute midpoint before reading camera-aligned player input
      _mid.copy(this.p1.pos).add(this.p2.pos).multiplyScalar(0.5);
      const p1Input = this.readPlayerInput();

      const dist = Math.hypot(this.p2.pos.x - this.p1.pos.x, this.p2.pos.z - this.p1.pos.z);
      const enemyAtkProg = isMoveState(this.p1.action)
        ? this.p1.actionTime / Math.max(0.05, this.p1.actionDuration)
        : 0;
      const p2Input = this.ai.update({
        distance: dist,
        selfHpRatio: this.p2.hp / this.p2.profile.maxHp,
        enemyHpRatio: this.p1.hp / this.p1.profile.maxHp,
        selfEnergy: this.p2.energy,
        selfAction: this.p2.action,
        enemyAction: this.p1.action,
        enemyAttackProgress: enemyAtkProg,
        boutNumber: this.boutNumber,
        dt,
      });

      this.stepFighter(this.p1, this.p2, p1Input, dt);
      this.stepFighter(this.p2, this.p1, p2Input, dt);

      this.resolveSeparation();
      this.checkAttackHit(this.p1, this.p2);
      this.checkAttackHit(this.p2, this.p1);

      // Slow trailing damage bar drain & passive spirit trickle
      this.p1.trailHp = THREE.MathUtils.damp(this.p1.trailHp, this.p1.hp, 4.2, dt);
      this.p2.trailHp = THREE.MathUtils.damp(this.p2.trailHp, this.p2.hp, 4.2, dt);
      this.p1.energy = Math.min(100, this.p1.energy + dt * 3.2);
      this.p2.energy = Math.min(100, this.p2.energy + dt * 2.6);

      // Clear unused edge presses
      this.justPressed.clear();
    } else if (this.phase === 'round_end' || this.phase === 'match_victory' || this.phase === 'match_defeat' || this.phase === 'tournament_victory') {
      this.stepFighterPhysicsOnly(this.p1, dt);
      this.stepFighterPhysicsOnly(this.p2, dt);
      this.p1.trailHp = THREE.MathUtils.damp(this.p1.trailHp, this.p1.hp, 4.2, dt);
      this.p2.trailHp = THREE.MathUtils.damp(this.p2.trailHp, this.p2.hp, 4.2, dt);

      if (this.phase === 'round_end') {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.advanceAfterRound();
        }
      }
    }

    this.updateFighterVisuals(this.p1, dt);
    this.updateFighterVisuals(this.p2, dt);
    this.vfx.update(dt, this.camera.position);
    this.updateCamera(dt);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private faceEachOther(f: FighterState, opp: FighterState, dt: number) {
    const dx = opp.pos.x - f.pos.x;
    const dz = opp.pos.z - f.pos.z;
    if (dx * dx + dz * dz < 0.0001) return;
    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - f.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    f.yaw += diff * Math.min(1, dt * 13);
  }

  private getSpeedMult(f: FighterState): number {
    // Brisk, responsive combat pacing!
    return f.profile.speedMult * 1.18 * (f.isShadowMaster ? 1.08 : 1.0);
  }

  private stepFighter(f: FighterState, opp: FighterState, input: FighterInput, dt: number) {
    f.actionTime += dt;
    if (f.flashTimer > 0) f.flashTimer = Math.max(0, f.flashTimer - dt);
    if (f.blockPressTimer > 0) f.blockPressTimer = Math.max(0, f.blockPressTimer - dt);
    if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    if (f.landingSquash > 0) f.landingSquash = Math.max(0, f.landingSquash - dt * 5.2);
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) f.comboCount = 0;
    }

    if (input.justBlock) {
      f.blockPressTimer = PARRY_WINDOW;
    }

    const spdMult = this.getSpeedMult(f);
    const airborne = f.pos.y > 0.02 || f.vel.y > 0;
    const canAct =
      f.action === 'idle' ||
      f.action === 'walk_fwd' ||
      f.action === 'walk_back' ||
      f.action === 'sidestep_l' ||
      f.action === 'sidestep_r' ||
      f.action === 'block';

    // Handle combo cancel during light attacks (fast & snappy!)
    if (isMoveState(f.action) && (f.action === 'light_1' || f.action === 'light_2')) {
      const wantLight = input.justLight || (f.isPlayer && this.bufferMove?.key === 'light');
      const wantHeavy = input.justHeavy || (f.isPlayer && this.bufferMove?.key === 'heavy');
      const wantSpec = input.justSpecial || (f.isPlayer && this.bufferMove?.key === 'special');
      const spec = MOVE_SPECS[f.action];
      if (f.actionTime * spdMult >= spec.activeEnd * 0.85) {
        if (wantSpec && f.energy >= MOVE_SPECS.special.energyCost) {
          if (f.isPlayer) this.bufferMove = null;
          this.startMove(f, 'special', opp);
          return;
        }
        if (wantHeavy && f.hasHitThisMove) {
          if (f.isPlayer) this.bufferMove = null;
          this.startMove(f, 'heavy', opp);
          return;
        }
        if (wantLight) {
          const next: MoveId = f.action === 'light_1' ? 'light_2' : 'light_3';
          if (f.isPlayer) this.bufferMove = null;
          this.startMove(f, next, opp);
          return;
        }
      }
    }

    if (canAct && !airborne) {
      this.faceEachOther(f, opp, dt);

      const useLight = input.justLight || (f.isPlayer && this.bufferMove?.key === 'light');
      const useHeavy = input.justHeavy || (f.isPlayer && this.bufferMove?.key === 'heavy');
      const useSpec = input.justSpecial || (f.isPlayer && this.bufferMove?.key === 'special');
      const useJump = input.justJump || (f.isPlayer && this.bufferMove?.key === 'jump');
      const useDash = input.justDash || (f.isPlayer && this.bufferMove?.key === 'dash');

      if (useSpec && f.energy >= MOVE_SPECS.special.energyCost) {
        if (f.isPlayer) this.bufferMove = null;
        this.startMove(f, 'special', opp);
      } else if (useHeavy) {
        if (f.isPlayer) this.bufferMove = null;
        this.startMove(f, 'heavy', opp);
      } else if (useLight) {
        if (f.isPlayer) this.bufferMove = null;
        this.startMove(f, 'light_1', opp);
      } else if (useDash) {
        if (f.isPlayer) this.bufferMove = null;
        this.startDash(f, opp, input.fwd, input.side);
      } else if (useJump) {
        if (f.isPlayer) this.bufferMove = null;
        f.action = 'jump';
        f.actionTime = 0;
        f.vel.y = f.profile.jumpVel * 1.05;
        this.vfx.spawnDust(f.pos, 5, 2.2, 0.85);
        this.sound.playWhoosh(0.35);
      } else if (input.block) {
        f.action = 'block';
        f.vel.x *= Math.max(0, 1 - dt * 14);
        f.vel.z *= Math.max(0, 1 - dt * 14);
      } else {
        // Snappy directional footwork
        _fwd.set(Math.sin(f.yaw), 0, Math.cos(f.yaw));
        _right.set(-_fwd.z, 0, _fwd.x);
        const speedF = (input.fwd >= 0 ? f.profile.walkSpeed : f.profile.backSpeed) * 1.24 * f.profile.speedMult;
        const speedS = f.profile.sidestepSpeed * 1.22 * f.profile.speedMult;

        f.vel.x = THREE.MathUtils.damp(f.vel.x, _fwd.x * input.fwd * speedF + _right.x * input.side * speedS, 18, dt);
        f.vel.z = THREE.MathUtils.damp(f.vel.z, _fwd.z * input.fwd * speedF + _right.z * input.side * speedS, 18, dt);

        if (Math.abs(input.side) > 0.25 && Math.abs(input.fwd) < 0.4) {
          f.action = input.side > 0 ? 'sidestep_r' : 'sidestep_l';
        } else if (input.fwd > 0.1) {
          f.action = 'walk_fwd';
        } else if (input.fwd < -0.1) {
          f.action = 'walk_back';
        } else {
          f.action = 'idle';
        }
      }
    } else if (isMoveState(f.action)) {
      const spec = MOVE_SPECS[f.action];
      const t = f.actionTime * spdMult;
      // Forward lunge during attack startup/active window
      if (t < spec.activeEnd) {
        _fwd.set(Math.sin(f.yaw), 0, Math.cos(f.yaw));
        const lunge = t < spec.windupEnd ? spec.lungeSpeed * 0.45 : spec.lungeSpeed;
        f.vel.x = THREE.MathUtils.damp(f.vel.x, _fwd.x * lunge, 16, dt);
        f.vel.z = THREE.MathUtils.damp(f.vel.z, _fwd.z * lunge, 16, dt);
      } else {
        f.vel.x *= Math.max(0, 1 - dt * 12);
        f.vel.z *= Math.max(0, 1 - dt * 12);
      }
      if (t >= spec.duration) {
        f.action = 'idle';
        f.actionTime = 0;
      }
    } else if (f.action === 'dash') {
      const spd = f.profile.dashSpeed * 1.16;
      f.vel.x = f.dashDir.x * spd;
      f.vel.z = f.dashDir.z * spd;
      if (f.actionTime >= 0.19) {
        f.action = 'idle';
        f.actionTime = 0;
        f.vel.multiplyScalar(0.35);
      }
    } else {
      // Hitstun / Blockstun / Stagger / Knockdown / Getup / Parry
      f.vel.x *= Math.max(0, 1 - dt * 8.5);
      f.vel.z *= Math.max(0, 1 - dt * 8.5);
      if (f.actionDuration > 0 && f.actionTime >= f.actionDuration) {
        if (f.action === 'knockdown') {
          f.action = 'getup';
          f.actionTime = 0;
          f.actionDuration = 0.28;
          f.invulnTimer = 0.36;
        } else {
          f.action = 'idle';
          f.actionTime = 0;
          f.actionDuration = 0;
        }
      }
    }

    this.stepFighterPhysicsOnly(f, dt);
  }

  private stepFighterPhysicsOnly(f: FighterState, dt: number) {
    f.pos.x += f.vel.x * dt;
    f.pos.z += f.vel.z * dt;

    // Vertical jump / launch gravity
    if (f.pos.y > 0 || f.vel.y !== 0) {
      f.vel.y -= GRAVITY * dt;
      f.pos.y += f.vel.y * dt;
      if (f.pos.y <= 0) {
        f.pos.y = 0;
        if (f.vel.y < -3.5) {
          f.landingSquash = 0.9;
          this.vfx.spawnDust(f.pos, 6, 2.4, 0.95);
        }
        f.vel.y = 0;
        if (f.action === 'jump') {
          f.action = 'idle';
          f.actionTime = 0;
        }
      }
    }

    // Clamp cleanly inside carved stone ring boundary
    const r = Math.hypot(f.pos.x, f.pos.z);
    const maxR = ARENA_RADIUS - 0.52;
    if (r > maxR) {
      const s = maxR / r;
      f.pos.x *= s;
      f.pos.z *= s;
    }

    if (f.action === 'ko' || f.action === 'victory') {
      f.actionTime += dt;
      f.vel.x *= Math.max(0, 1 - dt * 6);
      f.vel.z *= Math.max(0, 1 - dt * 6);
    }
  }

  private startDash(f: FighterState, opp: FighterState, fwdIn: number, sideIn: number) {
    this.faceEachOther(f, opp, 1);
    _fwd.set(Math.sin(f.yaw), 0, Math.cos(f.yaw));
    _right.set(-_fwd.z, 0, _fwd.x);
    if (Math.abs(fwdIn) < 0.1 && Math.abs(sideIn) < 0.1) {
      f.dashDir.copy(_fwd);
    } else {
      f.dashDir.set(
        _fwd.x * fwdIn + _right.x * sideIn,
        0,
        _fwd.z * fwdIn + _right.z * sideIn
      ).normalize();
    }
    f.action = 'dash';
    f.actionTime = 0;
    f.invulnTimer = 0.14;
    this.vfx.spawnDust(f.pos, 6, 2.8, 0.9);
    this.vfx.spawnRing(new THREE.Vector3(f.pos.x, 0.9, f.pos.z), f.profile.energyColor, 0.35, 1.35, 0.22, false, f.dashDir);
    this.sound.playDash();
  }

  private startMove(f: FighterState, move: MoveId, opp: FighterState) {
    this.faceEachOther(f, opp, 1);
    const spec = MOVE_SPECS[move];
    if (spec.energyCost > 0) {
      f.energy = Math.max(0, f.energy - spec.energyCost);
      this.vfx.spawnRing(new THREE.Vector3(f.pos.x, 0.15, f.pos.z), f.profile.energyColor, 0.4, 2.4, 0.36, true);
      this.sound.playBell(1.38, 0.22, 0.9);
    }
    const mode = FIGHT_MODES[this.modeId];
    f.action = move;
    f.actionTime = 0;
    f.actionDuration = spec.duration / (this.getSpeedMult(f) * mode.speedMult);
    f.hasHitThisMove = false;
    if (mode.useWeapon) {
      this.sound.playSwordSlash(move === 'heavy' || move === 'special');
    } else {
      this.sound.playWhoosh(move === 'heavy' ? 0.85 : move === 'special' ? 1.0 : 0.45);
    }
    this.vfx.spawnSlashArc(
      f.pos,
      f.yaw,
      spec.height === 'high' ? 1.38 : 1.06,
      move === 'special' ? f.profile.energyColor : mode.useWeapon ? mode.arcColor : spec.arcColor,
      spec.arcTilt,
      (move === 'special' ? 1.55 : move === 'heavy' ? 1.35 : 1.05) * (mode.useWeapon ? 1.25 : 1.0),
      move === 'heavy' || move === 'special' ? 0.22 : 0.14,
      spec.isRightSide ? 11 : -11
    );
  }

  private resolveSeparation() {
    const dx = this.p2.pos.x - this.p1.pos.x;
    const dz = this.p2.pos.z - this.p1.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < FIGHTER_MIN_SEP) {
      const nx = d > 0.0001 ? dx / d : 1;
      const nz = d > 0.0001 ? dz / d : 0;
      const push = (FIGHTER_MIN_SEP - d) * 0.5;
      this.p1.pos.x -= nx * push;
      this.p1.pos.z -= nz * push;
      this.p2.pos.x += nx * push;
      this.p2.pos.z += nz * push;
    }
  }

  private checkAttackHit(attacker: FighterState, defender: FighterState) {
    if (!isMoveState(attacker.action) || attacker.hasHitThisMove) return;
    if (defender.invulnTimer > 0 || defender.action === 'ko' || defender.action === 'knockdown') return;

    const mode = FIGHT_MODES[this.modeId];
    const spec = MOVE_SPECS[attacker.action];
    const t = attacker.actionTime * this.getSpeedMult(attacker) * mode.speedMult;
    if (t < spec.windupEnd || t > spec.activeEnd) return;

    _toEnemy.subVectors(defender.pos, attacker.pos);
    const flatDist = Math.hypot(_toEnemy.x, _toEnemy.z);
    if (flatDist > spec.range * mode.rangeMult) return;

    _fwd.set(Math.sin(attacker.yaw), 0, Math.cos(attacker.yaw));
    const dot = flatDist > 0.001 ? (_toEnemy.x * _fwd.x + _toEnemy.z * _fwd.z) / flatDist : 1;
    if (dot < spec.arcCos) return;

    attacker.hasHitThisMove = true;
    const hitY = spec.height === 'high' ? 1.4 : 1.05;
    _hitPos.set(
      (attacker.pos.x + defender.pos.x) * 0.5,
      defender.pos.y + hitY,
      (attacker.pos.z + defender.pos.z) * 0.5
    );
    _toEnemy.normalize();

    // Check Perfect Parry!
    if (defender.blockPressTimer > 0 && defender.action !== 'hitstun' && defender.action !== 'stagger') {
      defender.blockPressTimer = 0;
      defender.action = 'parry_success';
      defender.actionTime = 0;
      defender.actionDuration = 0.22;
      defender.energy = Math.min(100, defender.energy + 28);
      attacker.action = 'stagger';
      attacker.actionTime = 0;
      attacker.actionDuration = 0.85;
      attacker.vel.set(-_toEnemy.x * 4.2, 0, -_toEnemy.z * 4.2);

      this.hitstop = 0.095;
      this.shakeTrauma = 0.72;
      this.shakeDir.copy(_toEnemy);
      this.crowdExcitement = 1.0;
      this.vfx.spawnHitSparks(_hitPos, mode.useWeapon ? 34 : 26, mode.useWeapon ? 0xfff0b8 : 0xffe88c, 11.8, 1.45);
      this.vfx.spawnRing(_hitPos, 0xffd166, 0.25, 2.75, 0.36, false, _toEnemy);
      if (mode.useWeapon) {
        this.sound.playSwordClash(true);
      } else {
        this.sound.playBell(1.22, 0.48, 2.0);
      }
      this.spawnPopup(_hitPos, 0, 'parry', !defender.isPlayer, mode.useWeapon ? 'CLASH!' : 'PARRY');
      this.triggerCallout(mode.useWeapon ? 'CLASH' : 'PARRY', defender.isPlayer ? '+28 SPIRIT' : undefined, 'gold', 'quick', 0.72);
      if (defender.isPlayer) this.stats.parries += 1;
      this.emitHud();
      return;
    }

    // Check Normal Block
    if (defender.action === 'block' || defender.action === 'blockstun') {
      const chip = Math.round(spec.chipDamage * attacker.profile.damageMult * mode.damageMult);
      defender.hp = Math.max(1, defender.hp - chip);
      defender.action = 'blockstun';
      defender.actionTime = 0;
      defender.actionDuration = spec.blockstun;
      defender.vel.set(_toEnemy.x * spec.knockback * 0.55, 0, _toEnemy.z * spec.knockback * 0.55);
      attacker.energy = Math.min(100, attacker.energy + spec.energyGain * 0.5);
      defender.energy = Math.min(100, defender.energy + 8);

      this.hitstop = spec.hitstop * 0.65;
      this.shakeTrauma = Math.max(this.shakeTrauma, spec.shake * 0.45);
      this.shakeDir.copy(_toEnemy);
      this.vfx.spawnHitSparks(_hitPos, mode.useWeapon ? 18 : 8, mode.useWeapon ? 0xffe8a3 : 0xd9c29c, 7.6, 0.95);
      this.vfx.spawnRing(_hitPos, 0xf2d191, 0.2, 1.1, 0.2, false, _toEnemy);
      this.spawnPopup(_hitPos, chip, 'block', !defender.isPlayer, 'BLOCK');
      if (mode.useWeapon) {
        this.sound.playSwordClash(false);
      } else {
        this.sound.playBlock();
      }
      return;
    }

    // Clean Hit!
    const comboScale = Math.max(0.65, 1 - defender.comboCount * 0.08);
    const enemyDmgBoost = !attacker.isPlayer && attacker.isShadowMaster ? 1.14 : 1.0;
    const rawDamage = spec.damage * attacker.profile.damageMult * mode.damageMult * defender.profile.defenseMult * comboScale * enemyDmgBoost;
    const dmg = Math.round(rawDamage);

    defender.hp = Math.max(0, defender.hp - dmg);
    defender.flashTimer = 0.14;
    attacker.energy = Math.min(100, attacker.energy + spec.energyGain);
    defender.energy = Math.min(100, defender.energy + spec.energyGain * 0.45);

    attacker.comboCount += 1;
    attacker.comboTimer = 1.25;

    if (attacker.isPlayer) {
      this.stats.damageDealt += dmg;
      this.stats.hitsLanded += 1;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, attacker.comboCount);
      if (attacker.comboCount > this.save.bestCombo) {
        this.save.bestCombo = attacker.comboCount;
        this.persistSave();
      }
      if (attacker.comboCount >= 2) {
        this.triggerCallout(`${attacker.comboCount} HIT COMBO`, undefined, 'jade', 'quick', 0.68);
      }
    }

    const isHeavy = attacker.action === 'heavy' || attacker.action === 'special';
    const isSpecial = attacker.action === 'special';
    const isKo = defender.hp <= 0;

    defender.vel.set(_toEnemy.x * spec.knockback, spec.launches ? 5.2 : 0, _toEnemy.z * spec.knockback);
    this.hitstop = isKo ? 0.14 : spec.hitstop;
    this.shakeTrauma = Math.min(1.0, this.shakeTrauma + (isKo ? 1.0 : spec.shake));
    this.shakeDir.copy(_toEnemy);
    this.crowdExcitement = Math.min(1.0, this.crowdExcitement + (isKo ? 1.0 : isHeavy ? 0.6 : 0.25));

    this.spawnPopup(
      _hitPos,
      dmg,
      isSpecial ? 'special' : isHeavy ? 'heavy' : 'light',
      !defender.isPlayer
    );

    this.vfx.spawnHitSparks(
      _hitPos,
      isKo ? 34 : isSpecial ? 26 : isHeavy ? 18 : 11,
      isSpecial ? attacker.profile.energyColor : isHeavy ? 0xffaa56 : 0xffe8c2,
      isHeavy ? 10.2 : 7.0,
      isHeavy ? 1.32 : 0.94
    );
    if (isHeavy || isKo) {
      this.vfx.spawnRing(_hitPos, attacker.profile.energyColor, 0.25, isKo ? 3.8 : 2.15, 0.34, false, _toEnemy);
      this.vfx.spawnDust(defender.pos, 7, 3.2, 1.05);
    }
    if (isSpecial) {
      this.vfx.spawnRing(new THREE.Vector3(attacker.pos.x, 0.12, attacker.pos.z), attacker.profile.energyColor, 0.4, 3.4, 0.42, true);
    }

    this.sound.playHit(isSpecial ? 'special' : isHeavy ? 'heavy' : 'light');

    if (isKo) {
      this.slowMoTimer = 1.15;
      this.finishRound(attacker.isPlayer ? 'player' : 'enemy');
    } else if (spec.launches) {
      defender.action = 'knockdown';
      defender.actionTime = 0;
      defender.actionDuration = 0.72;
    } else {
      defender.action = 'hitstun';
      defender.actionTime = 0;
      defender.actionDuration = spec.hitstun;
    }
    this.emitHud();
  }

  private spawnPopup(
    worldPos: THREE.Vector3,
    amount: number,
    tone: DamagePopup['tone'],
    isEnemyHit: boolean,
    label?: string
  ) {
    _proj.copy(worldPos);
    _proj.y += 0.35 + (Math.random() - 0.5) * 0.18;
    _proj.project(this.camera);
    const xPct = THREE.MathUtils.clamp((_proj.x * 0.5 + 0.5) * 100 + (Math.random() - 0.5) * 4, 14, 86);
    const yPct = THREE.MathUtils.clamp((-_proj.y * 0.5 + 0.5) * 100, 18, 72);
    this.popups.push({
      data: { id: this.popupId++, amount, label, xPct, yPct, tone, isEnemyHit },
      life: 0.72,
    });
    if (this.popups.length > 8) this.popups.shift();
  }

  private resolveTimeOut() {
    const p1Ratio = this.p1.hp / this.p1.profile.maxHp;
    const p2Ratio = this.p2.hp / this.p2.profile.maxHp;
    if (Math.abs(p1Ratio - p2Ratio) < 0.01) {
      this.finishRound('draw');
    } else {
      this.finishRound(p1Ratio > p2Ratio ? 'player' : 'enemy');
    }
  }

  private finishRound(winner: 'player' | 'enemy' | 'draw') {
    this.lastWinner = winner;
    this.phase = 'round_end';
    this.phaseTimer = 2.05;
    this.held.clear();

    if (winner === 'player') {
      this.p1.rounds += 1;
      this.stats.roundsWon += 1;
      this.perfectRound = this.p1.hp >= this.p1.profile.maxHp;
      this.p1.action = 'victory';
      this.p1.actionTime = 0;
      this.p2.action = 'ko';
      this.p2.actionTime = 0;
      this.triggerCallout(this.perfectRound ? 'PERFECT' : 'KO', 'ROUND WON', 'gold', 'hero', 1.8);
      this.sound.playKo();
    } else if (winner === 'enemy') {
      this.p2.rounds += 1;
      this.stats.roundsLost += 1;
      this.perfectRound = this.p2.hp >= this.p2.profile.maxHp;
      this.p2.action = 'victory';
      this.p2.actionTime = 0;
      this.p1.action = 'ko';
      this.p1.actionTime = 0;
      this.triggerCallout('KO', 'ROUND LOST', 'crimson', 'hero', 1.8);
      this.sound.playKo();
    } else {
      this.triggerCallout('DRAW', 'TIME EXPIRED', 'white', 'hero', 1.8);
      this.sound.playBell(0.85, 0.35, 1.8);
    }
    this.emitHud();
  }

  private advanceAfterRound() {
    if (this.p1.rounds >= MAX_ROUNDS_TO_WIN) {
      this.currentStreak += 1;
      this.save.totalWins += 1;
      if (this.currentStreak > this.save.bestStreak) {
        this.save.bestStreak = this.currentStreak;
      }
      // Winning any match awards exactly +250 Coins!
      const matchReward = MATCH_WIN_COINS;
      this.stats.coinsEarned += matchReward;
      this.save.coins += matchReward;
      this.persistSave();
      this.sound.playVictory();
      if (this.boutNumber >= TOTAL_BOUTS) {
        this.phase = 'tournament_victory';
      } else {
        this.phase = 'match_victory';
      }
      this.emitHud();
      return;
    }

    if (this.p2.rounds >= MAX_ROUNDS_TO_WIN) {
      this.currentStreak = 0;
      this.phase = 'match_defeat';
      this.emitHud();
      return;
    }

    this.roundNumber += 1;
    this.beginRound();
  }

  private updateFighterVisuals(f: FighterState, dt: number) {
    f.rig.root.position.set(f.pos.x, f.pos.y, f.pos.z);
    f.rig.root.rotation.y = f.yaw;
    // Keep contact shadow anchored on floor y = 0.02 and shrink softly with jump height
    const h = f.pos.y;
    f.rig.contactShadow.position.y = -h + 0.022;
    const sc = Math.max(0.45, 1 - h * 0.16);
    f.rig.contactShadow.scale.setScalar(sc);

    const spd = Math.hypot(f.vel.x, f.vel.z);
    updateFighterPose(
      f.rig,
      f.action,
      f.actionTime,
      this.elapsed,
      dt,
      Math.min(1, spd / 5.5),
      f.pos.y > 0.04,
      f.flashTimer,
      f.landingSquash,
      !f.isPlayer,
      this.getSpeedMult(f)
    );
  }

  private updateCamera(dt: number) {
    _mid.copy(this.p1.pos).add(this.p2.pos).multiplyScalar(0.5);
    const sepX = this.p2.pos.x - this.p1.pos.x;
    const sepZ = this.p2.pos.z - this.p1.pos.z;
    const dist = Math.max(2.0, Math.hypot(sepX, sepZ));
    // Wide cinematic Horizontal / Landscape (16:9 & 20:9) framing — keeps both fighters crisp & full-body
    const isPortraitFallback = this.camera.aspect < 1.0;
    const aspectPull = isPortraitFallback
      ? THREE.MathUtils.clamp(1.06 / Math.max(0.5, this.camera.aspect), 1.25, 2.0)
      : this.camera.aspect > 1.95
        ? 0.94
        : 1.0;

    if (this.phase === 'title') {
      const angle = Math.sin(this.elapsed * 0.22) * 0.3;
      const rad = 6.9 * Math.min(1.5, aspectPull);
      _desiredCamPos.set(Math.sin(angle) * rad, 2.38 + Math.sin(this.elapsed * 0.35) * 0.12, Math.cos(angle) * rad);
      _desiredLookAt.set(0, 1.28, -0.35);
    } else if (this.phase === 'round_end' || this.phase === 'match_victory' || this.phase === 'match_defeat' || this.phase === 'tournament_victory') {
      const winner = this.lastWinner === 'enemy' ? this.p2 : this.p1;
      const zoomIn = this.slowMoTimer > 0 ? 3.25 : 4.2;
      const angle = this.elapsed * 0.45;
      _desiredCamPos.set(winner.pos.x + Math.sin(angle) * zoomIn * Math.min(1.3, aspectPull), 1.78, winner.pos.z + Math.cos(angle) * zoomIn * Math.min(1.3, aspectPull));
      _desiredLookAt.set(winner.pos.x, 1.32, winner.pos.z);
    } else {
      const nx = sepX / dist;
      const nz = sepZ / dist;
      let px = -nz;
      let pz = nx;
      const sideCheck = (this.camera.position.x - _mid.x) * px + (this.camera.position.z - _mid.z) * pz;
      if (sideCheck < 0) {
        px = -px;
        pz = -pz;
      }
      const baseZoom = THREE.MathUtils.clamp(5.0 + dist * 0.65, 6.2, 10.6);
      const zoomDist = baseZoom * aspectPull;
      const height = 2.18 + dist * 0.1 + (aspectPull > 1 ? (aspectPull - 1) * 0.85 : 0);
      _desiredCamPos.set(_mid.x + px * zoomDist, height, _mid.z + pz * zoomDist);
      _desiredLookAt.set(_mid.x, 1.16 + Math.max(this.p1.pos.y, this.p2.pos.y) * 0.28, _mid.z);
    }

    // Keep camera safely inside the underground club brick walls (radius 19.2m)
    const camRad = Math.hypot(_desiredCamPos.x, _desiredCamPos.z);
    if (camRad > 15.8) {
      const pull = 15.8 / camRad;
      _desiredCamPos.x *= pull;
      _desiredCamPos.z *= pull;
      _desiredCamPos.y = Math.max(_desiredCamPos.y, 3.6);
    }

    const damp = this.phase === 'title' ? 3.2 : 7.5;
    this.camPosCurrent.x = THREE.MathUtils.damp(this.camPosCurrent.x, _desiredCamPos.x, damp, dt);
    this.camPosCurrent.y = THREE.MathUtils.damp(this.camPosCurrent.y, _desiredCamPos.y, damp, dt);
    this.camPosCurrent.z = THREE.MathUtils.damp(this.camPosCurrent.z, _desiredCamPos.z, damp, dt);

    this.camLookCurrent.x = THREE.MathUtils.damp(this.camLookCurrent.x, _desiredLookAt.x, 10, dt);
    this.camLookCurrent.y = THREE.MathUtils.damp(this.camLookCurrent.y, _desiredLookAt.y, 10, dt);
    this.camLookCurrent.z = THREE.MathUtils.damp(this.camLookCurrent.z, _desiredLookAt.z, 10, dt);

    // Directional decaying impact shake
    const mag = this.shakeTrauma * this.shakeTrauma * 0.34;
    const pulse = Math.sin(this.elapsed * 72);
    const sx = (this.shakeDir.x * pulse + (Math.random() - 0.5) * 0.6) * mag;
    const sy = ((Math.random() - 0.5) * 1.4 + 0.25 * pulse) * mag;
    const sz = this.shakeDir.z * pulse * mag * 0.5;

    this.camera.position.set(this.camPosCurrent.x + sx, this.camPosCurrent.y + sy, this.camPosCurrent.z + sz);
    this.camera.lookAt(this.camLookCurrent);
    this.camera.up.copy(_up);
  }

  private emitHud() {
    this.onHud({
      phase: this.phase,
      modeId: this.modeId,
      modeName: FIGHT_MODES[this.modeId].name,
      useWeapon: FIGHT_MODES[this.modeId].useWeapon,
      roundNumber: this.roundNumber,
      boutNumber: this.boutNumber,
      totalBouts: TOTAL_BOUTS,
      timer: Math.ceil(this.timer),
      playerId: this.p1.profile.id,
      enemyId: this.p2.profile.id,
      enemyDisplayName: this.p2.isShadowMaster ? `Shadow ${this.p2.profile.name}` : this.p2.profile.name,
      enemyDisplayTitle: this.p2.isShadowMaster ? 'Grand Champion' : this.p2.profile.title,
      playerHp: Math.max(0, Math.round(this.p1.hp)),
      playerMaxHp: this.p1.profile.maxHp,
      playerTrailHp: Math.max(0, Math.round(this.p1.trailHp)),
      playerEnergy: Math.round(this.p1.energy),
      playerRounds: this.p1.rounds,
      playerCombo: this.p1.comboCount,
      enemyHp: Math.max(0, Math.round(this.p2.hp)),
      enemyMaxHp: this.p2.profile.maxHp,
      enemyTrailHp: Math.max(0, Math.round(this.p2.trailHp)),
      enemyEnergy: Math.round(this.p2.energy),
      enemyRounds: this.p2.rounds,
      enemyCombo: this.p2.comboCount,
      muted: this.sound.isMuted(),
      lastWinner: this.lastWinner,
      perfectRound: this.perfectRound,
      callout: this.callout,
      popups: this.popups.map((p) => p.data),
      stats: { ...this.stats },
      coins: this.save.coins,
      unlockedFighters: [...this.save.unlockedFighters],
      bestStreak: this.save.bestStreak,
      currentStreak: this.currentStreak,
      bestCombo: this.save.bestCombo,
    });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.sound.unlock();

    if (e.code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (e.code === 'Escape' && !e.repeat) {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (this.phase === 'title' && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
      this.startNewTournament();
      return;
    }

    if (!e.repeat && !this.held.has(e.code)) {
      this.justPressed.add(e.code);
    }
    this.held.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.held.delete(e.code);
  };

  private onBlur = () => {
    this.held.clear();
    this.touchHeld.clear();
    this.justPressed.clear();
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(w, h);
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private onContextRestored = () => {
    this.lastTs = performance.now();
    this.scheduleNextFrame();
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.p1.rig.dispose();
    this.p2.rig.dispose();
    this.arena.dispose();
    this.vfx.dispose();
    this.textures.dispose();
    this.sound.dispose();
    if (this.composer) {
      this.composer.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
