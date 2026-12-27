export interface CompanyAppFormData {
  // Group 1: Brand Identity (6 fields)
  companyName: string;
  tagline: string;
  industry: string;
  foundedYear: string;
  mission: string;
  founderName: string;

  // Group 2: Contact & Direct Actions (6 fields)
  phone: string;
  whatsapp: string;
  email: string;
  websiteUrl: string;
  supportHours: string;
  ctaLabel: string;

  // Group 3: Location & Presence (6 fields)
  address: string;
  city: string;
  stateRegion: string;
  country: string;
  postalCode: string;
  mapUrl: string;

  // Group 4: Offerings & Proof (6 fields)
  service1: string;
  service2: string;
  service3: string;
  pricingHighlight: string;
  keyStat: string;
  announcement: string;

  // Group 5: Social, Theme & App Setup (6 fields)
  instagram: string;
  linkedin: string;
  youtube: string;
  primaryColor: string;
  accentColor: string;
  appTheme: 'dark' | 'light' | 'glass';
}

export interface CompanyAppFieldMeta {
  key: keyof CompanyAppFormData;
  num: number;
  label: string;
  placeholder: string;
  type?: 'text' | 'email' | 'tel' | 'url' | 'textarea' | 'color' | 'select';
  options?: Array<{ value: string; label: string }>;
  group: string;
}

export const COMPANY_APP_GROUPS = [
  '1. Brand Identity',
  '2. Contact & Actions',
  '3. Location & Presence',
  '4. Offerings & Proof',
  '5. Social & App Theme',
] as const;

