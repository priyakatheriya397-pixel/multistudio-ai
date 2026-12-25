import * as THREE from 'three';
import { FighterRig } from './fighterMesh';
import { ActionState, MOVE_SPECS } from './types';

interface PoseTarget {
  bodyY: number;
  bodyX: number;
  bodyZ: number;
  pelvisY: number;
  torsoX: number;
  torsoY: number;
  torsoZ: number;
  headX: number;
  headY: number;
  armLX: number;
  armLY: number;
  armLZ: number;
  foreLX: number;
  armRX: number;
  armRY: number;
  armRZ: number;
  foreRX: number;
  legLX: number;
  legLZ: number;
  shinLX: number;
  legRX: number;
  legRZ: number;
  shinRX: number;
  scaleY: number;
  scaleXZ: number;
}

const _pose: PoseTarget = {
  bodyY: 0.94, bodyX: 0, bodyZ: 0, pelvisY: 0,
  torsoX: 0, torsoY: 0, torsoZ: 0, headX: 0, headY: 0,
  armLX: 0, armLY: 0, armLZ: 0, foreLX: 0,
  armRX: 0, armRY: 0, armRZ: 0, foreRX: 0,
  legLX: 0, legLZ: 0, shinLX: 0, legRX: 0, legRZ: 0, shinRX: 0,
  scaleY: 1, scaleXZ: 1,
};

function damp(curr: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.damp(curr, target, lambda, dt);
}

function setIdleBase(t: number, styleSign: number) {
  const bob = Math.sin(t * 4.4) * 0.038;
  const sway = Math.cos(t * 2.2) * 0.04;
  _pose.bodyY = 0.92 + bob;
  _pose.bodyX = 0;
  _pose.bodyZ = 0;
  _pose.pelvisY = -0.22 * styleSign;
  _pose.torsoX = 0.09 + sway * 0.4;
  _pose.torsoY = 0.25 * styleSign;
  _pose.torsoZ = sway * 0.5;
  _pose.headX = -0.06;
  _pose.headY = -0.18 * styleSign;
  // Classic high martial arts guard
  _pose.armLX = -1.05 + bob * 1.4;
  _pose.armLY = 0.2;
  _pose.armLZ = 0.26;
  _pose.foreLX = -1.35;
  _pose.armRX = -0.82 - bob * 1.4;
  _pose.armRY = -0.28;
  _pose.armRZ = -0.32;
  _pose.foreRX = -1.55;
  // Balanced staggered stance
  _pose.legLX = -0.36;
  _pose.legLZ = -0.08;
  _pose.shinLX = 0.52;
  _pose.legRX = 0.28;
  _pose.legRZ = 0.08;
  _pose.shinRX = 0.42;
  _pose.scaleY = 1.0 + bob * 0.3;
  _pose.scaleXZ = 1.0 - bob * 0.15;
}

