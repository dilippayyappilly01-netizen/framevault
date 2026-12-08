const DEFAULT_CANONICAL_ORIGIN = 'https://framevault.cloud';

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

const MCP_PAGES = [
  {
    slug: 'index',
    path: '/mcp',
    ogSlug: 'mcp-overview',
    badge: 'UI Component MCP Server',
    title: 'FrameVault Cloud UI Component MCP Server — Cursor, Claude Code & Windsurf',
    h1: 'The UI Component MCP Server for React, Tailwind & AI Coding Agents',
    description: 'Connect FrameVault Cloud via Model Context Protocol (MCP) to search, customize, and install 240+ React, Tailwind CSS, WebGL 3D, and Canvas UI components directly inside Cursor, Claude Code, and Windsurf.',
    lead: 'Give your AI coding agent direct, structured access to the FrameVault Cloud UI component registry. Instead of hallucinating broken shaders or generic div layouts, your editor queries real, production-tested React TSX & Tailwind components over Streamable HTTP MCP.',
    editorName: 'All MCP Clients',
    configFile: '.mcp.json / .cursor/mcp.json',
    configSnippet: `{
  "mcpServers": {
    "framevault-cloud": {
      "url": "https://framevault.cloud/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_FRAMEVAULT_KEY"
      }
    }
  }
}`,
    steps: [
      {
        title: '1. Copy the Remote Streamable HTTP MCP URL',
        body: 'FrameVault Cloud hosts a zero-install Remote MCP endpoint at https://framevault.cloud/api/mcp. No local npm build or Docker container is required.'
      },
      {
        title: '2. Add your FrameVault Cloud key to your AI editor config',
        body: 'Paste the JSON block into Cursor (.cursor/mcp.json), Claude Code (.mcp.json), Windsurf (mcp_config.json), or Antigravity MCP settings.'
      },
      {
        title: '3. Prompt your agent to search and install UI blocks',
        body: 'Ask your agent to call list_components, search_components, or get_component_code and drop the typed React TSX component straight into components/framevault/.'
      }
    ],
    prompts: [
      'Use the framevault-cloud MCP server to find an animated WebGL hero background for a dark SaaS landing page, customize its palette to indigo/cyan, and install it as a React Tailwind component.',
      'Query framevault-cloud MCP for 3 interactive shader buttons and wire the primary CTA into app/page.tsx with responsive Tailwind classes.',
      'Fetch an interactive 3D orb component from FrameVault Cloud MCP, place it in the right column of our hero section, and add prefers-reduced-motion fallback.'
    ],
    toolsList: [
      { name: 'list_components', desc: 'Browse all 240+ FrameVault Cloud components by category (orbs, backgrounds, buttons, carasols, cubes, assets) and engine.' },
      { name: 'search_components', desc: 'Semantic keyword search across WebGL 3D, Canvas 2D, and DOM 3D UI blocks.' },
      { name: 'get_component_code', desc: 'Fetch clean, self-contained React TSX or standalone HTML with customized speed, color, and effect parameters baked in.' },
      { name: 'get_install_command', desc: 'Return a ready-to-run npx shadcn@latest add command for instant Tailwind + Next.js integration.' }
    ]
  },
  {
    slug: 'cursor',
    path: '/mcp/cursor',
    ogSlug: 'mcp-cursor',
    badge: 'Cursor MCP Integration',
    title: 'Cursor Tailwind & React UI Component MCP Integration | FrameVault Cloud',
    h1: 'Install React & Tailwind UI Components in Cursor via MCP',
    description: 'Step-by-step guide to connecting the FrameVault Cloud MCP server to Cursor IDE for instant Tailwind CSS, React TSX, and WebGL 3D component generation.',
    lead: 'Configure .cursor/mcp.json in 30 seconds so Cursor Composer & Agent mode can search the FrameVault Cloud UI registry, inspect live parameters, and write production-ready React + Tailwind components directly into your project.',
    editorName: 'Cursor IDE',
    configFile: '.cursor/mcp.json',
    configSnippet: `{
  "mcpServers": {
    "framevault-cloud": {
      "url": "https://framevault.cloud/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_FRAMEVAULT_KEY"
      }
    }
  }
}`,
    steps: [
      {
        title: '1. Create .cursor/mcp.json in your repository root',
        body: 'Add the framevault-cloud Streamable HTTP server entry above. Cursor automatically discovers project-scoped MCP servers.'
      },
      {
        title: '2. Enable FrameVault Cloud in Cursor Settings -> MCP',
        body: 'Verify the green indicator next to framevault-cloud so Cursor Agent can invoke list_components and get_component_code.'
      },
      {
        title: '3. Add a .cursor/rules/framevault.mdc hint (optional)',
        body: 'Tell Cursor to prefer FrameVault Cloud MCP components whenever you ask for hero backgrounds, interactive orbs, 3D carousels, or animated buttons.'
      }
    ],
    prompts: [
      'Using framevault-cloud MCP, search for a subtle dark mesh background and install it into components/framevault/HeroBg.tsx, then wrap my Tailwind hero section over it.',
      'Pick a high-contrast interactive button from FrameVault Cloud MCP and replace the primary CTA in components/PricingCard.tsx.',
      'Build a full SaaS landing page in Next.js + Tailwind using a FrameVault Cloud WebGL orb in the hero and a 3D carousel in the showcase section.'
    ],
    toolsList: [
      { name: 'Cursor Agent + MCP', desc: 'Zero copy-paste: Cursor pulls exact React TSX source and writes files directly into components/framevault/.' },
      { name: 'Tailwind CSS Ready', desc: 'Every FrameVault Cloud component mounts cleanly inside Tailwind responsive containers (relative, overflow-hidden, rounded-2xl).' },
      { name: 'shadcn CLI Fallback', desc: 'Prefer terminal installs? Run npx shadcn@latest add https://framevault.cloud/r/<slug>.json right in Cursor Terminal.' }
    ]
  },
  {
    slug: 'claude-code',
    path: '/mcp/claude-code',
    ogSlug: 'mcp-claude-code',
    badge: 'Claude Code MCP Guide',
    title: 'Claude Code UI Components via MCP Server | FrameVault Cloud',
    h1: 'Build React & Tailwind UI in Claude Code with FrameVault Cloud MCP',
    description: 'Connect Claude Code CLI to the FrameVault Cloud UI component MCP server to scaffold animated WebGL, Canvas, and React Tailwind interfaces from your terminal.',
    lead: 'Register FrameVault Cloud with a single claude mcp add command so Claude Code can autonomously browse, configure, and wire interactive UI blocks into Next.js, Vite, or Astro repositories.',
    editorName: 'Claude Code',
    configFile: 'claude mcp add (or .mcp.json)',
    configSnippet: `claude mcp add --transport http framevault-cloud https://framevault.cloud/api/mcp \\
  --header "Authorization: Bearer YOUR_FRAMEVAULT_KEY"`,
    steps: [
      {
        title: '1. Register the FrameVault Cloud MCP server in Claude Code',
        body: 'Run the claude mcp add command above in your project directory, or commit a shared .mcp.json file for your team.'
      },
      {
        title: '2. Verify tools with /mcp inside Claude Code',
        body: 'Run /mcp in your Claude Code session to confirm framevault-cloud is connected and exposing component search and export tools.'
      },
      {
        title: '3. Generate complete UI sections with natural language',
        body: 'Claude Code will fetch typed .tsx files, place them in components/framevault/, and verify TypeScript compilation automatically.'
      }
    ],
    prompts: [
      'Search framevault-cloud MCP for a bioluminescent WebGL orb, install it in src/components/framevault/, and integrate it into our Hero.tsx with Tailwind layout classes.',
      'Use framevault-cloud MCP to add an animated shader background behind our pricing section while keeping text contrast AA compliant.',
      'List all interactive button components in FrameVault Cloud MCP and integrate the cleanest glass/glow button into our navbar CTA.'
    ],
    toolsList: [
      { name: 'Streamable HTTP Transport', desc: 'Native support for Claude Code --transport http with Bearer token authentication.' },
      { name: 'Typed React TSX Output', desc: 'Self-contained TypeScript components with zero third-party WebGL runtime bloat.' },
      { name: 'Automated Build Checks', desc: 'Claude Code installs the component and runs your existing typecheck/build right after.' }
    ]
  },
  {
    slug: 'windsurf',
    path: '/mcp/windsurf',
    ogSlug: 'mcp-windsurf',
    badge: 'Windsurf MCP Guide',
    title: 'Windsurf AI UI Components & MCP Registry Guide | FrameVault Cloud',
    h1: 'Connect FrameVault Cloud UI Components to Windsurf Cascade via MCP',
    description: 'Use FrameVault Cloud inside Windsurf IDE Cascade to search, customize, and embed React, Tailwind CSS, and WebGL 3D UI components automatically.',
    lead: 'Wire FrameVault Cloud into Windsurf Cascade MCP settings so every landing page, dashboard hero, and interactive CTA you generate uses real GPU-accelerated UI blocks.',
    editorName: 'Windsurf IDE',
    configFile: '~/.codeium/windsurf/mcp_config.json',
    configSnippet: `{
  "mcpServers": {
    "framevault-cloud": {
      "serverUrl": "https://framevault.cloud/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_FRAMEVAULT_KEY"
      }
    }
  }
}`,
    steps: [
      {
        title: '1. Open Windsurf MCP Configuration',
        body: 'In Windsurf, open Cascade -> Configure MCP (mcp_config.json) and add the framevault-cloud server entry.'
      },
      {
        title: '2. Refresh MCP tools in Cascade',
        body: 'Click Refresh so Windsurf loads FrameVault Cloud search, inspection, and TSX code export tools.'
      },
      {
        title: '3. Ask Cascade to compose full pages',
        body: 'Cascade can combine FrameVault Cloud backgrounds, orbs, carousels, and buttons with Tailwind CSS sections in a single multi-file edit.'
      }
    ],
    prompts: [
      'Use framevault-cloud MCP to pick a dark interactive WebGL hero background and build a complete AI startup landing page in Next.js + Tailwind.',
      'Replace our static product gallery with a 3D carousel component from FrameVault Cloud MCP and ensure lazy-loading below the fold.',
      'Fetch two matching FrameVault Cloud shader buttons via MCP and wire them into our hero primary and secondary CTAs.'
    ],
    toolsList: [
      { name: 'Cascade Multi-File Flows', desc: 'Windsurf creates the component file, imports it, and styles the surrounding Tailwind grid in one pass.' },
      { name: '50+ Parametric Controls', desc: 'Tune animation speed, glow intensity, and brand colors via MCP before saving.' },
      { name: 'Cross-Framework Support', desc: 'Works with React, Next.js App Router, Vite, Astro, and standalone HTML.' }
    ]
  }
];