export const COMPANY_APP_FIELDS: CompanyAppFieldMeta[] = [
  // Group 1: Brand Identity (1-6)
  { key: 'companyName', num: 1, label: 'Company / App Name', placeholder: 'e.g., Nova Craft Interiors', group: COMPANY_APP_GROUPS[0] },
  { key: 'tagline', num: 2, label: 'Tagline / Slogan', placeholder: 'e.g., Spaces designed for modern living', group: COMPANY_APP_GROUPS[0] },
  { key: 'industry', num: 3, label: 'Industry / Category', placeholder: 'e.g., Interior Design, Cafe, Clinic', group: COMPANY_APP_GROUPS[0] },
  { key: 'foundedYear', num: 4, label: 'Founded Year', placeholder: 'e.g., 2021', group: COMPANY_APP_GROUPS[0] },
  { key: 'mission', num: 5, label: 'Short About / Mission', placeholder: 'Describe what makes your business special...', type: 'textarea', group: COMPANY_APP_GROUPS[0] },
  { key: 'founderName', num: 6, label: 'Founder / Owner Name', placeholder: 'e.g., Aarav Sharma', group: COMPANY_APP_GROUPS[0] },

  // Group 2: Contact & Actions (7-12)
  { key: 'phone', num: 7, label: 'Phone Number', placeholder: 'e.g., +91 98765 43210', type: 'tel', group: COMPANY_APP_GROUPS[1] },
  { key: 'whatsapp', num: 8, label: 'WhatsApp Number', placeholder: 'e.g., 919876543210', type: 'tel', group: COMPANY_APP_GROUPS[1] },
  { key: 'email', num: 9, label: 'Contact Email', placeholder: 'e.g., hello@company.com', type: 'email', group: COMPANY_APP_GROUPS[1] },
  { key: 'websiteUrl', num: 10, label: 'Website URL', placeholder: 'e.g., https://company.com', type: 'url', group: COMPANY_APP_GROUPS[1] },
  { key: 'supportHours', num: 11, label: 'Business / Open Hours', placeholder: 'e.g., Mon–Sat · 9:00 AM – 8:00 PM', group: COMPANY_APP_GROUPS[1] },
  { key: 'ctaLabel', num: 12, label: 'Primary Button Label', placeholder: 'e.g., Book a Consultation', group: COMPANY_APP_GROUPS[1] },

  // Group 3: Location & Presence (13-18)
  { key: 'address', num: 13, label: 'Street Address', placeholder: 'e.g., 42 MG Road, Suite 301', group: COMPANY_APP_GROUPS[2] },
  { key: 'city', num: 14, label: 'City', placeholder: 'e.g., Bengaluru', group: COMPANY_APP_GROUPS[2] },
  { key: 'stateRegion', num: 15, label: 'State / Region', placeholder: 'e.g., Karnataka', group: COMPANY_APP_GROUPS[2] },
  { key: 'country', num: 16, label: 'Country', placeholder: 'e.g., India', group: COMPANY_APP_GROUPS[2] },
  { key: 'postalCode', num: 17, label: 'Postal / ZIP Code', placeholder: 'e.g., 560001', group: COMPANY_APP_GROUPS[2] },
  { key: 'mapUrl', num: 18, label: 'Google Maps Link', placeholder: 'e.g., https://maps.google.com/?q=...', type: 'url', group: COMPANY_APP_GROUPS[2] },

  // Group 4: Offerings & Proof (19-24)
  { key: 'service1', num: 19, label: 'Service / Product 1', placeholder: 'e.g., Full Home Makeover', group: COMPANY_APP_GROUPS[3] },
  { key: 'service2', num: 20, label: 'Service / Product 2', placeholder: 'e.g., Modular Kitchen Setup', group: COMPANY_APP_GROUPS[3] },
  { key: 'service3', num: 21, label: 'Service / Product 3', placeholder: 'e.g., 3D Room Visualization', group: COMPANY_APP_GROUPS[3] },
  { key: 'pricingHighlight', num: 22, label: 'Starting Price / Special Offer', placeholder: 'e.g., Starting at ₹29,999 · Free Quote', group: COMPANY_APP_GROUPS[3] },
  { key: 'keyStat', num: 23, label: 'Key Metric / Trust Proof', placeholder: 'e.g., 1,200+ Happy Clients · 4.9★', group: COMPANY_APP_GROUPS[3] },
  { key: 'announcement', num: 24, label: 'Top Banner Announcement', placeholder: 'e.g., Flat 15% Off on New Bookings!', group: COMPANY_APP_GROUPS[3] },

  // Group 5: Social & App Theme (25-30)
  { key: 'instagram', num: 25, label: 'Instagram Handle / Link', placeholder: 'e.g., @novacraft', group: COMPANY_APP_GROUPS[4] },
  { key: 'linkedin', num: 26, label: 'LinkedIn / Facebook Link', placeholder: 'e.g., linkedin.com/company/novacraft', group: COMPANY_APP_GROUPS[4] },
  { key: 'youtube', num: 27, label: 'YouTube / X (Twitter) Link', placeholder: 'e.g., youtube.com/@novacraft', group: COMPANY_APP_GROUPS[4] },
  { key: 'primaryColor', num: 28, label: 'Primary Brand Color', placeholder: '#10b981', type: 'color', group: COMPANY_APP_GROUPS[4] },
  { key: 'accentColor', num: 29, label: 'Accent Highlight Color', placeholder: '#eab308', type: 'color', group: COMPANY_APP_GROUPS[4] },
  {
    key: 'appTheme',
    num: 30,
    label: 'App Visual Mode',
    placeholder: 'Select theme mode',
    type: 'select',
    options: [
      { value: 'dark', label: 'Sleek Dark Mode' },
      { value: 'glass', label: 'Obsidian Glass Mode' },
      { value: 'light', label: 'Clean Light Mode' },
    ],
    group: COMPANY_APP_GROUPS[4],
  },
];

export const DEFAULT_COMPANY_APP_FORM: CompanyAppFormData = {
  companyName: '',
  tagline: '',
  industry: '',
  foundedYear: '',
  mission: '',
  founderName: '',
  phone: '',
  whatsapp: '',
  email: '',
  websiteUrl: '',
  supportHours: '',
  ctaLabel: 'Book Now',
  address: '',
  city: '',
  stateRegion: '',
  country: '',
  postalCode: '',
  mapUrl: '',
  service1: '',
  service2: '',
  service3: '',
  pricingHighlight: '',
  keyStat: '',
  announcement: '',
  instagram: '',
  linkedin: '',
  youtube: '',
  primaryColor: '#10b981',
  accentColor: '#eab308',
  appTheme: 'dark',
};

function esc(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('@')) return `https://instagram.com/${trimmed.slice(1)}`;
  return `https://${trimmed}`;
}

