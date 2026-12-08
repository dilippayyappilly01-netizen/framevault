const { getComponentCliSlug, buildCliCommands } = require('./cliRegistry');
const { MCP_PAGES, GUIDE_PAGES } = require('./mcpGuidesPages');

const DEFAULT_CANONICAL_ORIGIN = 'https://framevault.cloud';

const SECTION_ALIASES = new Map([
  ['carousel', 'carasols'],
  ['carousels', 'carasols'],
  ['carasol', 'carasols'],
  ['orb', 'orbs'],
  ['asset', 'assets'],
  ['cube', 'cubes'],
  ['background', 'backgrounds'],
  ['button', 'buttons']
]);

const FRAMEWORK_HUBS = [
  {
    slug: 'react',
    label: 'React & Next.js',
    title: 'React & Next.js Interactive UI & 3D Components | FrameVault Cloud',
    h1: 'Interactive UI, WebGL & 3D Components for React & Next.js',
    description: 'Browse 240+ typed React TSX components from FrameVault Cloud. Install WebGL shaders, animated backgrounds, 3D orbs, carousels, and interactive buttons into Next.js and Vite via shadcn CLI or MCP.',
    useCase: 'Every FrameVault Cloud component exports clean, self-contained TypeScript (.tsx) with zero heavy WebGL framework lock-in, ready for Next.js App Router, Vite, and Remix.',
    filterFn: () => true,
    initialRoute: { type: 'home' },
    theme: 'react'
  },
  {
    slug: 'tailwind',
    label: 'Tailwind CSS',
    title: 'Tailwind CSS Animated UI, Shader & 3D Components | FrameVault Cloud',
    h1: 'Tailwind CSS Compatible Interactive UI & Shader Components',
    description: 'Drop FrameVault Cloud interactive backgrounds, glowing orbs, 3D carousels, and animated buttons directly into Tailwind CSS containers with one shadcn CLI command or Cursor MCP.',
    useCase: 'Designed to mount cleanly inside responsive Tailwind CSS wrappers (relative, overflow-hidden, rounded-2xl) with full dark/light contrast control and zero CSS collisions.',
    filterFn: () => true,
    initialRoute: { type: 'home' },
    theme: 'tailwind'
  },
  {
    slug: 'webgl',
    label: 'WebGL 3D Shaders',
    title: 'WebGL 3D & GLSL Shader Components for React & Tailwind | FrameVault Cloud',
    h1: 'WebGL 3D & GLSL Shader UI Components for Modern Web Apps',
    description: 'GPU-accelerated WebGL2 and GLSL fragment shader components for React, Next.js, and Tailwind CSS. Customize 50+ live uniforms in FrameVault Cloud Studio and export clean TSX.',
    useCase: 'Hardware-accelerated shaders with automatic devicePixelRatio capping and off-screen pause so landing pages stay smooth at 60fps without Three.js bundle bloat.',
    filterFn: c => c.engine === 'WEBGL 3D',
    initialRoute: { type: 'home' },
    theme: 'backgrounds'
  },
  {
    slug: 'canvas',
    label: 'Canvas 2D Physics',
    title: 'HTML5 Canvas 2D Physics & Particle UI Components | FrameVault Cloud',
    h1: 'HTML5 Canvas 2D Physics, Particles & Interactive UI Components',
    description: 'Lightweight Canvas 2D physics, particle fields, and fluid motion components for React and Tailwind CSS. Customize parameters live and install with npx shadcn or MCP.',
    useCase: 'Ultra-fast 2D canvas effects that work across every mobile and desktop browser with minimal GPU overhead and smooth pointer/touch interaction.',
    filterFn: c => c.engine === 'CANVAS 2D',
    initialRoute: { type: 'home' },
    theme: 'assets'
  },
  {
    slug: 'dom-3d',
    label: 'DOM 3D & CSS',
    title: 'CSS & DOM 3D Interactive UI Components for React | FrameVault Cloud',
    h1: 'CSS & DOM 3D Interactive UI Components & Carousels',
    description: 'Pure DOM 3D perspective components, interactive cards, cubes, and carousels built for React, Next.js, and Tailwind CSS with semantic markup and crisp typography.',
    useCase: 'CSS 3D transforms with accessible DOM elements, crisp text rendering, and zero WebGL context usage.',
    filterFn: c => c.engine === 'DOM 3D',
    initialRoute: { type: 'home' },
    theme: 'cubes'
  },
  {
    slug: 'hero-sections',
    label: 'Hero Sections',
    title: 'Interactive Hero Section Backgrounds & 3D Orbs for React & Tailwind | FrameVault Cloud',
    h1: 'Interactive Hero Section Backgrounds, 3D Orbs & Focal Visuals',
    description: 'Upgrade SaaS and AI product hero sections with customizable WebGL orbs, atmospheric shader backgrounds, and interactive 3D visuals built for React, Next.js, and Tailwind CSS.',
    useCase: 'Pair a subtle dark shader background at z-0 with an interactive 3D orb or focal asset to turn static SaaS hero sections into memorable interactive experiences.',
    filterFn: c => c.section === 'orbs' || c.section === 'backgrounds' || c.section === 'assets',
    initialRoute: { type: 'category', section: 'orbs' },
    theme: 'orbs'
  },
  {
    slug: 'interactive-buttons',
    label: 'Interactive Buttons',
    title: 'Animated & Shader CTA Buttons for React & Tailwind | FrameVault Cloud',
    h1: 'Animated & Interactive CTA Buttons for React & Tailwind CSS',
    description: 'High-converting animated buttons, shader hover effects, and tactile micro-interaction CTAs for React, Next.js, and Tailwind CSS. Install in seconds via shadcn CLI or MCP.',
    useCase: 'Keyboard-accessible, high-contrast call-to-action buttons with GPU-accelerated hover glows and magnetic physics for hero sections and pricing tables.',
    filterFn: c => c.section === 'buttons',
    initialRoute: { type: 'category', section: 'buttons' },
    theme: 'buttons'
  },
  {
    slug: '3d-carousels',
    label: '3D Carousels',
    title: '3D Carousels & Interactive Media Galleries for React | FrameVault Cloud',
    h1: 'Interactive 3D Carousels & Product Showcases for React & Tailwind',
    description: 'Customizable 3D perspective carousels, coverflow galleries, and drag-to-spin showcases for React, Next.js, and Tailwind CSS. Export TSX, HTML, or install via CLI.',
    useCase: 'Ideal for product showcases, portfolio galleries, and SaaS feature walkthroughs with smooth drag physics, momentum, and responsive touch support.',
    filterFn: c => c.section === 'carasols',
    initialRoute: { type: 'category', section: 'carasols' },
    theme: 'carasols'
  },
  {
    slug: 'animated-backgrounds',
    label: 'Animated Backgrounds',
    title: 'Animated WebGL & Canvas Shader Backgrounds for React & Tailwind | FrameVault Cloud',
    h1: 'Animated WebGL & Canvas Shader Backgrounds for React & Tailwind',
    description: '170+ customizable animated backgrounds, fluid gradients, aurora meshes, and particle shaders for React, Next.js, and Tailwind CSS via FrameVault Cloud.',
    useCase: 'Drop behind hero headers, login screens, and pricing sections with customizable speed, color palette, and automatic off-screen pause for fast Core Web Vitals.',
    filterFn: c => c.section === 'backgrounds',
    initialRoute: { type: 'category', section: 'backgrounds' },
    theme: 'backgrounds'
  }
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeInlineJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function formatSectionLabel(name) {
  const s = String(name || '').trim();
  if (!s) return 'Components';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function resolveCategorySection(rawSlug, catalog) {
  if (!rawSlug || !catalog || !Array.isArray(catalog.sections)) return null;
  let decoded = '';
  try {
    decoded = decodeURIComponent(String(rawSlug)).trim().toLowerCase();
  } catch (_) {
    return null;
  }
  if (!decoded) return null;
  const targetId = SECTION_ALIASES.get(decoded) || decoded;
  return catalog.sections.find(sec => String(sec.id || '').toLowerCase() === targetId) || null;
}

function resolveHubBySlug(rawSlug) {
  if (!rawSlug) return null;
  let decoded = '';
  try {
    decoded = decodeURIComponent(String(rawSlug)).trim().toLowerCase();
  } catch (_) {
    return null;
  }
  if (!decoded) return null;
  return FRAMEWORK_HUBS.find(h => h.slug === decoded) || null;
}

function resolveComponentBySlug(rawSlug, catalog, slugIndex) {
  if (!rawSlug || !catalog || !slugIndex) return null;
  let decoded = '';
  try {
    decoded = decodeURIComponent(String(rawSlug)).trim();
  } catch (_) {
    return null;
  }
  if (!decoded) return null;
  const comp = slugIndex.get(decoded) || slugIndex.get(decoded.toLowerCase()) || null;
  if (!comp) return null;
  return {
    comp,
    canonicalSlug: comp.slug || getComponentCliSlug(comp)
  };
}

function getRelatedComponents(comp, catalog, limit = 8) {
  const all = Array.isArray(catalog?.components) ? catalog.components : [];
  if (!comp || all.length <= 1) return [];

  const inSection = all.filter(c => c.section === comp.section);
  const posInSection = Math.max(0, inSection.findIndex(c => c.id === comp.id));

  const rotatedSection = [];
  for (let offset = 1; offset < inSection.length; offset++) {
    rotatedSection.push(inSection[(posInSection + offset) % inSection.length]);
  }

  const sameEngineInSec = rotatedSection.filter(c => c.engine === comp.engine);
  const diffEngineInSec = rotatedSection.filter(c => c.engine !== comp.engine);

  const picked = [];
  const seen = new Set([comp.id]);
  for (const candidate of [...sameEngineInSec, ...diffEngineInSec]) {
    if (picked.length >= limit) break;
    if (!seen.has(candidate.id)) {
      seen.add(candidate.id);
      picked.push(candidate);
    }
  }

  if (picked.length < limit) {
    const posInAll = Math.max(0, all.findIndex(c => c.id === comp.id));
    for (let offset = 1; offset < all.length && picked.length < limit; offset++) {
      const candidate = all[(posInAll + offset) % all.length];
      if (!seen.has(candidate.id) && candidate.engine === comp.engine) {
        seen.add(candidate.id);
        picked.push(candidate);
      }
    }
    for (let offset = 1; offset < all.length && picked.length < limit; offset++) {
      const candidate = all[(posInAll + offset) % all.length];
      if (!seen.has(candidate.id)) {
        seen.add(candidate.id);
        picked.push(candidate);
      }
    }
  }

  return picked;
}

function buildComponentContextCopy(comp, sectionLabel) {
  const title = comp.displayTitle || comp.rawTitle || comp.name;
  const engine = comp.engine || 'WEBGL 3D';
  const section = String(comp.section || '').toLowerCase();
  const useCaseBySection = {
    orbs: `${title} is an interactive ${engine} focal orb designed for SaaS hero sections, AI assistant presence indicators, and product launch headers in React and Tailwind CSS.`,
    backgrounds: `${title} is a customizable ${engine} animated background built to sit behind hero typography, pricing cards, and dark-mode landing pages without washing out text legibility.`,
    buttons: `${title} is an interactive ${engine} CTA button engineered for high-converting hero actions, checkout triggers, and tactile micro-interactions in React and Tailwind CSS.`,
    carasols: `${title} is an interactive ${engine} 3D carousel component for product showcases, media galleries, and SaaS feature tours with smooth drag and pointer physics.`,
    cubes: `${title} is an interactive ${engine} 3D cube and spatial showcase block for highlighting multi-feature architectures, brand visuals, and interactive landing page sections.`,
    assets: `${title} is a customizable ${engine} visual asset designed to drop straight into modern React, Next.js, and Tailwind CSS layouts as an interactive centerpiece.`
  };
  const sentence1 = useCaseBySection[section] || `${title} is a customizable ${engine} ${sectionLabel.toLowerCase()} component built for React, Next.js, and Tailwind CSS.`;
  const sentence2 = `Tune over ${comp.controlCount || 50} real-time motion, color, and shader controls in FrameVault Cloud Studio, then install self-contained TypeScript (.tsx) via the shadcn CLI or directly inside Cursor, Claude Code, and Windsurf using the FrameVault Cloud MCP server.`;
  return `${sentence1} ${sentence2}`;
}

function replaceHeadMeta(baseHtml, { title, description, canonicalUrl, ogType = 'website', ogImageUrl, jsonLd, initialRoute }) {
  let html = baseHtml;

  // Strip base homepage OG, Twitter, and JSON-LD blocks so SSR pages emit clean, unique tags
  html = html.replace(/^\s*<meta\s+property="og:[^"]*"\s+content="[^"]*">\s*\r?\n?/gim, '');
  html = html.replace(/^\s*<meta\s+name="twitter:[^"]*"\s+content="[^"]*">\s*\r?\n?/gim, '');
  html = html.replace(/^\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*\r?\n?/gim, '');

  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(title)}</title>`
  );

  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*">/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`
  );

  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*">/i,
    `<meta name="description" content="${escapeHtml(description)}">`
  );

  const extraHead = [
    `  <meta property="og:site_name" content="FrameVault Cloud">`,
    `  <meta property="og:type" content="${escapeHtml(ogType)}">`,
    `  <meta property="og:title" content="${escapeHtml(title)}">`,
    `  <meta property="og:description" content="${escapeHtml(description)}">`,
    `  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">`
  ];

  if (ogImageUrl) {
    extraHead.push(
      `  <meta property="og:image" content="${escapeHtml(ogImageUrl)}">`,
      `  <meta property="og:image:width" content="1200">`,
      `  <meta property="og:image:height" content="630">`
    );
  }

  extraHead.push(
    `  <meta name="twitter:card" content="summary_large_image">`,
    `  <meta name="twitter:title" content="${escapeHtml(title)}">`,
    `  <meta name="twitter:description" content="${escapeHtml(description)}">`
  );

  if (ogImageUrl) {
    extraHead.push(`  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}">`);
  }

  if (jsonLd) {
    extraHead.push(`  <script type="application/ld+json">${safeInlineJson(jsonLd)}</script>`);
  }
  if (initialRoute) {
    extraHead.push(`  <script>window.__FV_INITIAL_ROUTE__=${safeInlineJson(initialRoute)};</script>`);
  }

  html = html.replace(/<\/head>/i, `${extraHead.join('\n')}\n</head>`);
  return html;
}

