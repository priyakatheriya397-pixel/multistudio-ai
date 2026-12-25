import * as THREE from 'three';

function hash2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

export interface ArenaTextures {
  stoneRingMap: THREE.CanvasTexture;
  stoneRingBump: THREE.CanvasTexture;
  stoneRingRough: THREE.CanvasTexture;
  brickWallMap: THREE.CanvasTexture;
  brickWallBump: THREE.CanvasTexture;
  groundTileMap: THREE.CanvasTexture;
  groundTileBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  fabricMap: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createArenaTextures(maxAnisotropy: number): ArenaTextures {
  const textures: THREE.CanvasTexture[] = [];

  const register = (tex: THREE.CanvasTexture, isColor: boolean, repeatX = 1, repeatY = 1) => {
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    textures.push(tex);
    return tex;
  };

  // --- 1. Weathered Combat Pit Ring Floor (Wood/Stone/Tatami + Chalk Scuffs & Sweat Sheen) ---
  const ringSize = 1024;
  const ringAlbedoC = document.createElement('canvas');
  ringAlbedoC.width = ringSize;
  ringAlbedoC.height = ringSize;
  const rCtx = ringAlbedoC.getContext('2d')!;

  const ringBumpC = document.createElement('canvas');
  ringBumpC.width = ringSize;
  ringBumpC.height = ringSize;
  const rbCtx = ringBumpC.getContext('2d')!;

  const ringRoughC = document.createElement('canvas');
  ringRoughC.width = ringSize;
  ringRoughC.height = ringSize;
  const rrCtx = ringRoughC.getContext('2d')!;

  const cx = ringSize / 2;
  const cy = ringSize / 2;

  // Deep weathered ash-wood / slate base
  const baseGrad = rCtx.createRadialGradient(cx, cy, 40, cx, cy, ringSize * 0.5);
  baseGrad.addColorStop(0, '#5a4a3c');
  baseGrad.addColorStop(0.55, '#463930');
  baseGrad.addColorStop(0.86, '#332924');
  baseGrad.addColorStop(1, '#261f1c');
  rCtx.fillStyle = baseGrad;
  rCtx.fillRect(0, 0, ringSize, ringSize);

  rbCtx.fillStyle = '#808080';
  rbCtx.fillRect(0, 0, ringSize, ringSize);

  // Subtle glossy center (sweat & worn polish) vs matte scuffed edges
  const roughGrad = rrCtx.createRadialGradient(cx, cy, 50, cx, cy, ringSize * 0.5);
  roughGrad.addColorStop(0, '#6e6e6e');
  roughGrad.addColorStop(0.5, '#9e9e9e');
  roughGrad.addColorStop(1, '#d8d8d8');
  rrCtx.fillStyle = roughGrad;
  rrCtx.fillRect(0, 0, ringSize, ringSize);

  // Horizontal weathered combat planks
  const plankCount = 26;
  const ph = ringSize / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y = p * ph;
    const n = hash2D(p, 1.7, 3);
    rCtx.fillStyle = n > 0.5 ? `rgba(255,232,198,${(n - 0.5) * 0.08})` : `rgba(12,8,6,${(0.5 - n) * 0.14})`;
    rCtx.fillRect(0, y, ringSize, ph - 2);
    rCtx.fillStyle = 'rgba(14,10,8,0.58)';
    rCtx.fillRect(0, y + ph - 2, ringSize, 2);

    rbCtx.fillStyle = '#303030';
    rbCtx.fillRect(0, y + ph - 2, ringSize, 2);

    // Subtle wood grain fibers
    for (let g = 0; g < 6; g++) {
      const gy = y + hash2D(p, g, 9) * (ph - 4);
      rCtx.fillStyle = g % 2 === 0 ? 'rgba(20,14,10,0.12)' : 'rgba(210,175,135,0.05)';
      rCtx.fillRect(0, gy, ringSize, 1.2);
    }

    // Staggered vertical plank joints
    const jointX = ((p * 293) % (ringSize - 120)) + 60;
    rCtx.fillStyle = 'rgba(14,10,8,0.52)';
    rCtx.fillRect(jointX, y, 2, ph);
    rbCtx.fillStyle = '#363636';
    rbCtx.fillRect(jointX, y, 2, ph);
  }