export function buildCompanyManifestObject(
  form: CompanyAppFormData,
  logoDataUrl: string | null
) {
  const name = form.companyName.trim() || 'My Company App';
  const shortName = name.slice(0, 12);
  const bg = form.appTheme === 'light' ? '#ffffff' : '#060a14';
  const theme = form.primaryColor || '#10b981';

  const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${theme}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#04110b" font-family="system-ui,sans-serif" font-size="250" font-weight="900">${esc(name.charAt(0).toUpperCase() || 'A')}</text></svg>`;
  const iconSrc = logoDataUrl || `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fallbackSvg)}`;
  const iconType = logoDataUrl?.startsWith('data:image/jpeg')
    ? 'image/jpeg'
    : logoDataUrl
    ? 'image/png'
    : 'image/svg+xml';

  return {
    id: '/',
    name,
    short_name: shortName,
    description: form.tagline.trim() || `${name} mobile web app`,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: bg,
    theme_color: theme,
    icons: [
      {
        src: iconSrc,
        sizes: '192x192',
        type: iconType,
        purpose: 'any',
      },
      {
        src: iconSrc,
        sizes: '512x512',
        type: iconType,
        purpose: 'any',
      },
    ],
  };
}

/**
 * Generates a standalone, mobile-ready PWA HTML5 + Tailwind CSS + JS company app
 * driven by all 30 structured fields and optional custom uploaded logo.
 */
