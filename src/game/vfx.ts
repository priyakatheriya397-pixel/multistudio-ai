import * as THREE from 'three';

interface Spark {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface RingWave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface DustPuff {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface SlashArc {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  spinSpeed: number;
}

const _tmpVec = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();

export class VfxPool {
  private group = new THREE.Group();
  private sparks: Spark[] = [];
  private rings: RingWave[] = [];
  private dusts: DustPuff[] = [];
  private arcs: SlashArc[] = [];
  private sparkGeo: THREE.BoxGeometry;
  private ringGeo: THREE.RingGeometry;
  private dustGeo: THREE.IcosahedronGeometry;
  private arcGeo: THREE.RingGeometry;

  constructor(scene: THREE.Scene) {
    this.group.name = 'vfx_pool';
    scene.add(this.group);

    this.sparkGeo = new THREE.BoxGeometry(0.032, 0.032, 0.24);
    this.ringGeo = new THREE.RingGeometry(0.76, 1.0, 32);
    this.dustGeo = new THREE.IcosahedronGeometry(0.16, 0);
    // Curved ribbon sector for punch/kick trails
    this.arcGeo = new THREE.RingGeometry(0.68, 1.12, 18, 1, -Math.PI * 0.42, Math.PI * 0.84);

    // Pre-allocate sparks
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd08a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.sparks.push({ mesh, mat, vel: new THREE.Vector3(), life: 0, maxLife: 0.3, baseScale: 1 });
    }

    // Pre-allocate shockwave rings
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffe29c,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.rings.push({ mesh, mat, life: 0, maxLife: 0.35, startScale: 0.2, endScale: 2.2 });
    }

    // Pre-allocate dust puffs
    for (let i = 0; i < 32; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xcabaa2,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.dustGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.dusts.push({
        mesh,
        mat,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.45,
        startScale: 0.5,
        endScale: 2.1,
      });
    }

