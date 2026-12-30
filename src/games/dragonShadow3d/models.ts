import * as THREE from 'three';
import { DRAGON_CHARACTERS, DragonCharacterId } from '../dragonShadow/types';
import { ProceduralTexturePack } from './textures';

export interface WarriorRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftThigh: THREE.Group;
  rightThigh: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  capeSegments: THREE.Group[];
  shieldRing: THREE.Mesh;
  auraLight: THREE.PointLight;
}

/**
 * Anatomically proportioned articulated 3D human warrior (NO boxes, NO circle heads!).
 * Sculpted via LatheGeometry profiles for cranium/jaw, armored torso, tapered limbs,
 * pauldrons, curved blade/staff, helmet/visor/hair braid, and chained flowing silk cape.
 */
export function createWarriorRig(characterId: DragonCharacterId): WarriorRig {
  const profile = DRAGON_CHARACTERS[characterId];
  const root = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    color: profile.primaryColor,
    metalness: characterId === 'cyber' ? 0.85 : characterId === 'ronin' ? 0.55 : 0.25,
    roughness: characterId === 'cyber' ? 0.22 : characterId === 'monk' ? 0.65 : 0.42,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: profile.secondaryColor,
    metalness: characterId === 'monk' ? 0.88 : 0.62,
    roughness: 0.26,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: characterId === 'monk' ? 0xd9a780 : 0xc69472,
    metalness: 0.02,
    roughness: 0.68,
  });

  const capeMat = new THREE.MeshStandardMaterial({
    color: profile.capeColor,
    roughness: 0.82,
    metalness: 0.05,
    side: THREE.DoubleSide,
    emissive: profile.glowColor,
    emissiveIntensity: 0.14,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: profile.glowColor,
    emissive: profile.glowColor,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.2,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x16161a,
    roughness: 0.52,
    metalness: 0.28,
  });

  // Helper: sculpted tapered limb segment using LatheGeometry (zero boxes!)
  const makeTaperedLimb = (
    topR: number,
    midR: number,
    botR: number,
    len: number,
    mat: THREE.Material
  ) => {
    const pts = [
      new THREE.Vector2(0.001, -len),
      new THREE.Vector2(botR, -len * 0.92),
      new THREE.Vector2(midR, -len * 0.45),
      new THREE.Vector2(topR, -len * 0.08),
      new THREE.Vector2(0.001, 0),
    ];
    const geo = new THREE.LatheGeometry(pts, 14);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Pelvis / Hips grounded via leg lengths (hip height ~1.04m)
  const hips = new THREE.Group();
  hips.position.y = 1.04;
  root.add(hips);

  const pelvisPts = [
    new THREE.Vector2(0.001, -0.14),
    new THREE.Vector2(0.16, -0.08),
    new THREE.Vector2(0.21, 0.05),
    new THREE.Vector2(0.18, 0.14),
    new THREE.Vector2(0.001, 0.14),
  ];
  const pelvis = new THREE.Mesh(new THREE.LatheGeometry(pelvisPts, 16), armorMat);
  pelvis.scale.set(1.12, 1, 0.78);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Armored sash / obi belt
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.042, 10, 22), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.12, 0.8, 1);
  belt.position.y = 0.08;
  hips.add(belt);

  // Sculpted Torso (broad shoulders, athletic tapered waist)
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  const chestPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.175, 0.04),
    new THREE.Vector2(0.21, 0.24),
    new THREE.Vector2(0.275, 0.44),
    new THREE.Vector2(0.24, 0.54),
    new THREE.Vector2(0.11, 0.59),
    new THREE.Vector2(0.001, 0.59),
  ];
  const chest = new THREE.Mesh(new THREE.LatheGeometry(chestPts, 18), armorMat);
  chest.scale.set(1.08, 1, 0.72);
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Glowing dorsal energy crest / warrior emblem on back (clearly visible in behind-the-back view!)
  const emblemShape = new THREE.Shape();
  emblemShape.moveTo(0, 0.14);
  emblemShape.lineTo(0.09, 0.02);
  emblemShape.lineTo(0, -0.14);
  emblemShape.lineTo(-0.09, 0.02);
  emblemShape.closePath();
  const emblemGeo = new THREE.ExtrudeGeometry(emblemShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const backCrest = new THREE.Mesh(emblemGeo, glowMat);
  backCrest.position.set(0, 0.34, 0.165);
  torso.add(backCrest);

  // Sculpted curved Samurai/Warrior shoulder pauldrons
  [-1, 1].forEach((side) => {
    const pauldronGeo = new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const pauldron = new THREE.Mesh(pauldronGeo, trimMat);
    pauldron.position.set(side * 0.285, 0.48, 0);
    pauldron.rotation.z = side * -0.52;
    pauldron.scale.set(1.05, 0.85, 1.15);
    pauldron.castShadow = true;
    torso.add(pauldron);
  });

  // Head with anatomically sculpted cranium + jaw (NOT a circle/sphere!)
  const head = new THREE.Group();
  head.position.y = 0.64;
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.12, 12), skinMat);
  neck.position.y = -0.02;
  head.add(neck);

  const headPts = [
    new THREE.Vector2(0.001, 0.0), // chin base
    new THREE.Vector2(0.062, 0.03), // jawline
    new THREE.Vector2(0.098, 0.11), // cheekbones
    new THREE.Vector2(0.106, 0.19), // temples
    new THREE.Vector2(0.096, 0.255), // crown curve
    new THREE.Vector2(0.048, 0.285), // skull top
    new THREE.Vector2(0.001, 0.292),
  ];
  const cranium = new THREE.Mesh(new THREE.LatheGeometry(headPts, 18), skinMat);
  cranium.scale.set(0.95, 1, 1.06);
  cranium.castShadow = true;
  head.add(cranium);

  // Distinct warrior headgear / hair silhouette per character
  if (characterId === 'ronin') {
    // Sleek woven bamboo kasa conical warrior hat
    const hatPts = [
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.24, 0.045),
      new THREE.Vector2(0.13, 0.11),
      new THREE.Vector2(0.03, 0.145),
      new THREE.Vector2(0.001, 0.15),
    ];
    const hat = new THREE.Mesh(
      new THREE.LatheGeometry(hatPts, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e1918, roughness: 0.78, metalness: 0.15, side: THREE.DoubleSide })
    );
    hat.position.y = 0.21;
    hat.castShadow = true;
    head.add(hat);

    // Crimson cloth wrap headband tails flying behind
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.018, 8, 20), capeMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.2;
    head.add(headband);
  } else if (characterId === 'cyber') {
    // Armored futuristic samurai helm + sweeping twin fins
    const helm = new THREE.Mesh(
      new THREE.LatheGeometry(headPts, 18),
      new THREE.MeshStandardMaterial({ color: 0x1c2536, metalness: 0.9, roughness: 0.18 })
    );
    helm.scale.set(1.06, 1.04, 1.15);
    head.add(helm);

    const visorBand = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.014, 8, 18, Math.PI * 0.9), glowMat);
    visorBand.rotation.x = Math.PI / 2;
    visorBand.rotation.z = -Math.PI * 0.95;
    visorBand.position.y = 0.175;
    head.add(visorBand);

    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.22, 6), glowMat);
      fin.position.set(side * 0.085, 0.31, -0.05);
      fin.rotation.z = side * -0.45;
      fin.rotation.x = -0.35;
      head.add(fin);
    });
  } else if (characterId === 'monk') {
    // Golden prayer bead necklace + topknot hair bun
    const beads = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.026, 8, 18), trimMat);
    beads.rotation.x = Math.PI / 2 + 0.18;
    beads.position.set(0, -0.05, 0.02);
    head.add(beads);

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.104, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: 0x181515, roughness: 0.85 })
    );
    hairCap.position.y = 0.175;
    head.add(hairCap);
  } else {
    // Himalayan Spirit Hunter: fur-trimmed alpine hood & dark hair braid
    const hoodPts = [
      new THREE.Vector2(0.125, 0.02),
      new THREE.Vector2(0.142, 0.13),
      new THREE.Vector2(0.132, 0.25),
      new THREE.Vector2(0.068, 0.315),
      new THREE.Vector2(0.001, 0.33),
    ];
    const hood = new THREE.Mesh(
      new THREE.LatheGeometry(hoodPts, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.9, side: THREE.DoubleSide })
    );
    hood.position.set(0, 0.02, 0.02);
    hood.castShadow = true;
    head.add(hood);

    const furRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.128, 0.032, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.96 })
    );
    furRim.position.set(0, 0.16, 0.03);
    head.add(furRim);
  }

  // Flowing dark warrior ponytail behind head
  const ponyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.19, 0.1),
    new THREE.Vector3(0, 0.12, 0.24),
    new THREE.Vector3(0, -0.02, 0.36),
  ]);
  const ponytail = new THREE.Mesh(
    new THREE.TubeGeometry(ponyCurve, 12, 0.028, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x101015, roughness: 0.72 })
  );
  head.add(ponytail);

  // Flowing Multi-Segment Cloth Cape / Silk Scarf pinned across shoulders
  const capeSegments: THREE.Group[] = [];
  let capeParent: THREE.Object3D = torso;
  for (let i = 0; i < 6; i++) {
    const segGroup = new THREE.Group();
    if (i === 0) segGroup.position.set(0, 0.51, 0.18);
    else segGroup.position.set(0, -0.17, 0);

    const width = 0.26 + i * 0.048;
    const segGeo = new THREE.PlaneGeometry(width, 0.19, 3, 1);
    segGeo.translate(0, -0.09, 0);
    const segMesh = new THREE.Mesh(segGeo, capeMat);
    segMesh.castShadow = true;
    segGroup.add(segMesh);
    capeParent.add(segGroup);
    capeSegments.push(segGroup);
    capeParent = segGroup;
  }

  // Articulated Arms + Weapon
  const buildArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.295, 0.45, 0);
    torso.add(arm);

    const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), armorMat);
    arm.add(shoulderJoint);
    arm.add(makeTaperedLimb(0.065, 0.056, 0.048, 0.28, armorMat));

    const forearm = new THREE.Group();
    forearm.position.y = -0.28;
    arm.add(forearm);
    forearm.add(makeTaperedLimb(0.052, 0.048, 0.036, 0.27, trimMat));

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), bootMat);
    hand.position.y = -0.28;
    forearm.add(hand);

    // Right hand holds curved katana blade / glowing warrior weapon
    if (side === 1) {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.24, 10), bootMat);
      hilt.position.set(0, -0.29, -0.04);
      hilt.rotation.x = Math.PI * 0.42;
      forearm.add(hilt);

      const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.014, 12), trimMat);
      guard.position.set(0, -0.32, -0.15);
      guard.rotation.x = Math.PI * 0.42;
      forearm.add(guard);

      const bladeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.32, -0.16),
        new THREE.Vector3(0, -0.44, -0.52),
        new THREE.Vector3(0, -0.48, -0.92),
      ]);
      const blade = new THREE.Mesh(
        new THREE.TubeGeometry(bladeCurve, 10, 0.014, 6, false),
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.96,
          roughness: 0.12,
          emissive: characterId === 'cyber' ? profile.glowColor : 0x000000,
          emissiveIntensity: characterId === 'cyber' ? 0.9 : 0,
        })
      );
      blade.scale.set(0.42, 1.4, 1);
      forearm.add(blade);
    }

    return { arm, forearm };
  };

  const leftA = buildArm(-1);
  const rightA = buildArm(1);

  // Articulated Legs + Armored Boots
  const buildLeg = (side: -1 | 1) => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.125, -0.06, 0);
    hips.add(thigh);

    thigh.add(makeTaperedLimb(0.095, 0.088, 0.068, 0.46, armorMat));

    const kneeGuard = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), trimMat);
    kneeGuard.position.set(0, -0.46, -0.03);
    kneeGuard.scale.set(0.9, 1.0, 0.8);
    thigh.add(kneeGuard);

    const shin = new THREE.Group();
    shin.position.y = -0.46;
    thigh.add(shin);

    shin.add(makeTaperedLimb(0.068, 0.062, 0.044, 0.46, trimMat));

    // Sculpted athletic warrior boot (pointed forward -Z)
    const bootPts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.052, 0.025),
      new THREE.Vector2(0.058, 0.12),
      new THREE.Vector2(0.048, 0.21),
      new THREE.Vector2(0.001, 0.24),
    ];
    const boot = new THREE.Mesh(new THREE.LatheGeometry(bootPts, 10), bootMat);
    boot.rotation.x = -Math.PI / 2;
    boot.position.set(0, -0.48, 0.05);
    boot.scale.set(1.0, 1.0, 0.68);
    boot.castShadow = true;
    shin.add(boot);

    return { thigh, shin };
  };

  const leftL = buildLeg(-1);
  const rightL = buildLeg(1);

  // Cyber-Dragon Warrior energy shield ring (visible when shieldReady)
  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.032, 10, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shieldRing.position.y = 1.1;
  shieldRing.visible = false;
  root.add(shieldRing);

  // Subtle hero rim point light on warrior back for crisp readability in dark storm sky
  const auraLight = new THREE.PointLight(profile.glowColor, 1.8, 7.5, 2);
  auraLight.position.set(0, 1.4, 0.9);
  root.add(auraLight);

  return {
    root,
    hips,
    torso,
    head,
    leftArm: leftA.arm,
    rightArm: rightA.arm,
    leftForearm: leftA.forearm,
    rightForearm: rightA.forearm,
    leftThigh: leftL.thigh,
    rightThigh: rightL.thigh,
    leftShin: leftL.shin,
    rightShin: rightL.shin,
    capeSegments,
    shieldRing,
    auraLight,
  };
}