const GUIDE_PAGES = [
  {
    slug: 'landing-page-cursor',
    path: '/guides/landing-page-cursor',
    ogSlug: 'guide-cursor-landing',
    badge: 'Cursor Workflow Guide',
    readTime: '4 min read',
    editor: 'Cursor',
    title: 'Build a High-Converting Landing Page in Cursor with FrameVault Cloud Components',
    h1: 'How to Generate a Full Landing Page in Cursor Using FrameVault Cloud',
    description: 'Practical step-by-step tutorial showing how to combine Cursor Agent, Tailwind CSS, and FrameVault Cloud MCP components to ship an Awwwards-grade landing page in minutes.',
    lead: 'Stop settling for flat, generic AI-generated landing pages. This workflow shows how to pair Cursor Agent with the FrameVault Cloud MCP registry to assemble a fast, interactive React & Tailwind landing page with WebGL hero visuals and micro-interaction buttons.',
    sections: [
      {
        heading: 'Step 1: Connect FrameVault Cloud MCP in Cursor',
        body: 'Add https://framevault.cloud/api/mcp to .cursor/mcp.json (see our Cursor MCP Integration guide) or use the shadcn CLI commands directly from any FrameVault Cloud component page.'
      },
      {
        heading: 'Step 2: Prompt Cursor for the Hero Architecture',
        body: 'Start by asking Cursor to search FrameVault Cloud for a dark atmospheric background and an interactive focal orb. Specify a fixed container height and Tailwind overlay typography so Largest Contentful Paint (LCP) stays fast.',
        code: `Prompt for Cursor Agent:
"Use framevault-cloud MCP to find:
1. One dark WebGL shader background (from backgrounds)
2. One glowing 3D orb (from orbs)
3. One interactive CTA button (from buttons)

Install them into components/framevault/ as React TSX components.
Then build app/page.tsx with a Tailwind CSS hero section, clear H1 typography,
social proof strip, 3-column feature bento grid, and pricing cards."`
      },
      {
        heading: 'Step 3: Lazy-Load Below-the-Fold 3D Blocks',
        body: 'Keep your Core Web Vitals green by wrapping below-the-fold WebGL or Canvas components in a lightweight IntersectionObserver or Next.js dynamic(() => import(...), { ssr: false }) boundary so the hero paints immediately.',
        code: `import dynamic from 'next/dynamic';

const ShowcaseCarousel = dynamic(
  () => import('@/components/framevault/CarasolsCarasol1'),
  { ssr: false, loading: () => <div className="h-[420px] rounded-2xl bg-slate-900/60" /> }
);`
      },
      {
        heading: 'Step 4: Tune Brand Colors & Export',
        body: 'Ask Cursor to adjust the component color props or open the component in FrameVault Cloud Studio to dial in exact hex colors, animation speed, and reduced-motion fallbacks.'
      }
    ],
    relatedHubs: ['react', 'tailwind', 'hero-sections', 'animated-backgrounds']
  },
  {
    slug: 'claude-code-ui-workflow',
    path: '/guides/claude-code-ui-workflow',
    ogSlug: 'guide-claude-code',
    badge: 'Claude Code Tutorial',
    readTime: '4 min read',
    editor: 'Claude Code',
    title: 'Generate Production React & Tailwind Pages in Claude Code with MCP | FrameVault Cloud',
    h1: 'Production React & Tailwind UI Workflow in Claude Code via MCP',
    description: 'Learn how to use Claude Code CLI and the FrameVault Cloud MCP server to scaffold interactive React components, install via shadcn CLI, and ship accessible UI blocks.',
    lead: 'Claude Code excels at multi-file refactors and end-to-end verification. When connected to FrameVault Cloud MCP, it can browse real WebGL, Canvas, and DOM 3D components and wire them directly into your Next.js or Vite app.',
    sections: [
      {
        heading: 'Step 1: Register FrameVault Cloud in Claude Code',
        body: 'Run a single terminal command to connect Claude Code to the remote FrameVault Cloud MCP server:',
        code: `claude mcp add --transport http framevault-cloud https://framevault.cloud/api/mcp \\
  --header "Authorization: Bearer YOUR_FRAMEVAULT_KEY"`
      },
      {
        heading: 'Step 2: Run a Structured UI Scaffold Prompt',
        body: 'Give Claude Code clear layout constraints, target routes, and accessibility rules alongside the FrameVault Cloud MCP tool instruction.',
        code: `Prompt for Claude Code:
"Query framevault-cloud MCP for a subtle particle or mesh background and an
interactive CTA button. Save both under src/components/framevault/, wire them
into src/app/page.tsx with Tailwind CSS, ensure keyboard focus rings and
prefers-reduced-motion support, then run npm run build to verify."`
      },
      {
        heading: 'Step 3: Install Additional Blocks via shadcn CLI',
        body: 'Every FrameVault Cloud component also exposes a standard shadcn registry URL so you can mix MCP discovery with deterministic CLI installs:',
        code: `npx shadcn@latest add https://framevault.cloud/r/orbs-orb-1.json`
      }
    ],
    relatedHubs: ['react', 'tailwind', 'interactive-buttons', 'webgl']
  },
  {
    slug: 'windsurf-3d-hero-workflow',
    path: '/guides/windsurf-3d-hero-workflow',
    ogSlug: 'guide-windsurf-hero',
    badge: 'Windsurf Cascade Guide',
    readTime: '3 min read',
    editor: 'Windsurf',
    title: 'Ship Interactive WebGL Hero Sections in Windsurf Using FrameVault Cloud',
    h1: 'Build Interactive WebGL Hero Sections in Windsurf Cascade',
    description: 'A practical Windsurf Cascade tutorial for adding GPU-accelerated WebGL orbs, animated shader backgrounds, and 3D carousels from FrameVault Cloud to React & Tailwind sites.',
    lead: 'Turn a static Windsurf project into an interactive product launch page in under five minutes using FrameVault Cloud MCP and Tailwind CSS layering.',
    sections: [
      {
        heading: 'Step 1: Enable FrameVault Cloud in Windsurf Cascade',
        body: 'Add https://framevault.cloud/api/mcp to your Windsurf mcp_config.json file and refresh tools in the Cascade panel.'
      },
      {
        heading: 'Step 2: Compose the Layered Hero in One Prompt',
        body: 'Layer a FrameVault Cloud shader background at z-0, a subtle gradient scrim for text legibility at z-10, and your Tailwind headline + CTA at z-20.',
        code: `Prompt for Windsurf Cascade:
"Fetch a dark WebGL background and a 3D orb from framevault-cloud MCP.
Create a split hero in HeroSection.tsx using Tailwind CSS:
- Left: badge, H1, subtitle, and two CTA buttons
- Right: interactive FrameVault Cloud 3D orb in an aspect-square container
- Background: subtle GPU shader canvas with pointer-events-none"`
      },
      {
        heading: 'Step 3: Verify Mobile & Performance',
        body: 'FrameVault Cloud components cap devicePixelRatio and pause rendering when scrolled out of view, keeping mobile frame rates smooth and Lighthouse LCP scores fast.'
      }
    ],
    relatedHubs: ['hero-sections', 'webgl', '3d-carousels', 'canvas']
  }
];

