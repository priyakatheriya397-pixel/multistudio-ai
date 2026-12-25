import * as THREE from 'three';
import { TextureBundle } from './textures';
import {
  buildCharacter,
  CharacterMaterials,
  CharacterRig,
} from './character';
import { ColliderBox, HOUSE_ORDER, UniformMode } from './types';

export interface AnimatedNpc {
  rig: CharacterRig;
  mode: 'walk_path' | 'chat' | 'seated' | 'teacher' | 'vendor' | 'sports';
  waypoints?: { x: number; z: number }[];
  wpIndex?: number;
  speed?: number;
  baseX: number;
  baseZ: number;
  baseYaw: number;
}

export interface NightFxBundle {
  glassMat: THREE.MeshPhysicalMaterial;
  goldStripMat: THREE.MeshStandardMaterial;
  cyanStripMat: THREE.MeshStandardMaterial;
  lampBulbMat: THREE.MeshStandardMaterial;
  lampLights: THREE.PointLight[];
  festoonMat: THREE.MeshStandardMaterial;
  starPoints: THREE.Points;
  starMat: THREE.PointsMaterial;
}

export interface BuiltCampus {
  group: THREE.Group;
  colliders: ColliderBox[];
  ceilingFans: THREE.Object3D[];
  flagMesh: THREE.Mesh;
  flagBasePos: Float32Array;
  roverBot: THREE.Group;
  football: THREE.Mesh;
  goalZone: ColliderBox;
  npcs: AnimatedNpc[];
  taskMarkers: Record<string, THREE.Group>;
  roofGroups: THREE.Object3D[];
  nightFx: NightFxBundle;
}

