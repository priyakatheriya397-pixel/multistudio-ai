export function buildSpaceBotFallbackReply(rawPrompt: string): string {
  const prompt = (rawPrompt || '').trim();
  const lower = prompt.toLowerCase();

  // Greetings
  if (/^(hi|hello|hey|hlo|namaste|yo|good\s*(morning|afternoon|evening))\b/.test(lower)) {
    return [
      '## Hey Creator! Welcome to SPACE BOT',
      '',
      'I am ready to help you design, write prompts, debug code, or plan your next build inside **MULTI STUDIO**.',
      '',
      '- **Create Website** — Tell me your niche (portfolio, store, SaaS, gaming, event) for a tailored prompt.',
      '- **Create App** — Build calculators, trackers, planners, timers, or dashboards.',
      '- **Canva Studio** — Craft smooth animations and multi-slide presentation decks.',
      '- **Code & Ideas** — Ask any JavaScript, React, HTML, CSS, or Three.js question.',
      '',
      '> **Key Takeaway:** Tell me what you want to build and I will give you an instant blueprint and copy-ready prompt.',
    ].join('\n');
  }

  // Hinglish / Hindi help
  if (/(kaise|kya|batao|banao|madad|website bana|app bana|game bana|shuru|namaste|hindi)/.test(lower)) {
    return [
      '## Bilkul Ready Hoon!',
      '',
      'Aap apna idea seedha likh sakte hain — main usse crisp prompt aur step-by-step plan me badal dunga:',
      '',
      '- **Website ke liye:** Topic, brand name, colors aur sections batayein (jaise *Hero, Products, Contact Form*).',
      '- **App ke liye:** Core feature batayein (jaise *expense tracker, study timer, notes app*).',
      '- **Game ke liye:** 2D ya 3D, controls aur scoring system define karein.',
      '- **Canva Studio:** Presentation topic aur slides count batayein.',
      '',
      '```text',
      `Build a modern, responsive project for: ${prompt || 'My Creative Idea'}`,
      '```',
      '',
      '> **Key Takeaway:** Menu (☰) se seedha Website Builder, App Builder, Canva Studio, ya Play Game khol sakte hain.',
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
      '> **Key Takeaway:** Open **Website Builder** from the Menu (☰) and paste that prompt to watch it render live immediately.',
    ].join('\n');
  }

  // Game ideas (2D & 3D)
  if (/(game|3d|2d|three\.js|racing|shooter|cricket|boxing|platformer|maze|arcade|iron bell)/.test(lower)) {
    return [
      '## Game Design Concepts Ready to Build',
      '',
      'Here are sharp mechanics you can launch straight into **3D / 2D Studio** or test live in **IRON BELL**:',
      '',
      '- **Neon Drift Circuit (3D)** — Smooth follow camera, turbo pads, drifting physics, and lap combo scoring.',
      '- **Sky Bastion Arena (3D)** — Arena wave survival with dodge dash, boss rounds, and particle bursts.',
      '- **Cricket Super Over (3D)** — Timed shot window, stadium lights, ball trail, and 6-ball chase mode.',
      '- **Pixel Cipher Maze (2D)** — Moving laser gates, collectible keys, speedrun timer, and high-score saves.',
      '',
      '```text',
      `Build a true 3D Three.js game inspired by "${prompt}" with PerspectiveCamera, shadows, fog, compact top HUD pills, bottom-corner 44px touch controls, sound toggle, and instant restart.`,
      '```',
      '',
      '> **Key Takeaway:** Want instant combat action right now? Tap **🎮 Play Game** inside the top Menu (☰) to play **IRON BELL**.',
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
      '- **Day 5–6 (Real Project)** — Build one complete portfolio-ready app or website with clean mobile tuning.',
      '- **Day 7 (Polish & Review)** — Test edge cases, refine UI spacing, and publish your live shareable link.',
      '',
      '> **Key Takeaway:** Building one small live project beats passively watching ten hours of tutorials.',
    ].join('\n');
  }

  // Presentation / animation
  if (/(presentation|slide|deck|ppt|keynote|animation|motion|particle|canvas|svg)/.test(lower)) {
    return [
      '## Canva Studio Presentation & Motion Plan',
      '',
      `Recommended structure for **${prompt.slice(0, 68)}**:`,
      '',
      '- **Slide 1 — Hook & Title** — Crisp bold headline, subtitle, and glowing visual motif.',
      '- **Slide 2–3 — Problem & Solution** — Contrast the status quo with 3 focused impact pillars.',
      '- **Slide 4–5 — Architecture & Metrics** — Clean SVG workflow diagram and big tabular KPI cards.',
      '- **Slide 6–7 — Roadmap & Call to Action** — 30/60/90-day milestones and clear closing action.',
      '',
      '> **Key Takeaway:** Open **Canva Studio** from the Menu (☰) to launch the interactive slide or motion editor.',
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
    '- **Launch & Share** — Open **Settings → Publish** inside the builder to generate a live shareable link.',
    '',
    '```text',
    prompt || 'Create a responsive, modern interactive web experience with clean typography and working controls.',
    '```',
    '',
    '> **Key Takeaway:** Use the top **Menu (☰)** to jump between **Website Builder**, **App Builder**, **Canva Studio**, and **🎮 Play Game** anytime.',
  ].join('\n');
}
