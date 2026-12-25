import * as THREE from 'three';
import { HOUSES, HouseId, HOUSE_ORDER, UniformMode } from './types';
import { TextureBundle } from './textures';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  backpack: THREE.Group | null;
  role: 'player' | 'student' | 'teacher' | 'vendor';
  houseId: HouseId;
  gender: 'boy' | 'girl';
  /** Uniform materials swapped when toggling weekday uniform vs Saturday tracksuit */
  torsoMat: THREE.MeshStandardMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  pipingMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  stripeMats: THREE.MeshStandardMaterial[];
  isSeated?: boolean;
  /** Animation phase */
  phase: number;
}

const SKIN_TONES = [0xc9936e, 0xb8815a, 0xd8a682, 0xa87049, 0xc38a62];
const HAIR_COLORS = [0x171414, 0x211915, 0x101012, 0x2c2018];
const BACKPACK_COLORS = [0x1c3456, 0x254b62, 0x6b2833, 0x2c3e3a, 0x2c2d3a];

export interface CharacterMaterials {
  regularShirtPlayer: THREE.MeshStandardMaterial;
  regularShirtNpc: THREE.MeshStandardMaterial;
  tracksuitShirts: Record<HouseId, THREE.MeshStandardMaterial>;
  dispose: () => void;
}

export function createUniformTexturePool(textures: TextureBundle): CharacterMaterials {
  const regularShirtPlayer = new THREE.MeshStandardMaterial({
    map: textures.makeShirtTexture(false, '#7cc0f0', '#122645', true),
    roughness: 0.72,
    metalness: 0.02,
  });
  const regularShirtNpc = new THREE.MeshStandardMaterial({
    map: textures.makeShirtTexture(false, '#7cc0f0', '#122645', false),
    roughness: 0.74,
    metalness: 0.02,
  });

  const tracksuitShirts = {} as Record<HouseId, THREE.MeshStandardMaterial>;
  HOUSE_ORDER.forEach((hId) => {
    const h = HOUSES[hId];
    tracksuitShirts[hId] = new THREE.MeshStandardMaterial({
      map: textures.makeShirtTexture(true, h.hex, '#f8fafc', false),
      roughness: 0.62,
      metalness: 0.04,
    });
  });

  return {
    regularShirtPlayer,
    regularShirtNpc,
    tracksuitShirts,
    dispose: () => {
      regularShirtPlayer.dispose();
      regularShirtNpc.dispose();
      Object.values(tracksuitShirts).forEach((m) => m.dispose());
    },
  };
}

export interface BuildCharacterOpts {
  role: 'player' | 'student' | 'teacher' | 'vendor';
  gender: 'boy' | 'girl';
  houseId?: HouseId;
  seed?: number;
  withBackpack?: boolean;
  scale?: number;
  uniformMode?: UniformMode;
  uniformPool: CharacterMaterials;
  isJunior?: boolean;
}