function buildCategoryDirectorySectionHtml({ activeSectionId, activeHubSlug, targetCompsOverride, headingOverride, catalog }) {
  const sections = Array.isArray(catalog?.sections) ? catalog.sections : [];
  const allComps = Array.isArray(catalog?.components) ? catalog.components : [];
  const activeSec = activeSectionId ? (sections.find(s => s.id === activeSectionId) || null) : null;
  const targetComps = Array.isArray(targetCompsOverride)
    ? targetCompsOverride
    : activeSec
      ? allComps.filter(c => c.section === activeSec.id)
      : allComps.slice(0, 48);

  const headingLabel = headingOverride || (activeSec
    ? `Explore All ${formatSectionLabel(activeSec.name)} & Sibling Categories`
    : 'Explore Component Categories, Framework Hubs & Direct Pages');

  const catLinksHtml = [
    `<a href="/" class="ok-seo-cat-pill ${!activeSec && !activeHubSlug ? 'active' : ''}" data-route-sec="all">All Components <span>${allComps.length}</span></a>`,
    ...sections.map(sec => {
      const isAct = activeSec && sec.id === activeSec.id;
      return `<a href="/category/${encodeURIComponent(sec.id)}" class="ok-seo-cat-pill ${isAct ? 'active' : ''}" data-route-sec="${escapeHtml(sec.id)}">${escapeHtml(formatSectionLabel(sec.name))} <span>${sec.count}</span></a>`;
    })
  ].join('');

  const hubLinksHtml = FRAMEWORK_HUBS.map(h => {
    const isAct = activeHubSlug && h.slug === activeHubSlug;
    return `<a href="/components/${encodeURIComponent(h.slug)}" class="ok-seo-cat-pill ${isAct ? 'active' : ''}">${escapeHtml(h.label)}</a>`;
  }).join('');

  const compLinksHtml = targetComps
    .map(c => {
      const slug = c.slug || getComponentCliSlug(c);
      return `<a href="/components/${encodeURIComponent(slug)}" class="ok-seo-comp-link" data-route-comp="${escapeHtml(c.id)}"><span class="ok-seo-comp-name">${escapeHtml(c.displayTitle || c.name)}</span><span class="ok-seo-comp-meta">${escapeHtml(c.engine)}</span></a>`;
    })
    .join('');

  return `
    <section class="ok-seo-directory" id="fvSeoDirectory" aria-label="${escapeHtml(headingLabel)}">
      <div class="ok-seo-dir-head">
        <div>
          <span class="ok-hero-eyebrow">FrameVault Cloud · Direct Component &amp; Framework Index</span>
          <h2 class="ok-seo-dir-title">${escapeHtml(headingLabel)}</h2>
        </div>
        <div class="ok-seo-cat-row">${catLinksHtml}</div>
      </div>
      <div class="ok-seo-cat-row" style="margin-bottom:16px;" aria-label="Framework and Use-Case Hubs">${hubLinksHtml}</div>
      <div class="ok-seo-comp-grid">${compLinksHtml}</div>
    </section>`;
}