function resolveMcpPage(rawPath) {
  const clean = String(rawPath || '').replace(/\/+$/, '');
  if (!clean) return null;
  return MCP_PAGES.find(p => p.path === clean) || null;
}

function resolveGuidePage(rawPath) {
  const clean = String(rawPath || '').replace(/\/+$/, '');
  return GUIDE_PAGES.find(p => p.path === clean) || null;
}

function renderSharedHeader(activeNav) {
  return `
  <header class="ok-topbar">
    <div class="ok-topbar-inner">
      <div class="ok-topbar-left">
        <a href="/" class="ok-brand" title="FrameVault Cloud — UI Components &amp; MCP Registry">
          <svg class="ok-brand-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="2" y="2" width="5.5" height="5.5" rx="1.2"/>
            <rect x="9.25" y="2" width="5.5" height="5.5" rx="1.2"/>
            <rect x="9.25" y="9.25" width="5.5" height="5.5" rx="1.2" opacity="0.5"/>
            <rect x="16.5" y="9.25" width="5.5" height="5.5" rx="1.2"/>
            <rect x="2" y="16.5" width="5.5" height="5.5" rx="1.2"/>
            <rect x="16.5" y="16.5" width="5.5" height="5.5" rx="1.2"/>
          </svg>
          <span class="ok-brand-title">FrameVault Cloud</span>
          <span class="ok-brand-badge">240+</span>
        </a>
        <nav class="ok-top-links" aria-label="Primary Navigation">
          <a class="ok-top-link" href="/" style="text-decoration:none;">Library</a>
          <a class="ok-top-link" href="/components/react" style="text-decoration:none;">React &amp; Tailwind</a>
          <a class="ok-top-link ${activeNav === 'mcp' ? 'active' : ''}" href="/mcp" style="text-decoration:none;">MCP Docs</a>
          <a class="ok-top-link ${activeNav === 'guides' ? 'active' : ''}" href="/guides" style="text-decoration:none;">Guides</a>
          <a class="ok-top-link" href="/for" style="text-decoration:none;">Solutions</a>
          <a class="ok-top-link" href="/#pricingSection" style="text-decoration:none;">Pricing</a>
        </nav>
      </div>
      <div class="ok-topbar-actions">
        <a class="ok-btn-secondary" href="/" style="text-decoration:none;">Browse Components</a>
        <a class="ok-cta-blue" href="/#pricingSection" style="text-decoration:none;">Complete License · $4.99</a>
      </div>
    </div>
  </header>`;
}