export function buildCharacter(opts: BuildCharacterOpts): CharacterRig {
  const seed = opts.seed ?? 0;
  const houseId = opts.houseId ?? HOUSE_ORDER[seed % HOUSE_ORDER.length];
  const uniformMode = opts.uniformMode ?? 'regular';
  const skinHex = SKIN_TONES[seed % SKIN_TONES.length];
  const hairHex = HAIR_COLORS[(seed * 3) % HAIR_COLORS.length];
  const packHex = BACKPACK_COLORS[(seed * 7) % BACKPACK_COLORS.length];
  const isTeacher = opts.role === 'teacher';
  const isVendor = opts.role === 'vendor';

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.68, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85, metalness: 0.04 });

  // Uniform-reactive materials
  let torsoMat: THREE.MeshStandardMaterial;
  if (isTeacher) {
    const teacherShirtColors = [0xd8c3a5, 0x3b6e8c, 0x8d4a5a, 0x4b7060, 0xb8864b];
    torsoMat = new THREE.MeshStandardMaterial({
      color: teacherShirtColors[seed % teacherShirtColors.length],
      roughness: 0.72,
    });
  } else if (isVendor) {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.8 });
  } else if (uniformMode === 'tracksuit') {
    torsoMat = opts.uniformPool.tracksuitShirts[houseId].clone();
  } else {
    torsoMat = (opts.role === 'player' ? opts.uniformPool.regularShirtPlayer : opts.uniformPool.regularShirtNpc).clone();
  }

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: isTeacher ? torsoMat.color.getHex() : isVendor ? 0xe6e0d4 : uniformMode === 'tracksuit' ? HOUSES[houseId].numHex : 0x7cc0f0,
    roughness: 0.72,
  });

  const pipingMat = new THREE.MeshStandardMaterial({
    color: isTeacher ? 0x262626 : isVendor ? 0x8f3a2e : uniformMode === 'tracksuit' ? 0xf8fafc : 0x122645,
    roughness: 0.55,
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    color: isTeacher
      ? opts.gender === 'girl'
        ? [0x8c2d38, 0x2b5f63, 0x5c3c6e, 0x9c6222][seed % 4]
        : 0x28303d
      : isVendor
        ? 0x2a3342
        : uniformMode === 'tracksuit'
          ? 0x162033
          : 0x131b2b, // JPS Black-Blue trousers / salwar
    roughness: 0.78,
  });

  const shoeMat = new THREE.MeshStandardMaterial({
    color: isTeacher || isVendor ? 0x2b211a : uniformMode === 'tracksuit' ? 0xf0f4f8 : 0x141519,
    roughness: uniformMode === 'tracksuit' ? 0.58 : 0.34,
    metalness: uniformMode === 'tracksuit' ? 0.04 : 0.14,
  });

  const sockMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.4, metalness: 0.2 });
  const stripeMats: THREE.MeshStandardMaterial[] = [];

  // Legs (pivot at hip y = 0.78)
  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.105, 0.78, 0);

    // Upper/lower trousers
    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.072, 0.66, 10),
      pantsMat
    );
    upper.position.y = -0.33;
    upper.castShadow = true;
    upper.receiveShadow = true;
    leg.add(upper);

    // Side tracksuit stripe (visible when in Saturday Tracksuit mode)
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.6,
    });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.64, 0.032), stripeMat);
    stripe.position.set(side * 0.082, -0.33, 0);
    stripe.visible = !isTeacher && !isVendor && uniformMode === 'tracksuit';
    leg.add(stripe);
    stripeMats.push(stripeMat);

    // White sock ankle cuff
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.056, 0.09, 10), sockMat);
    sock.position.y = -0.66;
    leg.add(sock);

    // School shoe (composite: sole + toe cap)
    const shoeBase = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.22), shoeMat);
    shoeBase.position.set(0, -0.742, 0.042);
    shoeBase.castShadow = true;
    leg.add(shoeBase);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), shoeMat);
    toeCap.scale.set(1, 0.62, 1.15);
    toeCap.position.set(0, -0.744, 0.13);
    leg.add(toeCap);

    return leg;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  body.add(leftLeg, rightLeg);

  // Pelvis / Belt / Salwar flare or skirt for girls
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.185, 0.16, 12), pantsMat);
  pelvis.scale.set(1.05, 1, 0.72);
  pelvis.position.y = 0.80;
  pelvis.castShadow = true;
  body.add(pelvis);

  if (opts.gender === 'girl' && !isVendor) {
    // Pleated skirt / salwar tunic drape for girl students & saree drape for female teachers
    const drape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, isTeacher ? 0.28 : 0.255, isTeacher ? 0.62 : 0.34, 14),
      pantsMat
    );
    drape.position.y = isTeacher ? 0.56 : 0.70;
    drape.scale.set(1.04, 1, 0.8);
    drape.castShadow = true;
    body.add(drape);
  }

  // Dark waist belt with metallic buckle
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.048, 0.265), beltMat);
  belt.position.y = 0.89;
  body.add(belt);
  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.052, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xd9b355, metalness: 0.85, roughness: 0.22 })
  );
  buckle.position.set(0, 0.89, 0.136);
  body.add(buckle);

  // Torso (Sky blue JPS shirt / Tracksuit jacket)
  const torsoGeo = new THREE.BoxGeometry(0.39, 0.52, 0.24);
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Collar piping accent
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.055, 12), pipingMat);
  collar.position.y = 1.425;
  body.add(collar);

  // Apron for canteen vendor
  if (isVendor) {
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.54, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x99342b, roughness: 0.8 })
    );
    apron.position.set(0, 0.96, 0.13);
    body.add(apron);
  }

  // Teacher ID sash / dupatta or book
  if (isTeacher && opts.gender === 'girl') {
    const dupatta = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.265), pantsMat);
    dupatta.position.set(-0.08, 1.16, 0.0);
    dupatta.rotation.z = -0.26;
    body.add(dupatta);
  }

  // Arms (pivots at shoulders y = 1.36)
  const buildArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.255, 1.36, 0);

    // Half sleeve
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.22, 10), sleeveMat);
    sleeve.position.y = -0.10;
    sleeve.castShadow = true;
    arm.add(sleeve);

    // Dark piping cuff on half sleeve
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.064, 0.026, 10), pipingMat);
    cuff.position.y = -0.205;
    arm.add(cuff);

    // Forearm
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.28, 8), skinMat);
    forearm.position.y = -0.34;
    forearm.castShadow = true;
    arm.add(forearm);

    // Hand
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), skinMat);
    hand.position.y = -0.50;
    arm.add(hand);

    return arm;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  body.add(leftArm, rightArm);

  // Teacher clipboard / book in right hand
  if (isTeacher) {
    const clipBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.025),
      new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.7 })
    );
    clipBoard.position.set(0, -0.50, 0.08);
    clipBoard.rotation.x = 0.6;
    rightArm.add(clipBoard);
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.19, 0.008),
      new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.9 })
    );
    paper.position.set(0, 0, 0.014);
    clipBoard.add(paper);
  }

  // Head group (pivot at neck y = 1.44)
  const head = new THREE.Group();
  head.position.y = 1.44;
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.09, 10), skinMat);
  neck.position.y = 0.03;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), skinMat);
  skull.scale.set(0.96, 1.05, 0.98);
  skull.position.y = 0.20;
  skull.castShadow = true;
  head.add(skull);

  // Hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.162, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.set(0, 0.22, -0.01);
  head.add(hairCap);

  // Girl ponytail / braids or Teacher bun
  if (opts.gender === 'girl') {
    const backHair = new THREE.Mesh(
      new THREE.SphereGeometry(isTeacher ? 0.082 : 0.072, 10, 10),
      hairMat
    );
    backHair.position.set(0, isTeacher ? 0.19 : 0.14, -0.15);
    head.add(backHair);
    if (!isTeacher) {
      const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.022, 0.24, 8), hairMat);
      braid.position.set(0, 0.02, -0.165);
      braid.rotation.x = 0.15;
      head.add(braid);
    }
  } else {
    // Neat boy side hair
    const frontFringe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.08), hairMat);
    frontFringe.position.set(0, 0.315, 0.09);
    head.add(frontFringe);
  }

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 });
  const eyeGeo = new THREE.SphereGeometry(0.018, 6, 6);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.052, 0.205, 0.142);
  eyeR.position.set(0.052, 0.205, 0.142);
  head.add(eyeL, eyeR);

  // Teacher spectacles
  if (isTeacher) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 });
    const ringGeo = new THREE.TorusGeometry(0.032, 0.005, 6, 12);
    const glL = new THREE.Mesh(ringGeo, frameMat);
    const glR = new THREE.Mesh(ringGeo, frameMat);
    glL.position.set(-0.052, 0.205, 0.152);
    glR.position.set(0.052, 0.205, 0.152);
    head.add(glL, glR);
  }

  // Backpack (multi-part composite: main bag + front pocket + top handle + shoulder straps)
  let backpack: THREE.Group | null = null;
  if (opts.withBackpack && !isTeacher && !isVendor) {
    backpack = new THREE.Group();
    backpack.position.set(0, 1.15, -0.195);

    const bagMat = new THREE.MeshStandardMaterial({
      color: opts.role === 'player' ? 0x1b3a68 : packHex,
      roughness: 0.78,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: opts.role === 'player' ? 0xe5b950 : 0x0f172a,
      roughness: 0.45,
      metalness: 0.2,
    });

    const mainBag = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.38, 0.14), bagMat);
    mainBag.castShadow = true;
    backpack.add(mainBag);

    const frontPocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.06), bagMat);
    frontPocket.position.set(0, -0.06, -0.085);
    backpack.add(frontPocket);

    const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.065), trimMat);
    zipLine.position.set(0, 0.02, -0.086);
    backpack.add(zipLine);

    const topLoop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.025), trimMat);
    topLoop.position.set(0, 0.21, 0);
    backpack.add(topLoop);

    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.26), bagMat);
    strapL.position.set(-0.115, 0.04, 0.11);
    const strapR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.26), bagMat);
    strapR.position.set(0.115, 0.04, 0.11);
    backpack.add(strapL, strapR);

    body.add(backpack);
  }

  // Player subtle golden ground indicator ring at feet (clean flat disc, non-pulsating)
  if (opts.role === 'player') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.44, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf4c663,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    root.add(ring);
  }

  const finalScale = opts.scale ?? (opts.isJunior ? 0.78 : isTeacher ? 1.04 : 0.96);
  root.scale.setScalar(finalScale);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    backpack,
    role: opts.role,
    houseId,
    gender: opts.gender,
    torsoMat,
    sleeveMat,
    pipingMat,
    pantsMat,
    shoeMat,
    stripeMats,
    phase: seed * 1.37,
  };
}