export function buildCampus(
  textures: TextureBundle,
  uniformPool: CharacterMaterials,
  initialUniform: UniformMode
): BuiltCampus {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const ceilingFans: THREE.Object3D[] = [];
  const npcs: AnimatedNpc[] = [];
  const taskMarkers: Record<string, THREE.Group> = {};
  const roofGroups: THREE.Object3D[] = [];

  // Shared PBR Materials
  const wallMat = new THREE.MeshStandardMaterial({ map: textures.wallCream, roughness: 0.88, metalness: 0.02 });
  const terracottaMat = new THREE.MeshStandardMaterial({ map: textures.wallTerracotta, roughness: 0.84, metalness: 0.02 });
  const navyTrimMat = new THREE.MeshStandardMaterial({ color: 0x132b4d, roughness: 0.55, metalness: 0.1 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xe2b44b, roughness: 0.35, metalness: 0.72 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.92 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodDesk, roughness: 0.72, metalness: 0.02 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c381f, roughness: 0.75 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2f3b4a, roughness: 0.42, metalness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d8e0, roughness: 0.22, metalness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xaad4f5,
    emissive: 0xffd28a,
    emissiveIntensity: 0,
    roughness: 0.12,
    metalness: 0.08,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const tileFloorMat = new THREE.MeshStandardMaterial({ map: textures.corridorTiles, roughness: 0.68, metalness: 0.03 });
  const juniorWallMat = new THREE.MeshStandardMaterial({ color: 0xf6ebd2, roughness: 0.88 });
  const juniorAccentMat = new THREE.MeshStandardMaterial({ color: 0x3b8c7e, roughness: 0.65 });
  const roofSlateMat = new THREE.MeshStandardMaterial({ color: 0x9b4b38, roughness: 0.86 });

  const addCollider = (cx: number, cz: number, w: number, d: number) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
    });
  };

  const addWall = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material = wallMat,
    collide = true
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (collide) addCollider(x, z, w, d);
    return mesh;
  };

  const addCeilingFan = (x: number, y: number, z: number) => {
    const fan = new THREE.Group();
    fan.position.set(x, y, z);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), chromeMat);
    rod.position.y = 0.24;
    fan.add(rod);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.25 }));
    fan.add(hub);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.4, metalness: 0.35 });
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 0.14), bladeMat);
      const a = (i / 3) * Math.PI * 2;
      b.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
      b.rotation.y = -a;
      fan.add(b);
    }
    group.add(fan);
    ceilingFans.push(fan);
  };

  const addBenchPair = (x: number, z: number, facing: 'north' | 'south' | 'east' | 'west', scale = 1.0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    if (facing === 'south') g.rotation.y = Math.PI;
    else if (facing === 'east') g.rotation.y = -Math.PI / 2;
    else if (facing === 'west') g.rotation.y = Math.PI / 2;
    g.scale.setScalar(scale);

    // Desk top + steel frame
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.06, 0.56), woodMat);
    deskTop.position.set(0, 0.78, -0.25);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    g.add(deskTop);

    const modesty = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.32, 0.04), steelMat);
    modesty.position.set(0, 0.56, -0.46);
    g.add(modesty);

    // Bench seat
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.055, 0.34), woodMat);
    seat.position.set(0, 0.45, 0.30);
    seat.castShadow = true;
    g.add(seat);

    // Backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 0.04), woodMat);
    back.position.set(0, 0.72, 0.46);
    g.add(back);

    // 4 steel legs connecting desk & bench
    [-0.78, 0.78].forEach((lx) => {
      const legFront = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), steelMat);
      legFront.position.set(lx, 0.39, -0.46);
      const legMid = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.76, 0.05), steelMat);
      legMid.position.set(lx, 0.38, -0.02);
      const legBack = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.76, 0.05), steelMat);
      legBack.position.set(lx, 0.38, 0.46);
      const baseRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.98), steelMat);
      baseRail.position.set(lx, 0.03, 0);
      g.add(legFront, legMid, legBack, baseRail);
    });

    // Notebook prop on desk
    const nb = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.02, 0.34),
      new THREE.MeshStandardMaterial({ color: Math.random() > 0.5 ? 0xe0f2fe : 0xfef3c7, roughness: 0.9 })
    );
    nb.position.set(-0.36, 0.82, -0.24);
    nb.rotation.y = 0.08;
    g.add(nb);

    group.add(g);
    return g;
  };

  const addPlaqueMesh = (x: number, y: number, z: number, rotY: number, label: string, sub = '', w = 2.6, h = 0.8) => {
    const tex = textures.makePlaque(label, sub);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.12 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    group.add(mesh);
    return mesh;
  };

  // =========================================================
  // 1. GROUND TERRAIN, GANGAPUR ROAD & NATURAL PERIMETER
  // =========================================================
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(280, 260),
    new THREE.MeshStandardMaterial({ map: textures.outerGrass, roughness: 0.96 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Gangapur Road outside South Main Gate
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 12),
    new THREE.MeshStandardMaterial({ map: textures.roadAsphalt, roughness: 0.88 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.01, 60);
  road.receiveShadow = true;
  group.add(road);

  // Sidewalk curb
  const curb = new THREE.Mesh(new THREE.BoxGeometry(160, 0.18, 2.8), new THREE.MeshStandardMaterial({ color: 0xc2bcb2, roughness: 0.88 }));
  curb.position.set(0, 0.08, 53.4);
  curb.receiveShadow = true;
  group.add(curb);

  // Soft distant Uttarakhand / Terai green hills ring for horizon framing
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x628575, roughness: 0.98 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dist = 112 + (i % 3) * 14;
    const h = 12 + (i % 4) * 5;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 3) * 8, h, 8), hillMat);
    hill.position.set(Math.cos(a) * dist, h / 2 - 2.5, Math.sin(a) * dist);
    hill.scale.set(1.5, 1, 0.9);
    group.add(hill);
  }

  // Campus Perimeter Boundary Wall (North, East, West, South with Gate opening)
  const bWallH = 2.6;
  // North wall
  addWall(0, -34, 138, bWallH, 0.6, wallMat);
  // West wall
  addWall(-69, 9, 0.6, bWallH, 86, wallMat);
  // East wall
  addWall(69, 9, 0.6, bWallH, 86, wallMat);
  // South wall left & right of main entrance gate (gap x: -6..+6)
  addWall(-37.5, 52, 63, bWallH, 0.6, wallMat);
  addWall(37.5, 52, 63, bWallH, 0.6, wallMat);

  // Decorative terracotta coping + wrought iron grille bars on South front wall
  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x162235, metalness: 0.6, roughness: 0.4 });
  [-37.5, 37.5].forEach((cx) => {
    const coping = new THREE.Mesh(new THREE.BoxGeometry(63, 0.16, 0.78), terracottaMat);
    coping.position.set(cx, bWallH + 0.08, 52);
    group.add(coping);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(62, 0.08, 0.08), grilleMat);
    rail.position.set(cx, bWallH + 0.75, 52);
    group.add(rail);
  });

  // =========================================================
  // 2. GRAND MAIN ENTRANCE GATE ("JAYCEES PUBLIC SCHOOL, RUDRAPUR")
  // =========================================================
  const gateGroup = new THREE.Group();
  [-6.4, 6.4].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 6.6, 1.7), terracottaMat);
    pillar.position.set(px, 3.3, 52);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    gateGroup.add(pillar);
    addCollider(px, 52, 1.7, 1.7);

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 2.0), wallMat);
    base.position.set(px, 0.55, 52);
    gateGroup.add(base);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.45, 2.15), goldTrimMat);
    cap.position.set(px, 6.75, 52);
    gateGroup.add(cap);
  });

  // Arch lintel spanning the gate with high-res JPS sign on BOTH front & back
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(14.8, 2.6, 1.25), navyTrimMat);
  archBeam.position.set(0, 7.6, 52);
  archBeam.castShadow = true;
  gateGroup.add(archBeam);

  const archCap = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.28, 1.55), goldTrimMat);
  archCap.position.set(0, 8.95, 52);
  gateGroup.add(archCap);

  const gateSignMat = new THREE.MeshStandardMaterial({ map: textures.mainGateSign, roughness: 0.38, metalness: 0.1 });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 2.2), gateSignMat);
  signFront.position.set(0, 7.6, 52.66);
  gateGroup.add(signFront);
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 2.2), gateSignMat);
  signBack.position.set(0, 7.6, 51.34);
  signBack.rotation.y = Math.PI;
  gateGroup.add(signBack);

  // Open wrought-iron gate leaves
  [-5.2, 5.2].forEach((gx, idx) => {
    const leaf = new THREE.Group();
    leaf.position.set(gx, 0, 51.2);
    leaf.rotation.y = idx === 0 ? -Math.PI * 0.42 : Math.PI * 0.42;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.9, 0.1), grilleMat);
    frame.position.set(idx === 0 ? 2.2 : -2.2, 1.5, 0);
    // Keep it sleek & open look with bars
    frame.visible = false;
    leaf.add(frame);
    const barCount = 8;
    for (let i = 0; i <= barCount; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.0, 6), grilleMat);
      b.position.set((idx === 0 ? 1 : -1) * (i * 0.55), 1.55, 0);
      leaf.add(b);
    }
    const crossTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 0.1), goldTrimMat);
    crossTop.position.set((idx === 0 ? 1 : -1) * 2.2, 2.95, 0);
    const crossBot = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 0.1), grilleMat);
    crossBot.position.set((idx === 0 ? 1 : -1) * 2.2, 0.45, 0);
    leaf.add(crossTop, crossBot);
    gateGroup.add(leaf);
  });

  // Security guard cabin on East side of Gate
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 2.4), wallMat);
  cabin.position.set(9.4, 1.4, 49.4);
  cabin.castShadow = true;
  gateGroup.add(cabin);
  addCollider(9.4, 49.4, 2.6, 2.4);
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 3.0), terracottaMat);
  cabinRoof.position.set(9.4, 2.92, 49.4);
  gateGroup.add(cabinRoof);
  const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 0.1), glassMat);
  cabinWin.position.set(9.4, 1.75, 50.62);
  gateGroup.add(cabinWin);

  group.add(gateGroup);

  // =========================================================
  // 3. CENTRAL COURTYARD, FLAG MAST & ASSEMBLY STAGE
  // =========================================================
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 48),
    new THREE.MeshStandardMaterial({ map: textures.courtyardPavers, roughness: 0.85 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.01, 26);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Entrance driveway strip from Gangapur Road to plaza
  const driveway = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 12),
    new THREE.MeshStandardMaterial({ map: textures.courtyardPavers, roughness: 0.86 })
  );
  driveway.rotation.x = -Math.PI / 2;
  driveway.position.set(0, 0.015, 49);
  driveway.receiveShadow = true;
  group.add(driveway);

  // Decorative landscaped flowerbed rings on either side of flag plaza
  const addGardenIsland = (gx: number, gz: number, rx: number, rz: number) => {
    const curbMesh = new THREE.Mesh(new THREE.BoxGeometry(rx + 0.5, 0.26, rz + 0.5), terracottaMat);
    curbMesh.position.set(gx, 0.13, gz);
    curbMesh.receiveShadow = true;
    group.add(curbMesh);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(rx, 0.28, rz), new THREE.MeshStandardMaterial({ color: 0x4b7f3e, roughness: 0.96 }));
    soil.position.set(gx, 0.14, gz);
    soil.receiveShadow = true;
    group.add(soil);
    // Marigold blossoms
    const flowerGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.8 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.8 });
    for (let i = 0; i < 8; i++) {
      const f = new THREE.Mesh(flowerGeo, i % 2 === 0 ? marigoldMat : orangeMat);
      f.position.set(gx + (i - 3.5) * (rx / 9), 0.34, gz + ((i % 2) * 0.8 - 0.4));
      group.add(f);
    }
  };
  addGardenIsland(-13, 30, 8, 3.2);
  addGardenIsland(13, 30, 8, 3.2);
  addGardenIsland(-13, 14, 8, 3.2);
  addGardenIsland(13, 14, 8, 3.2);

  // Central Flag Mast with waving Indian Tricolor
  const flagPlinth1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.32, 8), terracottaMat);
  flagPlinth1.position.set(0, 0.16, 22);
  flagPlinth1.receiveShadow = true;
  group.add(flagPlinth1);
  const flagPlinth2 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.42, 8), wallMat);
  flagPlinth2.position.set(0, 0.52, 22);
  group.add(flagPlinth2);
  addCollider(0, 22, 1.8, 1.8);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 10.5, 12), chromeMat);
  mast.position.set(0, 5.8, 22);
  mast.castShadow = true;
  group.add(mast);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), goldTrimMat);
  finial.position.set(0, 11.15, 22);
  group.add(finial);

  const flagGeo = new THREE.PlaneGeometry(3.6, 2.25, 14, 6);
  flagGeo.translate(1.8, 0, 0);
  const flagBasePos = new Float32Array((flagGeo.attributes.position as THREE.BufferAttribute).array);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({
      map: textures.indianFlag,
      roughness: 0.72,
      side: THREE.DoubleSide,
    })
  );
  flagMesh.position.set(0.08, 9.55, 22);
  flagMesh.castShadow = true;
  group.add(flagMesh);

  // Morning Assembly Stage Podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 0.75), darkWoodMat);
  podium.position.set(0, 0.575, 17.5);
  podium.castShadow = true;
  group.add(podium);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), steelMat);
  mic.position.set(0, 1.32, 17.35);
  group.add(mic);

  // Brass school bell stand by Senior Wing portico entrance
  const bellStand = new THREE.Group();
  bellStand.position.set(5.5, 0, 3.2);
  const bPost1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), steelMat);
  bPost1.position.set(-0.35, 1.05, 0);
  const bPost2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), steelMat);
  bPost2.position.set(0.35, 1.05, 0);
  const bBar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.08), steelMat);
  bBar.position.set(0, 2.08, 0);
  const bell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.24, 0.28, 16),
    goldTrimMat
  );
  bell.position.set(0, 1.82, 0);
  bellStand.add(bPost1, bPost2, bBar, bell);
  group.add(bellStand);

  // =========================================================
  // 4. MAIN ACADEMIC CORRIDOR & SENIOR WING (Classes VIII–XII + Library)
  // =========================================================
  const corridorFloor = new THREE.Mesh(
    new THREE.BoxGeometry(98, 0.14, 6.4),
    tileFloorMat
  );
  corridorFloor.position.set(-1, 0.02, -1);
  corridorFloor.receiveShadow = true;
  group.add(corridorFloor);

  // Corridor roof overhang & front columns (open south side for sunlight!)
  const corrRoof = new THREE.Mesh(new THREE.BoxGeometry(98, 0.36, 6.6), ceilingMat);
  corrRoof.position.set(-1, 4.95, -1);
  corrRoof.castShadow = true;
  group.add(corrRoof);
  roofGroups.push(corrRoof);

  // Senior Wing North fascia banner
  const seniorFascia = new THREE.Mesh(new THREE.BoxGeometry(94, 1.25, 0.55), navyTrimMat);
  seniorFascia.position.set(0, 5.55, 2.05);
  group.add(seniorFascia);
  const seniorSign = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 1.15),
    new THREE.MeshStandardMaterial({ map: textures.makeSign('SENIOR WING', 'CLASSES VIII – XII & LIBRARY', '#10284a', '#fff8eb', '#e8b949', 1024, 160), roughness: 0.4 })
  );
  seniorSign.position.set(0, 5.55, 2.34);
  group.add(seniorSign);

  // Corridor colonnade pillars facing courtyard
  for (let px = -46; px <= 46; px += 10) {
    if (Math.abs(px) < 4.5) continue; // Grand wide center entrance!
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.85, 0.65), wallMat);
    col.position.set(px, 2.42, 1.85);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);
    addCollider(px, 1.85, 0.65, 0.65);

    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.55, 0.84), terracottaMat);
    colBase.position.set(px, 0.27, 1.85);
    group.add(colBase);
  }
  // Notice boards mounted along corridor exterior pillars
  const noticeMat = new THREE.MeshStandardMaterial({ map: textures.noticeBoard, roughness: 0.7 });
  const nb1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 0.12), noticeMat);
  nb1.position.set(-16, 1.8, 1.48);
  nb1.rotation.y = Math.PI;
  const nb2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 0.12), noticeMat);
  nb2.position.set(14, 1.8, 1.48);
  nb2.rotation.y = Math.PI;
  group.add(nb1, nb2);

  // Corridor ceiling fans
  for (let fx = -40; fx <= 40; fx += 13) {
    addCeilingFan(fx, 4.35, -1);
  }

  // Grand Center Portico framing in front of Senior Wing
  [-5.2, 5.2].forEach((px) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.9, 0.95), terracottaMat);
    p.position.set(px, 2.95, 4.4);
    p.castShadow = true;
    group.add(p);
    addCollider(px, 4.4, 0.95, 0.95);
  });
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.55, 4.8), navyTrimMat);
  porticoRoof.position.set(0, 6.0, 3.2);
  porticoRoof.castShadow = true;
  group.add(porticoRoof);
  const porticoTitle = new THREE.Mesh(
    new THREE.PlaneGeometry(11.4, 1.3),
    new THREE.MeshStandardMaterial({ map: textures.makeSign('JAYCEES PUBLIC SCHOOL', 'GANGAPUR ROAD · RUDRAPUR', '#10284a', '#fff9eb', '#e5b950', 1024, 180), roughness: 0.35 })
  );
  porticoTitle.position.set(0, 6.65, 5.62);
  const porticoBack = new THREE.Mesh(new THREE.BoxGeometry(12.4, 1.5, 0.3), navyTrimMat);
  porticoBack.position.set(0, 6.65, 5.45);
  group.add(porticoBack, porticoTitle);

  // Helper to construct a rich walk-in Senior Wing classroom
  const buildClassroom = (
    xMin: number,
    xMax: number,
    label: string,
    sub: string,
    boardHeading: string,
    boardLines: string[],
    diagram: 'math' | 'science' | 'english' | 'history' | 'trig' | 'physics',
    seedBase: number,
    withTeacher = true
  ) => {
    const cx = (xMin + xMax) / 2;
    const width = xMax - xMin;
    const zNorth = -16;
    const zSouth = -4;
    const cz = (zNorth + zSouth) / 2;
    const depth = zSouth - zNorth; // 12m
    const h = 4.8;
    const doorW = 3.0;
    const segW = (width - doorW) / 2;

    // Floor
    const fl = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), tileFloorMat);
    fl.position.set(cx, 0.02, cz);
    fl.receiveShadow = true;
    group.add(fl);

    // Ceiling
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.25, depth), ceilingMat);
    ceil.position.set(cx, h, cz);
    group.add(ceil);
    roofGroups.push(ceil);

    // North wall (with chalkboard)
    addWall(cx, zNorth, width, h, 0.38, wallMat);
    // Side walls
    addWall(xMin, cz, 0.36, h, depth, wallMat);
    addWall(xMax, cz, 0.36, h, depth, wallMat);
    // South wall split for wide open doorway
    addWall(xMin + segW / 2, zSouth, segW, h, 0.38, wallMat);
    addWall(xMax - segW / 2, zSouth, segW, h, 0.38, wallMat);
    // Door lintel & wood frame
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.2, 1.85, 0.42), wallMat);
    lintel.position.set(cx, h - 0.92, zSouth);
    group.add(lintel);
    // Brass doorway jambs
    [-doorW / 2, doorW / 2].forEach((ox) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.95, 0.46), darkWoodMat);
      jamb.position.set(cx + ox, 1.48, zSouth);
      group.add(jamb);
    });

    // Crisp Door Plaque right above the classroom doorway facing South into corridor
    addPlaqueMesh(cx, 3.38, zSouth + 0.26, 0, label, sub, 2.9, 0.82);

    // Front glass window next to door for airy look
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 0.46), glassMat);
    winFrame.position.set(xMin + segW / 2, 2.2, zSouth);
    group.add(winFrame);

    // Green Chalkboard on North wall
    const boardTex = textures.makeChalkboard(boardHeading, boardLines, diagram);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 2.25, 0.12),
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.72 })
    );
    board.position.set(cx, 2.25, zNorth + 0.26);
    group.add(board);

    // Teacher's podium & chair
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.86, 0.85), woodMat);
    desk.position.set(cx + 2.4, 0.45, zNorth + 2.3);
    desk.castShadow = true;
    group.add(desk);
    addCollider(cx + 2.4, zNorth + 2.3, 1.8, 0.85);

    // Warm interior ceiling panel light strip (emissive visual only, low draw cost!)
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff8e6,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const tube1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.14), tubeMat);
    tube1.position.set(cx - 2.6, h - 0.18, cz);
    const tube2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.14), tubeMat);
    tube2.position.set(cx + 2.6, h - 0.18, cz);
    group.add(tube1, tube2);

    // Ceiling fans
    addCeilingFan(cx - 2.4, h - 0.56, cz);
    addCeilingFan(cx + 2.4, h - 0.56, cz);

    // 2×2 grid of wooden dual benches + seated animated JPS students!
    const rowZs = [zNorth + 4.8, zNorth + 7.2];
    const colXs = [cx - 2.7, cx + 2.2];
    let sCount = 0;
    rowZs.forEach((rz, ri) => {
      colXs.forEach((rx, ci) => {
        // Keep doorway aisle crystal clear
        addBenchPair(rx, rz, 'north');
        // Place 1–2 seated students per dual bench
        const studentPositions = (ri + ci) % 2 === 0 ? [-0.42, 0.42] : [0.0];
        studentPositions.forEach((ox) => {
          const rig = buildCharacter({
            role: 'student',
            gender: (seedBase + sCount) % 2 === 0 ? 'boy' : 'girl',
            seed: seedBase + sCount * 3,
            houseId: HOUSE_ORDER[(seedBase + sCount) % 4],
            withBackpack: false,
            uniformMode: initialUniform,
            uniformPool,
          });
          rig.root.position.set(rx + ox, 0.05, rz + 0.3);
          rig.root.rotation.y = Math.PI; // Facing North chalkboard
          rig.isSeated = true;
          group.add(rig.root);
          npcs.push({
            rig,
            mode: 'seated',
            baseX: rx + ox,
            baseZ: rz + 0.3,
            baseYaw: Math.PI,
          });
          sCount++;
        });
      });
    });

    if (withTeacher) {
      const teacher = buildCharacter({
        role: 'teacher',
        gender: seedBase % 2 === 0 ? 'girl' : 'boy',
        seed: seedBase + 19,
        uniformPool,
      });
      teacher.root.position.set(cx - 1.2, 0.08, zNorth + 2.1);
      teacher.root.rotation.y = 0; // Facing students
      group.add(teacher.root);
      npcs.push({
        rig: teacher,
        mode: 'teacher',
        baseX: cx - 1.2,
        baseZ: zNorth + 2.1,
        baseYaw: 0,
      });
    }
  };

  buildClassroom(-44, -32, 'CLASS VIII-A', 'Mathematics', 'LINEAR EQUATIONS', ['1.  3x − 7 = 14', '2.  Find x = ?', '3.  Area of triangle = ½bh', 'HW: Ex 2.3 Q1–Q6'], 'math', 10);
  buildClassroom(-32, -20, 'CLASS VIII-B', 'English', 'ENGLISH GRAMMAR', ['Topic: Active & Passive Voice', '• She wrote a poem.', '• A poem was written by her.', 'Read: The Summit Within'], 'english', 25);
  buildClassroom(-20, -8, 'CLASS IX-A', 'Science', 'ATOMIC STRUCTURE', ['Proton (+), Neutron (0), e⁻ (−)', 'Force:  F = m × a', 'Law of Conservation of Mass'], 'science', 40);
  buildClassroom(-8, 4, 'CLASS IX-B', 'Social Science', 'INDIA & PHYSIOGRAPHY', ['• Himalayan Foothills (Terai)', '• Rudrapur · Udham Singh Nagar', '• Monsoon Climate System'], 'history', 55);
  buildClassroom(4, 16, 'CLASS X-A', 'Board Prep', 'TRIGONOMETRY', ['sin²θ + cos²θ = 1', 'tan θ = sin θ / cos θ', 'Pre-Board Exam: Next Monday'], 'trig', 70);
  buildClassroom(16, 30, 'CLASS XI & XII', 'Senior Secondary', 'PROJECTILE MOTION', ['H = u² sin²θ / 2g', 'R = u² sin 2θ / g', 'PCM / PCB / Commerce'], 'physics', 85);

  // CENTRAL LIBRARY (x: 30..46, z: -16..-4)
  {
    const xMin = 30;
    const xMax = 46;
    const cx = 38;
    const zNorth = -16;
    const zSouth = -4;
    const cz = -10;
    const h = 4.8;
    const width = 16;
    const doorW = 3.2;
    const segW = (width - doorW) / 2;

    const fl = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, 12), tileFloorMat);
    fl.position.set(cx, 0.02, cz);
    fl.receiveShadow = true;
    group.add(fl);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.25, 12), ceilingMat);
    ceil.position.set(cx, h, cz);
    group.add(ceil);
    roofGroups.push(ceil);

    addWall(cx, zNorth, width, h, 0.38, wallMat);
    addWall(xMin, cz, 0.36, h, 12, wallMat);
    addWall(xMax, cz, 0.36, h, 12, wallMat);
    addWall(xMin + segW / 2, zSouth, segW, h, 0.38, wallMat);
    addWall(xMax - segW / 2, zSouth, segW, h, 0.38, wallMat);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.2, 1.85, 0.42), wallMat);
    lintel.position.set(cx, h - 0.92, zSouth);
    group.add(lintel);

    addPlaqueMesh(cx, 3.38, zSouth + 0.26, 0, 'LIBRARY', 'Silence Please · Reading Hall', 3.4, 0.85);
    addCeilingFan(cx - 3.5, h - 0.56, cz);
    addCeilingFan(cx + 3.5, h - 0.56, cz);

    // Tall Bookshelves against North & East walls
    const shelfMat = new THREE.MeshStandardMaterial({ map: textures.bookShelves, roughness: 0.72 });
    [33.2, 38, 42.8].forEach((bx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.1, 0.7), shelfMat);
      shelf.position.set(bx, 1.55, zNorth + 0.7);
      shelf.castShadow = true;
      group.add(shelf);
    });
    const eastShelf = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.1, 6.2), shelfMat);
    eastShelf.position.set(xMax - 0.75, 1.55, cz);
    group.add(eastShelf);

    // Librarian issue counter
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.9), darkWoodMat);
    counter.position.set(cx, 0.525, zNorth + 3.2);
    counter.castShadow = true;
    group.add(counter);
    addCollider(cx, zNorth + 3.2, 3.2, 0.9);

    // Reading tables
    [cx - 4.4, cx + 3.6].forEach((tx) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.76, 1.4), woodMat);
      table.position.set(tx, 0.38, -7.8);
      table.castShadow = true;
      group.add(table);
      addCollider(tx, -7.8, 2.6, 1.4);
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }));
      book.position.set(tx - 0.3, 0.79, -7.7);
      group.add(book);
    });

    // Librarian NPC
    const lib = buildCharacter({ role: 'teacher', gender: 'girl', seed: 103, uniformPool });
    lib.root.position.set(cx, 0.08, zNorth + 2.2);
    group.add(lib.root);
    npcs.push({ rig: lib, mode: 'teacher', baseX: cx, baseZ: zNorth + 2.2, baseYaw: 0 });
  }

  // =========================================================
  // 5. JUNIOR WING (West of Courtyard, x: -44..-30, z: +2..+26)
  // =========================================================
  const buildSideWingRoom = (
    xMin: number,
    xMax: number,
    zMin: number,
    zMax: number,
    doorSide: 'east' | 'west',
    label: string,
    sub: string,
    wallM: THREE.Material,
    customBuild: (cx: number, cz: number) => void
  ) => {
    const cx = (xMin + xMax) / 2;
    const cz = (zMin + zMax) / 2;
    const w = xMax - xMin;
    const d = zMax - zMin;
    const h = 4.6;
    const doorW = 3.2;
    const segD = (d - doorW) / 2;

    const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), tileFloorMat);
    fl.position.set(cx, 0.02, cz);
    fl.receiveShadow = true;
    group.add(fl);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), ceilingMat);
    ceil.position.set(cx, h, cz);
    group.add(ceil);
    roofGroups.push(ceil);

    // North & South walls
    addWall(cx, zMin, w, h, 0.38, wallM);
    addWall(cx, zMax, w, h, 0.38, wallM);

    const doorX = doorSide === 'east' ? xMax : xMin;
    const backX = doorSide === 'east' ? xMin : xMax;
    addWall(backX, cz, 0.38, h, d, wallM);
    addWall(doorX, zMin + segD / 2, 0.38, h, segD, wallM);
    addWall(doorX, zMax - segD / 2, 0.38, h, segD, wallM);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.7, doorW + 0.2), wallM);
    lintel.position.set(doorX, h - 0.85, cz);
    group.add(lintel);

    const rotY = doorSide === 'east' ? Math.PI / 2 : -Math.PI / 2;
    const signX = doorSide === 'east' ? doorX + 0.28 : doorX - 0.28;
    addPlaqueMesh(signX, 3.35, cz, rotY, label, sub, 3.6, 0.85);

    addCeilingFan(cx, h - 0.56, cz);
    customBuild(cx, cz);
  };

  // Junior Wing Fascia
  const jFascia = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.15, 24.4), juniorAccentMat);
  jFascia.position.set(-29.8, 5.2, 14);
  group.add(jFascia);
  const jSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 1.05),
    new THREE.MeshStandardMaterial({ map: textures.makeSign('JUNIOR WING', 'CLASSES I – V', '#1f5e56', '#fefce8', '#f5c75d', 768, 140), roughness: 0.45 })
  );
  jSign.position.set(-29.48, 5.2, 14);
  jSign.rotation.y = Math.PI / 2;
  group.add(jSign);

  buildSideWingRoom(-44, -30, 2, 14, 'east', 'CLASS I – III', 'Junior Wing', juniorWallMat, (cx, cz) => {
    const jb = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.0, 5.0),
      new THREE.MeshStandardMaterial({ map: textures.makeChalkboard('FUN WITH LETTERS', ['A for Apple · B for Ball', '2 + 3 = 5  |  4 + 4 = 8', 'Have a bright day!'], 'junior'), roughness: 0.72 })
    );
    jb.position.set(cx - 6.6, 2.1, cz);
    group.add(jb);
    addBenchPair(cx - 1.5, cz - 2.6, 'west', 0.85);
    addBenchPair(cx - 1.5, cz + 2.6, 'west', 0.85);
    const kid1 = buildCharacter({ role: 'student', gender: 'boy', seed: 112, isJunior: true, uniformMode: initialUniform, uniformPool });
    kid1.root.position.set(cx - 1.2, 0.04, cz - 2.6);
    kid1.root.rotation.y = -Math.PI / 2;
    kid1.isSeated = true;
    group.add(kid1.root);
    npcs.push({ rig: kid1, mode: 'seated', baseX: cx - 1.2, baseZ: cz - 2.6, baseYaw: -Math.PI / 2 });
    const kid2 = buildCharacter({ role: 'student', gender: 'girl', seed: 115, isJunior: true, uniformMode: initialUniform, uniformPool });
    kid2.root.position.set(cx - 1.2, 0.04, cz + 2.6);
    kid2.root.rotation.y = -Math.PI / 2;
    kid2.isSeated = true;
    group.add(kid2.root);
    npcs.push({ rig: kid2, mode: 'seated', baseX: cx - 1.2, baseZ: cz + 2.6, baseYaw: -Math.PI / 2 });
  });

  buildSideWingRoom(-44, -30, 14, 26, 'east', 'CLASS IV – V', 'Junior Wing', juniorWallMat, (cx, cz) => {
    const jb = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.0, 5.0),
      new THREE.MeshStandardMaterial({ map: textures.makeChalkboard('NATURE & NUMBERS', ['Trees give us Oxygen', 'Fractions: ½ + ¼ = ¾', 'Keep Campus Clean!'], 'junior'), roughness: 0.72 })
    );
    jb.position.set(cx - 6.6, 2.1, cz);
    group.add(jb);
    addBenchPair(cx - 1.5, cz - 2.6, 'west', 0.9);
    addBenchPair(cx - 1.5, cz + 2.6, 'west', 0.9);
    const t = buildCharacter({ role: 'teacher', gender: 'girl', seed: 120, uniformPool });
    t.root.position.set(cx - 4.5, 0.08, cz);
    t.root.rotation.y = Math.PI / 2;
    group.add(t.root);
    npcs.push({ rig: t, mode: 'teacher', baseX: cx - 4.5, baseZ: cz, baseYaw: Math.PI / 2 });
  });

  // =========================================================
  // 6. EAST WING — ATL / ROBOTICS & SCIENCE LAB + COMPUTER LAB
  // =========================================================
  const labFascia = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.15, 24.4), navyTrimMat);
  labFascia.position.set(29.8, 5.2, 14);
  group.add(labFascia);
  const labSign = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 1.05),
    new THREE.MeshStandardMaterial({ map: textures.makeSign('SCIENCE & TECH WING', 'ATL ROBOTICS · COMPUTER LAB', '#0f2848', '#e0f2fe', '#38bdf8', 900, 140), roughness: 0.4 })
  );
  labSign.position.set(29.48, 5.2, 14);
  labSign.rotation.y = -Math.PI / 2;
  group.add(labSign);

  let roverBot = new THREE.Group();
  buildSideWingRoom(30, 44, 2, 14, 'west', 'ATL & SCIENCE LAB', 'Robotics · Tinkering', wallMat, (cx, cz) => {
    // Periodic table poster on East wall
    const pt = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 2.5),
      new THREE.MeshStandardMaterial({ map: textures.periodicTable, roughness: 0.6 })
    );
    pt.position.set(cx + 6.72, 2.5, cz);
    pt.rotation.y = -Math.PI / 2;
    group.add(pt);

    // Central robotics workbench + track mat
    const bench = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.92, 2.8), steelMat);
    bench.position.set(cx + 1.0, 0.46, cz);
    bench.castShadow = true;
    group.add(bench);
    addCollider(cx + 1.0, cz, 4.6, 2.8);

    const trackMatMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.04, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.78 })
    );
    trackMatMesh.position.set(cx + 1.0, 0.94, cz);
    group.add(trackMatMesh);

    // Track oval line
    const trackRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.90, 28),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
    );
    trackRing.rotation.x = -Math.PI / 2;
    trackRing.position.set(cx + 1.0, 0.965, cz);
    group.add(trackRing);

    // Animated Autonomous Rover Bot (multi-part composite)
    roverBot = new THREE.Group();
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.14, 0.52),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.4 })
    );
    chassis.position.y = 0.14;
    const sensorBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.12, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 })
    );
    sensorBar.position.set(0, 0.24, 0.18);
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.4 })
    );
    led.position.set(0, 0.25, 0.05);
    roverBot.add(chassis, sensorBar, led);
    for (let wx of [-0.22, 0.22]) {
      for (let wz of [-0.18, 0.18]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.08, wz);
        roverBot.add(wheel);
      }
    }
    roverBot.position.set(cx + 1.82, 0.96, cz);
    group.add(roverBot);

    // Chemistry glassware flasks along North shelf table
    const chemTable = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.88, 1.0), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
    chemTable.position.set(cx + 0.5, 0.44, cz - 4.8);
    group.add(chemTable);
    [0x22c55e, 0x38bdf8, 0xf59e0b, 0xec4899].forEach((col, i) => {
      const flask = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.34, 12),
        new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.15, transparent: true, opacity: 0.78 })
      );
      flask.position.set(cx - 1.2 + i * 0.95, 1.05, cz - 4.8);
      group.add(flask);
    });

    const labTeacher = buildCharacter({ role: 'teacher', gender: 'boy', seed: 132, uniformPool });
    labTeacher.root.position.set(cx + 4.4, 0.08, cz);
    labTeacher.root.rotation.y = -Math.PI / 2;
    group.add(labTeacher.root);
    npcs.push({ rig: labTeacher, mode: 'teacher', baseX: cx + 4.4, baseZ: cz, baseYaw: -Math.PI / 2 });
  });

  // COMPUTER LAB (x: 30..44, z: 14..26)
  buildSideWingRoom(30, 44, 14, 26, 'west', 'COMPUTER LAB', 'Python · IT Practicals', wallMat, (cx, cz) => {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.0, 5.2),
      new THREE.MeshStandardMaterial({ map: textures.makeChalkboard('PYTHON LAB PRACTICAL', ['1. sum(range(1, 5)) == ?', '2. Save file as main.py', '3. Shut down properly'], 'coding'), roughness: 0.65 })
    );
    board.position.set(cx + 6.6, 2.2, cz);
    group.add(board);

    const screenMat = new THREE.MeshStandardMaterial({
      map: textures.codeScreen,
      emissive: 0x0ea5e9,
      emissiveMap: textures.codeScreen,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    const pcRow = (rz: number) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.76, 0.95), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 }));
      table.position.set(cx + 1.0, 0.38, rz);
      table.castShadow = true;
      group.add(table);
      addCollider(cx + 1.0, rz, 6.8, 0.95);
      [-1.8, 0, 1.8, 3.3].forEach((ox) => {
        const mon = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.05), steelMat);
        mon.position.set(cx + ox, 1.08, rz - 0.15);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), screenMat);
        scr.position.set(cx + ox, 1.08, rz - 0.12);
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.12), steelMat);
        stand.position.set(cx + ox, 0.84, rz - 0.15);
        const kb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        kb.position.set(cx + ox, 0.78, rz + 0.16);
        group.add(mon, scr, stand, kb);
      });
    };
    pcRow(cz - 3.6);
    pcRow(cz + 3.6);

    const csStudent = buildCharacter({ role: 'student', gender: 'girl', seed: 141, uniformMode: initialUniform, uniformPool });
    csStudent.root.position.set(cx + 1.8, 0.04, cz - 2.6);
    csStudent.root.rotation.y = Math.PI;
    csStudent.isSeated = true;
    group.add(csStudent.root);
    npcs.push({ rig: csStudent, mode: 'seated', baseX: cx + 1.8, baseZ: cz - 2.6, baseYaw: Math.PI });
  });

  // =========================================================
  // 7. SCHOOL AUDITORIUM (Far West, x: -64..-48, z: -16..+6)
  // =========================================================
  {
    const xMin = -64;
    const xMax = -48;
    const zMin = -16;
    const zMax = 6;
    const cx = -56;
    const cz = -5;
    const h = 5.6;
    const w = xMax - xMin;
    const d = zMax - zMin;
    const doorW = 4.2;

    const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), new THREE.MeshStandardMaterial({ color: 0x3b2c25, roughness: 0.78 }));
    fl.position.set(cx, 0.02, cz);
    fl.receiveShadow = true;
    group.add(fl);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), new THREE.MeshStandardMaterial({ color: 0x2a1f24, roughness: 0.9 }));
    ceil.position.set(cx, h, cz);
    group.add(ceil);
    roofGroups.push(ceil);

    addWall(xMin, cz, 0.45, h, d, terracottaMat);
    addWall(cx, zMin, w, h, 0.45, terracottaMat);
    addWall(cx, zMax, w, h, 0.45, terracottaMat);
    // East wall facing corridor with grand double opening at z = -5
    const segD = (d - doorW) / 2;
    addWall(xMax, zMin + segD / 2, 0.45, h, segD, terracottaMat);
    addWall(xMax, zMax - segD / 2, 0.45, h, segD, terracottaMat);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.2, doorW + 0.2), terracottaMat);
    lintel.position.set(xMax, h - 1.1, cz);
    group.add(lintel);

    addPlaqueMesh(xMax + 0.32, 3.8, cz, Math.PI / 2, 'AUDITORIUM', 'Annual Day & Cultural Hall', 5.2, 1.05);

    // Elevated wooden Stage on West side
    const stage = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 16), new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.62 }));
    stage.position.set(xMin + 2.8, 0.32, cz);
    stage.receiveShadow = true;
    group.add(stage);

    // Red velvet curtains framing stage
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x8a1c26, roughness: 0.85 });
    const curtainL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.9, 3.2), velvetMat);
    curtainL.position.set(xMin + 4.9, 3.05, zMin + 3.2);
    const curtainR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.9, 3.2), velvetMat);
    curtainR.position.set(xMin + 4.9, 3.05, zMax - 3.2);
    const valance = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 18), velvetMat);
    valance.position.set(xMin + 4.9, 4.95, cz);
    group.add(curtainL, curtainR, valance);

    // Podium on stage
    const sPodium = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.72), darkWoodMat);
    sPodium.position.set(xMin + 4.3, 1.22, cz);
    group.add(sPodium);

    // Auditorium warm ceiling glow strips
    const audSeatMat = new THREE.MeshStandardMaterial({ color: 0x7c242b, roughness: 0.75 });
    for (let rx = -55.5; rx <= -51.5; rx += 2.0) {
      for (let rz = -11.5; rz <= 1.5; rz += 2.6) {
        if (Math.abs(rz + 5) < 1.8) continue; // Center aisle!
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 1.9), audSeatMat);
        seat.position.set(rx, 0.35, rz);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 1.9), audSeatMat);
        back.position.set(rx + 0.32, 0.7, rz);
        group.add(seat, back);
      }
    }
    const audLight = new THREE.PointLight(0xffe4b5, 4.5, 22, 1.2);
    audLight.position.set(xMin + 6, 4.5, cz);
    group.add(audLight);
  }

  // =========================================================
  // 8. SCHOOL CANTEEN PAVILION (East Lawn, x: +29..+47, z: +29..+42)
  // =========================================================
  {
    const cx = 38;
    const cz = 34;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 12), tileFloorMat);
    pad.position.set(cx, 0.03, cz);
    pad.receiveShadow = true;
    group.add(pad);

    // 4 steel corner canopy posts + pitched red/cream pavilion roof
    [cx - 7, cx + 7].forEach((px) => {
      [cz - 5, cz + 5].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.8, 10), navyTrimMat);
        post.position.set(px, 1.9, pz);
        post.castShadow = true;
        group.add(post);
      });
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.32, 12.6), roofSlateMat);
    awning.position.set(cx, 3.9, cz);
    awning.castShadow = true;
    group.add(awning);

    // Canteen sign facing West/South
    const cSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 1.15),
      new THREE.MeshStandardMaterial({ map: textures.makeSign('JPS CANTEEN', 'FRESH SNACKS & DRINKS', '#7f1d1d', '#fffbeb', '#fbbf24', 768, 140), roughness: 0.4 })
    );
    cSign.position.set(cx, 4.6, cz + 5.9);
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.3, 0.2), navyTrimMat);
    cBack.position.set(cx, 4.6, cz + 5.75);
    group.add(cBack, cSign);

    // Serving counter & Menu Board
    const counter = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.05, 1.2), wallMat);
    counter.position.set(cx, 0.56, cz - 1.2);
    counter.castShadow = true;
    group.add(counter);
    addCollider(cx, cz - 1.2, 8.2, 1.2);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.1, 1.35), chromeMat);
    counterTop.position.set(cx, 1.1, cz - 1.2);
    group.add(counterTop);

    // Samosa & snacks display tray
    const tray = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.65), chromeMat);
    tray.position.set(cx - 1.6, 1.18, cz - 1.2);
    group.add(tray);
    for (let i = 0; i < 6; i++) {
      const samosa = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 3), new THREE.MeshStandardMaterial({ color: 0xc27a2c, roughness: 0.85 }));
      samosa.position.set(cx - 2.0 + i * 0.18, 1.28, cz - 1.2);
      group.add(samosa);
    }

    const menuBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.2),
      new THREE.MeshStandardMaterial({ map: textures.canteenMenu, roughness: 0.55 })
    );
    menuBoard.position.set(cx, 2.65, cz - 4.4);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.6, 0.35), wallMat);
    backWall.position.set(cx, 1.8, cz - 4.6);
    group.add(backWall, menuBoard);
    addCollider(cx, cz - 4.6, 10.5, 0.35);

    // Vendor NPC behind counter
    const vendor = buildCharacter({ role: 'vendor', gender: 'boy', seed: 160, uniformPool });
    vendor.root.position.set(cx, 0.08, cz - 2.6);
    group.add(vendor.root);
    npcs.push({ rig: vendor, mode: 'vendor', baseX: cx, baseZ: cz - 2.6, baseYaw: 0 });

    // Picnic tables
    [cx - 3.6, cx + 3.6].forEach((tx) => {
      const pt = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 1.2), woodMat);
      pt.position.set(tx, 0.38, cz + 3.1);
      pt.castShadow = true;
      group.add(pt);
    });
  }

  // =========================================================
  // 9. WEST SPORTS GROUND & BASKETBALL COURT
  // =========================================================
  const field = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 25),
    new THREE.MeshStandardMaterial({ map: textures.grassField, roughness: 0.94 })
  );
  field.rotation.x = -Math.PI / 2;
  field.position.set(-46.5, 0.02, 38.5);
  field.receiveShadow = true;
  group.add(field);

  // Cricket pitch strip in center of field
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 2.2),
    new THREE.MeshStandardMaterial({ color: 0xcab087, roughness: 0.95 })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(-46.5, 0.035, 38.5);
  group.add(pitch);

  // Football field boundary lines
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide });
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.8, 32), lineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(-46.5, 0.04, 38.5);
  group.add(centerCircle);

  // Football Goalpost on West end of Sports Ground
  const goalPostMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 });
  const gx = -62.5;
  const gz = 38.5;
  [-3.2, 3.2].forEach((dz) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 10), goalPostMat);
    p.position.set(gx, 1.3, gz + dz);
    p.castShadow = true;
    group.add(p);
  });
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.5, 10), goalPostMat);
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(gx, 2.6, gz);
  group.add(crossbar);
  // Subtle net plane
  const net = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.55, 6.4),
    new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.45 })
  );
  net.position.set(gx - 0.72, 1.28, gz);
  group.add(net);

  const goalZone: ColliderBox = { minX: gx - 2.0, maxX: gx + 0.4, minZ: gz - 3.3, maxZ: gz + 3.3 };

  // Interactive Football
  const football = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
  );
  football.position.set(-45, 0.28, 38.5);
  football.castShadow = true;
  group.add(football);

  // Basketball Half-Court (x: -63..-47, z: +8..+24)
  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 15),
    new THREE.MeshStandardMaterial({ map: textures.basketballCourt, roughness: 0.8 })
  );
  court.rotation.x = -Math.PI / 2;
  court.position.set(-55.5, 0.025, 16.5);
  court.receiveShadow = true;
  group.add(court);
  // Hoop pole
  const hPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.8, 10), steelMat);
  hPole.position.set(-55.5, 1.9, 9.6);
  const backboard = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 0.08), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
  backboard.position.set(-55.5, 3.45, 10.3);
  const hoopRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 18), new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.5, roughness: 0.35 }));
  hoopRim.rotation.x = Math.PI / 2;
  hoopRim.position.set(-55.5, 3.1, 10.65);
  group.add(hPole, backboard, hoopRim);

  // =========================================================
  // 10. ICONIC YELLOW JPS SCHOOL BUSES (East Driveway)
  // =========================================================
  const buildSchoolBus = (bx: number, bz: number, rotY: number) => {
    const bus = new THREE.Group();
    bus.position.set(bx, 0, bz);
    bus.rotation.y = rotY;
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf1b81f, roughness: 0.38, metalness: 0.2 });
    const sideMat = new THREE.MeshStandardMaterial({ map: textures.busSide, roughness: 0.42, metalness: 0.12 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.88 });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 2.55, 2.45),
      [yellowMat, yellowMat, yellowMat, yellowMat, sideMat, sideMat]
    );
    body.position.y = 1.85;
    body.castShadow = true;
    bus.add(body);
    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.15), glassMat);
    windshield.position.set(4.32, 2.15, 0);
    windshield.rotation.y = Math.PI / 2;
    bus.add(windshield);
    [-2.6, 2.6].forEach((wx) => {
      [-1.25, 1.25].forEach((wz) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 14), tireMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.52, wz);
        bus.add(w);
      });
    });
    group.add(bus);
    addCollider(bx, bz, rotY === 0 ? 8.6 : 2.5, rotY === 0 ? 2.5 : 8.6);
  };
  buildSchoolBus(57, 26, Math.PI / 2);
  buildSchoolBus(57, 39, Math.PI / 2);

  // =========================================================
  // 11. SHADED TREES (Composite Multi-Part Neem & Ashoka Trees)
  // =========================================================
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5f432b, roughness: 0.94 });
  const leafPalette = [0x3b7a38, 0x458b3f, 0x2f682f, 0x4f9446];
  const addTree = (tx: number, tz: number, scale = 1.0, seed = 0) => {
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    t.scale.setScalar(scale);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 3.2, 8), trunkMat);
    trunk.position.y = 1.6;
    trunk.castShadow = true;
    t.add(trunk);
    const m1 = new THREE.MeshStandardMaterial({ color: leafPalette[seed % leafPalette.length], roughness: 0.92 });
    const m2 = new THREE.MeshStandardMaterial({ color: leafPalette[(seed + 1) % leafPalette.length], roughness: 0.9 });
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.05, 1), m1);
    c1.position.set(0, 4.3, 0);
    c1.scale.set(1.15, 0.82, 1.1);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), m2);
    c2.position.set(0.85, 5.2, 0.4);
    const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 1), m2);
    c3.position.set(-0.9, 4.8, -0.5);
    t.add(c1, c2, c3);
    group.add(t);
  };

  // Campus trees around perimeter & lawns
  const treeCoords: [number, number, number][] = [
    [-22, 46, 1.15], [22, 46, 1.1], [-26, 26, 0.92], [24, 24, 0.95],
    [-20, 62, 1.2], [-4, 68, 1.25], [16, 68, 1.2], [38, 68, 1.1], [-42, 68, 1.15],
    [-62, -26, 1.3], [-32, -27, 1.2], [0, -28, 1.3], [32, -27, 1.25], [58, -24, 1.2],
    [60, 4, 1.05], [60, 14, 1.0],
  ];
  treeCoords.forEach(([x, z, s], i) => addTree(x, z, s, i));

  // =========================================================
  // 12. LIVELY ANIMATED STUDENTS (Walking, Chatting & Playing!)
  // =========================================================
  // Corridor walkers
  const walkerPaths: { x: number; z: number }[][] = [
    [{ x: -38, z: -1.4 }, { x: 22, z: -1.4 }],
    [{ x: 26, z: 0.2 }, { x: -32, z: 0.2 }],
    [{ x: -16, z: 36 }, { x: -16, z: 8 }, { x: 14, z: 8 }, { x: 14, z: 36 }],
    [{ x: 18, z: 18 }, { x: 18, z: 36 }, { x: 32, z: 42 }],
    [{ x: -24, z: 16 }, { x: -24, z: 40 }],
  ];
  walkerPaths.forEach((pts, i) => {
    const rig = buildCharacter({
      role: 'student',
      gender: i % 2 === 0 ? 'boy' : 'girl',
      seed: 200 + i * 7,
      houseId: HOUSE_ORDER[i % 4],
      withBackpack: true,
      uniformMode: initialUniform,
      uniformPool,
    });
    rig.root.position.set(pts[0].x, 0, pts[0].z);
    group.add(rig.root);
    npcs.push({
      rig,
      mode: 'walk_path',
      waypoints: pts,
      wpIndex: 1,
      speed: 2.0 + (i % 3) * 0.45,
      baseX: pts[0].x,
      baseZ: pts[0].z,
      baseYaw: 0,
    });
  });

  // Chatting student groups in Courtyard, Canteen & Gate
  const chatGroups: [number, number][] = [
    [-8, 34], [9, 34], [26, 36], [-19, 22], [22, 10], [-20, 44],
  ];
  chatGroups.forEach(([gx, gz], gIdx) => {
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + gIdx * 0.5;
      const sx = gx + Math.cos(a) * 0.9;
      const sz = gz + Math.sin(a) * 0.9;
      const yaw = Math.atan2(gx - sx, gz - sz);
      const rig = buildCharacter({
        role: 'student',
        gender: (gIdx + k) % 2 === 0 ? 'boy' : 'girl',
        seed: 250 + gIdx * 11 + k * 3,
        houseId: HOUSE_ORDER[(gIdx + k) % 4],
        withBackpack: k !== 1,
        uniformMode: initialUniform,
        uniformPool,
      });
      rig.root.position.set(sx, 0, sz);
      rig.root.rotation.y = yaw;
      group.add(rig.root);
      npcs.push({ rig, mode: 'chat', baseX: sx, baseZ: sz, baseYaw: yaw });
    }
  });

  // Sports ground active players
  [
    [-49, 36, Math.PI * 0.3],
    [-41, 41, -Math.PI * 0.55],
    [-55, 39, Math.PI * 0.5],
  ].forEach(([sx, sz, yaw], i) => {
    const rig = buildCharacter({
      role: 'student',
      gender: i === 1 ? 'girl' : 'boy',
      seed: 310 + i * 5,
      houseId: HOUSE_ORDER[i % 4],
      withBackpack: false,
      uniformMode: initialUniform,
      uniformPool,
    });
    rig.root.position.set(sx, 0, sz);
    rig.root.rotation.y = yaw;
    group.add(rig.root);
    npcs.push({ rig, mode: 'sports', baseX: sx, baseZ: sz, baseYaw: yaw });
  });

  // =========================================================
  // 13. GOLDEN OBJECTIVE BEACON MARKERS FOR DAILY TASKS
  // =========================================================
  const markerRingGeo = new THREE.RingGeometry(0.95, 1.22, 32);
  const markerDiamondGeo = new THREE.OctahedronGeometry(0.32, 0);
  const markerPositions: Record<string, [number, number]> = {
    assembly: [0, 19],
    maths_class: [-38, -12.6],
    atl_lab: [37.5, 8],
    computer_lab: [38.5, 20],
    library: [38, -11.5],
    canteen: [38, 36.2],
    auditorium: [-57.5, -5],
    sports: [-45, 38.5],
  };

  Object.entries(markerPositions).forEach(([id, [mx, mz]]) => {
    const mg = new THREE.Group();
    mg.position.set(mx, 0, mz);
    const ring = new THREE.Mesh(
      markerRingGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf4c663,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    const gem = new THREE.Mesh(
      markerDiamondGeo,
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        metalness: 0.4,
        roughness: 0.25,
      })
    );
    gem.position.y = 2.35;
    mg.add(ring, gem);
    group.add(mg);
    taskMarkers[id] = mg;
  });

  // =========================================================
  // EVENING TECH FEST LIGHTS, LAMPS, LED STRIPS & STARFIELD
  // =========================================================
  const goldStripMat = new THREE.MeshStandardMaterial({
    color: 0xf4c663,
    emissive: 0xf4c663,
    emissiveIntensity: 0.08,
    roughness: 0.25,
    metalness: 0.65,
  });
  const cyanStripMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.08,
    roughness: 0.22,
    metalness: 0.5,
  });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e1,
    emissive: 0xffdf91,
    emissiveIntensity: 0.12,
    roughness: 0.18,
    metalness: 0.1,
  });
  const festoonMat = new THREE.MeshStandardMaterial({
    color: 0xffe9b0,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.08,
    roughness: 0.2,
  });

  // Architectural cyan/gold light trims along Main Academic Wing cornice & Gate Arch
  const addLedStrip = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    strip.position.set(x, y, z);
    group.add(strip);
  };
  // Senior Wing upper roofline accent strips
  addLedStrip(0, 6.25, 2.05, 89, 0.14, 0.14, cyanStripMat);
  addLedStrip(0, 5.95, 2.05, 89, 0.08, 0.1, goldStripMat);
  // Junior Wing & Innovation Wing courtyard strips
  addLedStrip(-29.9, 5.85, 14, 0.14, 0.14, 24.5, cyanStripMat);
  addLedStrip(29.9, 5.85, 14, 0.14, 0.14, 24.5, cyanStripMat);
  // Main Entrance Gate luminous arch bars
  addLedStrip(0, 7.65, 50.9, 15.6, 0.16, 0.18, goldStripMat);
  addLedStrip(0, 7.38, 50.9, 14.8, 0.1, 0.14, cyanStripMat);
  // Assembly stage rim lights
  addLedStrip(0, 0.72, 13.8, 12.6, 0.1, 0.12, cyanStripMat);
  addLedStrip(0, 0.56, 13.8, 12.6, 0.08, 0.1, goldStripMat);

  // Elegant Campus Lamp Posts (composite pole + base + collar + glowing globe)
  const lampCoords: [number, number, boolean][] = [
    [-10, 44, true],
    [10, 44, true],
    [-18, 28, true],
    [18, 28, true],
    [-18, 12, false],
    [18, 12, false],
    [28, 36, false],
    [-28, 36, false],
    [-9, 51, false],
    [9, 51, false],
  ];
  const lampLights: THREE.PointLight[] = [];
  const poleBaseGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.45, 10);
  const poleShaftGeo = new THREE.CylinderGeometry(0.06, 0.09, 4.4, 8);
  const poleCollarGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.18, 10);
  const globeGeo = new THREE.SphereGeometry(0.26, 14, 12);

  lampCoords.forEach(([lx, lz, hasLight], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    const base = new THREE.Mesh(poleBaseGeo, navyTrimMat);
    base.position.y = 0.225;
    const shaft = new THREE.Mesh(poleShaftGeo, steelMat);
    shaft.position.y = 2.45;
    const collar = new THREE.Mesh(poleCollarGeo, goldTrimMat);
    collar.position.y = 4.65;
    const globe = new THREE.Mesh(globeGeo, idx % 2 === 0 ? lampBulbMat : cyanStripMat);
    globe.position.y = 4.98;
    lg.add(base, shaft, collar, globe);
    group.add(lg);

    if (hasLight) {
      const pt = new THREE.PointLight(idx % 2 === 0 ? 0xffd280 : 0x38bdf8, 0, 26, 1.5);
      pt.position.set(lx, 5.1, lz);
      group.add(pt);
      lampLights.push(pt);
    }
  });

  // Courtyard Tech Fest overhead festoon string lights
  const festGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const festInst = new THREE.InstancedMesh(festGeo, festoonMat, 48);
  const festDummy = new THREE.Object3D();
  let fIdx = 0;
  for (let row = 0; row < 4; row++) {
    const fz = 16 + row * 7.5;
    for (let col = 0; col < 12; col++) {
      const t = col / 11;
      const fx = -16.5 + t * 33;
      const sag = Math.sin(t * Math.PI) * 1.15;
      festDummy.position.set(fx, 5.2 - sag, fz);
      festDummy.scale.setScalar(1);
      festDummy.updateMatrix();
      festInst.setMatrixAt(fIdx++, festDummy.matrix);
    }
  }
  festInst.computeBoundingSphere();
  group.add(festInst);

  // Subtle starfield canopy visible in Evening Tech Fest Night mode
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = (i * 2.39996) % (Math.PI * 2);
    const phi = Math.acos(0.12 + ((i * 0.6180339) % 0.85));
    const r = 135 + (i % 7) * 6;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe6f2ff,
    size: 1.15,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  group.add(starPoints);

  return {
    group,
    colliders,
    ceilingFans,
    flagMesh,
    flagBasePos,
    roverBot,
    football,
    goalZone,
    npcs,
    taskMarkers,
    roofGroups,
    nightFx: {
      glassMat,
      goldStripMat,
      cyanStripMat,
      lampBulbMat,
      lampLights,
      festoonMat,
      starPoints,
      starMat,
    },
  };
}
