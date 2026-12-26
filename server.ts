import dotenv from 'dotenv';
import express from 'express';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { buildSpaceBotFallbackReply } from './src/studio/spaceBotFallback.ts';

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

  // Bouncing SPACE BOT AI assistant endpoint
  app.post('/api/spacebot/chat', async (req, res) => {
    try {
      const { messages, imageDataUrl } = req.body as {
        messages?: { role: 'user' | 'assistant'; text: string }[];
        imageDataUrl?: string;
      };
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Please send a message.' });
      }
      const lastUserText =
        [...messages].reverse().find((m) => m?.role === 'user' && typeof m?.text === 'string')?.text || '';
      const ai = getGeminiClient();
      if (!ai) {
        return res.json({
          reply: buildSpaceBotFallbackReply(lastUserText),
          engine: 'fallback',
        });
      }
      const history = messages
        .slice(-10)
        .filter((m) => typeof m?.text === 'string' && m.text.trim())
        .map((m) => `${m.role === 'user' ? 'Creator' : 'SPACE BOT'}: ${m.text.trim()}`)
        .join('\n');

      const hasImage =
        typeof imageDataUrl === 'string' &&
        /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(imageDataUrl) &&
        imageDataUrl.length < 3_500_000;

      const systemInstruction = [
        'You are SPACE BOT, the ultra-premium AI Creation Assistant inside MULTI STUDIO (developed by Prateek).',
        'Help creators craft extraordinary 2D & 3D Games, Web Apps, Animations, and Presentations, and answer general creative, coding, or studio workflow questions clearly.',
        'WRITING & FORMATTING RULES (CRITICAL):',
        '- Always write crystal-clear, accurate, high-value responses with ZERO spelling or grammar errors.',
        '- Use clean, natural Markdown structure on every reply:',
        '  • Start with a crisp `##` heading or punchy 1-line summary.',
        '  • Highlight important terms in **bold**.',
        '  • Organize steps, ideas, or features with clean bullet points (`- `).',
        '  • When sharing prompts, HTML, JS, CSS, or snippets, wrap them inside proper fenced code blocks (e.g., ```text or ```javascript).',
        '  • End helpful answers with a brief blockquote takeaway (`> **Key Takeaway:** ...`).',
        '- Keep tone inspiring, sharp, and effortless to scan—cleaner and richer than a plain wall of text.',
        '- Match the user language naturally (English, Hindi, or Hinglish) when they ask in that language.',
      ].join('\n');

      const promptText = hasImage
        ? `${history}\n\n[Note: The creator also attached an image/snapshot for reference. Acknowledge it naturally and tailor your response to what they asked.]\nSPACE BOT:`
        : `${history}\nSPACE BOT:`;

      let replyText = '';

      if (hasImage) {
        const match = imageDataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i);
        if (match) {
          const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
          const base64Data = match[2];
          try {
            const multimodalInteraction = await ai.interactions.create({
              model: GENERATION_MODEL,
              input: [
                { type: 'text', text: promptText },
                { type: 'image', data: base64Data, mime_type: mimeType },
              ],
              system_instruction: systemInstruction,
              generation_config: { temperature: 0.7 },
              store: false,
            });
            replyText = multimodalInteraction.output_text?.trim() || '';
          } catch {
            // Fall back cleanly to text-only if image payload isn't accepted
          }
        }
      }

      if (!replyText) {
        for (const model of [GENERATION_MODEL, FALLBACK_GENERATION_MODEL]) {
          try {
            const interaction = await ai.interactions.create({
              model,
              input: promptText,
              system_instruction: systemInstruction,
              generation_config: { temperature: 0.7 },
              store: false,
            });
            replyText = interaction.output_text?.trim() || '';
            if (replyText) break;
          } catch {
            // Try next active model
          }
        }
      }

      const reply = replyText || buildSpaceBotFallbackReply(lastUserText);
      return res.json({ reply, engine: replyText ? GENERATION_MODEL : 'fallback' });
    } catch {
      const reqBody = req.body as { messages?: { role?: string; text?: string }[] };
      const lastUserText =
        Array.isArray(reqBody?.messages)
          ? [...reqBody.messages].reverse().find((m) => m?.role === 'user' && typeof m?.text === 'string')?.text || ''
          : '';
      return res.json({
        reply: buildSpaceBotFallbackReply(lastUserText),
        engine: 'fallback',
      });
    }
  });

  // SPACE BOT automatic image & 3D render generation endpoint
  const PRIMARY_IMAGE_MODEL = 'gemini-2.5-flash-image';
  const FALLBACK_IMAGE_MODEL = 'gemini-3.1-flash-lite-image';

  app.post('/api/spacebot/image', async (req, res) => {
    try {
      const { prompt } = req.body as { prompt?: string };
      const safePrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 800) : '';
      if (safePrompt.length < 3) {
        return res.status(400).json({ error: 'Please describe the image you want to draw.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'AI Studio API Key needed or busy — please retry in 5 seconds',
        });
      }

      const styledPrompt = [
        safePrompt,
        'Ultra-high-resolution, crisp cinematic lighting, rich materials and depth, studio-grade composition, zero watermarks, zero distorted text.',
      ].join('. ');

      let base64 = '';
      let mimeType = 'image/png';
      let caption = '';
      let usedModel = PRIMARY_IMAGE_MODEL;
      let lastErrMsg = '';

      // 1) Primary: gemini-2.5-flash-image via ai.models.generateContent
      try {
        const genRes = await ai.models.generateContent({
          model: PRIMARY_IMAGE_MODEL,
          contents: styledPrompt,
          config: {
            responseModalities: ['IMAGE', 'TEXT'],
          },
        });
        const parts = genRes.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (part.inlineData?.data && !base64) {
            base64 = part.inlineData.data;
            mimeType = part.inlineData.mimeType || 'image/png';
          } else if (part.text && !caption) {
            caption = part.text.trim();
          }
        }
      } catch (err1) {
        lastErrMsg = err1 instanceof Error ? err1.message : String(err1);
        console.warn(`[MULTI STUDIO] ${PRIMARY_IMAGE_MODEL} error, trying fallback:`, lastErrMsg);
      }

      // 2) Fallback: gemini-3.1-flash-lite-image via ai.interactions.create
      if (!base64) {
        try {
          usedModel = FALLBACK_IMAGE_MODEL;
          const interaction = await ai.interactions.create({
            model: FALLBACK_IMAGE_MODEL,
            input: styledPrompt,
            response_format: {
              type: 'image',
              aspect_ratio: '16:9',
            },
            store: false,
          });

          const outputImg = interaction.output_image;
          base64 = outputImg?.data ?? '';
          mimeType = outputImg?.mime_type || 'image/png';
          caption = interaction.output_text?.trim() || caption;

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
        } catch (err2) {
          lastErrMsg = err2 instanceof Error ? err2.message : String(err2);
          console.error(`[MULTI STUDIO] ${FALLBACK_IMAGE_MODEL} fallback error:`, lastErrMsg);
        }
      }

      if (!base64) {
        const isQuotaOrBilling = /429|RESOURCE_EXHAUSTED|403|PERMISSION_DENIED|billing|paid/i.test(lastErrMsg);
        return res.status(isQuotaOrBilling ? 402 : 502).json({
          error: isQuotaOrBilling
            ? 'Image generation quota reached or requires a billing-enabled Gemini API key in Settings > Secrets.'
            : 'Image generator did not return an image — please tap Regenerate or try another description.',
        });
      }

      return res.json({
        imageDataUrl: `data:${mimeType};base64,${base64}`,
        prompt: safePrompt,
        model: usedModel,
        caption,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[MULTI STUDIO] Image generation route error:', msg);
      return res.status(503).json({
        error: 'Image generator is temporarily busy — please retry in 5 seconds.',
      });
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
      action?: string;
      name?: string;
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
    const safeDevice =
      typeof body.device === 'string' && body.device.trim()
        ? body.device.trim().slice(0, 90)
        : 'Web Browser';
    const entry: CommunityActivityEntry = {
      id: `act_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      action,
      name: safeName,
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
