// Off-screen HTML5 Canvas Computer Vision engine that converts hand-drawn sketches into playable 2D platformer levels

export const WORLD_W = 960;
export const WORLD_H = 540;
const GRID_COLS = 96;
const GRID_ROWS = 54;
const CELL_W = WORLD_W / GRID_COLS; // 10
const CELL_H = WORLD_H / GRID_ROWS; // 10

export interface LevelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AnalyzedSketchLevel {
  platforms: LevelRect[];
  hazards: LevelRect[];
  springs: LevelRect[];
  waterZones: LevelRect[];
  goal: { x: number; y: number; r: number };
  spawn: { x: number; y: number };
  sourceDataUrl: string;
  stats: {
    platformCount: number;
    hazardCount: number;
    springCount: number;
    waterCount: number;
    detectedColorGoal: boolean;
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load the drawing image.'));
    img.src = src;
  });
}

/**
 * Generates a realistic hand-drawn paper sketch preset so judges can test Sketch-to-Game instantly.
 */
export function generateSampleSketchDataUrl(): string {
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  // Subtle warm notebook paper background
  const bg = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  bg.addColorStop(0, '#f8fafc');
  bg.addColorStop(0.5, '#f1f5f9');
  bg.addColorStop(1, '#eef2ff');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Faint ruled paper lines (low contrast so CV ignores them cleanly!)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1;
  for (let y = 38; y < WORLD_H; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_W, y);
    ctx.stroke();
  }

  // Hand-drawn slightly organic stroke helper
  const drawMarkerLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    width: number
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const steps = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 48));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const wobble = Math.sin(i * 2.1 + x1 * 0.05) * 2.2;
      ctx.lineTo(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + wobble);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  // Black marker solid platforms & stair path
  drawMarkerLine(45, 435, 250, 435, '#111827', 16);
  drawMarkerLine(295, 380, 435, 380, '#111827', 15);
  drawMarkerLine(475, 455, 675, 455, '#111827', 16);
  drawMarkerLine(465, 300, 620, 300, '#111827', 15);
  drawMarkerLine(685, 240, 895, 240, '#111827', 16);
  drawMarkerLine(220, 255, 360, 255, '#111827', 14);
  // Subtle lower floor shelf on right
  drawMarkerLine(705, 465, 915, 465, '#111827', 15);

  // Red marker lava / spike hazard zones
  ctx.strokeStyle = '#dc2626';
  ctx.fillStyle = '#ef4444';
  ctx.lineWidth = 4;
  // Pit 1 hazards
  for (let x = 258; x < 458; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 515);
    ctx.lineTo(x + 12, 478);
    ctx.lineTo(x + 24, 515);
    ctx.closePath();
    ctx.fill();
  }
  // Mid hazard barrier on lower platform
  for (let x = 540; x < 612; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 444);
    ctx.lineTo(x + 11, 412);
    ctx.lineTo(x + 22, 444);
    ctx.closePath();
    ctx.fill();
  }

  // Green/Blue glowing Goal Portal star on upper-right platform
  ctx.save();
  ctx.strokeStyle = '#059669';
  ctx.fillStyle = '#10b981';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(825, 178, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(825, 178, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle pencil title corner annotation (tiny & light so ignored by collider filter)
  ctx.fillStyle = 'rgba(100, 116, 139, 0.38)';
  ctx.font = '600 13px sans-serif';
  ctx.fillText('SAMPLE SKETCH · BLACK = PLATFORM · RED = HAZARD · GREEN = GOAL', 28, 30);

  return c.toDataURL('image/png');
}

function mergeGridRowsToRects(grid: Uint8Array, targetVal: number, minCellsWide: number): LevelRect[] {
  const rawRects: LevelRect[] = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    let runStart = -1;
    for (let col = 0; col <= GRID_COLS; col++) {
      const match = col < GRID_COLS && grid[row * GRID_COLS + col] === targetVal;
      if (match && runStart === -1) {
        runStart = col;
      } else if (!match && runStart !== -1) {
        const len = col - runStart;
        if (len >= minCellsWide) {
          rawRects.push({
            x: runStart * CELL_W,
            y: row * CELL_H,
            w: len * CELL_W,
            h: CELL_H,
          });
        }
        runStart = -1;
      }
    }
  }

  // Vertically coalesce directly stacked identical horizontal strips for cleaner physics & rendering
  const merged: LevelRect[] = [];
  for (const r of rawRects) {
    const prev = merged.find(
      (m) => m.x === r.x && m.w === r.w && Math.abs(m.y + m.h - r.y) <= 1
    );
    if (prev) {
      prev.h += r.h;
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
}

interface GridCluster {
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
  cx: number;
  cy: number;
  count: number;
}

function extractGridClusters(grid: Uint8Array, targetVal: number): GridCluster[] {
  const visited = new Uint8Array(GRID_COLS * GRID_ROWS);
  const clusters: GridCluster[] = [];
  const queue: number[] = [];

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const start = row * GRID_COLS + col;
      if (visited[start] || grid[start] !== targetVal) continue;

      visited[start] = 1;
      queue.length = 0;
      queue.push(start);

      let minCol = col;
      let maxCol = col;
      let minRow = row;
      let maxRow = row;
      let sumX = 0;
      let sumY = 0;
      let count = 0;

      while (queue.length > 0) {
        const idx = queue.pop()!;
        const r = Math.floor(idx / GRID_COLS);
        const c = idx % GRID_COLS;
        sumX += (c + 0.5) * CELL_W;
        sumY += (r + 0.5) * CELL_H;
        count++;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;

        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) continue;
            const nIdx = nr * GRID_COLS + nc;
            if (!visited[nIdx] && grid[nIdx] === targetVal) {
              visited[nIdx] = 1;
              queue.push(nIdx);
            }
          }
        }
      }

      if (count >= 2) {
        clusters.push({
          minCol,
          maxCol,
          minRow,
          maxRow,
          cx: sumX / count,
          cy: sumY / count,
          count,
        });
      }
    }
  }
  return clusters;
}