export function updateWarriorAnimation(
  rig: WarriorRig,
  t: number,
  state: {
    grounded: boolean;
    sliding: boolean;
    slideProgress?: number; // 0 start -> 1 end of forward tuck-and-roll
    laneVel: number;
    speedRatio: number;
    stumbleTime: number;
    realmShadow: boolean;
    shieldReady: boolean;
  },
  dt: number
): void {
  const strideFreq = 11.5 + state.speedRatio * 4.5;
  const phase = t * strideFreq;
  const bankTarget = THREE.MathUtils.clamp(-state.laneVel * 0.048, -0.34, 0.34);

  rig.root.rotation.z = THREE.MathUtils.damp(rig.root.rotation.z, bankTarget, 12, dt);

  if (state.sliding) {
    // Fast Subway Surfers / Temple Run 2 forward tuck-and-roll somersault!
    const p = THREE.MathUtils.clamp(state.slideProgress ?? 0.5, 0, 1);
    const rollAngle = -p * Math.PI * 2;
    rig.hips.rotation.x = rollAngle;
    rig.hips.position.y = THREE.MathUtils.damp(
      rig.hips.position.y,
      0.52 + Math.sin(p * Math.PI) * 0.08,
      22,
      dt
    );
    rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, -0.95, 22, dt);
    rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, 0, 16, dt);
    rig.leftThigh.rotation.x = THREE.MathUtils.damp(rig.leftThigh.rotation.x, 1.85, 22, dt);
    rig.leftShin.rotation.x = THREE.MathUtils.damp(rig.leftShin.rotation.x, -2.05, 22, dt);
    rig.rightThigh.rotation.x = THREE.MathUtils.damp(rig.rightThigh.rotation.x, 1.82, 22, dt);
    rig.rightShin.rotation.x = THREE.MathUtils.damp(rig.rightShin.rotation.x, -2.0, 22, dt);
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 1.45, 20, dt);
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 1.4, 20, dt);
    rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, 1.5, 20, dt);
    rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, 1.45, 20, dt);
    rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, -0.6, 20, dt);
  } else if (!state.grounded) {
    // Dynamic mid-air acrobatic leap pose
    rig.hips.rotation.x = THREE.MathUtils.damp(rig.hips.rotation.x, 0, 18, dt);
    rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, 1.12, 10, dt);
    rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, -0.28, 10, dt);
    rig.leftThigh.rotation.x = THREE.MathUtils.damp(rig.leftThigh.rotation.x, 0.82, 10, dt);
    rig.leftShin.rotation.x = THREE.MathUtils.damp(rig.leftShin.rotation.x, -1.05, 10, dt);
    rig.rightThigh.rotation.x = THREE.MathUtils.damp(rig.rightThigh.rotation.x, -0.58, 10, dt);
    rig.rightShin.rotation.x = THREE.MathUtils.damp(rig.rightShin.rotation.x, -0.62, 10, dt);
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0.85, 10, dt);
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.65, 10, dt);
    rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, 0.14, 10, dt);
  } else {
    // Powerful full-stride realistic sprint!
    rig.hips.rotation.x = THREE.MathUtils.damp(rig.hips.rotation.x, 0, 22, dt);
    const bounce = Math.abs(Math.sin(phase)) * 0.11;
    const wobble = state.stumbleTime > 0 ? Math.sin(t * 28) * 0.22 : 0;
    rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, 0.99 + bounce, 18, dt);
    rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, -0.28 + Math.sin(phase * 2) * 0.04, 14, dt);
    rig.torso.rotation.y = Math.sin(phase) * -0.14 + wobble;
    rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, 0.22, 14, dt);

    const legSwing = Math.sin(phase) * 0.92;
    rig.leftThigh.rotation.x = legSwing;
    rig.rightThigh.rotation.x = -legSwing;
    rig.leftShin.rotation.x = -Math.max(0.12, -Math.cos(phase) * 1.15);
    rig.rightShin.rotation.x = -Math.max(0.12, Math.cos(phase) * 1.15);

    rig.leftArm.rotation.x = -legSwing * 0.85;
    rig.rightArm.rotation.x = legSwing * 0.72;
    rig.leftForearm.rotation.x = 0.75 + Math.max(0, -legSwing * 0.35);
    rig.rightForearm.rotation.x = 0.65 + Math.max(0, legSwing * 0.3);
  }

  // Flowing multi-segment silk cape physics blowing backward (+Z) toward the camera!
  rig.capeSegments.forEach((seg, idx) => {
    const wave = Math.sin(t * (12 + state.speedRatio * 5) - idx * 0.85);
    const liftAngle = state.sliding ? -1.18 : -1.04 - Math.min(0.28, state.speedRatio * 0.14);
    seg.rotation.x = idx === 0 ? liftAngle + wave * 0.12 : wave * 0.2;
    seg.rotation.y = -state.laneVel * 0.032 + Math.cos(t * 9 - idx * 0.6) * 0.1;
  });

  rig.shieldRing.visible = state.shieldReady;
  if (state.shieldReady) {
    rig.shieldRing.rotation.y = t * 2.4;
    rig.shieldRing.rotation.x = Math.sin(t * 1.8) * 0.35;
  }

  rig.auraLight.intensity = state.realmShadow ? 3.2 : 1.6;
}