function renderCategoryPageHtml({ baseHtml, section, catalog, origin = DEFAULT_CANONICAL_ORIGIN }) {
  const cleanOrigin = String(origin || DEFAULT_CANONICAL_ORIGIN).replace(/\/+$/, '');
  const sectionLabel = formatSectionLabel(section.name);
  const secComps = (catalog.components || []).filter(c => c.section === section.id);
  const canonicalUrl = `${cleanOrigin}/category/${encodeURIComponent(section.id)}`;
  const ogImageUrl = `${cleanOrigin}/og/category/${encodeURIComponent(section.id)}.png`;
  const title = `${sectionLabel} Components for React & Tailwind (${secComps.length} Interactive Blocks) | FrameVault Cloud`;
  const description = `Explore ${secComps.length} customizable ${sectionLabel.toLowerCase()} components in FrameVault Cloud. Tune live WebGL shaders, Canvas physics & DOM 3D controls and install in React, Next.js, Tailwind CSS, or via MCP.`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'FrameVault Cloud', item: `${cleanOrigin}/` },
          { '@type': 'ListItem', position: 2, name: sectionLabel, item: canonicalUrl }
        ]
      },
      {
        '@type': 'CollectionPage',
        name: `${sectionLabel} Components — FrameVault Cloud`,
        description,
        url: canonicalUrl,
        image: ogImageUrl,
        numberOfItems: secComps.length
      }
    ]
  };

  let html = replaceHeadMeta(baseHtml, {
    title,
    description,
    canonicalUrl,
    ogType: 'website',
    ogImageUrl,
    jsonLd,
    initialRoute: { type: 'category', section: section.id }
  });

  html = html.replace(
    /<h1 class="ok-hero-title">[\s\S]*?<\/h1>/i,
    `<h1 class="ok-hero-title" id="fvHeroHeading">${escapeHtml(sectionLabel)} Components for React, Tailwind &amp; WebGL</h1>`
  );
  html = html.replace(
    /<p class="ok-hero-subtitle">[\s\S]*?<\/p>/i,
    `<p class="ok-hero-subtitle" id="fvHeroSubtitle">${escapeHtml(description)}</p>`
  );

  const directoryHtml = buildCategoryDirectorySectionHtml({
    activeSectionId: section.id,
    catalog
  });
  html = html.replace(
    '<div id="mainSectionsContainer" class="ok-sections-stack"></div>',
    `<div id="mainSectionsContainer" class="ok-sections-stack"></div>\n${directoryHtml}`
  );

  return html;
}

