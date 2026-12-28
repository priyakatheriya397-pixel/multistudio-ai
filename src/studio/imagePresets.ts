export type RealismPresetId =
  | 'ultra-photo'
  | 'cinematic-8k'
  | 'macro-real'
  | 'nasa-space';

export type AspectRatioOption = '16:9' | '1:1' | '9:16';

export interface RealismPreset {
  id: RealismPresetId;
  label: string;
  shortDesc: string;
  modifiers: string;
}

export const REALISM_PRESETS: RealismPreset[] = [
  {
    id: 'ultra-photo',
    label: 'Ultra-Realistic Photo',
    shortDesc: '35mm DSLR natural daylight & lifelike detail',
    modifiers:
      'ultra-realistic 8K photograph, shot on 35mm DSLR lens, f/1.8 natural depth of field, authentic natural cinematic lighting, razor-sharp focus, lifelike textures and imperfections, hyper-detailed, real-world documentary photography, true-to-life color science, no cartoon look, no CGI artifacts, no watermarks, no distorted text',
  },
  {
    id: 'cinematic-8k',
    label: 'Cinematic 8K',
    shortDesc: 'Anamorphic film still with dramatic lighting',
    modifiers:
      'cinematic 8K live-action film still photograph, shot on ARRI Alexa 65 with anamorphic 50mm lens, dramatic volumetric lighting, rich natural shadows and highlights, subtle organic film grain, ultra-sharp photorealistic detail, theatrical color grading, real-world movie photography, no cartoon look, no watermarks, no distorted text',
  },
  {
    id: 'macro-real',
    label: 'Macro Real-Life',
    shortDesc: '100mm macro extreme texture & shallow bokeh',
    modifiers:
      'ultra-sharp macro real-life photograph, shot on 100mm f/2.8 macro lens, extreme microscopic surface texture detail, lifelike droplets and natural micro-imperfections, creamy natural optical bokeh background, crisp natural daylight, authentic color fidelity, no CGI look, no cartoon look, no watermarks, no distorted text',
  },
  {
    id: 'nasa-space',
    label: 'Space & NASA Telescope Real',
    shortDesc: 'Authentic orbital & deep-space optics',
    modifiers:
      'authentic NASA James Webb and Hubble Space Telescope deep-space photograph, scientifically accurate astrophysical realism, ultra-detailed cosmic gas nebulae and pinpoint stars, realistic planetary atmosphere curvature and orbital lighting, raw optical telescope photography, high-resolution space imaging, no sci-fi cartoon look, no watermarks, no distorted text',
  },
];

export const ASPECT_RATIOS: { value: AspectRatioOption; label: string }[] = [
  { value: '16:9', label: '16:9' },
  { value: '1:1', label: '1:1' },
  { value: '9:16', label: '9:16' },
];

export function resolveRealismPreset(id?: string): RealismPreset {
  return REALISM_PRESETS.find((p) => p.id === id) ?? REALISM_PRESETS[0];
}

export function resolveAspectRatio(raw?: string): AspectRatioOption {
  if (raw === '1:1' || raw === '9:16' || raw === '16:9') return raw;
  return '16:9';
}

const EXPLICIT_NON_PHOTO_STYLE =
  /\b(cartoon|anime|manga|comic|chibi|watercolor|watercolour|oil painting|gouache|charcoal|pencil sketch|pixel art|8-?bit|16-?bit|low poly|vector art|flat illustration|clipart|line art|crayon|doodle|storybook illustration)\b/i;

/**
 * Automatically enriches image prompts with photorealistic DSLR / optical modifiers
 * unless the user explicitly asked for a non-photographic art style.
 */
export function enhancePhotorealisticPrompt(
  rawPrompt: string,
  presetId?: string
): { enhancedPrompt: string; preset: RealismPreset; appliedModifiers: boolean } {
  const clean = rawPrompt.trim();
  const preset = resolveRealismPreset(presetId);

  if (EXPLICIT_NON_PHOTO_STYLE.test(clean)) {
    return {
      enhancedPrompt: `${clean}. High-definition rendering, crisp composition, zero watermarks, zero distorted text.`,
      preset,
      appliedModifiers: false,
    };
  }

  return {
    enhancedPrompt: `${clean}. ${preset.modifiers}.`,
    preset,
    appliedModifiers: true,
  };
}

export function getDimensionsForRatio(raw?: string): { width: number; height: number } {
  const ratio = resolveAspectRatio(raw);
  if (ratio === '1:1') return { width: 1024, height: 1024 };
  if (ratio === '9:16') return { width: 720, height: 1280 };
  return { width: 1280, height: 720 };
}

/**
 * Direct photorealistic image URL fallback (Pollinations AI) so Space Bot ALWAYS
 * renders a real high-definition image even when an API key hits quota or /api/* is unavailable.
 */
export function buildPollinationsImageUrl(
  rawPrompt: string,
  presetId?: string,
  rawAspectRatio?: string,
  seed?: number
): string {
  const { enhancedPrompt } = enhancePhotorealisticPrompt(rawPrompt, presetId);
  const { width, height } = getDimensionsForRatio(rawAspectRatio);
  const resolvedSeed =
    typeof seed === 'number' && Number.isFinite(seed)
      ? Math.floor(Math.abs(seed))
      : Math.floor(Math.random() * 1_000_000);
  const encoded = encodeURIComponent(enhancedPrompt.slice(0, 900));
  return `https://image.pollinations.ai/prompt/${encoded}?width=${width}&height=${height}&nologo=true&enhance=true&seed=${resolvedSeed}`;
}

