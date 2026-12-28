/**
 * Detects whether a SPACE BOT prompt is asking to generate, draw, photograph,
 * or render an image, photo, portrait, wallpaper, logo, character, or scene.
 */
export function isImageGenerationPrompt(raw: string): boolean {
  const text = raw.trim().toLowerCase();
  if (text.length < 3) return false;

  const nonImageQuestions =
    /^(what|why|when|where|who|how|explain|tell me about|define|write code|fix|debug|help me with|give me ideas|suggest|list|compare|tutorial|guide)\b/i;

  const strongImageAction =
    /\b(draw|sketch|paint|illustrate|photograph)\b/i.test(text) ||
    /^\s*(please\s+)?(generate|create|make|render|produce|show(\s+me)?|give\s+me|capture|design)\s+(an?\s+|me\s+an?\s+|some\s+)?/i.test(
      text
    ) &&
      /\b(image|images|photo|photos|photograph|pic|pics|picture|pictures|art|artwork|illustration|render|portrait|character|logo|icon|poster|banner|wallpaper|avatar|scene|visual|drawing|painting|shot|photo\s+of|picture\s+of|image\s+of|dragon|tiger|lion|cat|dog|horse|car|supercar|bike|city|mountain|ocean|beach|forest|jungle|sunset|sunrise|space|galaxy|nebula|planet|moon|earth|astronaut|rocket|spaceship|robot|warrior|castle|house|villa|nature|flower|bird|food|coffee|watch|fashion|girl|boy|man|woman|hero|village|temple|taj\s*mahal|india|cricket|stadium|tractor|farm)\b/i.test(
        text
      );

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

  if (strongImageAction || explicitPhrase) {
    const isCodeOrWebBuild =
      /\b(html|css|javascript|typescript|python|react|code|script|svg|canvas\s+code|website|web\s+page|landing\s+page|calculator|dashboard|presentation|slide|deck|study\s+plan)\b/i.test(
        text
      );
    if (isCodeOrWebBuild && !/\b(image|photo|picture|pic|wallpaper|portrait|poster|tasveer)\b/i.test(text)) {
      return false;
    }
    if (nonImageQuestions.test(text) && !explicitPhrase && !/\b(draw|paint|sketch|photograph)\b/i.test(text)) {
      return false;
    }
    return true;
  }

  return false;
}
