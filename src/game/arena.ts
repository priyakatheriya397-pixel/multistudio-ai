import * as THREE from 'three';
import { ArenaTextures } from './textures';
import { ARENA_RADIUS } from './types';

export interface ArenaHandle {
  group: THREE.Group;
  update: (dt: number, elapsed: number, excitement?: number) => void;
  dispose: () => void;
}

interface DustMote {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  scale: number;
}

interface SpectatorMeta {
  x: number;
  y: number;
  z: number;
  yaw: number;
  phase: number;
  scale: number;
  widthScale: number;
  behavior: 'clap' | 'fist' | 'lean';
  hasLighter: boolean;
  hairStyle: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/** Creates a procedural vertical banner crest texture for underground fight club championships. */
function createBannerTexture(bgHex: string, accentHex: string, glyphIdx: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle woven linen grain
  for (let y = 0; y < c.height; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(0, y, c.width, 2);
  }

  // Side trim borders
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, c.width - 60, c.height - 60);

  // Bold emblem motif (no raw text so it reads authentically from every angle)
  ctx.save();
  ctx.translate(c.width / 2, 180);
  ctx.strokeStyle = accentHex;
  ctx.fillStyle = accentHex;

  if (glyphIdx % 2 === 0) {
    // Stylized Iron Bell crest
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-26, 26);
    ctx.quadraticCurveTo(-24, -22, 0, -28);
    ctx.quadraticCurveTo(24, -22, 26, 26);
    ctx.closePath();
    ctx.fill();

    ctx.fillRect(-34, 24, 68, 8);
    ctx.beginPath();
    ctx.arc(0, -34, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Crossed combat ring / diamond seal
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.lineTo(50, 0);
    ctx.lineTo(0, 58);
    ctx.lineTo(-50, 0);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-24, -24);
    ctx.lineTo(24, 24);
    ctx.moveTo(24, -24);
    ctx.lineTo(-24, 24);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Horizontal tournament stripe bars
  ctx.fillStyle = accentHex;
  ctx.fillRect(62, 290, c.width - 124, 10);
  ctx.fillRect(84, 316, c.width - 168, 5);
  ctx.fillRect(62, 340, c.width - 124, 10);
  ctx.fillRect(98, 368, c.width - 196, 5);

  // Grime fade toward the bottom hem
  const fade = ctx.createLinearGradient(0, 320, 0, c.height);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(8,6,5,0.52)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 320, c.width, 192);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Creates a realistic tapered human torso geometry for background crowd silhouettes. */
function buildCrowdTorsoGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.34),
    new THREE.Vector2(0.165, -0.32),
    new THREE.Vector2(0.155, -0.14),
    new THREE.Vector2(0.185, 0.06),
    new THREE.Vector2(0.225, 0.24),
    new THREE.Vector2(0.195, 0.33),
    new THREE.Vector2(0.095, 0.36),
    new THREE.Vector2(0.0, 0.37),
  ];
  const g = new THREE.LatheGeometry(pts, 12);
  g.computeVertexNormals();
  return g;
}

/** Creates a realistic smooth human head (slightly elongated jaw/cranium). */
function buildCrowdHeadGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.135),
    new THREE.Vector2(0.065, -0.125),
    new THREE.Vector2(0.105, -0.075),
    new THREE.Vector2(0.12, -0.01),
    new THREE.Vector2(0.122, 0.055),
    new THREE.Vector2(0.105, 0.115),
    new THREE.Vector2(0.062, 0.148),
    new THREE.Vector2(0.0, 0.156),
  ];
  const g = new THREE.LatheGeometry(pts, 10);
  g.scale(0.95, 1.0, 1.05);
  g.computeVertexNormals();
  return g;
}