  // Chalk scuff marks & fighter footwork arcs
  for (let i = 0; i < 420; i++) {
    const a = hash2D(i, 2.2, 13) * Math.PI * 2;
    const rad = Math.sqrt(hash2D(i, 5.1, 17)) * ringSize * 0.4;
    const sx = cx + Math.cos(a) * rad;
    const sy = cy + Math.sin(a) * rad;
    const len = 12 + hash2D(i, 8.8, 19) * 34;
    const ang = hash2D(i, 4.4, 23) * Math.PI;
    rCtx.save();
    rCtx.translate(sx, sy);
    rCtx.rotate(ang);
    rCtx.fillStyle = i % 3 === 0 ? 'rgba(235,226,210,0.08)' : 'rgba(16,12,10,0.12)';
    rCtx.fillRect(-len / 2, -1.5, len, 3);
    rCtx.restore();
  }

  // Painted chalk fighting ring circle & Iron Bell crest
  rCtx.save();
  rCtx.translate(cx, cy);

  rCtx.beginPath();
  rCtx.arc(0, 0, ringSize * 0.415, 0, Math.PI * 2);
  rCtx.strokeStyle = 'rgba(228, 214, 186, 0.48)';
  rCtx.lineWidth = 10;
  rCtx.stroke();

  rCtx.beginPath();
  rCtx.arc(0, 0, ringSize * 0.39, 0, Math.PI * 2);
  rCtx.strokeStyle = 'rgba(166, 48, 38, 0.56)';
  rCtx.lineWidth = 18;
  rCtx.stroke();

  rCtx.beginPath();
  rCtx.arc(0, 0, ringSize * 0.145, 0, Math.PI * 2);
  rCtx.strokeStyle = 'rgba(216, 168, 82, 0.72)';
  rCtx.lineWidth = 6;
  rCtx.stroke();

  // Subtle brass emblem at center
  rCtx.strokeStyle = 'rgba(226, 180, 92, 0.65)';
  rCtx.lineWidth = 5;
  rCtx.beginPath();
  rCtx.moveTo(-28, 28);
  rCtx.quadraticCurveTo(-24, -26, 0, -34);
  rCtx.quadraticCurveTo(24, -26, 28, 28);
  rCtx.closePath();
  rCtx.fillStyle = 'rgba(22, 16, 14, 0.45)';
  rCtx.fill();
  rCtx.stroke();
  rCtx.restore();

  // --- 2. Dark Industrial Club Brick Wall Texture ---
  const brickSize = 512;
  const bAlbedo = document.createElement('canvas');
  bAlbedo.width = brickSize;
  bAlbedo.height = brickSize;
  const bCtx = bAlbedo.getContext('2d')!;
  const bBump = document.createElement('canvas');
  bBump.width = brickSize;
  bBump.height = brickSize;
  const bbCtx = bBump.getContext('2d')!;

  bCtx.fillStyle = '#1b1817';
  bCtx.fillRect(0, 0, brickSize, brickSize);
  bbCtx.fillStyle = '#262626';
  bbCtx.fillRect(0, 0, brickSize, brickSize);