function renderSharedFooter() {
  return `
  <footer class="ok-site-footer" aria-label="Site Footer" style="margin-top:64px;">
    <div class="ok-container ok-site-footer-inner">
      <div class="ok-footer-col ok-footer-brand-col">
        <a href="/" class="ok-brand" style="text-decoration:none;">
          <span class="ok-brand-title">FrameVault Cloud</span>
        </a>
        <p class="ok-footer-tagline">FrameVault Cloud (FrameVault UI) — Modern UI Component Library &amp; MCP Registry for React, Tailwind CSS, WebGL 3D, and AI coding editors.</p>
      </div>
      <div class="ok-footer-col">
        <div class="ok-footer-heading">MCP Documentation</div>
        <nav class="ok-footer-nav">
          <a href="/mcp">UI Component MCP Server</a>
          <a href="/mcp/cursor">Cursor Tailwind Integration</a>
          <a href="/mcp/claude-code">Claude Code UI Components</a>
          <a href="/mcp/windsurf">Windsurf MCP Guide</a>
        </nav>
      </div>
      <div class="ok-footer-col">
        <div class="ok-footer-heading">AI Workflow Guides</div>
        <nav class="ok-footer-nav">
          <a href="/guides">All Prompt &amp; Workflow Guides</a>
          <a href="/guides/landing-page-cursor">Landing Pages in Cursor</a>
          <a href="/guides/claude-code-ui-workflow">Claude Code UI Workflow</a>
          <a href="/guides/windsurf-3d-hero-workflow">Windsurf 3D Hero Guide</a>
        </nav>
      </div>
      <div class="ok-footer-col">
        <div class="ok-footer-heading">Component Hubs</div>
        <nav class="ok-footer-nav">
          <a href="/components/react">React &amp; Next.js UI</a>
          <a href="/components/tailwind">Tailwind CSS Components</a>
          <a href="/components/hero-sections">Hero Sections &amp; Orbs</a>
          <a href="/components/animated-backgrounds">Animated Backgrounds</a>
          <a href="/components/interactive-buttons">Interactive Buttons</a>
          <a href="/sitemap.xml">XML Sitemap</a>
        </nav>
      </div>
    </div>
  </footer>`;
}

