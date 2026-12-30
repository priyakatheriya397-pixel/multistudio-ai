import dotenv from 'dotenv';
import express from 'express';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

type CreationMode = 'game' | 'website' | 'app' | 'animation' | 'presentation';
type GameDimension = '2d' | '3d';

interface ContactSubmission {
  id: string;
  name: string;
  message: string;
  createdAt: string;
}

interface CommunityActivityEntry {
  id: string;
  action: 'view' | 'visit' | 'like';
  name: string;
  country?: string;
  countryFlag?: string;
  device: string;
  createdAt: string;
}

const recentContacts: ContactSubmission[] = [];
const communityActivityLog: CommunityActivityEntry[] = [];
const ADMIN_STATS_PIN = process.env.ADMIN_STATS_PIN || '7668';

const IRON_BELL_PASS_PAISE = 2000; // ₹20 INR fixed server-side price
const pendingRazorpayOrders = new Map<string, { amount: number; currency: string; createdAt: number }>();
const verifiedPassTokens = new Map<string, { paymentId: string; orderId: string; issuedAt: string }>();
const PASS_SIGNING_SECRET = process.env.PASS_TOKEN_SECRET || crypto.randomBytes(32).toString('hex');

function getRazorpayCredentials(): { keyId: string; keySecret: string } | null {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

interface PublishedRecord {
  id: string;
  title: string;
  mode: CreationMode;
  gameDimension?: GameDimension;
  html: string;
  publishedAt: string;
  isLive: boolean;
  integrations?: string[];
}

const publishedProjects = new Map<string, PublishedRecord>();

const GENERATION_MODEL = 'gemini-helium';
const FALLBACK_GENERATION_MODEL = 'gemini-3.5-flash-lite';

function isValidThreeJs3DHtml(html: string): boolean {
  const hasThreeCdn = /three(?:\.min)?\.js/i.test(html);
  const hasWebGL = /new\s+THREE\.WebGLRenderer\s*\(/i.test(html);
  const hasPerspectiveCam = /new\s+THREE\.PerspectiveCamera\s*\(/i.test(html);
  const hasGeometry = /(BoxGeometry|SphereGeometry|CylinderGeometry|ConeGeometry|PlaneGeometry|TorusGeometry)/i.test(html);
  const hasLights = /(DirectionalLight|AmbientLight|HemisphereLight|PointLight)/i.test(html);
  const cheatsWith2D = /getContext\s*\(\s*['"]2d['"]\s*\)/i.test(html) && !hasWebGL;
  return hasThreeCdn && hasWebGL && hasPerspectiveCam && hasGeometry && hasLights && !cheatsWith2D;
}

async function runGeminiGeneration(
  ai: GoogleGenAI,
  inputPayload: string | Array<{ type: 'text'; text: string } | { type: 'image'; mime_type: string; data: string }>,
  systemInstruction: string
): Promise<string> {
  // 1) Try Interactions API across active models (gemini-helium -> gemini-3.5-flash-lite)
  for (const model of [GENERATION_MODEL, FALLBACK_GENERATION_MODEL]) {
    try {
      const interaction = await ai.interactions.create({
        model,
        input: inputPayload,
        system_instruction: systemInstruction,
        generation_config: {
          temperature: 0.85,
        },
        store: false,
      });
      const txt = interaction.output_text ?? '';
      if (txt.trim()) return txt;
    } catch (err1) {
      const msg1 = err1 instanceof Error ? err1.message : String(err1);
      if (/temperature/i.test(msg1)) {
        try {
          const retry = await ai.interactions.create({
            model,
            input: inputPayload,
            system_instruction: systemInstruction,
            store: false,
          });
          const retryTxt = retry.output_text ?? '';
          if (retryTxt.trim()) return retryTxt;
        } catch {
          // continue to next model
        }
      }
      console.warn(`[MULTI STUDIO] Interactions API (${model}) unavailable:`, msg1);
    }
  }

  // 2) Fallback to ai.models.generateContent with gemini-3.5-flash-lite
  const contents =
    typeof inputPayload === 'string'
      ? inputPayload
      : inputPayload.map((part) =>
          part.type === 'text'
            ? { text: part.text }
            : { inlineData: { mimeType: part.mime_type, data: part.data } }
        );

  const genRes = await ai.models.generateContent({
    model: FALLBACK_GENERATION_MODEL,
    contents,
    config: {
      systemInstruction,
      temperature: 0.85,
    },
  });
  return genRes.text ?? '';
}

function resolveGeminiApiKey(): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return (
    metaEnv?.VITE_GEMINI_API_KEY ||
    metaEnv?.VITE_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.VITE_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.API_KEY ||
    ''
  ).trim();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildModeSystemInstruction(
  mode: CreationMode,
  isRemix: boolean,
  gameDimension: GameDimension
): string {
  const commonRules = [
    'You are the MULTI STUDIO AI Creation Engine (developed by Prateek).',
    'Output ONLY a single, complete, self-contained HTML5 document starting with <!DOCTYPE html> and ending with </html>.',
    'Do NOT wrap the output in markdown code fences (never include ```html or ```), and output ZERO explanatory prose before or after the HTML.',
    'Embed all CSS inside <style> and all JavaScript inside <script>.',
    'Make the layout 100% responsive for both mobile (360px+) and desktop screens, filling the entire viewport (100vw x 100vh) cleanly with crisp UI overlays.',
    'Set a unique, descriptive <title> tag matching the exact user prompt.',
    'Guarantee ZERO JavaScript syntax errors, ZERO undefined variables, and smooth 60fps gameplay/rendering.',
    'Every creation MUST be genuinely unique and directly implement the exact mechanics, theme, visuals, and genre requested by the user.',
  ];

  if (mode === 'game' && gameDimension === '3d') {
    commonRules.push(
      'MODE: TRUE 3D WEBGL GAME (Strict Three.js r128 Engine — ZERO 2D Canvas Fallback).',
      'MUST include this exact CDN script tag in <head>: <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>',
      'STRICT REQUIREMENT: Build a REAL 3D WebGL perspective world using new THREE.Scene(), new THREE.PerspectiveCamera(), and new THREE.WebGLRenderer({ antialias: true }).',
      'STRICTLY FORBIDDEN: NEVER use canvas.getContext("2d"), NEVER draw flat 2D triangles, and NEVER draw a flat 2D top-down road when 3D mode is selected.',
      'MUST include THREE.DirectionalLight (with castShadow = true) + THREE.AmbientLight, THREE.FogExp2 or THREE.Fog for depth, renderer.shadowMap.enabled = true, and smooth 3D camera follow (lerping position behind/over the player and calling camera.lookAt).',
      'MUST build rich composite 3D models using THREE.BoxGeometry, THREE.SphereGeometry, and THREE.CylinderGeometry (cars with wheels/headlights, buses with windows, cricket pitch/stumps/batsman, boxing ring/gloves/fighters, spaceships, mazes, mountains, trees, buildings, obstacles, collectibles, sky/ground planes) tailored specifically to the user prompt.',
      'Include particle burst effects, live Score / High Score (localStorage), Health/Speed HUD, Start overlay with Play button, Game Over overlay with Instant Restart button, and soft Web Audio API sound effects (pure sine waves with low volume and lowpass filter) with a Mute toggle.',
      'COMPACT HUD LAYOUT (CRITICAL — DO NOT BLOCK THE 3D VIEW):',
      '- Anchor SCORE, SPEED, BEST, or LIVES as tiny sleek horizontal pills strictly along the very top edge (position: fixed; top: 6px; left: 8px; right: 8px; display: flex; justify-content: space-between; align-items: center; gap: 6px; pointer-events: none; z-index: 20). Each pill MUST use compact padding: 4px 8px and small font-size: 11px–12px.',
      '- Anchor mobile touch controls (Left, Right, Action/Jump/Boost) neatly in the VERY BOTTOM CORNERS only (bottom: 10px; left: 10px for Left/Right and bottom: 10px; right: 10px for Action). Every touch button MUST be compact (width: 44px; height: 44px; opacity: 0.65; border-radius: 50%) so the center 3D game screen remains 100% clear and unobstructed.',
      'Support BOTH keyboard controls (Arrow keys / WASD / Space) AND those compact 44px bottom-corner mobile touch buttons.'
    );
  } else if (mode === 'game') {
    commonRules.push(
      'MODE: RICH 2D GAME (HTML5 Canvas 2D).',
      'Do NOT reference external image URLs or external audio files; render rich, colorful, multi-layered artwork directly on HTML5 Canvas 2D (custom drawn sprites, shading, parallax backgrounds, gradients, shadows, animations, hit flashes, and particle explosions).',
      'Never build a generic blue triangle dodging yellow dots — design REAL, distinct gameplay mechanics and visual themes directly matching the user prompt (Car Racing, Sword Fighting, Cricket, Boxing, Maze, Platformer, Space Shooter, etc.).',
      'Scale canvas properly with devicePixelRatio for crisp visuals.',
      'Include Start overlay with Play button, live Score / High Score (localStorage), Health/Lives/Timer HUD where fitting, Game Over / Victory overlay with Instant Restart button, and soft Web Audio API sound effects (pure sine waves, low volume) with a Mute toggle.',
      'COMPACT HUD LAYOUT (CRITICAL — DO NOT BLOCK THE GAME VIEW):',
      '- Anchor SCORE, SPEED, BEST, or LIVES as tiny sleek horizontal pills strictly along the very top edge (position: fixed; top: 6px; left: 8px; right: 8px; padding: 4px 8px; font-size: 11px–12px; pointer-events: none; z-index: 20).',
      '- Anchor mobile touch controls (Left, Right, Action) neatly in the VERY BOTTOM CORNERS only (bottom: 10px; left: 10px / right: 10px). Every touch button MUST be compact (width: 44px; height: 44px; opacity: 0.65; border-radius: 50%) so the center game view remains 100% clear and unobstructed.',
      'Support BOTH keyboard controls (Arrow keys / WASD / Space) AND those compact 44px bottom-corner mobile touch buttons.'
    );
  } else if (mode === 'website') {
    commonRules.push(
      'MODE: MODERN RESPONSIVE WEBSITE BUILDER (HTML5 + Tailwind CSS).',
      'MUST include this exact CDN script tag in <head>: <script src="https://cdn.tailwindcss.com"></script>',
      'Build an extraordinary, agency-grade, fully responsive website (desktop, tablet, and mobile 360px+) directly matching the user prompt.',
      'Include a crisp sticky navbar (with working mobile hamburger menu), bold hero section with CTA buttons, rich feature/services grid, showcase/gallery/metrics section, testimonials or pricing cards where fitting, interactive newsletter/contact form with inline success feedback, and a polished footer.',
      'Use clean typography, generous spacing, refined color gradients, crisp inline SVG icons/illustrations (avoid broken external image links — use styled SVG graphics or CSS gradients/patterns), smooth hover transitions, and working JavaScript interactivity for menus, tabs, accordions, modals, and forms.',
      'ZERO dead buttons and ZERO placeholder lorem ipsum — write realistic, compelling copy matched strictly to the user prompt.'
    );
  } else if (mode === 'presentation') {
    commonRules.push(
      'Do NOT reference external image URLs or CDNs.',
      'MODE: Interactive Multi-Slide Presentation Deck.',
      'Build 6 to 8 distinct, modern slides tailored deeply to the user prompt topic, with frosted glass/gradient cards, SVG charts/diagrams, tabular numerals, smooth CSS transitions, slide counter (1 / 7), top progress bar, Previous/Next buttons, clickable dots, Slide Overview modal, keyboard arrow support, and mobile swipe.'
    );
  } else if (mode === 'animation') {
    commonRules.push(
      'Do NOT reference external image URLs or CDNs.',
      'MODE: Interactive 60fps Canvas / SVG Animation.',
      'Build a smooth, responsive, interactive HTML5 Canvas or SVG animation matching the user description, with mouse/touch reactivity, Play/Pause button, Speed slider, Reset button, and at least 2 palette/scene presets.'
    );
  } else {
    commonRules.push(
      'Do NOT reference external image URLs or CDNs.',
      'MODE: Functional Interactive Web Application.',
      'Build a genuinely usable web application matching the exact tool requested by the user (calculator, expense tracker, timer, notes app, converter, planner, dashboard) with full working state, live calculations/CRUD, localStorage persistence, and zero dead buttons.'
    );
  }

  if (isRemix) {
    commonRules.push(
      'REMIX MODE: Thoroughly upgrade the existing HTML5 document provided below while keeping its core genre, mechanics, and interactivity working. Apply the remix request cleanly.'
    );
  }

  return commonRules.join('\n');
}

export function extractBulletproofHtml(raw: string, fallbackTitle: string): string | null {
  let text = raw.trim();
  if (!text) return null;

  const fencedBlocks = [...text.matchAll(/```(?:html|htm|xml)?\s*([\s\S]*?)```/gi)];
  if (fencedBlocks.length > 0) {
    const bestBlock = fencedBlocks
      .map((m) => m[1].trim())
      .sort((a, b) => b.length - a.length)[0];
    if (bestBlock && /<([a-z][a-z0-9]*)\b[^>]*>/i.test(bestBlock)) {
      text = bestBlock;
    }
  } else {
    text = text.replace(/^```(?:html|htm)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }

  const doctypeIdx = text.search(/<!doctype\s+html/i);
  if (doctypeIdx >= 0) {
    text = text.slice(doctypeIdx);
  } else {
    const htmlIdx = text.search(/<html[\s>]/i);
    if (htmlIdx >= 0) {
      text = `<!DOCTYPE html>\n${text.slice(htmlIdx)}`;
    }
  }

  const closingIdx = text.toLowerCase().lastIndexOf('</html>');
  if (closingIdx !== -1) {
    text = text.slice(0, closingIdx + '</html>'.length);
  }

  if (!/<html[\s>]/i.test(text) && /<(div|section|canvas|svg|main|style|script)/i.test(text)) {
    const safeTitle = fallbackTitle.replace(/[<>&"]/g, '');
    text = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle}</title>
<style>html,body{margin:0;padding:0;min-height:100vh;background:#070b14;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;}</style>
</head>
<body>
${text}
</body>
</html>`;
  }

  if (text.length < 220 || !/<body[\s>]/i.test(text) || !/<\/body>/i.test(text)) {
    return null;
  }

  return text.trim();
}

function extractTitleFromHtml(html: string, fallback: string): string {
  const match = html.match(/<title[^>]*>([^<]{1,90})<\/title>/i);
  if (match && match[1].trim()) {
    return match[1]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }
  return fallback;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'MULTI STUDIO' });
  });

  app.get('/api/studio/key-status', (_req, res) => {
    const configured = Boolean(resolveGeminiApiKey());
    res.json({ configured, model: GENERATION_MODEL });
  });

  app.post('/api/studio/generate', async (req, res) => {
    const {
      mode,
      prompt,
      currentCode,
      remixInstruction,
      gameDimension,
      referenceImageDataUrl,
      enabledIntegrations,
    } = req.body as {
      mode?: string;
      prompt?: string;
      currentCode?: string;
      remixInstruction?: string;
      gameDimension?: string;
      referenceImageDataUrl?: string;
      enabledIntegrations?: string[];
    };

    const validModes: CreationMode[] = ['game', 'website', 'app', 'animation', 'presentation'];
    const safeMode: CreationMode = validModes.includes(mode as CreationMode)
      ? (mode as CreationMode)
      : 'website';

    const safeDimension: GameDimension = gameDimension === '3d' ? '3d' : '2d';
    const safePrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 1500) : '';
    const safeRemix =
      typeof remixInstruction === 'string' ? remixInstruction.trim().slice(0, 600) : '';
    const safeCurrentCode =
      typeof currentCode === 'string' ? currentCode.trim().slice(0, 95000) : '';

    const isRemix = Boolean(safeRemix && safeCurrentCode);

    if (!isRemix && !safePrompt) {
      return res.status(400).json({ error: 'Please describe what you want to create.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      if (safeMode === 'game') {
        return res.status(503).json({
          error: 'AI Studio API Key needed or busy — please retry in 5 seconds',
        });
      }
      return res.json({
        useFallback: true,
        engine: 'fallback',
        mode: safeMode,
        message: 'Gemini API key unavailable — using Smart Local Builder.',
      });
    }

    const safeIntegrations = Array.isArray(enabledIntegrations)
      ? enabledIntegrations.filter((x): x is string => typeof x === 'string').slice(0, 12)
      : [];
    const integrationRules =
      safeIntegrations.length > 0
        ? `\nACTIVE INTEGRATIONS (${safeIntegrations.join(', ')}): A real runtime helper object window.MultiStudioDB is injected into the bundle. Wire real calls to window.MultiStudioDB.saveScore(playerName, score) on game over/high score, window.MultiStudioDB.saveData(key, value) when saving app records, and window.MultiStudioDB.trackEvent(name, details) on major actions (guarded with if (window.MultiStudioDB)).`
        : '';

    const systemInstruction =
      buildModeSystemInstruction(safeMode, isRemix, safeDimension) + integrationRules;
    const variationToken = `Build-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const userInput = isRemix
      ? [
          `Apply this exact upgrade to the existing ${safeMode}${safeMode === 'game' ? ` (${safeDimension.toUpperCase()})` : ''} HTML5 document:`,
          `REMIX REQUEST: ${safeRemix}`,
          safePrompt ? `ORIGINAL CONTEXT: ${safePrompt}` : '',
          'EXISTING HTML DOCUMENT:',
          safeCurrentCode,
          'Return the complete upgraded HTML5 document only (no markdown fences).',
        ]
          .filter(Boolean)
          .join('\n\n')
      : safeMode === 'game'
      ? [
          `[${variationToken}] Build a brand-new, completely unique, richly crafted playable ${
            safeDimension === '3d' ? '3D (Three.js r128 CDN)' : '2D (HTML5 Canvas 2D)'
          } game for this exact prompt:`,
          `"${safePrompt}"`,
          'Make the art direction, color palette, environment, player/enemy design, mechanics, and audio effects unmistakably custom-built for this exact game concept.',
          'Return ONLY the complete HTML5 document starting with <!DOCTYPE html> and ending with </html>.',
        ].join('\n\n')
      : `Create a complete, polished, fully interactive ${safeMode} based strictly on this request:\n\n"${safePrompt}"\n\nReturn ONLY the complete self-contained HTML5 document starting with <!DOCTYPE html> and ending with </html>.`;

    const hasReferenceImage =
      typeof referenceImageDataUrl === 'string' &&
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(referenceImageDataUrl) &&
      referenceImageDataUrl.length < 3_500_000;

    const imageMatch = hasReferenceImage
      ? referenceImageDataUrl!.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i)
      : null;

    const inputPayload = imageMatch
      ? [
          {
            type: 'text' as const,
            text: `${userInput}\n\nUse the attached reference photo for visual mood, palette, layout inspiration, or subject theme.`,
          },
          {
            type: 'image' as const,
            mime_type: imageMatch[1] === 'image/jpg' ? 'image/jpeg' : imageMatch[1],
            data: imageMatch[2],
          },
        ]
      : userInput;

    try {
      let rawOutput = await runGeminiGeneration(ai, inputPayload, systemInstruction);
      const fallbackTitle = isRemix
        ? `${safeMode === 'game' ? `${safeDimension.toUpperCase()} Game` : safeMode} Remix`
        : safePrompt.slice(0, 56);

      let html = extractBulletproofHtml(rawOutput, fallbackTitle);

      // Strict 3D validation: if 3D mode returned a flat 2D canvas or skipped Three.js, retry once with strict enforcement
      if (safeMode === 'game' && safeDimension === '3d' && (!html || !isValidThreeJs3DHtml(html))) {
        console.warn('[MULTI STUDIO] 3D output failed Three.js WebGL validation — retrying strictly.');
        const strictRetryPrompt = `${userInput}\n\nCRITICAL CORRECTION: You MUST output a TRUE Three.js WebGL 3D scene using <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>, THREE.Scene, THREE.PerspectiveCamera, THREE.WebGLRenderer, THREE.DirectionalLight, THREE.AmbientLight, THREE.Fog, BoxGeometry/SphereGeometry/CylinderGeometry meshes, shadows, and smooth 3D camera follow. Do NOT use canvas.getContext("2d"). Put SCORE/SPEED pills compactly at the top edge (padding: 4px 8px) and touch controls at the bottom corners (44px, opacity: 0.65).`;
        rawOutput = await runGeminiGeneration(ai, strictRetryPrompt, systemInstruction);
        html = extractBulletproofHtml(rawOutput, fallbackTitle);
      }

      if (!html) {
        if (safeMode === 'game') {
          return res.status(502).json({
            error: 'AI Studio API Key needed or busy — please retry in 5 seconds',
          });
        }
        return res.json({
          useFallback: true,
          engine: 'fallback',
          mode: safeMode,
          message: 'Model returned partial markup — switched to Smart Local Builder.',
        });
      }

      return res.json({
        useFallback: false,
        engine: safeMode === 'game' ? `${safeDimension.toUpperCase()} · ${GENERATION_MODEL}` : GENERATION_MODEL,
        mode: safeMode,
        gameDimension: safeDimension,
        title: extractTitleFromHtml(html, fallbackTitle),
        html,
        isRemix,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      if (safeMode === 'game') {
        console.error(`[MULTI STUDIO] Gemini ${GENERATION_MODEL} error (${safeMode}):`, errMsg);
        return res.status(503).json({
          error: 'AI Studio API Key needed or busy — please retry in 5 seconds',
        });
      }

      console.warn(`[MULTI STUDIO] Gemini ${GENERATION_MODEL} unavailable (${safeMode}), using Smart Fallback:`, errMsg);
      return res.json({
        useFallback: true,
        engine: 'fallback',
        mode: safeMode,
        message: 'Gemini temporarily busy — built live with Smart Fallback Generator.',
      });
    }
  });

  function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => {
      if (timer) clearTimeout(timer);
    });
  }

  function sanitizeChatHistory(
    raw: Array<{ role?: string; text?: string }>
  ): Array<{ role: 'user' | 'assistant'; text: string }> {
    const cleaned: Array<{ role: 'user' | 'assistant'; text: string }> = [];
    for (const item of raw) {
      const text = typeof item?.text === 'string' ? item.text.trim() : '';
      if (!text) continue;
      const role: 'user' | 'assistant' = item.role === 'assistant' ? 'assistant' : 'user';
      // Skip known transient notice text so old errors never poison multi-turn context
      if (
        role === 'assistant' &&
        /^(I had trouble connecting just now|## Unable to Reach|## Image Generation Notice)/i.test(
          text
        )
      ) {
        continue;
      }
      if (cleaned.length === 0) {
        if (role !== 'user') continue;
        cleaned.push({ role, text: text.slice(0, 2000) });
      } else if (cleaned[cleaned.length - 1].role === role) {
        // Merge consecutive same-role messages so roles strictly alternate
        const merged = `${cleaned[cleaned.length - 1].text}\n${text}`;
        cleaned[cleaned.length - 1].text = merged.slice(0, 2000);
      } else {
        cleaned.push({ role, text: text.slice(0, 2000) });
      }
    }
    // Keep last 8 turns max and ensure it begins with user
    const sliced = cleaned.slice(-8);
    while (sliced.length > 0 && sliced[0].role !== 'user') {
      sliced.shift();
    }
    return sliced;
  }

  function makeSafeSeed(): number {
    return Math.floor(Math.random() * 999_999_999) + 1;
  }

  function isValidAiText(raw: string): boolean {
    const trimmed = (raw || '').trim();
    if (!trimmed) return false;
    if (/^\s*<!doctype|^\s*<html/i.test(trimmed)) return false;
    if (/^\s*\{\s*"(error|success|status)"/i.test(trimmed)) return false;
    if (
      trimmed.length < 220 &&
      /free limit reached|json body validation failed|rate limit exceeded|quota exceeded|too many requests|service unavailable|bad gateway/i.test(
        trimmed
      )
    ) {
      return false;
    }
    return true;
  }

  async function fetchWikipediaSummaryMarkdown(query: string): Promise<string> {
    const clean = query
      .replace(/[?!.,]+$/g, '')
      .replace(/\b(what is|who is|tell me about|explain|describe|where is|define|show me|about)\b/gi, '')
      .trim()
      .slice(0, 100);
    if (!clean) return '';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(clean)}&srlimit=1&format=json`;
      const sRes = await fetch(searchUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'MULTI-STUDIO/1.0' },
      });
      if (!sRes.ok) return '';
      const sJson = (await sRes.json()) as {
        query?: { search?: Array<{ title?: string }> };
      };
      const title = sJson.query?.search?.[0]?.title?.trim();
      if (!title) return '';

      const sumUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
      const rRes = await fetch(sumUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'MULTI-STUDIO/1.0' },
      });
      if (!rRes.ok) return '';
      const data = (await rRes.json()) as { title?: string; extract?: string; description?: string };
      if (!data.extract || data.extract.trim().length < 20) return '';
      const heading = data.title || title;
      const descLine = data.description ? `\n*${data.description}*\n` : '\n';
      return `## ${heading}${descLine}\n${data.extract.trim()}`;
    } catch {
      return '';
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchWikimediaRealPhoto(query: string): Promise<string> {
    const clean = query.trim().slice(0, 120);
    if (!clean) return '';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    try {
      const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(clean)}&gsrlimit=6&prop=pageimages&piprop=thumbnail|original&pithumbsize=1200&format=json&origin=*`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'MULTI-STUDIO/1.0' },
      });
      if (!res.ok) return '';
      const json = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              index?: number;
              thumbnail?: { source?: string; width?: number; height?: number };
              original?: { source?: string };
            }
          >;
        };
      };
      const pages = Object.values(json.query?.pages ?? {}).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );
      for (const p of pages) {
        const thumb = p.thumbnail?.source || '';
        const orig = p.original?.source || '';
        const candidate = thumb || orig;
        if (
          candidate &&
          /^https:\/\//i.test(candidate) &&
          !/\.(svg|pdf|tif|tiff|djvu)(\?|$)/i.test(candidate)
        ) {
          return candidate;
        }
      }
      return '';
    } catch {
      return '';
    } finally {
      clearTimeout(timer);
    }
  }

  async function generateGeminiBase64Image(
    ai: GoogleGenAI,
    promptText: string
  ): Promise<{ imageDataUrl: string; mimeType: string } | null> {
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model: IMAGE_MODEL,
          input: promptText,
          response_format: { type: 'image' },
          store: false,
        }),
        28000,
        IMAGE_MODEL
      );

      let base64 = interaction.output_image?.data ?? '';
      let mimeType = interaction.output_image?.mime_type || 'image/png';

      if (!base64) {
        for (const step of interaction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of step.content ?? []) {
              if (block.type === 'image' && block.data) {
                base64 = block.data;
                mimeType = block.mime_type || 'image/png';
                break;
              }
            }
          }
          if (base64) break;
        }
      }

      if (!base64) return null;
      return { imageDataUrl: `data:${mimeType};base64,${base64}`, mimeType };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[GEMINI IMAGE] Falling back to Wikimedia Commons photo:', msg);
      return null;
    }
  }

  // Bouncing SPACE BOT AI assistant endpoint (Native Google Gemini + Wikipedia REST fallback)
  app.post('/api/spacebot/chat', async (req, res) => {
    try {
      const { messages, imageDataUrl } = req.body as {
        messages?: { role: 'user' | 'assistant'; text: string }[];
        imageDataUrl?: string;
      };
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Please send a message.' });
      }

      const history = sanitizeChatHistory(messages);
      const lastUserMessage =
        [...history].reverse().find((m) => m.role === 'user')?.text.trim() ||
        [...messages]
          .reverse()
          .find((m) => m?.role === 'user' && typeof m?.text === 'string' && m.text.trim())
          ?.text.trim() ||
        '';

      if (!lastUserMessage) {
        return res.status(400).json({ error: 'Please send a message.' });
      }

      let replyText = '';
      let usedEngine = '';

      const ai = getGeminiClient();
      if (ai) {
        const transcript = history
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
          .join('\n\n');

        const hasImage =
          typeof imageDataUrl === 'string' &&
          /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(imageDataUrl) &&
          imageDataUrl.length < 3_500_000;

        const systemInstruction = [
          'You are SPACE BOT, a helpful, accurate, general-purpose AI assistant inside MULTI STUDIO.',
          'Directly and accurately answer the LATEST user question using conversation context only when relevant.',
          'WRITING & FORMATTING RULES:',
          '- Answer the actual question first clearly and concisely with accurate facts.',
          '- Use clean Markdown structure: start with a crisp `##` heading when helpful, highlight key terms in **bold**, and use bullet points (`- `) for lists.',
          '- When sharing code or prompts, wrap them inside proper fenced code blocks.',
          '- Match the user language naturally (English, Hindi, or Hinglish) when they ask in that language.',
          '- Never reply with generic app menu tips unless the user actually asks how to navigate MULTI STUDIO.',
        ].join('\n');

        const promptText = hasImage
          ? `Conversation context:\n${transcript}\n\nRespond to the latest User message above (they attached an image for reference).`
          : history.length > 1
          ? `Conversation context:\n${transcript}\n\nRespond directly and concisely to the latest User message above.`
          : lastUserMessage;

        if (hasImage) {
          const match = imageDataUrl.match(
            /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i
          );
          if (match) {
            const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
            const base64Data = match[2];
            try {
              const multimodalInteraction = await withTimeout(
                ai.interactions.create({
                  model: GENERATION_MODEL,
                  input: [
                    { type: 'text', text: promptText },
                    { type: 'image', data: base64Data, mime_type: mimeType },
                  ],
                  system_instruction: systemInstruction,
                  generation_config: { thinking_level: 'low' },
                  store: false,
                }),
                22000,
                'multimodal-gemini'
              );
              replyText = multimodalInteraction.output_text?.trim() || '';
              if (replyText) usedEngine = GENERATION_MODEL;
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err);
              console.warn('[SPACE BOT] Multimodal chat error, will fall back if needed:', msg);
            }
          }
        }

        if (!replyText) {
          for (const model of [FALLBACK_GENERATION_MODEL, GENERATION_MODEL]) {
            try {
              const interaction = await withTimeout(
                ai.interactions.create({
                  model,
                  input: promptText,
                  system_instruction: systemInstruction,
                  generation_config: {
                    thinking_level: model === GENERATION_MODEL ? 'low' : 'minimal',
                  },
                  store: false,
                }),
                model === GENERATION_MODEL ? 12000 : 9000,
                model
              );
              replyText = interaction.output_text?.trim() || '';
              if (replyText && isValidAiText(replyText)) {
                usedEngine = model;
                break;
              }
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err);
              console.warn(`[SPACE BOT] ${model} chat error, trying next fallback:`, msg);
              if (/429|quota|rate[- ]?limit|resource[_ ]exhausted/i.test(msg)) {
                break;
              }
            }
          }
        }
      } else {
        console.warn('[SPACE BOT] Gemini client unavailable, using Wikipedia summary fallback.');
      }

      // Clean Wikipedia REST summary fallback if Gemini quota/rate-limit is temporarily hit
      if (!replyText && lastUserMessage) {
        const wikiReply = await fetchWikipediaSummaryMarkdown(lastUserMessage);
        if (wikiReply) {
          replyText = wikiReply;
          usedEngine = 'wikipedia-rest';
        }
      }

      if (!replyText) {
        return res.status(502).json({
          error: 'Could not generate a response right now. Please try again in a moment.',
        });
      }

      return res.json({ reply: replyText, engine: usedEngine || GENERATION_MODEL });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[SPACE BOT] Unexpected route error, attempting Wikipedia fallback:', msg);
      const bodyMessages = (req.body as { messages?: { role?: string; text?: string }[] })?.messages;
      const history = Array.isArray(bodyMessages) ? sanitizeChatHistory(bodyMessages) : [];
      const lastUserMessage =
        [...history].reverse().find((m) => m.role === 'user')?.text.trim() || '';
      if (lastUserMessage) {
        const wikiReply = await fetchWikipediaSummaryMarkdown(lastUserMessage);
        if (wikiReply) {
          return res.json({ reply: wikiReply, engine: 'wikipedia-rest' });
        }
      }
      return res.status(502).json({
        error: 'Could not generate a response right now. Please try again in a moment.',
      });
    }
  });

  // Native Google Gemini image generation endpoint with real Wikimedia Commons fallback
  const IMAGE_MODEL = 'gemini-2.5-flash-image';

  app.post('/api/spacebot/image', async (req, res) => {
    try {
      const { prompt, subject } = req.body as { prompt?: string; subject?: string };
      const safePrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 800) : '';
      const safeSubject = typeof subject === 'string' ? subject.trim().slice(0, 120) : safePrompt;
      if (safePrompt.length < 2) {
        return res.status(400).json({ error: 'Please describe the image you want to create.' });
      }

      const ai = getGeminiClient();
      if (ai) {
        const generated = await generateGeminiBase64Image(ai, safePrompt);
        if (generated) {
          return res.json({
            imageDataUrl: generated.imageDataUrl,
            source: 'gemini',
            caption: `## Generated Image\n\nHere is your photorealistic artwork for **${safeSubject}**.`,
          });
        }
      }

      // Guaranteed clean real-photo fallback via Wikimedia Commons / Wikipedia PageImages API
      const wikiPhoto = await fetchWikimediaRealPhoto(safeSubject);
      if (wikiPhoto) {
        return res.json({
          imageDataUrl: wikiPhoto,
          source: 'wikimedia',
          caption: `## Real Photograph\n\nShowing a verified high-resolution Wikimedia photograph of **${safeSubject}**.`,
        });
      }

      return res.status(502).json({
        error: 'No image could be loaded for that subject right now. Please try a different landmark or phrase.',
      });
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Could not generate image right now. Please try again shortly.';
      return res.status(502).json({ error: message });
    }
  });

  // AI Time Machine — native Gemini era image generation + Wikimedia Commons real-photo fallback
  app.post('/api/timemachine/image', async (req, res) => {
    try {
      const { place, year, prompt } = req.body as {
        place?: string;
        year?: number;
        prompt?: string;
      };
      const safePlace = typeof place === 'string' ? place.trim().slice(0, 120) : '';
      const safeYear = typeof year === 'number' && Number.isFinite(year) ? year : 2026;
      const safePrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 900) : '';
      if (!safePlace) {
        return res.status(400).json({ error: 'Please specify a real place or landmark.' });
      }

      const ai = getGeminiClient();
      if (ai && safePrompt) {
        const generated = await generateGeminiBase64Image(ai, safePrompt);
        if (generated) {
          return res.json({
            imageUrl: generated.imageDataUrl,
            source: 'gemini',
            year: safeYear,
          });
        }
      }

      // Guaranteed clean high-resolution real photograph fallback from Wikimedia Commons / Wikipedia
      const wikiPhoto =
        (await fetchWikimediaRealPhoto(safePlace)) ||
        (await fetchWikimediaRealPhoto(safePlace.split(',')[0] || safePlace));
      if (wikiPhoto) {
        return res.json({
          imageUrl: wikiPhoto,
          source: 'wikimedia',
          year: safeYear,
        });
      }

      return res.status(404).json({
        error: `No verified photograph found for ${safePlace}. Try another city or landmark.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load temporal photograph.';
      return res.status(502).json({ error: message });
    }
  });

  // AI Time Machine — native Gemini structured field report + Wikipedia REST summary fallback
  app.post('/api/timemachine/report', async (req, res) => {
    try {
      const { place, year } = req.body as { place?: string; year?: number };
      const safePlace = typeof place === 'string' ? place.trim().slice(0, 120) : '';
      const safeYear = typeof year === 'number' && Number.isFinite(year) ? year : 2026;
      if (!safePlace) {
        return res.status(400).json({ error: 'Please specify a real place or landmark.' });
      }

      const isHistorical = safeYear <= 2026;
      const reportPrompt = isHistorical
        ? `Write a concise, factual Time-Traveler's Field Report for ${safePlace} in the year ${safeYear} AD using real historical/present-day facts. Return valid JSON with keys "architecture", "dailyLife", and "insight" (2 crisp sentences each).`
        : `Write a concise, scientifically grounded Time-Traveler's Field Report projecting ${safePlace} in the year ${safeYear} AD (realistic urban planning, climate resilience, clean energy, and transit evolution — no fantasy magic). Return valid JSON with keys "architecture", "dailyLife", and "insight" (2 crisp sentences each).`;

      const ai = getGeminiClient();
      if (ai) {
        for (const model of [FALLBACK_GENERATION_MODEL, GENERATION_MODEL]) {
          try {
            const interaction = await withTimeout(
              ai.interactions.create({
                model,
                input: reportPrompt,
                response_format: {
                  type: 'text',
                  mime_type: 'application/json',
                  schema: {
                    type: 'object',
                    properties: {
                      architecture: { type: 'string' },
                      dailyLife: { type: 'string' },
                      insight: { type: 'string' },
                    },
                    required: ['architecture', 'dailyLife', 'insight'],
                  },
                },
                generation_config: {
                  thinking_level: model === GENERATION_MODEL ? 'low' : 'minimal',
                },
                store: false,
              }),
              10000,
              model
            );
            const raw = interaction.output_text?.trim() || '';
            if (raw) {
              const parsed = JSON.parse(raw) as {
                architecture?: string;
                dailyLife?: string;
                insight?: string;
              };
              if (parsed.architecture && parsed.dailyLife && parsed.insight) {
                return res.json({
                  architecture: String(parsed.architecture).slice(0, 620),
                  dailyLife: String(parsed.dailyLife).slice(0, 620),
                  insight: String(parsed.insight).slice(0, 620),
                  engine: model,
                });
              }
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.warn(`[TIME MACHINE] ${model} report error:`, msg);
          }
        }
      }

      // Wikipedia REST summary fallback if Gemini is rate-limited
      const wikiSummary = await fetchWikipediaSummaryMarkdown(safePlace);
      if (wikiSummary) {
        const plain = wikiSummary.replace(/^##[^\n]*\n+/, '').replace(/\*[^*]+\*\n+/g, '').trim();
        return res.json({
          architecture: plain.slice(0, 480),
          dailyLife: '',
          insight: '',
          engine: 'wikipedia-rest',
        });
      }

      return res.status(502).json({ error: 'Field report temporarily unavailable.' });
    } catch {
      return res.status(502).json({ error: 'Field report temporarily unavailable.' });
    }
  });

  app.post('/api/contact', async (req, res) => {
    const { name, message, targetRoute, supportEmail } = req.body as {
      name?: string;
      message?: string;
      targetRoute?: string;
      supportEmail?: string;
    };
    const safeName = typeof name === 'string' ? name.trim().slice(0, 100) : '';
    const safeMessage = typeof message === 'string' ? message.trim().slice(0, 2000) : '';

    if (safeName.length < 2) {
      return res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
    }
    if (safeMessage.length < 4) {
      return res.status(400).json({ error: 'Please write a short message.' });
    }

    const entry: ContactSubmission = {
      id: `msg_${Date.now()}`,
      name: safeName,
      message: safeMessage,
      createdAt: new Date().toISOString(),
    };
    recentContacts.unshift(entry);
    if (recentContacts.length > 50) recentContacts.pop();

    // Optional silent server-side webhook relay when CONTACT_WEBHOOK_URL is configured
    const webhookUrl = process.env.CONTACT_WEBHOOK_URL;
    if (webhookUrl && /^https?:\/\//i.test(webhookUrl)) {
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'MULTI STUDIO',
          name: safeName,
          message: safeMessage,
          targetRoute: typeof targetRoute === 'string' ? targetRoute : undefined,
          supportEmail: typeof supportEmail === 'string' ? supportEmail : 'prateekrobert14@gmail.com',
          createdAt: entry.createdAt,
        }),
      }).catch(() => {
        // Never fail the user's silent submission if webhook is unreachable
      });
    }

    return res.json({ ok: true, id: entry.id, receivedAt: entry.createdAt });
  });

  app.get('/api/contact', (_req, res) => {
    return res.json({ messages: recentContacts });
  });

  app.delete('/api/contact/:id', (req, res) => {
    const idx = recentContacts.findIndex((m) => m.id === req.params.id);
    if (idx !== -1) recentContacts.splice(idx, 1);
    return res.json({ ok: true });
  });

  // Real Community Activity Log (Admin PIN-protected GET)
  app.post('/api/stats/activity', (req, res) => {
    const body = req.body as {
      id?: string;
      action?: string;
      name?: string;
      country?: string;
      countryFlag?: string;
      device?: string;
      createdAt?: string;
    };
    const action =
      body.action === 'like' || body.action === 'visit' || body.action === 'view'
        ? body.action
        : 'view';
    const safeName =
      typeof body.name === 'string' && body.name.trim()
        ? body.name.trim().slice(0, 60)
        : 'Visitor';
    const safeCountry =
      typeof body.country === 'string' && body.country.trim()
        ? body.country.trim().slice(0, 64)
        : undefined;
    const safeFlag =
      typeof body.countryFlag === 'string' && body.countryFlag.trim()
        ? body.countryFlag.trim().slice(0, 16)
        : undefined;
    const safeDevice =
      typeof body.device === 'string' && body.device.trim()
        ? body.device.trim().slice(0, 90)
        : 'Web Browser';
    const safeId =
      typeof body.id === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(body.id)
        ? body.id
        : `act_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const entry: CommunityActivityEntry = {
      id: safeId,
      action,
      name: safeName,
      country: safeCountry,
      countryFlag: safeFlag,
      device: safeDevice,
      createdAt:
        typeof body.createdAt === 'string' && body.createdAt
          ? body.createdAt
          : new Date().toISOString(),
    };
    communityActivityLog.unshift(entry);
    if (communityActivityLog.length > 200) communityActivityLog.pop();
    return res.json({ ok: true, id: entry.id });
  });

  app.get('/api/stats/activity', (req, res) => {
    const pin = typeof req.query.pin === 'string' ? req.query.pin.trim() : '';
    if (pin !== ADMIN_STATS_PIN) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    return res.json({ ok: true, entries: communityActivityLog });
  });

  // Iron Bell — ₹20 Pass Razorpay Checkout Endpoints (server-verified pricing & HMAC signature)
  app.get('/api/payments/razorpay/config', (_req, res) => {
    const creds = getRazorpayCredentials();
    return res.json({
      configured: Boolean(creds),
      keyId: creds ? creds.keyId : null,
      amountPaise: IRON_BELL_PASS_PAISE,
      currency: 'INR',
      label: 'IRON BELL — ₹20 Pass',
    });
  });

  app.post('/api/payments/razorpay/create-order', async (_req, res) => {
    const creds = getRazorpayCredentials();
    if (!creds) {
      return res.status(503).json({
        ok: false,
        configured: false,
        error: 'Razorpay keys are not configured in server Secrets yet. Use Judge / Free Demo to play immediately.',
      });
    }

    try {
      const authHeader = `Basic ${Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64')}`;
      const receipt = `ironbell_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: IRON_BELL_PASS_PAISE,
          currency: 'INR',
          receipt,
          notes: {
            game: 'IRON BELL',
            product: 'Official Studio Game Pass',
          },
        }),
      });

      const data = (await rzpRes.json().catch(() => null)) as { id?: string; amount?: number; currency?: string; error?: { description?: string } } | null;
      if (!rzpRes.ok || !data?.id) {
        return res.status(502).json({
          ok: false,
          error: data?.error?.description || 'Unable to create Razorpay order right now.',
        });
      }

      pendingRazorpayOrders.set(data.id, {
        amount: IRON_BELL_PASS_PAISE,
        currency: 'INR',
        createdAt: Date.now(),
      });

      // Prune stale orders older than 2 hours
      const cutoff = Date.now() - 2 * 60 * 60 * 1000;
      for (const [oid, meta] of pendingRazorpayOrders.entries()) {
        if (meta.createdAt < cutoff) pendingRazorpayOrders.delete(oid);
      }

      return res.json({
        ok: true,
        keyId: creds.keyId,
        orderId: data.id,
        amount: IRON_BELL_PASS_PAISE,
        currency: 'INR',
      });
    } catch {
      return res.status(502).json({
        ok: false,
        error: 'Could not reach Razorpay. Please try again or use Judge / Free Demo.',
      });
    }
  });

  app.post('/api/payments/razorpay/verify', (req, res) => {
    const creds = getRazorpayCredentials();
    if (!creds) {
      return res.status(503).json({ ok: false, error: 'Razorpay is not configured on the server.' });
    }

    const body = req.body as {
      razorpay_order_id?: unknown;
      razorpay_payment_id?: unknown;
      razorpay_signature?: unknown;
    };

    const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
    const paymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
    const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

    if (!orderId || !paymentId || !signature || !pendingRazorpayOrders.has(orderId)) {
      return res.status(400).json({ ok: false, error: 'Invalid or expired payment verification payload.' });
    }

    const expectedHex = crypto
      .createHmac('sha256', creds.keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedHex, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(400).json({ ok: false, error: 'Payment signature verification failed.' });
    }

    pendingRazorpayOrders.delete(orderId);
    const issuedAt = new Date().toISOString();
    const rawToken = `${orderId}.${paymentId}.${Date.now()}`;
    const tokenSig = crypto.createHmac('sha256', PASS_SIGNING_SECRET).update(rawToken).digest('hex');
    const passToken = `${rawToken}.${tokenSig}`;
    verifiedPassTokens.set(passToken, { paymentId, orderId, issuedAt });

    return res.json({
      ok: true,
      passToken,
      paymentId,
      issuedAt,
    });
  });

  app.get('/api/payments/razorpay/pass-status', (req, res) => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token || !verifiedPassTokens.has(token)) {
      return res.json({ unlocked: false });
    }
    return res.json({ unlocked: true });
  });

  // Real Publish / Shareable URL endpoints
  app.post('/api/publish', (req, res) => {
    const body = req.body as Partial<PublishedRecord>;
    const id = typeof body.id === 'string' ? body.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : '';
    const html = typeof body.html === 'string' ? body.html : '';
    if (!id || html.length < 50) {
      return res.status(400).json({ error: 'Valid project id and HTML bundle required.' });
    }
    const record: PublishedRecord = {
      id,
      title: typeof body.title === 'string' ? body.title.slice(0, 120) : 'Untitled Creation',
      mode: (['game', 'website', 'app', 'animation', 'presentation'].includes(String(body.mode))
        ? body.mode
        : 'website') as CreationMode,
      gameDimension: body.gameDimension === '3d' ? '3d' : body.gameDimension === '2d' ? '2d' : undefined,
      html,
      publishedAt: new Date().toISOString(),
      isLive: true,
      integrations: Array.isArray(body.integrations) ? body.integrations.slice(0, 12) : undefined,
    };
    publishedProjects.set(id, record);
    return res.json({ ok: true, project: record });
  });

  app.get('/api/publish/:id', (req, res) => {
    const rec = publishedProjects.get(req.params.id);
    if (!rec || !rec.isLive) {
      return res.status(404).json({ error: 'Published project not found.' });
    }
    return res.json(rec);
  });

  app.delete('/api/publish/:id', (req, res) => {
    publishedProjects.delete(req.params.id);
    return res.json({ ok: true });
  });

  // Reliable Multi-Source High-Resolution Photo Search Endpoint (Openverse + Wikipedia + Wikimedia fallback)
  interface PhotoSearchResult {
    id: string;
    url: string;
    thumbUrl: string;
    title: string;
    source: 'openverse' | 'wikipedia' | 'wikimedia';
  }

  const isCleanPhotoUrl = (rawUrl: string): boolean => {
    if (!rawUrl || !/^https:\/\//i.test(rawUrl)) return false;
    const lower = rawUrl.toLowerCase();
    if (/\.(svg|gif|tiff?|pdf|ogv|webm)(\?|$)/.test(lower)) return false;
    return true;
  };

  const isCleanPhotoTitle = (rawTitle: string): boolean => {
    const lower = rawTitle.toLowerCase();
    return !/(coat of arms|flag of|logo|icon|wordmark|signature|locator map|map of|diagram|stamp|chart|emblem|seal of)/.test(
      lower
    );
  };

  const cleanPhotoLabel = (raw: string, fallback: string): string =>
    raw
      .replace(/^File:/i, '')
      .replace(/\.[a-zA-Z0-9]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 56) || fallback;

  app.get('/api/photos/search', async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 120);
    if (!q) {
      return res.json({ ok: true, photos: [] });
    }

    const ua = 'MultiStudioPresentation/1.0 (https://multistudio.app)';
    const seen = new Set<string>();
    const results: PhotoSearchResult[] = [];

    const pushPhoto = (item: PhotoSearchResult) => {
      if (results.length >= 16) return;
      if (!isCleanPhotoUrl(item.url) || !isCleanPhotoUrl(item.thumbUrl)) return;
      if (!isCleanPhotoTitle(item.title)) return;
      const key = item.url.split('?')[0].toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      results.push(item);
    };

    const fetchWithTimeout = async (url: string, ms = 6000): Promise<Response | null> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), ms);
      try {
        return await fetch(url, {
          signal: controller.signal,
          headers: { 'User-Agent': ua, Accept: 'application/json' },
        });
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    };

    const openverseUrl =
      'https://api.openverse.org/v1/images/?' +
      new URLSearchParams({ q, page_size: '16' }).toString();
    const wikipediaUrl =
      'https://en.wikipedia.org/w/api.php?' +
      new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: q,
        gsrlimit: '14',
        prop: 'pageimages',
        piprop: 'thumbnail',
        pithumbsize: '1280',
        format: 'json',
      }).toString();

    const [ovRes, wpRes] = await Promise.all([
      fetchWithTimeout(openverseUrl, 6000),
      fetchWithTimeout(wikipediaUrl, 6000),
    ]);

    if (ovRes?.ok) {
      try {
        const json = (await ovRes.json()) as {
          results?: Array<{
            id?: string;
            title?: string;
            url?: string;
            thumbnail?: string;
            width?: number;
            height?: number;
          }>;
        };
        for (const item of json.results || []) {
          if (!item.url) continue;
          const w = Number(item.width || 0);
          const h = Number(item.height || 0);
          if (w > 0 && h > 0 && (w < 380 || h < 220)) continue;
          if (w > 0 && h > 0) {
            const ratio = w / h;
            if (ratio < 0.65 || ratio > 2.8) continue;
          }
          const thumb = item.thumbnail && isCleanPhotoUrl(item.thumbnail) ? item.thumbnail : item.url;
          pushPhoto({
            id: `ov-${item.id || results.length}`,
            url: item.url,
            thumbUrl: thumb,
            title: cleanPhotoLabel(item.title || q, q),
            source: 'openverse',
          });
        }
      } catch {
        // ignore parse error
      }
    }

    if (wpRes?.ok) {
      try {
        const json = (await wpRes.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                pageid?: number;
                title?: string;
                thumbnail?: { source?: string; width?: number; height?: number };
              }
            >;
          };
        };
        const pages = Object.values(json.query?.pages || {});
        for (const page of pages) {
          const src = page.thumbnail?.source || '';
          if (!src) continue;
          const w = Number(page.thumbnail?.width || 0);
          const h = Number(page.thumbnail?.height || 0);
          if (w > 0 && h > 0 && (w < 320 || h < 200)) continue;
          pushPhoto({
            id: `wp-${page.pageid || results.length}`,
            url: src,
            thumbUrl: src,
            title: cleanPhotoLabel(page.title || q, q),
            source: 'wikipedia',
          });
        }
      } catch {
        // ignore parse error
      }
    }

    // Tertiary fallback: Wikimedia Commons only if we still have fewer than 6 results
    if (results.length < 6) {
      const wmUrl =
        'https://commons.wikimedia.org/w/api.php?' +
        new URLSearchParams({
          action: 'query',
          generator: 'search',
          gsrsearch: `${q} filetype:bitmap`,
          gsrnamespace: '6',
          gsrlimit: '14',
          prop: 'imageinfo',
          iiprop: 'url|mime|size',
          iiurlwidth: '1280',
          format: 'json',
        }).toString();
      const wmRes = await fetchWithTimeout(wmUrl, 5000);
      if (wmRes?.ok) {
        try {
          const json = (await wmRes.json()) as {
            query?: {
              pages?: Record<
                string,
                {
                  pageid?: number;
                  title?: string;
                  imageinfo?: Array<{
                    url?: string;
                    thumburl?: string;
                    mime?: string;
                    width?: number;
                    height?: number;
                  }>;
                }
              >;
            };
          };
          for (const page of Object.values(json.query?.pages || {})) {
            const info = page.imageinfo?.[0];
            if (!info?.url) continue;
            const mime = (info.mime || '').toLowerCase();
            if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(mime)) continue;
            const w = Number(info.width || 0);
            const h = Number(info.height || 0);
            if (w < 400 || h < 250) continue;
            const displayUrl = info.thumburl || info.url;
            pushPhoto({
              id: `wm-${page.pageid || results.length}`,
              url: displayUrl,
              thumbUrl: displayUrl,
              title: cleanPhotoLabel(page.title || q, q),
              source: 'wikimedia',
            });
          }
        } catch {
          // ignore parse error
        }
      }
    }

    return res.json({ ok: true, photos: results });
  });

  // Dynamic PWA Manifest, App Bundle (/?app_id=...) & PNG Icon endpoints for real HTTPS installation
  interface DynamicPwaBundle {
    token: string;
    name: string;
    shortName: string;
    description: string;
    themeColor: string;
    backgroundColor: string;
    startUrl: string;
    html: string;
    icon192: Buffer | null;
    icon512: Buffer | null;
    iconMaskable512: Buffer | null;
    createdAt: number;
  }
  const dynamicPwaBundles = new Map<string, DynamicPwaBundle>();

  const decodePngDataUrl = (raw: unknown): Buffer | null => {
    if (typeof raw !== 'string') return null;
    const match = raw.match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return null;
    const buf = Buffer.from(match[1], 'base64');
    return buf.length > 0 && buf.length <= 2 * 1024 * 1024 ? buf : null;
  };

  app.post('/api/pwa/register', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || 'My Company App').trim().slice(0, 60) || 'My Company App';
    const shortName =
      String(body.shortName || name).trim().slice(0, 12) || name.slice(0, 12);
    const description = String(body.description || `${name} mobile app`).trim().slice(0, 180);
    const themeColor = /^#[0-9a-f]{3,8}$/i.test(String(body.themeColor || ''))
      ? String(body.themeColor)
      : '#10b981';
    const backgroundColor = /^#[0-9a-f]{3,8}$/i.test(String(body.backgroundColor || ''))
      ? String(body.backgroundColor)
      : '#ffffff';
    const requestedId = String(body.appId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
    const token = requestedId || `app_${crypto.randomBytes(6).toString('hex')}`;
    const startUrl = `/?app_id=${token}`;
    const html = typeof body.html === 'string' ? body.html.slice(0, 500000) : '';

    const icon192 = decodePngDataUrl(body.icon192);
    const icon512 = decodePngDataUrl(body.icon512);
    const iconMaskable512 = decodePngDataUrl(body.iconMaskable512);

    if (dynamicPwaBundles.size > 100) {
      const oldestKey = dynamicPwaBundles.keys().next().value;
      if (oldestKey) dynamicPwaBundles.delete(oldestKey);
    }

    dynamicPwaBundles.set(token, {
      token,
      name,
      shortName,
      description,
      themeColor,
      backgroundColor,
      startUrl,
      html,
      icon192,
      icon512,
      iconMaskable512,
      createdAt: Date.now(),
    });

    return res.json({
      ok: true,
      appId: token,
      token,
      appUrl: startUrl,
      manifestUrl: `/api/pwa/manifest/${token}.webmanifest`,
      icon192Url: icon192 ? `/api/pwa/icon/${token}/192.png` : '/pwa-192x192.png',
      icon512Url: icon512 ? `/api/pwa/icon/${token}/512.png` : '/pwa-512x512.png',
      iconMaskableUrl: iconMaskable512
        ? `/api/pwa/icon/${token}/maskable-512.png`
        : '/pwa-maskable-512x512.png',
    });
  });

  app.get('/api/pwa/app/:appId', (req, res) => {
    const bundle = dynamicPwaBundles.get(req.params.appId);
    if (!bundle) {
      return res.status(404).json({ error: 'App not found.' });
    }
    return res.json({
      ok: true,
      appId: bundle.token,
      name: bundle.name,
      shortName: bundle.shortName,
      description: bundle.description,
      themeColor: bundle.themeColor,
      backgroundColor: bundle.backgroundColor,
      manifestUrl: `/api/pwa/manifest/${bundle.token}.webmanifest`,
      icon192Url: bundle.icon192 ? `/api/pwa/icon/${bundle.token}/192.png` : '/pwa-192x192.png',
      html: bundle.html,
    });
  });

  app.get('/api/pwa/manifest/:token.webmanifest', (req, res) => {
    const bundle = dynamicPwaBundles.get(req.params.token);
    if (!bundle) {
      return res.sendFile(path.join(__dirname, 'public', 'manifest.json'));
    }
    const baseIconPath = `/api/pwa/icon/${bundle.token}`;
    const manifest = {
      id: bundle.startUrl,
      name: bundle.name,
      short_name: bundle.shortName,
      description: bundle.description,
      start_url: bundle.startUrl,
      scope: '/',
      display: 'standalone',
      background_color: bundle.backgroundColor,
      theme_color: bundle.themeColor,
      icons: [
        {
          src: bundle.icon192 ? `${baseIconPath}/192.png` : '/pwa-192x192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: bundle.icon512 ? `${baseIconPath}/512.png` : '/pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: bundle.iconMaskable512
            ? `${baseIconPath}/maskable-512.png`
            : '/pwa-maskable-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    };
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    return res.send(JSON.stringify(manifest));
  });

  app.get('/api/pwa/icon/:token/:variant.png', (req, res) => {
    const bundle = dynamicPwaBundles.get(req.params.token);
    if (!bundle) return res.status(404).end();
    const v = req.params.variant;
    const buf =
      v === '192'
        ? bundle.icon192
        : v === '512'
        ? bundle.icon512
        : v === 'maskable-512'
        ? bundle.iconMaskable512
        : null;
    if (!buf) return res.status(404).end();
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(buf);
  });

  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MULTI STUDIO server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
