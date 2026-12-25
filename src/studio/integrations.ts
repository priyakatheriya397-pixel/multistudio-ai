export interface BuildStepItem {
  id: number;
  label: string;
}

export const BUILD_STEPS: BuildStepItem[] = [
  { id: 1, label: 'Parse Prompt' },
  { id: 2, label: 'Select Engine' },
  { id: 3, label: 'Design Layout' },
  { id: 4, label: 'Generate Code' },
  { id: 5, label: 'Wire Controls' },
  { id: 6, label: 'Mobile Tune' },
  { id: 7, label: 'Validate HTML' },
  { id: 8, label: 'Live Preview' },
];

export interface IntegrationItem {
  id: string;
  name: string;
  category: 'Database' | 'Productivity' | 'Payments' | 'Hosting' | 'Messaging' | 'AI & Data';
  description: string;
  accent: string;
  snippet: string;
}

export const STUDIO_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'firebase',
    name: 'Firebase',
    category: 'Database',
    description: 'Sync user saves, scores, and real-time Firestore records.',
    accent: '#fbbf24',
    snippet: "import { getFirestore } from 'firebase/firestore';",
  },
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    category: 'Productivity',
    description: 'Append form leads, budgets, and tracker rows directly to a sheet.',
    accent: '#34d399',
    snippet: "fetch(SHEETS_WEBHOOK_URL, { method: 'POST', body: JSON.stringify(row) });",
  },
  {
    id: 'supabase',
    name: 'Supabase',
    category: 'Database',
    description: 'Connect Postgres tables, auth, and file storage buckets.',
    accent: '#10b981',
    snippet: "const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);",
  },
  {
    id: 'stripe',
    name: 'Stripe',
    category: 'Payments',
    description: 'Accept subscriptions and one-time digital product checkouts.',
    accent: '#818cf8',
    snippet: "await stripe.redirectToCheckout({ sessionId });",
  },
  {
    id: 'vercel',
    name: 'Vercel',
    category: 'Hosting',
    description: 'Publish exported builds to a fast global edge CDN.',
    accent: '#e2e8f0',
    snippet: "npx vercel --prod ./dist",
  },
  {
    id: 'github',
    name: 'GitHub',
    category: 'Hosting',
    description: 'Push project HTML, revisions, and release tags to a repo.',
    accent: '#cbd5e1',
    snippet: "git push origin main --tags",
  },
  {
    id: 'discord',
    name: 'Discord',
    category: 'Messaging',
    description: 'Send live high-score alerts and app webhooks to channels.',
    accent: '#a78bfa',
    snippet: "fetch(DISCORD_WEBHOOK, { method: 'POST', body: JSON.stringify({ content }) });",
  },
  {
    id: 'slack',
    name: 'Slack',
    category: 'Messaging',
    description: 'Notify team rooms on contact submissions and launches.',
    accent: '#38bdf8',
    snippet: "fetch(SLACK_WEBHOOK, { method: 'POST', body: JSON.stringify({ text }) });",
  },
  {
    id: 'gemini',
    name: 'Gemini API',
    category: 'AI & Data',
    description: 'Power server-side content, remixing, and smart logic.',
    accent: '#22d3ee',
    snippet: "await ai.interactions.create({ model: 'gemini-2.5-flash', input });",
  },
  {
    id: 'analytics',
    name: 'Google Analytics',
    category: 'AI & Data',
    description: 'Measure plays, slide completions, and user conversions.',
    accent: '#f59e0b',
    snippet: "gtag('event', 'creation_exported', { mode: 'game' });",
  },
  {
    id: 'notion',
    name: 'Notion',
    category: 'Productivity',
    description: 'Archive generated decks, notes, and release specs to databases.',
    accent: '#f4f7fb',
    snippet: "POST https://api.notion.com/v1/pages",
  },
  {
    id: 'zapier',
    name: 'Zapier',
    category: 'Productivity',
    description: 'Automate workflows across 6,000+ external apps via webhooks.',
    accent: '#fb923c',
    snippet: "fetch(ZAPIER_HOOK_URL, { method: 'POST', body: JSON.stringify(payload) });",
  },
];