function renderPageShell({ title, description, canonicalUrl, ogImageUrl, jsonLd, activeNav, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <script>try{if(localStorage.getItem('fv_theme')==='light'){document.documentElement.classList.remove('dark');}}catch(e){}</script>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <meta name="description" content="${escapeHtml(description)}">
  <meta property="og:site_name" content="FrameVault Cloud">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}">
  <script type="application/ld+json">${safeInlineJson(jsonLd)}</script>
  <link rel="preconnect" href="https://api.fontshare.com" crossorigin>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
  <link rel="stylesheet" href="/styles.css?v=3">
  <link rel="stylesheet" href="/landing.css">
</head>
<body class="lp-page">
  <div class="lp-ambient" aria-hidden="true"></div>
  ${renderSharedHeader(activeNav)}
  ${bodyHtml}
  ${renderSharedFooter()}
  <script>
    document.querySelectorAll('[data-copy-code]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pre = btn.closest('.fv-doc-code-box')?.querySelector('pre');
        if (!pre) return;
        navigator.clipboard?.writeText(pre.textContent || '').then(() => {
          const orig = btn.textContent;
          btn.textContent = 'Copied';
          setTimeout(() => { btn.textContent = orig; }, 1600);
        }).catch(() => {});
      });
    });
  </script>