export function updateFighterPose(
  rig: FighterRig,
  action: ActionState,
  actionTime: number,
  elapsed: number,
  dt: number,
  speedNorm: number,
  isAirborne: boolean,
  flashTimer: number,
  landingSquash: number,
  isRightPlayer: boolean,
  moveSpeedMult = 1.0
) {
  const s = isRightPlayer ? -1 : 1;
  let dampRate = 18;
  setIdleBase(elapsed, s);

  if (action === 'walk_fwd' || action === 'walk_back') {
    const dir = action === 'walk_fwd' ? 1 : -1;
    const stride = elapsed * 10.5 * (0.7 + 0.3 * speedNorm);
    const swing = Math.sin(stride) * 0.58 * dir;
    _pose.bodyY = 0.92 + Math.abs(Math.cos(stride)) * 0.055;
    _pose.torsoX = dir > 0 ? 0.18 : -0.05;
    _pose.torsoY = 0.22 * s + Math.sin(stride) * 0.16;
    _pose.legLX = swing;
    _pose.shinLX = Math.max(0.12, -Math.cos(stride) * 0.45 + 0.25);
    _pose.legRX = -swing;
    _pose.shinRX = Math.max(0.12, Math.cos(stride) * 0.45 + 0.25);
    _pose.armLX = -1.0 - swing * 0.25;
    _pose.armRX = -0.86 + swing * 0.25;
    dampRate = 16;
  } else if (action === 'sidestep_l' || action === 'sidestep_r') {
    const side = action === 'sidestep_l' ? -1 : 1;
    const w = Math.sin(elapsed * 12.5);
    _pose.bodyY = 0.89 + Math.abs(w) * 0.05;
    _pose.torsoZ = side * -0.18;
    _pose.torsoX = 0.15;
    _pose.legLZ = side * 0.26 + w * 0.2;
    _pose.legRZ = side * -0.22 - w * 0.2;
    _pose.shinLX = 0.45;
    _pose.shinRX = 0.45;
    dampRate = 20;
  } else if (action === 'jump' || isAirborne) {
    _pose.bodyY = 0.92;
    _pose.torsoX = 0.2;
    _pose.legLX = -0.85;
    _pose.shinLX = 1.25;
    _pose.legRX = -0.45;
    _pose.shinRX = 0.95;
    _pose.armLX = -1.35;
    _pose.armRX = -1.25;
    dampRate = 16;
  } else if (action === 'dash') {
    _pose.bodyY = 0.82;
    _pose.torsoX = 0.48;
    _pose.legLX = -0.7;
    _pose.shinLX = 0.95;
    _pose.legRX = 0.55;
    _pose.shinRX = 0.4;
    _pose.armLX = 0.6;
    _pose.armRX = 0.45;
    _pose.foreLX = -0.4;
    _pose.foreRX = -0.4;
    dampRate = 26;
  } else if (action === 'block') {
    _pose.bodyY = 0.86;
    _pose.torsoX = -0.05;
    _pose.torsoY = 0.15 * s;
    _pose.armLX = -1.55;
    _pose.armLY = 0.52;
    _pose.armLZ = 0.25;
    _pose.foreLX = -1.78;
    _pose.armRX = -1.48;
    _pose.armRY = -0.52;
    _pose.armRZ = -0.25;
    _pose.foreRX = -1.72;
    _pose.legLX = -0.48;
    _pose.shinLX = 0.68;
    _pose.legRX = 0.42;
    _pose.shinRX = 0.52;
    dampRate = 28;
  } else if (action === 'parry_success') {
    _pose.bodyY = 0.94;
    _pose.torsoY = -0.42 * s;
    _pose.torsoX = -0.08;
    _pose.armLX = -1.35;
    _pose.armLZ = 0.95;
    _pose.foreLX = -0.35;
    _pose.armRX = -0.95;
    _pose.armRZ = -0.75;
    _pose.foreRX = -0.9;
    dampRate = 32;
  } else if (action === 'light_1') {
    // Crisp snapping left jab
    const spec = MOVE_SPECS.light_1;
    const t = actionTime * moveSpeedMult;
    dampRate = 34;
    if (t < spec.windupEnd) {
      _pose.torsoY = 0.42;
      _pose.armLX = -0.85;
      _pose.foreLX = -1.85;
    } else if (t < spec.activeEnd) {
      _pose.torsoX = 0.22;
      _pose.torsoY = -0.48;
      _pose.armLX = -1.58;
      _pose.armLY = -0.06;
      _pose.armLZ = 0.05;
      _pose.foreLX = -0.08;
      _pose.armRX = -0.82;
      _pose.foreRX = -1.75;
    } else {
      _pose.torsoY = -0.18;
      _pose.armLX = -1.15;
      _pose.foreLX = -0.85;
    }
  } else if (action === 'light_2') {
    // Power right cross
    const spec = MOVE_SPECS.light_2;
    const t = actionTime * moveSpeedMult;
    dampRate = 32;
    if (t < spec.windupEnd) {
      _pose.torsoY = -0.55;
      _pose.armRX = -0.75;
      _pose.foreRX = -1.95;
    } else if (t < spec.activeEnd) {
      _pose.bodyY = 0.9;
      _pose.torsoX = 0.28;
      _pose.torsoY = 0.62;
      _pose.armRX = -1.56;
      _pose.armRY = 0.1;
      _pose.armRZ = -0.05;
      _pose.foreRX = -0.05;
      _pose.armLX = -0.9;
      _pose.foreLX = -1.85;
      _pose.legLX = -0.48;
      _pose.legRX = 0.48;
    } else {
      _pose.torsoY = 0.28;
      _pose.armRX = -1.0;
      _pose.foreRX = -1.05;
    }
  } else if (action === 'light_3') {
    // Snapping roundhouse kick
    const spec = MOVE_SPECS.light_3;
    const t = actionTime * moveSpeedMult;
    dampRate = 28;
    if (t < spec.windupEnd) {
      _pose.bodyY = 0.88;
      _pose.torsoY = -0.4;
      _pose.torsoZ = -0.22;
      _pose.legRX = -1.05;
      _pose.shinRX = 1.65;
    } else if (t < spec.activeEnd) {
      _pose.bodyY = 0.96;
      _pose.torsoX = -0.24;
      _pose.torsoY = -0.82;
      _pose.torsoZ = -0.38;
      _pose.legRX = -1.62;
      _pose.legRZ = 0.45;
      _pose.shinRX = 0.08;
      _pose.legLX = 0.08;
      _pose.shinLX = 0.18;
      _pose.armLX = -1.0;
      _pose.armRZ = -0.9;
    } else {
      _pose.torsoY = -0.25;
      _pose.legRX = -0.4;
      _pose.shinRX = 0.7;
    }
  } else if (action === 'heavy') {
    // Dramatic windup + spinning overhead / hook kick
    const spec = MOVE_SPECS.heavy;
    const t = actionTime * moveSpeedMult;
    dampRate = 28;
    if (t < spec.windupEnd) {
      const p = Math.min(1, t / spec.windupEnd);
      _pose.bodyY = 0.82 - p * 0.06;
      _pose.torsoX = -0.18;
      _pose.torsoY = -1.05 * p;
      _pose.torsoZ = -0.15;
      _pose.armRX = -2.35;
      _pose.armRZ = -0.55;
      _pose.foreRX = -0.9;
      _pose.armLX = -1.1;
      _pose.legRX = 0.35;
      _pose.shinRX = 0.72;
      _pose.scaleY = 0.94;
      _pose.scaleXZ = 1.05;
    } else if (t < spec.activeEnd) {
      _pose.bodyY = 0.98;
      _pose.torsoX = 0.42;
      _pose.torsoY = 0.95;
      _pose.armRX = -1.48;
      _pose.armRZ = 0.25;
      _pose.foreRX = -0.1;
      _pose.armLX = 0.55;
      _pose.legRX = -1.25;
      _pose.shinRX = 0.18;
      _pose.scaleY = 1.06;
      _pose.scaleXZ = 0.96;
    } else {
      _pose.bodyY = 0.88;
      _pose.torsoX = 0.24;
      _pose.torsoY = 0.42;
      _pose.armRX = -0.8;
      _pose.foreRX = -0.7;
    }
  } else if (action === 'special') {
    // Rising Dragon / Shoulder Rush / Cyclone Crescent
    const spec = MOVE_SPECS.special;
    const t = actionTime * moveSpeedMult;
    dampRate = 30;
    if (t < spec.windupEnd) {
      _pose.bodyY = 0.74;
      _pose.torsoX = 0.4;
      _pose.torsoY = -0.95;
      _pose.armRX = 0.35;
      _pose.foreRX = -1.35;
      _pose.armLX = -0.5;
      _pose.legLX = -0.65;
      _pose.shinLX = 1.1;
      _pose.legRX = -0.3;
      _pose.shinRX = 0.95;
      _pose.scaleY = 0.86;
      _pose.scaleXZ = 1.12;
    } else if (t < spec.activeEnd) {
      const spin = ((t - spec.windupEnd) / (spec.activeEnd - spec.windupEnd)) * Math.PI * 2;
      _pose.bodyY = 1.08;
      _pose.torsoX = -0.12;
      _pose.torsoY = spin * 0.45 + 0.5;
      _pose.armRX = -2.65;
      _pose.foreRX = -0.25;
      _pose.armLX = 0.65;
      _pose.legRX = -0.95;
      _pose.shinRX = 1.25;
      _pose.legLX = 0.4;
      _pose.shinLX = 0.25;
      _pose.scaleY = 1.08;
      _pose.scaleXZ = 0.95;
    } else {
      _pose.bodyY = 0.9;
      _pose.torsoY = 0.25;
      _pose.armRX = -1.4;
      _pose.foreRX = -0.9;
    }
  } else if (action === 'hitstun') {
    _pose.bodyY = 0.88;
    _pose.torsoX = -0.36;
    _pose.torsoY = -0.28 * s;
    _pose.headX = -0.42;
    _pose.armLX = -0.35;
    _pose.armLZ = 0.65;
    _pose.armRX = -0.2;
    _pose.armRZ = -0.68;
    _pose.legLX = -0.18;
    _pose.legRX = 0.35;
    dampRate = 28;
  } else if (action === 'blockstun') {
    _pose.bodyY = 0.84;
    _pose.torsoX = -0.18;
    _pose.armLX = -1.6;
    _pose.armLY = 0.55;
    _pose.foreLX = -1.8;
    _pose.armRX = -1.52;
    _pose.armRY = -0.55;
    _pose.foreRX = -1.75;
    dampRate = 30;
  } else if (action === 'stagger') {
    const w = Math.sin(elapsed * 14) * 0.14;
    _pose.bodyY = 0.82;
    _pose.torsoX = -0.22;
    _pose.torsoZ = w;
    _pose.headX = 0.25;
    _pose.armLX = -0.2;
    _pose.armLZ = 0.95;
    _pose.armRX = -0.2;
    _pose.armRZ = -0.95;
    _pose.legLX = -0.45;
    _pose.legRX = 0.45;
    dampRate = 18;
  } else if (action === 'knockdown' || action === 'ko') {
    _pose.bodyY = 0.18;
    _pose.bodyX = -Math.PI * 0.48;
    _pose.torsoX = 0.12;
    _pose.headX = 0.22;
    _pose.armLX = -0.25;
    _pose.armLZ = 1.1;
    _pose.armRX = -0.2;
    _pose.armRZ = -1.0;
    _pose.legLX = -0.15;
    _pose.shinLX = 0.35;
    _pose.legRX = -0.05;
    _pose.shinRX = 0.2;
    dampRate = action === 'ko' ? 9 : 14;
  } else if (action === 'getup') {
    _pose.bodyY = 0.68;
    _pose.torsoX = 0.38;
    _pose.legLX = -0.9;
    _pose.shinLX = 1.4;
    _pose.legRX = 0.3;
    _pose.shinRX = 0.9;
    dampRate = 12;
  } else if (action === 'victory') {
    const breathe = Math.sin(elapsed * 3.0) * 0.04;
    _pose.bodyY = 0.95 + breathe;
    _pose.torsoX = -0.06;
    _pose.torsoY = 0;
    _pose.headX = -0.12;
    _pose.armRX = -2.65;
    _pose.armRZ = -0.22;
    _pose.foreRX = -0.45;
    _pose.armLX = -0.25;
    _pose.armLZ = 0.48;
    _pose.foreLX = -0.9;
    _pose.legLX = -0.18;
    _pose.legLZ = -0.12;
    _pose.shinLX = 0.12;
    _pose.legRX = 0.18;
    _pose.legRZ = 0.12;
    _pose.shinRX = 0.12;
    dampRate = 10;
  }

  // Apply landing squash-and-stretch override
  const sq = Math.max(0, landingSquash);
  const targetScaleY = _pose.scaleY * (1 - sq * 0.18);
  const targetScaleXZ = _pose.scaleXZ * (1 + sq * 0.12);

  rig.body.position.y = damp(rig.body.position.y, _pose.bodyY, dampRate, dt);
  rig.body.rotation.x = damp(rig.body.rotation.x, _pose.bodyX, dampRate, dt);
  rig.body.rotation.z = damp(rig.body.rotation.z, _pose.bodyZ, dampRate, dt);
  rig.body.scale.set(
    damp(rig.body.scale.x, targetScaleXZ, 22, dt),
    damp(rig.body.scale.y, targetScaleY, 22, dt),
    damp(rig.body.scale.z, targetScaleXZ, 22, dt)
  );

  rig.pelvis.rotation.y = damp(rig.pelvis.rotation.y, _pose.pelvisY, dampRate, dt);
  rig.torso.rotation.x = damp(rig.torso.rotation.x, _pose.torsoX, dampRate, dt);
  rig.torso.rotation.y = damp(rig.torso.rotation.y, _pose.torsoY, dampRate, dt);
  rig.torso.rotation.z = damp(rig.torso.rotation.z, _pose.torsoZ, dampRate, dt);
  rig.head.rotation.x = damp(rig.head.rotation.x, _pose.headX, dampRate, dt);
  rig.head.rotation.y = damp(rig.head.rotation.y, _pose.headY, dampRate, dt);

  rig.armL.rotation.set(
    damp(rig.armL.rotation.x, _pose.armLX, dampRate, dt),
    damp(rig.armL.rotation.y, _pose.armLY, dampRate, dt),
    damp(rig.armL.rotation.z, _pose.armLZ, dampRate, dt)
  );
  rig.forearmL.rotation.x = damp(rig.forearmL.rotation.x, _pose.foreLX, dampRate, dt);

  rig.armR.rotation.set(
    damp(rig.armR.rotation.x, _pose.armRX, dampRate, dt),
    damp(rig.armR.rotation.y, _pose.armRY, dampRate, dt),
    damp(rig.armR.rotation.z, _pose.armRZ, dampRate, dt)
  );
  rig.forearmR.rotation.x = damp(rig.forearmR.rotation.x, _pose.foreRX, dampRate, dt);

  rig.legL.rotation.set(
    damp(rig.legL.rotation.x, _pose.legLX, dampRate, dt),
    0,
    damp(rig.legL.rotation.z, _pose.legLZ, dampRate, dt)
  );
  rig.shinL.rotation.x = damp(rig.shinL.rotation.x, _pose.shinLX, dampRate, dt);

  rig.legR.rotation.set(
    damp(rig.legR.rotation.x, _pose.legRX, dampRate, dt),
    0,
    damp(rig.legR.rotation.z, _pose.legRZ, dampRate, dt)
  );
  rig.shinR.rotation.x = damp(rig.shinR.rotation.x, _pose.shinRX, dampRate, dt);

  // Flowing spring-like headband tails / ponytail tassel
  const wind = Math.sin(elapsed * 5.2 + (isRightPlayer ? 1.7 : 0)) * 0.2 + speedNorm * 0.48;
  rig.tailA.rotation.x = damp(rig.tailA.rotation.x, 0.15 - wind * 0.55, 8, dt);
  rig.tailA.rotation.y = damp(rig.tailA.rotation.y, Math.sin(elapsed * 3.8) * 0.28, 7, dt);
  rig.tailB.rotation.x = damp(rig.tailB.rotation.x, 0.08 - wind * 0.65, 6.5, dt);
  rig.tailB.rotation.y = damp(rig.tailB.rotation.y, Math.cos(elapsed * 4.3) * 0.34, 6.5, dt);

  // Subtle flowing waist sash panels
  for (let i = 0; i < rig.sashPanels.length; i++) {
    const p = rig.sashPanels[i];
    const flare = action === 'dash' || action === 'special' || action === 'heavy' ? 0.42 : 0.12;
    p.rotation.x = damp(p.rotation.x, -flare + Math.sin(elapsed * 5 + i) * 0.06, 10, dt);
  }

  // Hit emissive flash
  const isFlashing = flashTimer > 0;
  for (let i = 0; i < rig.flashMaterials.length; i++) {
    const m = rig.flashMaterials[i];
    if (isFlashing) {
      m.emissive.setHex(0xffd2a6);
      m.emissiveIntensity = Math.min(1.0, flashTimer * 10);
    } else {
      m.emissive.setHex(rig.baseEmissive[i]);
      m.emissiveIntensity = 0;
    }
  }

  // Telegraph ring visibility on Heavy/Special windup
  const showTelegraph =
    (action === 'heavy' && actionTime * moveSpeedMult < MOVE_SPECS.heavy.windupEnd) ||
    (action === 'special' && actionTime * moveSpeedMult < MOVE_SPECS.special.windupEnd);
  if (showTelegraph) {
    rig.telegraphRing.visible = true;
    const isSpec = action === 'special';
    const windEnd = isSpec ? MOVE_SPECS.special.windupEnd : MOVE_SPECS.heavy.windupEnd;
    const prog = Math.min(1, (actionTime * moveSpeedMult) / windEnd);
    rig.telegraphMat.color.setHex(isSpec ? 0xffcf56 : 0xff7043);
    rig.telegraphMat.opacity = 0.25 + prog * 0.65;
    rig.telegraphRing.scale.setScalar(1.45 - prog * 0.72);
    rig.telegraphRing.rotation.z += dt * 7;
  } else {
    rig.telegraphRing.visible = false;
  }

  // Block shield visibility
  if (action === 'block' || action === 'blockstun') {
    rig.guardShield.visible = true;
    rig.guardMat.color.setHex(action === 'blockstun' ? 0xffffff : 0xf4c96b);
    rig.guardMat.opacity = action === 'blockstun' ? 0.62 : 0.28;
    rig.guardShield.scale.setScalar(action === 'blockstun' ? 1.18 : 0.96);
    rig.guardShield.rotation.z += dt * 0.8;
  } else {
    rig.guardShield.visible = false;
  }

  // Rising energy aura flare during Special & Parry
  if (action === 'special' || action === 'parry_success') {
    rig.auraMesh.visible = true;
    const isSpec = action === 'special';
    const prog = isSpec ? Math.min(1, (actionTime * moveSpeedMult) / MOVE_SPECS.special.duration) : Math.min(1, actionTime / 0.22);
    rig.auraMat.color.setHex(isSpec ? rig.auraMat.color.getHex() : 0xffe484);
    rig.auraMat.opacity = Math.sin(prog * Math.PI) * (isSpec ? 0.56 : 0.48);
    rig.auraMesh.scale.set(0.85 + prog * 0.72, 0.9 + prog * 0.45, 0.85 + prog * 0.72);
    rig.auraMesh.rotation.y += dt * (isSpec ? 9.5 : 14);
  } else {
    rig.auraMesh.visible = false;
  }
}