  const bRows = 12;
  const bCols = 6;
  const bw = brickSize / bCols;
  const bh = brickSize / bRows;
  for (let r = 0; r < bRows; r++) {
    const off = r % 2 === 1 ? bw * 0.5 : 0;
    for (let c = -1; c <= bCols; c++) {
      const n = hash2D(r, c, 31);
      const red = 44 + Math.floor(n * 24);
      const green = 34 + Math.floor(n * 16);
      const blue = 32 + Math.floor(n * 14);
      bCtx.fillStyle = `rgb(${red},${green},${blue})`;
      bCtx.fillRect(c * bw + off + 3, r * bh + 3, bw - 6, bh - 6);

      const bv = 130 + Math.floor(n * 70);
      bbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bbCtx.fillRect(c * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
    }
  }
  for (let i = 0; i < 4500; i++) {
    const px = hash2D(i, 1.1, 41) * brickSize;
    const py = hash2D(i, 6.3, 47) * brickSize;
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(180,150,130,0.06)';
    bCtx.fillRect(px, py, 2, 2);
  }

  // --- 3. Dark Concrete Club Floor around Ring ---
  const tileSize = 512;
  const gAlbedo = document.createElement('canvas');
  gAlbedo.width = tileSize;
  gAlbedo.height = tileSize;
  const gCtx = gAlbedo.getContext('2d')!;
  const gBump = document.createElement('canvas');
  gBump.width = tileSize;
  gBump.height = tileSize;
  const gbCtx = gBump.getContext('2d')!;

  gCtx.fillStyle = '#262321';
  gCtx.fillRect(0, 0, tileSize, tileSize);
  gbCtx.fillStyle = '#383838';
  gbCtx.fillRect(0, 0, tileSize, tileSize);

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const n = hash2D(r, c, 21);
      const v = 40 + Math.floor(n * 18);
      gCtx.fillStyle = `rgb(${v + 2},${v},${v - 2})`;
      gCtx.fillRect(c * 128 + 2, r * 128 + 2, 124, 124);
      const bv = 135 + Math.floor(n * 50);
      gbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      gbCtx.fillRect(c * 128 + 2, r * 128 + 2, 124, 124);
    }
  }
  for (let i = 0; i < 4000; i++) {
    const px = hash2D(i, 3.1, 14) * tileSize;
    const py = hash2D(i, 7.9, 17) * tileSize;
    gCtx.fillStyle = i % 3 === 0 ? 'rgba(255,240,220,0.035)' : 'rgba(0,0,0,0.12)';
    gCtx.fillRect(px, py, 2.5, 2.5);
  }

  // --- 4. Aged Dark Timber Grain ---
  const woodSize = 256;
  const wAlbedo = document.createElement('canvas');
  wAlbedo.width = woodSize;
  wAlbedo.height = woodSize;
  const wCtx = wAlbedo.getContext('2d')!;
  const wBump = document.createElement('canvas');
  wBump.width = woodSize;
  wBump.height = woodSize;
  const wbCtx = wBump.getContext('2d')!;

  wCtx.fillStyle = '#3b261d';
  wCtx.fillRect(0, 0, woodSize, woodSize);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, woodSize, woodSize);
  for (let y = 0; y < woodSize; y++) {
    const wave = Math.sin(y * 0.14) * 7 + Math.sin(y * 0.45) * 3;
    const n = hash2D(y, 1, 55);
    wCtx.fillStyle = y % 2 === 0 ? `rgba(18,10,8,${0.12 + n * 0.14})` : `rgba(110,72,48,${0.06 + n * 0.08})`;
    wCtx.fillRect(0, y, woodSize, 1);
    const b = Math.floor(110 + wave * 3 + n * 24);
    wbCtx.fillStyle = `rgb(${b},${b},${b})`;
    wbCtx.fillRect(0, y, woodSize, 1);
  }

  // --- 5. Woven Martial Arts Gi Fabric Texture ---
  const fabSize = 128;
  const fC = document.createElement('canvas');
  fC.width = fabSize;
  fC.height = fabSize;
  const fCtx = fC.getContext('2d')!;
  fCtx.fillStyle = '#dadada';
  fCtx.fillRect(0, 0, fabSize, fabSize);
  for (let y = 0; y < fabSize; y += 2) {
    for (let x = 0; x < fabSize; x += 2) {
      const alt = ((x + y) / 2) % 2 === 0;
      fCtx.fillStyle = alt ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.12)';
      fCtx.fillRect(x, y, 2, 1);
    }
  }

  // --- 6. Soft Radial Contact Shadow ---
  const csSize = 128;
  const csC = document.createElement('canvas');
  csC.width = csSize;
  csC.height = csSize;
  const csCtx = csC.getContext('2d')!;
  const csGrad = csCtx.createRadialGradient(
    csSize / 2, csSize / 2, 4,
    csSize / 2, csSize / 2, csSize * 0.48
  );
  csGrad.addColorStop(0, 'rgba(6, 4, 4, 0.82)');
  csGrad.addColorStop(0.55, 'rgba(6, 4, 4, 0.42)');
  csGrad.addColorStop(1, 'rgba(6, 4, 4, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, csSize, csSize);

  return {
    stoneRingMap: register(new THREE.CanvasTexture(ringAlbedoC), true),
    stoneRingBump: register(new THREE.CanvasTexture(ringBumpC), false),
    stoneRingRough: register(new THREE.CanvasTexture(ringRoughC), false),
    brickWallMap: register(new THREE.CanvasTexture(bAlbedo), true, 8, 2),
    brickWallBump: register(new THREE.CanvasTexture(bBump), false, 8, 2),
    groundTileMap: register(new THREE.CanvasTexture(gAlbedo), true, 8, 8),
    groundTileBump: register(new THREE.CanvasTexture(gBump), false, 8, 8),
    woodMap: register(new THREE.CanvasTexture(wAlbedo), true, 1, 2),
    woodBump: register(new THREE.CanvasTexture(wBump), false, 1, 2),
    fabricMap: register(new THREE.CanvasTexture(fC), true, 3, 3),
    contactShadow: register(new THREE.CanvasTexture(csC), true),
    dispose: () => {
      for (const t of textures) t.dispose();
    },
  };
}