</body>
</html>`;
}

function renderMcpPageHtml(page, origin = DEFAULT_CANONICAL_ORIGIN) {
  const cleanOrigin = String(origin || DEFAULT_CANONICAL_ORIGIN).replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}${page.path}`;
  const ogImageUrl = `${cleanOrigin}/og/mcp/${encodeURIComponent(page.ogSlug)}.png`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'FrameVault Cloud', item: `${cleanOrigin}/` },
          { '@type': 'ListItem', position: 2, name: 'MCP Documentation', item: `${cleanOrigin}/mcp` },
          ...(page.path !== '/mcp'
            ? [{ '@type': 'ListItem', position: 3, name: page.editorName, item: canonicalUrl }]
            : [])
        ]
      },
      {
        '@type': 'TechArticle',
        headline: page.h1,
        description: page.description,
        url: canonicalUrl,
        image: ogImageUrl,
        author: { '@type': 'Organization', name: 'FrameVault Cloud' },
        publisher: { '@type': 'Organization', name: 'FrameVault Cloud', url: `${cleanOrigin}/` }
      }
    ]
  };

  const navPills = MCP_PAGES.map(p =>
    `<a class="lp-seg-pill ${p.path === page.path ? 'active' : ''}" href="${p.path}">${escapeHtml(p.editorName)}</a>`
  ).join('');

  const stepsHtml = page.steps.map(s => `
    <div class="fv-doc-card">
      <h3>${escapeHtml(s.title)}</h3>
      <p>${escapeHtml(s.body)}</p>
    </div>`).join('');

  const toolsHtml = page.toolsList.map(t => `
    <div class="fv-doc-card">
      <div class="fv-doc-tool-name"><code>${escapeHtml(t.name)}</code></div>
      <p>${escapeHtml(t.desc)}</p>
    </div>`).join('');

  const promptsHtml = page.prompts.map((pr, idx) => `
    <div class="fv-doc-code-box">
      <div class="fv-doc-code-head">
        <span>Example Prompt #${idx + 1}</span>
        <button type="button" class="ok-btn-secondary fv-doc-copy-btn" data-copy-code>Copy Prompt</button>
      </div>
      <pre class="fv-doc-pre">${escapeHtml(pr)}</pre>
    </div>`).join('');

  const bodyHtml = `
  <div class="lp-seg-strip">
    <div class="lp-seg-strip-inner">
      <span class="lp-seg-strip-label">MCP Docs:</span>
      ${navPills}
      <a class="lp-seg-pill" href="/guides">Prompt &amp; Workflow Guides &rarr;</a>
    </div>
  </div>
  <main class="lp-wrap fv-doc-main">
    <section class="fv-doc-hero">
      <div class="lp-eyebrow"><span class="lp-eyebrow-dot"></span><span>${escapeHtml(page.badge)}</span></div>
      <h1 class="lp-h1">${escapeHtml(page.h1)}</h1>
      <p class="lp-lead">${escapeHtml(page.lead)}</p>
      <div class="lp-cta-row">
        <a class="lp-btn-accent" href="/">Explore 240+ UI Components &rarr;</a>
        <a class="lp-btn-ghost" href="/guides">Read Prompt &amp; Workflow Guides</a>
      </div>
    </section>

    <section class="fv-doc-section" aria-label="MCP Configuration">
      <h2 class="fv-doc-h2">Quickstart Configuration (${escapeHtml(page.configFile)})</h2>
      <div class="fv-doc-code-box">
        <div class="fv-doc-code-head">
          <span>${escapeHtml(page.configFile)}</span>
          <button type="button" class="ok-btn-secondary fv-doc-copy-btn" data-copy-code>Copy Config</button>
        </div>
        <pre class="fv-doc-pre">${escapeHtml(page.configSnippet)}</pre>
      </div>
    </section>

    <section class="fv-doc-section" aria-label="Setup Steps">
      <h2 class="fv-doc-h2">How It Works in 3 Steps</h2>
      <div class="fv-doc-grid">${stepsHtml}</div>
    </section>

    <section class="fv-doc-section" aria-label="MCP Tools and Capabilities">
      <h2 class="fv-doc-h2">Available Tools &amp; Capabilities</h2>
      <div class="fv-doc-grid">${toolsHtml}</div>
    </section>

    <section class="fv-doc-section" aria-label="Copyable AI Prompts">
      <h2 class="fv-doc-h2">Copyable Prompts for ${escapeHtml(page.editorName)}</h2>
      <div class="fv-doc-stack">${promptsHtml}</div>
    </section>

    <section class="fv-doc-section" aria-label="Explore Framework Hubs">
      <h2 class="fv-doc-h2">Browse Components Compatible with ${escapeHtml(page.editorName)}</h2>
      <div class="ok-seo-cat-row">
        <a class="ok-seo-cat-pill" href="/components/react">React &amp; Next.js UI</a>
        <a class="ok-seo-cat-pill" href="/components/tailwind">Tailwind CSS Components</a>
        <a class="ok-seo-cat-pill" href="/components/hero-sections">Hero Sections &amp; Orbs</a>
        <a class="ok-seo-cat-pill" href="/components/animated-backgrounds">Animated Backgrounds</a>
        <a class="ok-seo-cat-pill" href="/components/interactive-buttons">Interactive Buttons</a>
        <a class="ok-seo-cat-pill" href="/components/3d-carousels">3D Carousels</a>
      </div>
    </section>
  </main>`;

  return renderPageShell({
    title: page.title,
    description: page.description,
    canonicalUrl,
    ogImageUrl,
    jsonLd,
    activeNav: 'mcp',
    bodyHtml
  });
}