function renderHubPageHtml({ baseHtml, hub, catalog, origin = DEFAULT_CANONICAL_ORIGIN }) {
  const cleanOrigin = String(origin || DEFAULT_CANONICAL_ORIGIN).replace(/\/+$/, '');
  const allComps = Array.isArray(catalog?.components) ? catalog.components : [];
  const matchedComps = allComps.filter(hub.filterFn);
  const canonicalUrl = `${cleanOrigin}/components/${encodeURIComponent(hub.slug)}`;
  const ogImageUrl = `${cleanOrigin}/og/hub/${encodeURIComponent(hub.slug)}.png`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'FrameVault Cloud', item: `${cleanOrigin}/` },
          { '@type': 'ListItem', position: 2, name: hub.label, item: canonicalUrl }
        ]
      },
      {
        '@type': 'CollectionPage',
        name: hub.h1,
        description: hub.description,
        url: canonicalUrl,
        image: ogImageUrl,
        numberOfItems: matchedComps.length
      }
    ]
  };

  let html = replaceHeadMeta(baseHtml, {
    title: hub.title,
    description: hub.description,
    canonicalUrl,
    ogType: 'website',
    ogImageUrl,
    jsonLd,
    initialRoute: hub.initialRoute
  });

  html = html.replace(
    /<h1 class="ok-hero-title">[\s\S]*?<\/h1>/i,
    `<h1 class="ok-hero-title" id="fvHeroHeading">${escapeHtml(hub.h1)}</h1>`
  );
  html = html.replace(
    /<p class="ok-hero-subtitle">[\s\S]*?<\/p>/i,
    `<p class="ok-hero-subtitle" id="fvHeroSubtitle">${escapeHtml(hub.description)}</p>`
  );

  const hubSummaryHtml = `
    <section class="ok-comp-spotlight" id="fvHubSummary" aria-label="${escapeHtml(hub.label)} Overview">
      <nav class="ok-comp-breadcrumbs" aria-label="Breadcrumb">
        <a href="/" data-route-sec="all">FrameVault Cloud</a>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(hub.label)} (${matchedComps.length} components)</span>
      </nav>
      <div class="ok-comp-spotlight-main">
        <div class="ok-comp-spotlight-info">
          <div class="ok-comp-spotlight-badges">
            <span class="ok-pill-pro">${matchedComps.length} Components</span>
            <span class="ok-comp-meta-pill">React TSX · Tailwind CSS · shadcn CLI</span>
            <span class="ok-comp-meta-pill">Cursor · Claude Code · Windsurf MCP</span>
          </div>
          <p class="ok-comp-spotlight-desc">${escapeHtml(hub.useCase)}</p>
        </div>
        <div class="ok-comp-spotlight-actions">
          <a href="/mcp" class="ok-cta-blue" style="text-decoration:none;">Connect MCP Server</a>
          <a href="/guides" class="ok-btn-secondary" style="text-decoration:none;">AI Workflow Guides</a>
        </div>
      </div>
    </section>`;

  const directoryHtml = buildCategoryDirectorySectionHtml({
    activeHubSlug: hub.slug,
    targetCompsOverride: matchedComps.slice(0, 80),
    headingOverride: `${hub.label} Components (${matchedComps.length}) — FrameVault Cloud`,
    catalog
  });

  html = html.replace(
    '<div id="mainSectionsContainer" class="ok-sections-stack"></div>',
    `${hubSummaryHtml}\n    <div id="mainSectionsContainer" class="ok-sections-stack"></div>\n${directoryHtml}`
  );

  return html;
}

