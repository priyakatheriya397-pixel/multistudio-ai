import { dragonAudio } from './audio';
import { buildDragonLevel, CoinDef, HazardDef, LevelBlueprint, PlatformDef } from './levelGen';
import {
  DRAGON_CHARACTERS,
  DragonCharacterId,
  DragonCharacterProfile,
  DragonHudSnapshot,
  RealmMode,
} from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

interface AfterImage {
  x: number;
  y: number;
  sliding: boolean;
  alpha: number;
  color: string;
}

interface WeatherParticle {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
  drift: number;
}

interface ClothNode {
  x: number;
  y: number;
}

export class DragonShadowEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (hud: DragonHudSnapshot) => void;
  private onLevelWin: (level: number, gold: number, cursed: number) => void;
  private onLevelFail: (level: number, gold: number, cursed: number, reason: string) => void;

  private rafId = 0;
  private lastTime = 0;
  private worldTime = 0;
  private width = 1280;
  private height = 720;

  private phase: DragonHudSnapshot['phase'] = 'lobby';
  private characterId: DragonCharacterId = 'ronin';
  private levelData: LevelBlueprint = buildDragonLevel(1);

  // Player physics
  private px = 140;
  private py = 470;
  private vx = 300;
  private vy = 0;
  private grounded = true;
  private jumpsUsed = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private slideTimer = 0;
  private isSliding = false;
  private shieldReady = false;
  private invulnTimer = 0;
  private deathReason = '';

  // Dual Realm
  private realm: RealmMode = 'golden';
  private realmBlend = 0; // 0 = golden, 1 = shadow
  private shiftCooldown = 0;
  private readonly shiftMaxCooldown = 0.35;

  // Game Feel: Slow-mo, Camera Shake, Lightning
  private slowMoTimer = 0;
  private nearMissCount = 0;
  private nearMissCooldown = 0;
  private shakeIntensity = 0;
  private lightningAlpha = 0;
  private lightningCooldown = 5.5;
  private cameraX = 0;

  // Run rewards
  private runGoldCoins = 0;
  private runCursedCoins = 0;

  // Dynamic visual pools
  private particles: Particle[] = [];
  private afterImages: AfterImage[] = [];
  private weatherParticles: WeatherParticle[] = [];
  private clothNodes: ClothNode[] = [];
  private lastHudPush = 0;

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: {
      onHudUpdate: (hud: DragonHudSnapshot) => void;
      onLevelWin: (level: number, gold: number, cursed: number) => void;
      onLevelFail: (level: number, gold: number, cursed: number, reason: string) => void;
    }
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onLevelWin = callbacks.onLevelWin;
    this.onLevelFail = callbacks.onLevelFail;

    this.resize();
    this.initWeatherPool();
    this.resetCloth();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width || window.innerWidth));
    const h = Math.max(300, Math.floor(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private initWeatherPool(): void {
    this.weatherParticles = [];
    for (let i = 0; i < 95; i++) {
      this.weatherParticles.push({
        x: Math.random() * 1400,
        y: Math.random() * 800,
        speed: 180 + Math.random() * 440,
        len: 10 + Math.random() * 20,
        alpha: 0.14 + Math.random() * 0.42,
        drift: -45 - Math.random() * 65,
      });
    }
  }

  private resetCloth(): void {
    this.clothNodes = [];
    for (let i = 0; i < 7; i++) {
      this.clothNodes.push({ x: this.px - i * 8, y: this.py - 56 });
    }
  }

  public startLoop(): void {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(rawDt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public setCharacter(id: DragonCharacterId): void {
    this.characterId = id;
    this.pushHud(true);
  }

  public startLevel(levelNumber: number, charId: DragonCharacterId): void {
    dragonAudio.unlock();
    this.characterId = charId;
    this.levelData = buildDragonLevel(levelNumber);
    const char = DRAGON_CHARACTERS[charId];

    this.px = 130;
    this.py = this.levelData.groundY;
    this.vx = this.levelData.baseSpeed * char.speedMult;
    this.vy = 0;
    this.grounded = true;
    this.jumpsUsed = 0;
    this.coyoteTimer = 0.12;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.isSliding = false;
    this.shieldReady = char.hasShieldPulse;
    this.invulnTimer = 0;
    this.deathReason = '';

    this.realm = 'golden';
    this.realmBlend = 0;
    this.shiftCooldown = 0;
    this.slowMoTimer = 0;
    this.nearMissCount = 0;
    this.nearMissCooldown = 0;
    this.shakeIntensity = 0;
    this.lightningAlpha = 0;
    this.cameraX = this.px - 240;

    this.runGoldCoins = 0;
    this.runCursedCoins = 0;
    this.particles = [];
    this.afterImages = [];
    this.resetCloth();

    this.phase = 'playing';
    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.pushHud(true);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.pushHud(true);
    }
  }

  public triggerJump(): void {
    if (this.phase !== 'playing') return;
    dragonAudio.unlock();
    this.jumpBufferTimer = 0.16;
  }

  public triggerSlide(): void {
    if (this.phase !== 'playing') return;
    dragonAudio.unlock();
    if (!this.grounded) {
      // Fast-fall slam down into slide
      this.vy = Math.max(this.vy, 760);
    }
    this.slideTimer = 0.56;
    this.isSliding = true;
    dragonAudio.playSlide();
    this.spawnBurst(this.px - 8, this.py - 4, 8, '#cbd5e1', 120);
  }

  public triggerShadowShift(): void {
    if (this.phase !== 'playing' || this.shiftCooldown > 0) return;
    dragonAudio.unlock();
    const char = DRAGON_CHARACTERS[this.characterId];
    this.realm = this.realm === 'golden' ? 'shadow' : 'golden';
    this.shiftCooldown = this.shiftMaxCooldown;
    this.shakeIntensity = Math.max(this.shakeIntensity, 6);
    dragonAudio.playShadowShift(this.realm === 'shadow');

    // Spirit Hunter gets a crisp horizontal shadow dash impulse
    if (char.hasFastDash) {
      this.px += 42;
      this.spawnAfterImage(char.glowColor);
    }

    this.spawnBurst(
      this.px,
      this.py - 36,
      18,
      this.realm === 'shadow' ? '#a855f7' : '#fbbf24',
      240
    );
    this.pushHud(true);
  }

  private executeJump(): void {
    const char = DRAGON_CHARACTERS[this.characterId];
    const baseJump = -700 * char.jumpBoost;

    if (this.coyoteTimer > 0) {
      this.vy = baseJump;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpsUsed = 1;
      this.isSliding = false;
      this.slideTimer = 0;
      dragonAudio.playJump(false);
      this.spawnBurst(this.px, this.py, 10, this.realm === 'shadow' ? '#c084fc' : '#f59e0b', 160);
      return;
    }

    if (this.jumpsUsed < 2) {
      this.vy = baseJump * 0.92;
      this.jumpsUsed = 2;
      this.isSliding = false;
      this.slideTimer = 0;
      dragonAudio.playJump(true);
      this.spawnAfterImage(char.glowColor);
      this.spawnBurst(this.px, this.py - 10, 14, char.glowColor, 200);
    }
  }

  private spawnBurst(x: number, y: number, count: number, color: string, speed: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        size: 2.2 + Math.random() * 3.8,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.38,
        color,
        gravity: 480,
      });
    }
  }

  private spawnAfterImage(color: string): void {
    this.afterImages.push({
      x: this.px,
      y: this.py,
      sliding: this.isSliding,
      alpha: 0.72,
      color,
    });
  }

  private update(rawDt: number): void {
    this.worldTime += rawDt;

    // Smoothly blend realm lighting (0 = golden, 1 = shadow)
    const targetBlend = this.realm === 'shadow' ? 1 : 0;
    this.realmBlend += (targetBlend - this.realmBlend) * Math.min(1, rawDt * 8.5);

    // Update weather regardless of phase so lobby backdrop feels alive
    this.updateWeather(rawDt);

    if (this.phase !== 'playing') {
      // Gentle living cloth animation while paused/lobby
      this.updateCloth(rawDt * 0.45);
      return;
    }

    // Matrix slow-motion on razor-thin close calls
    const timeScale = this.slowMoTimer > 0 ? 0.42 : 1.0;
    if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
    if (this.nearMissCooldown > 0) this.nearMissCooldown = Math.max(0, this.nearMissCooldown - rawDt);
    if (this.shiftCooldown > 0) this.shiftCooldown = Math.max(0, this.shiftCooldown - rawDt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - rawDt);
    if (this.shakeIntensity > 0) this.shakeIntensity = Math.max(0, this.shakeIntensity - rawDt * 28);

    const dt = rawDt * timeScale;
    const char = DRAGON_CHARACTERS[this.characterId];

    // Speed ramp + forward momentum
    this.vx = this.levelData.baseSpeed * char.speedMult * (this.realm === 'shadow' && char.hasFastDash ? 1.12 : 1.0);
    this.px += this.vx * dt;

    if (this.realm === 'shadow' && Math.random() < 0.25) {
      this.spawnAfterImage(char.glowColor);
    }

    // Jump buffering & coyote time
    if (this.grounded) {
      this.coyoteTimer = 0.12;
      this.jumpsUsed = 0;
      dragonAudio.playFootstep();
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - rawDt);
      if (this.coyoteTimer > 0 || this.jumpsUsed < 2) {
        this.executeJump();
        this.jumpBufferTimer = 0;
      }
    }

    // Slide timer
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.slideTimer = 0;
        this.isSliding = false;
      }
    }

    // Gravity & platform landing
    const prevY = this.py;
    this.vy += 1780 * dt;
    this.py += this.vy * dt;
    this.grounded = false;

    for (const p of this.levelData.platforms) {
      if (p.fallen) continue;
      // Spectral Shadow bridges are solid ONLY in the Dark Shadow Realm!
      if (p.kind === 'shadow' && this.realm !== 'shadow') continue;

      const withinX = this.px + 14 > p.x && this.px - 14 < p.x + p.w;
      const crossedTop = prevY <= p.y + 12 && this.py >= p.y && this.vy >= 0;

      if (withinX && crossedTop) {
        this.py = p.y;
        this.vy = 0;
        this.grounded = true;

        // Trigger collapsing stone/glass bridge
        if (p.kind === 'collapse' && p.collapseTimer < 0) {
          p.collapseTimer = 0;
          dragonAudio.playStoneCollapse();
          this.shakeIntensity = Math.max(this.shakeIntensity, 5);
        }
      }

      if (p.collapseTimer >= 0 && !p.fallen) {
        p.collapseTimer += dt;
        if (p.collapseTimer > 0.52) {
          p.fallen = true;
          this.spawnBurst(p.x + p.w * 0.5, p.y + 10, 20, '#94a3b8', 240);
        }
      }
    }

    // Update cloth & afterimages
    this.updateCloth(dt);
    for (let i = this.afterImages.length - 1; i >= 0; i--) {
      this.afterImages[i].alpha -= rawDt * 2.9;
      if (this.afterImages[i].alpha <= 0) this.afterImages.splice(i, 1);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += rawDt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * rawDt;
      pt.x += pt.vx * rawDt;
      pt.y += pt.vy * rawDt;
    }

    // Player hitbox (tight & fair)
    const pLeft = this.px - 12;
    const pRight = this.px + 12;
    const pHeight = this.isSliding ? 34 : 68;
    const pTop = this.py - pHeight;
    const pBottom = this.py - 2;

    // Collect coins
    for (const c of this.levelData.coins) {
      if (c.collected) continue;
      // Cursed Fire Dragon Coins are visible & collectible in Shadow Realm (or very close in Golden)
      if (c.kind === 'cursed' && this.realm !== 'shadow') continue;

      const bobY = c.y + Math.sin(this.worldTime * 4.2 + c.bobOffset) * 5;
      const dx = this.px - c.x;
      const dy = this.py - pHeight * 0.5 - bobY;
      if (dx * dx + dy * dy <= 38 * 38) {
        c.collected = true;
        if (c.kind === 'cursed') {
          this.runCursedCoins += 1;
          dragonAudio.playCoinChime(true);
          this.spawnBurst(c.x, bobY, 16, '#f97316', 220);
        } else {
          this.runGoldCoins += 1;
          dragonAudio.playCoinChime(false);
          this.spawnBurst(c.x, bobY, 10, '#facc15', 165);
        }
        this.pushHud(false);
      }
    }

    // Check abyss fall
    if (this.py > this.levelData.groundY + 135) {
      this.handleFatalHit('Swallowed by the Himalayan Magma Abyss');
      return;
    }

    // Update & collide hazards
    for (const h of this.levelData.hazards) {
      if (h.kind === 'boulder') {
        const distAhead = h.x - this.px;
        if (!h.triggered && distAhead < 340 && distAhead > -80) {
          h.triggered = true;
          h.vy = 110;
        }
        if (h.triggered) {
          h.vy += 1260 * dt;
          h.y += h.vy * dt;
          if (h.y + h.h > this.levelData.groundY + 4 && h.y < this.levelData.groundY + 20) {
            if (h.vy > 360) {
              dragonAudio.playStoneCollapse();
              this.shakeIntensity = Math.max(this.shakeIntensity, 7);
              this.spawnBurst(h.x + h.w * 0.5, this.levelData.groundY, 14, '#78716c', 200);
            }
          }
        }
      }

      const cycleIdx = Math.floor((this.worldTime + h.phase) / h.period);

      // Compute exact hazard hurt box
      let hit = false;
      let nearMiss = false;
      let reason = 'Struck by a Temple Trap';

      if (h.kind === 'firewall') {
        // Phase straight through fire walls in Shadow Realm!
        if (this.realm !== 'shadow') {
          hit = this.boxesOverlap(pLeft, pTop, pRight, pBottom, h.x + 5, h.y + 8, h.x + h.w - 5, h.y + h.h);
          nearMiss = !hit && Math.abs(this.px - (h.x + h.w * 0.5)) < 48 && pBottom > h.y;
          reason = 'Incinerated by the Sacred Fire Wall';
        }
      } else if (h.kind === 'guillotine') {
        const swingAngle = Math.sin((this.worldTime * Math.PI * 2) / h.period + h.phase) * 0.92;
        if (Math.abs(swingAngle) < 0.14 && cycleIdx !== h.soundedCycle && Math.abs(h.x - this.px) < 340) {
          h.soundedCycle = cycleIdx;
          dragonAudio.playBladeWhoosh();
        }
        const bx = h.x + Math.sin(swingAngle) * h.h;
        const by = h.y + Math.cos(swingAngle) * h.h;
        hit = this.circleHitsBox(bx, by, 26, pLeft, pTop, pRight, pBottom);
        nearMiss = !hit && this.circleHitsBox(bx, by, 54, pLeft, pTop, pRight, pBottom);
        reason = 'Sliced by the Swinging Guillotine Blade';
      } else if (h.kind === 'saw') {
        const slideOffset = Math.sin((this.worldTime * Math.PI * 2) / h.period + h.phase) * 46;
        const sx = h.x + slideOffset;
        const sy = h.y;
        hit = this.circleHitsBox(sx, sy, 23, pLeft, pTop, pRight, pBottom);
        nearMiss = !hit && this.circleHitsBox(sx, sy, 50, pLeft, pTop, pRight, pBottom);
        reason = 'Caught in a Spinning Steel Saw';
      } else if (h.kind === 'dragon') {
        const tNorm = ((this.worldTime + h.phase) % h.period) / h.period;
        const breathing = tNorm > 0.35 && tNorm < 0.78;
        if (breathing && cycleIdx !== h.soundedCycle && Math.abs(h.x - this.px) < 420) {
          h.soundedCycle = cycleIdx;
          dragonAudio.playFireBlast();
        }
        if (breathing && this.realm !== 'shadow') {
          hit = this.boxesOverlap(pLeft, pTop, pRight, pBottom, h.x - h.w + 18, h.y + 8, h.x - 10, h.y + h.h - 4);
          nearMiss = !hit && this.boxesOverlap(pLeft, pTop, pRight, pBottom, h.x - h.w, h.y - 18, h.x, h.y + h.h + 22);
          reason = 'Burned by the Stone Dragon Flame';
        }
      } else if (h.kind === 'boulder') {
        const cx = h.x + h.w * 0.5;
        const cy = h.y + h.h * 0.5;
        hit = this.circleHitsBox(cx, cy, h.w * 0.43, pLeft, pTop, pRight, pBottom);
        nearMiss = !hit && this.circleHitsBox(cx, cy, h.w * 0.85, pLeft, pTop, pRight, pBottom);
        reason = 'Crushed by a Falling Himalayan Boulder';
      }

      if (hit && this.invulnTimer <= 0) {
        if (this.shieldReady) {
          this.shieldReady = false;
          this.invulnTimer = 1.15;
          this.shakeIntensity = 12;
          dragonAudio.playShadowShift(false);
          this.spawnBurst(this.px, this.py - 36, 26, '#22d3ee', 320);
          this.pushHud(true);
        } else {
          this.handleFatalHit(reason);
          return;
        }
      } else if (nearMiss && this.nearMissCooldown <= 0) {
        this.nearMissCooldown = 1.6;
        this.nearMissCount += 1;
        this.slowMoTimer = 0.36;
        dragonAudio.playHeartbeat();
        this.shakeIntensity = Math.max(this.shakeIntensity, 4);
      }
    }

    // Check Goal Shrine reached
    if (this.px >= this.levelData.goalX - 18) {
      this.phase = 'victory';
      dragonAudio.playVictoryGong();
      this.spawnBurst(this.px, this.py - 50, 42, '#facc15', 340);
      this.onLevelWin(this.levelData.level, this.runGoldCoins, this.runCursedCoins);
      this.pushHud(true);
      return;
    }

    // Smooth camera follow
    const lead = Math.min(280, this.width * 0.25);
    const targetCam = this.px - lead;
    this.cameraX += (targetCam - this.cameraX) * Math.min(1, rawDt * 10);

    // Push HUD smoothly ~12Hz
    if (this.worldTime - this.lastHudPush > 0.08) {
      this.pushHud(false);
    }
  }

  private handleFatalHit(reason: string): void {
    this.deathReason = reason;
    this.phase = 'gameover';
    this.shakeIntensity = 16;
    dragonAudio.playDefeat();
    this.spawnBurst(this.px, this.py - 32, 34, '#ef4444', 320);
    this.onLevelFail(this.levelData.level, this.runGoldCoins, this.runCursedCoins, reason);
    this.pushHud(true);
  }

  private updateCloth(dt: number): void {
    if (this.clothNodes.length === 0) return;
    const anchorX = this.px - 6;
    const anchorY = this.py - (this.isSliding ? 26 : 54);
    this.clothNodes[0].x = anchorX;
    this.clothNodes[0].y = anchorY;

    for (let i = 1; i < this.clothNodes.length; i++) {
      const prev = this.clothNodes[i - 1];
      const curr = this.clothNodes[i];
      const windWave = Math.sin(this.worldTime * 11 + i * 0.9) * 14;
      const targetX = prev.x - 10;
      const targetY = prev.y + 1.5 + windWave * dt * 1.8;
      curr.x += (targetX - curr.x) * Math.min(1, dt * 16);
      curr.y += (targetY - curr.y) * Math.min(1, dt * 12);
    }
  }

  private updateWeather(dt: number): void {
    const w = this.levelData.weather;
    if (w === 'rain') {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningAlpha = 0.65;
        this.lightningCooldown = 4.2 + Math.random() * 5.2;
      }
    }
    if (this.lightningAlpha > 0) {
      this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 2.4);
    }

    for (const p of this.weatherParticles) {
      const mult = w === 'rain' ? 1.7 : w === 'blizzard' ? 0.8 : 0.25;
      p.y += p.speed * mult * dt;
      p.x += p.drift * (w === 'blizzard' ? 2.4 : 1) * dt;
      if (p.y > this.height + 20) {
        p.y = -20;
        p.x = Math.random() * (this.width + 200);
      }
      if (p.x < -40) p.x = this.width + 40;
    }
  }

  private boxesOverlap(
    ax1: number,
    ay1: number,
    ax2: number,
    ay2: number,
    bx1: number,
    by1: number,
    bx2: number,
    by2: number
  ): boolean {
    return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
  }

  private circleHitsBox(
    cx: number,
    cy: number,
    r: number,
    bx1: number,
    by1: number,
    bx2: number,
    by2: number
  ): boolean {
    const nearestX = Math.max(bx1, Math.min(cx, bx2));
    const nearestY = Math.max(by1, Math.min(cy, by2));
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    return dx * dx + dy * dy <= r * r;
  }

  private pushHud(force: boolean): void {
    if (!force && this.worldTime - this.lastHudPush < 0.08) return;
    this.lastHudPush = this.worldTime;
    const progress = Math.max(0, Math.min(1, this.px / Math.max(1, this.levelData.goalX)));
    this.onHudUpdate({
      phase: this.phase,
      level: this.levelData.level,
      tier: this.levelData.tier,
      weather: this.levelData.weather,
      realm: this.realm,
      progress,
      runGoldCoins: this.runGoldCoins,
      runCursedCoins: this.runCursedCoins,
      runScore: Math.floor(this.px * 0.5 + this.runGoldCoins * 100 + this.runCursedCoins * 250 + this.nearMissCount * 150),
      targetGoldCoins: this.levelData.targetGoldCoins,
      shieldReady: this.shieldReady,
      shiftCooldownRatio: Math.max(0, Math.min(1, this.shiftCooldown / this.shiftMaxCooldown)),
      slowMoActive: this.slowMoTimer > 0,
      characterId: this.characterId,
      deathReason: this.deathReason,
      nearMissCount: this.nearMissCount,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const rb = this.realmBlend;

    // Camera shake offset
    const sx = (Math.random() - 0.5) * this.shakeIntensity * 1.4;
    const sy = (Math.random() - 0.5) * this.shakeIntensity * 1.2;

    // Scale world vertically so ground sits comfortably above mobile touch buttons
    const scaleY = Math.max(0.66, Math.min(1.16, h / 660));
    const groundScreenOffset = h * 0.78 - this.levelData.groundY * scaleY;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // 1. Sky Gradient — Golden Temple Dusk <-> Dark Shadow Eclipse
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, this.lerpHex('#1c1410', '#060312', rb));
    sky.addColorStop(0.45, this.lerpHex('#4f2e17', '#130b2d', rb));
    sky.addColorStop(0.78, this.lerpHex('#b45309', '#221038', rb));
    sky.addColorStop(1, this.lerpHex('#271207', '#05020a', rb));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Lightning flash overlay during rainstorms
    if (this.lightningAlpha > 0.01) {
      ctx.fillStyle = `rgba(224,242,254,${this.lightningAlpha * 0.45})`;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Giant Sun / Blood Eclipse Orb
    const orbX = w * 0.74;
    const orbY = h * 0.24;
    const orbR = Math.min(w, h) * 0.14;
    const halo = ctx.createRadialGradient(orbX, orbY, orbR * 0.2, orbX, orbY, orbR * 2.7);
    if (rb < 0.5) {
      halo.addColorStop(0, 'rgba(253,224,71,0.92)');
      halo.addColorStop(0.38, 'rgba(245,158,11,0.42)');
      halo.addColorStop(1, 'rgba(245,158,11,0)');
    } else {
      halo.addColorStop(0, 'rgba(192,132,252,0.85)');
      halo.addColorStop(0.4, 'rgba(220,38,38,0.32)');
      halo.addColorStop(1, 'rgba(88,28,135,0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rb < 0.5 ? '#fef08a' : '#11061e';
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 0.62, 0, Math.PI * 2);
    ctx.fill();
    if (rb >= 0.4) {
      ctx.strokeStyle = `rgba(216,180,254,${rb * 0.9})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 3. Parallax Himalayan Peaks & Ancient Pagoda Silhouettes
    this.drawMountainLayer(ctx, w, h, 0.12, 0.62, this.lerpHex('#2f1c12', '#0d0920', rb), 140, 1);
    this.drawMountainLayer(ctx, w, h, 0.24, 0.72, this.lerpHex('#1f120b', '#090616', rb), 95, 2);
    this.drawPagodaSilhouettes(ctx, w, h, rb);

    // 4. World Camera Transform
    ctx.save();
    ctx.translate(sx - this.cameraX * scaleY, sy + groundScreenOffset);
    ctx.scale(scaleY, scaleY);

    // Volumetric Mist Band beneath the platforms
    const fogGrad = ctx.createLinearGradient(0, this.levelData.groundY - 40, 0, this.levelData.groundY + 240);
    fogGrad.addColorStop(0, 'rgba(255,255,255,0)');
    fogGrad.addColorStop(0.65, rb > 0.5 ? 'rgba(88,28,135,0.34)' : 'rgba(251,191,36,0.2)');
    fogGrad.addColorStop(1, rb > 0.5 ? 'rgba(7,3,18,0.88)' : 'rgba(20,10,4,0.82)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(this.cameraX - 200, this.levelData.groundY - 40, w / scaleY + 400, 280);

    // Draw platforms
    for (const p of this.levelData.platforms) {
      this.drawPlatform(ctx, p, rb);
    }

    // Draw Golden Dragon Shrine Finish Gate
    this.drawGoalShrine(ctx, this.levelData.goalX, this.levelData.goalY, rb);

    // Draw hazards
    for (const hz of this.levelData.hazards) {
      this.drawHazard(ctx, hz, rb);
    }

    // Draw coins
    for (const c of this.levelData.coins) {
      if (!c.collected) this.drawCoin(ctx, c, rb);
    }

    // Draw afterimages
    const char = DRAGON_CHARACTERS[this.characterId];
    for (const ai of this.afterImages) {
      ctx.save();
      ctx.globalAlpha = ai.alpha * 0.45;
      this.drawCharacterSilhouette(ctx, ai.x, ai.y, ai.sliding, ai.color);
      ctx.restore();
    }

    // Draw Lifelike Articulated Human Warrior
    this.drawRealisticWarrior(ctx, char);

    // Draw Particles
    for (const pt of this.particles) {
      const a = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 5. Dynamic Weather Overlay (Mist / Rain / Blizzard)
    this.drawWeatherOverlay(ctx, w, h);

    // 6. Subtle Matrix Slow-Mo Vignette on Close Calls
    if (this.slowMoTimer > 0) {
      const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.65);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(56,189,248,0.28)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // 7. Realm Shift Edge Vignette
    if (rb > 0.1) {
      const svig = ctx.createRadialGradient(w / 2, h / 2, h * 0.34, w / 2, h / 2, w * 0.72);
      svig.addColorStop(0, 'rgba(0,0,0,0)');
      svig.addColorStop(1, `rgba(88,28,135,${rb * 0.35})`);
      ctx.fillStyle = svig;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  private drawMountainLayer(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    parallax: number,
    baseRatio: number,
    fill: string,
    amp: number,
    seed: number
  ): void {
    const offset = (this.cameraX * parallax) % 480;
    const baseY = h * baseRatio;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-40, h);
    for (let x = -480; x <= w + 480; x += 120) {
      const worldX = x + offset;
      const peak = Math.sin(worldX * 0.0065 + seed) * amp + Math.cos(worldX * 0.013 - seed) * amp * 0.4;
      ctx.lineTo(x, baseY - Math.abs(peak));
    }
    ctx.lineTo(w + 480, h);
    ctx.closePath();
    ctx.fill();
  }

  private drawPagodaSilhouettes(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    rb: number
  ): void {
    const spacing = 520;
    const offset = (this.cameraX * 0.28) % spacing;
    ctx.fillStyle = this.lerpHex('#1a0f0a', '#070414', rb);
    for (let x = -spacing; x < w + spacing; x += spacing) {
      const px = x - offset + 220;
      const baseY = h * 0.72;
      // 3-tier pagoda roof silhouette
      for (let tier = 0; tier < 3; tier++) {
        const ty = baseY - tier * 30;
        const tw = 68 - tier * 14;
        ctx.beginPath();
        ctx.moveTo(px - tw, ty);
        ctx.quadraticCurveTo(px, ty - 16, px + tw, ty);
        ctx.lineTo(px + tw * 0.72, ty + 8);
        ctx.lineTo(px - tw * 0.72, ty + 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(px - tw * 0.46, ty + 8, tw * 0.92, 22);
      }
      // Subtle glowing temple lantern dot
      ctx.fillStyle = rb > 0.5 ? 'rgba(192,132,252,0.55)' : 'rgba(251,191,36,0.68)';
      ctx.beginPath();
      ctx.arc(px, baseY - 12, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.lerpHex('#1a0f0a', '#070414', rb);
    }
  }

  private drawPlatform(ctx: CanvasRenderingContext2D, p: PlatformDef, rb: number): void {
    if (p.fallen) return;

    if (p.kind === 'shadow') {
      const alpha = this.realm === 'shadow' ? 0.92 : 0.14;
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      g.addColorStop(0, '#c084fc');
      g.addColorStop(0.5, '#6b21a8');
      g.addColorStop(1, '#3b0764');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(233,213,255,0.85)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      return;
    }

    const shakeY = p.collapseTimer >= 0 ? Math.sin(this.worldTime * 68) * 3.5 : 0;
    const py = p.y + shakeY;

    const grad = ctx.createLinearGradient(p.x, py, p.x, py + p.h);
    if (p.kind === 'collapse') {
      grad.addColorStop(0, p.collapseTimer >= 0 ? '#fca5a5' : '#cbd5e1');
      grad.addColorStop(0.35, '#475569');
      grad.addColorStop(1, '#1e293b');
    } else {
      grad.addColorStop(0, this.lerpHex('#b45309', '#312e81', rb));
      grad.addColorStop(0.1, this.lerpHex('#44403c', '#1e1b4b', rb));
      grad.addColorStop(1, '#0c0a09');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(p.x, py, p.w, p.h, 5);
    ctx.fill();

    // Carved gold/obsidian top trim line
    ctx.fillStyle =
      p.kind === 'collapse'
        ? p.collapseTimer >= 0
          ? '#ef4444'
          : '#94a3b8'
        : this.lerpHex('#facc15', '#a855f7', rb);
    ctx.fillRect(p.x + 2, py, p.w - 4, 4);

    // Subtle stone masonry seams
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let sx = p.x + 48; sx < p.x + p.w; sx += 56) {
      ctx.beginPath();
      ctx.moveTo(sx, py + 4);
      ctx.lineTo(sx, py + Math.min(p.h, 54));
      ctx.stroke();
    }
  }

  private drawGoalShrine(ctx: CanvasRenderingContext2D, x: number, y: number, rb: number): void {
    ctx.save();
    // Glowing golden Torii / Dragon Shrine Portal
    const glow = ctx.createRadialGradient(x, y - 90, 12, x, y - 90, 140);
    glow.addColorStop(0, 'rgba(253,224,71,0.92)');
    glow.addColorStop(0.45, 'rgba(245,158,11,0.4)');
    glow.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 90, 140, 0, Math.PI * 2);
    ctx.fill();

    // Twin lacquered pillars
    ctx.fillStyle = rb > 0.5 ? '#581c87' : '#991b1b';
    ctx.fillRect(x - 54, y - 165, 16, 165);
    ctx.fillRect(x + 38, y - 165, 16, 165);

    // Gold curved roof beam
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(x - 86, y - 162);
    ctx.quadraticCurveTo(x, y - 196, x + 86, y - 162);
    ctx.lineTo(x + 76, y - 148);
    ctx.quadraticCurveTo(x, y - 174, x - 76, y - 148);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(254,240,138,0.28)';
    ctx.fillRect(x - 38, y - 148, 76, 148);
    ctx.restore();
  }

  private drawHazard(ctx: CanvasRenderingContext2D, h: HazardDef, rb: number): void {
    ctx.save();

    if (h.kind === 'magma') {
      const lava = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
      lava.addColorStop(0, '#fb923c');
      lava.addColorStop(0.25, '#dc2626');
      lava.addColorStop(1, '#450a0a');
      ctx.fillStyle = lava;
      ctx.fillRect(h.x, h.y, h.w, h.h);
      // Bubbling glow crests
      ctx.fillStyle = 'rgba(254,240,138,0.75)';
      for (let lx = h.x + 16; lx < h.x + h.w - 10; lx += 28) {
        const by = h.y + Math.sin(this.worldTime * 5 + lx * 0.1) * 4;
        ctx.beginPath();
        ctx.arc(lx, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (h.kind === 'firewall') {
      const phased = this.realm === 'shadow';
      ctx.globalAlpha = phased ? 0.24 : 0.96;
      const fgrad = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
      fgrad.addColorStop(0, phased ? '#c084fc' : '#fef08a');
      fgrad.addColorStop(0.5, phased ? '#7e22ce' : '#f97316');
      fgrad.addColorStop(1, phased ? '#3b0764' : '#991b1b');
      ctx.fillStyle = fgrad;
      ctx.beginPath();
      ctx.roundRect(h.x, h.y, h.w, h.h, 14);
      ctx.fill();
      // Flickering flame tongues
      for (let i = 0; i < 4; i++) {
        const ty = h.y + i * 28 + Math.sin(this.worldTime * 16 + i) * 7;
        ctx.fillStyle = phased ? 'rgba(233,213,255,0.4)' : 'rgba(254,249,195,0.85)';
        ctx.beginPath();
        ctx.arc(h.x + h.w * 0.5, ty + 14, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (h.kind === 'guillotine') {
      const angle = Math.sin((this.worldTime * Math.PI * 2) / h.period + h.phase) * 0.92;
      const bx = h.x + Math.sin(angle) * h.h;
      const by = h.y + Math.cos(angle) * h.h;
      // Chain / iron arm
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.lineTo(bx, by);
      ctx.stroke();

      // Forged crescent steel guillotine blade
      ctx.translate(bx, by);
      ctx.rotate(-angle);
      const bgrad = ctx.createLinearGradient(-32, -16, 32, 22);
      bgrad.addColorStop(0, '#f8fafc');
      bgrad.addColorStop(0.55, '#64748b');
      bgrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = bgrad;
      ctx.beginPath();
      ctx.moveTo(-36, -6);
      ctx.quadraticCurveTo(0, 38, 36, -6);
      ctx.quadraticCurveTo(0, 10, -36, -6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (h.kind === 'saw') {
      const slideOffset = Math.sin((this.worldTime * Math.PI * 2) / h.period + h.phase) * 46;
      const sx = h.x + slideOffset;
      const sy = h.y;
      ctx.translate(sx, sy);
      ctx.rotate(this.worldTime * 11);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      const teeth = 12;
      for (let i = 0; i < teeth * 2; i++) {
        const r = i % 2 === 0 ? 28 : 19;
        const a = (i / (teeth * 2)) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (h.kind === 'dragon') {
      const tNorm = ((this.worldTime + h.phase) % h.period) / h.period;
      const breathing = tNorm > 0.35 && tNorm < 0.78;
      // Stone dragon head statue
      ctx.fillStyle = rb > 0.5 ? '#312e81' : '#57534e';
      ctx.beginPath();
      ctx.roundRect(h.x - 10, h.y, 44, 44, 10);
      ctx.fill();
      ctx.fillStyle = breathing ? '#ef4444' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(h.x + 2, h.y + 15, 4, 0, Math.PI * 2);
      ctx.fill();

      if (breathing) {
        ctx.globalAlpha = this.realm === 'shadow' ? 0.25 : 0.92;
        const fg = ctx.createLinearGradient(h.x - 10, h.y, h.x - h.w, h.y);
        fg.addColorStop(0, '#fef08a');
        fg.addColorStop(0.5, '#f97316');
        fg.addColorStop(1, 'rgba(220,38,38,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(h.x - 8, h.y + 14);
        ctx.lineTo(h.x - h.w, h.y + 2);
        ctx.lineTo(h.x - h.w, h.y + h.h);
        ctx.lineTo(h.x - 8, h.y + 32);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (h.kind === 'boulder') {
      // Ground shadow telegraph before impact
      if (h.triggered || h.x - this.px < 360) {
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(h.x + h.w * 0.5, this.levelData.groundY + 2, 26, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const r = h.w * 0.48;
      const cx = h.x + h.w * 0.5;
      const cy = h.y + h.h * 0.5;
      const bg = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, r);
      bg.addColorStop(0, '#a8a29e');
      bg.addColorStop(0.6, '#44403c');
      bg.addColorStop(1, '#1c1917');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78716c';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawCoin(ctx: CanvasRenderingContext2D, c: CoinDef, rb: number): void {
    const isCursed = c.kind === 'cursed';
    if (isCursed && rb < 0.25) return;

    const bobY = c.y + Math.sin(this.worldTime * 4.2 + c.bobOffset) * 5;
    const spinScale = Math.max(0.28, Math.abs(Math.cos(this.worldTime * 3.8 + c.bobOffset)));

    ctx.save();
    ctx.translate(c.x, bobY);

    // Subtle coin glow halo
    const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
    if (isCursed) {
      g.addColorStop(0, 'rgba(249,115,22,0.82)');
      g.addColorStop(1, 'rgba(249,115,22,0)');
    } else {
      g.addColorStop(0, 'rgba(253,224,71,0.68)');
      g.addColorStop(1, 'rgba(253,224,71,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    // Metallic spinning Oriental Yuan coin (square center hole!)
    ctx.scale(spinScale, 1);
    ctx.fillStyle = isCursed ? '#f97316' : '#facc15';
    ctx.strokeStyle = isCursed ? '#fef08a' : '#fef9c3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Authentic square cutout in center
    ctx.fillStyle = isCursed ? '#3b0764' : '#451a03';
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.restore();
  }

  private drawCharacterSilhouette(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    sliding: boolean,
    color: string
  ): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - 14, y - (sliding ? 34 : 66), 28, sliding ? 34 : 66, 12);
    ctx.fill();
  }

  private drawRealisticWarrior(ctx: CanvasRenderingContext2D, char: DragonCharacterProfile): void {
    const x = this.px;
    const y = this.py;
    const stride = this.grounded ? Math.sin(this.worldTime * 15) : 0.75;
    const lean = this.isSliding ? -0.95 : this.grounded ? 0.2 : 0.08;

    ctx.save();

    // Grounded contact shadow
    if (this.grounded) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(x, y + 3, this.isSliding ? 26 : 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden Aura (Monk) or Energy Shield Pulse (Cyber-Dragon)
    if (this.shieldReady) {
      ctx.strokeStyle = `rgba(34,211,238,${0.5 + Math.sin(this.worldTime * 7) * 0.25})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(x, y - 36, 40, 0, Math.PI * 2);
      ctx.stroke();
    } else if (char.id === 'monk') {
      const aura = ctx.createRadialGradient(x, y - 36, 8, x, y - 36, 46);
      aura.addColorStop(0, 'rgba(251,191,36,0.28)');
      aura.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x, y - 36, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flowing Cloth Scarf / Cape / Robe physics chain
    if (this.clothNodes.length > 1) {
      ctx.strokeStyle = char.capeColor;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < this.clothNodes.length - 1; i++) {
        ctx.lineWidth = Math.max(2.5, 11 - i * 1.25);
        ctx.beginPath();
        ctx.moveTo(this.clothNodes[i].x, this.clothNodes[i].y);
        ctx.lineTo(this.clothNodes[i + 1].x, this.clothNodes[i + 1].y);
        ctx.stroke();
      }
    }

    // Articulated Human Proportions (Skeletal limbs + smooth shaded torso/head)
    ctx.translate(x, y - (this.isSliding ? 20 : 34));
    ctx.rotate(lean);

    // Back leg
    ctx.strokeStyle = char.secondaryColor;
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.lineTo(-stride * 13, 18);
    ctx.lineTo(-stride * 19 - 4, 31);
    ctx.stroke();

    // Back arm
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(stride * 12, -1);
    ctx.lineTo(stride * 18, 8);
    ctx.stroke();

    // Shaded Armored Torso / Robe
    const torsoGrad = ctx.createLinearGradient(-10, -20, 12, 10);
    torsoGrad.addColorStop(0, char.primaryColor);
    torsoGrad.addColorStop(1, char.secondaryColor);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.roundRect(-10, -20, 20, 30, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = char.primaryColor;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(2, 4);
    ctx.lineTo(stride * 15, 18);
    ctx.lineTo(stride * 19, 31);
    ctx.stroke();

    // Front arm
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(2, -14);
    ctx.lineTo(-stride * 13, 0);
    ctx.lineTo(-stride * 7 + 10, 6);
    ctx.stroke();

    // Realistic Head / Helmet / Hood
    ctx.fillStyle = char.id === 'monk' ? '#d9a074' : char.primaryColor;
    ctx.beginPath();
    ctx.arc(2, -29, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Visor / Eyes rim gleam
    ctx.fillStyle = char.glowColor;
    ctx.beginPath();
    ctx.roundRect(4, -32, 7.5, 3.2, 2);
    ctx.fill();

    ctx.restore();
  }

  private drawWeatherOverlay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const mode = this.levelData.weather;
    if (mode === 'rain') {
      ctx.strokeStyle = 'rgba(186,230,253,0.42)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (const p of this.weatherParticles) {
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 5, p.y + p.len);
      }
      ctx.stroke();
    } else if (mode === 'blizzard') {
      ctx.fillStyle = 'rgba(241,245,249,0.72)';
      for (const p of this.weatherParticles) {
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8 + (p.len % 2.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // Eerie Himalayan Mist drifting ribbons
      ctx.fillStyle = 'rgba(226,232,240,0.06)';
      for (let i = 0; i < 4; i++) {
        const mx = ((this.worldTime * 28 * (i + 1) + i * 310) % (w + 460)) - 230;
        ctx.beginPath();
        ctx.ellipse(mx, h * (0.48 + i * 0.12), 230, 48, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private lerpHex(hexA: string, hexB: string, t: number): string {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const ar = (a >> 16) & 255;
    const ag = (a >> 8) & 255;
    const ab = a & 255;
    const br = (b >> 16) & 255;
    const bg = (b >> 8) & 255;
    const bb = b & 255;
    const rr = Math.round(ar + (br - ar) * t);
    const rg = Math.round(ag + (bg - ag) * t);
    const rb = Math.round(ab + (bb - ab) * t);
    return `rgb(${rr},${rg},${rb})`;
  }
}