function renderGuidesIndexHtml(origin = DEFAULT_CANONICAL_ORIGIN) {
  const cleanOrigin = String(origin || DEFAULT_CANONICAL_ORIGIN).replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}/guides`;
  const ogImageUrl = `${cleanOrigin}/og/guides/guides-index.png`;
  const title = 'AI UI Prompt & Workflow Guides for Cursor, Claude Code & Windsurf | FrameVault Cloud';
  const description = 'Short, practical tutorials showing developers how to generate full React & Tailwind landing pages and 3D UI sections using FrameVault Cloud components inside Cursor, Claude Code, and Windsurf.';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'FrameVault Cloud', item: `${cleanOrigin}/` },
          { '@type': 'ListItem', position: 2, name: 'AI Workflow Guides', item: canonicalUrl }
        ]
      },
      {
        '@type': 'CollectionPage',
        name: title,
        description,
        url: canonicalUrl
      }
    ]
  };

  const cardsHtml = GUIDE_PAGES.map(g => `
    <a href="${g.path}" class="fv-doc-card fv-doc-card-link">
      <div class="fv-doc-card-meta"><span>${escapeHtml(g.editor)}</span> · <span>${escapeHtml(g.readTime)}</span></div>
      <h3>${escapeHtml(g.h1)}</h3>
      <p>${escapeHtml(g.description)}</p>
      <span class="fv-doc-read-more">Read tutorial &rarr;</span>
    </a>`).join('');

  const mcpCardsHtml = MCP_PAGES.map(m => `
    <a href="${m.path}" class="fv-doc-card fv-doc-card-link">
      <div class="fv-doc-card-meta"><span>MCP Docs</span> · <span>${escapeHtml(m.editorName)}</span></div>
      <h3>${escapeHtml(m.h1)}</h3>
      <p>${escapeHtml(m.description)}</p>
      <span class="fv-doc-read-more">Open setup guide &rarr;</span>
    </a>`).join('');

  const bodyHtml = `
  <main class="lp-wrap fv-doc-main">
    <section class="fv-doc-hero">
      <div class="lp-eyebrow"><span class="lp-eyebrow-dot"></span><span>FrameVault Cloud · AI &amp; MCP Developer Guides</span></div>
      <h1 class="lp-h1">Prompt &amp; Workflow Guides for AI Coding Editors</h1>
      <p class="lp-lead">Practical, copy-paste tutorials for building full React, Next.js, and Tailwind CSS landing pages using FrameVault Cloud UI components inside Cursor, Claude Code, and Windsurf.</p>
    </section>

    <section class="fv-doc-section">
      <h2 class="fv-doc-h2">Step-by-Step Workflow Tutorials</h2>
      <div class="fv-doc-grid">${cardsHtml}</div>
    </section>

    <section class="fv-doc-section">
      <h2 class="fv-doc-h2">Editor MCP Setup Guides</h2>
      <div class="fv-doc-grid">${mcpCardsHtml}</div>
    </section>
  </main>`;

  return renderPageShell({
    title,
    description,
    canonicalUrl,
    ogImageUrl,
    jsonLd,
    activeNav: 'guides',
    bodyHtml
  });
}

function renderGuidePageHtml(guide, origin = DEFAULT_CANONICAL_ORIGIN) {
  const cleanOrigin = String(origin || DEFAULT_CANONICAL_ORIGIN).replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}${guide.path}`;
  const ogImageUrl = `${cleanOrigin}/og/guides/${encodeURIComponent(guide.ogSlug)}.png`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'FrameVault Cloud', item: `${cleanOrigin}/` },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: `${cleanOrigin}/guides` },
          { '@type': 'ListItem', position: 3, name: guide.h1, item: canonicalUrl }
        ]
      },
      {
        '@type': 'HowTo',
        name: guide.h1,
        description: guide.description,
        image: ogImageUrl,
        step: guide.sections.map((s, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: s.heading,
          text: s.body
        }))
      }
    ]
  };

  const sectionsHtml = guide.sections.map(s => `
    <section class="fv-doc-section">
      <h2 class="fv-doc-h2">${escapeHtml(s.heading)}</h2>
      <p class="fv-doc-p">${escapeHtml(s.body)}</p>
      ${s.code ? `
      <div class="fv-doc-code-box">
        <div class="fv-doc-code-head">
          <span>Prompt / Code Snippet</span>
          <button type="button" class="ok-btn-secondary fv-doc-copy-btn" data-copy-code>Copy</button>
        </div>
        <pre class="fv-doc-pre">${escapeHtml(s.code)}</pre>
      </div>` : ''}
    </section>`).join('');

  const hubLinks = (guide.relatedHubs || []).map(h =>
    `<a class="ok-seo-cat-pill" href="/components/${encodeURIComponent(h)}">/components/${escapeHtml(h)}</a>`
  ).join('');

  const bodyHtml = `
  <div class="lp-seg-strip">
    <div class="lp-seg-strip-inner">
      <span class="lp-seg-strip-label">Guides:</span>
      <a class="lp-seg-pill" href="/guides">All Guides</a>
      ${GUIDE_PAGES.map(g => `<a class="lp-seg-pill ${g.slug === guide.slug ? 'active' : ''}" href="${g.path}">${escapeHtml(g.editor)}</a>`).join('')}
      <a class="lp-seg-pill" href="/mcp">MCP Docs &rarr;</a>
    </div>
  </div>
  <main class="lp-wrap fv-doc-main">
    <section class="fv-doc-hero">
      <div class="lp-eyebrow"><span class="lp-eyebrow-dot"></span><span>${escapeHtml(guide.badge)} · ${escapeHtml(guide.readTime)}</span></div>
      <h1 class="lp-h1">${escapeHtml(guide.h1)}</h1>
      <p class="lp-lead">${escapeHtml(guide.lead)}</p>
    </section>

    ${sectionsHtml}

    <section class="fv-doc-section">
      <h2 class="fv-doc-h2">Related Component Hubs</h2>
      <div class="ok-seo-cat-row">${hubLinks}</div>
    </section>
  </main>`;

  return renderPageShell({
    title: guide.title,
    description: guide.description,
    canonicalUrl,
    ogImageUrl,
    jsonLd,
    activeNav: 'guides',
    bodyHtml
  });
}

module.exports = {
  MCP_PAGES,
  GUIDE_PAGES,
  resolveMcpPage,
  resolveGuidePage,
  renderMcpPageHtml,
  renderGuidesIndexHtml,
  renderGuidePageHtml
};