function renderComponentPageHtml({ baseHtml, comp, canonicalSlug, catalog, origin = DEFAULT_CANONICAL_ORIGIN }) {
  const cleanOrigin = String(origin || DEFAULT_CANONICAL_ORIGIN).replace(/\/+$/, '');
  const slug = canonicalSlug || comp.slug || getComponentCliSlug(comp);
  const sections = Array.isArray(catalog?.sections) ? catalog.sections : [];
  const allComps = Array.isArray(catalog?.components) ? catalog.components : [];
  const sectionObj = sections.find(s => s.id === comp.section) || { id: comp.section, name: comp.section, count: 0 };
  const sectionLabel = formatSectionLabel(sectionObj.name);
  const secComps = allComps.filter(c => c.section === comp.section);
  const controlCount = comp.controlCount || 50;

  const idxInAll = Math.max(0, allComps.findIndex(c => c.id === comp.id));
  const prevComp = allComps[(idxInAll - 1 + allComps.length) % allComps.length] || comp;
  const nextComp = allComps[(idxInAll + 1) % allComps.length] || comp;
  const prevSlug = prevComp.slug || getComponentCliSlug(prevComp);
  const nextSlug = nextComp.slug || getComponentCliSlug(nextComp);
  const relatedComps = getRelatedComponents(comp, catalog, 8);

  const canonicalUrl = `${cleanOrigin}/components/${encodeURIComponent(slug)}`;
  const categoryUrl = `${cleanOrigin}/category/${encodeURIComponent(comp.section)}`;
  const ogImageUrl = `${cleanOrigin}/og/components/${encodeURIComponent(slug)}.png`;
  const registryUrl = `${cleanOrigin}/r/${encodeURIComponent(slug)}.json`;
  const cliCmds = buildCliCommands(registryUrl);

  const displayTitle = comp.displayTitle || comp.rawTitle || comp.name;
  const title = `${displayTitle} Component for React & Tailwind | FrameVault Cloud`;
  const description = `Customize and install ${displayTitle}, an interactive ${comp.engine} ${sectionLabel.toLowerCase()} component for React, Next.js, and Tailwind CSS with ${controlCount}+ live parameters, shadcn CLI, and FrameVault Cloud MCP.`;
  const contextCopy = buildComponentContextCopy(comp, sectionLabel);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'FrameVault Cloud', item: `${cleanOrigin}/` },
          { '@type': 'ListItem', position: 2, name: sectionLabel, item: categoryUrl },
          { '@type': 'ListItem', position: 3, name: displayTitle, item: canonicalUrl }
        ]
      },
      {
        '@type': 'SoftwareSourceCode',
        name: `${displayTitle} Component`,
        description,
        url: canonicalUrl,
        image: ogImageUrl,
        programmingLanguage: ['TypeScript', 'React', 'HTML', 'CSS', 'GLSL'],
        runtimePlatform: `${comp.engine}, React 18+, Next.js, Tailwind CSS`,
        author: { '@type': 'Organization', name: 'FrameVault Cloud', url: `${cleanOrigin}/` }
      }
    ]
  };

  let html = replaceHeadMeta(baseHtml, {
    title,
    description,
    canonicalUrl,
    ogType: 'article',
    ogImageUrl,
    jsonLd,
    initialRoute: {
      type: 'component',
      compId: comp.id,
      slug,
      section: comp.section
    }
  });

  // Demote generic hero h1 to a p so the component spotlight holds the single page <h1>
  html = html.replace(
    /<h1 class="ok-hero-title">([\s\S]*?)<\/h1>/i,
    '<p class="ok-hero-title" id="fvHeroHeading">$1</p>'
  );

  const relatedHtml = relatedComps
    .map(rel => {
      const relSlug = rel.slug || getComponentCliSlug(rel);
      return `<a href="/components/${encodeURIComponent(relSlug)}" class="ok-related-chip" data-route-comp="${escapeHtml(rel.id)}"><span class="ok-related-chip-title">${escapeHtml(rel.displayTitle || rel.name)}</span><span class="ok-related-chip-meta">${escapeHtml(formatSectionLabel(rel.section))} · ${escapeHtml(rel.engine)}</span></a>`;
    })
    .join('');

  const spotlightHtml = `
    <section class="ok-comp-spotlight" id="fvComponentSpotlight" aria-label="Selected Component Details">
      <nav class="ok-comp-breadcrumbs" aria-label="Breadcrumb">
        <a href="/" data-route-sec="all">FrameVault Cloud</a>
        <span aria-hidden="true">/</span>
        <a href="/category/${encodeURIComponent(comp.section)}" data-route-sec="${escapeHtml(comp.section)}">${escapeHtml(sectionLabel)}</a>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(comp.name)}</span>
      </nav>
      <div class="ok-comp-spotlight-main">
        <div class="ok-comp-spotlight-info">
          <div class="ok-comp-spotlight-badges">
            <span class="ok-pill-pro">${escapeHtml(comp.engine)}</span>
            <span class="ok-comp-meta-pill">${controlCount} live parameters</span>
            <span class="ok-comp-meta-pill">React TSX · Tailwind CSS · shadcn CLI · MCP</span>
          </div>
          <h1 class="ok-comp-spotlight-title">${escapeHtml(displayTitle)} — ${escapeHtml(sectionLabel)} Component for React &amp; Tailwind</h1>
          <p class="ok-comp-spotlight-desc">${escapeHtml(contextCopy)}</p>
        </div>
        <div class="ok-comp-spotlight-actions">
          <button type="button" class="ok-cta-blue" data-route-comp="${escapeHtml(comp.id)}">Open Parametric Studio</button>
          <a href="/components/${encodeURIComponent(prevSlug)}" class="ok-btn-secondary" data-route-comp="${escapeHtml(prevComp.id)}">&lsaquo; Prev: ${escapeHtml(prevComp.name)}</a>
          <a href="/components/${encodeURIComponent(nextSlug)}" class="ok-btn-secondary" data-route-comp="${escapeHtml(nextComp.id)}">Next: ${escapeHtml(nextComp.name)} &rsaquo;</a>
          <a href="/category/${encodeURIComponent(comp.section)}" class="ok-btn-secondary" data-route-sec="${escapeHtml(comp.section)}">All ${escapeHtml(sectionLabel)} (${secComps.length})</a>
        </div>
      </div>

      <div class="fv-seo-spec-grid" aria-label="Installation, Dependencies and Accessibility">
        <div class="fv-seo-spec-card">
          <div class="fv-seo-spec-label">Install via shadcn CLI or MCP</div>
          <pre class="fv-seo-spec-code"><code>${escapeHtml(cliCmds.npm)}</code></pre>
          <p class="fv-seo-spec-note">Also supports <code>pnpm dlx</code>, <code>bunx</code>, or direct installation via the <a href="/mcp">FrameVault Cloud MCP Server</a> in <a href="/mcp/cursor">Cursor</a> &amp; <a href="/mcp/claude-code">Claude Code</a>.</p>
        </div>
        <div class="fv-seo-spec-card">
          <div class="fv-seo-spec-label">Dependencies &amp; Stack</div>
          <ul class="fv-seo-spec-list">
            <li><strong>Zero heavy runtime wrappers</strong> — self-contained React 18/19 <code>.tsx</code></li>
            <li><strong>Tailwind CSS compatible</strong> — drops into responsive containers</li>
            <li><strong>Renderer:</strong> ${escapeHtml(comp.engine)} with DPR capping &amp; ${controlCount}+ controls</li>
          </ul>
        </div>
        <div class="fv-seo-spec-card">
          <div class="fv-seo-spec-label">Accessibility &amp; Performance</div>
          <ul class="fv-seo-spec-list">
            <li>Respects <code>prefers-reduced-motion</code> and safe pointer/touch input</li>
            <li>Off-screen <code>IntersectionObserver</code> pause protects battery &amp; FPS</li>
            <li>Lazy-loaded preview preserves fast Largest Contentful Paint (LCP)</li>
          </ul>
        </div>
      </div>

      <div class="ok-comp-related-wrap">
        <div class="ok-comp-related-label">Related ${escapeHtml(sectionLabel)} &amp; ${escapeHtml(comp.engine)} Components</div>
        <div class="ok-comp-related-grid">${relatedHtml}</div>
      </div>
    </section>`;

  const directoryHtml = buildCategoryDirectorySectionHtml({
    activeSectionId: comp.section,
    catalog
  });

  html = html.replace(
    '<div id="mainSectionsContainer" class="ok-sections-stack"></div>',
    `${spotlightHtml}\n    <div id="mainSectionsContainer" class="ok-sections-stack"></div>\n${directoryHtml}`
  );

  return html;
}