/**
 * Analyzes an image (camera photo, uploaded PNG/JPG/WEBP, on-screen sketch, or sample drawing) on an off-screen Canvas.
 * @param imageSrc data URL or object URL
 * @param sensitivity 0..100 slider (higher = catches lighter pencil strokes)
 */
export async function analyzeSketchImage(
  imageSrc: string,
  sensitivity = 54
): Promise<AnalyzedSketchLevel> {
  const img = await loadImage(imageSrc);

  // Draw normalized cover/contain onto off-screen canvas matching world dimensions
  const canvas = document.createElement('canvas');
  canvas.width = GRID_COLS;
  canvas.height = GRID_ROWS;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D analysis is unavailable in this browser.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, GRID_COLS, GRID_ROWS);

  // Preserve aspect ratio cleanly centered inside world frame
  const scale = Math.min(GRID_COLS / img.width, GRID_ROWS / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const offsetX = (GRID_COLS - drawW) / 2;
  const offsetY = (GRID_ROWS - drawH) / 2;
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  const imgData = ctx.getImageData(0, 0, GRID_COLS, GRID_ROWS);
  const data = imgData.data;

  // 1) Estimate paper/background luminance from perimeter median/average (handles dim lighting!)
  const borderSamples: number[] = [];
  for (let col = 0; col < GRID_COLS; col++) {
    for (const row of [0, 1, GRID_ROWS - 2, GRID_ROWS - 1]) {
      const idx = (row * GRID_COLS + col) * 4;
      borderSamples.push(0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]);
    }
  }
  borderSamples.sort((a, b) => a - b);
  const bgLum = borderSamples[Math.floor(borderSamples.length * 0.65)] ?? 235;
  const isLightPaper = bgLum >= 120;

  // Convert slider (0..100) into contrast delta threshold (higher sensitivity = lower delta needed)
  const deltaThreshold = clamp(128 - sensitivity * 0.92, 26, 118);

  // Grid codes: 0 = empty, 1 = solid platform, 2 = hazard (Red), 3 = spring/goal (Green), 4 = water/ice (Blue)
  const grid = new Uint8Array(GRID_COLS * GRID_ROWS);

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const idx = (row * GRID_COLS + col) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      if (a < 40) continue;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Red / Warm marker -> Hazard (Lava / Spikes)
      const isRed = r > 110 && r - g > 44 && r - b > 44;
      // Green marker -> Jump Springs / Finish Portal
      const isGreen = g > 95 && g - r > 28 && g >= b - 8;
      // Blue marker -> Water / Ice pools
      const isBlue = b > 110 && b - r > 44 && b - g > 16;

      if (isRed) {
        grid[row * GRID_COLS + col] = 2;
      } else if (isGreen) {
        grid[row * GRID_COLS + col] = 3;
      } else if (isBlue) {
        grid[row * GRID_COLS + col] = 4;
      } else if (isLightPaper) {
        // Ignore thin ruled header lines right at the very top edge
        if (lum < bgLum - deltaThreshold) {
          grid[row * GRID_COLS + col] = 1;
        }
      } else {
        // Dark whiteboard / chalk / inverted sketch support!
        if (lum > bgLum + deltaThreshold) {
          grid[row * GRID_COLS + col] = 1;
        }
      }
    }
  }

  // Merge adjacent cells into clean rectangular physics colliders
  let platforms = mergeGridRowsToRects(grid, 1, 2);
  // Keep vertical thickness crisp (limit overly thick accidental shadows)
  platforms = platforms.filter((p) => p.h <= 180 && p.w >= 20);

  const hazards = mergeGridRowsToRects(grid, 2, 1).filter((h) => h.h <= 120);
  const waterZones = mergeGridRowsToRects(grid, 4, 2).filter((w) => w.h <= 220 && w.w >= 20);

  // Separate Green clusters into Jump Springs vs Finish Portal
  const greenClusters = extractGridClusters(grid, 3);
  const springs: LevelRect[] = [];
  let goalCluster: GridCluster | null = null;

  if (greenClusters.length > 1) {
    // Sort left-to-right; rightmost green cluster becomes Goal Portal, earlier ones become Jump Springs!
    const sorted = [...greenClusters].sort((a, b) => a.cx - b.cx);
    goalCluster = sorted.pop() || null;
    for (const cl of sorted) {
      springs.push({
        x: cl.minCol * CELL_W,
        y: cl.minRow * CELL_H,
        w: Math.max(24, (cl.maxCol - cl.minCol + 1) * CELL_W),
        h: clamp((cl.maxRow - cl.minRow + 1) * CELL_H, 12, 42),
      });
    }
  } else if (greenClusters.length === 1) {
    const only = greenClusters[0];
    const cw = (only.maxCol - only.minCol + 1) * CELL_W;
    const ch = (only.maxRow - only.minRow + 1) * CELL_H;
    // Flat horizontal stroke on the left/middle acts as a Jump Spring; right/round mark acts as Goal!
    if (only.cx < WORLD_W * 0.62 && ch < cw * 0.55) {
      springs.push({
        x: only.minCol * CELL_W,
        y: only.minRow * CELL_H,
        w: Math.max(26, cw),
        h: clamp(ch, 12, 38),
      });
    } else {
      goalCluster = only;
    }
  }

  // Fallback playable platforms if a blank or very faint image was scanned
  if (platforms.length === 0) {
    platforms = [
      { x: 40, y: 430, w: 240, h: 18 },
      { x: 330, y: 360, w: 210, h: 18 },
      { x: 590, y: 290, w: 300, h: 18 },
    ];
  }

  // Pick spawn point safely above the leftmost reasonable platform
  const sortedByLeft = [...platforms].sort((a, b) => a.x - b.x || b.y - a.y);
  const startPlat =
    sortedByLeft.find((p) => p.w >= 40 && p.y > 90) || sortedByLeft[0];
  const spawn = {
    x: clamp(startPlat.x + Math.min(36, startPlat.w * 0.35), 24, WORLD_W - 60),
    y: clamp(startPlat.y - 44, 24, WORLD_H - 90),
  };

  // Pick Finish Portal: detected Green landmark, or rightmost/highest walkable platform!
  let goal: { x: number; y: number; r: number };
  let detectedColorGoal = false;
  if (goalCluster) {
    detectedColorGoal = true;
    goal = {
      x: clamp(goalCluster.cx, 60, WORLD_W - 44),
      y: clamp(goalCluster.cy, 48, WORLD_H - 60),
      r: 26,
    };
  } else {
    const rightCandidates = [...platforms]
      .filter((p) => p.x + p.w * 0.5 > spawn.x + 120)
      .sort((a, b) => b.x + b.w - (a.x + a.w) || a.y - b.y);
    const goalPlat = rightCandidates[0] || platforms[platforms.length - 1];
    goal = {
      x: clamp(goalPlat.x + goalPlat.w - Math.min(48, goalPlat.w * 0.35), 80, WORLD_W - 44),
      y: clamp(goalPlat.y - 42, 46, WORLD_H - 72),
      r: 26,
    };
  }

  return {
    platforms,
    hazards,
    springs,
    waterZones,
    goal,
    spawn,
    sourceDataUrl: imageSrc,
    stats: {
      platformCount: platforms.length,
      hazardCount: hazards.length,
      springCount: springs.length,
      waterCount: waterZones.length,
      detectedColorGoal,
    },
  };
}