export function buildArena(scene: THREE.Scene, textures: ArenaTextures): ArenaHandle {
  const disposables: { dispose: () => void }[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  const group = new THREE.Group();
  group.name = 'iron_bell_fight_club';
  scene.add(group);

  const CLUB_RADIUS = 19.2;
  const WALL_HEIGHT = 12.6;

  // --- Shared Realistic Fight Club Materials ---
  const concreteFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.groundTileMap,
      bumpMap: textures.groundTileBump,
      bumpScale: 0.045,
      color: 0x3b3838,
      roughness: 0.78,
      metalness: 0.08,
    })
  );

  const brickWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.brickWallMap,
      bumpMap: textures.brickWallBump,
      bumpScale: 0.09,
      color: 0x8b756c,
      roughness: 0.92,
      metalness: 0.04,
      side: THREE.BackSide,
    })
  );

  const concreteTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262425,
      roughness: 0.88,
      metalness: 0.1,
    })
  );

  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      bumpMap: textures.woodBump,
      bumpScale: 0.055,
      color: 0x51382a,
      roughness: 0.74,
      metalness: 0.06,
    })
  );

  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a2a2d,
      roughness: 0.42,
      metalness: 0.86,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc99c4a,
      roughness: 0.24,
      metalness: 0.94,
    })
  );

  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b7e53,
      bumpMap: textures.woodBump,
      bumpScale: 0.06,
      roughness: 0.94,
      metalness: 0.02,
    })
  );

  const ringTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.stoneRingMap,
      bumpMap: textures.stoneRingBump,
      bumpScale: 0.042,
      roughnessMap: textures.stoneRingRough,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const ringSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x352c26,
      roughness: 0.82,
      metalness: 0.08,
    })
  );

  // --- 1. Enclosed Underground Concrete Floor, Brick Walls & Ceiling ---
  const clubFloor = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(CLUB_RADIUS + 1.0, 48)),
    concreteFloorMat
  );
  clubFloor.rotation.x = -Math.PI / 2;
  clubFloor.position.y = -0.34;
  clubFloor.receiveShadow = true;
  group.add(clubFloor);

  // Dark brick perimeter enclosure
  const walls = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(CLUB_RADIUS, CLUB_RADIUS, WALL_HEIGHT, 40, 1, true)),
    brickWallMat
  );
  walls.position.y = WALL_HEIGHT * 0.5 - 0.34;
  group.add(walls);

  // Concrete wainscoting base trim hugging the lower brick wall
  const wainscot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(CLUB_RADIUS - 0.14, CLUB_RADIUS - 0.08, 1.55, 40, 1, true)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x252222,
        roughness: 0.9,
        metalness: 0.05,
        side: THREE.BackSide,
      })
    )
  );
  wainscot.position.y = 0.44;
  group.add(wainscot);

  // Ceiling slab
  const ceiling = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(CLUB_RADIUS + 0.5, 40)),
    concreteTrimMat
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = WALL_HEIGHT - 0.34;
  group.add(ceiling);

  // Overhead heavy ceiling girders crossing the underground pit
  const beamGeo = trackGeo(new THREE.BoxGeometry(CLUB_RADIUS * 2.0, 0.58, 0.42));
  for (let i = 0; i < 4; i++) {
    const beam = new THREE.Mesh(beamGeo, ironMat);
    beam.position.y = WALL_HEIGHT - 0.72;
    beam.rotation.y = (i / 4) * Math.PI;
    group.add(beam);
  }

  // --- 2. Heavy Timber Perimeter Structural Pillars (r=18.2m, clear of camera) ---
  const pillarCount = 12;
  const colGeo = trackGeo(new THREE.BoxGeometry(0.68, WALL_HEIGHT - 0.5, 0.68));
  const collarGeo = trackGeo(new THREE.BoxGeometry(0.82, 0.24, 0.82));
  const plinthGeo = trackGeo(new THREE.BoxGeometry(0.95, 1.25, 0.95));

  for (let i = 0; i < pillarCount; i++) {
    const a = (i / pillarCount) * Math.PI * 2 + Math.PI / 12;
    const px = Math.cos(a) * (CLUB_RADIUS - 0.68);
    const pz = Math.sin(a) * (CLUB_RADIUS - 0.68);

    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);
    pGroup.rotation.y = -a + Math.PI / 2;
    group.add(pGroup);

    const footing = new THREE.Mesh(plinthGeo, concreteTrimMat);
    footing.position.y = 0.28;
    pGroup.add(footing);

    const shaft = new THREE.Mesh(colGeo, darkWoodMat);
    shaft.position.y = WALL_HEIGHT * 0.5 - 0.25;
    pGroup.add(shaft);

    for (const cy of [1.1, 4.6, 8.2, 11.4]) {
      const collar = new THREE.Mesh(collarGeo, ironMat);
      collar.position.y = cy;
      pGroup.add(collar);
    }
  }

  // --- 3. Weathered Wood & Stone Raised Combat Pit Ring ---
  const ringBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(ARENA_RADIUS + 0.92, ARENA_RADIUS + 1.15, 0.22, 56)),
    concreteTrimMat
  );
  ringBase.position.y = -0.24;
  ringBase.receiveShadow = true;
  group.add(ringBase);

  const ringMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(ARENA_RADIUS + 0.28, ARENA_RADIUS + 0.44, 0.22, 64)),
    [ringSideMat, ringTopMat, ringSideMat]
  );
  ringMesh.position.y = -0.11; // top flush at y = 0.00
  ringMesh.receiveShadow = true;
  group.add(ringMesh);

  // Subtle recessed brass edge ring
  const brassCurb = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(ARENA_RADIUS + 0.14, 0.055, 10, 72)),
    brassMat
  );
  brassCurb.rotation.x = Math.PI / 2;
  brassCurb.position.y = 0.025;
  group.add(brassCurb);

  // --- 4. Low Wooden & Brass Ring Barrier Posts + Heavy Manila Ropes ---
  const postCount = 12;
  const barrierRadius = ARENA_RADIUS + 0.4;
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.11, 1.02, 10));
  const capGeo = trackGeo(new THREE.SphereGeometry(0.115, 10, 8));
  const collarRingGeo = trackGeo(new THREE.TorusGeometry(0.105, 0.02, 6, 12));

  const postPositions: THREE.Vector3[] = [];
  for (let i = 0; i < postCount; i++) {
    const a = (i / postCount) * Math.PI * 2 + Math.PI / 12;
    const x = Math.cos(a) * barrierRadius;
    const z = Math.sin(a) * barrierRadius;
    postPositions.push(new THREE.Vector3(x, 0, z));

    const post = new THREE.Mesh(postGeo, darkWoodMat);
    post.position.set(x, 0.4, z);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    const brassCap = new THREE.Mesh(capGeo, brassMat);
    brassCap.position.set(x, 0.94, z);
    group.add(brassCap);

    for (const ry of [0.44, 0.78]) {
      const eyelet = new THREE.Mesh(collarRingGeo, ironMat);
      eyelet.rotation.x = Math.PI / 2;
      eyelet.position.set(x, ry, z);
      group.add(eyelet);
    }
  }

  // Two sagging heavy braided Manila ropes running continuously around the barrier
  for (const ry of [0.44, 0.78]) {
    for (let i = 0; i < postCount; i++) {
      const a = postPositions[i];
      const b = postPositions[(i + 1) % postCount];
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      mid.y = ry - 0.065; // natural rope sag
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(a.x, ry, a.z),
        mid,
        new THREE.Vector3(b.x, ry, b.z)
      );
      const ropeGeo = trackGeo(new THREE.TubeGeometry(curve, 8, 0.032, 6, false));
      const rope = new THREE.Mesh(ropeGeo, ropeMat);
      rope.castShadow = false;
      rope.receiveShadow = true;
      group.add(rope);
    }
  }

  // --- 5. Suspended Bronze Iron Bell (Hero centerpiece on North side) ---
  const bellRig = new THREE.Group();
  bellRig.position.set(0, 0, -13.6);
  group.add(bellRig);

  // Heavy oak gallows frame supporting the Iron Bell
  const framePostGeo = trackGeo(new THREE.BoxGeometry(0.46, 8.2, 0.46));
  for (const sx of [-2.4, 2.4]) {
    const fp = new THREE.Mesh(framePostGeo, darkWoodMat);
    fp.position.set(sx, 3.85, 0);
    fp.castShadow = true;
    bellRig.add(fp);

    const ironBrace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.25, 0.54)), ironMat);
    ironBrace.position.set(sx, 7.1, 0);
    bellRig.add(ironBrace);
  }
  const crossBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.0, 0.52, 0.56)), darkWoodMat);
  crossBeam.position.set(0, 7.75, 0);
  bellRig.add(crossBeam);

  // Actual bronze Iron Bell (swings dynamically with crowd excitement)
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 7.45, 0);
  bellRig.add(bellPivot);

  const chainRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.4, 8)), ironMat);
  chainRod.position.y = -0.7;
  bellPivot.add(chainRod);

  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c5b4c,
      roughness: 0.34,
      metalness: 0.88,
    })
  );
  // Sculpted flared temple/fight-club bell profile
  const bellPts = [
    new THREE.Vector2(0.0, 0.82),
    new THREE.Vector2(0.32, 0.78),
    new THREE.Vector2(0.54, 0.58),
    new THREE.Vector2(0.62, 0.15),
    new THREE.Vector2(0.76, -0.45),
    new THREE.Vector2(0.95, -0.82),
    new THREE.Vector2(0.86, -0.85),
    new THREE.Vector2(0.7, -0.45),
  ];
  const bellGeo = trackGeo(new THREE.LatheGeometry(bellPts, 24));
  const bellBody = new THREE.Mesh(bellGeo, bronzeMat);
  bellBody.position.y = -2.05;
  bellPivot.add(bellBody);

  const bellTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.91, 0.055, 10, 28)), brassMat);
  bellTrim.rotation.x = Math.PI / 2;
  bellTrim.position.y = -2.86;
  bellPivot.add(bellTrim);

  // Brass bell striker sphere
  const striker = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), brassMat);
  striker.position.y = -2.88;
  bellPivot.add(striker);

  // --- 6. Championship Fight Club Banners Hanging Along the Brick Wall ---
  const bannerPivots: THREE.Group[] = [];
  const bannerSpecs: { angle: number; bg: string; accent: string; glyph: number }[] = [
    { angle: -Math.PI * 0.72, bg: '#5f1d1f', accent: '#d6a44e', glyph: 0 },
    { angle: -Math.PI * 0.58, bg: '#1e2736', accent: '#c9c2b2', glyph: 1 },
    { angle: -Math.PI * 0.42, bg: '#1e2736', accent: '#c9c2b2', glyph: 1 },
    { angle: -Math.PI * 0.28, bg: '#5f1d1f', accent: '#d6a44e', glyph: 0 },
    { angle: -Math.PI * 0.86, bg: '#31231b', accent: '#c9994a', glyph: 1 },
    { angle: -Math.PI * 0.14, bg: '#31231b', accent: '#c9994a', glyph: 1 },
  ];

  const bannerGeo = trackGeo(new THREE.PlaneGeometry(1.9, 4.15, 2, 4));
  bannerGeo.translate(0, -2.08, 0);

  for (const spec of bannerSpecs) {
    const r = CLUB_RADIUS - 0.85;
    const bx = Math.cos(spec.angle) * r;
    const bz = Math.sin(spec.angle) * r;

    const mount = new THREE.Group();
    mount.position.set(bx, 8.95, bz);
    mount.rotation.y = Math.atan2(-bx, -bz);
    group.add(mount);

    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.3, 8)), brassMat);
    rod.rotation.z = Math.PI / 2;
    mount.add(rod);

    const pivot = new THREE.Group();
    mount.add(pivot);

    const tex = trackTex(createBannerTexture(spec.bg, spec.accent, spec.glyph));
    const cloth = new THREE.Mesh(
      bannerGeo,
      trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.88,
          metalness: 0.04,
          side: THREE.DoubleSide,
        })
      )
    );
    pivot.add(cloth);
    bannerPivots.push(pivot);
  }

  // --- 7. Overhead Industrial Spotlight Truss + Volumetric Light Cones ---
  const trussY = 8.4;
  const trussR = 6.2;
  const trussRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(trussR, 0.14, 8, 36)),
    ironMat
  );
  trussRing.rotation.x = Math.PI / 2;
  trussRing.position.y = trussY;
  group.add(trussRing);

  const trussUpper = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(trussR, 0.08, 6, 36)),
    ironMat
  );
  trussUpper.rotation.x = Math.PI / 2;
  trussUpper.position.y = trussY + 0.55;
  group.add(trussUpper);

  // Suspension chains up to the ceiling girders
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const chain = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.045, WALL_HEIGHT - trussY - 0.6, 6)),
      ironMat
    );
    chain.position.set(Math.cos(a) * trussR, trussY + (WALL_HEIGHT - trussY - 0.6) * 0.5, Math.sin(a) * trussR);
    group.add(chain);
  }

  // Custom smooth-fading volumetric cone beam shader
  const beamMat = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0xffd08e) },
        uIntensity: { value: 0.024 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          // Soft vertical falloff from lamp lens to floor fade
          float vFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
          // Soft silhouette rim fade so cone edges never look sharp
          float edge = pow(abs(dot(vNormalV, vViewDir)), 1.55);
          float alpha = vFade * edge * uIntensity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    })
  );

  // No central milky cone over fighters — keep the pit sharp, dark, and high-contrast.

  const lampBulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffefc9 }));
  const spotHeadGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.58, 0.68, 14, 1, false));
  const lensGeo = trackGeo(new THREE.CircleGeometry(0.5, 14));
  const spotBeamGeo = trackGeo(new THREE.ConeGeometry(3.4, 9.4, 20, 1, true));

  const spotAngles = [-Math.PI * 0.72, -Math.PI * 0.28, Math.PI * 0.24, Math.PI * 0.76];
  for (const a of spotAngles) {
    const sx = Math.cos(a) * trussR;
    const sz = Math.sin(a) * trussR;
    const target = new THREE.Vector3(Math.cos(a + Math.PI) * 1.4, 0, Math.sin(a + Math.PI) * 1.4);

    const rig = new THREE.Group();
    rig.position.set(sx, trussY - 0.3, sz);
    rig.lookAt(target);
    group.add(rig);

    const housing = new THREE.Mesh(spotHeadGeo, ironMat);
    housing.rotation.x = Math.PI / 2;
    rig.add(housing);

    const lens = new THREE.Mesh(lensGeo, lampBulbMat);
    lens.position.z = 0.35;
    rig.add(lens);

    // Angled narrow volumetric beam sweeping toward ring center
    const beam = new THREE.Mesh(spotBeamGeo, beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.z = 4.9;
    rig.add(beam);
  }

  // --- 8. Hanging Iron Cage Lanterns Casting Warm Glow Around the Room ---
  const lanternGlowMats: THREE.MeshBasicMaterial[] = [];
  const lanternRadius = 14.4;
  const lanternCoords: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.9 + (i / 5) * Math.PI * 0.8 + Math.PI * 0.0;
    lanternCoords.push([Math.cos(a) * lanternRadius, Math.sin(a) * lanternRadius]);
  }
  // Two side-front hanging lanterns high out of camera path
  lanternCoords.push([-14.6, 3.8], [14.6, 3.8]);

  for (const [lx, lz] of lanternCoords) {
    const lGroup = new THREE.Group();
    lGroup.position.set(lx, 6.2, lz);
    group.add(lGroup);

    const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 5.9, 6)), ironMat);
    cord.position.y = 3.2;
    lGroup.add(cord);

    const topCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.46, 0.24, 6)), ironMat);
    topCap.position.y = 0.32;
    lGroup.add(topCap);

    const botCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.14, 6)), ironMat);
    botCap.position.y = -0.34;
    lGroup.add(botCap);

    const glowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffba63 }));
    lanternGlowMats.push(glowMat);
    const bulb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 8)), glowMat);
    lGroup.add(bulb);

    // Subtle cage bar struts
    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2;
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 5)), ironMat);
      bar.position.set(Math.cos(ba) * 0.26, 0, Math.sin(ba) * 0.26);
      lGroup.add(bar);
    }
  }

  // Warm interior bounce lights tucked inside the club walls so brick & crowd faces catch dramatic light
  const backGlow = new THREE.PointLight(0xffa94f, 22, 24, 1.5);
  backGlow.position.set(0, 5.6, -11.8);
  group.add(backGlow);

  const leftWallFill = new THREE.PointLight(0xe68d4a, 12, 20, 1.6);
  leftWallFill.position.set(-12.2, 4.6, -4.5);
  group.add(leftWallFill);

  const rightWallFill = new THREE.PointLight(0x6e8fb8, 10, 20, 1.6);
  rightWallFill.position.set(12.2, 4.6, -4.5);
  group.add(rightWallFill);

  // --- 9. Realistic Standing Human Club Crowd (Back 225° Arc + Flanking Rows) ---
  // Leaves the foreground +Z corridor completely open so portrait/desktop cameras never clip into spectators.
  const spectators: SpectatorMeta[] = [];

  const crowdTiers = [
    // Inner floor row right behind the Manila ropes
    { r: 10.6, tierY: -0.34, startA: Math.PI * -0.1, endA: Math.PI * 1.1, spacing: 1.18 },
    // Elevated concrete step tier behind them so heads layer realistically
    { r: 12.25, tierY: 0.26, startA: Math.PI * -0.04, endA: Math.PI * 1.04, spacing: 1.14 },
    // Rear standing gallery terrace
    { r: 13.85, tierY: 0.86, startA: Math.PI * 0.08, endA: Math.PI * 0.92, spacing: 1.24 },
  ];

  // Low stepped concrete risers under tiers 1 and 2
  for (let t = 1; t < crowdTiers.length; t++) {
    const tier = crowdTiers[t];
    const segs = 18;
    const arcLen = tier.endA - tier.startA;
    for (let s = 0; s < segs; s++) {
      const a = tier.startA + ((s + 0.5) / segs) * arcLen;
      const sx = Math.cos(a) * tier.r;
      const sz = -Math.sin(a) * tier.r;
      const stepW = ((arcLen * tier.r) / segs) * 1.08;
      const stepH = tier.tierY + 0.34;
      const block = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(stepW, stepH, 1.48)),
        concreteTrimMat
      );
      block.position.set(sx, -0.34 + stepH * 0.5, sz);
      block.rotation.y = a - Math.PI / 2;
      block.receiveShadow = true;
      group.add(block);
    }
  }

  for (let t = 0; t < crowdTiers.length; t++) {
    const tier = crowdTiers[t];
    const arcSpan = tier.endA - tier.startA;
    const count = Math.floor((arcSpan * tier.r) / tier.spacing);
    for (let k = 0; k < count; k++) {
      const frac = (k + 0.5) / count;
      const a = tier.startA + frac * arcSpan + (Math.random() - 0.5) * 0.025;
      const dist = tier.r + (Math.random() - 0.5) * 0.28;
      const sx = Math.cos(a) * dist;
      const sz = -Math.sin(a) * dist;
      const yaw = Math.atan2(-sx, -sz) + (Math.random() - 0.5) * 0.22;
      const rRoll = Math.random();
      spectators.push({
        x: sx,
        y: tier.tierY,
        z: sz,
        yaw,
        phase: Math.random() * Math.PI * 2,
        scale: 0.9 + Math.random() * 0.18,
        widthScale: 0.92 + Math.random() * 0.2,
        behavior: rRoll < 0.42 ? 'clap' : rRoll < 0.78 ? 'fist' : 'lean',
        hasLighter: Math.random() < 0.12 && t >= 1,
        hairStyle: Math.floor(Math.random() * 3),
      });
    }
  }

  const crowdCount = spectators.length;

  // Sculpted anatomical instanced meshes (ZERO cones/boxes for human crowd)
  const torsoGeo = trackGeo(buildCrowdTorsoGeo());
  const headGeo = trackGeo(buildCrowdHeadGeo());
  const hairGeo = trackGeo(new THREE.SphereGeometry(0.126, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.56, 4, 8));
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.052, 0.42, 4, 8));
  const fistGeo = trackGeo(new THREE.SphereGeometry(0.056, 8, 6));

  const torsoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.05 }));
  const legMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.02 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0.02 }));
  const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.06 }));
  const sleeveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.04 }));

  const specTorsos = new THREE.InstancedMesh(torsoGeo, torsoMat, crowdCount);
  const specHeads = new THREE.InstancedMesh(headGeo, skinMat, crowdCount);
  const specHair = new THREE.InstancedMesh(hairGeo, hairMat, crowdCount);
  const specLegsL = new THREE.InstancedMesh(legGeo, legMat, crowdCount);
  const specLegsR = new THREE.InstancedMesh(legGeo, legMat, crowdCount);
  const specArmsL = new THREE.InstancedMesh(armGeo, sleeveMat, crowdCount);
  const specArmsR = new THREE.InstancedMesh(armGeo, sleeveMat, crowdCount);
  const specFistsL = new THREE.InstancedMesh(fistGeo, skinMat, crowdCount);
  const specFistsR = new THREE.InstancedMesh(fistGeo, skinMat, crowdCount);

  for (const m of [
    specTorsos,
    specHeads,
    specHair,
    specLegsL,
    specLegsR,
    specArmsL,
    specArmsR,
    specFistsL,
    specFistsR,
  ]) {
    m.frustumCulled = false;
  }

  // Grounded casual street clothes & martial arts tunic palettes
  const shirtPalette = [
    0x272a30, // charcoal hoodie
    0x5e2428, // burgundy jacket
    0x29394f, // faded indigo denim
    0x3f4938, // olive canvas
    0x4b3b2c, // brown leather/suede
    0x2f2536, // plum bomber
    0x7c7469, // off-white cotton gi tunic
    0x6e4326, // rust flannel
    0x1d1e22, // matte black tee
  ];
  const pantPalette = [0x1c2028, 0x2a2726, 0x1a2634, 0x332d25, 0x18181b];
  const skinPalette = [0xd4aa87, 0xb88662, 0x8d5e3e, 0xe0bd9d, 0x6d4730, 0xc79974];
  const hairPalette = [0x181412, 0x2c2018, 0x121010, 0x3b2c20, 0x4b4642];

  for (let i = 0; i < crowdCount; i++) {
    const shirt = shirtPalette[(i * 7 + (i % 3)) % shirtPalette.length];
    _color.setHex(shirt);
    specTorsos.setColorAt(i, _color);
    specArmsL.setColorAt(i, _color);
    specArmsR.setColorAt(i, _color);

    _color.setHex(pantPalette[(i * 3) % pantPalette.length]);
    specLegsL.setColorAt(i, _color);
    specLegsR.setColorAt(i, _color);

    _color.setHex(skinPalette[(i * 5) % skinPalette.length]);
    specHeads.setColorAt(i, _color);
    specFistsL.setColorAt(i, _color);
    specFistsR.setColorAt(i, _color);

    _color.setHex(hairPalette[(i * 11) % hairPalette.length]);
    specHair.setColorAt(i, _color);
  }

  group.add(
    specTorsos,
    specHeads,
    specHair,
    specLegsL,
    specLegsR,
    specArmsL,
    specArmsR,
    specFistsL,
    specFistsR
  );

  // Subtle flickering lighter / ambient phone glints held deep in the crowd
  const lighterSpecs = spectators.filter((s) => s.hasLighter);
  const lighterMesh = new THREE.InstancedMesh(
    trackGeo(new THREE.SphereGeometry(0.048, 6, 6)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffd280,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    ),
    Math.max(1, lighterSpecs.length)
  );
  lighterMesh.frustumCulled = false;
  group.add(lighterMesh);

  // --- 10. Drifting Chalk Dust Motes Swirling Inside the Overhead Spotlights ---
  const dustCount = 86;
  const dustGeo = trackGeo(new THREE.OctahedronGeometry(0.032, 0));
  const dustMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffdfad,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  dustMesh.frustumCulled = false;

  const dustMotes: DustMote[] = Array.from({ length: dustCount }, (_, i) => {
    const a = Math.random() * Math.PI * 2;
    const rad = Math.random() * 9.5;
    return {
      x: Math.cos(a) * rad,
      y: 0.4 + Math.random() * 7.8,
      z: Math.sin(a) * rad,
      vx: (Math.random() - 0.5) * 0.16,
      vy: (Math.random() - 0.35) * 0.14,
      vz: (Math.random() - 0.5) * 0.16,
      phase: i * 0.73,
      scale: 0.55 + Math.random() * 1.15,
    };
  });
  group.add(dustMesh);

  // --- Frame Update ---
  const update = (dt: number, elapsed: number, excitement = 0.25) => {
    // Subtle indoor ventilation draft on championship banners
    for (let i = 0; i < bannerPivots.length; i++) {
      bannerPivots[i].rotation.x = 0.025 + Math.sin(elapsed * 1.15 + i * 1.4) * 0.028;
      bannerPivots[i].rotation.z = Math.cos(elapsed * 0.9 + i * 1.1) * 0.015;
    }

    // Iron Bell swings slightly during big combat moments
    bellPivot.rotation.z = Math.sin(elapsed * 1.1) * (0.015 + excitement * 0.065);

    // Subtle warm shimmer on hanging iron lanterns & central beam pulse
    for (let i = 0; i < lanternGlowMats.length; i++) {
      const f = 0.9 + Math.sin(elapsed * 6.4 + i * 2.1) * 0.07 + Math.sin(elapsed * 12.1 + i) * 0.03;
      lanternGlowMats[i].color.setRGB(1.0 * f, 0.72 * f, 0.36 * f);
    }
    beamMat.uniforms.uIntensity.value = 0.02 + excitement * 0.012 + Math.sin(elapsed * 2.0) * 0.002;

    // Animate standing human club crowd naturally (breathing, clapping, fist pumping, leaning forward)
    const speed = 2.8 + excitement * 6.8;
    const hopAmp = excitement > 0.35 ? (excitement - 0.3) * 0.14 : 0.012;
    let lightIdx = 0;

    for (let i = 0; i < crowdCount; i++) {
      const sp = spectators[i];
      const sc = sp.scale;
      const ws = sp.widthScale;
      const cosY = Math.cos(sp.yaw);
      const sinY = Math.sin(sp.yaw);
      // Local right vector (+X rotated by yaw) and forward vector (+Z rotated by yaw)
      const rx = cosY;
      const rz = -sinY;
      const fx = sinY;
      const fz = cosY;

      const wave = Math.sin(elapsed * speed + sp.phase);
      const breath = Math.sin(elapsed * 1.8 + sp.phase) * 0.018;
      const hop = Math.max(0, wave) * hopAmp * (sp.behavior === 'fist' ? 1.25 : 0.8);
      const lean = (sp.behavior === 'lean' ? 0.14 : 0.06) + excitement * 0.14;
      const sway = Math.sin(elapsed * 1.4 + sp.phase) * 0.035;

      // Legs stay grounded on the concrete step
      const legY = sp.y + 0.39 * sc;
      _dummy.position.set(sp.x - rx * 0.105 * sc, legY, sp.z - rz * 0.105 * sc);
      _dummy.rotation.set(0, sp.yaw, 0);
      _dummy.scale.set(sc * ws, sc, sc);
      _dummy.updateMatrix();
      specLegsL.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(sp.x + rx * 0.105 * sc, legY, sp.z + rz * 0.105 * sc);
      _dummy.rotation.set(0, sp.yaw, 0);
      _dummy.scale.set(sc * ws, sc, sc);
      _dummy.updateMatrix();
      specLegsR.setMatrixAt(i, _dummy.matrix);

      // Torso leans forward into the fight pit
      const torsoY = sp.y + (1.06 + breath) * sc + hop;
      const leanFwd = lean * 0.16;
      const tx = sp.x + fx * leanFwd * sc;
      const tz = sp.z + fz * leanFwd * sc;
      _dummy.position.set(tx, torsoY, tz);
      _dummy.rotation.set(lean, sp.yaw, sway, 'YXZ');
      _dummy.scale.set(sc * ws, sc, sc);
      _dummy.updateMatrix();
      specTorsos.setMatrixAt(i, _dummy.matrix);

      // Head & dark hair cap
      const headY = sp.y + (1.53 + breath) * sc + hop;
      const hx = sp.x + fx * (leanFwd + 0.04) * sc;
      const hz = sp.z + fz * (leanFwd + 0.04) * sc;
      const headYaw = sp.yaw + Math.sin(elapsed * 0.9 + sp.phase) * 0.08;
      _dummy.position.set(hx, headY, hz);
      _dummy.rotation.set(lean * 0.35, headYaw, 0, 'YXZ');
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      specHeads.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(hx, headY + 0.032 * sc, hz - fz * 0.01 * sc);
      _dummy.rotation.set(lean * 0.35 - 0.12, headYaw, 0, 'YXZ');
      _dummy.scale.set(sc * 1.02, sc * (sp.hairStyle === 2 ? 0.85 : 1.05), sc * 1.04);
      _dummy.updateMatrix();
      specHair.setMatrixAt(i, _dummy.matrix);

      // Articulated Left & Right Arms + Fists
      const shoulderY = torsoY + 0.21 * sc;
      const shDist = 0.245 * sc * ws;

      let lPitch = -0.35;
      let rPitch = -0.35;
      let lRoll = 0.18;
      let rRoll = -0.18;
      let lIn = 0;
      let rIn = 0;

      if (sp.behavior === 'clap') {
        // Rhythmic clapping right in front of chest, faster on heavy hits
        const clapAmt = (0.5 + 0.5 * Math.sin(elapsed * (3.8 + excitement * 7.2) + sp.phase)) * (0.28 + excitement * 0.72);
        lPitch = -1.25;
        rPitch = -1.25;
        lRoll = 0.35 - clapAmt * 0.22;
        rRoll = -0.35 + clapAmt * 0.22;
        lIn = 0.14 + clapAmt * 0.08;
        rIn = 0.14 + clapAmt * 0.08;
      } else if (sp.behavior === 'fist') {
        // Fist-pumping overhead during exciting exchanges
        const pump = Math.max(0, Math.sin(elapsed * (3.2 + excitement * 6.5) + sp.phase));
        const raised = excitement * 1.4 + pump * (0.35 + excitement * 0.85);
        lPitch = -0.45 - raised * 0.65;
        rPitch = -0.95 - raised * 1.05;
        lRoll = 0.22;
        rRoll = -0.16;
      } else {
        // Eager leaning hands bracing forward
        lPitch = -0.78 - excitement * 0.4;
        rPitch = -0.78 - excitement * 0.4;
        lRoll = 0.24;
        rRoll = -0.24;
      }

      // Compute left arm center & fist tip
      const lArmX = tx - rx * (shDist - lIn * sc) + fx * (Math.sin(-lPitch) * 0.22) * sc;
      const lArmY = shoulderY - Math.cos(-lPitch) * 0.2 * sc;
      const lArmZ = tz - rz * (shDist - lIn * sc) + fz * (Math.sin(-lPitch) * 0.22) * sc;
      _dummy.position.set(lArmX, lArmY, lArmZ);
      _dummy.rotation.set(lPitch, sp.yaw, lRoll, 'YXZ');
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      specArmsL.setMatrixAt(i, _dummy.matrix);

      const lFistX = tx - rx * (shDist - lIn * 1.35 * sc) + fx * (Math.sin(-lPitch) * 0.42) * sc;
      const lFistY = shoulderY - Math.cos(-lPitch) * 0.4 * sc;
      const lFistZ = tz - rz * (shDist - lIn * 1.35 * sc) + fz * (Math.sin(-lPitch) * 0.42) * sc;
      _dummy.position.set(lFistX, lFistY, lFistZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      specFistsL.setMatrixAt(i, _dummy.matrix);

      // Compute right arm center & fist tip
      const rArmX = tx + rx * (shDist - rIn * sc) + fx * (Math.sin(-rPitch) * 0.22) * sc;
      const rArmY = shoulderY - Math.cos(-rPitch) * 0.2 * sc;
      const rArmZ = tz + rz * (shDist - rIn * sc) + fz * (Math.sin(-rPitch) * 0.22) * sc;
      _dummy.position.set(rArmX, rArmY, rArmZ);
      _dummy.rotation.set(rPitch, sp.yaw, rRoll, 'YXZ');
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      specArmsR.setMatrixAt(i, _dummy.matrix);

      const rFistX = tx + rx * (shDist - rIn * 1.35 * sc) + fx * (Math.sin(-rPitch) * 0.42) * sc;
      const rFistY = shoulderY - Math.cos(-rPitch) * 0.4 * sc;
      const rFistZ = tz + rz * (shDist - rIn * 1.35 * sc) + fz * (Math.sin(-rPitch) * 0.42) * sc;
      _dummy.position.set(rFistX, rFistY, rFistZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      specFistsR.setMatrixAt(i, _dummy.matrix);

    // Optional warm lighter spark raised overhead in the crowd
    if (sp.hasLighter && lightIdx < lighterMesh.count) {
        _dummy.position.set(rFistX, rFistY + 0.08 * sc, rFistZ);
        _dummy.scale.setScalar(0.85 + Math.sin(elapsed * 9 + sp.phase) * 0.25);
        _dummy.updateMatrix();
        lighterMesh.setMatrixAt(lightIdx++, _dummy.matrix);
      }
    }
    while (lightIdx < lighterMesh.count) {
      _dummy.position.set(0, -10, 0);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      lighterMesh.setMatrixAt(lightIdx++, _dummy.matrix);
    }

    specTorsos.instanceMatrix.needsUpdate = true;
    specHeads.instanceMatrix.needsUpdate = true;
    specHair.instanceMatrix.needsUpdate = true;
    specLegsL.instanceMatrix.needsUpdate = true;
    specLegsR.instanceMatrix.needsUpdate = true;
    specArmsL.instanceMatrix.needsUpdate = true;
    specArmsR.instanceMatrix.needsUpdate = true;
    specFistsL.instanceMatrix.needsUpdate = true;
    specFistsR.instanceMatrix.needsUpdate = true;
    lighterMesh.instanceMatrix.needsUpdate = true;

    // Swirl atmospheric dust motes lazily through the overhead spotlight cones
    for (let i = 0; i < dustCount; i++) {
      const m = dustMotes[i];
      m.x += (m.vx + Math.sin(elapsed * 0.65 + m.phase) * 0.09) * dt;
      m.y += (m.vy + Math.cos(elapsed * 0.5 + m.phase) * 0.06) * dt;
      m.z += (m.vz + Math.sin(elapsed * 0.55 + m.phase * 1.3) * 0.09) * dt;

      if (m.y > 8.6 || m.y < 0.25 || m.x * m.x + m.z * m.z > 110) {
        const a = Math.random() * Math.PI * 2;
        const rad = Math.random() * 8.0;
        m.x = Math.cos(a) * rad;
        m.y = 0.6 + Math.random() * 7.2;
        m.z = Math.sin(a) * rad;
      }

      _dummy.position.set(m.x, m.y, m.z);
      _dummy.rotation.set(elapsed * 0.8 + m.phase, elapsed * 0.5, 0);
      _dummy.scale.setScalar(m.scale * (0.7 + 0.3 * Math.sin(elapsed * 2.4 + m.phase)));
      _dummy.updateMatrix();
      dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    scene.remove(group);
    for (const d of disposables) d.dispose();
  };

  return { group, update, dispose };
}
