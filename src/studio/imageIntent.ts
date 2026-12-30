/**
 * Detects whether a SPACE BOT prompt is asking to generate, draw, photograph,
 * or render an image, photo, portrait, wallpaper, logo, character, or scene.
 */
export function isImageGenerationPrompt(raw: string): boolean {
  const text = raw.trim().toLowerCase();
  if (text.length < 3) return false;

  const isCodeOrTextBuild =
    /\b(html|css|javascript|typescript|python|react|code|script|svg|canvas\s+code|website|web\s+page|landing\s+page|app|application|calculator|dashboard|presentation|slide|deck|study\s+plan|essay|poem|story|quiz|notes|summary|table|recipe|email|letter|resume|timetable|schedule|business\s+plan|list\s+of|ideas?\s+for)\b/i.test(
      text
    );
  const explicitlyAsksPhoto =
    /\b(image|images|photo|photos|photograph|pic|pics|picture|pictures|wallpaper|portrait|poster|tasveer|drawing|chitra|artwork|illustration|snapshot)\b/i.test(
      text
    );

  if (isCodeOrTextBuild && !explicitlyAsksPhoto) {
    return false;
  }

  const nonImageQuestions =
    /^(what|why|when|where|who|how|explain|tell me about|define|write code|fix|debug|help me with|give me ideas|suggest|list|compare|tutorial|guide)\b/i;

  if (
    nonImageQuestions.test(text) &&
    !/\b(draw|paint|sketch|photograph|generate\s+(an?\s+)?(image|photo|pic|picture)|create\s+(an?\s+)?(image|photo|pic|picture)|real\s+photo)\b/i.test(
      text
    )
  ) {
    return false;
  }

  const explicitPhrase =
    /\b(ai\s+image|real\s+photo|hd\s+photo|8k\s+photo|4k\s+photo|ultra[\s-]?realistic|photorealistic|hyper[\s-]?detailed|macro\s+shot|nasa\s+telescope|image\s+of|picture\s+of|photo\s+of|photograph\s+of|pic\s+of|wallpaper\s+of|portrait\s+of|logo\s+for|poster\s+of|3d\s+visual|3d\s+render|3d\s+art|3d\s+image)\b/i.test(
      text
    ) ||
    /\b(image|picture|photo|pic|logo|wallpaper|poster|tasveer|drawing|chitra)\s+(banao|bana\s*do|banado|dikhao|dikhado|generate|create|chahiye)\b/i.test(
      text
    ) ||
    /\b(banao|bana\s*do|dikhao)\s+(ek\s+)?(photo|image|pic|picture|tasveer|wallpaper|logo)\b/i.test(
      text
    );

  if (explicitPhrase) return true;

  // Catch direct visual verbs like "create animal", "generate a lion in forest", "make a futuristic car", "draw tiger"
  const directVisualVerb =
    /^\s*(please\s+)?(draw|sketch|paint|illustrate|photograph)\s+\S+/i.test(text) ||
    /^\s*(please\s+)?(generate|create|make|render|produce|capture)\s+(an?\s+|me\s+an?\s+|some\s+|the\s+)?[a-z0-9]/i.test(
      text
    );

  if (directVisualVerb && text.split(/\s+/).length <= 14) {
    return true;
  }

  return false;
}

/** Strips filler command verbs to isolate the core photographic subject. */
export function extractImageSubject(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(
      /^(please\s+)?(create|generate|make|draw|sketch|paint|render|produce|capture|show\s+me|give\s+me)\s+(an?\s+|me\s+an?\s+|some\s+|the\s+)?/i,
      ''
    )
    .replace(
      /^(photo|photograph|image|pic|picture|wallpaper|portrait|shot|visual|tasveer|chitra)\s+(of\s+)?/i,
      ''
    )
    .replace(/\b(banao|bana\s*do|banado|dikhao|dikhado|chahiye)\b/gi, '')
    .trim();

  return cleaned || raw.trim();
}

/** Expands a short user prompt into a crisp, authentic 35mm DSLR photorealistic prompt. */
export function buildPhotorealisticPrompt(raw: string): string {
  const subject = extractImageSubject(raw);
  const isWildlife =
    /\b(animal|animals|wildlife|lion|tiger|elephant|leopard|cheetah|wolf|fox|bear|deer|horse|eagle|owl|bird|dog|cat|monkey|panda|giraffe|zebra|dolphin|whale|shark|forest|jungle|safari|nature)\b/i.test(
      subject
    );

  if (isWildlife) {
    return `Authentic, hyper-realistic real-world wildlife photograph of ${subject} in natural outdoor habitat, natural sunlight, sharp 35mm DSLR telephoto lens focus, lifelike fur and skin textures, shallow depth of field, documentary National Geographic quality, 8k resolution, strictly NO cartoon, NO anime, NO illustration, NO CGI`;
  }

  return `Authentic, hyper-realistic real-world photograph of ${subject}, natural lighting, sharp 35mm DSLR lens focus, lifelike surface textures and physical reflections, natural color grading, 8k resolution, strictly NO cartoon, NO anime, NO digital illustration, NO CGI`;
}
