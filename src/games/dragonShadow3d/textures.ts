import * as THREE from 'three';

export interface ProceduralTexturePack {
  stoneColor: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  stoneRoughness: THREE.CanvasTexture;
  cliffColor: THREE.CanvasTexture;
  cliffBump: THREE.CanvasTexture;
  dragonScaleColor: THREE.CanvasTexture;
  dragonScaleBump: THREE.CanvasTexture;
  waterfallTex: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  emberGlow: THREE.CanvasTexture;
  skyDomeTex: THREE.CanvasTexture;
  runeArrowLeft: THREE.CanvasTexture;
  runeArrowRight: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  const allTextures: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    allTextures.push(t);
    return t;
  };

  // 1. Weathered Himalayan Carved Stone Track (Color, Bump, Roughness)
  const [sc, sCtx] = makeCanvas(512, 512);
  const [sb, sbCtx] = makeCanvas(512, 512);
  const [sr, srCtx] = makeCanvas(512, 512);

  sCtx.fillStyle = '#1b1d24';
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#404040';
  sbCtx.fillRect(0, 0, 512, 512);
  srCtx.fillStyle = '#b0b0b0';
  srCtx.fillRect(0, 0, 512, 512);

  const rows = 4;
  const cols = 3;
  const cw = 512 / cols;
  const ch = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offset = r % 2 === 0 ? 0 : cw * 0.5;
      for (let wrap = -1; wrap <= 1; wrap++) {
        const x = c * cw + offset + wrap * 512;
        const y = r * ch;
        const shade = 34 + ((r * 17 + c * 29) % 18);
        const warm = c === 1 ? 4 : 0;
        sCtx.fillStyle = `rgb(${shade + warm}, ${shade + 2}, ${shade + 9})`;
        sCtx.fillRect(x + 4, y + 4, cw - 8, ch - 8);

        // Chiseled edge highlight
        sCtx.strokeStyle = 'rgba(130, 145, 175, 0.22)';
        sCtx.lineWidth = 2;
        sCtx.strokeRect(x + 6, y + 6, cw - 12, ch - 12);

        // Rain puddle patches (glossy dark areas in roughness map)
        if ((r + c) % 2 === 0) {
          const grad = srCtx.createRadialGradient(
            x + cw * 0.5,
            y + ch * 0.5,
            6,
            x + cw * 0.5,
            y + ch * 0.5,
            cw * 0.42
          );
          grad.addColorStop(0, '#2e2e2e');
          grad.addColorStop(1, '#c8c8c8');
          srCtx.fillStyle = grad;
          srCtx.fillRect(x + 4, y + 4, cw - 8, ch - 8);
        }

        sbCtx.fillStyle = `rgb(${155 + ((r * 11 + c * 7) % 45)},${155 + ((r * 11 + c * 7) % 45)},${155 + ((r * 11 + c * 7) % 45)})`;
        sbCtx.fillRect(x + 5, y + 5, cw - 10, ch - 10);
      }
    }
  }

  // Subtle carved antique bronze lane dividers
  [170, 342].forEach((lx) => {
    sCtx.fillStyle = 'rgba(168, 126, 62, 0.48)';
    sCtx.fillRect(lx - 3, 0, 6, 512);
    sCtx.fillStyle = 'rgba(245, 198, 92, 0.35)';
    for (let dy = 0; dy < 512; dy += 64) {
      sCtx.fillRect(lx - 1, dy + 8, 2, 34);
    }
  });

  // Fine mineral grain cracks
  for (let i = 0; i < 180; i++) {
    const gx = (i * 73) % 512;
    const gy = (i * 139) % 512;
    sCtx.fillStyle = i % 3 === 0 ? 'rgba(90, 120, 95, 0.14)' : 'rgba(10, 12, 18, 0.28)';
    sCtx.fillRect(gx, gy, 3 + (i % 6), 2 + (i % 4));
  }

  const stoneColor = track(finalizeTex(sc, true, maxAnisotropy, 1, 2));
  const stoneBump = track(finalizeTex(sb, false, maxAnisotropy, 1, 2));
  const stoneRoughness = track(finalizeTex(sr, false, maxAnisotropy, 1, 2));

  // 2. Himalayan Mossy Dark Basalt Cliff Rock
  const [cc, cCtx] = makeCanvas(512, 512);
  const [cb, cbCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = '#121819';
  cCtx.fillRect(0, 0, 512, 512);
  cbCtx.fillStyle = '#606060';
  cbCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * 512;
    const h = 10 + (i % 12);
    const v = 22 + ((i * 13) % 24);
    cCtx.fillStyle = `rgb(${v}, ${v + 8}, ${v + 9})`;
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      cCtx.lineTo(x, y + Math.sin(i * 1.4 + x * 0.025) * 9);
    }
    cCtx.lineTo(512, y + h);
    cCtx.lineTo(0, y + h);
    cCtx.closePath();
    cCtx.fill();

    const bv = 90 + ((i * 23) % 130);
    cbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    cbCtx.fillRect(0, y, 512, h);
  }
  // Lush damp moss patches clinging to cliff strata
  for (let i = 0; i < 62; i++) {
    const x = (i * 89) % 512;
    const y = (i * 47) % 512;
    const rx = 20 + (i % 34);
    const ry = 8 + (i % 14);
    const mg = cCtx.createRadialGradient(x, y, 2, x, y, rx);
    mg.addColorStop(0, 'rgba(34, 84, 48, 0.72)');
    mg.addColorStop(0.65, 'rgba(20, 54, 34, 0.42)');
    mg.addColorStop(1, 'rgba(18, 24, 25, 0)');
    cCtx.fillStyle = mg;
    cCtx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  }
  const cliffColor = track(finalizeTex(cc, true, maxAnisotropy, 1, 2));
  const cliffBump = track(finalizeTex(cb, false, maxAnisotropy, 1, 2));

  // 3. Carved-Stone Chinese Dragon with Glowing Molten Magma Cracks
  const [dc, dCtx] = makeCanvas(512, 512);
  const [db, dbCtx] = makeCanvas(512, 512);
  dCtx.fillStyle = '#1c1d22';
  dCtx.fillRect(0, 0, 512, 512);
  dbCtx.fillStyle = '#262626';
  dbCtx.fillRect(0, 0, 512, 512);

  const scaleR = 32;
  for (let row = -1; row < 20; row++) {
    const y = row * 28;
    const offX = row % 2 === 0 ? 0 : scaleR;
    for (let col = -1; col < 10; col++) {
      const x = col * scaleR * 2 + offX;
      // Chiseled dark volcanic stone scale
      const g = dCtx.createRadialGradient(x, y - 6, 3, x, y + 6, scaleR);
      g.addColorStop(0, '#494b54');
      g.addColorStop(0.65, '#2b2d34');
      g.addColorStop(0.9, '#191a1f');
      g.addColorStop(1, '#ff5210');
      dCtx.fillStyle = g;
      dCtx.beginPath();
      dCtx.arc(x, y, scaleR, 0, Math.PI * 2);
      dCtx.fill();

      // Glowing molten magma fissure rim between carved stone plates
      dCtx.strokeStyle = 'rgba(255, 92, 20, 0.85)';
      dCtx.lineWidth = 2.4;
      dCtx.stroke();

      const bg = dbCtx.createRadialGradient(x, y - 4, 2, x, y + 4, scaleR);
      bg.addColorStop(0, '#f2f2f2');
      bg.addColorStop(0.82, '#858585');
      bg.addColorStop(1, '#080808');
      dbCtx.fillStyle = bg;
      dbCtx.beginPath();
      dbCtx.arc(x, y, scaleR, 0, Math.PI * 2);
      dbCtx.fill();
    }
  }
  // Jagged glowing lava veins cracking across carved stone armor
  dCtx.strokeStyle = '#ffae22';
  dCtx.lineWidth = 2.2;
  for (let i = 0; i < 14; i++) {
    dCtx.beginPath();
    let vx = (i * 53) % 512;
    let vy = (i * 37) % 512;
    dCtx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += ((i + s * 7) % 2 === 0 ? 1 : -1) * (16 + (s * 9) % 24);
      vy += 22 + (s * 11) % 18;
      dCtx.lineTo(vx, vy);
    }
    dCtx.stroke();
  }
  const dragonScaleColor = track(finalizeTex(dc, true, maxAnisotropy, 2, 2));
  const dragonScaleBump = track(finalizeTex(db, false, maxAnisotropy, 2, 2));

  // 4. Roaring Waterfall Foam Texture
  const [wc, wCtx] = makeCanvas(256, 512);
  const wGrad = wCtx.createLinearGradient(0, 0, 256, 0);
  wGrad.addColorStop(0, '#102b3d');
  wGrad.addColorStop(0.5, '#25607c');
  wGrad.addColorStop(1, '#102b3d');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 95; i++) {
    const x = (i * 31) % 256;
    const y = (i * 77) % 512;
    const len = 36 + (i % 90);
    wCtx.fillStyle = i % 3 === 0 ? 'rgba(225, 248, 255, 0.72)' : 'rgba(135, 212, 242, 0.42)';
    wCtx.fillRect(x, y, 2 + (i % 5), len);
  }
  const waterfallTex = track(finalizeTex(wc, true, maxAnisotropy, 1, 2));

  // 5. Soft Radial Contact Shadow Disc
  const [shc, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.82)');
  shGrad.addColorStop(0.55, 'rgba(0,0,0,0.38)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowDisc = track(finalizeTex(shc, true, maxAnisotropy));
  shadowDisc.wrapS = THREE.ClampToEdgeWrapping;
  shadowDisc.wrapT = THREE.ClampToEdgeWrapping;

  // 6. Fiery Ember Radial Glow Sprite
  const [ec, eCtx] = makeCanvas(128, 128);
  const eGrad = eCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  eGrad.addColorStop(0, 'rgba(255, 248, 200, 1)');
  eGrad.addColorStop(0.32, 'rgba(255, 130, 24, 0.9)');
  eGrad.addColorStop(0.7, 'rgba(220, 38, 18, 0.35)');
  eGrad.addColorStop(1, 'rgba(120, 0, 0, 0)');
  eCtx.fillStyle = eGrad;
  eCtx.fillRect(0, 0, 128, 128);
  const emberGlow = track(finalizeTex(ec, true, maxAnisotropy));
  emberGlow.wrapS = THREE.ClampToEdgeWrapping;
  emberGlow.wrapT = THREE.ClampToEdgeWrapping;

  // 7. Pitch-Black Rolling Storm Cloud Sky Dome (#030408 to #0B0F1A)
  const [skyc, skyCtx] = makeCanvas(1024, 512);
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0, '#020306');
  skyGrad.addColorStop(0.28, '#030408');
  skyGrad.addColorStop(0.58, '#060811');
  skyGrad.addColorStop(0.84, '#0b0f1a');
  skyGrad.addColorStop(1, '#040509');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 1024, 512);

  // Dense rolling pitch-black thunderhead cloud banks with faint violet-slate edges
  for (let i = 0; i < 95; i++) {
    const cx = (i * 151) % 1024;
    const cy = 40 + ((i * 47) % 340);
    const rx = 110 + (i % 105);
    const ry = 20 + (i % 28);
    const cg = skyCtx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    if (i % 5 === 0) {
      cg.addColorStop(0, 'rgba(54, 58, 92, 0.28)');
      cg.addColorStop(0.55, 'rgba(18, 22, 38, 0.34)');
    } else {
      cg.addColorStop(0, 'rgba(3, 4, 8, 0.88)');
      cg.addColorStop(0.65, 'rgba(11, 15, 26, 0.55)');
    }
    cg.addColorStop(1, 'rgba(3, 4, 8, 0)');
    skyCtx.fillStyle = cg;
    skyCtx.save();
    skyCtx.translate(cx, cy);
    skyCtx.scale(1, ry / rx);
    skyCtx.beginPath();
    skyCtx.arc(0, 0, rx, 0, Math.PI * 2);
    skyCtx.fill();
    skyCtx.restore();
  }

  // Dim storm-veiled blood-violet moon glow behind thick black clouds
  const moonGrad = skyCtx.createRadialGradient(512, 185, 8, 512, 185, 92);
  moonGrad.addColorStop(0, 'rgba(216, 210, 240, 0.34)');
  moonGrad.addColorStop(0.32, 'rgba(98, 72, 138, 0.16)');
  moonGrad.addColorStop(1, 'rgba(3, 4, 8, 0)');
  skyCtx.fillStyle = moonGrad;
  skyCtx.fillRect(400, 75, 224, 224);

  const skyDomeTex = track(finalizeTex(skyc, true, maxAnisotropy));
  skyDomeTex.wrapS = THREE.RepeatWrapping;
  skyDomeTex.wrapT = THREE.ClampToEdgeWrapping;

  // 8. Glowing Turn Sign Arrow Runes (Left & Right)
  const makeArrowTex = (dir: 'left' | 'right') => {
    const [ac, aCtx] = makeCanvas(256, 256);
    aCtx.clearRect(0, 0, 256, 256);
    aCtx.strokeStyle = '#fbbf24';
    aCtx.fillStyle = 'rgba(251, 191, 36, 0.92)';
    aCtx.shadowColor = '#f59e0b';
    aCtx.shadowBlur = 24;
    aCtx.beginPath();
    if (dir === 'left') {
      aCtx.moveTo(46, 128);
      aCtx.lineTo(132, 52);
      aCtx.lineTo(132, 98);
      aCtx.lineTo(212, 98);
      aCtx.lineTo(212, 158);
      aCtx.lineTo(132, 158);
      aCtx.lineTo(132, 204);
    } else {
      aCtx.moveTo(210, 128);
      aCtx.lineTo(124, 52);
      aCtx.lineTo(124, 98);
      aCtx.lineTo(44, 98);
      aCtx.lineTo(44, 158);
      aCtx.lineTo(124, 158);
      aCtx.lineTo(124, 204);
    }
    aCtx.closePath();
    aCtx.fill();
    const tex = track(finalizeTex(ac, true, maxAnisotropy));
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  };

  const runeArrowLeft = makeArrowTex('left');
  const runeArrowRight = makeArrowTex('right');

  return {
    stoneColor,
    stoneBump,
    stoneRoughness,
    cliffColor,
    cliffBump,
    dragonScaleColor,
    dragonScaleBump,
    waterfallTex,
    shadowDisc,
    emberGlow,
    skyDomeTex,
    runeArrowLeft,
    runeArrowRight,
    dispose: () => allTextures.forEach((t) => t.dispose()),
  };
}