function buildDynamicSitemapXml({ baseXml, catalog, origin = DEFAULT_CANONICAL_ORIGIN, lastmod }) {
  const cleanOrigin = String(origin || DEFAULT_CANONICAL_ORIGIN).replace(/\/+$/, '');
  const effectiveLastmod = lastmod || new Date().toISOString().slice(0, 10);
  const existingLocs = new Set();
  const locRegex = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let m;
  while ((m = locRegex.exec(baseXml)) !== null) {
    existingLocs.add(m[1]);
  }

  const additions = [];
  function addUrl(urlPath, changefreq, priority) {
    const loc = `${cleanOrigin}${urlPath}`;
    if (existingLocs.has(loc)) return;
    existingLocs.add(loc);
    additions.push(
      `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n    <lastmod>${escapeHtml(effectiveLastmod)}</lastmod>\n    <changefreq>${escapeHtml(changefreq)}</changefreq>\n    <priority>${escapeHtml(priority)}</priority>\n  </url>`
    );
  }

  // Dedicated MCP documentation pages
  for (const mcpPage of MCP_PAGES) {
    addUrl(mcpPage.path, 'weekly', mcpPage.path === '/mcp' ? '0.92' : '0.88');
  }

  // AI prompt & workflow guides
  addUrl('/guides', 'weekly', '0.88');
  for (const guide of GUIDE_PAGES) {
    addUrl(guide.path, 'monthly', '0.84');
  }

  // Framework & use-case hub pages
  for (const hub of FRAMEWORK_HUBS) {
    addUrl(`/components/${encodeURIComponent(hub.slug)}`, 'weekly', '0.88');
  }

  // Category section pages
  for (const sec of catalog?.sections || []) {
    addUrl(`/category/${encodeURIComponent(sec.id)}`, 'weekly', '0.85');
  }

  // Every individual component page (updates automatically as new components are added)
  for (const comp of catalog?.components || []) {
    const slug = comp.slug || getComponentCliSlug(comp);
    addUrl(`/components/${encodeURIComponent(slug)}`, 'monthly', '0.75');
  }

  if (additions.length === 0) return baseXml;
  return baseXml.replace(/<\/urlset>\s*$/i, `${additions.join('\n')}\n</urlset>\n`);
}

module.exports = {
  DEFAULT_CANONICAL_ORIGIN,
  FRAMEWORK_HUBS,
  resolveCategorySection,
  resolveHubBySlug,
  resolveComponentBySlug,
  getRelatedComponents,
  renderCategoryPageHtml,
  renderHubPageHtml,
  renderComponentPageHtml,
  buildDynamicSitemapXml
};