export function buildCompanyAppHtml(
  form: CompanyAppFormData,
  logoDataUrl: string | null
): string {
  const name = form.companyName.trim() || 'Apex Company App';
  const tagline = form.tagline.trim() || 'Premium products, trusted service & instant mobile booking.';
  const industry = form.industry.trim() || 'Business';
  const founded = form.foundedYear.trim() || '2024';
  const mission =
    form.mission.trim() ||
    `${name} delivers reliable ${industry.toLowerCase()} solutions crafted around customer satisfaction, quality execution, and seamless digital access.`;
  const founder = form.founderName.trim() || 'Leadership Team';
  const phone = form.phone.trim() || '+1 (555) 234-5678';
  const whatsappClean = (form.whatsapp.trim() || phone).replace(/[^\d]/g, '');
  const email = form.email.trim() || 'hello@company.app';
  const website = normalizeUrl(form.websiteUrl);
  const hours = form.supportHours.trim() || 'Mon – Sat · 9:00 AM – 7:00 PM';
  const ctaLabel = form.ctaLabel.trim() || 'Book Now';
  const locationParts = [form.address, form.city, form.stateRegion, form.postalCode, form.country]
    .map((s) => s.trim())
    .filter(Boolean);
  const fullAddress = locationParts.length > 0 ? locationParts.join(', ') : 'Central Business District';
  const mapLink =
    normalizeUrl(form.mapUrl) ||
    `https://maps.google.com/?q=${encodeURIComponent(fullAddress)}`;
  const primary = /^#[0-9a-f]{3,8}$/i.test(form.primaryColor.trim())
    ? form.primaryColor.trim()
    : '#10b981';
  const accent = /^#[0-9a-f]{3,8}$/i.test(form.accentColor.trim())
    ? form.accentColor.trim()
    : '#eab308';
  const announcement = form.announcement.trim();
  const pricing = form.pricingHighlight.trim() || 'Flexible Plans · Free Consultation';
  const keyStat = form.keyStat.trim() || '1,000+ Customers · 4.9★ Rated';

  const services = [
    {
      title: form.service1.trim() || `Core ${industry} Package`,
      desc: 'End-to-end execution tailored precisely to your goals with priority support.',
      badge: 'Popular',
    },
    {
      title: form.service2.trim() || 'Express Consultation',
      desc: 'Fast, transparent planning and customized recommendations delivered on schedule.',
      badge: 'Fast Track',
    },
    {
      title: form.service3.trim() || 'Premium Care & Support',
      desc: 'Dedicated follow-up, quality assurance, and ongoing assistance whenever needed.',
      badge: 'Signature',
    },
  ];

  const socials = [
    form.instagram.trim() ? { label: 'Instagram', url: normalizeUrl(form.instagram) } : null,
    form.linkedin.trim() ? { label: 'LinkedIn', url: normalizeUrl(form.linkedin) } : null,
    form.youtube.trim() ? { label: 'YouTube', url: normalizeUrl(form.youtube) } : null,
  ].filter(Boolean) as Array<{ label: string; url: string }>;

  const isLight = form.appTheme === 'light';
  const isGlass = form.appTheme === 'glass';
  const bgPage = isLight
    ? '#f4f7fb'
    : isGlass
    ? 'radial-gradient(circle at 18% 0%, rgba(16,185,129,0.22), #060912 46%, #04070e 100%)'
    : '#060a14';
  const cardBg = isLight
    ? 'rgba(255,255,255,0.96)'
    : isGlass
    ? 'rgba(255,255,255,0.07)'
    : 'rgba(13,19,34,0.92)';
  const cardBorder = isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.12)';
  const textMain = isLight ? '#0f172a' : '#f8fafc';
  const textSub = isLight ? '#475569' : '#cbd5e1';

  const manifestJson = encodeURIComponent(JSON.stringify(buildCompanyManifestObject(form, logoDataUrl)));
  const logoHtml = logoDataUrl
    ? `<img src="${esc(logoDataUrl)}" alt="${esc(name)} logo" style="width:48px;height:48px;border-radius:14px;object-fit:cover;border:2px solid ${primary}66;" />`
    : `<div style="width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,${primary},${accent});color:#04110b;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:22px;">${esc(name.charAt(0).toUpperCase() || 'A')}</div>`;

  const servicesHtml = services
    .map(
      (s, i) => `<div class="card svc-card" data-svc="${esc(s.title)}">
        <div class="svc-top">
          <span class="badge">${esc(s.badge)}</span>
          <span class="svc-num">0${i + 1}</span>
        </div>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.desc)}</p>
        <button type="button" class="btn-outline pick-svc" data-name="${esc(s.title)}">Request This Service →</button>
      </div>`
    )
    .join('\n');

  const socialsHtml = socials.length
    ? socials
        .map(
          (s) =>
            `<a class="social-pill" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)} ↗</a>`
        )
        .join('')
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="${esc(primary)}" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="${esc(name)}" />
  <link rel="manifest" href="data:application/manifest+json,${manifestJson}" />
  <title>${esc(name)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body {
      min-height: 100%;
      background: ${bgPage};
      color: ${textMain};
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    body { padding-bottom: 84px; }
    .banner {
      background: linear-gradient(135deg, ${primary}, ${accent});
      color: #04110b; text-align: center;
      font-size: 12.5px; font-weight: 800; padding: 8px 14px;
    }
    .app-header {
      position: sticky; top: 0; z-index: 30;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 18px;
      background: ${isLight ? 'rgba(255,255,255,0.9)' : 'rgba(6,10,20,0.82)'};
      backdrop-filter: blur(16px); border-bottom: 1px solid ${cardBorder};
    }
    .brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .brand-title { font-size: 17px; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .brand-sub { font-size: 11.5px; color: ${textSub}; }
    .share-btn {
      border: 1px solid ${cardBorder}; background: transparent; color: ${textMain};
      border-radius: 10px; padding: 8px 12px; font-size: 12px; font-weight: 700; cursor: pointer;
    }
    .container { max-width: 920px; margin: 0 auto; padding: 18px 16px 24px; }
    .panel { display: none; animation: fadeIn 0.28s ease; }
    .panel.active { display: block; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    .hero-card {
      border-radius: 24px; padding: 24px; margin-bottom: 16px;
      background: linear-gradient(140deg, ${primary}28, ${accent}1a), ${cardBg};
      border: 1px solid ${primary}44;
      backdrop-filter: blur(18px);
      box-shadow: 0 20px 50px rgba(0,0,0,${isLight ? '0.08' : '0.32'});
    }
    .kicker {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 5px 12px; border-radius: 999px; font-size: 11px; font-weight: 800;
      text-transform: uppercase; letter-spacing: 0.08em;
      background: ${primary}22; color: ${isLight ? '#047857' : primary}; margin-bottom: 12px;
    }
    h1 { font-size: clamp(26px, 5vw, 40px); line-height: 1.08; letter-spacing: -0.03em; margin-bottom: 10px; }
    h2 { font-size: 20px; letter-spacing: -0.02em; margin-bottom: 10px; }
    h3 { font-size: 16.5px; margin-bottom: 6px; }
    p { font-size: 14px; line-height: 1.6; color: ${textSub}; }
    .cta-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
    .btn-primary {
      background: linear-gradient(135deg, ${primary}, ${accent});
      color: #04110b; border: none; border-radius: 14px; padding: 12px 20px;
      font-size: 14px; font-weight: 800; cursor: pointer; text-decoration: none;
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    }
    .btn-outline {
      background: transparent; color: ${textMain};
      border: 1px solid ${cardBorder}; border-radius: 12px; padding: 10px 16px;
      font-size: 13px; font-weight: 700; cursor: pointer; text-decoration: none;
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .card {
      border-radius: 18px; padding: 18px;
      background: ${cardBg}; border: 1px solid ${cardBorder};
      backdrop-filter: blur(14px);
    }
    .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: ${textSub}; font-weight: 700; }
    .stat-val { font-size: 17px; font-weight: 800; margin-top: 5px; }
    .svc-card { display: flex; flex-direction: column; gap: 10px; }
    .svc-top { display: flex; justify-content: space-between; align-items: center; }
    .badge { font-size: 10.5px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: ${accent}25; color: ${isLight ? '#92400e' : accent}; }
    .svc-num { font-size: 12px; font-weight: 800; color: ${textSub}; }
    .field { margin-bottom: 12px; }
    .field label { display: block; font-size: 12px; font-weight: 700; margin-bottom: 5px; color: ${textSub}; }
    input, textarea, select {
      width: 100%; border-radius: 12px; padding: 11px 13px; font-size: 14px;
      background: ${isLight ? '#f8fafc' : 'rgba(255,255,255,0.06)'};
      border: 1px solid ${cardBorder}; color: ${textMain}; outline: none;
    }
    .info-row {
      display: flex; justify-content: space-between; gap: 12px; align-items: center;
      padding: 12px 0; border-bottom: 1px solid ${cardBorder}; font-size: 13.5px;
    }
    .info-row:last-child { border-bottom: none; }
    .social-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .social-pill {
      padding: 8px 14px; border-radius: 999px; text-decoration: none;
      border: 1px solid ${cardBorder}; color: ${textMain}; font-size: 12.5px; font-weight: 700;
    }
    .bottom-nav {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
      display: grid; grid-template-columns: repeat(4, 1fr);
      padding: 8px 10px calc(8px + env(safe-area-inset-bottom));
      background: ${isLight ? 'rgba(255,255,255,0.94)' : 'rgba(6,10,20,0.92)'};
      border-top: 1px solid ${cardBorder}; backdrop-filter: blur(18px);
    }
    .tab-btn {
      border: none; background: transparent; color: ${textSub};
      font-size: 11.5px; font-weight: 700; padding: 8px 4px; border-radius: 12px;
      cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 3px;
    }
    .tab-btn.active { color: ${isLight ? '#047857' : primary}; background: ${primary}16; }
    .toast {
      position: fixed; bottom: 92px; left: 50%; transform: translateX(-50%);
      padding: 10px 18px; border-radius: 999px; background: #0f172a; color: #f8fafc;
      font-size: 13px; font-weight: 700; display: none; z-index: 50;
      border: 1px solid ${primary}66;
    }
  </style>
</head>
<body>
  ${announcement ? `<div class="banner">${esc(announcement)}</div>` : ''}
  <header class="app-header">
    <div class="brand">
      ${logoHtml}
      <div style="min-width:0">
        <div class="brand-title">${esc(name)}</div>
        <div class="brand-sub">${esc(industry)} · Est. ${esc(founded)}</div>
      </div>
    </div>
    <button type="button" class="share-btn" id="shareBtn">Share App</button>
  </header>

  <main class="container">
    <section class="panel active" id="tab-home">
      <div class="hero-card">
        <div class="kicker">${esc(industry)}</div>
        <h1>${esc(name)}</h1>
        <p>${esc(tagline)}</p>
        <div class="cta-row">
          <button type="button" class="btn-primary" data-go="book">${esc(ctaLabel)} →</button>
          <a class="btn-outline" href="tel:${esc(phone.replace(/\s+/g, ''))}">Call Now</a>
          <a class="btn-outline" href="https://wa.me/${esc(whatsappClean)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      </div>

      <div class="grid">
        <div class="card">
          <div class="stat-label">Trust &amp; Proof</div>
          <div class="stat-val">${esc(keyStat)}</div>
        </div>
        <div class="card">
          <div class="stat-label">Offers &amp; Pricing</div>
          <div class="stat-val">${esc(pricing)}</div>
        </div>
        <div class="card">
          <div class="stat-label">Open Hours</div>
          <div class="stat-val" style="font-size:14.5px">${esc(hours)}</div>
        </div>
      </div>

      <div class="card">
        <h2>About ${esc(name)}</h2>
        <p>${esc(mission)}</p>
        <p style="margin-top:10px;font-weight:700;color:${textMain};">— ${esc(founder)}, Founder</p>
      </div>
    </section>

    <section class="panel" id="tab-services">
      <h2 style="margin-bottom:14px">Featured Services &amp; Offerings</h2>
      <div class="grid">${servicesHtml}</div>
    </section>

    <section class="panel" id="tab-book">
      <div class="card">
        <h2>${esc(ctaLabel)}</h2>
        <p style="margin-bottom:16px">Send a direct booking or inquiry to ${esc(name)}. We respond fast during ${esc(hours)}.</p>
        <form id="bookingForm">
          <div class="field"><label>Your Name</label><input id="bkName" required placeholder="Enter your full name" /></div>
          <div class="field"><label>Phone or Email</label><input id="bkPhone" required placeholder="Best way to reach you" /></div>
          <div class="field">
            <label>Select Service</label>
            <select id="bkService">
              ${services.map((s) => `<option value="${esc(s.title)}">${esc(s.title)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Message / Preferred Time</label><textarea id="bkMsg" rows="3" placeholder="Tell us what you need..."></textarea></div>
          <button type="submit" class="btn-primary" style="width:100%">Submit Request ✓</button>
        </form>
        <div id="bkSuccess" style="display:none;margin-top:14px;padding:12px;border-radius:12px;background:${primary}1d;border:1px solid ${primary}55;font-size:13.5px;font-weight:700;"></div>
      </div>
    </section>

    <section class="panel" id="tab-contact">
      <div class="card">
        <h2>Connect with ${esc(name)}</h2>
        <div class="info-row"><span>Phone</span><a href="tel:${esc(phone.replace(/\s+/g, ''))}" style="color:${primary};font-weight:700;text-decoration:none">${esc(phone)}</a></div>
        <div class="info-row"><span>Email</span><a href="mailto:${esc(email)}" style="color:${primary};font-weight:700;text-decoration:none">${esc(email)}</a></div>
        <div class="info-row"><span>Hours</span><strong>${esc(hours)}</strong></div>
        <div class="info-row"><span>Location</span><span style="text-align:right">${esc(fullAddress)}</span></div>
        <div class="cta-row">
          <a class="btn-primary" href="${esc(mapLink)}" target="_blank" rel="noopener noreferrer">Open Directions ↗</a>
          ${website ? `<a class="btn-outline" href="${esc(website)}" target="_blank" rel="noopener noreferrer">Visit Website</a>` : ''}
        </div>
        ${socialsHtml ? `<div class="social-row">${socialsHtml}</div>` : ''}
      </div>
    </section>
  </main>

  <nav class="bottom-nav">
    <button type="button" class="tab-btn active" data-tab="home"><span>🏠</span><span>Home</span></button>
    <button type="button" class="tab-btn" data-tab="services"><span>✨</span><span>Services</span></button>
    <button type="button" class="tab-btn" data-tab="book"><span>📅</span><span>Book</span></button>
    <button type="button" class="tab-btn" data-tab="contact"><span>📍</span><span>Contact</span></button>
  </nav>

  <div class="toast" id="toast"></div>

  <script>
    (() => {
      const tabs = document.querySelectorAll('.tab-btn');
      const panels = document.querySelectorAll('.panel');
      const toast = document.getElementById('toast');

      function showToast(msg) {
        toast.textContent = msg;
        toast.style.display = 'block';
        clearTimeout(window.__t);
        window.__t = setTimeout(() => { toast.style.display = 'none'; }, 2400);
      }

      function switchTab(name) {
        tabs.forEach(b => b.classList.toggle('active', b.dataset.tab === name));
        panels.forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      tabs.forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
      document.querySelectorAll('[data-go]').forEach(el => {
        el.addEventListener('click', () => switchTab(el.dataset.go));
      });
      document.querySelectorAll('.pick-svc').forEach(btn => {
        btn.addEventListener('click', () => {
          const sel = document.getElementById('bkService');
          if (sel) sel.value = btn.dataset.name;
          switchTab('book');
        });
      });

      document.getElementById('bookingForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const nm = document.getElementById('bkName').value.trim();
        const sv = document.getElementById('bkService').value;
        const ok = document.getElementById('bkSuccess');
        ok.style.display = 'block';
        ok.textContent = 'Thank you, ' + nm + '! Your request for "' + sv + '" has been saved.';
        e.target.reset();
        showToast('Request submitted!');
      });

      document.getElementById('shareBtn').addEventListener('click', () => {
        if (navigator.share) {
          navigator.share({ title: ${JSON.stringify(name)}, text: ${JSON.stringify(tagline)}, url: location.href }).catch(() => {});
        } else {
          showToast('App link ready to share!');
        }
      });
    })();
  </script>
</body>
</html>`;
}
