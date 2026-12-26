export function buildSpaceBotFallbackReply(rawPrompt: string): string {
  const prompt = (rawPrompt || '').trim();
  const lower = prompt.toLowerCase();

  // Greetings
  if (/^(hi|hello|hey|hlo|namaste|yo|good\s*(morning|afternoon|evening))\b/.test(lower)) {
    return [
      '## Hey Creator! Welcome to SPACE BOT',
      '',
      'I am ready to help you design, write prompts, debug code, or plan your next website inside **MULTI STUDIO**.',
      '',
      '- **Create Website** — Tell me your niche (portfolio, store, SaaS, gaming, event) for a tailored prompt.',
      '- **Play Game** — Jump straight into **IRON BELL** from the top navigation menu.',
      '- **Code & Ideas** — Ask any JavaScript, React, HTML, CSS, or Three.js question.',
      '',
      '> **Key Takeaway:** Tell me what website you want to build and I will give you an instant blueprint and copy-ready prompt.',
    ].join('\n');
  }

  // Hinglish / Hindi help
  if (/(kaise|kya|batao|banao|madad|website bana|game bana|shuru|namaste|hindi)/.test(lower)) {
    return [
      '## Bilkul Ready Hoon!',
      '',
      'Aap apna website idea seedha likh sakte hain — main usse crisp prompt aur step-by-step plan me badal dunga:',
      '',
      '- **Website ke liye:** Topic, brand name, colors aur sections batayein (jaise *Hero, Features, Showcase, Contact Form*).',
      '- **Design polish:** Theme style batayein (jaise *luxury emerald-gold, minimal editorial, dark SaaS*).',
      '- **Code help:** Koi bhi HTML, CSS, JavaScript, ya React sawaal seedha puch sakte hain.',
      '',
      '```text',
      `Build a modern, responsive website for: ${prompt || 'My Creative Idea'}`,
      '```',
      '',
      '> **Key Takeaway:** Menu (☰) se seedha **Create Website** ya **Play Game** khol sakte hain.',
    ].join('\n');
  }

  // Website ideas / creation
  if (/(website|landing page|portfolio|e-?commerce|store|shop|blog|saas|web page|webpage|homepage)/.test(lower)) {
    return [
      '## Website Blueprint & Ready Prompt',
      '',
      `Here is a crisp, competition-ready structure for **${prompt.slice(0, 72)}**:`,
      '',
      '- **Sticky Navbar** — Clean logo, smooth anchor links, primary CTA button, and working mobile hamburger menu.',
      '- **Hero Section** — Bold headline, 1-sentence value prop, two clear CTAs, and an interactive preview card.',
      '- **Features & Showcase** — 3-column value grid plus filterable cards with a quick-view modal.',
      '- **Trust & Conversion** — Real stats, testimonials, FAQ accordion, and a validated contact/booking form.',
      '',
      '```text',
      `Create a modern, agency-grade responsive website for "${prompt}" using Tailwind CSS with a sticky navbar, bold hero, interactive filters, modal details, FAQ accordion, working contact form, and sleek footer.`,
      '```',
      '',
      '> **Key Takeaway:** Open **Create Website** from the Menu (☰) and paste that prompt to watch it render live immediately.',
    ].join('\n');
  }

  // Game ideas
  if (/(game|3d|2d|three\.js|racing|shooter|cricket|boxing|platformer|maze|arcade|iron bell)/.test(lower)) {
    return [
      '## Game Concept & Web Showcase Ideas',
      '',
      'Want instant action or a bold gaming website? Try these directions:',
      '',
      '- **IRON BELL Live Arena** — Jump right into the built-in game via **🎮 Play Game** in the top Menu (☰).',
      '- **Esports Landing Site** — Bold hero trailer frame, team roster cards, match schedule, and ticket signup.',
      '- **Indie Game Press Kit** — Feature highlights, interactive screenshot modal, changelog, and launch countdown.',
      '',
      '```text',
      `Create a bold, responsive gaming website for "${prompt}" with a dramatic hero section, interactive showcase cards, feature breakdown, and waitlist form.`,
      '```',
      '',
      '> **Key Takeaway:** Tap **🎮 Play Game** inside the top Menu (☰) anytime to play **IRON BELL**.',
    ].join('\n');
  }

  // Study plan / learning
  if (/(study|plan|learn|roadmap|javascript|react|html|css|python|coding|exam|notes)/.test(lower)) {
    return [
      '## Focused 7-Day Learning Roadmap',
      '',
      `A clean, practical plan tailored around **${prompt.slice(0, 68)}**:`,
      '',
      '- **Day 1–2 (Foundations)** — Master core syntax, semantic structure, and daily 20-minute mini drills.',
      '- **Day 3–4 (Interactive UI)** — Practice DOM events, responsive layouts, state updates, and form validation.',
      '- **Day 5–6 (Real Website)** — Build one complete portfolio-ready website with clean mobile tuning.',
      '- **Day 7 (Polish & Review)** — Test edge cases, refine UI spacing, and publish your live shareable link.',
      '',
      '> **Key Takeaway:** Building one small live website beats passively watching ten hours of tutorials.',
    ].join('\n');
  }

  // Default intelligent structured reply
  return [
    '## Smart Idea Breakdown',
    '',
    `Here is a fast, actionable way to approach **${prompt.slice(0, 80) || 'your request'}**:`,
    '',
    '- **Define the Goal** — Pick one clear user outcome first so the interface stays sharp and uncluttered.',
    '- **Build the Core Flow** — Start with a responsive layout, one interactive centerpiece, and instant feedback.',
    '- **Polish Details** — Add smooth hover transitions, clean spacing, mobile support, and working forms.',
    '- **Launch & Share** — Export standalone HTML or share your live link straight from **Create Website**.',
    '',
    '```text',
    prompt || 'Create a responsive, modern interactive website with clean typography and working controls.',
    '```',
    '',
    '> **Key Takeaway:** Use the top **Menu (☰)** to jump between **Create Website**, **🎮 Play Game**, **About Us**, and **Contact Us** anytime.',
  ].join('\n');
}