export function applyUniformModeToCharacter(
  rig: CharacterRig,
  mode: UniformMode,
  uniformPool: CharacterMaterials,
  overrideHouseId?: HouseId
) {
  if (rig.role === 'teacher' || rig.role === 'vendor') return;
  const hId = overrideHouseId ?? rig.houseId;
  rig.houseId = hId;
  const house = HOUSES[hId];

  if (mode === 'tracksuit') {
    const src = uniformPool.tracksuitShirts[hId];
    rig.torsoMat.map = src.map;
    rig.torsoMat.color.setHex(0xffffff);
    rig.torsoMat.needsUpdate = true;
    rig.sleeveMat.color.setHex(house.numHex);
    rig.pipingMat.color.setHex(0xf8fafc);
    rig.pantsMat.color.setHex(0x162033);
    rig.shoeMat.color.setHex(0xf0f4f8);
    rig.shoeMat.roughness = 0.58;
    rig.shoeMat.metalness = 0.04;
    rig.stripeMats.forEach((m) => (m.color.setHex(0xf8fafc)));
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && rig.stripeMats.includes(obj.material as THREE.MeshStandardMaterial)) {
        obj.visible = true;
      }
    });
  } else {
    const src = rig.role === 'player' ? uniformPool.regularShirtPlayer : uniformPool.regularShirtNpc;
    rig.torsoMat.map = src.map;
    rig.torsoMat.color.setHex(0xffffff);
    rig.torsoMat.needsUpdate = true;
    rig.sleeveMat.color.setHex(0x7cc0f0);
    rig.pipingMat.color.setHex(0x122645);
    rig.pantsMat.color.setHex(0x131b2b);
    rig.shoeMat.color.setHex(0x141519);
    rig.shoeMat.roughness = 0.34;
    rig.shoeMat.metalness = 0.14;
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && rig.stripeMats.includes(obj.material as THREE.MeshStandardMaterial)) {
        obj.visible = false;
      }
    });
  }
}

