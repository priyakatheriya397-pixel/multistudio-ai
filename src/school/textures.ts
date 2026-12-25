import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.max(1, Math.min(anisotropy, 8));
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  courtyardPavers: THREE.CanvasTexture;
  corridorTiles: THREE.CanvasTexture;
  grassField: THREE.CanvasTexture;
  outerGrass: THREE.CanvasTexture;
  roadAsphalt: THREE.CanvasTexture;
  wallCream: THREE.CanvasTexture;
  wallTerracotta: THREE.CanvasTexture;
  woodDesk: THREE.CanvasTexture;
  bookShelves: THREE.CanvasTexture;
  indianFlag: THREE.CanvasTexture;
  basketballCourt: THREE.CanvasTexture;
  busSide: THREE.CanvasTexture;
  mainGateSign: THREE.CanvasTexture;
  canteenMenu: THREE.CanvasTexture;
  noticeBoard: THREE.CanvasTexture;
  periodicTable: THREE.CanvasTexture;
  codeScreen: THREE.CanvasTexture;
  makeSign: (title: string, subtitle?: string, bg?: string, fg?: string, accent?: string, w?: number, h?: number) => THREE.CanvasTexture;
  makePlaque: (label: string, sub?: string) => THREE.CanvasTexture;
  makeChalkboard: (heading: string, lines: string[], diagram?: 'math' | 'science' | 'english' | 'history' | 'trig' | 'physics' | 'coding' | 'junior') => THREE.CanvasTexture;
  makeShirtTexture: (isTracksuit: boolean, baseHex: string, pipingHex: string, isPlayer: boolean) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createTextureBundle(maxAnisotropy: number): TextureBundle {
  const created: THREE.CanvasTexture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // 1. Interlocking courtyard pavers
  const courtyardPavers = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#c8b8a2';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 8;
    const rows = 16;
    const bw = 512 / cols;
    const bh = 512 / rows;
    const palette = ['#d6c2ab', '#c99f86', '#cfbaa2', '#bf9c84', '#d8c8b6'];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + off;
        const y = r * bh;
        ctx.fillStyle = palette[(r * 7 + col * 3 + 100) % palette.length];
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + 2, y + 2, bw - 4, 4);
      }
    }
    return reg(finalizeTex(c, maxAnisotropy, 14, 10));
  })();

  // 2. Corridor terrazzo tiles
  const corridorTiles = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#e5ded2';
    ctx.fillRect(0, 0, 512, 512);
    const step = 128;
    for (let y = 0; y < 512; y += step) {
      for (let x = 0; x < 512; x += step) {
        ctx.fillStyle = ((x / step + y / step) % 2 === 0) ? '#ebe5da' : '#dfd7c9';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    // subtle terrazzo speckles
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(90,82,70,0.16)' : i % 3 === 1 ? 'rgba(255,255,255,0.35)' : 'rgba(140,120,100,0.14)';
      const rx = (i * 73) % 512;
      const ry = (i * 151) % 512;
      ctx.fillRect(rx, ry, 2 + (i % 3), 2 + ((i * 3) % 2));
    }
    return reg(finalizeTex(c, maxAnisotropy, 18, 4));
  })();

  // 3. Sports field mowed grass
  const grassField = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const stripes = 8;
    const sw = 512 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#4d8c45' : '#437e3c';
      ctx.fillRect(i * sw, 0, sw, 512);
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(120,190,90,0.12)' : 'rgba(25,60,20,0.10)';
      ctx.fillRect((i * 89) % 512, (i * 137) % 512, 3, 6);
    }
    return reg(finalizeTex(c, maxAnisotropy, 4, 3));
  })();

  // 4. Outer ground grass
  const outerGrass = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#538343';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(110,160,72,0.18)' : 'rgba(38,68,30,0.14)';
      ctx.fillRect((i * 47) % 256, (i * 97) % 256, 4, 4);
    }
    return reg(finalizeTex(c, maxAnisotropy, 24, 24));
  })();

  // 5. Gangapur Road Asphalt
  const roadAsphalt = (() => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#383d46';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect((i * 61) % 512, (i * 37) % 256, 2, 2);
    }
    // Yellow edge lines
    ctx.fillStyle = '#e2b949';
    ctx.fillRect(0, 12, 512, 6);
    ctx.fillRect(0, 238, 512, 6);
    // Dashed center white line
    ctx.fillStyle = '#eaedf2';
    for (let x = 16; x < 512; x += 96) {
      ctx.fillRect(x, 124, 52, 8);
    }
    return reg(finalizeTex(c, maxAnisotropy, 10, 1));
  })();

  // 6. Campus plaster cream wall with dado
  const wallCream = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#f3eadb';
    ctx.fillRect(0, 0, 256, 256);
    // lower subtle warm sandstone dado
    ctx.fillStyle = '#d9cab2';
    ctx.fillRect(0, 196, 256, 60);
    ctx.fillStyle = '#204068';
    ctx.fillRect(0, 192, 256, 6);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130,110,85,0.05)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect((i * 53) % 256, (i * 83) % 256, 4, 4);
    }
    return reg(finalizeTex(c, maxAnisotropy, 2, 1));
  })();

  // 7. Terracotta/brick accent facade
  const wallTerracotta = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#b95b3f';
    ctx.fillRect(0, 0, 256, 256);
    const rows = 12;
    const cols = 4;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw / 2);
      for (let col = -1; col <= cols; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? '#a95138' : '#bf6244';
        ctx.fillRect(col * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    return reg(finalizeTex(c, maxAnisotropy, 3, 2));
  })();

  // 8. Wood desk grain
  const woodDesk = (() => {
    const [c, ctx] = makeCanvas(256, 128);
    ctx.fillStyle = '#a46f3d';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(72,42,16,0.16)' : 'rgba(218,170,110,0.12)';
      ctx.fillRect(0, y, 256, 2);
    }
    return reg(finalizeTex(c, maxAnisotropy, 1, 1));
  })();

  // 9. Library bookshelf colorful books texture
  const bookShelves = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#4e311d';
    ctx.fillRect(0, 0, 512, 512);
    const colors = ['#c23b3b', '#2b5e9e', '#2f7f52', '#d49a2a', '#6d4c8c', '#d06732', '#267878', '#e0d2b8', '#96314c'];
    const shelves = 5;
    const sh = 512 / shelves;
    for (let s = 0; s < shelves; s++) {
      const baseY = (s + 1) * sh - 12;
      ctx.fillStyle = '#2d1c10';
      ctx.fillRect(10, s * sh + 8, 492, sh - 20);
      let x = 14;
      let idx = s * 17;
      while (x < 490) {
        const bw = 12 + ((idx * 13) % 14);
        const bh = sh - 28 - ((idx * 19) % 24);
        ctx.fillStyle = colors[idx % colors.length];
        ctx.fillRect(x, baseY - bh, bw - 2, bh);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x + 2, baseY - bh + 8, bw - 6, 4);
        ctx.fillRect(x + 2, baseY - bh + 18, bw - 6, 2);
        x += bw;
        idx++;
      }
      ctx.fillStyle = '#734829';
      ctx.fillRect(0, baseY, 512, 12);
    }
    return reg(finalizeTex(c, maxAnisotropy, 1, 1));
  })();

  // 10. Indian Tricolor Flag with Ashoka Chakra
  const indianFlag = (() => {
    const [c, ctx] = makeCanvas(512, 340);
    ctx.fillStyle = '#ff8c24';
    ctx.fillRect(0, 0, 512, 113);
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 113, 512, 114);
    ctx.fillStyle = '#138808';
    ctx.fillRect(0, 227, 512, 113);

    // Ashoka Chakra
    const cx = 256;
    const cy = 170;
    const r = 42;
    ctx.strokeStyle = '#0c2378';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#0c2378';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    return reg(finalizeTex(c, maxAnisotropy));
  })();

  // 11. Basketball half-court
  const basketballCourt = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#2d6a87';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#b4533c';
    ctx.fillRect(28, 28, 456, 456);
    ctx.strokeStyle = '#f4f6f8';
    ctx.lineWidth = 8;
    ctx.strokeRect(28, 28, 456, 456);
    // key area
    ctx.fillStyle = '#1d56b5';
    ctx.fillRect(176, 28, 160, 175);
    ctx.strokeRect(176, 28, 160, 175);
    // circle
    ctx.beginPath();
    ctx.arc(256, 203, 62, 0, Math.PI * 2);
    ctx.stroke();
    // 3-point arc
    ctx.beginPath();
    ctx.arc(256, 120, 185, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    return reg(finalizeTex(c, maxAnisotropy));
  })();

  // 12. School bus livery
  const busSide = (() => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#f1b81f';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#173866';
    ctx.fillRect(0, 146, 512, 34);
    ctx.fillStyle = '#f8fbff';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JAYCEES PUBLIC SCHOOL, RUDRAPUR', 256, 170);
    // Windows row
    ctx.fillStyle = '#203247';
    for (let x = 24; x < 470; x += 64) {
      ctx.fillRect(x, 42, 52, 74);
      ctx.fillStyle = 'rgba(130,200,245,0.28)';
      ctx.fillRect(x + 4, 46, 44, 24);
      ctx.fillStyle = '#203247';
    }
    return reg(finalizeTex(c, maxAnisotropy));
  })();

  // 13. Main Gate Grand Fascia Sign
  const mainGateSign = (() => {
    const [c, ctx] = makeCanvas(1024, 256);
    ctx.fillStyle = '#10284a';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#e8b949';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 1000, 232);
    ctx.strokeStyle = '#7ec4f0';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 976, 208);

    // Subtle JPS emblem crest on left
    ctx.fillStyle = '#e8b949';
    ctx.beginPath();
    ctx.arc(110, 128, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10284a';
    ctx.beginPath();
    ctx.arc(110, 128, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b949';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('JPS', 110, 140);

    // Text
    ctx.fillStyle = '#fff9eb';
    ctx.font = 'bold 50px Georgia, serif';
    ctx.fillText('JAYCEES PUBLIC SCHOOL', 560, 108);
    ctx.fillStyle = '#7ec4f0';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('RUDRAPUR', 560, 158);
    ctx.fillStyle = '#e8b949';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('GANGAPUR ROAD · AFFILIATED TO CBSE · EST. 1995', 560, 202);
    return reg(finalizeTex(c, maxAnisotropy));
  })();

  // 14. Canteen Menu Board
  const canteenMenu = (() => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JPS CANTEEN MENU', 256, 56);
    ctx.fillStyle = '#f3f4f6';
    ctx.font = '600 24px sans-serif';
    ctx.textAlign = 'left';
    const items = [
      ['Hot Samosa (2 pcs)', '₹ 20'],
      ['Chole Bhature', '₹ 40'],
      ['Grilled Veg Sandwich', '₹ 30'],
      ['Aloo Patties', '₹ 20'],
      ['Mango Juice / Lassi', '₹ 25'],
    ];
    items.forEach(([name, price], i) => {
      const y = 100 + i * 32;
      ctx.fillText(name, 38, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(price, 474, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f3f4f6';
    });
    return reg(finalizeTex(c, maxAnisotropy));
  })();

  // 15. Corridor Notice Board
  const noticeBoard = (() => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#1e5b4c';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#734a27';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 242);
    // Pinned paper notices
    const papers = [
      { x: 34, y: 34, w: 132, h: 170, bg: '#fef3c7', title: 'CIRCULAR', body: 'Annual Day\nRehearsals\nat Auditorium' },
      { x: 190, y: 42, w: 132, h: 162, bg: '#dbeafe', title: 'ATL CLUB', body: 'Robotics\nWorkshop\n3:00 PM' },
      { x: 346, y: 32, w: 132, h: 176, bg: '#fce7f3', title: 'SPORTS', body: 'Inter-House\nFootball\nCup Soon!' },
    ];
    papers.forEach((p) => {
      ctx.fillStyle = p.bg;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y + 10, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#10284a';
      ctx.font = 'bold 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.title, p.x + p.w / 2, p.y + 42);
      ctx.font = '500 15px sans-serif';
      ctx.fillStyle = '#334155';
      p.body.split('\n').forEach((ln, idx) => {
        ctx.fillText(ln, p.x + p.w / 2, p.y + 78 + idx * 26);
      });
    });
    return reg(finalizeTex(c, maxAnisotropy));
  })();

  // 16. Science Lab Periodic Table Poster
  const periodicTable = (() => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 250);
    ctx.fillStyle = '#0f2d59';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PERIODIC TABLE OF ELEMENTS', 256, 30);
    const cols = 18;
    const cw = 26;
    const ch = 26;
    const startX = 22;
    const startY = 48;
    const groupColors = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a78bfa'];
    for (let r = 0; r < 6; r++) {
      for (let col = 0; col < cols; col++) {
        if (r === 0 && col > 0 && col < 17) continue;
        if ((r === 1 || r === 2) && col > 1 && col < 12) continue;
        ctx.fillStyle = groupColors[(col + r) % groupColors.length];
        ctx.fillRect(startX + col * cw, startY + r * ch, cw - 3, ch - 3);
      }
    }
    return reg(finalizeTex(c, maxAnisotropy));
  })();

  // 17. Computer monitor screen texture
  const codeScreen = (() => {
    const [c, ctx] = makeCanvas(256, 160);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('main.py — JPS Lab', 8, 14);
    const lines = [
      ['# Python Practical', '#64748b'],
      ['def total_score(n):', '#38bdf8'],
      ['  s = sum(range(1, n))', '#e2e8f0'],
      ['  print("Sum:", s)', '#86efac'],
      ['total_score(5) # 10', '#fde047'],
    ];
    lines.forEach(([txt, col], idx) => {
      ctx.fillStyle = col;
      ctx.fillText(txt, 12, 46 + idx * 22);
    });
    return reg(finalizeTex(c, maxAnisotropy));
  })();

  const makeSign = (
    title: string,
    subtitle = '',
    bg = '#10284a',
    fg = '#fff8eb',
    accent = '#e8b949',
    w = 768,
    h = 160
  ) => {
    const [c, ctx] = makeCanvas(w, h);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    if (subtitle) {
      ctx.font = `bold ${Math.round(h * 0.34)}px Georgia, serif`;
      ctx.fillText(title, w / 2, h * 0.48);
      ctx.fillStyle = accent;
      ctx.font = `600 ${Math.round(h * 0.16)}px sans-serif`;
      ctx.fillText(subtitle, w / 2, h * 0.78);
    } else {
      ctx.font = `bold ${Math.round(h * 0.40)}px Georgia, serif`;
      ctx.fillText(title, w / 2, h * 0.62);
    }
    return reg(finalizeTex(c, maxAnisotropy));
  };

  const makePlaque = (label: string, sub = '') => {
    const [c, ctx] = makeCanvas(512, 160);
    // Brass-edged navy door plaque
    ctx.fillStyle = '#0f2848';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#e5b950';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 500, 148);
    ctx.fillStyle = '#f8fbff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText(label, 256, sub ? 78 : 96);
    if (sub) {
      ctx.fillStyle = '#7ec4f0';
      ctx.font = '600 22px sans-serif';
      ctx.fillText(sub, 256, 122);
    }
    return reg(finalizeTex(c, maxAnisotropy));
  };

  const makeChalkboard = (
    heading: string,
    lines: string[],
    diagram: 'math' | 'science' | 'english' | 'history' | 'trig' | 'physics' | 'coding' | 'junior' = 'math'
  ) => {
    const [c, ctx] = makeCanvas(768, 384);
    ctx.fillStyle = '#1c4232';
    ctx.fillRect(0, 0, 768, 384);
    // Chalk dust vignette
    const grad = ctx.createRadialGradient(384, 192, 60, 384, 192, 420);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 384);

    // Date & header
    ctx.fillStyle = 'rgba(248,250,252,0.75)';
    ctx.font = '500 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Jaycees Public School, Rudrapur', 32, 38);
    ctx.textAlign = 'right';
    ctx.fillText('Class Period', 736, 38);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(heading, 384, 86);

    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 104);
    ctx.lineTo(728, 104);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 26px sans-serif';
    lines.forEach((ln, i) => {
      ctx.fillText(ln, 44, 154 + i * 48);
    });

    // Simple chalk diagram on right
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 3;
    if (diagram === 'math' || diagram === 'trig') {
      ctx.beginPath();
      ctx.moveTo(540, 290);
      ctx.lineTo(700, 290);
      ctx.lineTo(700, 150);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = '20px sans-serif';
      ctx.fillText('θ', 575, 280);
      ctx.fillText('90°', 666, 280);
    } else if (diagram === 'science') {
      ctx.beginPath();
      ctx.arc(625, 225, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(625, 225, 78, 28, 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(625, 225, 78, 28, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    } else if (diagram === 'physics') {
      ctx.strokeStyle = '#fca5a5';
      ctx.beginPath();
      ctx.moveTo(525, 290);
      ctx.lineTo(710, 290);
      ctx.stroke();
      ctx.strokeStyle = '#93c5fd';
      ctx.beginPath();
      ctx.moveTo(530, 288);
      ctx.quadraticCurveTo(618, 120, 705, 288);
      ctx.stroke();
    } else if (diagram === 'coding') {
      ctx.strokeRect(535, 148, 175, 42);
      ctx.strokeRect(535, 220, 175, 42);
      ctx.beginPath();
      ctx.moveTo(622, 190);
      ctx.lineTo(622, 220);
      ctx.stroke();
      ctx.fillStyle = '#86efac';
      ctx.font = '18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('INPUT', 622, 176);
      ctx.fillText('OUTPUT', 622, 248);
    } else if (diagram === 'junior') {
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText('A B C', 540, 200);
      ctx.fillStyle = '#86efac';
      ctx.fillText('1 2 3', 540, 265);
    }

    // Wooden frame
    ctx.strokeStyle = '#6d4423';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 754, 370);
    return reg(finalizeTex(c, maxAnisotropy));
  };

  const makeShirtTexture = (isTracksuit: boolean, baseHex: string, pipingHex: string, isPlayer: boolean) => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    if (!isTracksuit) {
      // Official JPS Rudrapur Sky Blue shirt with dark navy piping & pocket badge
      // Collar band
      ctx.fillStyle = pipingHex;
      ctx.fillRect(0, 0, 256, 22);
      // Front button placket stripe
      ctx.fillStyle = pipingHex;
      ctx.fillRect(120, 22, 16, 234);
      ctx.fillStyle = '#eff6ff';
      for (let y = 50; y < 220; y += 38) {
        ctx.beginPath();
        ctx.arc(128, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Pocket on left chest + piping
      ctx.strokeStyle = pipingHex;
      ctx.lineWidth = 5;
      ctx.strokeRect(156, 74, 48, 52);
      // Small JPS crest
      ctx.fillStyle = '#e8b949';
      ctx.beginPath();
      ctx.arc(180, 96, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pipingHex;
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('JPS', 180, 99);
      // Bottom dark piping line
      ctx.fillStyle = pipingHex;
      ctx.fillRect(0, 240, 256, 16);
      // Subtle lanyard & white ID card hanging down center
      ctx.strokeStyle = '#0f2848';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(92, 18);
      ctx.lineTo(128, 134);
      ctx.lineTo(164, 18);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(108, 134, 40, 52);
      ctx.fillStyle = '#1e5094';
      ctx.fillRect(108, 134, 40, 14);
      ctx.fillStyle = isPlayer ? '#e8b949' : '#94a3b8';
      ctx.fillRect(118, 154, 20, 18);
    } else {
      // Saturday House Tracksuit jacket with white racing side stripes & crest
      ctx.fillStyle = '#141b29';
      ctx.fillRect(0, 226, 256, 30);
      // Center zip
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(124, 0, 8, 256);
      // Diagonal white shoulder stripes
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(28, 0, 14, 256);
      ctx.fillRect(214, 0, 14, 256);
      // House badge on chest
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(178, 86, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pipingHex;
      ctx.beginPath();
      ctx.arc(178, 86, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    return reg(finalizeTex(c, maxAnisotropy));
  };

  return {
    courtyardPavers,
    corridorTiles,
    grassField,
    outerGrass,
    roadAsphalt,
    wallCream,
    wallTerracotta,
    woodDesk,
    bookShelves,
    indianFlag,
    basketballCourt,
    busSide,
    mainGateSign,
    canteenMenu,
    noticeBoard,
    periodicTable,
    codeScreen,
    makeSign,
    makePlaque,
    makeChalkboard,
    makeShirtTexture,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
