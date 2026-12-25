import * as THREE from 'three';
import { FighterProfile } from './types';

export interface FighterRig {
  root: THREE.Group;
  body: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  forearmL: THREE.Group;
  fistL: THREE.Mesh;
  armR: THREE.Group;
  forearmR: THREE.Group;
  fistR: THREE.Mesh;
  legL: THREE.Group;
  shinL: THREE.Group;
  footL: THREE.Group;
  legR: THREE.Group;
  shinR: THREE.Group;
  footR: THREE.Group;
  tailA: THREE.Group;
  tailB: THREE.Group;
  sashPanels: THREE.Mesh[];
  contactShadow: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  telegraphMat: THREE.MeshBasicMaterial;
  guardShield: THREE.Mesh;
  guardMat: THREE.MeshBasicMaterial;
  auraMesh: THREE.Mesh;
  auraMat: THREE.MeshBasicMaterial;
  weaponGroup: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  baseEmissive: number[];
  dispose: () => void;
}

/** Build a smooth anatomical LatheGeometry along Y (centered at origin or bottom-aligned). */
function makeLathe(points: [number, number][], segments = 16, scaleX = 1, scaleZ = 1): THREE.LatheGeometry {
  const pts = points.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, segments);
  if (scaleX !== 1 || scaleZ !== 1) {
    geo.scale(scaleX, 1, scaleZ);
    geo.computeVertexNormals();
  }
  return geo;
}