export interface ChineseDragonRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  lowerJaw: THREE.Group;
  segments: THREE.Group[];
  leftClaw: THREE.Group;
  rightClaw: THREE.Group;
  fireCone: THREE.Mesh;
  fireParticles: THREE.Points;
  eyeLight: THREE.PointLight;
  fireLight: THREE.PointLight;
}

/**
 * Massive, terrifying, fire-breathing 3D Eastern/Chinese Dragon flying RIGHT BEHIND the runner!
 * Built from composite organic LatheGeometry / TubeGeometry / ExtrudeGeometry parts — zero boxes.
 */
export function createChineseDragonRig(textures: ProceduralTexturePack): ChineseDragonRig {
  const root = new THREE.Group();

  const scaleMat = new THREE.MeshStandardMaterial({
    map: textures.dragonScaleColor,
    bumpMap: textures.dragonScaleBump,
    bumpScale: 0.14,
    roughness: 0.36,
    metalness: 0.42,
    emissive: 0x3b0706,
    emissiveIntensity: 0.35,
  });

  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.48,
    metalness: 0.32,
    emissive: 0x7c1d12,
    emissiveIntensity: 0.42,
  });

  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.32,
    metalness: 0.25,
    emissive: 0x78350f,
    emissiveIntensity: 0.15,
  });

  const spineFireMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });

  // Head Group facing forward (-Z) directly at the warrior's back!
  const headGroup = new THREE.Group();
  root.add(headGroup);

  // Sculpted elongated fierce snout & skull
  const skullPts = [
    new THREE.Vector2(0.001, -2.35), // snout tip
    new THREE.Vector2(0.42, -2.1),
    new THREE.Vector2(0.62, -1.45),
    new THREE.Vector2(0.76, -0.55), // flared cheekbones
    new THREE.Vector2(0.95, 0.15), // heavy brow/jaw ridge
    new THREE.Vector2(0.84, 0.72),
    new THREE.Vector2(0.001, 0.85),
  ];
  const upperSkull = new THREE.Mesh(new THREE.LatheGeometry(skullPts, 18), scaleMat);
  upperSkull.rotation.x = Math.PI / 2;
  upperSkull.scale.set(1.18, 1.0, 0.86);
  headGroup.add(upperSkull);

  // Heavy aggressive brow crests
  [-1, 1].forEach((side) => {
    const brow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 8), scaleMat);
    brow.position.set(side * 0.62, 0.42, -0.45);
    brow.rotation.z = side * -0.85;
    brow.rotation.x = -0.3;
    headGroup.add(brow);

    // Terrifying glowing molten-red eyes
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), eyeMat);
    eye.position.set(side * 0.56, 0.24, -0.78);
    headGroup.add(eye);

    // Flowing curved Chinese Dragon antler horns
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.42, 0.56, 0.12),
      new THREE.Vector3(side * 0.95, 1.28, 0.78),
      new THREE.Vector3(side * 1.15, 2.05, 1.55),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 14, 0.14, 8, false), hornMat);
    headGroup.add(horn);

    // Secondary antler branch
    const branchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.78, 1.15, 0.55),
      new THREE.Vector3(side * 1.48, 1.48, 0.95),
    ]);
    headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(branchCurve, 8, 0.08, 6, false), hornMat));

    // Iconic swirling dragon whiskers
    const whiskerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.42, -0.05, -2.05),
      new THREE.Vector3(side * 1.25, -0.32, -1.65),
      new THREE.Vector3(side * 1.85, 0.35, -0.55),
      new THREE.Vector3(side * 2.15, -0.15, 0.45),
    ]);
    headGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(whiskerCurve, 18, 0.045, 7, false),
        new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0x9a3412, emissiveIntensity: 0.7 })
      )
    );

    // Razor curved upper fangs
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.48, 7), hornMat);
    fang.position.set(side * 0.34, -0.34, -1.85);
    fang.rotation.x = Math.PI;
    headGroup.add(fang);

    // Back upper teeth
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), hornMat);
    tooth.position.set(side * 0.42, -0.28, -1.25);
    tooth.rotation.x = Math.PI;
    headGroup.add(tooth);
  });

  // Fiery neck mane ruff fanning dramatically around head
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 6), spineFireMat);
    spike.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.85, 0.45);
    spike.rotation.z = a - Math.PI / 2;
    spike.rotation.x = 0.52;
    headGroup.add(spike);
  }

  // Hinged Roaring Lower Jaw
  const lowerJaw = new THREE.Group();
  lowerJaw.position.set(0, -0.24, -0.18);
  headGroup.add(lowerJaw);

  const jawPts = [
    new THREE.Vector2(0.001, -1.95),
    new THREE.Vector2(0.32, -1.72),
    new THREE.Vector2(0.55, -0.95),
    new THREE.Vector2(0.68, 0.1),
    new THREE.Vector2(0.001, 0.15),
  ];
  const jawMesh = new THREE.Mesh(new THREE.LatheGeometry(jawPts, 14), bellyMat);
  jawMesh.rotation.x = Math.PI / 2;
  jawMesh.scale.set(1.05, 1.0, 0.48);
  lowerJaw.add(jawMesh);

  [-1, 1].forEach((side) => {
    const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.34, 6), hornMat);
    lFang.position.set(side * 0.28, 0.22, -1.62);
    lowerJaw.add(lFang);
  });

  // Serpentine Dragon Body (12 articulated scaled segments trailing +Z behind camera)
  const segments: THREE.Group[] = [];
  for (let i = 0; i < 12; i++) {
    const seg = new THREE.Group();
    const r = Math.max(0.22, 0.88 - i * 0.056);
    const body = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), scaleMat);
    body.scale.set(1.0, 0.92, 1.55);
    seg.add(body);

    const dorsalFin = new THREE.Mesh(
      new THREE.ConeGeometry(r * 0.28, r * 1.45, 5),
      spineFireMat
    );
    dorsalFin.position.set(0, r * 1.15, 0);
    dorsalFin.rotation.x = 0.35;
    seg.add(dorsalFin);

    seg.position.set(0, 0.35 + i * 0.22, 1.18 + i * 1.08);
    root.add(seg);
    segments.push(seg);
  }

  // Massive Reaching Forelimbs & Curved Talons framing the chase!
  const buildClaw = (side: -1 | 1) => {
    const claw = new THREE.Group();
    claw.position.set(side * 1.42, -0.55, 0.85);
    root.add(claw);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 1.5, 10), scaleMat);
    upper.rotation.z = side * 0.55;
    upper.rotation.x = -0.65;
    claw.add(upper);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bellyMat);
    palm.position.set(side * 0.52, -0.55, -0.62);
    claw.add(palm);

    for (let f = -1; f <= 1; f++) {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.62, 6), hornMat);
      talon.position.set(side * 0.52 + f * 0.16, -0.68, -0.98);
      talon.rotation.x = -Math.PI * 0.58;
      claw.add(talon);
    }

    return claw;
  };
  const leftClaw = buildClaw(-1);
  const rightClaw = buildClaw(1);

  // Scorching Dragon Breath Fire Cone (triggers brightly on lunge / roar!)
  const fireConeGeo = new THREE.ConeGeometry(1.45, 7.6, 16, 1, true);
  fireConeGeo.translate(0, -3.8, 0);
  fireConeGeo.rotateX(Math.PI / 2);
  const fireConeMat = new THREE.MeshBasicMaterial({
    color: 0xff5a12,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const fireCone = new THREE.Mesh(fireConeGeo, fireConeMat);
  fireCone.position.set(0, -0.18, -2.05);
  headGroup.add(fireCone);

  // Volumetric Flame Ember Sparks streaming out of dragon jaws
  const fireCount = 65;
  const fPos = new Float32Array(fireCount * 3);
  for (let i = 0; i < fireCount; i++) {
    fPos[i * 3] = (Math.random() - 0.5) * 1.4;
    fPos[i * 3 + 1] = (Math.random() - 0.5) * 1.2;
    fPos[i * 3 + 2] = -2.2 - Math.random() * 6.5;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fireParticles = new THREE.Points(
    fGeo,
    new THREE.PointsMaterial({
      map: textures.emberGlow,
      size: 0.72,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  headGroup.add(fireParticles);

  // Dynamic Horror Eye & Fire Breath Point Lights illuminating the back of the runner & temple floor!
  const eyeLight = new THREE.PointLight(0xff2211, 8.5, 22, 1.5);
  eyeLight.position.set(0, 0.5, -1.5);
  headGroup.add(eyeLight);

  const fireLight = new THREE.PointLight(0xff7a12, 0, 26, 1.4);
  fireLight.position.set(0, -0.2, -4.6);
  headGroup.add(fireLight);

  return {
    root,
    headGroup,
    lowerJaw,
    segments,
    leftClaw,
    rightClaw,
    fireCone,
    fireParticles,
    eyeLight,
    fireLight,
  };
}

/**
 * Carved-stone dragon head statue mounted on bridge edge that roars and blasts
 * horizontal streams of realistic fire across the temple path!
 */
export function createStoneDragonStatue(
  side: -1 | 1,
  textures: ProceduralTexturePack
): { group: THREE.Group; flame: THREE.Mesh; light: THREE.PointLight } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.dragonScaleColor,
    bumpMap: textures.dragonScaleBump,
    bumpScale: 0.16,
    roughness: 0.68,
    metalness: 0.25,
    emissive: 0x3b1006,
    emissiveIntensity: 0.38,
  });

  // Carved stone plinth base
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.84, 2.0, 8), stoneMat);
  plinth.position.y = 1.0;
  plinth.castShadow = true;
  group.add(plinth);

  // Carved dragon head facing inward across track (+X if left side, -X if right side)
  const head = new THREE.Group();
  head.position.set(0, 1.85, 0);
  head.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
  group.add(head);

  const snoutPts = [
    new THREE.Vector2(0.001, -1.3),
    new THREE.Vector2(0.28, -1.1),
    new THREE.Vector2(0.45, -0.4),
    new THREE.Vector2(0.54, 0.2),
    new THREE.Vector2(0.001, 0.35),
  ];
  const snout = new THREE.Mesh(new THREE.LatheGeometry(snoutPts, 14), stoneMat);
  snout.rotation.x = Math.PI / 2;
  head.add(snout);

  // Glowing molten eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b14 });
  [-1, 1].forEach((s) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
    e.position.set(s * 0.32, 0.18, -0.42);
    head.add(e);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 6), stoneMat);
    horn.position.set(s * 0.28, 0.42, 0.12);
    horn.rotation.z = s * -0.48;
    horn.rotation.x = 0.55;
    head.add(horn);
  });

  // Roaring horizontal fire blast cone sweeping across the 3 lanes
  const flameGeo = new THREE.ConeGeometry(0.92, 6.2, 14, 1, true);
  flameGeo.translate(0, -3.1, 0);
  flameGeo.rotateX(Math.PI / 2);
  const flame = new THREE.Mesh(
    flameGeo,
    new THREE.MeshBasicMaterial({
      color: 0xff5a12,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  flame.position.set(0, -0.05, -1.25);
  head.add(flame);

  const light = new THREE.PointLight(0xff5210, 10, 12, 1.6);
  light.position.set(0, 0, -3.0);
  head.add(light);

  return { group, flame, light };
}

/**
 * Lush realistic Himalayan pine / cedar tree (multi-tier layered needle canopy + bark trunk).
 */
export function createForestTree(scale: number, tint: number): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x2b1e16,
    roughness: 0.94,
    metalness: 0.04,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.86,
    metalness: 0.02,
    emissive: 0x051a0f,
    emissiveIntensity: 0.18,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.46, 5.2, 8), trunkMat);
  trunk.position.y = 2.6;
  tree.add(trunk);

  // 4 layered irregular drooping cedar needle tiers
  const tiers = [
    { y: 3.4, r: 2.55, h: 3.1 },
    { y: 5.0, r: 2.05, h: 2.7 },
    { y: 6.4, r: 1.5, h: 2.3 },
    { y: 7.5, r: 0.92, h: 1.8 },
  ];
  tiers.forEach((tier, i) => {
    const bough = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 9), foliageMat);
    bough.position.y = tier.y;
    bough.rotation.y = i * 0.52;
    tree.add(bough);
  });

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Eerie roaming translucent hooded spirit / ghost drifting through the forest & temple ruins!
 */
export function createGhostSpirit(): THREE.Group {
  const ghost = new THREE.Group();

  const shroudMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Tapered spectral robe flowing downward into ghostly wisps
  const robePts = [
    new THREE.Vector2(0.01, -1.65),
    new THREE.Vector2(0.42, -1.2),
    new THREE.Vector2(0.62, -0.35),
    new THREE.Vector2(0.48, 0.55),
    new THREE.Vector2(0.26, 1.15),
    new THREE.Vector2(0.01, 1.32),
  ];
  const robe = new THREE.Mesh(new THREE.LatheGeometry(robePts, 14), shroudMat);
  ghost.add(robe);

  // Glowing spectral eyes peeking out from hood
  const eyeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.92,
  });
  [-0.12, 0.12].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
    eye.position.set(ex, 0.72, 0.32);
    ghost.add(eye);
  });

  return ghost;
}
