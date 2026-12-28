/**
 * Detects whether a SPACE BOT prompt is asking to draw, generate, or render
 * an image, illustration, logo, character, wallpaper, or 3D visual.
 */
export function isImageGenerationPrompt(raw: string): boolean {
  const text = raw.trim().toLowerCase();
  if (text.length < 4) return false;

  const explicitImageCommand =
    /\b(draw|sketch|paint|illustrate|photograph)\b/i.test(text) ||
    /\b(generate|create|make|design|render|produce|show|capture)\s+(an?\s+|me\s+an?\s+|some\s+)?(3d\s+|2d\s+|hd\s+|4k\s+|8k\s+|ultra[\s-]?realistic\s+|photorealistic\s+|realistic\s+|hyper[\s-]?detailed\s+|macro\s+|nasa\s+|telescope\s+|ultra\s+|futuristic\s+|neon\s+|cyber(?:punk)?\s+|anime\s+|fantasy\s+|cinematic\s+|cool\s+|cute\s+|epic\s+|dark\s+|glowing\s+|minimal(?:ist)?\s+)*(image|picture|pic|photo|photograph|shot|art|artwork|illustration|render|portrait|character|logo|icon|poster|wallpaper|avatar|scene|visual|drawing|painting|sketch|dragon|car|warrior|city|robot|controller|spaceship|galaxy|nebula|planet|tiger|lion|mountain|sunset)\b/i.test(
      text
    ) ||
    /\b(3d\s+visual|3d\s+render|3d\s+art|3d\s+image|ai\s+image|image\s+of|picture\s+of|photo\s+of|photograph\s+of|macro\s+shot\s+of|telescope\s+photo\s+of|ultra[\s-]?realistic\s+photo|photorealistic\s+photo|cinematic\s+8k\s+photo)\b/i.test(
      text
    ) ||
    /\b(image|picture|photo|logo|3d\s*render|3d\s*art|tasveer|drawing)\s+(banao|bana\s*do|dikhao|generate|create)\b/i.test(
      text
    );

  if (!explicitImageCommand) return false;

  const strongPrefix =
    /^\s*(please\s+)?(draw|paint|sketch|illustrate|render|generate\s+(an?\s+)?(image|picture|photo|3d|art|logo|illustration|visual)|create\s+(an?\s+)?(image|picture|photo|3d|logo|illustration|visual)|make\s+(an?\s+)?(image|picture|photo|3d|logo|illustration|visual))/i.test(
      text
    );

  const nonImageTopics =
    /\b(suggest|prompt|prompts|idea|ideas|how do i|how to|explain|tutorial|guide|html|css|javascript|python|code|script|website|calculator|dashboard|presentation|slide|deck)\b/i;

  if (nonImageTopics.test(text) && !strongPrefix) {
    return false;
  }

  return true;
}