export function poseCharacterIdle(rig: CharacterRig, time: number) {
  const breathe = Math.sin(time * 2.1 + rig.phase) * 0.015;
  rig.body.position.y = breathe;
  rig.leftLeg.rotation.x = 0;
  rig.rightLeg.rotation.x = 0;
  rig.leftArm.rotation.x = Math.sin(time * 1.4 + rig.phase) * 0.06;
  rig.rightArm.rotation.x = -Math.sin(time * 1.4 + rig.phase) * 0.06;
  rig.head.rotation.y = Math.sin(time * 0.7 + rig.phase) * 0.08;
}

export function poseCharacterChat(rig: CharacterRig, time: number) {
  const t = time * 2.8 + rig.phase;
  rig.body.position.y = Math.sin(t * 0.6) * 0.012;
  rig.leftLeg.rotation.x = 0;
  rig.rightLeg.rotation.x = 0;
  rig.leftArm.rotation.x = -0.35 + Math.sin(t) * 0.22;
  rig.rightArm.rotation.x = -0.45 + Math.cos(t * 1.1) * 0.24;
  rig.head.rotation.y = Math.sin(t * 0.5) * 0.22;
  rig.head.rotation.x = Math.sin(t * 0.9) * 0.06;
}

export function poseCharacterWalk(rig: CharacterRig, time: number, speedFactor = 1.0) {
  const freq = 7.2 * speedFactor;
  const swing = Math.sin(time * freq + rig.phase) * (0.58 * Math.min(1.25, speedFactor));
  rig.leftLeg.rotation.x = swing;
  rig.rightLeg.rotation.x = -swing;
  rig.leftArm.rotation.x = -swing * 0.72;
  rig.rightArm.rotation.x = swing * 0.72;
  rig.body.position.y = Math.abs(Math.sin(time * freq + rig.phase)) * 0.045;
  rig.head.rotation.y = 0;
}

export function poseCharacterSeated(rig: CharacterRig, time: number) {
  rig.body.position.y = -0.26;
  rig.leftLeg.rotation.x = -Math.PI / 2.05;
  rig.rightLeg.rotation.x = -Math.PI / 2.05;
  rig.leftArm.rotation.x = -0.65;
  rig.rightArm.rotation.x = -0.72 + Math.sin(time * 2.8 + rig.phase) * 0.08;
  rig.head.rotation.x = 0.08 + Math.sin(time * 1.4 + rig.phase) * 0.04;
  rig.head.rotation.y = Math.sin(time * 0.5 + rig.phase) * 0.12;
}