    // Pre-allocate slash arcs
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffb86b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.arcGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.arcs.push({ mesh, mat, life: 0, maxLife: 0.18, spinSpeed: 8 });
    }
  }

  public spawnHitSparks(pos: THREE.Vector3, count: number, colorHex: number, speed = 7.5, scale = 1.0) {
    let spawned = 0;
    for (let i = 0; i < this.sparks.length && spawned < count; i++) {
      const s = this.sparks[i];
      if (s.life > 0) continue;
      s.life = 0.22 + Math.random() * 0.22;
      s.maxLife = s.life;
      s.baseScale = scale * (0.7 + Math.random() * 0.7);
      s.mat.color.setHex(colorHex);
      s.mat.opacity = 1;
      s.mesh.position.copy(pos);
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI * 0.8;
      const spd = speed * (0.45 + Math.random() * 0.75);
      s.vel.set(
        Math.cos(theta) * Math.cos(phi) * spd,
        Math.sin(phi) * spd + 1.8,
        Math.sin(theta) * Math.cos(phi) * spd
      );
      _tmpVec.copy(s.vel).normalize();
      _quat.setFromUnitVectors(_up, _tmpVec);
      s.mesh.quaternion.copy(_quat);
      s.mesh.rotateX(Math.PI / 2);
      s.mesh.scale.set(s.baseScale, s.baseScale, s.baseScale);
      s.mesh.visible = true;
      spawned++;
    }
  }

  public spawnRing(
    pos: THREE.Vector3,
    colorHex: number,
    startScale: number,
    endScale: number,
    duration = 0.28,
    flat = false,
    facingNormal?: THREE.Vector3
  ) {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (r.life > 0) continue;
      r.life = duration;
      r.maxLife = duration;
      r.startScale = startScale;
      r.endScale = endScale;
      r.mat.color.setHex(colorHex);
      r.mat.opacity = 0.92;
      r.mesh.position.copy(pos);
      if (flat) {
        r.mesh.rotation.set(-Math.PI / 2, 0, 0);
      } else if (facingNormal) {
        _tmpVec.copy(pos).add(facingNormal);
        r.mesh.lookAt(_tmpVec);
      } else {
        r.mesh.rotation.set(0, 0, 0);
      }
      r.mesh.scale.setScalar(startScale);
      r.mesh.visible = true;
      return;
    }
  }

  public spawnDust(pos: THREE.Vector3, count: number, spread = 2.0, scale = 1.0) {
    let spawned = 0;
    for (let i = 0; i < this.dusts.length && spawned < count; i++) {
      const d = this.dusts[i];
      if (d.life > 0) continue;
      d.life = 0.34 + Math.random() * 0.28;
      d.maxLife = d.life;
      d.startScale = (0.45 + Math.random() * 0.35) * scale;
      d.endScale = (1.6 + Math.random() * 0.9) * scale;
      d.mat.opacity = 0.42;
      const a = Math.random() * Math.PI * 2;
      const rad = Math.random() * 0.22;
      d.mesh.position.set(pos.x + Math.cos(a) * rad, pos.y + 0.08, pos.z + Math.sin(a) * rad);
      d.vel.set(Math.cos(a) * spread * (0.4 + Math.random() * 0.6), 0.7 + Math.random() * 0.9, Math.sin(a) * spread * (0.4 + Math.random() * 0.6));
      d.mesh.scale.setScalar(d.startScale);
      d.mesh.visible = true;
      spawned++;
    }
  }

  public spawnSlashArc(
    origin: THREE.Vector3,
    yaw: number,
    heightY: number,
    colorHex: number,
    tilt: number,
    radius = 1.25,
    duration = 0.16,
    spinSpeed = 9.0
  ) {
    for (let i = 0; i < this.arcs.length; i++) {
      const a = this.arcs[i];
      if (a.life > 0) continue;
      a.life = duration;
      a.maxLife = duration;
      a.spinSpeed = spinSpeed;
      a.mat.color.setHex(colorHex);
      a.mat.opacity = 0.85;
      a.mesh.position.set(origin.x, origin.y + heightY, origin.z);
      // Orient arc in fighter's forward hemisphere
      a.mesh.rotation.set(Math.PI / 2 + tilt, 0, 0);
      a.mesh.rotateOnWorldAxis(_up, yaw - Math.PI / 2);
      a.mesh.scale.setScalar(radius);
      a.mesh.visible = true;
      return;
    }
  }

  public update(dt: number, camPos: THREE.Vector3) {
    // Sparks
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.visible = false;
        continue;
      }
      const t = s.life / s.maxLife;
      s.vel.y -= 14 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mat.opacity = t;
      s.mesh.scale.set(s.baseScale * t, s.baseScale * t, s.baseScale * (0.6 + t * 1.4));
    }

    // Rings
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (r.life <= 0) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.mesh.visible = false;
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      const ease = 1 - Math.pow(1 - progress, 3);
      r.mesh.scale.setScalar(r.startScale + (r.endScale - r.startScale) * ease);
      r.mat.opacity = (1 - progress) * 0.88;
      if (r.mesh.rotation.x === 0) {
        // Billboard slightly if not flat? Skip to keep crisp directional ring.
      }
    }

    // Dust
    for (let i = 0; i < this.dusts.length; i++) {
      const d = this.dusts[i];
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.mesh.visible = false;
        continue;
      }
      const p = 1 - d.life / d.maxLife;
      d.vel.multiplyScalar(Math.max(0, 1 - dt * 3.5));
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.scale.setScalar(d.startScale + (d.endScale - d.startScale) * p);
      d.mat.opacity = (1 - p) * 0.36;
      d.mesh.lookAt(camPos);
    }

    // Slash arcs
    for (let i = 0; i < this.arcs.length; i++) {
      const a = this.arcs[i];
      if (a.life <= 0) continue;
      a.life -= dt;
      if (a.life <= 0) {
        a.mesh.visible = false;
        continue;
      }
      const t = a.life / a.maxLife;
      a.mat.opacity = t * 0.88;
      a.mesh.rotateZ(a.spinSpeed * dt);
    }
  }

  public clear() {
    for (const s of this.sparks) { s.life = 0; s.mesh.visible = false; }
    for (const r of this.rings) { r.life = 0; r.mesh.visible = false; }
    for (const d of this.dusts) { d.life = 0; d.mesh.visible = false; }
    for (const a of this.arcs) { a.life = 0; a.mesh.visible = false; }
  }

  public dispose() {
    this.sparkGeo.dispose();
    this.ringGeo.dispose();
    this.dustGeo.dispose();
    this.arcGeo.dispose();
    for (const s of this.sparks) s.mat.dispose();
    for (const r of this.rings) r.mat.dispose();
    for (const d of this.dusts) d.mat.dispose();
    for (const a of this.arcs) a.mat.dispose();
  }
}