export function buildFighterRig(
  profile: FighterProfile,
  fabricMap: THREE.Texture,
  contactShadowMap: THREE.Texture,
  isShadowMaster = false
): FighterRig {
  const disposables: { dispose: () => void }[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const primaryHex = isShadowMaster ? 0x1b1620 : profile.primaryColor;
  const secondaryHex = isShadowMaster ? 0x0e0c12 : profile.secondaryColor;
  const trimHex = isShadowMaster ? 0xf5be52 : profile.trimColor;
  const skinHex = isShadowMaster ? 0xaa8974 : profile.skinColor;
  const b = profile.bulk;

  // Matte woven gi fabric with realistic cloth sheen
  const clothMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: primaryHex,
      map: fabricMap,
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.45,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(primaryHex).offsetHSL(0, -0.1, 0.25),
    })
  );
  const darkClothMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: secondaryHex,
      map: fabricMap,
      roughness: 0.9,
      metalness: 0.02,
      sheen: 0.3,
      sheenRoughness: 0.7,
    })
  );
  // Stitched lacquered combat armor plates
  const armorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isShadowMaster ? 0x2e2136 : primaryHex,
      roughness: 0.24,
      metalness: 0.38,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
    })
  );
  // Brushed gold / bronze metallic hardware
  const brassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: trimHex,
      roughness: 0.17,
      metalness: 0.96,
      clearcoat: 0.55,
      clearcoatRoughness: 0.16,
      anisotropy: 0.5,
      emissive: trimHex,
      emissiveIntensity: 0.05,
    })
  );
  // Oiled stitched leather belt, gloves, straps
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x35231b,
      roughness: 0.58,
      metalness: 0.08,
    })
  );
  // Realistic PBR athletic skin with warm subsurface sheen & sweat specular reflections
  const skinBase = new THREE.Color(skinHex);
  const sssTint = skinBase.clone().lerp(new THREE.Color(0xc9523e), 0.55);
  const skinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: skinHex,
      roughness: 0.44,
      metalness: 0.03,
      clearcoat: 0.48,
      clearcoatRoughness: 0.24,
      sheen: 0.26,
      sheenRoughness: 0.58,
      sheenColor: sssTint,
    })
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isShadowMaster ? 0xd9a94e : 0x1b1719,
      roughness: 0.68,
      metalness: 0.12,
    })
  );
  const wrapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isShadowMaster ? 0x5c3e30 : 0xe3dac7,
      map: fabricMap,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x141010, roughness: 0.25 }));

  const flashMaterials: THREE.MeshStandardMaterial[] = [clothMat, darkClothMat, armorMat, skinMat, wrapMat];
  const baseEmissive = flashMaterials.map(() => 0x000000);

  const root = new THREE.Group();
  root.scale.setScalar(profile.bodyScale);

  const body = new THREE.Group();
  body.position.set(0, 0.96, 0);
  root.add(body);

  // --- Sculpted Pelvis & Layered Martial Arts Belt ---
  const pelvis = new THREE.Group();
  body.add(pelvis);

  const pelvisGeo = trackGeo(
    makeLathe(
      [
        [0.14 * b, -0.12],
        [0.215 * b, -0.02],
        [0.2 * b, 0.1],
        [0.185 * b, 0.14],
      ],
      16,
      1.12,
      0.84
    )
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, darkClothMat);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  pelvis.add(pelvisMesh);

  // Wide stitched leather obi belt + brass ring buckle
  const beltGeo = trackGeo(
    makeLathe(
      [
        [0.202 * b, -0.045],
        [0.214 * b, 0],
        [0.202 * b, 0.045],
      ],
      18,
      1.14,
      0.88
    )
  );
  const belt = new THREE.Mesh(beltGeo, leatherMat);
  belt.position.y = 0.09;
  belt.castShadow = true;
  pelvis.add(belt);

  const buckle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.056, 0.015, 8, 16)), brassMat);
  buckle.position.set(0, 0.09, 0.19 * b);
  pelvis.add(buckle);

  // Layered flowing waist/hakama cloth folds
  const sashPanels: THREE.Mesh[] = [];
  const foldConfigs = [
    { x: -0.06 * b, z: 0.18 * b, ry: 0.12, w: 0.11 * b, h: 0.42 },
    { x: 0.06 * b, z: 0.18 * b, ry: -0.12, w: 0.11 * b, h: 0.36 },
    { x: 0, z: -0.185 * b, ry: Math.PI, w: 0.24 * b, h: 0.48 },
    { x: -0.205 * b, z: 0, ry: -Math.PI / 2, w: 0.24 * b, h: 0.45 },
    { x: 0.205 * b, z: 0, ry: Math.PI / 2, w: 0.24 * b, h: 0.45 },
  ];
  for (const cfg of foldConfigs) {
    const g = trackGeo(new THREE.CylinderGeometry(cfg.w * 0.48, cfg.w * 0.58, cfg.h, 8));
    g.scale(1, 1, 0.22);
    g.translate(0, -cfg.h * 0.5, 0);
    const p = new THREE.Mesh(g, clothMat);
    p.position.set(cfg.x, 0.06, cfg.z);
    p.rotation.y = cfg.ry;
    p.castShadow = true;
    pelvis.add(p);
    sashPanels.push(p);
  }

  // --- Anatomically Sculpted Athletic Torso (Abs, Pecs, Lats & Gi Wrap) ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.11, 0);
  body.add(torso);

  const torsoLathe = trackGeo(
    makeLathe(
      [
        [0.175 * b, 0.0],
        [0.19 * b, 0.14], // waist taper
        [0.225 * b, 0.28], // lower ribcage
        [0.268 * b, 0.42], // broad chest / lats
        [0.248 * b, 0.52], // clavicles
        [0.115 * b, 0.57], // traps base
      ],
      18,
      1.16,
      0.78
    )
  );
  // Open-chest fighters reveal glistening sweat & sculpted muscular anatomy
  const bareChest =
    profile.id === 'kaze' ||
    profile.id === 'gorin' ||
    profile.id === 'dante' ||
    profile.id === 'marcus';
  const torsoMesh = new THREE.Mesh(torsoLathe, bareChest ? skinMat : clothMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Subtle sculpted pectoral pads for muscular silhouette definition
  const pecGeo = trackGeo(new THREE.SphereGeometry(0.105 * b, 12, 10));
  for (const sx of [-1, 1]) {
    const pec = new THREE.Mesh(pecGeo, bareChest ? skinMat : clothMat);
    pec.scale.set(1.15, 0.72, 0.56);
    pec.position.set(sx * 0.11 * b, 0.41, 0.155 * b);
    pec.castShadow = true;
    torso.add(pec);
  }

  // Overlapping martial-arts gi lapel & stitched shoulder panels
  if (bareChest) {
    // Diagonal draped cloth gi wrap across left shoulder & ribs
    const wrapL = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24 * b, 0.205 * b, 0.46, 12, 1, false, Math.PI * 0.1, Math.PI * 1.1)),
      clothMat
    );
    wrapL.position.set(-0.02 * b, 0.25, 0);
    wrapL.rotation.z = -0.18;
    wrapL.scale.set(1.14, 1, 0.84);
    wrapL.castShadow = true;
    torso.add(wrapL);
  } else {
    // Stitched lacquered cuirass breastplate for Akira / Raiden
    const plate = new THREE.Mesh(
      trackGeo(makeLathe([[0.19 * b, 0.2], [0.245 * b, 0.36], [0.22 * b, 0.49]], 14, 1.18, 0.86)),
      armorMat
    );
    plate.position.set(0, 0, 0.015);
    plate.castShadow = true;
    torso.add(plate);
  }

  // Crossed leather harness / collar trim
  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.125 * b, 0.024, 8, 18)), brassMat);
  collar.rotation.x = Math.PI * 0.46;
  collar.position.set(0, 0.555, 0.01);
  torso.add(collar);

  // Smooth curved leather chest harness hugging the torso (zero boxy blocks)
  const strap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.245 * b, 0.021, 8, 22, Math.PI * 1.15)),
    leatherMat
  );
  strap.position.set(0, 0.32, 0.015);
  strap.rotation.set(0.32, -0.35, -0.78);
  strap.scale.set(0.95, 1.12, 0.78);
  torso.add(strap);

  if (profile.headStyle === 'monk') {
    // Heavy carved iron-and-wood prayer bead necklace
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const bead = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.032, 10, 8)),
        i % 3 === 0 ? brassMat : leatherMat
      );
      bead.position.set(Math.cos(a) * 0.19 * b, 0.45 + Math.sin(a) * 0.08, Math.sin(a) * 0.19 * b + 0.03);
      bead.castShadow = true;
      torso.add(bead);
    }
  }

  // --- Detailed Anatomical Human Head ---
  const head = new THREE.Group();
  head.position.set(0, 0.61, 0.01);
  torso.add(head);

  const neckGeo = trackGeo(
    makeLathe(
      [
        [0.098 * b, -0.02],
        [0.072 * b, 0.04],
        [0.075 * b, 0.095],
      ],
      12
    )
  );
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.castShadow = true;
  head.add(neck);

  // Sculpted cranium, cheekbones & jaw
  const headGeo = trackGeo(
    makeLathe(
      [
        [0.02, 0.055], // chin tip
        [0.082, 0.085], // jaw
        [0.118, 0.155], // cheeks
        [0.128, 0.225], // brow/temples
        [0.118, 0.288], // upper forehead
        [0.068, 0.325], // crown
        [0.01, 0.338],
      ],
      16,
      0.92,
      1.08
    )
  );
  const skull = new THREE.Mesh(headGeo, skinMat);
  skull.castShadow = true;
  head.add(skull);

  // Nose bridge & ears for realistic human profile silhouette
  const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.065, 6)), skinMat);
  nose.rotation.x = Math.PI * 0.18;
  nose.position.set(0, 0.175, 0.132);
  head.add(nose);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 8)), skinMat);
    ear.scale.set(0.42, 1.0, 0.72);
    ear.position.set(sx * 0.118, 0.185, -0.005);
    head.add(ear);

    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.013, 8, 8)), eyeMat);
    eye.position.set(sx * 0.044, 0.205, 0.114);
    head.add(eye);

    const eyebrow = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.007, 0.036, 4, 6)), hairMat);
    eyebrow.position.set(sx * 0.045, 0.228, 0.118);
    eyebrow.rotation.z = Math.PI / 2 + sx * -0.14;
    head.add(eyebrow);
  }

  // Smooth anatomical lip / mouth ridge
  const mouth = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.006, 0.036, 4, 6)), leatherMat);
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, 0.122, 0.116);
  head.add(mouth);

  // Headgear / Hair flowing spring anchors
  const tailA = new THREE.Group();
  tailA.position.set(-0.04, 0.24, -0.135);
  head.add(tailA);
  const tailB = new THREE.Group();
  tailB.position.set(0.04, 0.24, -0.135);
  head.add(tailB);

  // Hair material tinted per fighter profile for distinct 10-fighter identities
  hairMat.color.setHex(isShadowMaster ? 0x101014 : profile.hairColor);

  if (profile.headStyle === 'headband') {
    // Textured swept hair cap + topknot + trailing crimson hachimaki headband
    const hairCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.138, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hairMat
    );
    hairCap.scale.set(0.95, 1.0, 1.08);
    hairCap.position.set(0, 0.215, -0.015);
    hairCap.rotation.x = -0.18;
    hairCap.castShadow = true;
    head.add(hairCap);

    const bun = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 10, 8)), hairMat);
    bun.position.set(0, 0.34, -0.06);
    head.add(bun);

    const bandMat = isShadowMaster ? brassMat : trackMat(new THREE.MeshStandardMaterial({ color: 0xb82e28, roughness: 0.78 }));
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.128, 0.019, 8, 22)), bandMat);
    band.rotation.x = Math.PI / 2 - 0.1;
    band.position.set(0, 0.25, 0.0);
    head.add(band);

    const tGeo = trackGeo(new THREE.BoxGeometry(0.044, 0.01, 0.44));
    tGeo.translate(0, 0, -0.22);
    const tMeshA = new THREE.Mesh(tGeo, bandMat);
    tMeshA.rotation.y = 0.2;
    tailA.add(tMeshA);
    const tGeo2 = trackGeo(new THREE.BoxGeometry(0.038, 0.01, 0.34));
    tGeo2.translate(0, 0, -0.17);
    const tMeshB = new THREE.Mesh(tGeo2, bandMat);
    tMeshB.rotation.y = -0.25;
    tailB.add(tMeshB);
  } else if (profile.headStyle === 'buzz' || profile.headStyle === 'fade') {
    // Tight cropped street-fighter fade/buzz hair + subtle beard stubble
    const cap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.131, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      hairMat
    );
    cap.scale.set(0.94, 0.96, 1.07);
    cap.position.set(0, 0.22, -0.012);
    head.add(cap);
    if (profile.headStyle === 'fade') {
      const beard = new THREE.Mesh(
        trackGeo(makeLathe([[0.025, -0.06], [0.064, -0.02], [0.074, 0.032]], 10, 0.95, 0.62)),
        hairMat
      );
      beard.position.set(0, 0.085, 0.062);
      head.add(beard);
    }
  } else if (profile.headStyle === 'ponytail') {
    // Sleek braided ponytail athlete hair with gold hair tie
    const cap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.135, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hairMat
    );
    cap.scale.set(0.94, 1.0, 1.08);
    cap.position.set(0, 0.215, -0.014);
    cap.rotation.x = -0.18;
    head.add(cap);
    const tie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.032, 0.01, 6, 12)), brassMat);
    tie.position.set(0, 0.28, -0.135);
    head.add(tie);
    const ponyGeo = trackGeo(new THREE.CapsuleGeometry(0.028, 0.34, 4, 8));
    ponyGeo.translate(0, -0.17, -0.04);
    const pony = new THREE.Mesh(ponyGeo, hairMat);
    tailA.position.set(0, 0.28, -0.135);
    tailA.add(pony);
  } else if (profile.headStyle === 'slick' || profile.headStyle === 'champion') {
    // Swept-back slicked hair + trimmed jawline beard
    const cap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.139, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat
    );
    cap.scale.set(0.95, 1.06, 1.11);
    cap.position.set(0, 0.222, -0.024);
    cap.rotation.x = -0.26;
    head.add(cap);
    const beard = new THREE.Mesh(
      trackGeo(makeLathe([[0.02, -0.055], [0.06, -0.015], [0.072, 0.035]], 10, 0.94, 0.62)),
      hairMat
    );
    beard.position.set(0, 0.088, 0.064);
    head.add(beard);
    if (profile.headStyle === 'champion') {
      // Gold embroidered champion high collar trim
      const crownBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.136, 0.016, 8, 22)), brassMat);
      crownBand.rotation.x = Math.PI / 2 - 0.14;
      crownBand.position.set(0, 0.258, -0.005);
      head.add(crownBand);
    }
  } else if (profile.headStyle === 'ronin') {
    // Long samurai knot half-up hair + trailing dark locks
    const cap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.138, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat
    );
    cap.scale.set(0.96, 1.02, 1.1);
    cap.position.set(0, 0.215, -0.02);
    head.add(cap);
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 8)), hairMat);
    knot.position.set(0, 0.355, -0.06);
    head.add(knot);
    const lockGeo = trackGeo(new THREE.CapsuleGeometry(0.026, 0.24, 4, 8));
    lockGeo.translate(0, -0.12, 0);
    tailA.add(new THREE.Mesh(lockGeo, hairMat));
    tailB.add(new THREE.Mesh(lockGeo, hairMat));
  } else if (profile.headStyle === 'monk') {
    // Weathered scarred monk head with short braided beard & bronze brow band
    const beard = new THREE.Mesh(
      trackGeo(makeLathe([[0.015, -0.075], [0.058, -0.02], [0.072, 0.045]], 10, 0.9, 0.65)),
      hairMat
    );
    beard.position.set(0, 0.075, 0.065);
    head.add(beard);

    const browBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.124, 0.014, 8, 20)), brassMat);
    browBand.rotation.x = Math.PI / 2 - 0.08;
    browBand.position.set(0, 0.245, 0.005);
    head.add(browBand);
  } else if (profile.headStyle === 'kabuto') {
    // Sculpted gilded samurai helmet with curved crescent maedate horns
    const helm = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.156, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      armorMat
    );
    helm.scale.set(0.96, 1.0, 1.08);
    helm.position.set(0, 0.22, -0.01);
    helm.castShadow = true;
    head.add(helm);

    const neckGuard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.165, 0.22, 0.12, 14, 1, true, Math.PI * 0.55, Math.PI * 0.9)),
      brassMat
    );
    neckGuard.position.set(0, 0.13, -0.02);
    head.add(neckGuard);

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.02, 0.26, 6)), brassMat);
      horn.position.set(sx * 0.088, 0.36, 0.105);
      horn.rotation.set(0.18, 0, sx * -0.52);
      head.add(horn);
    }
    const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.032, 0)), brassMat);
    gem.position.set(0, 0.295, 0.145);
    head.add(gem);
  } else {
    // Raiden: Fierce sculpted horned Oni war-mask & flowing dark mane
    const mane = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65)),
      hairMat
    );
    mane.scale.set(1.06, 1.08, 1.12);
    mane.position.set(0, 0.22, -0.03);
    mane.castShadow = true;
    head.add(mane);

    const mask = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.132, 0.108, 0.13, 12, 1, false, -Math.PI * 0.5, Math.PI)),
      brassMat
    );
    mask.position.set(0, 0.145, 0.025);
    head.add(mask);

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.028, 0.21, 8)), wrapMat);
      horn.position.set(sx * 0.092, 0.345, 0.07);
      horn.rotation.set(0.32, 0, sx * -0.34);
      head.add(horn);
    }
  }

  // --- Muscular Sculpted Arms & Articulated Hand Wraps / Fingers ---
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.315 * b, 0.46, 0);
    torso.add(arm);

    // Rounded deltoid shoulder muscle
    const deltoid = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.088 * b, 12, 10)),
      bareChest ? skinMat : darkClothMat
    );
    deltoid.scale.set(0.95, 1.15, 0.96);
    deltoid.position.set(side * 0.015, -0.02, 0);
    deltoid.castShadow = true;
    arm.add(deltoid);

    // Optional stitched shoulder pauldron for armored fighters
    if (profile.shoulderStyle !== 'sleek' && !bareChest) {
      const pauldron = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.125 * b, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        armorMat
      );
      pauldron.position.set(side * 0.025, 0.03, 0);
      pauldron.rotation.z = side * -0.45;
      pauldron.castShadow = true;
      arm.add(pauldron);
      const trim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.12 * b, 0.012, 6, 16)), brassMat);
      trim.rotation.x = Math.PI / 2;
      trim.rotation.y = side * -0.45;
      trim.position.set(side * 0.028, 0.022, 0);
      arm.add(trim);
    }

    // Muscular sculpted bicep / upper arm
    const upperArmGeo = trackGeo(
      makeLathe(
        [
          [0.056 * b, -0.3],
          [0.072 * b, -0.17], // bicep peak
          [0.068 * b, -0.05],
          [0.058 * b, 0.0],
        ],
        12
      )
    );
    const upperArm = new THREE.Mesh(upperArmGeo, bareChest ? skinMat : darkClothMat);
    upperArm.castShadow = true;
    arm.add(upperArm);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.295, 0);
    arm.add(forearm);

    // Elbow joint sphere so bending stays organic & seamless
    const elbow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.054 * b, 10, 8)), bareChest ? skinMat : darkClothMat);
    forearm.add(elbow);

    // Tapered muscular forearm with cloth wraps
    const forearmGeo = trackGeo(
      makeLathe(
        [
          [0.044 * b, -0.27], // wrist
          [0.058 * b, -0.15],
          [0.064 * b, -0.06], // brachioradialis muscle swell
          [0.053 * b, 0.0],
        ],
        12
      )
    );
    const bareForearm = new THREE.Mesh(forearmGeo, skinMat);
    bareForearm.castShadow = true;
    forearm.add(bareForearm);

    // Cloth hand wrap / bracer
    const bracerGeo = trackGeo(
      makeLathe(
        [
          [0.048 * b, -0.285],
          [0.061 * b, -0.13],
          [0.056 * b, -0.09],
        ],
        12
      )
    );
    const bracer = new THREE.Mesh(bracerGeo, wrapMat);
    bracer.castShadow = true;
    forearm.add(bracer);

    const cuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.052 * b, 0.011, 6, 14)), brassMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.255;
    forearm.add(cuff);

    // Sculpted anatomical palm + 4 articulated curled fingers + opposable thumb (zero boxes!)
    const handMat = isShadowMaster ? brassMat : leatherMat;
    const fist = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.046 * b, 12, 10)),
      handMat
    );
    fist.scale.set(0.92, 1.06, 0.94);
    fist.position.set(0, -0.32, 0.012);
    fist.castShadow = true;
    forearm.add(fist);

    // 4 articulated curled fingers with knuckle bumps
    for (let fIdx = 0; fIdx < 4; fIdx++) {
      const fx = (fIdx - 1.5) * 0.018 * b;
      const fLen = fIdx === 1 || fIdx === 2 ? 0.028 : 0.023;
      const finger = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.0095 * b, fLen * b, 4, 6)),
        isShadowMaster ? brassMat : wrapMat
      );
      finger.position.set(fx, -0.354 - (fIdx === 1 || fIdx === 2 ? 0.004 : 0), 0.036);
      finger.rotation.x = 0.72;
      forearm.add(finger);
    }

    const thumb = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.014 * b, 0.034 * b, 4, 6)),
      handMat
    );
    thumb.position.set(side * -0.042 * b, -0.312, 0.038);
    thumb.rotation.set(0.55, 0, side * 0.42);
    forearm.add(thumb);

    return { arm, forearm, fist };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // --- Detailed Metallic Katana / Blade Weapon (visible in Sword Fighting & Underground No-Rules modes) ---
  const weaponGroup = new THREE.Group();
  weaponGroup.name = 'katana_weapon';
  weaponGroup.position.set(0, -0.325, 0.045);
  // Point blade forward along forearm strike vector
  weaponGroup.rotation.set(Math.PI * 0.44, 0, 0);
  weaponGroup.visible = false;

  const hiltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e191a, roughness: 0.85, metalness: 0.1 }));
  const steelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6ecf2,
      roughness: 0.11,
      metalness: 0.98,
      clearcoat: 0.65,
      clearcoatRoughness: 0.08,
      emissive: 0x6ea3d4,
      emissiveIntensity: 0.06,
    })
  );

  // Tsuka wrapped handle
  const hilt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.019, 0.021, 0.28, 10)), hiltMat);
  hilt.position.y = -0.06;
  weaponGroup.add(hilt);

  // Pommel cap
  const pommel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.02, 0.025, 10)), brassMat);
  pommel.position.y = -0.205;
  weaponGroup.add(pommel);

  // Circular gilded brass tsuba handguard
  const tsuba = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 16)), brassMat);
  tsuba.position.y = 0.082;
  weaponGroup.add(tsuba);

  // Habaki brass blade collar
  const habaki = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.042, 0.018)), brassMat);
  habaki.position.y = 0.105;
  weaponGroup.add(habaki);

  // Gently curved metallic katana blade (tapered dual segments + sharp tip)
  const bladeMain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.68, 0.009)), steelMat);
  bladeMain.position.set(0, 0.455, 0.006);
  bladeMain.rotation.x = -0.02;
  bladeMain.castShadow = true;
  weaponGroup.add(bladeMain);

  const bladeTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.26, 4)), steelMat);
  bladeTip.scale.set(0.9, 1.0, 0.28);
  bladeTip.position.set(0, 0.915, 0.018);
  bladeTip.rotation.x = -0.035;
  weaponGroup.add(bladeTip);

  rightArm.forearm.add(weaponGroup);

  // --- Sculpted Athletic Legs, Knees, Shin Wraps & Strapped Boots ---
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.125 * b, -0.05, 0);
    body.add(leg);

    const thighGeo = trackGeo(
      makeLathe(
        [
          [0.08 * b, -0.44], // knee
          [0.108 * b, -0.22], // quad fullness
          [0.118 * b, -0.05], // upper thigh
          [0.098 * b, 0.02],
        ],
        14
      )
    );
    const thigh = new THREE.Mesh(thighGeo, clothMat);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.44, 0);
    leg.add(shin);

    // Rounded knee cap
    const knee = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.078 * b, 10, 8)), darkClothMat);
    shin.add(knee);

    const calfGeo = trackGeo(
      makeLathe(
        [
          [0.056 * b, -0.43], // ankle
          [0.078 * b, -0.22], // calf swell
          [0.082 * b, -0.08],
          [0.072 * b, 0.0],
        ],
        12
      )
    );
    const greave = new THREE.Mesh(calfGeo, darkClothMat);
    greave.castShadow = true;
    shin.add(greave);

    const shinWrap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.078 * b, 0.062 * b, 0.25, 10)), wrapMat);
    shinWrap.position.y = -0.25;
    shin.add(shinWrap);

    // Curved anatomical metallic shin guard hugging the tibia
    const shinGuard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08 * b, 0.064 * b, 0.25, 10, 1, false, -0.65, 1.3)),
      brassMat
    );
    shinGuard.position.set(0, -0.23, 0.014 * b);
    shin.add(shinGuard);

    const foot = new THREE.Group();
    foot.position.set(0, -0.44, 0);
    shin.add(foot);

    // Rounded leather martial arts boot / foot
    const boot = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.052 * b, 0.14, 6, 10)), leatherMat);
    boot.rotation.x = Math.PI / 2;
    boot.scale.set(1.08, 1.0, 0.78);
    boot.position.set(0, 0.015, 0.068);
    boot.castShadow = true;
    foot.add(boot);

    return { leg, shin, foot };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Soft ground contact shadow disc
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.6 * b, 1.6 * b)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowMap,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    )
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // Telegraph ring for Heavy/Special windups
  const telegraphMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffb84d,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const telegraphRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.45, 0.62, 28)), telegraphMat);
  telegraphRing.position.set(0, 1.25, 0.35);
  telegraphRing.visible = false;
  root.add(telegraphRing);

  // Block guard shield halo
  const guardMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf4c96b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const guardShield = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.28, 0.56, 6)), guardMat);
  guardShield.position.set(0, 1.22, 0.55);
  guardShield.visible = false;
  root.add(guardShield);

  // Rising energy aura cylinder for Special & Parry bursts
  const auraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: profile.energyColor,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const auraMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.72, 1.05, 2.2, 20, 1, true)), auraMat);
  auraMesh.position.set(0, 1.08, 0);
  auraMesh.visible = false;
  root.add(auraMesh);

  return {
    root,
    body,
    pelvis,
    torso,
    head,
    armL: leftArm.arm,
    forearmL: leftArm.forearm,
    fistL: leftArm.fist,
    armR: rightArm.arm,
    forearmR: rightArm.forearm,
    fistR: rightArm.fist,
    legL: leftLeg.leg,
    shinL: leftLeg.shin,
    footL: leftLeg.foot,
    legR: rightLeg.leg,
    shinR: rightLeg.shin,
    footR: rightLeg.foot,
    tailA,
    tailB,
    sashPanels,
    contactShadow,
    telegraphRing,
    telegraphMat,
    guardShield,
    guardMat,
    auraMesh,
    auraMat,
    weaponGroup,
    flashMaterials,
    baseEmissive,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
