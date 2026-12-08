// ==========================================================================
// FRAMEVAULT // COMPONENT VAULT — NON-AI PARAMETRIC ENGINE & UI CONTROLLER
// 51 Components across 4 Sections (assets, carasols, cubes, orbs)
// ==========================================================================

(() => {
  let sections = window.ORIGINKIT_SECTIONS || [];
  let components = window.ORIGINKIT_COMPONENTS || [];
  let compMap = new Map(components.map(c => [c.id, c]));
  let compSlugMap = new Map();

  const CANONICAL_ORIGIN = 'https://framevault.cloud';
  const DEFAULT_HOME_TITLE = 'FrameVault — The Web Component Library';
  const DEFAULT_HERO_HEADING = 'The library meant for vibe-coders and developers';
  const DEFAULT_HERO_SUBTITLE = 'For frontend developers and landing-page builders who want Awwwards-level visual polish without heavy 3D pipelines, Framevault is a curated library of configurable WebGL, Canvas, and DOM 3D effects that turns static landing pages into interactive experiences in seconds.';
  const SECTION_ROUTE_ALIASES = {
    carousel: 'carasols',
    carousels: 'carasols',
    carasol: 'carasols',
    orb: 'orbs',
    asset: 'assets',
    cube: 'cubes',
    background: 'backgrounds',
    button: 'buttons'
  };

  function slugifyRoutePart(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'component';
  }

  function getComponentSlug(comp) {
    if (!comp) return 'component';
    if (comp.slug) return comp.slug;
    const raw = comp.id
      ? String(comp.id).replace(/__/g, '-')
      : `${comp.section || 'ui'}-${comp.name || 'component'}`;
    return slugifyRoutePart(raw);
  }

  function getComponentUrl(comp) {
    return `/components/${encodeURIComponent(getComponentSlug(comp))}`;
  }

  function getCategoryUrl(sectionId) {
    if (!sectionId || sectionId === 'all') return '/';
    return `/category/${encodeURIComponent(sectionId)}`;
  }

  function rebuildComponentSlugIndex() {
    compSlugMap = new Map();
    for (const c of components) {
      const slug = getComponentSlug(c);
      if (!compSlugMap.has(slug)) compSlugMap.set(slug, c);
      if (c.id && !compSlugMap.has(c.id)) compSlugMap.set(c.id, c);
      if (c.id) {
        const lowerId = String(c.id).toLowerCase();
        if (!compSlugMap.has(lowerId)) compSlugMap.set(lowerId, c);
      }
    }
    for (const c of components) {
      if (c.name) {
        const shortSlug = slugifyRoutePart(c.name);
        if (shortSlug && !compSlugMap.has(shortSlug)) compSlugMap.set(shortSlug, c);
      }
    }
  }
  rebuildComponentSlugIndex();

  function resolveClientSection(rawSec) {
    if (!rawSec) return null;
    let decoded = '';
    try { decoded = decodeURIComponent(String(rawSec)).trim().toLowerCase(); } catch (_) { return null; }
    const target = SECTION_ROUTE_ALIASES[decoded] || decoded;
    return sections.find(s => String(s.id || '').toLowerCase() === target) || null;
  }

  function resolveClientComponent(rawSlug) {
    if (!rawSlug) return null;
    let decoded = '';
    try { decoded = decodeURIComponent(String(rawSlug)).trim(); } catch (_) { return null; }
    return compSlugMap.get(decoded) || compSlugMap.get(decoded.toLowerCase()) || null;
  }

  function isPlainLeftClick(e) {
    return Boolean(e) && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
  }

  // Lightweight First-Party Analytics (no cookies, no third-party scripts)
  function trackAnalyticsEvent(type, target = '', explicitPath = '') {
    try {
      const payload = JSON.stringify({
        type,
        path: explicitPath || window.location.pathname || '/',
        target: target || '',
        referrer: document.referrer || ''
      });
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        if (navigator.sendBeacon('/api/analytics/event', blob)) return;
      }
      fetch('/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true
      }).catch(() => {});
    } catch (_) {
      // Never impact UX
    }
  }
  let lastTrackedPathname = window.location.pathname || '/';
  trackAnalyticsEvent('pageview', '', lastTrackedPathname);

  function parseRouteFromPathname(pathname) {
    const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
    const compMatch = clean.match(/^\/components\/([^/]+)$/);
    if (compMatch) {
      const comp = resolveClientComponent(compMatch[1]);
      if (comp) return { type: 'component', comp, section: comp.section };
    }
    const catMatch = clean.match(/^\/category\/([^/]+)$/);
    if (catMatch) {
      const sec = resolveClientSection(catMatch[1]);
      if (sec) return { type: 'category', section: sec.id };
    }
    return { type: 'home', section: 'all' };
  }

  function buildCategoryPageTitle(secId) {
    if (!secId || secId === 'all') return DEFAULT_HOME_TITLE;
    const secObj = sections.find(s => s.id === secId);
    const label = secObj
      ? (String(secObj.name || '').charAt(0).toUpperCase() + String(secObj.name || '').slice(1).toLowerCase())
      : secId;
    const cnt = secObj ? secObj.count : components.filter(c => c.section === secId).length;
    return `${label} — ${cnt} Interactive 3D, WebGL & Canvas Components | FrameVault`;
  }

  function buildComponentPageTitle(comp) {
    if (!comp) return DEFAULT_HOME_TITLE;
    const secLabel = String(comp.section || '').charAt(0).toUpperCase() + String(comp.section || '').slice(1).toLowerCase();
    return `${comp.displayTitle || comp.name} — ${secLabel} (${comp.engine}) Component | FrameVault`;
  }

  function syncHeroAndSpotlightForRoute(routeType, secId, activeComp = null) {
    const spotlightEl = document.getElementById('fvComponentSpotlight');
    if (spotlightEl) {
      const isInitialComp = activeComp && spotlightEl.querySelector(`[data-route-comp="${CSS.escape(activeComp.id)}"]`);
      spotlightEl.style.display = (routeType === 'component' && isInitialComp) ? '' : 'none';
    }
    const heroH = document.getElementById('fvHeroHeading') || document.querySelector('.ok-hero-title');
    const heroSub = document.getElementById('fvHeroSubtitle') || document.querySelector('.ok-hero-subtitle');
    if (routeType === 'category' && secId && secId !== 'all') {
      const secObj = sections.find(s => s.id === secId);
      const label = secObj
        ? (String(secObj.name || '').charAt(0).toUpperCase() + String(secObj.name || '').slice(1).toLowerCase())
        : secId;
      const cnt = secObj ? secObj.count : components.filter(c => c.section === secId).length;
      if (heroH) heroH.textContent = `${label} Components for WebGL, 3D & Interactive UI`;
      if (heroSub) heroSub.textContent = `Explore ${cnt} customizable ${label.toLowerCase()} components in FrameVault. Tune live WebGL shaders, Canvas physics & DOM 3D controls and export HTML, React TSX, Framer, or shadcn CLI.`;
    } else if (routeType === 'home') {
      if (heroH) heroH.textContent = DEFAULT_HERO_HEADING;
      if (heroSub) heroSub.textContent = DEFAULT_HERO_SUBTITLE;
    }
  }

  function commitRouteUrl(nextPath, stateObj, docTitle, historyMode = 'push') {
    if (docTitle) document.title = docTitle;
    const canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.setAttribute('href', `${CANONICAL_ORIGIN}${nextPath}`);
    }
    const currentPath = window.location.pathname || '/';
    const searchSuffix = historyMode === 'replace' ? (window.location.search || '') : '';
    if (historyMode === 'push' && currentPath !== nextPath) {
      try {
        window.history.pushState(stateObj || {}, docTitle || document.title, nextPath);
      } catch (_) {}
    } else if (historyMode === 'replace' && currentPath !== nextPath) {
      try {
        window.history.replaceState(stateObj || {}, docTitle || document.title, nextPath + searchSuffix);
      } catch (_) {}
    }
    if (nextPath !== lastTrackedPathname) {
      lastTrackedPathname = nextPath;
      trackAnalyticsEvent('pageview', stateObj?.compId || stateObj?.section || '', nextPath);
    }
  }

  const initialBootRoute = (() => {
    const ssr = window.__FV_INITIAL_ROUTE__;
    if (ssr && ssr.type === 'component' && ssr.compId && compMap.has(ssr.compId)) {
      const comp = compMap.get(ssr.compId);
      return { type: 'component', comp, section: comp.section };
    }
    if (ssr && ssr.type === 'category' && ssr.section) {
      const sec = resolveClientSection(ssr.section);
      if (sec) return { type: 'category', section: sec.id };
    }
    return parseRouteFromPathname(window.location.pathname);
  })();

  // Active UI State
  let activeSection = initialBootRoute.section || 'all';
  let activeEngine = 'ALL';
  let showOnlyModified = false;
  let searchQuery = '';
  let gridCols = 3; // 2 | 3 | 4
  let globalNoBlueLock = false; // Keep components in their exact original colors by default

  // Studio Modal State
  let studioCompId = null;
  let studioTab = 'speeds'; // 'speeds' | 'effects' | 'colours' | 'html'
  let studioStageMode = 'live'; // 'live' | 'code' | 'split'
  let studioCodeFormat = 'html'; // 'html' | 'tsx' | 'framer' | 'cli'
  const CLI_PACKAGE_MANAGERS = ['pnpm', 'npm', 'yarn', 'bun'];
  let studioCliPm = (() => {
    try {
      const saved = localStorage.getItem('fv_cli_pm');
      if (CLI_PACKAGE_MANAGERS.includes(saved)) return saved;
    } catch (_) {}
    return 'pnpm';
  })();
  let studioCliData = null;
  let studioBackdropPreset = 'none'; // 'none' | 'dark-grad' | 'indigo' | 'light-paper' | 'warm-sand' | 'sunset'

  const STUDIO_BACKDROPS = {
    none: '',
    'dark-grad': 'linear-gradient(135deg, #090b1a 0%, #1a103c 50%, #061826 100%)',
    indigo: 'radial-gradient(circle at 22% 20%, #4f46e5 0%, #1e1b4b 45%, #090b16 100%)',
    'light-paper': 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
    'warm-sand': 'linear-gradient(135deg, #fef3c7 0%, #fde68a 48%, #f5d0fe 100%)',
    sunset: 'linear-gradient(135deg, #ff512f 0%, #dd2476 52%, #1e1b4b 100%)'
  };

  function applyStudioBlendPreview(comp) {
    if (!studioViewportFrame || !studioIframe || !comp) return;
    const cps = comp.controlParameterSet || {};
    const blend = cps.htmlProperties?.mixBlendMode?.value || 'normal';
    const feather = Number(cps.effects?.edgeFeather?.value || 0);
    const blendOn = Boolean(cps.colours?.blendIntoBg?.value) || blend !== 'normal';

    studioViewportFrame.style.background = STUDIO_BACKDROPS[studioBackdropPreset] || '';
    studioIframe.style.background = blendOn ? 'transparent' : '';
    studioIframe.style.mixBlendMode = blend !== 'normal' ? blend : '';
    if (feather > 0) {
      const inner = Math.max(25, Math.round(100 - feather * 0.65));
      const maskVal = `radial-gradient(ellipse at center, #000 ${inner}%, transparent 100%)`;
      studioIframe.style.maskImage = maskVal;
      studioIframe.style.webkitMaskImage = maskVal;
    } else {
      studioIframe.style.maskImage = '';
      studioIframe.style.webkitMaskImage = '';
    }
  }
  let studioViewportSize = 'full'; // 'full' | 'desktop' | 'square' | 'mobile'
  let ctrlSearchQuery = '';
  let reloadTimer = null;

  // Track which components have been customized by the user
  const customizedSet = new Set();
  // Active iframe tracking to prevent exceeding browser WebGL context limits & keep RAM flat on scroll
  const activeWebGLIds = [];
  const activeNonWebGLIds = [];
  const MAX_ACTIVE_WEBGL_IFRAMES = 6;
  const MAX_ACTIVE_OTHER_IFRAMES = 12;
  const GALLERY_BATCH_SIZE = 18;
  let sidebarDirectoryDirty = true;
  let cachedStageW = 0;
  let cachedStageH = 0;
  let lastSyncedAccessKey = '';

  function indexComponentSearchHay(list) {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c._searchHay) {
        c._searchHay = `${c.name} ${c.displayTitle} ${c.section} ${c.engine}`.toLowerCase();
      }
    }
  }
  indexComponentSearchHay(components);
  // All-Access Pricing / Paid Export State
  let accessState = {
    unlocked: false,
    isOwner: false,
    licenseKey: null,
    price: '$4.99',
    currency: 'USD',
    stripeConfigured: false,
    razorpayConfigured: false,
    demoCheckoutEnabled: true,
    emailConfigured: false,
    googleAuthConfigured: false,
    authenticated: false,
    user: null,
    dailyUsage: null,
    method: null,
    framerSyncedIds: []
  };

  function hasFramerCanvasUrl(compId) {
    return Boolean(compId && Array.isArray(accessState.framerSyncedIds) && accessState.framerSyncedIds.includes(compId));
  }
  let authModalMode = 'signin';
  let pendingPaidAction = null;
  let pendingPostAuthAction = null;
  let pendingPostKeyAction = null;
  let sourceFetchTimer = null;
  let sourceFetchSeq = 0;

  function canUseComponent(compId = null) {
    if (accessState.unlocked) return true;
    if (!accessState.authenticated) return false;
    const usage = accessState.dailyUsage;
    if (!usage) return true;
    if (compId && Array.isArray(usage.componentIds) && usage.componentIds.includes(compId)) {
      return true;
    }
    return Number(usage.remaining) > 0;
  }

  function applyDailyUsageFromResponse(dailyUsageObj = null, headers = null, compId = null) {
    if (accessState.unlocked) return;
    if (dailyUsageObj && typeof dailyUsageObj === 'object') {
      accessState.dailyUsage = dailyUsageObj;
      syncAccessUI();
      return;
    }
    if (headers && typeof headers.get === 'function') {
      const usedHeader = headers.get('X-Daily-Usage-Used');
      const remHeader = headers.get('X-Daily-Usage-Remaining');
      const limHeader = headers.get('X-Daily-Usage-Limit');
      if (usedHeader !== null && remHeader !== null) {
        const prevIds = Array.isArray(accessState.dailyUsage?.componentIds)
          ? [...accessState.dailyUsage.componentIds]
          : [];
        if (compId && !prevIds.includes(compId)) prevIds.push(compId);
        accessState.dailyUsage = {
          limit: Number(limHeader) || 3,
          used: Number(usedHeader) || prevIds.length,
          remaining: Math.max(0, Number(remHeader) || 0),
          componentIds: prevIds
        };
        syncAccessUI();
      }
    }
  }

  function promptAccessForComponent(compId, onReady) {
    const priceLabel = accessState.price || '$4.99';
    if (!accessState.authenticated) {
      openAuthModal('signup', {
        notice: `Create a free account (or sign in) to access any 3 components of your choice every day (HTML, React TSX, Framer & MCP prompts), or get the complete license (${priceLabel} one-time, not monthly) for unlimited access.`,
        onAuthenticated: () => {
          if (canUseComponent(compId)) {
            if (typeof onReady === 'function') onReady();
          } else {
            openCheckoutModal(onReady, 'buy');
          }
        }
      });
      return;
    }
    showToast(`Daily free limit reached (3/3 used today) — get the complete license (${priceLabel} one-time, not monthly) for unlimited components.`);
    openCheckoutModal(onReady, 'buy');
  }

  // DOM References
  const navSectionsEl = document.getElementById('navSections');
  const sidebarSectionsEl = document.getElementById('sidebarSections');
  const mainSectionsContainer = document.getElementById('mainSectionsContainer');
  const searchInput = document.getElementById('searchInput');
  const modifiedCountEl = document.getElementById('modifiedCountBadge');

  // Studio DOM References
  const studioBackdrop = document.getElementById('studioBackdrop');
  const studioCompTitle = document.getElementById('studioCompTitle');
  const studioViewportFrame = document.getElementById('studioViewportFrame');
  const studioIframe = document.getElementById('studioIframe');
  const studioStagePane = document.getElementById('studioStagePane');
  const studioCodePre = document.getElementById('studioCodePre');
  const studioControlsScroll = document.getElementById('studioControlsScroll');
  const ctrlFilterInput = document.getElementById('ctrlFilterInput');
  const toastEl = document.getElementById('toastNotification');

  // ========================================================================
  // HELPER UTILITIES
  // ========================================================================
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(window.__okToastTimer);
    window.__okToastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2400);
  }

  const LOCK_ICON_SVG = '<svg class="ok-lock-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

  function setLockedButtonLabel(btn, label, unlocked, unlockedTitle, lockedTitle) {
    if (!btn) return;
    btn.classList.toggle('ok-btn-locked', !unlocked);
    btn.innerHTML = unlocked
      ? escapeHtml(label)
      : `${LOCK_ICON_SVG}<span>${escapeHtml(label)}</span>`;
    if (unlockedTitle || lockedTitle) {
      btn.title = unlocked ? (unlockedTitle || label) : (lockedTitle || `${label} (Locked)`);
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hexToNormalizedRgb(hex) {
    let h = String(hex).trim().replace('#', '');
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    return {
      r: Number.isNaN(r) ? 0 : r,
      g: Number.isNaN(g) ? 0 : g,
      b: Number.isNaN(b) ? 0 : b
    };
  }

  function countComponentControls(comp) {
    if (comp.locked || !comp.controlParameterSet) {
      return comp.controlCount || 50;
    }
    const cps = comp.controlParameterSet;
    return (
      6 + cps.speeds.componentSpeeds.length +
      11 + cps.effects.componentEffects.length +
      9 + cps.colours.hexColorParams.length + cps.colours.shaderColorParams.length +
      16 + cps.htmlProperties.domElements.length + cps.htmlProperties.cssRuleParams.length + cps.htmlProperties.stringParams.length
    );
  }

  // ========================================================================
  // RUNTIME CONTROLLER & CUSTOMIZED HTML BUILDER
  // ========================================================================
  function getRuntimeStatePayload(comp) {
    if (comp.locked || !comp.controlParameterSet) {
      return {
        speeds: { animationSpeed: 1, autoPlay: true, reverseDirection: false, autoDrive: false, dragSensitivity: 1, motionSmoothing: 0.1, componentSpeeds: [] },
        effects: { scale: 1, perspective: 1000, tiltX: 0, tiltY: 0, rotateZ: 0, blur: 0, glowIntensity: 0, glowColor: '#ff5500', liquidDistortion: 0, liquidFrequency: 0.015, vignette: 0, componentEffects: [] },
        colours: { backgroundColor: comp.defaultBgColor || '#09090b', bgChanged: false, hueRotate: 0, saturate: 100, brightness: 100, contrast: 100, invert: 0, sepia: 0, tintColor: '#ff5500', tintOpacity: 0, hexColorParams: [], shaderColorParams: [] },
        htmlProps: { documentTitle: comp.displayTitle || comp.name, bodyId: '', bodyClass: '', bodyDir: 'ltr', dataTheme: 'dark-carbon', fontFamily: 'General Sans', overflow: 'hidden', opacity: 1, padding: 0, stageWidth: 100, stageHeight: 100, borderRadius: 0, borderWidth: 0, borderColor: '#222222', cursor: 'default', mixBlendMode: 'normal', cssRuleParams: [], stringParams: [], imageSlots: [] }
      };
    }
    const cps = comp.controlParameterSet;
    return {
      speeds: {
        animationSpeed: Number(cps.speeds.animationSpeed.value),
        autoPlay: Boolean(cps.speeds.autoPlay.value),
        reverseDirection: Boolean(cps.speeds.reverseDirection.value),
        autoDrive: Boolean(cps.speeds.autoDrive.value),
        dragSensitivity: Number(cps.speeds.dragSensitivity.value),
        motionSmoothing: Number(cps.speeds.motionSmoothing.value)
      },
      effects: {
        scale: Number(cps.effects.scale.value),
        perspective: Number(cps.effects.perspective.value),
        tiltX: Number(cps.effects.tiltX.value),
        tiltY: Number(cps.effects.tiltY.value),
        rotateZ: Number(cps.effects.rotateZ.value),
        blur: Number(cps.effects.blur.value),
        glowIntensity: Number(cps.effects.glowIntensity.value),
        glowColor: cps.effects.glowColor.value,
        liquidDistortion: Number(cps.effects.liquidDistortion.value),
        liquidFrequency: Number(cps.effects.liquidFrequency.value),
        vignette: Number(cps.effects.vignette.value),
        edgeFeather: Number(cps.effects.edgeFeather?.value || 0)
      },
      colours: {
        backgroundColor: cps.colours.backgroundColor.value,
        bgChanged: cps.colours.backgroundColor.value !== cps.colours.backgroundColor.defaultValue,
        blendIntoBg: Boolean(cps.colours.blendIntoBg?.value),
        hueRotate: Number(cps.colours.hueRotate.value),
        saturate: Number(cps.colours.saturate.value),
        brightness: Number(cps.colours.brightness.value),
        contrast: Number(cps.colours.contrast.value),
        invert: Number(cps.colours.invert.value),
        sepia: Number(cps.colours.sepia.value),
        tintColor: cps.colours.tintColor.value,
        tintOpacity: Number(cps.colours.tintOpacity.value),
        noBlueLock: globalNoBlueLock
      },
      htmlProps: {
        documentTitle: cps.htmlProperties.documentTitle.value,
        bodyId: cps.htmlProperties.bodyId.value,
        bodyClass: cps.htmlProperties.bodyClass.value,
        bodyDir: cps.htmlProperties.bodyDir.value,
        dataTheme: cps.htmlProperties.dataTheme.value,
        fontFamily: cps.htmlProperties.fontFamily.value,
        cursor: cps.htmlProperties.cursor.value,
        overflow: cps.htmlProperties.overflow.value,
        opacity: Number(cps.htmlProperties.opacity.value),
        padding: Number(cps.htmlProperties.padding.value),
        borderRadius: Number(cps.htmlProperties.borderRadius.value),
        borderWidth: Number(cps.htmlProperties.borderWidth.value),
        borderColor: cps.htmlProperties.borderColor.value,
        stageWidth: Number(cps.htmlProperties.stageWidth.value),
        stageHeight: Number(cps.htmlProperties.stageHeight.value),
        mixBlendMode: cps.htmlProperties.mixBlendMode.value,
        domElements: cps.htmlProperties.domElements.map(d => ({
          selector: d.selector,
          type: d.type,
          attr: d.attr,
          value: d.value
        })),
        cssRules: cps.htmlProperties.cssRuleParams.map(r => ({
          selector: r.selector,
          props: r.props.map(p => ({ prop: p.prop, value: p.value }))
        }))
      }
    };
  }

  const pendingParamsRequests = new Map();
  async function ensureComponentParams(comp) {
    if (!comp || comp.controlParameterSet) return comp;
    if (pendingParamsRequests.has(comp.id)) {
      return pendingParamsRequests.get(comp.id);
    }
    const p = fetch(`/api/component/${encodeURIComponent(comp.id)}/params`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && data.controlParameterSet) {
          comp.controlParameterSet = data.controlParameterSet;
        }
        return comp;
      })
      .catch(() => comp)
      .finally(() => {
        pendingParamsRequests.delete(comp.id);
      });
    pendingParamsRequests.set(comp.id, p);
    return p;
  }

  function setIframePaused(iframeEl, paused) {
    if (!iframeEl || !iframeEl.getAttribute('src') || !iframeEl.contentWindow) return;
    try {
      iframeEl.contentWindow.postMessage({ type: 'ORIGINKIT_SET_PAUSED', paused: Boolean(paused) }, window.location.origin);
    } catch (_) {}
  }

  function pauseAllGalleryIframes(paused) {
    mainSectionsContainer.querySelectorAll('.ok-card-iframe').forEach(ifr => {
      const compId = ifr.getAttribute('data-comp-id');
      if (paused) {
        setIframePaused(ifr, true);
      } else if (compId && visibleCardIds.has(compId)) {
        setIframePaused(ifr, false);
      }
    });
  }

  async function mountPreviewIframe(iframeEl, comp, forceRecompile = false) {
    if (!iframeEl || !comp) return;
    iframeEl.__okPreviewSeq = (iframeEl.__okPreviewSeq || 0) + 1;
    const reqId = String(iframeEl.__okPreviewSeq);
    iframeEl.dataset.previewSeq = reqId;

    const pushStateOnLoad = () => {
      if (iframeEl.dataset.previewSeq !== reqId) return;
      try {
        if (customizedSet.has(comp.id) && comp.controlParameterSet) {
          const state = getRuntimeStatePayload(comp);
          iframeEl.contentWindow?.postMessage({ type: 'ORIGINKIT_UPDATE_STATE', state }, window.location.origin);
        }
        if (iframeEl !== studioIframe && (studioCompId || !visibleCardIds.has(comp.id))) {
          setIframePaused(iframeEl, true);
        }
      } catch (_) {}
    };

    iframeEl.onload = pushStateOnLoad;

    if (!forceRecompile || !comp.controlParameterSet) {
      const baseUrl = `/api/preview/${encodeURIComponent(comp.id)}`;
      if (iframeEl.getAttribute('src') === baseUrl) {
        iframeEl.src = `${baseUrl}?r=${Date.now()}`;
      } else {
        iframeEl.src = baseUrl;
      }
      return;
    }

    try {
      const res = await fetch(`/api/preview/${encodeURIComponent(comp.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ controlParameterSet: comp.controlParameterSet })
      });
      if (!res.ok || iframeEl.dataset.previewSeq !== reqId) return;
      const data = await res.json();
      if (data.previewUrl && iframeEl.dataset.previewSeq === reqId) {
        iframeEl.src = data.previewUrl;
      }
    } catch (_) {
      if (iframeEl.dataset.previewSeq === reqId) {
        iframeEl.src = `/api/preview/${encodeURIComponent(comp.id)}`;
      }
    }
  }

  async function fetchLicensedSource(comp, format = studioCodeFormat) {
    const fmt = format === 'framer' ? 'framer' : format === 'tsx' ? 'tsx' : 'html';
    const res = await fetch('/api/source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: comp.id,
        format: fmt,
        controlParameterSet: comp.controlParameterSet
      })
    });
    if (res.status === 402) {
      const errData = await res.json().catch(() => ({}));
      if (errData.dailyUsage) applyDailyUsageFromResponse(errData.dailyUsage);
      return {
        locked: true,
        dailyLimitReached: Boolean(errData.dailyLimitReached),
        code: null,
        html: null,
        tsx: null,
        filename: null,
        format: fmt
      };
    }
    if (!res.ok) {
      throw new Error('Unable to compile component source');
    }
    const data = await res.json();
    if (data.dailyUsage) applyDailyUsageFromResponse(data.dailyUsage);
    return {
      locked: false,
      format: data.format || fmt,
      code: data.code || data.tsx || data.html || '',
      html: data.html || '',
      tsx: data.tsx || '',
      filename: data.filename || (fmt === 'framer' ? 'Component.framer.tsx' : fmt === 'tsx' ? 'Component.tsx' : 'component.html')
    };
  }

  async function fetchCliInstall(comp) {
    const res = await fetch('/api/cli/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: comp.id,
        controlParameterSet: customizedSet.has(comp.id) ? comp.controlParameterSet : null
      })
    });
    if (res.status === 402) {
      const errData = await res.json().catch(() => ({}));
      if (errData.dailyUsage) applyDailyUsageFromResponse(errData.dailyUsage);
      return {
        locked: true,
        dailyLimitReached: Boolean(errData.dailyLimitReached)
      };
    }
    if (!res.ok) {
      throw new Error('Unable to generate CLI install command');
    }
    const data = await res.json();
    if (data.dailyUsage) applyDailyUsageFromResponse(data.dailyUsage);
    return {
      locked: false,
      ...data
    };
  }

  // ========================================================================
  // APPLY VISUAL STATE TO CARD IN GALLERY GRID
  // ========================================================================
  function updateGridCardVisuals(comp) {
    const cardEl = document.querySelector(`.ok-card[data-id="${comp.id}"]`);
    if (!cardEl) return;

    const isMod = customizedSet.has(comp.id);
    cardEl.classList.toggle('is-customized', isMod);

    const state = getRuntimeStatePayload(comp);
    const viewport = cardEl.querySelector('.ok-card-viewport');
    const stageInner = cardEl.querySelector('.ok-card-stage-inner');
    const iframeEl = cardEl.querySelector('.ok-card-iframe');
    const tintEl = cardEl.querySelector('.ok-card-tint-layer');

    if (viewport) {
      viewport.style.backgroundColor = state.colours.backgroundColor;
    }

    if (stageInner) {
      const ef = state.effects;
      stageInner.style.transform = `perspective(${ef.perspective}px) scale(${ef.scale}) rotateX(${ef.tiltX}deg) rotateY(${ef.tiltY}deg) rotateZ(${ef.rotateZ}deg)`;
    }

    if (tintEl) {
      tintEl.style.backgroundColor = state.colours.tintColor;
      tintEl.style.opacity = (state.colours.tintOpacity / 100).toFixed(2);
    }

    if (iframeEl && iframeEl.getAttribute('src')) {
      try {
        iframeEl.contentWindow.postMessage({ type: 'ORIGINKIT_UPDATE_STATE', state }, window.location.origin);
      } catch (_) {}
    }

    // Sync Quick-Edit inline controls on the card
    const speedInput = cardEl.querySelector('.qe-speed-slider');
    const speedVal = cardEl.querySelector('.qe-speed-val');
    if (speedInput && speedVal) {
      speedInput.value = state.speeds.animationSpeed;
      speedVal.textContent = Number(state.speeds.animationSpeed).toFixed(2) + 'x';
    }

    const scaleInput = cardEl.querySelector('.qe-scale-slider');
    const scaleVal = cardEl.querySelector('.qe-scale-val');
    if (scaleInput && scaleVal) {
      scaleInput.value = state.effects.scale;
      scaleVal.textContent = Number(state.effects.scale).toFixed(2) + 'x';
    }

    const hueInput = cardEl.querySelector('.qe-hue-slider');
    const hueVal = cardEl.querySelector('.qe-hue-val');
    if (hueInput && hueVal) {
      hueInput.value = state.colours.hueRotate;
      hueVal.textContent = state.colours.hueRotate + '°';
    }

    const bgInput = cardEl.querySelector('.qe-bg-color');
    if (bgInput) {
      bgInput.value = state.colours.backgroundColor;
    }
  }

  // ========================================================================
  // RENDER NAVIGATION & SIDEBAR (Strictly the 4 Sections from designs/)
  // ========================================================================
  function formatSectionLabel(name) {
    const s = String(name || '').trim();
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  }

  function syncDynamicCatalogStats() {
    const totalCount = components.length;
    document.querySelectorAll('[data-total-count]').forEach(el => {
      el.textContent = String(totalCount);
    });

    const engineCounts = {
      ALL: totalCount,
      'WEBGL 3D': 0,
      'DOM 3D': 0,
      'CANVAS 2D': 0
    };
    for (const c of components) {
      if (c.engine in engineCounts) engineCounts[c.engine]++;
    }
    document.querySelectorAll('[data-engine-count]').forEach(el => {
      const key = el.getAttribute('data-engine-count');
      if (key && key in engineCounts) el.textContent = String(engineCounts[key]);
    });

    const heroStatsEl = document.getElementById('heroStatsPills');
    if (heroStatsEl) {
      heroStatsEl.innerHTML = sections
        .map(sec => `<a href="${escapeHtml(getCategoryUrl(sec.id))}" class="ok-stat-pill ${activeSection === sec.id ? 'active' : ''}" data-quick-sec="${escapeHtml(sec.id)}" style="cursor:pointer;text-decoration:none;"><span class="ok-stat-num">${sec.count}</span><span class="ok-stat-label">${escapeHtml(formatSectionLabel(sec.name))}</span></a>`)
        .join('');
      heroStatsEl.querySelectorAll('[data-quick-sec]').forEach(pill => {
        pill.addEventListener('click', (e) => {
          if (!isPlainLeftClick(e)) return;
          e.preventDefault();
          navigateToGallerySection(pill.getAttribute('data-quick-sec') || 'all');
        });
      });
    }

    const topQuickWrap = document.getElementById('topQuickSecWrap');
    if (topQuickWrap) {
      topQuickWrap.innerHTML = sections
        .map(sec => `<a href="${escapeHtml(getCategoryUrl(sec.id))}" class="ok-top-link ${activeSection === sec.id ? 'active' : ''}" data-quick-sec="${escapeHtml(sec.id)}" style="text-decoration:none;">${escapeHtml(formatSectionLabel(sec.name))}</a>`)
        .join('');
    }
  }

  function updateModifiedCountBadge() {
    sidebarDirectoryDirty = true;
    if (modifiedCountEl) {
      modifiedCountEl.textContent = String(customizedSet.size);
    }
  }

  function renderSidebarDirectory(force = false) {
    if (!sidebarSectionsEl) return;
    if (!force && !sidebarDirectoryDirty) return;
    sidebarDirectoryDirty = false;
    const totalCount = components.length;
    let sideHtml = `
      <a href="/" class="ok-sidebar-item ${activeSection === 'all' ? 'active' : ''}" data-sec="all" style="text-decoration:none;">
        <span>All Components</span>
        <span class="ok-nav-count">${totalCount}</span>
      </a>
    `;
    const bySec = new Map();
    for (let i = 0; i < components.length; i++) {
      const c = components[i];
      let arr = bySec.get(c.section);
      if (!arr) {
        arr = [];
        bySec.set(c.section, arr);
      }
      arr.push(c);
    }
    for (const sec of sections) {
      const isSecActive = activeSection === sec.id;
      const secComps = bySec.get(sec.id) || [];
      sideHtml += `
        <div class="ok-sidebar-sec-wrap">
          <a href="${escapeHtml(getCategoryUrl(sec.id))}" class="ok-sidebar-item ${isSecActive ? 'active' : ''}" data-sec="${escapeHtml(sec.id)}" style="text-decoration:none;">
            <span>${escapeHtml(formatSectionLabel(sec.name))}</span>
            <span class="ok-nav-count">${sec.count}</span>
          </a>
          <div class="ok-sidebar-sublist">
            ${secComps.map(c => `
              <a href="${escapeHtml(getComponentUrl(c))}" class="ok-sidebar-subitem ${customizedSet.has(c.id) ? 'modified' : ''}" data-comp-id="${escapeHtml(c.id)}" style="text-decoration:none;">
                <span>${escapeHtml(c.name)}</span>
                <span>${escapeHtml(c.engine.split(' ')[0])}</span>
              </a>
            `).join('')}
          </div>
        </div>
      `;
    }
    sidebarSectionsEl.innerHTML = sideHtml;
  }

  function renderNavigation() {
    syncDynamicCatalogStats();
    const totalCount = components.length;
    if (navSectionsEl) {
      let pillsHtml = `
        <a href="/" class="ok-nav-pill ${activeSection === 'all' ? 'active' : ''}" data-sec="all" style="text-decoration:none;">
          All <span class="ok-nav-count">${totalCount}</span>
        </a>
      `;
      for (const sec of sections) {
        pillsHtml += `
          <a href="${escapeHtml(getCategoryUrl(sec.id))}" class="ok-nav-pill ${activeSection === sec.id ? 'active' : ''}" data-sec="${escapeHtml(sec.id)}" style="text-decoration:none;">
            ${escapeHtml(formatSectionLabel(sec.name))} <span class="ok-nav-count">${sec.count}</span>
          </a>
        `;
      }
      navSectionsEl.innerHTML = pillsHtml;
    }

    // Sync Topbar quick-nav links
    document.querySelectorAll('.ok-top-link[data-quick-sec]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-quick-sec') === activeSection);
    });
    const homeTopBtn = document.getElementById('btnHomeTop');
    if (homeTopBtn) homeTopBtn.classList.toggle('active', activeSection === 'all');

    sidebarDirectoryDirty = true;
    if (document.getElementById('directoryBackdrop')?.classList.contains('open')) {
      renderSidebarDirectory(true);
    }

    if (modifiedCountEl) {
      modifiedCountEl.textContent = String(customizedSet.size);
    }
  }

  // ========================================================================
  // RENDER COMPONENT GALLERY BY SECTIONS (ASSETS, CARASOLS, CUBES, ORBS)
  // ========================================================================
  function filterComponent(comp) {
    if (activeSection !== 'all' && comp.section !== activeSection) return false;
    if (activeEngine !== 'ALL' && comp.engine !== activeEngine) return false;
    if (showOnlyModified && !customizedSet.has(comp.id)) return false;
    if (searchQuery) {
      const hay = comp._searchHay || `${comp.name} ${comp.displayTitle} ${comp.section} ${comp.engine}`.toLowerCase();
      if (!hay.includes(searchQuery)) return false;
    }
    return true;
  }

  function createComponentCardHtml(comp) {
    const totalParams = countComponentControls(comp);
    const state = getRuntimeStatePayload(comp);
    const isMod = customizedSet.has(comp.id);

    const ef = state.effects;
    const col = state.colours;

    return `
      <article class="ok-card ${isMod ? 'is-customized' : ''}" data-id="${comp.id}">
        <!-- 4:3 Interactive Showcase Tile (Original Component Only) -->
        <div class="ok-card-media-shell">
          <div class="ok-card-overlay-bar">
            <div class="ok-card-badges">
              <span class="ok-pill-glass">${escapeHtml(comp.name)}</span>
              <span class="ok-pill-glass">${escapeHtml(comp.engine.split(' ')[0])}</span>
              <span class="ok-pill-glass ok-pill-modified">Edited</span>
            </div>
            <div class="ok-card-top-actions">
              <button class="ok-card-float-btn btn-reset-card" title="Reset Component Parameters">
                Reset
              </button>
            </div>
          </div>

          <div class="ok-card-viewport" style="background-color: ${state.colours.backgroundColor};">
            <div class="ok-card-stage-inner" style="transform: perspective(${ef.perspective}px) scale(${ef.scale}) rotateX(${ef.tiltX}deg) rotateY(${ef.tiltY}deg) rotateZ(${ef.rotateZ}deg);">
              <iframe class="ok-card-iframe" data-comp-id="${comp.id}" title="${(comp.displayTitle || comp.name || 'Interactive UI component').replace(/"/g, '&quot;')} preview" sandbox="allow-scripts allow-same-origin" loading="lazy"></iframe>
            </div>
            <div class="ok-card-tint-layer" style="background-color: ${col.tintColor}; opacity: ${(col.tintOpacity / 100).toFixed(2)};"></div>
          </div>
        </div>

        <!-- Inline Quick-Tune Drawer (Expands via Tune button) -->
        <div class="ok-card-quickedit">
          <div class="ok-qe-row">
            <span class="ok-qe-label">Speed</span>
            <input type="range" class="qe-speed-slider" min="0" max="4" step="0.05" value="${state.speeds.animationSpeed}">
            <span class="ok-qe-val qe-speed-val">${Number(state.speeds.animationSpeed).toFixed(2)}x</span>
          </div>
          <div class="ok-qe-row">
            <span class="ok-qe-label">Zoom</span>
            <input type="range" class="qe-scale-slider" min="0.4" max="2.2" step="0.05" value="${state.effects.scale}">
            <span class="ok-qe-val qe-scale-val">${Number(state.effects.scale).toFixed(2)}x</span>
          </div>
          <div class="ok-qe-row">
            <span class="ok-qe-label">Hue</span>
            <input type="range" class="qe-hue-slider" min="-180" max="180" step="1" value="${state.colours.hueRotate}">
            <span class="ok-qe-val qe-hue-val">${state.colours.hueRotate}°</span>
          </div>
          <div class="ok-qe-color-row">
            <div class="ok-qe-color-group">
              <span class="ok-qe-label">BG</span>
              <input type="color" class="qe-bg-color" value="${state.colours.backgroundColor}">
            </div>
            <div class="ok-qe-color-group">
              <span class="ok-qe-label">Glow</span>
              <input type="range" class="qe-glow-slider" min="0" max="50" step="2" value="${state.effects.glowIntensity}" style="width:74px;">
            </div>
          </div>
        </div>

        <!-- Clean Minimalist Metadata Footer Below Preview -->
        <div class="ok-card-footer">
          <div class="ok-card-title-row">
            <h3 class="ok-card-title"><a href="${escapeHtml(getComponentUrl(comp))}" class="ok-card-title-link btn-open-studio">${escapeHtml(comp.displayTitle)}</a></h3>
            <span class="ok-card-param-count">${totalParams} props</span>
          </div>
          <div class="ok-card-actions">
            <a href="${escapeHtml(getComponentUrl(comp))}" class="ok-btn-primary btn-open-studio" style="text-decoration:none;">Customize</a>
            <button class="ok-btn-secondary btn-add-to-canvas" title="Add this component to the Website Design Canvas">+ Canvas</button>
            <button class="ok-btn-secondary btn-toggle-tune" title="Quick inline sliders">Tune</button>
            ${comp.section === 'carasols'
              ? `<button class="ok-btn-secondary btn-open-images">Images</button>`
              : ''
            }
            <button class="ok-btn-secondary btn-download-card ${canUseComponent(comp.id) ? '' : 'ok-btn-locked'}" title="${canUseComponent(comp.id) ? 'Download standalone .html' : 'Create a free account for any 3 components/day, or get the complete license ($4.99 one-time)'}">
              ${canUseComponent(comp.id) ? 'HTML' : `${LOCK_ICON_SVG}<span>HTML</span>`}
            </button>
            <button class="ok-btn-secondary btn-download-tsx ${canUseComponent(comp.id) ? '' : 'ok-btn-locked'}" title="${canUseComponent(comp.id) ? 'Download React TypeScript .tsx' : 'Create a free account for any 3 components/day, or get the complete license ($4.99 one-time)'}">
              ${canUseComponent(comp.id) ? 'TSX' : `${LOCK_ICON_SVG}<span>TSX</span>`}
            </button>
            <button class="ok-btn-secondary btn-copy-framer ${canUseComponent(comp.id) ? '' : 'ok-btn-locked'}" title="${canUseComponent(comp.id) ? 'Copy Framer Code Component (.tsx)' : 'Create a free account for any 3 components/day, or get the complete license ($4.99 one-time)'}">
              ${canUseComponent(comp.id) ? 'Framer' : `${LOCK_ICON_SVG}<span>Framer</span>`}
            </button>
            <button class="ok-btn-secondary btn-open-cli ${canUseComponent(comp.id) ? '' : 'ok-btn-locked'}" title="${canUseComponent(comp.id) ? 'Install via CLI (pnpm, npm, yarn, bun)' : 'Create a free account for any 3 components/day, or get the complete license ($4.99 one-time)'}">
              ${canUseComponent(comp.id) ? 'CLI' : `${LOCK_ICON_SVG}<span>CLI</span>`}
            </button>
            <button class="ok-btn-secondary btn-card-ai-prompt ${canUseComponent(comp.id) ? '' : 'ok-btn-locked'}" title="${canUseComponent(comp.id) ? 'Open AI Remix Prompt (framevault-ui MCP)' : 'Create a free account for any 3 components/day (including MCP prompts), or get the complete license ($4.99 one-time)'}">
              ${canUseComponent(comp.id) ? 'AI Prompt' : `${LOCK_ICON_SVG}<span>AI Prompt</span>`}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  let galleryPlan = []; // [{ sec, comps }]
  let galleryPlanSecIdx = 0;
  let galleryPlanCompIdx = 0;
  let galleryRemainingCount = 0;
  let gallerySentinelObserver = null;
  let galleryDelegationBound = false;
  let suppressGalleryAutoLoadUntil = 0;
  let pendingNavScrollTimer = null;

  function disconnectGallerySentinel() {
    if (gallerySentinelObserver) {
      gallerySentinelObserver.disconnect();
      gallerySentinelObserver = null;
    }
    const oldSentinel = mainSectionsContainer?.querySelector('.ok-gallery-sentinel');
    if (oldSentinel) oldSentinel.remove();
  }

  function appendNextGalleryBatch() {
    if (!mainSectionsContainer) return;
    disconnectGallerySentinel();

    let added = 0;
    const newIframes = [];

    while (galleryPlanSecIdx < galleryPlan.length && added < GALLERY_BATCH_SIZE) {
      const item = galleryPlan[galleryPlanSecIdx];
      const { sec, comps } = item;
      let secEl = document.getElementById(`section-${sec.id}`);
      if (!secEl) {
        const wrapper = document.createElement('section');
        wrapper.className = 'ok-section-block';
        wrapper.id = `section-${sec.id}`;
        wrapper.innerHTML = `
          <div class="ok-section-header">
            <div class="ok-section-title-wrap">
              <a href="${escapeHtml(getCategoryUrl(sec.id))}" class="ok-section-title-link" data-route-sec="${escapeHtml(sec.id)}"><h2 class="ok-section-title">${escapeHtml(formatSectionLabel(sec.name))}</h2></a>
              <span class="ok-section-folder-tag">designs/${escapeHtml(sec.id)}</span>
            </div>
            <a href="${escapeHtml(getCategoryUrl(sec.id))}" class="ok-section-count ok-section-view-link" data-route-sec="${escapeHtml(sec.id)}">${comps.length} components &rarr;</a>
          </div>
          <div class="ok-grid cols-${gridCols}"></div>
        `;
        mainSectionsContainer.appendChild(wrapper);
        secEl = wrapper;
      }

      const gridEl = secEl.querySelector('.ok-grid');
      const take = Math.min(GALLERY_BATCH_SIZE - added, comps.length - galleryPlanCompIdx);
      const slice = comps.slice(galleryPlanCompIdx, galleryPlanCompIdx + take);
      if (slice.length > 0 && gridEl) {
        const htmlChunk = slice.map(c => createComponentCardHtml(c)).join('');
        gridEl.insertAdjacentHTML('beforeend', htmlChunk);
        const startIdx = gridEl.children.length - slice.length;
        for (let i = Math.max(0, startIdx); i < gridEl.children.length; i++) {
          const ifr = gridEl.children[i].querySelector('.ok-card-iframe');
          if (ifr) newIframes.push(ifr);
        }
      }

      galleryPlanCompIdx += take;
      added += take;
      galleryRemainingCount = Math.max(0, galleryRemainingCount - take);

      if (galleryPlanCompIdx >= comps.length) {
        galleryPlanSecIdx++;
        galleryPlanCompIdx = 0;
      }
    }

    // Measure stage dimensions once if not cached, then apply to newly appended iframes
    if (!cachedStageW || !cachedStageH) {
      measureCardStageDimensions();
    }
    if (cachedStageW && cachedStageH) {
      for (let i = 0; i < newIframes.length; i++) {
        applyIframeDimensions(newIframes[i], cachedStageW, cachedStageH);
      }
    }

    if (cardObserver) {
      for (let i = 0; i < newIframes.length; i++) {
        cardObserver.observe(newIframes[i]);
      }
    }

    // Add progressive auto-load sentinel if more components remain
    if (galleryRemainingCount > 0) {
      const sentinel = document.createElement('div');
      sentinel.className = 'ok-gallery-sentinel';
      sentinel.innerHTML = `<button type="button" class="ok-btn-secondary ok-load-more-btn">Load more components (${galleryRemainingCount} remaining)</button>`;
      mainSectionsContainer.appendChild(sentinel);

      if ('IntersectionObserver' in window) {
        gallerySentinelObserver = new IntersectionObserver((entries) => {
          if (Date.now() < suppressGalleryAutoLoadUntil) return;
          if (entries[0]?.isIntersecting) {
            appendNextGalleryBatch();
          }
        }, { rootMargin: '600px 0px' });
        gallerySentinelObserver.observe(sentinel);
      }
    }
  }

  function renderGallery() {
    disconnectGallerySentinel();
    const sectionsToRender = activeSection === 'all'
      ? sections
      : sections.filter(s => s.id === activeSection);

    galleryPlan = [];
    galleryPlanSecIdx = 0;
    galleryPlanCompIdx = 0;
    let totalMatched = 0;

    for (const sec of sectionsToRender) {
      const secComps = components.filter(c => c.section === sec.id && filterComponent(c));
      if (secComps.length === 0) continue;
      totalMatched += secComps.length;
      galleryPlan.push({ sec, comps: secComps });
    }

    galleryRemainingCount = totalMatched;
    cachedStageW = 0;
    cachedStageH = 0;

    if (totalMatched === 0) {
      if (cardObserver) cardObserver.disconnect();
      visibleCardIds.clear();
      activeWebGLIds.length = 0;
      activeNonWebGLIds.length = 0;
      mainSectionsContainer.innerHTML = `
        <div class="ok-hero" style="justify-content:center;text-align:center;padding:64px 24px;">
          <div class="ok-hero-text" style="align-items:center;">
            <h2 class="ok-hero-title" style="font-size:28px;">No matching components</h2>
            <p class="ok-hero-subtitle">Try clearing your search query or switching category tabs.</p>
          </div>
        </div>
      `;
      return;
    }

    mainSectionsContainer.innerHTML = '';
    bindGalleryCardEvents();
    setupInteractiveCardObserver();
    appendNextGalleryBatch();
  }

  function applyIframeDimensions(iframeEl, w, h) {
    if (!iframeEl) return;
    const safeW = w || 400;
    const safeH = h || 300;
    const virtualW = 1200;
    const virtualH = Math.max(675, Math.round((virtualW * safeH) / safeW));
    const scale = safeW / virtualW;
    iframeEl.style.width = virtualW + 'px';
    iframeEl.style.height = virtualH + 'px';
    iframeEl.style.transform = `scale(${scale})`;
  }

  function measureCardStageDimensions() {
    const firstStage = mainSectionsContainer?.querySelector('.ok-card-stage-inner');
    if (!firstStage) return false;
    const rect = firstStage.getBoundingClientRect();
    if (!rect.width) return false;
    cachedStageW = rect.width;
    cachedStageH = rect.height;
    return true;
  }

  function scaleCardIframe(stageInner, iframeEl) {
    if (!iframeEl) return;
    if (cachedStageW && cachedStageH) {
      applyIframeDimensions(iframeEl, cachedStageW, cachedStageH);
      return;
    }
    if (!stageInner) return;
    const rect = stageInner.getBoundingClientRect();
    if (rect.width) {
      cachedStageW = rect.width;
      cachedStageH = rect.height;
      applyIframeDimensions(iframeEl, rect.width, rect.height);
    }
  }

  // Batch layout reads: measure once instead of forced synchronous reflows per card
  function scaleAllCardIframes() {
    cachedStageW = 0;
    cachedStageH = 0;
    if (!measureCardStageDimensions()) return;
    mainSectionsContainer.querySelectorAll('.ok-card-iframe').forEach(ifr => {
      applyIframeDimensions(ifr, cachedStageW, cachedStageH);
    });
  }

  function bindGalleryCardEvents() {
    if (galleryDelegationBound || !mainSectionsContainer) return;
    galleryDelegationBound = true;

    mainSectionsContainer.addEventListener('click', (e) => {
      const loadMoreBtn = e.target.closest('.ok-load-more-btn');
      if (loadMoreBtn) {
        appendNextGalleryBatch();
        return;
      }

      const cardEl = e.target.closest('.ok-card');
      if (!cardEl) return;
      const compId = cardEl.getAttribute('data-id');
      const comp = compMap.get(compId);
      if (!comp) return;

      if (e.target.closest('.btn-reset-card')) {
        resetComponentToDefault(comp);
        const iframeEl = cardEl.querySelector('.ok-card-iframe');
        if (iframeEl && iframeEl.getAttribute('src')) {
          mountPreviewIframe(iframeEl, comp, false);
        }
        updateGridCardVisuals(comp);
        updateModifiedCountBadge();
        showToast(`Reset ${comp.name} to defaults`);
        return;
      }
      if (e.target.closest('.btn-open-studio')) {
        if (!isPlainLeftClick(e)) return;
        e.preventDefault();
        openStudio(comp.id);
        return;
      }
      if (e.target.closest('.btn-add-to-canvas')) {
        if (window.FrameVaultCanvas && typeof window.FrameVaultCanvas.addComponent === 'function') {
          window.FrameVaultCanvas.addComponent(comp.id, { scrollToCanvas: true });
        } else {
          document.getElementById('canvasSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
      const tuneBtn = e.target.closest('.btn-toggle-tune');
      if (tuneBtn) {
        const open = cardEl.classList.toggle('is-tuned');
        tuneBtn.classList.toggle('active', open);
        if (open) ensureComponentParams(comp);
        return;
      }
      if (e.target.closest('.btn-open-images')) {
        openStudio(comp.id, 'images');
        return;
      }
      if (e.target.closest('.btn-download-card')) {
        exportComponentHtml(comp, 'html');
        return;
      }
      if (e.target.closest('.btn-download-tsx')) {
        exportComponentHtml(comp, 'tsx');
        return;
      }
      if (e.target.closest('.btn-copy-framer')) {
        handleCardFramerAction(comp, e);
        return;
      }
      if (e.target.closest('.btn-open-cli')) {
        const launchCli = () => {
          studioCodeFormat = 'cli';
          studioStageMode = 'split';
          document.querySelectorAll('[data-code-format]').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-code-format') === 'cli');
          });
          document.querySelectorAll('[data-stage-mode]').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-stage-mode') === 'split');
          });
          if (studioStagePane) {
            studioStagePane.classList.remove('mode-live', 'mode-code', 'mode-split');
            studioStagePane.classList.add('mode-split');
          }
          openStudio(comp.id);
        };
        if (!canUseComponent(comp.id)) {
          promptAccessForComponent(comp.id, launchCli);
        } else {
          launchCli();
        }
        return;
      }
      if (e.target.closest('.btn-card-ai-prompt')) {
        openAiPromptModal(comp);
        return;
      }
      if (e.target.closest('.btn-open-figma')) {
        openFigmaModal(comp);
      }
    });

    mainSectionsContainer.addEventListener('input', async (e) => {
      const target = e.target;
      if (!target || target.tagName !== 'INPUT') return;
      const cardEl = target.closest('.ok-card');
      if (!cardEl) return;
      const compId = cardEl.getAttribute('data-id');
      const comp = compMap.get(compId);
      if (!comp) return;

      const isSpeed = target.classList.contains('qe-speed-slider');
      const isScale = target.classList.contains('qe-scale-slider');
      const isHue = target.classList.contains('qe-hue-slider');
      const isBg = target.classList.contains('qe-bg-color');
      const isGlow = target.classList.contains('qe-glow-slider');
      if (!isSpeed && !isScale && !isHue && !isBg && !isGlow) return;

      const rawVal = target.value;
      await ensureComponentParams(comp);
      if (!comp.controlParameterSet) return;

      if (isSpeed) comp.controlParameterSet.speeds.animationSpeed.value = parseFloat(rawVal);
      else if (isScale) comp.controlParameterSet.effects.scale.value = parseFloat(rawVal);
      else if (isHue) comp.controlParameterSet.colours.hueRotate.value = parseInt(rawVal, 10);
      else if (isBg) comp.controlParameterSet.colours.backgroundColor.value = rawVal;
      else if (isGlow) comp.controlParameterSet.effects.glowIntensity.value = parseInt(rawVal, 10);

      customizedSet.add(comp.id);
      updateGridCardVisuals(comp);
      updateModifiedCountBadge();
    });
  }

  let cardObserver = null;
  const visibleCardIds = new Set();
  function setupInteractiveCardObserver() {
    if (cardObserver) cardObserver.disconnect();
    visibleCardIds.clear();
    activeWebGLIds.length = 0;
    activeNonWebGLIds.length = 0;

    const evictFromPool = (pool, cap, compId) => {
      while (pool.length >= cap) {
        const evictIdx = pool.findIndex(id => !visibleCardIds.has(id) && id !== compId);
        const victimIdx = evictIdx !== -1 ? evictIdx : 0;
        const victimId = pool.splice(victimIdx, 1)[0];
        const victimEl = mainSectionsContainer.querySelector(`.ok-card-iframe[data-comp-id="${victimId}"]`);
        if (victimEl) victimEl.removeAttribute('src');
      }
      pool.push(compId);
    };

    const mountInteractiveCard = (iframeEl) => {
      if (!iframeEl) return;
      const compId = iframeEl.getAttribute('data-comp-id');
      const comp = compMap.get(compId);
      if (!comp) return;
      const stageInner = iframeEl.closest('.ok-card-stage-inner');
      scaleCardIframe(stageInner, iframeEl);

      if (iframeEl.getAttribute('src')) {
        if (!studioCompId) setIframePaused(iframeEl, false);
        return;
      }

      const isWebGL = comp.engine.indexOf('WEBGL') !== -1;
      if (isWebGL) {
        evictFromPool(activeWebGLIds, MAX_ACTIVE_WEBGL_IFRAMES, compId);
      } else {
        evictFromPool(activeNonWebGLIds, MAX_ACTIVE_OTHER_IFRAMES, compId);
      }

      mountPreviewIframe(iframeEl, comp, customizedSet.has(comp.id));
    };

    const scheduleIdleMount = (fn) => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(() => fn(), { timeout: 220 });
      } else {
        setTimeout(fn, 40);
      }
    };

    cardObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const ifr = entry.target;
        const compId = ifr.getAttribute('data-comp-id');
        if (entry.isIntersecting) {
          if (compId) visibleCardIds.add(compId);
          // Defer heavy WebGL/3D iframe mounts until idle so initial LCP stays fast
          scheduleIdleMount(() => {
            if (!compId || visibleCardIds.has(compId)) {
              mountInteractiveCard(ifr);
            }
          });
        } else {
          if (compId) visibleCardIds.delete(compId);
          setIframePaused(ifr, true);
        }
      });
    }, { rootMargin: '60px 0px', threshold: 0.01 });
  }

  // ========================================================================
  // RESET COMPONENT TO DEFAULT
  // ========================================================================
  function resetComponentToDefault(comp) {
    if (!comp || comp.locked || !comp.controlParameterSet) return;
    const cps = comp.controlParameterSet;
    Object.values(cps.speeds).forEach(p => {
      if (Array.isArray(p)) p.forEach(item => { item.value = item.defaultValue; });
      else if (p && typeof p === 'object' && 'defaultValue' in p) p.value = p.defaultValue;
    });
    Object.values(cps.effects).forEach(p => {
      if (Array.isArray(p)) p.forEach(item => { item.value = item.defaultValue; });
      else if (p && typeof p === 'object' && 'defaultValue' in p) p.value = p.defaultValue;
    });
    Object.values(cps.colours).forEach(p => {
      if (Array.isArray(p)) p.forEach(item => { item.value = item.defaultValue; });
      else if (p && typeof p === 'object' && 'defaultValue' in p) p.value = p.defaultValue;
    });
    Object.values(cps.htmlProperties).forEach(p => {
      if (Array.isArray(p)) {
        p.forEach(item => {
          if ('defaultValue' in item) item.value = item.defaultValue;
          if (Array.isArray(item.props)) {
            item.props.forEach(pr => { pr.value = pr.defaultValue; });
          }
        });
      } else if (p && typeof p === 'object' && 'defaultValue' in p) {
        p.value = p.defaultValue;
      }
    });
    customizedSet.delete(comp.id);
  }

  // ========================================================================
  // PARAMETRIC STUDIO MODAL (Full Non-AI Speeds, Effects, Colours & HTML Props)
  // ========================================================================
  function getRelatedClientComponents(comp, limit = 6) {
    if (!comp || components.length <= 1) return [];
    const inSec = components.filter(c => c.section === comp.section);
    const posInSec = Math.max(0, inSec.findIndex(c => c.id === comp.id));
    const rotated = [];
    for (let offset = 1; offset < inSec.length; offset++) {
      rotated.push(inSec[(posInSec + offset) % inSec.length]);
    }
    const sameEngine = rotated.filter(c => c.engine === comp.engine);
    const diffEngine = rotated.filter(c => c.engine !== comp.engine);
    const picked = [];
    const seen = new Set([comp.id]);
    for (const cand of [...sameEngine, ...diffEngine]) {
      if (picked.length >= limit) break;
      if (!seen.has(cand.id)) {
        seen.add(cand.id);
        picked.push(cand);
      }
    }
    if (picked.length < limit) {
      const posAll = Math.max(0, components.findIndex(c => c.id === comp.id));
      for (let offset = 1; offset < components.length && picked.length < limit; offset++) {
        const cand = components[(posAll + offset) % components.length];
        if (!seen.has(cand.id)) {
          seen.add(cand.id);
          picked.push(cand);
        }
      }
    }
    return picked;
  }

  function renderStudioRelatedBar(comp) {
    const barEl = document.getElementById('studioRelatedBar');
    if (!barEl || !comp) return;
    const related = getRelatedClientComponents(comp, 6);
    const secLabel = formatSectionLabel(comp.section);
    const catUrl = getCategoryUrl(comp.section);
    barEl.innerHTML = `
      <div class="ok-studio-rel-head">
        <span class="ok-studio-rel-title">Explore More in ${escapeHtml(secLabel)}</span>
        <a href="${escapeHtml(catUrl)}" class="ok-studio-rel-all" data-route-sec="${escapeHtml(comp.section)}">All ${escapeHtml(secLabel)} &rarr;</a>
      </div>
      <div class="ok-studio-rel-chips">
        ${related.map(rel => `
          <a href="${escapeHtml(getComponentUrl(rel))}" class="ok-studio-rel-chip" data-studio-comp="${escapeHtml(rel.id)}" title="${escapeHtml(rel.displayTitle || rel.name)}">
            <span class="ok-studio-rel-name">${escapeHtml(rel.name)}</span>
            <span class="ok-studio-rel-engine">${escapeHtml(rel.engine.split(' ')[0])}</span>
          </a>
        `).join('')}
      </div>
    `;
  }

  async function openStudio(compId, initialTab = null, options = {}) {
    const comp = compMap.get(compId);
    if (!comp) return;
    const historyMode = options.historyMode || 'push';
    const isNewOpen = studioCompId !== compId;
    if (isNewOpen || options.forceTrack) {
      trackAnalyticsEvent('component_view', compId, getComponentUrl(comp));
    }
    studioCompId = compId;
    studioBackdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
    pauseAllGalleryIframes(true);

    syncHeroAndSpotlightForRoute('component', activeSection, comp);
    if (historyMode !== 'none') {
      commitRouteUrl(
        getComponentUrl(comp),
        { fvType: 'component', compId: comp.id, section: activeSection },
        buildComponentPageTitle(comp),
        historyMode
      );
    }

    if (studioControlsScroll && !comp.controlParameterSet) {
      studioControlsScroll.innerHTML = '<div style="padding:20px;color:var(--text-muted);font-size:13px;">Loading controls...</div>';
    }
    await ensureComponentParams(comp);
    if (studioCompId !== compId) return;

    if (initialTab) {
      studioTab = initialTab;
    } else if (studioTab === 'images' && !(comp.controlParameterSet?.htmlProperties?.imageSlots || []).length) {
      studioTab = 'speeds';
    }

    mountStudioComponent(comp);
  }

  function closeStudio(options = {}) {
    const historyMode = options.historyMode || 'push';
    studioBackdrop.classList.remove('open');
    document.body.style.overflow = '';
    if (studioIframe) {
      studioIframe.removeAttribute('src');
    }
    if (studioCompId) {
      const comp = compMap.get(studioCompId);
      if (comp) updateGridCardVisuals(comp);
    }
    studioCompId = null;
    pauseAllGalleryIframes(false);
    if (historyMode !== 'none') {
      const returnPath = getCategoryUrl(activeSection);
      const returnType = activeSection && activeSection !== 'all' ? 'category' : 'home';
      syncHeroAndSpotlightForRoute(returnType, activeSection, null);
      commitRouteUrl(
        returnPath,
        { fvType: returnType, section: activeSection },
        buildCategoryPageTitle(activeSection),
        historyMode
      );
    }
    window.dispatchEvent(new Event('ok-studio-closed'));
  }

  async function mountStudioComponent(comp) {
    if (!comp.controlParameterSet) {
      await ensureComponentParams(comp);
      if (studioCompId !== comp.id) return;
    }
    const hasImagesTab = (comp.controlParameterSet?.htmlProperties?.imageSlots || []).length > 0;
    const tabsContainer = document.getElementById('studioCtrlTabs');
    const tabImagesBtn = document.getElementById('tabImagesBtn');
    if (tabsContainer && tabImagesBtn) {
      tabImagesBtn.style.display = hasImagesTab ? '' : 'none';
      tabsContainer.classList.toggle('has-images', hasImagesTab);
    }
    if (!hasImagesTab && studioTab === 'images') {
      studioTab = 'speeds';
    }
    document.querySelectorAll('[data-studio-tab]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-studio-tab') === studioTab);
    });

    const idx = Math.max(0, components.findIndex(c => c.id === comp.id));
    const prevComp = components[(idx - 1 + components.length) % components.length];
    const nextComp = components[(idx + 1) % components.length];
    const prevBtn = document.getElementById('studioPrevBtn');
    const nextBtn = document.getElementById('studioNextBtn');
    if (prevBtn && prevComp) prevBtn.setAttribute('href', getComponentUrl(prevComp));
    if (nextBtn && nextComp) nextBtn.setAttribute('href', getComponentUrl(nextComp));

    studioCompTitle.innerHTML = `
      <a href="${escapeHtml(getCategoryUrl(comp.section))}" class="ok-badge-folder ok-studio-cat-link" data-route-sec="${escapeHtml(comp.section)}" title="Browse all ${escapeHtml(formatSectionLabel(comp.section))} components">${escapeHtml(comp.section.toUpperCase())} / ${escapeHtml(comp.name.toUpperCase())}</a>
      <span>${escapeHtml(comp.displayTitle)}</span>
      <span class="ok-badge-engine">${escapeHtml(comp.engine)}</span>
    `;

    // Mount live server-rendered preview iframe
    studioBackdropPreset = 'none';
    applyStudioBlendPreview(comp);
    mountPreviewIframe(studioIframe, comp, customizedSet.has(comp.id));
    updateStudioCodeView(comp, true);
    renderStudioControls(comp);
    renderStudioRelatedBar(comp);
  }

  function renderStudioCliView(data) {
    const cmdEl = document.getElementById('studioCliCmdText');
    const targetEl = document.getElementById('studioCliTargetPill');
    const customBadgeEl = document.getElementById('studioCliCustomBadge');
    const usageEl = document.getElementById('studioCliUsagePre');

    document.querySelectorAll('[data-cli-pm]').forEach(btn => {
      const active = btn.getAttribute('data-cli-pm') === studioCliPm;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (!data || !data.commands) {
      if (cmdEl) cmdEl.textContent = 'Generating CLI install command...';
      if (usageEl) usageEl.textContent = '';
      if (customBadgeEl) customBadgeEl.style.display = 'none';
      return;
    }

    if (cmdEl) {
      cmdEl.textContent = data.commands[studioCliPm] || data.commands.pnpm || '';
    }
    if (targetEl) {
      targetEl.textContent = data.targetPath || `components/framevault/${data.filename || 'Component.tsx'}`;
    }
    if (customBadgeEl) {
      customBadgeEl.style.display = data.customized ? 'inline-flex' : 'none';
    }
    if (usageEl) {
      usageEl.textContent = data.usageSnippet || '';
    }
  }

  function updateStudioCodeView(comp, immediate = false) {
    if (!studioCodePre) return;
    const isCli = studioCodeFormat === 'cli';
    const isFramer = studioCodeFormat === 'framer';
    const isTsx = studioCodeFormat === 'tsx';
    const cliPane = document.getElementById('studioCliPane');
    if (cliPane) cliPane.style.display = isCli ? 'flex' : 'none';
    studioCodePre.style.display = isCli ? 'none' : '';

    const headerTitle = document.getElementById('studioCodeHeaderTitle');
    if (headerTitle) {
      headerTitle.textContent = isCli
        ? 'Install via CLI (pnpm · npm · yarn · bun)'
        : isFramer
          ? 'Generated Framer Code Component (.framer.tsx)'
          : isTsx
            ? 'Generated TypeScript + React (.tsx) Component'
            : 'Generated Standalone HTML Output';
    }
    const lockOverlay = document.getElementById('studioCodeLockOverlay');
    const stagePane = document.getElementById('studioStagePane');
    const codeVisible = stagePane && (stagePane.classList.contains('mode-code') || stagePane.classList.contains('mode-split'));
    if (!canUseComponent(comp.id)) {
      if (lockOverlay) lockOverlay.classList.remove('hidden');
      if (isCli) {
        studioCliData = null;
        const slugHint = String(comp.id || comp.name || 'component').replace(/__/g, '-').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
        const originHint = window.location.origin || 'https://framevault.dev';
        const placeholderUrl = `${originHint}/r/${slugHint}.json`;
        renderStudioCliView({
          targetPath: `components/framevault/${comp.name || 'Component'}.tsx`,
          customized: false,
          commands: {
            pnpm: `pnpm dlx shadcn@latest add ${placeholderUrl}`,
            npm: `npx shadcn@latest add ${placeholderUrl}`,
            yarn: `yarn dlx shadcn@latest add ${placeholderUrl}`,
            bun: `bunx --bun shadcn@latest add ${placeholderUrl}`
          },
          usageSnippet: `// Sign in for 3 free components/day or unlock the complete license (${accessState.price || '$4.99'} one-time) to copy your CLI command.`
        });
      } else {
        studioCodePre.textContent = (isTsx || isFramer)
          ? `// Create a free account for any 3 components/day, or get the complete license (${accessState.price || '$4.99'} one-time, not monthly) for unlimited ${isFramer ? 'Framer Code Component' : 'React TypeScript (.tsx)'} source`
          : `<!-- Create a free account for any 3 components/day, or get the complete license (${accessState.price || '$4.99'} one-time, not monthly) for unlimited HTML source -->`;
      }
      return;
    }

    if (lockOverlay) lockOverlay.classList.add('hidden');
    if (!codeVisible && !accessState.unlocked) {
      if (isCli) {
        studioCliData = null;
        renderStudioCliView(null);
        const cmdEl = document.getElementById('studioCliCmdText');
        if (cmdEl) cmdEl.textContent = 'Switch to Split or Code view to generate CLI command (uses 1 of your 3 daily free components).';
      } else {
        studioCodePre.textContent = isTsx || isFramer
          ? '// Switch to Split or Code view to inspect source (uses 1 of your 3 daily free components).'
          : '<!-- Switch to Split or Code view to inspect source (uses 1 of your 3 daily free components). -->';
      }
      return;
    }

    const runFetch = async () => {
      const seq = ++sourceFetchSeq;
      const fmt = studioCodeFormat;
      try {
        if (fmt === 'cli') {
          const cliResult = await fetchCliInstall(comp);
          if (seq !== sourceFetchSeq || studioCompId !== comp.id || fmt !== studioCodeFormat) return;
          if (cliResult.locked) {
            if (!cliResult.dailyLimitReached) {
              accessState.unlocked = false;
            }
            syncAccessUI();
            return;
          }
          studioCliData = cliResult;
          renderStudioCliView(cliResult);
          return;
        }
        const result = await fetchLicensedSource(comp, fmt);
        if (seq !== sourceFetchSeq || studioCompId !== comp.id || fmt !== studioCodeFormat) return;
        if (result.locked) {
          accessState.unlocked = false;
          syncAccessUI();
          return;
        }
        studioCodePre.textContent = result.code || result.html;
      } catch (_) {
        if (seq === sourceFetchSeq) {
          if (fmt === 'cli') {
            const cmdEl = document.getElementById('studioCliCmdText');
            if (cmdEl) cmdEl.textContent = 'Unable to generate CLI command from server';
          } else {
            studioCodePre.textContent = isTsx
              ? '// Unable to load React TypeScript source from server'
              : '<!-- Unable to load component source from server -->';
          }
        }
      }
    };

    clearTimeout(sourceFetchTimer);
    if (immediate) {
      if (isCli) {
        studioCliData = null;
        renderStudioCliView(null);
      } else {
        studioCodePre.textContent = isTsx
          ? '// Compiling customized TypeScript + React (.tsx) on server...'
          : '<!-- Compiling customized HTML on server... -->';
      }
      runFetch();
    } else {
      sourceFetchTimer = setTimeout(runFetch, 180);
    }
  }

  function pushLiveUpdateToStudio(comp, requiresRecompile = false) {
    customizedSet.add(comp.id);
    updateStudioCodeView(comp, false);
    updateGridCardVisuals(comp);
    renderNavigation();

    if (requiresRecompile) {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => {
        if (studioIframe) {
          mountPreviewIframe(studioIframe, comp, true);
        }
      }, 150);
    } else if (studioIframe && studioIframe.contentWindow) {
      const state = getRuntimeStatePayload(comp);
      studioIframe.contentWindow.postMessage({ type: 'ORIGINKIT_UPDATE_STATE', state }, window.location.origin);
    }
  }

  // Build HTML for a Slider Control
  function buildSliderFieldHtml(id, label, val, min, max, step, unit = '', isRecompile = false) {
    if (ctrlSearchQuery && !label.toLowerCase().includes(ctrlSearchQuery.toLowerCase())) return '';
    return `
      <div class="ok-ctrl-field" data-ctrl-id="${id}" data-recompile="${isRecompile}">
        <div class="ok-ctrl-label-row">
          <label class="ok-ctrl-label">${escapeHtml(label)}</label>
          <span class="ok-ctrl-val-badge" id="badge-${id}">${val}${unit}</span>
        </div>
        <div class="ok-ctrl-slider-row">
          <input type="range" class="ctrl-range-input" data-id="${id}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${val}">
          <input type="number" class="ok-ctrl-num-input ctrl-num-input" data-id="${id}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${val}">
        </div>
      </div>
    `;
  }

  function buildToggleFieldHtml(id, label, val) {
    if (ctrlSearchQuery && !label.toLowerCase().includes(ctrlSearchQuery.toLowerCase())) return '';
    return `
      <div class="ok-ctrl-toggle-row" data-ctrl-id="${id}">
        <span class="ok-ctrl-label">${escapeHtml(label)}</span>
        <button class="ok-toggle-btn ctrl-toggle-btn ${val ? 'on' : ''}" data-id="${id}">
          ${val ? 'ENABLED' : 'DISABLED'}
        </button>
      </div>
    `;
  }

  function buildColorFieldHtml(id, label, val, isRecompile = false) {
    if (ctrlSearchQuery && !label.toLowerCase().includes(ctrlSearchQuery.toLowerCase())) return '';
    return `
      <div class="ok-ctrl-field" data-ctrl-id="${id}" data-recompile="${isRecompile}">
        <div class="ok-ctrl-label-row">
          <label class="ok-ctrl-label">${escapeHtml(label)}</label>
          <span class="ok-ctrl-val-badge" id="badge-${id}">${val.toUpperCase()}</span>
        </div>
        <div class="ok-color-picker-row">
          <input type="color" class="ctrl-color-input" data-id="${id}" value="${val}">
          <input type="text" class="ok-ctrl-text-input ctrl-color-hex" data-id="${id}" value="${val.toUpperCase()}">
        </div>
      </div>
    `;
  }

  function buildTextFieldHtml(id, label, val, isRecompile = false) {
    if (ctrlSearchQuery && !label.toLowerCase().includes(ctrlSearchQuery.toLowerCase())) return '';
    return `
      <div class="ok-ctrl-field" data-ctrl-id="${id}" data-recompile="${isRecompile}">
        <div class="ok-ctrl-label-row">
          <label class="ok-ctrl-label">${escapeHtml(label)}</label>
        </div>
        <input type="text" class="ok-ctrl-text-input ctrl-text-input" data-id="${id}" value="${escapeHtml(val)}">
      </div>
    `;
  }

  function buildSelectFieldHtml(id, label, val, options) {
    if (ctrlSearchQuery && !label.toLowerCase().includes(ctrlSearchQuery.toLowerCase())) return '';
    return `
      <div class="ok-ctrl-field" data-ctrl-id="${id}">
        <div class="ok-ctrl-label-row">
          <label class="ok-ctrl-label">${escapeHtml(label)}</label>
        </div>
        <select class="ok-ctrl-select ctrl-select-input" data-id="${id}">
          ${options.map(opt => `<option value="${escapeHtml(opt)}" ${opt === val ? 'selected' : ''}>${escapeHtml(opt.toUpperCase())}</option>`).join('')}
        </select>
      </div>
    `;
  }

  function renderStudioControls(comp) {
    const cps = comp.controlParameterSet;
    let html = '';

    // TAB 1: SPEEDS & MOTION
    if (studioTab === 'speeds') {
      const sp = cps.speeds;
      html += `
        <div class="ok-ctrl-section">
          <div class="ok-ctrl-section-title">
            <span>UNIVERSAL SPEED &amp; PLAYBACK</span>
            <span>REALTIME 60FPS</span>
          </div>
          ${buildSliderFieldHtml('sp_animationSpeed', sp.animationSpeed.label, sp.animationSpeed.value, sp.animationSpeed.min, sp.animationSpeed.max, sp.animationSpeed.step, 'x')}
          ${buildToggleFieldHtml('sp_autoPlay', sp.autoPlay.label, sp.autoPlay.value)}
          ${buildToggleFieldHtml('sp_reverseDirection', sp.reverseDirection.label, sp.reverseDirection.value)}
          ${buildToggleFieldHtml('sp_autoDrive', sp.autoDrive.label, sp.autoDrive.value)}
          ${buildSliderFieldHtml('sp_dragSensitivity', sp.dragSensitivity.label, sp.dragSensitivity.value, sp.dragSensitivity.min, sp.dragSensitivity.max, sp.dragSensitivity.step, 'x')}
          ${buildSliderFieldHtml('sp_motionSmoothing', sp.motionSmoothing.label, sp.motionSmoothing.value, sp.motionSmoothing.min, sp.motionSmoothing.max, sp.motionSmoothing.step, 'x')}
        </div>
      `;

      if (sp.componentSpeeds.length > 0) {
        html += `
          <div class="ok-ctrl-section">
            <div class="ok-ctrl-section-title">
              <span>COMPONENT-SPECIFIC SPEED PARAMS</span>
              <span>${sp.componentSpeeds.length} PARAMS</span>
            </div>
            ${sp.componentSpeeds.map((p, idx) =>
              buildSliderFieldHtml(`csp_${idx}`, p.label, p.value, p.min, p.max, p.step, '', true)
            ).join('')}
          </div>
        `;
      }
    }

    // TAB 2: EFFECTS & 3D GEOMETRY
    else if (studioTab === 'effects') {
      const ef = cps.effects;
      html += `
        <div class="ok-ctrl-section">
          <div class="ok-ctrl-section-title">
            <span>3D STAGE TRANSFORM &amp; OPTICS</span>
            <span>LIVE MATRIX</span>
          </div>
          ${buildSliderFieldHtml('ef_scale', ef.scale.label, ef.scale.value, ef.scale.min, ef.scale.max, ef.scale.step, 'x')}
          ${buildSliderFieldHtml('ef_perspective', ef.perspective.label, ef.perspective.value, ef.perspective.min, ef.perspective.max, ef.perspective.step, 'px')}
          ${buildSliderFieldHtml('ef_tiltX', ef.tiltX.label, ef.tiltX.value, ef.tiltX.min, ef.tiltX.max, ef.tiltX.step, '°')}
          ${buildSliderFieldHtml('ef_tiltY', ef.tiltY.label, ef.tiltY.value, ef.tiltY.min, ef.tiltY.max, ef.tiltY.step, '°')}
          ${buildSliderFieldHtml('ef_rotateZ', ef.rotateZ.label, ef.rotateZ.value, ef.rotateZ.min, ef.rotateZ.max, ef.rotateZ.step, '°')}
        </div>

        <div class="ok-ctrl-section">
          <div class="ok-ctrl-section-title">
            <span>POST-PROCESSING &amp; SHADER FX</span>
            <span>SVG + GPU</span>
          </div>
          ${buildSliderFieldHtml('ef_glowIntensity', ef.glowIntensity.label, ef.glowIntensity.value, ef.glowIntensity.min, ef.glowIntensity.max, ef.glowIntensity.step, 'px')}
          ${buildColorFieldHtml('ef_glowColor', ef.glowColor.label, ef.glowColor.value)}
          ${buildSliderFieldHtml('ef_blur', ef.blur.label, ef.blur.value, ef.blur.min, ef.blur.max, ef.blur.step, 'px')}
          ${buildSliderFieldHtml('ef_liquidDistortion', ef.liquidDistortion.label, ef.liquidDistortion.value, ef.liquidDistortion.min, ef.liquidDistortion.max, ef.liquidDistortion.step, '')}
          ${buildSliderFieldHtml('ef_liquidFrequency', ef.liquidFrequency.label, ef.liquidFrequency.value, ef.liquidFrequency.min, ef.liquidFrequency.max, ef.liquidFrequency.step, '')}
          ${buildSliderFieldHtml('ef_vignette', ef.vignette.label, ef.vignette.value, ef.vignette.min, ef.vignette.max, ef.vignette.step, '%')}
        </div>
      `;

      if (ef.componentEffects.length > 0) {
        html += `
          <div class="ok-ctrl-section">
            <div class="ok-ctrl-section-title">
              <span>COMPONENT GEOMETRY &amp; SHADER CONSTANTS</span>
              <span>${ef.componentEffects.length} PARAMS</span>
            </div>
            ${ef.componentEffects.map((p, idx) =>
              buildSliderFieldHtml(`cef_${idx}`, `${p.label} (${p.key})`, p.value, p.min, p.max, p.step, '', true)
            ).join('')}
          </div>
        `;
      }
    }

    // TAB 3: COLOURS & PALETTE
    else if (studioTab === 'colours') {
      const col = cps.colours;
      const currentBlend = cps.htmlProperties.mixBlendMode?.value || 'normal';
      const currentBlendOn = Boolean(col.blendIntoBg?.value);
      const currentFeather = Number(cps.effects.edgeFeather?.value || 0);
      const isAssetOrOrb = comp.section === 'orbs' || comp.section === 'assets' || comp.section === 'cubes';
      html += `
        <div class="ok-ctrl-section">
          <div class="ok-ctrl-section-title">
            <span>BLEND INTO BACKGROUND</span>
            <span>${isAssetOrOrb ? 'ORBS &amp; ASSETS' : 'COMPOSITING'}</span>
          </div>
          <div class="ok-preset-grid">
            <button class="ok-preset-btn ${!currentBlendOn && currentBlend === 'normal' && currentFeather === 0 ? 'active' : ''}" data-blend-preset="off">
              <span class="ok-preset-swatch" style="background:#1f2937;"></span> OPAQUE (OFF)
            </button>
            <button class="ok-preset-btn ${currentBlend === 'screen' ? 'active' : ''}" data-blend-preset="screen">
              <span class="ok-preset-swatch" style="background:radial-gradient(circle,#38bdf8,#09090d);"></span> DARK BG (SCREEN)
            </button>
            <button class="ok-preset-btn ${currentBlend === 'plus-lighter' ? 'active' : ''}" data-blend-preset="plus-lighter">
              <span class="ok-preset-swatch" style="background:radial-gradient(circle,#a855f7,#09090d);"></span> ADDITIVE GLOW
            </button>
            <button class="ok-preset-btn ${currentBlend === 'multiply' ? 'active' : ''}" data-blend-preset="multiply">
              <span class="ok-preset-swatch" style="background:linear-gradient(135deg,#f8fafc,#94a3b8);"></span> LIGHT BG (MULTIPLY)
            </button>
            <button class="ok-preset-btn ${currentBlendOn && currentBlend === 'normal' && currentFeather > 0 ? 'active' : ''}" data-blend-preset="feather">
              <span class="ok-preset-swatch" style="background:radial-gradient(circle,#ffffff 35%,transparent 75%); border:1px solid #555;"></span> SOFT EDGE FEATHER
            </button>
          </div>
          ${buildSliderFieldHtml('ef_edgeFeather', 'Edge Feather Mask', currentFeather, 0, 100, 1, '%')}
          <div class="ok-ctrl-section-title" style="margin-top:10px; opacity:0.8;">
            <span>PREVIEW BACKDROP (STUDIO TEST)</span>
            <span>LIVE</span>
          </div>
          <div class="ok-preset-grid">
            <button class="ok-preset-btn ${studioBackdropPreset === 'none' ? 'active' : ''}" data-stage-backdrop="none">
              <span class="ok-preset-swatch" style="background:#0a0a0e;"></span> DEFAULT
            </button>
            <button class="ok-preset-btn ${studioBackdropPreset === 'dark-grad' ? 'active' : ''}" data-stage-backdrop="dark-grad">
              <span class="ok-preset-swatch" style="background:linear-gradient(135deg,#090b1a,#1a103c,#061826);"></span> DARK HERO
            </button>
            <button class="ok-preset-btn ${studioBackdropPreset === 'indigo' ? 'active' : ''}" data-stage-backdrop="indigo">
              <span class="ok-preset-swatch" style="background:radial-gradient(circle at 20% 20%,#4f46e5,#0f172a 70%);"></span> INDIGO MESH
            </button>
            <button class="ok-preset-btn ${studioBackdropPreset === 'light-paper' ? 'active' : ''}" data-stage-backdrop="light-paper">
              <span class="ok-preset-swatch" style="background:linear-gradient(135deg,#f8fafc,#e2e8f0);"></span> LIGHT SAAS
            </button>
            <button class="ok-preset-btn ${studioBackdropPreset === 'warm-sand' ? 'active' : ''}" data-stage-backdrop="warm-sand">
              <span class="ok-preset-swatch" style="background:linear-gradient(135deg,#fef3c7,#fde68a,#f5d0fe);"></span> WARM PAPER
            </button>
            <button class="ok-preset-btn ${studioBackdropPreset === 'sunset' ? 'active' : ''}" data-stage-backdrop="sunset">
              <span class="ok-preset-swatch" style="background:linear-gradient(135deg,#ff512f,#dd2476,#1e1b4b);"></span> SUNSET MESH
            </button>
          </div>
        </div>

        <div class="ok-ctrl-section">
          <div class="ok-ctrl-section-title">
            <span>NON-BLUE THEME PRESETS</span>
            <span>1-CLICK GRADE</span>
          </div>
          <div class="ok-preset-grid">
            <button class="ok-preset-btn" data-preset="volcanic">
              <span class="ok-preset-swatch" style="background:#ff5500;"></span> VOLCANIC EMBER
            </button>
            <button class="ok-preset-btn" data-preset="solar">
              <span class="ok-preset-swatch" style="background:#f59e0b;"></span> SOLAR GOLD
            </button>
            <button class="ok-preset-btn" data-preset="lime">
              <span class="ok-preset-swatch" style="background:#84cc16;"></span> TOXIC LIME
            </button>
            <button class="ok-preset-btn" data-preset="crimson">
              <span class="ok-preset-swatch" style="background:#ef4444;"></span> CRIMSON PULSE
            </button>
            <button class="ok-preset-btn" data-preset="noir">
              <span class="ok-preset-swatch" style="background:#e5e5e0;"></span> MONOCHROME NOIR
            </button>
            <button class="ok-preset-btn" data-preset="default">
              <span class="ok-preset-swatch" style="background:#a8a29e;"></span> COMPONENT DEFAULT
            </button>
          </div>
        </div>

        <div class="ok-ctrl-section">
          <div class="ok-ctrl-section-title">
            <span>STAGE &amp; COLOUR GRADING</span>
            <span>LIVE FILTER</span>
          </div>
          ${buildColorFieldHtml('col_backgroundColor', col.backgroundColor.label, col.backgroundColor.value)}
          ${buildSliderFieldHtml('col_hueRotate', col.hueRotate.label, col.hueRotate.value, col.hueRotate.min, col.hueRotate.max, col.hueRotate.step, '°')}
          ${buildSliderFieldHtml('col_saturate', col.saturate.label, col.saturate.value, col.saturate.min, col.saturate.max, col.saturate.step, '%')}
          ${buildSliderFieldHtml('col_brightness', col.brightness.label, col.brightness.value, col.brightness.min, col.brightness.max, col.brightness.step, '%')}
          ${buildSliderFieldHtml('col_contrast', col.contrast.label, col.contrast.value, col.contrast.min, col.contrast.max, col.contrast.step, '%')}
          ${buildSliderFieldHtml('col_sepia', col.sepia.label, col.sepia.value, col.sepia.min, col.sepia.max, col.sepia.step, '%')}
          ${buildSliderFieldHtml('col_invert', col.invert.label, col.invert.value, col.invert.min, col.invert.max, col.invert.step, '%')}
          ${buildColorFieldHtml('col_tintColor', col.tintColor.label, col.tintColor.value)}
          ${buildSliderFieldHtml('col_tintOpacity', col.tintOpacity.label, col.tintOpacity.value, col.tintOpacity.min, col.tintOpacity.max, col.tintOpacity.step, '%')}
        </div>
      `;

      if (col.shaderColorParams.length > 0) {
        html += `
          <div class="ok-ctrl-section">
            <div class="ok-ctrl-section-title">
              <span>WEBGL SHADER VEC3 COLOURS</span>
              <span>${col.shaderColorParams.length} UNIFORMS</span>
            </div>
            ${col.shaderColorParams.map((sc, idx) =>
              buildColorFieldHtml(`scol_${idx}`, sc.label, sc.value, true)
            ).join('')}
          </div>
        `;
      }

      if (col.hexColorParams.length > 0) {
        html += `
          <div class="ok-ctrl-section">
            <div class="ok-ctrl-section-title">
              <span>COMPONENT SOURCE HEX PALETTE</span>
              <span>${col.hexColorParams.length} SWATCHES</span>
            </div>
            ${col.hexColorParams.map((hc, idx) =>
              buildColorFieldHtml(`hcol_${idx}`, hc.label, hc.value, true)
            ).join('')}
          </div>
        `;
      }
    }

    // TAB 4: HTML PROPERTIES & DOM INSPECTOR
    else if (studioTab === 'html') {
      const hp = cps.htmlProperties;
      html += `
        <div class="ok-ctrl-section">
          <div class="ok-ctrl-section-title">
            <span>DOCUMENT &amp; &lt;BODY&gt; HTML PROPERTIES</span>
            <span>DOM ATTRIBUTES</span>
          </div>
          ${buildTextFieldHtml('hp_documentTitle', hp.documentTitle.label, hp.documentTitle.value)}
          ${buildTextFieldHtml('hp_bodyId', hp.bodyId.label, hp.bodyId.value)}
          ${buildTextFieldHtml('hp_bodyClass', hp.bodyClass.label, hp.bodyClass.value)}
          ${buildSelectFieldHtml('hp_bodyDir', hp.bodyDir.label, hp.bodyDir.value, hp.bodyDir.options)}
          ${buildTextFieldHtml('hp_dataTheme', hp.dataTheme.label, hp.dataTheme.value)}
          ${buildSelectFieldHtml('hp_fontFamily', hp.fontFamily.label, hp.fontFamily.value, hp.fontFamily.options)}
          ${buildSelectFieldHtml('hp_overflow', hp.overflow.label, hp.overflow.value, hp.overflow.options)}
          ${buildSliderFieldHtml('hp_opacity', hp.opacity.label, hp.opacity.value, hp.opacity.min, hp.opacity.max, hp.opacity.step, '')}
          ${buildSliderFieldHtml('hp_padding', hp.padding.label, hp.padding.value, hp.padding.min, hp.padding.max, hp.padding.step, 'px')}
        </div>

        <div class="ok-ctrl-section">
          <div class="ok-ctrl-section-title">
            <span>STAGE / CANVAS HTML PROPERTIES</span>
            <span>LAYOUT &amp; BOX</span>
          </div>
          ${buildSliderFieldHtml('hp_stageWidth', hp.stageWidth.label, hp.stageWidth.value, hp.stageWidth.min, hp.stageWidth.max, hp.stageWidth.step, '%')}
          ${buildSliderFieldHtml('hp_stageHeight', hp.stageHeight.label, hp.stageHeight.value, hp.stageHeight.min, hp.stageHeight.max, hp.stageHeight.step, '%')}
          ${buildSliderFieldHtml('hp_borderRadius', hp.borderRadius.label, hp.borderRadius.value, hp.borderRadius.min, hp.borderRadius.max, hp.borderRadius.step, 'px')}
          ${buildSliderFieldHtml('hp_borderWidth', hp.borderWidth.label, hp.borderWidth.value, hp.borderWidth.min, hp.borderWidth.max, hp.borderWidth.step, 'px')}
          ${buildColorFieldHtml('hp_borderColor', hp.borderColor.label, hp.borderColor.value)}
          ${buildSelectFieldHtml('hp_cursor', hp.cursor.label, hp.cursor.value, hp.cursor.options)}
          ${buildSelectFieldHtml('hp_mixBlendMode', hp.mixBlendMode.label, hp.mixBlendMode.value, hp.mixBlendMode.options)}
        </div>
      `;

      if (hp.stringParams.length > 0 || hp.domElements.length > 0) {
        html += `
          <div class="ok-ctrl-section">
            <div class="ok-ctrl-section-title">
              <span>COMPONENT DOM ELEMENTS &amp; TEXT NODES</span>
              <span>${hp.domElements.length + hp.stringParams.length} NODES</span>
            </div>
            ${hp.stringParams.map((sp, idx) =>
              buildTextFieldHtml(`hstr_${idx}`, sp.label, sp.value, true)
            ).join('')}
            ${hp.domElements.map((d, idx) => {
              if (d.type === 'text') return buildTextFieldHtml(`hdom_${idx}`, d.label, d.value);
              if (d.type === 'toggle') return buildToggleFieldHtml(`hdom_${idx}`, d.label, d.value);
              if (d.type === 'color') return buildColorFieldHtml(`hdom_${idx}`, d.label, d.value);
              return '';
            }).join('')}
          </div>
        `;
      }

      if (hp.cssRuleParams.length > 0) {
        html += `
          <div class="ok-ctrl-section">
            <div class="ok-ctrl-section-title">
              <span>COMPONENT CSS SELECTOR PROPERTIES</span>
              <span>${hp.cssRuleParams.length} RULES</span>
            </div>
            ${hp.cssRuleParams.map((r, rIdx) =>
              r.props.map((p, pIdx) =>
                buildTextFieldHtml(`hcss_${rIdx}_${pIdx}`, `${r.selector} { ${p.prop} }`, p.value)
              ).join('')
            ).join('')}
          </div>
        `;
      }
    }

    // TAB 5: CAROUSEL IMAGES REPLACEMENT
    else if (studioTab === 'images') {
      const slots = cps.htmlProperties.imageSlots || [];
      html += `
        <div class="ok-ctrl-section">
          <div class="ok-ctrl-section-title">
            <span>REPLACE CAROUSEL IMAGES (${slots.length} SLOTS)</span>
            <span>FILE OR URL</span>
          </div>
          <div class="ok-img-bulk-bar">
            <label class="ok-file-label-btn" style="flex:1;">
              UPLOAD MULTIPLE IMAGES
              <input type="file" id="bulkImgUploadInput" accept="image/*" multiple>
            </label>
            <button class="ok-btn-secondary" id="resetAllImgsBtn">RESET IMAGES</button>
          </div>
        </div>
      `;

      slots.forEach((slot, idx) => {
        if (ctrlSearchQuery && !slot.label.toLowerCase().includes(ctrlSearchQuery.toLowerCase())) return;
        const isReplaced = slot.value !== slot.defaultValue;
        const thumbSrc = slot.value.startsWith('data:') || slot.value.startsWith('http')
          ? slot.value
          : encodeURI(comp.folderPath + slot.value);
        const displayVal = slot.value.startsWith('data:') ? '[LOCAL UPLOADED IMAGE]' : slot.value;
        html += `
          <div class="ok-img-slot-card ${isReplaced ? 'is-replaced' : ''}">
            <img class="ok-img-thumb" src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(slot.label)}">
            <div class="ok-img-slot-meta">
              <div class="ok-img-slot-header">
                <span class="ok-ctrl-label">${escapeHtml(slot.label)}</span>
                <div class="ok-img-slot-actions">
                  <label class="ok-file-label-btn" style="padding:4px 8px;">
                    UPLOAD
                    <input type="file" class="slot-img-file" data-slot-idx="${idx}" accept="image/*">
                  </label>
                  <button class="ok-icon-btn slot-img-reset" data-slot-idx="${idx}">RESET</button>
                </div>
              </div>
              <input type="text" class="ok-ctrl-text-input slot-img-url" data-slot-idx="${idx}" value="${escapeHtml(displayVal)}" placeholder="PASTE IMAGE URL OR UPLOAD FILE...">
            </div>
          </div>
        `;
      });
    }

    studioControlsScroll.innerHTML = html;
    bindStudioControlEvents(comp);
  }

  function applyControlValueChange(comp, id, newVal) {
    const cps = comp.controlParameterSet;
    let requiresRecompile = false;

    // Speeds
    if (id.startsWith('sp_')) {
      const key = id.slice(3);
      if (cps.speeds[key]) cps.speeds[key].value = newVal;
    } else if (id.startsWith('csp_')) {
      const idx = parseInt(id.slice(4), 10);
      if (cps.speeds.componentSpeeds[idx]) {
        cps.speeds.componentSpeeds[idx].value = Number(newVal);
        requiresRecompile = true;
      }
    }
    // Effects
    else if (id.startsWith('ef_')) {
      const key = id.slice(3);
      if (key === 'edgeFeather' && !cps.effects.edgeFeather) {
        cps.effects.edgeFeather = { label: 'Edge Feather Mask', type: 'range', min: 0, max: 100, step: 1, value: 0, defaultValue: 0 };
      }
      if (cps.effects[key]) cps.effects[key].value = newVal;
      if (key === 'edgeFeather') applyStudioBlendPreview(comp);
    } else if (id.startsWith('cef_')) {
      const idx = parseInt(id.slice(4), 10);
      if (cps.effects.componentEffects[idx]) {
        cps.effects.componentEffects[idx].value = Number(newVal);
        requiresRecompile = true;
      }
    }
    // Colours
    else if (id.startsWith('col_')) {
      const key = id.slice(4);
      if (cps.colours[key]) cps.colours[key].value = newVal;
    } else if (id.startsWith('scol_')) {
      const idx = parseInt(id.slice(5), 10);
      if (cps.colours.shaderColorParams[idx]) {
        cps.colours.shaderColorParams[idx].value = String(newVal);
        requiresRecompile = true;
      }
    } else if (id.startsWith('hcol_')) {
      const idx = parseInt(id.slice(5), 10);
      if (cps.colours.hexColorParams[idx]) {
        cps.colours.hexColorParams[idx].value = String(newVal);
        requiresRecompile = true;
      }
    }
    // HTML Properties
    else if (id.startsWith('hp_')) {
      const key = id.slice(3);
      if (cps.htmlProperties[key]) cps.htmlProperties[key].value = newVal;
    } else if (id.startsWith('hstr_')) {
      const idx = parseInt(id.slice(5), 10);
      if (cps.htmlProperties.stringParams[idx]) {
        cps.htmlProperties.stringParams[idx].value = String(newVal);
        requiresRecompile = true;
      }
    } else if (id.startsWith('hdom_')) {
      const idx = parseInt(id.slice(5), 10);
      if (cps.htmlProperties.domElements[idx]) {
        cps.htmlProperties.domElements[idx].value = newVal;
      }
    } else if (id.startsWith('hcss_')) {
      const parts = id.slice(5).split('_');
      const rIdx = parseInt(parts[0], 10);
      const pIdx = parseInt(parts[1], 10);
      if (cps.htmlProperties.cssRuleParams[rIdx] && cps.htmlProperties.cssRuleParams[rIdx].props[pIdx]) {
        cps.htmlProperties.cssRuleParams[rIdx].props[pIdx].value = String(newVal);
      }
    }

    pushLiveUpdateToStudio(comp, requiresRecompile);
  }

  function bindStudioControlEvents(comp) {
    // Range & Number paired inputs
    studioControlsScroll.querySelectorAll('.ctrl-range-input').forEach(rangeEl => {
      rangeEl.addEventListener('input', (e) => {
        const id = rangeEl.getAttribute('data-id');
        const unit = rangeEl.getAttribute('data-unit') || '';
        const val = parseFloat(e.target.value);
        const badge = document.getElementById(`badge-${id}`);
        if (badge) badge.textContent = `${val}${unit}`;
        const numInput = studioControlsScroll.querySelector(`.ctrl-num-input[data-id="${id}"]`);
        if (numInput) numInput.value = val;
        applyControlValueChange(comp, id, val);
      });
    });

    studioControlsScroll.querySelectorAll('.ctrl-num-input').forEach(numEl => {
      numEl.addEventListener('input', (e) => {
        const id = numEl.getAttribute('data-id');
        const unit = numEl.getAttribute('data-unit') || '';
        const val = parseFloat(e.target.value);
        if (Number.isNaN(val)) return;
        const badge = document.getElementById(`badge-${id}`);
        if (badge) badge.textContent = `${val}${unit}`;
        const rangeInput = studioControlsScroll.querySelector(`.ctrl-range-input[data-id="${id}"]`);
        if (rangeInput) rangeInput.value = val;
        applyControlValueChange(comp, id, val);
      });
    });

    // Toggle buttons
    studioControlsScroll.querySelectorAll('.ctrl-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const isNowOn = !btn.classList.contains('on');
        btn.classList.toggle('on', isNowOn);
        btn.textContent = isNowOn ? 'ENABLED' : 'DISABLED';
        applyControlValueChange(comp, id, isNowOn);
      });
    });

    // Color pickers & Hex text inputs
    studioControlsScroll.querySelectorAll('.ctrl-color-input').forEach(colEl => {
      colEl.addEventListener('input', (e) => {
        const id = colEl.getAttribute('data-id');
        const val = e.target.value;
        const badge = document.getElementById(`badge-${id}`);
        if (badge) badge.textContent = val.toUpperCase();
        const hexInput = studioControlsScroll.querySelector(`.ctrl-color-hex[data-id="${id}"]`);
        if (hexInput) hexInput.value = val.toUpperCase();
        applyControlValueChange(comp, id, val);
      });
    });

    studioControlsScroll.querySelectorAll('.ctrl-color-hex').forEach(hexEl => {
      hexEl.addEventListener('change', (e) => {
        const id = hexEl.getAttribute('data-id');
        let val = e.target.value.trim();
        if (!/^#[0-9a-fA-F]{6}$/.test(val)) return;
        const badge = document.getElementById(`badge-${id}`);
        if (badge) badge.textContent = val.toUpperCase();
        const colInput = studioControlsScroll.querySelector(`.ctrl-color-input[data-id="${id}"]`);
        if (colInput) colInput.value = val;
        applyControlValueChange(comp, id, val);
      });
    });

    // Text inputs
    studioControlsScroll.querySelectorAll('.ctrl-text-input').forEach(txtEl => {
      txtEl.addEventListener('input', (e) => {
        const id = txtEl.getAttribute('data-id');
        applyControlValueChange(comp, id, e.target.value);
      });
    });

    // Select dropdowns
    studioControlsScroll.querySelectorAll('.ctrl-select-input').forEach(selEl => {
      selEl.addEventListener('change', (e) => {
        const id = selEl.getAttribute('data-id');
        applyControlValueChange(comp, id, e.target.value);
      });
    });

    // Non-Blue Theme Presets
    studioControlsScroll.querySelectorAll('.ok-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = btn.getAttribute('data-preset');
        const col = comp.controlParameterSet.colours;
        if (preset === 'volcanic') {
          col.backgroundColor.value = '#080504';
          col.hueRotate.value = 155;
          col.saturate.value = 160;
          col.contrast.value = 115;
          col.sepia.value = 25;
          col.tintColor.value = '#ff5500';
          col.tintOpacity.value = 15;
        } else if (preset === 'solar') {
          col.backgroundColor.value = '#090804';
          col.hueRotate.value = 175;
          col.saturate.value = 170;
          col.contrast.value = 110;
          col.sepia.value = 40;
          col.tintColor.value = '#f59e0b';
          col.tintOpacity.value = 15;
        } else if (preset === 'lime') {
          col.backgroundColor.value = '#040804';
          col.hueRotate.value = -95;
          col.saturate.value = 165;
          col.contrast.value = 115;
          col.sepia.value = 10;
          col.tintColor.value = '#84cc16';
          col.tintOpacity.value = 15;
        } else if (preset === 'crimson') {
          col.backgroundColor.value = '#0a0405';
          col.hueRotate.value = 135;
          col.saturate.value = 185;
          col.contrast.value = 120;
          col.sepia.value = 15;
          col.tintColor.value = '#ef4444';
          col.tintOpacity.value = 20;
        } else if (preset === 'noir') {
          col.backgroundColor.value = '#050505';
          col.hueRotate.value = 0;
          col.saturate.value = 0;
          col.contrast.value = 135;
          col.sepia.value = 12;
          col.tintColor.value = '#f5f5f0';
          col.tintOpacity.value = 0;
        } else if (preset === 'default') {
          col.backgroundColor.value = col.backgroundColor.defaultValue;
          col.hueRotate.value = col.hueRotate.defaultValue;
          col.saturate.value = col.saturate.defaultValue;
          col.brightness.value = col.brightness.defaultValue;
          col.contrast.value = col.contrast.defaultValue;
          col.sepia.value = col.sepia.defaultValue;
          col.invert.value = col.invert.defaultValue;
          col.tintOpacity.value = 0;
        }
        if (studioCompId) {
          applyStudioBlendPreview(comp);
        }
        renderStudioControls(comp);
        pushLiveUpdateToStudio(comp, false);
        showToast(`APPLIED ${preset.toUpperCase()} PALETTE`);
      });
    });

    // Blend-Into-Background 1-Click Presets
    studioControlsScroll.querySelectorAll('[data-blend-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-blend-preset');
        const cps = comp.controlParameterSet;
        if (!cps.colours.blendIntoBg) {
          cps.colours.blendIntoBg = { label: 'Blend Into Background', type: 'toggle', value: false, defaultValue: false };
        }
        if (!cps.effects.edgeFeather) {
          cps.effects.edgeFeather = { label: 'Edge Feather Mask', type: 'range', min: 0, max: 100, step: 1, value: 0, defaultValue: 0 };
        }

        if (mode === 'off') {
          cps.colours.blendIntoBg.value = false;
          cps.htmlProperties.mixBlendMode.value = 'normal';
          cps.effects.edgeFeather.value = 0;
          studioBackdropPreset = 'none';
        } else if (mode === 'screen') {
          cps.colours.blendIntoBg.value = true;
          cps.htmlProperties.mixBlendMode.value = 'screen';
          cps.effects.edgeFeather.value = 30;
          if (studioBackdropPreset === 'none') studioBackdropPreset = 'indigo';
        } else if (mode === 'plus-lighter') {
          cps.colours.blendIntoBg.value = true;
          cps.htmlProperties.mixBlendMode.value = 'plus-lighter';
          cps.effects.edgeFeather.value = 35;
          if (studioBackdropPreset === 'none') studioBackdropPreset = 'dark-grad';
        } else if (mode === 'multiply') {
          cps.colours.blendIntoBg.value = true;
          cps.htmlProperties.mixBlendMode.value = 'multiply';
          cps.effects.edgeFeather.value = 25;
          if (studioBackdropPreset === 'none') studioBackdropPreset = 'warm-sand';
        } else if (mode === 'feather') {
          cps.colours.blendIntoBg.value = true;
          cps.htmlProperties.mixBlendMode.value = 'normal';
          cps.effects.edgeFeather.value = 50;
          if (studioBackdropPreset === 'none') studioBackdropPreset = 'dark-grad';
        }

        applyStudioBlendPreview(comp);
        renderStudioControls(comp);
        pushLiveUpdateToStudio(comp, false);
        showToast(mode === 'off' ? 'BACKGROUND BLEND OFF' : `BLENDING INTO BACKGROUND (${mode.toUpperCase()})`);
      });
    });

    // Studio Test Backdrop Preview Swatches
    studioControlsScroll.querySelectorAll('[data-stage-backdrop]').forEach(btn => {
      btn.addEventListener('click', () => {
        studioBackdropPreset = btn.getAttribute('data-stage-backdrop') || 'none';
        applyStudioBlendPreview(comp);
        renderStudioControls(comp);
      });
    });

    // Carousel Image Replacement Handlers (Bulk Upload, Single Slot Upload, URL Replace, Reset)
    const bulkInput = document.getElementById('bulkImgUploadInput');
    if (bulkInput) {
      bulkInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files || []);
        const slots = comp.controlParameterSet.htmlProperties.imageSlots || [];
        if (!files.length || !slots.length) return;
        let pending = Math.min(files.length, slots.length);
        files.slice(0, slots.length).forEach((file, i) => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            slots[i].value = ev.target.result;
            pending--;
            if (pending === 0) {
              renderStudioControls(comp);
              pushLiveUpdateToStudio(comp, true);
              showToast(`REPLACED ${Math.min(files.length, slots.length)} CAROUSEL IMAGES`);
            }
          };
          reader.readAsDataURL(file);
        });
      });
    }

    const resetAllImgsBtn = document.getElementById('resetAllImgsBtn');
    if (resetAllImgsBtn) {
      resetAllImgsBtn.addEventListener('click', () => {
        const slots = comp.controlParameterSet.htmlProperties.imageSlots || [];
        slots.forEach(s => { s.value = s.defaultValue; });
        renderStudioControls(comp);
        pushLiveUpdateToStudio(comp, true);
        showToast('RESTORED ORIGINAL CAROUSEL IMAGES');
      });
    }

    studioControlsScroll.querySelectorAll('.slot-img-file').forEach(input => {
      input.addEventListener('change', (e) => {
        const idx = parseInt(input.getAttribute('data-slot-idx'), 10);
        const file = e.target.files && e.target.files[0];
        const slots = comp.controlParameterSet.htmlProperties.imageSlots || [];
        if (!file || !slots[idx]) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          slots[idx].value = ev.target.result;
          renderStudioControls(comp);
          pushLiveUpdateToStudio(comp, true);
          showToast(`UPDATED ${slots[idx].label}`);
        };
        reader.readAsDataURL(file);
      });
    });

    studioControlsScroll.querySelectorAll('.slot-img-url').forEach(urlInput => {
      urlInput.addEventListener('change', (e) => {
        const idx = parseInt(urlInput.getAttribute('data-slot-idx'), 10);
        const val = e.target.value.trim();
        const slots = comp.controlParameterSet.htmlProperties.imageSlots || [];
        if (!slots[idx] || !val || val === '[LOCAL UPLOADED IMAGE]') return;
        slots[idx].value = val;
        renderStudioControls(comp);
        pushLiveUpdateToStudio(comp, true);
        showToast(`UPDATED ${slots[idx].label}`);
      });
    });

    studioControlsScroll.querySelectorAll('.slot-img-reset').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-slot-idx'), 10);
        const slots = comp.controlParameterSet.htmlProperties.imageSlots || [];
        if (!slots[idx]) return;
        slots[idx].value = slots[idx].defaultValue;
        renderStudioControls(comp);
        pushLiveUpdateToStudio(comp, true);
        showToast(`RESET ${slots[idx].label}`);
      });
    });
  }

  // ========================================================================
  // HOME ACTION & GLOBAL EVENT LISTENERS
  // ========================================================================
  function setActiveTopNavLink(targetBtn) {
    document.querySelectorAll('#topNavLinks .ok-top-link').forEach(btn => {
      btn.classList.toggle('active', btn === targetBtn);
    });
  }

  function closeTransientOverlaysForNav() {
    if (studioCompId) closeStudio({ historyMode: 'none' });
    document.getElementById('directoryBackdrop')?.classList.remove('open');
    document.getElementById('mcpBackdrop')?.classList.remove('open');
    document.getElementById('checkoutBackdrop')?.classList.remove('open');
    document.getElementById('authBackdrop')?.classList.remove('open');
    document.getElementById('aiPromptBackdrop')?.classList.remove('open');
    document.getElementById('figmaBackdrop')?.classList.remove('open');
    document.getElementById('framerBackdrop')?.classList.remove('open');
  }

  function getStickyHeaderOffset(extraOffset = 18) {
    const topbarH = document.querySelector('.ok-topbar')?.getBoundingClientRect().height || 56;
    const catbarEl = document.querySelector('.ok-catbar');
    const catbarH = catbarEl && getComputedStyle(catbarEl).position === 'sticky'
      ? catbarEl.getBoundingClientRect().height
      : 0;
    return topbarH + catbarH + extraOffset;
  }

  function scrollToElementWithOffset(el, extraOffset = 18, settleCorrect = false) {
    if (!el) return;
    if (pendingNavScrollTimer) {
      clearTimeout(pendingNavScrollTimer);
      pendingNavScrollTimer = null;
    }
    const offset = getStickyHeaderOffset(extraOffset);
    const targetTop = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top: targetTop, behavior: 'smooth' });

    if (settleCorrect) {
      pendingNavScrollTimer = setTimeout(() => {
        pendingNavScrollTimer = null;
        const freshOffset = getStickyHeaderOffset(extraOffset);
        const currentTop = el.getBoundingClientRect().top;
        if (Math.abs(currentTop - freshOffset) > 28) {
          const correctedTop = Math.max(0, currentTop + window.scrollY - freshOffset);
          window.scrollTo({ top: correctedTop, behavior: 'smooth' });
        }
      }, 450);
    }
  }

  function navigateToGallerySection(secId = 'all', activeBtn = null, options = {}) {
    const historyMode = options.historyMode || 'push';
    const shouldScroll = options.scroll !== false;
    closeTransientOverlaysForNav();
    suppressGalleryAutoLoadUntil = Date.now() + 900;
    activeSection = secId || 'all';
    if (searchQuery) {
      searchQuery = '';
      if (searchInput) searchInput.value = '';
    }
    if (showOnlyModified) {
      showOnlyModified = false;
      document.getElementById('btnFilterModified')?.classList.remove('active');
    }
    if (activeEngine !== 'ALL' && activeSection !== 'all') {
      const hasMatchInSection = components.some(c => c.section === activeSection && c.engine === activeEngine);
      if (!hasMatchInSection) {
        activeEngine = 'ALL';
        document.querySelectorAll('[data-engine-filter]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-engine-filter') === 'ALL');
        });
      }
    }
    const routeType = activeSection === 'all' ? 'home' : 'category';
    syncHeroAndSpotlightForRoute(routeType, activeSection, null);
    if (historyMode !== 'none') {
      commitRouteUrl(
        getCategoryUrl(activeSection),
        { fvType: routeType, section: activeSection },
        buildCategoryPageTitle(activeSection),
        historyMode
      );
    }
    renderNavigation();
    renderGallery();
    const matchedTopBtn = activeBtn ||
      (activeSection === 'all'
        ? document.getElementById('btnHomeTop')
        : document.querySelector(`#topNavLinks .ok-top-link[data-quick-sec="${CSS.escape(activeSection)}"]`));
    if (matchedTopBtn) setActiveTopNavLink(matchedTopBtn);
    if (shouldScroll) {
      requestAnimationFrame(() => {
        const targetEl = (activeSection !== 'all' && document.getElementById(`section-${activeSection}`)) ||
          mainSectionsContainer?.querySelector('.ok-section-block') ||
          mainSectionsContainer;
        if (targetEl) {
          scrollToElementWithOffset(targetEl, 18, true);
        }
      });
    }
  }

  function navigateToPageSection(sectionId, navBtnId) {
    closeTransientOverlaysForNav();
    suppressGalleryAutoLoadUntil = Date.now() + 2000;
    const navBtn = navBtnId ? document.getElementById(navBtnId) : null;
    if (navBtn) setActiveTopNavLink(navBtn);
    const el = document.getElementById(sectionId);
    if (el) {
      requestAnimationFrame(() => scrollToElementWithOffset(el, 20, true));
    }
  }

  function goHome(e) {
    if (e && e.type === 'click' && !isPlainLeftClick(e)) return;
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    closeTransientOverlaysForNav();
    suppressGalleryAutoLoadUntil = Date.now() + 900;
    activeSection = 'all';
    activeEngine = 'ALL';
    showOnlyModified = false;
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    document.querySelectorAll('[data-engine-filter]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-engine-filter') === 'ALL');
    });
    document.getElementById('btnFilterModified')?.classList.remove('active');
    syncHeroAndSpotlightForRoute('home', 'all', null);
    commitRouteUrl('/', { fvType: 'home', section: 'all' }, DEFAULT_HOME_TITLE, 'push');
    renderNavigation();
    renderGallery();
    setActiveTopNavLink(document.getElementById('btnHomeTop'));
    if (e && e.currentTarget && e.currentTarget.id === 'btnHomeTop' && mainSectionsContainer) {
      requestAnimationFrame(() => scrollToElementWithOffset(mainSectionsContainer, 18, true));
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function initGlobalListeners() {
    // Home Buttons (Topbar, Brand Logo, Studio Header)
    document.getElementById('btnHomeTop')?.addEventListener('click', goHome);
    document.getElementById('brandHomeBtn')?.addEventListener('click', goHome);
    document.getElementById('studioHomeBtn')?.addEventListener('click', goHome);

    // Delegated Navigation Pills & Directory Drawer
    if (navSectionsEl) {
      navSectionsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.ok-nav-pill');
        if (!btn) return;
        if (!isPlainLeftClick(e)) return;
        e.preventDefault();
        navigateToGallerySection(btn.getAttribute('data-sec') || 'all');
      });
    }

    if (sidebarSectionsEl) {
      sidebarSectionsEl.addEventListener('click', (e) => {
        const subBtn = e.target.closest('.ok-sidebar-subitem');
        if (subBtn) {
          if (!isPlainLeftClick(e)) return;
          e.preventDefault();
          const cId = subBtn.getAttribute('data-comp-id');
          document.getElementById('directoryBackdrop')?.classList.remove('open');
          openStudio(cId);
          return;
        }
        const secBtn = e.target.closest('.ok-sidebar-item');
        if (secBtn) {
          if (!isPlainLeftClick(e)) return;
          e.preventDefault();
          navigateToGallerySection(secBtn.getAttribute('data-sec') || 'all');
        }
      });
    }

    // Delegated route links across Studio Related Bar, SSR Spotlight/Directory, Section Headers & Site Footer
    document.addEventListener('click', (e) => {
      const studioRelEl = e.target.closest('[data-studio-comp]');
      if (studioRelEl) {
        if (!isPlainLeftClick(e)) return;
        e.preventDefault();
        const targetCompId = studioRelEl.getAttribute('data-studio-comp');
        if (targetCompId) openStudio(targetCompId);
        return;
      }
      const routeCompEl = e.target.closest('[data-route-comp]');
      if (routeCompEl) {
        if (!isPlainLeftClick(e)) return;
        e.preventDefault();
        const targetCompId = routeCompEl.getAttribute('data-route-comp');
        if (targetCompId) openStudio(targetCompId);
        return;
      }
      const routeSecEl = e.target.closest('[data-route-sec]');
      if (routeSecEl) {
        if (!isPlainLeftClick(e)) return;
        e.preventDefault();
        const targetSec = routeSecEl.getAttribute('data-route-sec') || 'all';
        if (targetSec === 'all') {
          goHome(e);
        } else {
          navigateToGallerySection(targetSec);
        }
      }
    });

    // Browser Back / Forward history navigation (popstate)
    window.addEventListener('popstate', () => {
      const route = parseRouteFromPathname(window.location.pathname);
      const currentPath = window.location.pathname || '/';
      if (route.type === 'component' && route.comp) {
        if (activeSection !== route.comp.section) {
          activeSection = route.comp.section;
          renderNavigation();
          renderGallery();
        }
        document.title = buildComponentPageTitle(route.comp);
        const canonicalLink = document.querySelector('link[rel="canonical"]');
        if (canonicalLink) canonicalLink.setAttribute('href', `${CANONICAL_ORIGIN}${currentPath}`);
        if (currentPath !== lastTrackedPathname) {
          lastTrackedPathname = currentPath;
          trackAnalyticsEvent('pageview', route.comp.id, currentPath);
        }
        openStudio(route.comp.id, null, { historyMode: 'none' });
      } else {
        const nextSec = route.type === 'category' ? route.section : 'all';
        document.title = buildCategoryPageTitle(nextSec);
        const canonicalLink = document.querySelector('link[rel="canonical"]');
        if (canonicalLink) canonicalLink.setAttribute('href', `${CANONICAL_ORIGIN}${currentPath}`);
        if (currentPath !== lastTrackedPathname) {
          lastTrackedPathname = currentPath;
          trackAnalyticsEvent('pageview', nextSec, currentPath);
        }
        navigateToGallerySection(nextSec, null, { historyMode: 'none', scroll: false });
      }
    });

    // Search input (debounced for instant typing)
    if (searchInput) {
      let searchTimer = null;
      searchInput.addEventListener('input', (e) => {
        const nextQuery = e.target.value.trim().toLowerCase();
        if (nextQuery === searchQuery) return;
        searchQuery = nextQuery;
        clearTimeout(searchTimer);
        if (!searchQuery) {
          renderGallery();
        } else {
          searchTimer = setTimeout(() => renderGallery(), 120);
        }
      });
    }

    // Keyboard shortcuts ('/' to focus search, 'Escape' to close active modal)
    window.addEventListener('keydown', (e) => {
      const activeTag = document.activeElement?.tagName;
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
      if (e.key === '/' && !isTyping && !studioCompId) {
        e.preventDefault();
        searchInput?.focus();
      } else if (e.key === 'Escape') {
        const framerEl = document.getElementById('framerBackdrop');
        const figmaEl = document.getElementById('figmaBackdrop');
        const aiPromptEl = document.getElementById('aiPromptBackdrop');
        const mcpEl = document.getElementById('mcpBackdrop');
        const checkoutEl = document.getElementById('checkoutBackdrop');
        const authEl = document.getElementById('authBackdrop');
        const licenseKeyEl = document.getElementById('licenseKeyBackdrop');
        const accountDd = document.getElementById('accountDropdown');
        if (accountDd?.classList.contains('open')) {
          closeAccountDropdown();
        } else if (licenseKeyEl?.classList.contains('open')) {
          closeLicenseKeyModal();
        } else if (authEl?.classList.contains('open')) {
          closeAuthModal();
        } else if (framerEl?.classList.contains('open')) {
          closeFramerModal();
        } else if (figmaEl?.classList.contains('open')) {
          closeFigmaModal();
        } else if (aiPromptEl?.classList.contains('open')) {
          closeAiPromptModal();
        } else if (mcpEl?.classList.contains('open')) {
          mcpEl.classList.remove('open');
        } else if (checkoutEl?.classList.contains('open')) {
          closeCheckoutModal();
        } else if (studioCompId) {
          closeStudio();
        }
      }
    });

    // Grid Columns Toggle (2, 3, 4)
    document.querySelectorAll('[data-grid-cols]').forEach(btn => {
      btn.addEventListener('click', () => {
        gridCols = parseInt(btn.getAttribute('data-grid-cols'), 10) || 3;
        document.querySelectorAll('[data-grid-cols]').forEach(b => {
          b.classList.toggle('active', parseInt(b.getAttribute('data-grid-cols'), 10) === gridCols);
        });
        document.querySelectorAll('.ok-grid').forEach(g => {
          g.className = `ok-grid cols-${gridCols}`;
        });
        scaleAllCardIframes();
      });
    });

    let resizeRaf = 0;
    window.addEventListener('resize', () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        scaleAllCardIframes();
      });
    }, { passive: true });

    // Sidebar Engine Filter
    document.querySelectorAll('[data-engine-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeEngine = btn.getAttribute('data-engine-filter');
        document.querySelectorAll('[data-engine-filter]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-engine-filter') === activeEngine);
        });
        renderGallery();
      });
    });

    // Modified Filter Toggle
    const modFilterBtn = document.getElementById('btnFilterModified');
    if (modFilterBtn) {
      modFilterBtn.addEventListener('click', () => {
        showOnlyModified = !showOnlyModified;
        modFilterBtn.classList.toggle('active', showOnlyModified);
        renderGallery();
      });
    }

    // Global Reset All Button
    const resetAllBtn = document.getElementById('btnResetAll');
    if (resetAllBtn) {
      resetAllBtn.addEventListener('click', () => {
        components.forEach(c => resetComponentToDefault(c));
        renderNavigation();
        renderGallery();
        showToast(`ALL ${components.length} COMPONENTS RESET TO DEFAULTS`);
      });
    }

    // Studio Control Tabs (Speeds, Effects, Colours, HTML Props)
    document.querySelectorAll('[data-studio-tab]').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        studioTab = tabBtn.getAttribute('data-studio-tab');
        document.querySelectorAll('[data-studio-tab]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-studio-tab') === studioTab);
        });
        const comp = compMap.get(studioCompId);
        if (comp) renderStudioControls(comp);
      });
    });

    // Studio Control Search Filter
    if (ctrlFilterInput) {
      ctrlFilterInput.addEventListener('input', (e) => {
        ctrlSearchQuery = e.target.value.trim();
        const comp = compMap.get(studioCompId);
        if (comp) renderStudioControls(comp);
      });
    }

    // Studio Stage Mode (LIVE, CODE, SPLIT)
    document.querySelectorAll('[data-stage-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        studioStageMode = btn.getAttribute('data-stage-mode');
        document.querySelectorAll('[data-stage-mode]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-stage-mode') === studioStageMode);
        });
        studioStagePane.classList.remove('mode-live', 'mode-code', 'mode-split');
        studioStagePane.classList.add(`mode-${studioStageMode}`);
        if ((studioStageMode === 'code' || studioStageMode === 'split') && studioCompId) {
          const comp = compMap.get(studioCompId);
          if (comp) updateStudioCodeView(comp, true);
        }
      });
    });

    // Studio Output Code Format (HTML vs React TSX vs Framer vs CLI)
    document.querySelectorAll('[data-code-format]').forEach(btn => {
      btn.addEventListener('click', () => {
        const raw = btn.getAttribute('data-code-format');
        studioCodeFormat = raw === 'cli' ? 'cli' : raw === 'framer' ? 'framer' : raw === 'tsx' ? 'tsx' : 'html';
        document.querySelectorAll('[data-code-format]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-code-format') === studioCodeFormat);
        });
        if (studioCodeFormat === 'cli' && studioStageMode === 'live' && studioStagePane) {
          studioStageMode = 'split';
          document.querySelectorAll('[data-stage-mode]').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-stage-mode') === studioStageMode);
          });
          studioStagePane.classList.remove('mode-live', 'mode-code', 'mode-split');
          studioStagePane.classList.add('mode-split');
        }
        syncAccessUI();
      });
    });

    // Studio CLI Package Manager Tabs (pnpm / npm / yarn / bun)
    document.querySelectorAll('[data-cli-pm]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pm = btn.getAttribute('data-cli-pm');
        if (!CLI_PACKAGE_MANAGERS.includes(pm)) return;
        studioCliPm = pm;
        try {
          localStorage.setItem('fv_cli_pm', pm);
        } catch (_) {}
        renderStudioCliView(studioCliData);
      });
    });

    // Studio CLI Copy Command & Usage Buttons
    document.getElementById('studioCliCopyCmdBtn')?.addEventListener('click', async (e) => {
      const comp = compMap.get(studioCompId);
      if (!comp) return;
      if (!canUseComponent(comp.id)) {
        promptAccessForComponent(comp.id, () => updateStudioCodeView(comp, true));
        return;
      }
      const cmd = studioCliData?.commands?.[studioCliPm];
      if (!cmd) return;
      await copyTextSafe(cmd, `Copied ${studioCliPm} CLI command for ${comp.name}`);
      const btn = e.currentTarget;
      if (btn) {
        btn.classList.add('copied');
        btn.textContent = 'Copied';
        setTimeout(() => {
          btn.classList.remove('copied');
          btn.textContent = 'Copy';
        }, 1600);
      }
    });

    document.getElementById('studioCliCopyUsageBtn')?.addEventListener('click', async (e) => {
      const snippet = studioCliData?.usageSnippet;
      if (!snippet) return;
      await copyTextSafe(snippet, 'Copied React usage snippet');
      const btn = e.currentTarget;
      if (btn) {
        btn.classList.add('copied');
        btn.textContent = 'Copied';
        setTimeout(() => {
          btn.classList.remove('copied');
          btn.textContent = 'Copy';
        }, 1600);
      }
    });

    // Studio Viewport Size Presets
    document.querySelectorAll('[data-vp-size]').forEach(btn => {
      btn.addEventListener('click', () => {
        studioViewportSize = btn.getAttribute('data-vp-size');
        document.querySelectorAll('[data-vp-size]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-vp-size') === studioViewportSize);
        });
        if (studioViewportSize === 'full') {
          studioViewportFrame.style.width = '100%';
          studioViewportFrame.style.height = '100%';
        } else if (studioViewportSize === 'desktop') {
          studioViewportFrame.style.width = '1024px';
          studioViewportFrame.style.height = '640px';
        } else if (studioViewportSize === 'square') {
          studioViewportFrame.style.width = '620px';
          studioViewportFrame.style.height = '620px';
        } else if (studioViewportSize === 'mobile') {
          studioViewportFrame.style.width = '390px';
          studioViewportFrame.style.height = '680px';
        }
      });
    });

    // Studio Prev / Next Component Buttons
    document.getElementById('studioPrevBtn')?.addEventListener('click', (e) => {
      if (!isPlainLeftClick(e)) return;
      e.preventDefault();
      if (!studioCompId) return;
      const idx = components.findIndex(c => c.id === studioCompId);
      const prevIdx = (idx - 1 + components.length) % components.length;
      openStudio(components[prevIdx].id);
    });

    document.getElementById('studioNextBtn')?.addEventListener('click', (e) => {
      if (!isPlainLeftClick(e)) return;
      e.preventDefault();
      if (!studioCompId) return;
      const idx = components.findIndex(c => c.id === studioCompId);
      const nextIdx = (idx + 1) % components.length;
      openStudio(components[nextIdx].id);
    });

    // Studio Reset Current Component
    document.getElementById('studioResetBtn')?.addEventListener('click', () => {
      const comp = compMap.get(studioCompId);
      if (!comp) return;
      resetComponentToDefault(comp);
      mountStudioComponent(comp);
      updateGridCardVisuals(comp);
      renderNavigation();
      showToast(`RESET ${comp.name.toUpperCase()} TO DEFAULTS`);
    });

    // Studio Copy & Paste onto Framer Modal (gated behind All-Access license or 3/day free)
    document.getElementById('studioFramerBtn')?.addEventListener('click', () => {
      const comp = compMap.get(studioCompId);
      if (!comp) return;
      openFramerModal(comp);
    });

    // Studio Edit in Figma (gated behind All-Access license)
    document.getElementById('studioFigmaBtn')?.addEventListener('click', () => {
      const comp = compMap.get(studioCompId);
      if (!comp) return;
      openFigmaModal(comp);
    });

    // Studio Open AI MCP Remix Prompt Builder (included in 3/day free account tier & Complete License)
    document.getElementById('studioMcpPromptBtn')?.addEventListener('click', () => {
      const comp = compMap.get(studioCompId);
      if (!comp) return;
      if (!canUseComponent(comp.id)) {
        promptAccessForComponent(comp.id, () => openAiPromptModal(comp));
        return;
      }
      openAiPromptModal(comp);
    });

    // Studio Copy HTML (gated behind $4.99 All-Access)
    document.getElementById('studioCopyBtn')?.addEventListener('click', () => {
      const comp = compMap.get(studioCompId);
      if (!comp) return;
      copyComponentHtml(comp);
    });

    // Studio Download .HTML File (enforced by server /api/export-html + $4.99 gate)
    document.getElementById('studioDownloadBtn')?.addEventListener('click', () => {
      const comp = compMap.get(studioCompId);
      if (!comp) return;
      exportComponentHtml(comp);
    });

    // Close Studio
    document.getElementById('studioCloseBtn')?.addEventListener('click', () => closeStudio());
    studioBackdrop?.addEventListener('click', (e) => {
      if (e.target === studioBackdrop) closeStudio();
    });

    // Website Design Canvas Navigation Binding
    document.getElementById('btnNavCanvas')?.addEventListener('click', () => {
      trackAnalyticsEvent('canvas_open', 'canvas');
      navigateToPageSection('canvasSection', 'btnNavCanvas');
    });

    // MCP Server + Skill UI Navigation & Modal Bindings
    document.getElementById('btnNavMcp')?.addEventListener('click', () => {
      navigateToPageSection('mcpSection', 'btnNavMcp');
    });
    document.getElementById('btnOpenMcpModal')?.addEventListener('click', () => {
      document.getElementById('mcpBackdrop')?.classList.add('open');
    });
    document.getElementById('btnCloseMcpModal')?.addEventListener('click', () => {
      document.getElementById('mcpBackdrop')?.classList.remove('open');
    });
    document.getElementById('mcpBackdrop')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'mcpBackdrop') {
        document.getElementById('mcpBackdrop')?.classList.remove('open');
      }
    });
    document.getElementById('btnJumpMcpSection')?.addEventListener('click', () => {
      document.getElementById('mcpBackdrop')?.classList.remove('open');
      navigateToPageSection('mcpSection', 'btnNavMcp');
    });

    // Pricing Navigation & Checkout Modal Bindings
    document.getElementById('btnNavPricing')?.addEventListener('click', () => {
      navigateToPageSection('pricingSection', 'btnNavPricing');
    });
    document.getElementById('btnFreeBrowseScroll')?.addEventListener('click', () => {
      if (!accessState.authenticated) {
        openAuthModal('signup', {
          notice: 'Create a free account to access any 3 components of your choice every day (HTML, React TSX, Framer & MCP prompts).',
          onAuthenticated: () => navigateToGallerySection('all')
        });
      } else {
        navigateToGallerySection('all');
      }
    });
    document.getElementById('btnHeaderPricingCta')?.addEventListener('click', () => {
      if (accessState.unlocked) {
        navigateToPageSection('pricingSection', 'btnNavPricing');
      } else {
        openCheckoutModal();
      }
    });
    document.getElementById('btnUnlockLibraryCard')?.addEventListener('click', () => {
      if (!accessState.unlocked) openCheckoutModal(null, 'buy');
    });
    document.getElementById('btnOpenRestoreFromPricing')?.addEventListener('click', () => {
      openCheckoutModal(null, 'restore');
    });
    document.getElementById('btnStudioUnlockOverlay')?.addEventListener('click', () => {
      openCheckoutModal();
    });
    document.getElementById('btnBannerUnlockLibrary')?.addEventListener('click', () => {
      openCheckoutModal();
    });
    document.getElementById('btnCloseCheckout')?.addEventListener('click', closeCheckoutModal);
    document.getElementById('checkoutBackdrop')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'checkoutBackdrop') closeCheckoutModal();
    });
    document.querySelectorAll('[data-co-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        setCheckoutModalTab(btn.getAttribute('data-co-tab') || 'buy');
      });
    });
    document.getElementById('btnFillTestCard')?.addEventListener('click', () => {
      const emailEl = document.getElementById('coEmail');
      const nameEl = document.getElementById('coName');
      const cardEl = document.getElementById('coCard');
      const expEl = document.getElementById('coExpiry');
      const cvcEl = document.getElementById('coCvc');
      if (emailEl && !emailEl.value) emailEl.value = 'designer@framevault.dev';
      if (nameEl) nameEl.value = 'Alex Morgan';
      if (cardEl) cardEl.value = '4242 4242 4242 4242';
      if (expEl) expEl.value = '12 / 28';
      if (cvcEl) cvcEl.value = '424';
    });
    document.getElementById('checkoutForm')?.addEventListener('submit', handleCheckoutSubmit);
    document.getElementById('restoreForm')?.addEventListener('submit', handleRestoreSubmit);
    document.getElementById('btnCheckoutSignInGate')?.addEventListener('click', () => {
      const savedAction = pendingPaidAction;
      closeCheckoutModal();
      openCheckoutModal(savedAction, 'buy');
    });

    // Sign in with Email / Google & Account Menu Bindings
    document.getElementById('btnOpenAuthModal')?.addEventListener('click', () => {
      openAuthModal('signin');
    });
    document.getElementById('btnCloseAuthModal')?.addEventListener('click', closeAuthModal);
    document.getElementById('authBackdrop')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'authBackdrop') closeAuthModal();
    });
    document.querySelectorAll('[data-auth-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        setAuthModalTab(btn.getAttribute('data-auth-tab') || 'signin');
      });
    });
    document.getElementById('btnToggleAuthPassword')?.addEventListener('click', () => {
      const pwInput = document.getElementById('authPasswordInput');
      const toggleBtn = document.getElementById('btnToggleAuthPassword');
      if (!pwInput || !toggleBtn) return;
      const isHidden = pwInput.type === 'password';
      pwInput.type = isHidden ? 'text' : 'password';
      toggleBtn.textContent = isHidden ? 'Hide' : 'Show';
    });
    document.getElementById('btnContinueWithGoogle')?.addEventListener('click', () => {
      if (!accessState.googleAuthConfigured) {
        const errEl = document.getElementById('authError');
        if (errEl) {
          errEl.textContent = 'Google Sign-In is not configured on this server yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env, or sign in with email below.';
          errEl.style.display = 'block';
        }
        return;
      }
      try {
        if (pendingPostAuthAction) {
          sessionStorage.setItem('ok_post_auth_checkout', '1');
        } else {
          sessionStorage.removeItem('ok_post_auth_checkout');
        }
      } catch (_) {}
      window.location.href = '/api/auth/google';
    });
    document.getElementById('authEmailForm')?.addEventListener('submit', handleAuthEmailSubmit);

    document.getElementById('btnAccountMenu')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const dd = document.getElementById('accountDropdown');
      const btn = document.getElementById('btnAccountMenu');
      if (!dd || !btn) return;
      const isOpen = dd.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    document.addEventListener('click', (e) => {
      const wrap = document.getElementById('authNavWrap');
      if (wrap && !wrap.contains(e.target)) {
        closeAccountDropdown();
      }
    });
    document.getElementById('btnAccountUpgrade')?.addEventListener('click', () => {
      closeAccountDropdown();
      openCheckoutModal(null, 'buy');
    });
    document.getElementById('btnViewEnablingKey')?.addEventListener('click', () => {
      closeAccountDropdown();
      if (accessState.licenseKey) {
        openLicenseKeyModal({
          licenseKey: accessState.licenseKey,
          email: accessState.email || accessState.user?.email || '',
          emailSent: false
        });
      }
    });
    document.getElementById('btnCopyAccountKey')?.addEventListener('click', (e) => {
      e.stopPropagation();
      copyEnablingKeyToClipboard(accessState.licenseKey, e.currentTarget);
    });
    document.getElementById('btnCopyPricingKey')?.addEventListener('click', (e) => {
      copyEnablingKeyToClipboard(accessState.licenseKey, e.currentTarget);
    });
    document.getElementById('btnCopyIssuedKey')?.addEventListener('click', (e) => {
      const keyText = document.getElementById('issuedKeyValue')?.textContent || accessState.licenseKey;
      copyEnablingKeyToClipboard(keyText, e.currentTarget);
    });
    document.getElementById('btnCloseLicenseKeyModal')?.addEventListener('click', closeLicenseKeyModal);
    document.getElementById('btnDoneIssuedKey')?.addEventListener('click', closeLicenseKeyModal);
    document.getElementById('licenseKeyBackdrop')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'licenseKeyBackdrop') closeLicenseKeyModal();
    });
    document.getElementById('btnSignOut')?.addEventListener('click', handleSignOut);
    document.getElementById('btnResendLicenseEmail')?.addEventListener('click', handleResendLicenseEmail);
    document.getElementById('btnRelockDemo')?.addEventListener('click', async () => {
      try {
        await fetch('/api/license/lock', { method: 'POST' });
      } catch (_) {}
      accessState = {
        ...accessState,
        unlocked: false,
        licenseKey: null,
        email: null,
        method: null
      };
      syncAccessUI();
      showToast('HTML downloads locked on this device');
    });

    // Topbar Quick Section Navigation Links (single delegated listener covers static + dynamic links)
    document.getElementById('topNavLinks')?.addEventListener('click', (e) => {
      const quickBtn = e.target.closest('.ok-top-link[data-quick-sec]');
      if (!quickBtn) return;
      if (!isPlainLeftClick(e)) return;
      e.preventDefault();
      navigateToGallerySection(quickBtn.getAttribute('data-quick-sec') || 'all', quickBtn);
    });

    // Topbar Search Focus Button & Open Featured Studio CTA
    document.getElementById('btnTopSearchFocus')?.addEventListener('click', () => {
      if (searchInput) {
        searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => searchInput.focus(), 180);
      }
    });
    document.getElementById('btnOpenFeaturedStudio')?.addEventListener('click', () => {
      if (components.length > 0) openStudio(components[0].id);
    });

    // Light / Dark Theme Toggle (default Dark)
    document.getElementById('btnThemeToggle')?.addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      try { localStorage.setItem('fv_theme', isDark ? 'dark' : 'light'); } catch (_) {}
      showToast(isDark ? 'Switched to dark theme' : 'Switched to light theme');
    });

    // Slide-Over Component Index Directory Drawer
    const dirBackdrop = document.getElementById('directoryBackdrop');
    document.getElementById('btnToggleDirectory')?.addEventListener('click', () => {
      renderSidebarDirectory();
      dirBackdrop?.classList.add('open');
    });
    document.getElementById('btnCloseDirectory')?.addEventListener('click', () => {
      dirBackdrop?.classList.remove('open');
    });
    dirBackdrop?.addEventListener('click', (e) => {
      if (e.target === dirBackdrop) dirBackdrop.classList.remove('open');
    });
  }

  // Flowing Periwinkle/Cobalt Silk Wave Graphic (matching 21st.dev hero canvas)
  function initHeroWaveCanvas() {
    const canvas = document.getElementById('okHeroWaveCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const ribbons = [
      { amp: 44, freq: 0.0026, speed: 0.42, phase: 0.0, yRatio: 0.42, color: 'rgba(11, 77, 255, 0.20)', grad: null },
      { amp: 56, freq: 0.0021, speed: 0.31, phase: 1.4, yRatio: 0.52, color: 'rgba(99, 102, 241, 0.16)', grad: null },
      { amp: 38, freq: 0.0032, speed: 0.50, phase: 2.8, yRatio: 0.46, color: 'rgba(56, 189, 248, 0.14)', grad: null }
    ];

    function resizeHero() {
      w = window.innerWidth || 1200;
      h = 320;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Cache gradients once per resize instead of allocating 3 per frame
      for (let r = 0; r < ribbons.length; r++) {
        const rb = ribbons[r];
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, rb.color);
        grad.addColorStop(0.5, 'rgba(99, 128, 255, 0.12)');
        grad.addColorStop(1, 'rgba(11, 77, 255, 0.03)');
        rb.grad = grad;
      }
    }
    window.addEventListener('resize', resizeHero, { passive: true });
    resizeHero();

    let heroVisible = true;
    let heroRaf = 0;
    let lastDrawTime = 0;

    function renderFrame(t) {
      ctx.clearRect(0, 0, w, h);
      for (let r = 0; r < ribbons.length; r++) {
        const rb = ribbons[r];
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 36) {
          const y = h * rb.yRatio
            + Math.sin(x * rb.freq + t * rb.speed + rb.phase) * rb.amp
            + Math.cos(x * rb.freq * 1.7 - t * 0.28 + r) * (rb.amp * 0.45);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = rb.grad;
        ctx.fill();
      }
    }

    if (reducedMotion) {
      renderFrame(0);
      return;
    }

    function drawWave(now) {
      heroRaf = 0;
      if (!heroVisible || document.hidden || studioCompId) return;
      if (now - lastDrawTime >= 32) {
        lastDrawTime = now;
        renderFrame((now || 0) * 0.001);
      }
      heroRaf = requestAnimationFrame(drawWave);
    }

    const startHero = () => {
      if (!heroRaf && heroVisible && !document.hidden && !studioCompId) {
        heroRaf = requestAnimationFrame(drawWave);
      }
    };

    const heroObserver = new IntersectionObserver((entries) => {
      heroVisible = Boolean(entries[0]?.isIntersecting);
      if (heroVisible) startHero();
    }, { threshold: 0.01 });
    heroObserver.observe(canvas);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) startHero();
    });
    window.addEventListener('ok-studio-closed', startHero);
    // Start decorative hero wave after first paint to preserve fast LCP
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => startHero(), { timeout: 200 });
    } else {
      setTimeout(startHero, 120);
    }
  }

  // ========================================================================
  // $4.99 ALL-ACCESS PRICING, CHECKOUT & SERVER-GATED HTML EXPORT
  // ========================================================================
  async function reloadLibraryFromServer() {
    try {
      const res = await fetch('/api/library', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.sections) && Array.isArray(data.components)) {
        sections = data.sections;
        components = data.components;
        indexComponentSearchHay(components);
        compMap = new Map(components.map(c => [c.id, c]));
        rebuildComponentSlugIndex();
        accessState.unlocked = Boolean(data.unlocked);
        renderNavigation();
        renderGallery();
      }
    } catch (_) {}
  }

  function syncAccessUI() {
    const unlocked = Boolean(accessState.unlocked);
    const priceLabel = accessState.price || '$4.99';
    document.querySelectorAll('[data-price-text]').forEach(el => {
      el.textContent = priceLabel;
    });

    const headerBtn = document.getElementById('btnHeaderPricingCta');
    if (headerBtn) {
      headerBtn.textContent = unlocked ? 'Complete License Active' : `Complete License · ${priceLabel}`;
      headerBtn.classList.toggle('ok-cta-blue', !unlocked);
      headerBtn.classList.toggle('ok-cta-unlocked', unlocked);
    }

    const freeBrowseBtn = document.getElementById('btnFreeBrowseScroll');
    if (freeBrowseBtn) {
      freeBrowseBtn.textContent = accessState.authenticated ? 'Browse Free Components (3/day)' : 'Create Free Account';
    }

    const bannerEl = document.getElementById('libraryUnlockBanner');
    if (bannerEl) {
      bannerEl.classList.toggle('hidden', unlocked);
    }

    const isCliFormat = studioCodeFormat === 'cli';
    const isFramerFormat = studioCodeFormat === 'framer';
    const isTsxFormat = studioCodeFormat === 'tsx';
    const studioCanUse = canUseComponent(studioCompId);
    const studioLockHint = accessState.authenticated
      ? `Daily free limit reached (3/3) — Get complete license (${priceLabel} one-time, not monthly) for unlimited`
      : `Create a free account for any 3 components/day, or get the complete license (${priceLabel} one-time, not monthly)`;

    const studioDlBtn = document.getElementById('studioDownloadBtn');
    setLockedButtonLabel(
      studioDlBtn,
      isFramerFormat ? 'Download .framer.tsx' : (isTsxFormat || isCliFormat) ? 'Download .tsx' : 'Download .html',
      studioCanUse,
      isFramerFormat ? 'Download Framer Code Component (.framer.tsx)' : (isTsxFormat || isCliFormat) ? 'Download TypeScript + React (.tsx)' : 'Download standalone .html',
      studioLockHint
    );

    const studioCopyBtn = document.getElementById('studioCopyBtn');
    setLockedButtonLabel(
      studioCopyBtn,
      isCliFormat ? 'Copy CLI' : isFramerFormat ? 'Copy Framer' : isTsxFormat ? 'Copy TSX' : 'Copy HTML',
      studioCanUse,
      isCliFormat ? `Copy ${studioCliPm} CLI install command` : isFramerFormat ? 'Copy customized Framer Code Component (.tsx)' : isTsxFormat ? 'Copy customized React TypeScript (.tsx)' : 'Copy customized HTML',
      studioLockHint
    );

    const studioFramerBtn = document.getElementById('studioFramerBtn');
    setLockedButtonLabel(
      studioFramerBtn,
      'Framer',
      studioCanUse,
      'Copy & paste onto Framer (Direct Canvas Paste, .framer.tsx with 14 controls, Embed HTML, or Canvas SVG)',
      studioLockHint
    );

    const studioFigmaBtn = document.getElementById('studioFigmaBtn');
    setLockedButtonLabel(
      studioFigmaBtn,
      'Figma',
      studioCanUse,
      'Edit in Figma (copy editable SVG layers or design tokens)',
      studioLockHint
    );

    const studioAiPromptBtn = document.getElementById('studioMcpPromptBtn');
    setLockedButtonLabel(
      studioAiPromptBtn,
      'AI Prompt',
      studioCanUse,
      'Open AI Remix Prompt builder (framevault-ui MCP)',
      studioLockHint
    );

    const studioCodeModeBtn = document.querySelector('[data-stage-mode="code"]');
    setLockedButtonLabel(
      studioCodeModeBtn,
      'Code',
      studioCanUse,
      'View standalone HTML source code',
      studioLockHint
    );

    setLockedButtonLabel(
      document.getElementById('btnCopyMcpConfigSection'),
      'Copy JSON',
      unlocked,
      'Copy MCP JSON config',
      `Locked — Pay ${priceLabel} to unlock MCP config`
    );
    setLockedButtonLabel(
      document.getElementById('btnCopyMcpConfigModal'),
      'Copy MCP JSON Config',
      unlocked,
      'Copy MCP JSON config',
      `Locked — Pay ${priceLabel} to unlock MCP config`
    );
    setLockedButtonLabel(
      document.getElementById('btnCopySkillMdSection'),
      'Copy SKILL.md',
      unlocked,
      'Copy SKILL.md',
      `Locked — Pay ${priceLabel} to unlock SKILL.md`
    );
    setLockedButtonLabel(
      document.getElementById('btnCopySkillMdModal'),
      'Copy SKILL.md',
      unlocked,
      'Copy SKILL.md',
      `Locked — Pay ${priceLabel} to unlock SKILL.md`
    );
    const selectedPromptCompId = document.getElementById('mcpPromptCompSelect')?.value || components[0]?.id || null;
    const canUseSelectedPrompt = canUseComponent(selectedPromptCompId);
    setLockedButtonLabel(
      document.getElementById('btnPreviewAgentPrompt'),
      'Preview',
      canUseSelectedPrompt,
      'Preview and customize AI Remix Prompt',
      studioLockHint
    );
    setLockedButtonLabel(
      document.getElementById('btnCopyAgentPrompt'),
      'Copy Prompt',
      canUseSelectedPrompt,
      'Copy AI Remix Prompt',
      studioLockHint
    );

    const studioOverlayBtn = document.getElementById('btnStudioUnlockOverlay');
    if (studioOverlayBtn) {
      studioOverlayBtn.textContent = `Get Complete License — ${priceLabel}`;
    }

    const statusPill = document.getElementById('pricingStatusPill');
    if (statusPill) {
      statusPill.textContent = unlocked ? 'License Active' : `One-Time · ${components.length} Components`;
      statusPill.classList.toggle('unlocked', unlocked);
    }

    const unlockCardBtn = document.getElementById('btnUnlockLibraryCard');
    if (unlockCardBtn) {
      unlockCardBtn.textContent = unlocked ? 'Complete License Active' : `Get Complete License — ${priceLabel}`;
      unlockCardBtn.disabled = unlocked;
    }

    const licenseMeta = document.getElementById('pricingLicenseMeta');
    const licenseKeyText = document.getElementById('pricingLicenseKeyText');
    const restoreWrap = document.getElementById('pricingRestoreWrap');
    const relockBtn = document.getElementById('btnRelockDemo');
    if (licenseMeta && licenseKeyText) {
      licenseMeta.style.display = unlocked ? 'flex' : 'none';
      licenseKeyText.textContent = accessState.licenseKey ? `License: ${accessState.licenseKey}` : '';
    }
    if (restoreWrap) {
      restoreWrap.style.display = unlocked ? 'none' : 'flex';
    }
    if (relockBtn) {
      const isPaidGateway =
        accessState.method === 'stripe' ||
        accessState.method === 'stripe-webhook' ||
        accessState.method === 'razorpay' ||
        accessState.method === 'razorpay-webhook';
      relockBtn.textContent = isPaidGateway ? 'Lock on this device' : 'Lock access';
    }

    // Sync Checkout modal controls to server mode (Razorpay, Stripe, or local demo)
    const coAuthGate = document.getElementById('coAuthGate');
    const coSignedInFields = document.getElementById('coSignedInFields');
    const coEmailEl = document.getElementById('coEmail');
    const isSignedIn = Boolean(accessState.authenticated && accessState.user);
    if (coAuthGate) coAuthGate.style.display = isSignedIn ? 'none' : 'flex';
    if (coSignedInFields) coSignedInFields.style.display = isSignedIn ? 'flex' : 'none';
    if (coEmailEl) {
      if (isSignedIn && accessState.user?.email) {
        coEmailEl.value = accessState.user.email;
        coEmailEl.readOnly = true;
      } else {
        coEmailEl.readOnly = false;
      }
    }

    const demoFields = document.getElementById('coDemoCardFields');
    const submitBtn = document.getElementById('btnCheckoutSubmit');
    const resendBtn = document.getElementById('btnResendLicenseEmail');
    const footNote = document.getElementById('checkoutFootNote');
    const hasLiveGateway = Boolean(accessState.razorpayConfigured || accessState.stripeConfigured);
    const showDemoFields = !hasLiveGateway && Boolean(accessState.demoCheckoutEnabled);
    if (demoFields) {
      demoFields.style.display = showDemoFields ? 'flex' : 'none';
    }
    if (submitBtn) {
      if (accessState.razorpayConfigured) {
        submitBtn.textContent = `Pay with Razorpay — ${priceLabel}`;
      } else if (accessState.stripeConfigured) {
        submitBtn.textContent = `Continue to Stripe Checkout — ${priceLabel}`;
      } else {
        submitBtn.textContent = `Pay ${priceLabel} & Unlock HTML Downloads`;
      }
    }
    if (footNote) {
      const gatewayLabel = accessState.razorpayConfigured
        ? 'Secured by Razorpay (UPI, Cards, NetBanking)'
        : accessState.stripeConfigured
          ? 'Secured by Stripe Checkout'
          : 'Server-verified access';
      footNote.innerHTML = `${gatewayLabel} · Downloads are enforced by <code>/api/export-html</code> (${escapeHtml(priceLabel)} one-time complete license, not monthly).`;
    }
    if (resendBtn) {
      resendBtn.style.display = accessState.emailConfigured ? 'block' : 'none';
    }

    const usageSig = accessState.dailyUsage
      ? `${accessState.dailyUsage.used}/${accessState.dailyUsage.limit}:${(accessState.dailyUsage.componentIds || []).join(',')}`
      : 'none';
    const accessKey = `${unlocked}:${Boolean(accessState.authenticated)}:${usageSig}:${priceLabel}`;
    if (accessKey !== lastSyncedAccessKey) {
      lastSyncedAccessKey = accessKey;
      const cardLockTip = accessState.authenticated
        ? `Daily limit reached (3/3 used today) — Get complete license (${priceLabel} one-time, not monthly) for unlimited`
        : `Create a free account for any 3 components/day, or get the complete license (${priceLabel} one-time, not monthly)`;
      document.querySelectorAll('.btn-download-card').forEach(btn => {
        const cid = btn.closest('.ok-card')?.dataset.id || null;
        setLockedButtonLabel(
          btn,
          'HTML',
          canUseComponent(cid),
          'Download standalone .html',
          cardLockTip
        );
      });
      document.querySelectorAll('.btn-download-tsx').forEach(btn => {
        const cid = btn.closest('.ok-card')?.dataset.id || null;
        setLockedButtonLabel(
          btn,
          'TSX',
          canUseComponent(cid),
          'Download React TypeScript .tsx',
          cardLockTip
        );
      });
      document.querySelectorAll('.btn-copy-framer').forEach(btn => {
        const cid = btn.closest('.ok-card')?.dataset.id || null;
        const directReady = hasFramerCanvasUrl(cid);
        setLockedButtonLabel(
          btn,
          'Framer',
          canUseComponent(cid),
          directReady
            ? 'Copy for Framer Canvas (press Cmd+V / Ctrl+V on Framer canvas · Shift+click for all Framer options)'
            : 'Copy & paste onto Framer (Canvas SVG, .framer.tsx with 14 controls, Embed HTML, or Framer Plugin)',
          cardLockTip
        );
      });
      document.querySelectorAll('.btn-open-cli').forEach(btn => {
        const cid = btn.closest('.ok-card')?.dataset.id || null;
        setLockedButtonLabel(
          btn,
          'CLI',
          canUseComponent(cid),
          'Install via CLI (pnpm, npm, yarn, bun)',
          cardLockTip
        );
      });
      document.querySelectorAll('.btn-card-ai-prompt').forEach(btn => {
        const cid = btn.closest('.ok-card')?.dataset.id || null;
        setLockedButtonLabel(
          btn,
          'AI Prompt',
          canUseComponent(cid),
          'Open AI Remix Prompt (framevault-ui MCP)',
          cardLockTip
        );
      });
      document.querySelectorAll('.btn-open-figma').forEach(btn => {
        const cid = btn.closest('.ok-card')?.dataset.id || null;
        setLockedButtonLabel(
          btn,
          'Figma',
          canUseComponent(cid),
          'Edit in Figma (copy editable SVG or design tokens)',
          cardLockTip
        );
      });
    }

    syncSectionPromptPreview();
    if (typeof refreshMcpInfo === 'function' && mcpInfoCache && Boolean(mcpInfoCache.locked) === unlocked) {
      refreshMcpInfo();
    }

    if (studioCompId) {
      const comp = compMap.get(studioCompId);
      if (comp) updateStudioCodeView(comp, true);
    }

    syncAuthUI();
  }

  function closeAccountDropdown() {
    const dd = document.getElementById('accountDropdown');
    const btn = document.getElementById('btnAccountMenu');
    if (dd) dd.classList.remove('open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function syncAuthUI() {
    const user = accessState.authenticated && accessState.user ? accessState.user : null;
    const signInBtn = document.getElementById('btnOpenAuthModal');
    const accountBtn = document.getElementById('btnAccountMenu');
    const avatarEl = document.getElementById('accountAvatar');
    const nameEl = document.getElementById('accountDisplayName');
    const ddNameEl = document.getElementById('accountDdName');
    const ddEmailEl = document.getElementById('accountDdEmail');
    const ddProviderEl = document.getElementById('accountDdProvider');
    const ddLicenseEl = document.getElementById('accountDdLicenseStatus');
    const ddKeyWrap = document.getElementById('accountDdKeyWrap');
    const ddKeyText = document.getElementById('accountDdKeyText');
    const viewKeyBtn = document.getElementById('btnViewEnablingKey');
    const upgradeBtn = document.getElementById('btnAccountUpgrade');

    if (signInBtn) signInBtn.style.display = user ? 'none' : '';
    if (accountBtn) accountBtn.style.display = user ? 'inline-flex' : 'none';
    if (!user) {
      closeAccountDropdown();
      return;
    }

    const displayName = user.name || (user.email ? user.email.split('@')[0] : 'Account');
    const initial = (displayName || 'U').trim().charAt(0).toUpperCase();

    if (avatarEl) {
      if (user.avatarUrl) {
        avatarEl.innerHTML = '';
        const img = document.createElement('img');
        img.src = user.avatarUrl;
        img.alt = displayName;
        img.referrerPolicy = 'no-referrer';
        avatarEl.appendChild(img);
      } else {
        avatarEl.textContent = initial;
      }
    }
    if (nameEl) nameEl.textContent = displayName;
    if (ddNameEl) ddNameEl.textContent = displayName;
    if (ddEmailEl) ddEmailEl.textContent = user.email || '';
    if (ddProviderEl) {
      ddProviderEl.textContent =
        user.provider === 'google'
          ? 'Google account'
          : user.provider === 'email+google'
            ? 'Email & Google'
            : 'Email account';
    }
    if (ddLicenseEl) {
      if (accessState.unlocked) {
        ddLicenseEl.textContent = 'Complete License Active';
      } else if (accessState.dailyUsage) {
        const rem = Number(accessState.dailyUsage.remaining ?? 0);
        const lim = Number(accessState.dailyUsage.limit ?? 3);
        ddLicenseEl.textContent = `Free Tier · ${rem}/${lim} free left today`;
      } else {
        ddLicenseEl.textContent = 'Free Tier · 3/3 free left today';
      }
      ddLicenseEl.classList.toggle('unlocked', Boolean(accessState.unlocked));
    }
    const activeKey = accessState.unlocked ? (accessState.enablingKey || accessState.licenseKey || '') : '';
    if (ddKeyWrap && ddKeyText) {
      ddKeyWrap.style.display = activeKey ? 'flex' : 'none';
      ddKeyText.textContent = activeKey;
    }
    if (viewKeyBtn) {
      viewKeyBtn.style.display = activeKey ? '' : 'none';
    }
    if (upgradeBtn) {
      upgradeBtn.style.display = accessState.unlocked ? 'none' : '';
    }
  }

  function setAuthModalTab(mode = 'signin') {
    authModalMode = mode === 'signup' ? 'signup' : 'signin';
    const isSignup = authModalMode === 'signup';
    document.querySelectorAll('[data-auth-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-auth-tab') === authModalMode);
    });
    const titleEl = document.getElementById('authModalTitle');
    const nameGroup = document.getElementById('authNameGroup');
    const pwInput = document.getElementById('authPasswordInput');
    const submitBtn = document.getElementById('btnAuthSubmit');
    const errEl = document.getElementById('authError');

    if (titleEl) titleEl.textContent = isSignup ? 'Create your account' : 'Sign in to FrameVault';
    if (nameGroup) nameGroup.style.display = isSignup ? 'flex' : 'none';
    if (pwInput) pwInput.setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');
    if (submitBtn) submitBtn.textContent = isSignup ? 'Create Account' : 'Sign in with Email';
    if (errEl) {
      errEl.style.display = 'none';
      errEl.textContent = '';
    }

    setTimeout(() => {
      document.getElementById(isSignup ? 'authNameInput' : 'authEmailInput')?.focus();
    }, 40);
  }

  function openAuthModal(initialMode = 'signin', options = {}) {
    const errEl = document.getElementById('authError');
    if (errEl) {
      errEl.style.display = 'none';
      errEl.textContent = '';
    }
    const noticeEl = document.getElementById('authNotice');
    if (noticeEl) {
      if (options.notice) {
        noticeEl.textContent = options.notice;
        noticeEl.style.display = 'block';
      } else {
        noticeEl.textContent = '';
        noticeEl.style.display = 'none';
      }
    }
    pendingPostAuthAction = typeof options.onAuthenticated === 'function' ? options.onAuthenticated : null;
    const backdrop = document.getElementById('authBackdrop');
    if (backdrop) {
      backdrop.classList.add('open');
      setAuthModalTab(initialMode);
    }
  }

  function closeAuthModal() {
    document.getElementById('authBackdrop')?.classList.remove('open');
    const noticeEl = document.getElementById('authNotice');
    if (noticeEl) {
      noticeEl.textContent = '';
      noticeEl.style.display = 'none';
    }
    pendingPostAuthAction = null;
  }

  async function handleAuthEmailSubmit(e) {
    e.preventDefault();
    const errEl = document.getElementById('authError');
    const submitBtn = document.getElementById('btnAuthSubmit');
    const showErr = (msg) => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
      }
    };

    if (errEl) errEl.style.display = 'none';
    const email = (document.getElementById('authEmailInput')?.value || '').trim();
    const password = document.getElementById('authPasswordInput')?.value || '';
    const name = (document.getElementById('authNameInput')?.value || '').trim();
    const isSignup = authModalMode === 'signup';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showErr('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      showErr('Password must be at least 8 characters.');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = isSignup ? 'Creating account...' : 'Signing in...';
    }

    try {
      const endpoint = isSignup ? '/api/auth/signup' : '/api/auth/login';
      const payload = isSignup ? { email, password, name } : { email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showErr(data.error || 'Authentication failed. Please try again.');
        return;
      }

      accessState.authenticated = true;
      accessState.user = data.user || null;
      accessState.dailyUsage = data.dailyUsage || null;
      if (data.licenseUnlocked) {
        await fetchAccessStatus();
        await reloadLibraryFromServer();
      } else {
        syncAccessUI();
      }

      const pwInput = document.getElementById('authPasswordInput');
      if (pwInput) pwInput.value = '';
      const postAuthCallback = pendingPostAuthAction;
      closeAuthModal();
      showToast(
        data.licenseUnlocked
          ? `Signed in as ${data.user?.email} — All-Access Pass restored!`
          : isSignup
            ? `Welcome to FrameVault, ${data.user?.name || data.user?.email}!`
            : `Signed in as ${data.user?.email}`
      );
      if (typeof postAuthCallback === 'function') {
        postAuthCallback();
      }
    } catch (_) {
      showErr('Network error. Make sure the FrameVault server is running.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = authModalMode === 'signup' ? 'Create Account' : 'Sign in with Email';
      }
    }
  }

  async function handleSignOut() {
    closeAccountDropdown();
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (_) {}
    accessState.authenticated = false;
    accessState.user = null;
    accessState.dailyUsage = null;
    syncAccessUI();
    showToast('Signed out.');
  }

  async function fetchAccessStatus() {
    try {
      const params = new URLSearchParams(window.location.search);
      const sid = params.get('session_id');
      const authStatus = params.get('auth');
      const authError = params.get('auth_error');
      const url = sid ? `/api/access-status?session_id=${encodeURIComponent(sid)}` : '/api/access-status';
      const res = await fetch(url);
      if (res.ok) {
        accessState = { ...accessState, ...(await res.json()) };
        syncAccessUI();
        if (sid && accessState.unlocked) {
          window.history.replaceState({}, document.title, window.location.pathname);
          const issuedKey = accessState.enablingKey || accessState.licenseKey;
          if (issuedKey) {
            openLicenseKeyModal({
              licenseKey: issuedKey,
              email: accessState.email || accessState.user?.email || '',
              emailSent: Boolean(accessState.emailConfigured)
            });
          } else {
            showToast('HTML downloads unlocked across all components!');
          }
        } else if (authStatus === 'google_success') {
          window.history.replaceState({}, document.title, window.location.pathname);
          const who = accessState.user?.name || accessState.user?.email || 'your Google account';
          showToast(
            accessState.unlocked
              ? `Signed in with Google (${who}) — All-Access Pass active!`
              : `Signed in with Google as ${who}`
          );
          let resumeCheckout = false;
          try {
            resumeCheckout = sessionStorage.getItem('ok_post_auth_checkout') === '1';
            sessionStorage.removeItem('ok_post_auth_checkout');
          } catch (_) {}
          if (resumeCheckout && accessState.authenticated && !accessState.unlocked) {
            openCheckoutModal(null, 'buy');
          }
        } else if (authError) {
          window.history.replaceState({}, document.title, window.location.pathname);
          const errorMessages = {
            google_not_configured: 'Google Sign-In is not configured on this server.',
            google_cancelled: 'Google Sign-In was cancelled.',
            invalid_state: 'Google Sign-In session expired. Please try again.',
            google_exchange_failed: 'Could not complete Google Sign-In. Please try again.'
          };
          showToast(errorMessages[authError] || 'Google Sign-In failed. Please try again.');
        }
      }
    } catch (_) {}
  }

  function setCheckoutModalTab(tab = 'buy') {
    const isRestore = tab === 'restore';
    document.querySelectorAll('[data-co-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-co-tab') === (isRestore ? 'restore' : 'buy'));
    });
    const coForm = document.getElementById('checkoutForm');
    const reForm = document.getElementById('restoreForm');
    if (coForm) coForm.style.display = isRestore ? 'none' : 'flex';
    if (reForm) reForm.style.display = isRestore ? 'flex' : 'none';
    setTimeout(() => {
      document.getElementById(isRestore ? 'restoreLicenseKey' : 'coEmail')?.focus();
    }, 40);
  }

  function openCheckoutModal(onUnlockedAction = null, initialTab = 'buy') {
    if (initialTab !== 'restore' && !accessState.authenticated) {
      openAuthModal('signin', {
        notice: 'Sign in or create an account to purchase the All-Access Pass. Your license will be linked to your account.',
        onAuthenticated: () => {
          if (accessState.unlocked) {
            if (typeof onUnlockedAction === 'function') onUnlockedAction();
          } else {
            openCheckoutModal(onUnlockedAction, 'buy');
          }
        }
      });
      return;
    }
    if (initialTab === 'buy') trackAnalyticsEvent('checkout_open', 'pricing');
    pendingPaidAction = onUnlockedAction;
    for (const id of ['checkoutError', 'restoreError']) {
      const errEl = document.getElementById(id);
      if (errEl) {
        errEl.style.display = 'none';
        errEl.textContent = '';
      }
    }
    syncAccessUI();
    if (accessState.authenticated && accessState.user?.email) {
      const coEmailEl = document.getElementById('coEmail');
      const reEmailEl = document.getElementById('restoreEmail');
      if (coEmailEl) {
        coEmailEl.value = accessState.user.email;
        coEmailEl.readOnly = true;
      }
      if (reEmailEl && !reEmailEl.value) reEmailEl.value = accessState.user.email;
    }
    const backdrop = document.getElementById('checkoutBackdrop');
    if (backdrop) {
      backdrop.classList.add('open');
      setCheckoutModalTab(initialTab);
    }
  }

  function closeCheckoutModal() {
    document.getElementById('checkoutBackdrop')?.classList.remove('open');
    pendingPaidAction = null;
  }

  async function copyEnablingKeyToClipboard(key, btnEl = null) {
    const cleanKey = String(key || '').trim();
    if (!cleanKey) return;
    try {
      await navigator.clipboard.writeText(cleanKey);
      showToast('Enabling key copied to clipboard');
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = 'Copied!';
        setTimeout(() => {
          btnEl.textContent = orig;
        }, 1600);
      }
    } catch (_) {
      showToast(`Enabling key: ${cleanKey}`);
    }
  }

  function openLicenseKeyModal({ licenseKey, email = '', emailSent = false, onContinue = null } = {}) {
    const key = String(licenseKey || '').trim();
    if (!key) {
      if (typeof onContinue === 'function') onContinue();
      return;
    }
    pendingPostKeyAction = typeof onContinue === 'function' ? onContinue : null;
    const keyEl = document.getElementById('issuedKeyValue');
    const noteEl = document.getElementById('issuedKeyEmailNote');
    const doneBtn = document.getElementById('btnDoneIssuedKey');
    if (keyEl) keyEl.textContent = key;
    if (noteEl) {
      if (emailSent && email) {
        noteEl.textContent = `A copy of your enabling key has also been emailed to ${email} and saved to your account.`;
        noteEl.style.display = 'block';
      } else if (email) {
        noteEl.textContent = `Linked to ${email}. You can also copy this enabling key anytime from your account menu.`;
        noteEl.style.display = 'block';
      } else {
        noteEl.style.display = 'none';
      }
    }
    if (doneBtn) {
      doneBtn.textContent = pendingPostKeyAction ? 'Continue' : 'Done';
    }
    document.getElementById('licenseKeyBackdrop')?.classList.add('open');
  }

  function closeLicenseKeyModal() {
    document.getElementById('licenseKeyBackdrop')?.classList.remove('open');
    const cb = pendingPostKeyAction;
    pendingPostKeyAction = null;
    if (typeof cb === 'function') cb();
  }

  let razorpaySdkPromise = null;
  function loadRazorpayCheckoutScript() {
    if (window.Razorpay) return Promise.resolve(window.Razorpay);
    if (razorpaySdkPromise) return razorpaySdkPromise;
    razorpaySdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => {
        if (window.Razorpay) resolve(window.Razorpay);
        else reject(new Error('Razorpay Checkout SDK unavailable'));
      };
      script.onerror = () => {
        razorpaySdkPromise = null;
        reject(new Error('Failed to load Razorpay Checkout SDK'));
      };
      document.head.appendChild(script);
    });
    return razorpaySdkPromise;
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    const errEl = document.getElementById('checkoutError');
    const submitBtn = document.getElementById('btnCheckoutSubmit');
    const showErr = (msg) => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
      }
    };

    if (!accessState.authenticated) {
      const savedAction = pendingPaidAction;
      closeCheckoutModal();
      openCheckoutModal(savedAction, 'buy');
      return;
    }

    if (errEl) errEl.style.display = 'none';
    if (submitBtn) submitBtn.disabled = true;

    let keepButtonManaged = false;
    try {
      const email = (accessState.user?.email || document.getElementById('coEmail')?.value || '').trim();
      const sessRes = await fetch('/api/checkout/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const sessData = await sessRes.json();
      if (sessRes.status === 401 && sessData.authRequired) {
        accessState.authenticated = false;
        accessState.user = null;
        syncAccessUI();
        const savedAction = pendingPaidAction;
        closeCheckoutModal();
        openCheckoutModal(savedAction, 'buy');
        return;
      }
      if (!sessRes.ok) {
        showErr(sessData.error || 'Checkout is currently unavailable.');
        return;
      }

      if (sessData.mode === 'razorpay' && sessData.orderId && sessData.keyId) {
        let RazorpayCtor;
        try {
          RazorpayCtor = await loadRazorpayCheckoutScript();
        } catch (sdkErr) {
          showErr(sdkErr.message || 'Unable to load Razorpay Checkout. Check your internet connection.');
          return;
        }

        keepButtonManaged = true;
        const rzp = new RazorpayCtor({
          key: sessData.keyId,
          amount: sessData.amount,
          currency: sessData.currency || 'INR',
          name: sessData.name || 'FrameVault',
          description: sessData.description || 'FrameVault All-Access Component Library',
          order_id: sessData.orderId,
          prefill: { email: sessData.email || email },
          theme: { color: '#0b4dff' },
          modal: {
            ondismiss: () => {
              if (submitBtn) submitBtn.disabled = false;
            }
          },
          handler: async (response) => {
            try {
              const verifyRes = await fetch('/api/checkout/razorpay/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  email: sessData.email || email
                })
              });
              const verifyData = await verifyRes.json();
              if (!verifyRes.ok || !verifyData.unlocked) {
                showErr(verifyData.error || 'Razorpay payment verification failed.');
                return;
              }
              accessState = { ...accessState, ...verifyData, unlocked: true };
              const callback = pendingPaidAction;
              closeCheckoutModal();
              syncAccessUI();
              await reloadLibraryFromServer();
              showToast(`Paid ${accessState.price || ''} · Enabling key issued!`);
              openLicenseKeyModal({
                licenseKey: verifyData.enablingKey || verifyData.licenseKey,
                email: verifyData.email || accessState.user?.email || '',
                emailSent: Boolean(verifyData.emailSent),
                onContinue: callback
              });
            } catch (_) {
              showErr('Network error verifying Razorpay payment. Use Restore License if charged.');
            } finally {
              if (submitBtn) submitBtn.disabled = false;
            }
          }
        });
        rzp.on('payment.failed', (resp) => {
          showErr(resp?.error?.description || 'Razorpay payment failed. Please try again.');
          if (submitBtn) submitBtn.disabled = false;
        });
        rzp.open();
        return;
      }

      if (sessData.mode === 'stripe' && sessData.checkoutUrl) {
        window.location.href = sessData.checkoutUrl;
        return;
      }

      const payload = {
        email,
        cardholder: document.getElementById('coName')?.value || '',
        cardNumber: document.getElementById('coCard')?.value || '',
        expiry: document.getElementById('coExpiry')?.value || '',
        cvc: document.getElementById('coCvc')?.value || ''
      };

      const res = await fetch('/api/checkout/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.unlocked) {
        showErr(data.error || 'Payment could not be verified.');
        return;
      }

      accessState = { ...accessState, ...data, unlocked: true };
      const callback = pendingPaidAction;
      closeCheckoutModal();
      syncAccessUI();
      await reloadLibraryFromServer();
      showToast(`Paid ${accessState.price || '$4.99'} · Enabling key issued!`);
      openLicenseKeyModal({
        licenseKey: data.enablingKey || data.licenseKey,
        email: data.email || accessState.user?.email || '',
        emailSent: Boolean(data.emailSent),
        onContinue: callback
      });
    } catch (_) {
      showErr('Network error verifying payment. Please try again.');
    } finally {
      if (!keepButtonManaged && submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleRestoreSubmit(e) {
    e.preventDefault();
    const errEl = document.getElementById('restoreError');
    const submitBtn = document.getElementById('btnRestoreSubmit');
    const showErr = (msg) => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
      }
    };

    if (errEl) errEl.style.display = 'none';
    if (submitBtn) submitBtn.disabled = true;

    try {
      const licenseKey = (document.getElementById('restoreLicenseKey')?.value || '').trim();
      const email = (document.getElementById('restoreEmail')?.value || '').trim();
      const res = await fetch('/api/license/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey, email })
      });
      const data = await res.json();
      if (!res.ok || !data.unlocked) {
        showErr(data.error || 'Could not restore license.');
        return;
      }

      accessState = { ...accessState, ...data, unlocked: true };
      const callback = pendingPaidAction;
      closeCheckoutModal();
      syncAccessUI();
      showToast(`License ${data.licenseKey} restored!`);
      if (typeof callback === 'function') callback();
    } catch (_) {
      showErr('Network error restoring license. Please try again.');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleResendLicenseEmail() {
    const errEl = document.getElementById('restoreError');
    const email = (document.getElementById('restoreEmail')?.value || '').trim();
    if (!email) {
      if (errEl) {
        errEl.textContent = 'Enter your purchase email above to resend your license key.';
        errEl.style.display = 'block';
      }
      return;
    }
    try {
      const res = await fetch('/api/license/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, resend: true })
      });
      const data = await res.json();
      if (!res.ok) {
        if (errEl) {
          errEl.textContent = data.error || 'Unable to resend license key.';
          errEl.style.display = 'block';
        }
        return;
      }
      if (errEl) errEl.style.display = 'none';
      showToast(data.message || 'Check your inbox for your license key.');
    } catch (_) {
      showToast('Network error sending license email.');
    }
  }

  async function exportComponentHtml(comp, format = studioCodeFormat) {
    const fmt = format === 'framer' ? 'framer' : (format === 'tsx' || format === 'cli') ? 'tsx' : 'html';
    const liveComp = (comp && compMap.get(comp.id)) || comp;
    if (!liveComp || !canUseComponent(liveComp.id)) {
      promptAccessForComponent(liveComp?.id, () => exportComponentHtml(liveComp, fmt));
      return;
    }

    const pascalName = String(liveComp.name || 'Component')
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join('') || 'FrameVaultComponent';
    const filename = fmt === 'framer'
      ? `${pascalName}.framer.tsx`
      : fmt === 'tsx'
        ? `${pascalName}.tsx`
        : `${liveComp.section}-${liveComp.name.replace(/\s+/g, '-')}-custom.html`;

    try {
      const res = await fetch('/api/export-html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: liveComp.id,
          format: fmt,
          filename,
          controlParameterSet: liveComp.controlParameterSet
        })
      });

      if (res.status === 402) {
        const errData = await res.json().catch(() => ({}));
        if (errData.dailyUsage) applyDailyUsageFromResponse(errData.dailyUsage);
        else {
          accessState.unlocked = false;
          syncAccessUI();
        }
        promptAccessForComponent(liveComp.id, () => exportComponentHtml(liveComp, fmt));
        return;
      }
      if (!res.ok) {
        showToast('Download failed on server');
        return;
      }

      applyDailyUsageFromResponse(null, res.headers, liveComp.id);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${filename}`);
    } catch (_) {
      showToast('Download error');
    }
  }

  async function copyComponentHtml(comp, format = studioCodeFormat) {
    if (format === 'cli') {
      const liveComp = (comp && compMap.get(comp.id)) || comp;
      if (!liveComp || !canUseComponent(liveComp.id)) {
        promptAccessForComponent(liveComp?.id, () => copyComponentHtml(liveComp, 'cli'));
        return;
      }
      try {
        const data = (studioCliData && studioCliData.id === liveComp.id)
          ? studioCliData
          : await fetchCliInstall(liveComp);
        if (data.locked) {
          if (!data.dailyLimitReached) {
            accessState.unlocked = false;
            syncAccessUI();
          }
          promptAccessForComponent(liveComp.id, () => copyComponentHtml(liveComp, 'cli'));
          return;
        }
        studioCliData = data;
        renderStudioCliView(data);
        const cmd = data.commands?.[studioCliPm] || data.commands?.pnpm || '';
        await copyTextSafe(cmd, `Copied ${studioCliPm} CLI command for ${liveComp.name}`);
      } catch (_) {
        showToast('Unable to copy CLI install command');
      }
      return;
    }
    const fmt = format === 'framer' ? 'framer' : format === 'tsx' ? 'tsx' : 'html';
    const liveComp = (comp && compMap.get(comp.id)) || comp;
    if (!liveComp || !canUseComponent(liveComp.id)) {
      promptAccessForComponent(liveComp?.id, () => copyComponentHtml(liveComp, fmt));
      return;
    }
    try {
      const result = await fetchLicensedSource(liveComp, fmt);
      if (result.locked) {
        if (!result.dailyLimitReached) {
          accessState.unlocked = false;
          syncAccessUI();
        }
        promptAccessForComponent(liveComp.id, () => copyComponentHtml(liveComp, fmt));
        return;
      }
      const toastMsg = fmt === 'framer'
        ? `Copied Framer Code Component for ${liveComp.name}! In Framer: Assets → Code → New File → Paste`
        : `Copied customized ${fmt === 'tsx' ? 'React TypeScript (.tsx)' : 'HTML'} for ${liveComp.name}`;
      await copyTextSafe(result.code || result.html, toastMsg);
    } catch (_) {
      showToast(`Unable to copy ${fmt === 'framer' ? 'Framer Code Component' : fmt === 'tsx' ? 'React TSX' : 'HTML'}`);
    }
  }

  // ========================================================================
  // MCP SERVER + AGENT SKILL DELIVERY UI
  // ========================================================================
  let mcpInfoCache = null;
  let activeMcpIde = 'antigravity';
  let activeAiPromptCompId = null;
  let activeFigmaCompId = null;
  let activeFigmaBundle = null;
  let activeFramerCompId = null;
  let activeFramerBundle = null;

  function parseCssColorToHexOpacity(rawColor) {
    const s = String(rawColor || '').trim();
    if (!s || s === 'transparent' || s === 'none') return null;
    const m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (!m) return null;
    const r = Math.max(0, Math.min(255, Math.round(Number(m[1]))));
    const g = Math.max(0, Math.min(255, Math.round(Number(m[2]))));
    const b = Math.max(0, Math.min(255, Math.round(Number(m[3]))));
    const a = m[4] !== undefined ? Math.max(0, Math.min(1, Number(m[4]))) : 1;
    if (a <= 0.01) return null;
    const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
    return { r, g, b, a, hex };
  }

  function sanitizeSvgId(raw, fallback) {
    const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
    return cleaned || fallback;
  }

  function applyTextTransform(str, transform) {
    if (transform === 'uppercase') return str.toUpperCase();
    if (transform === 'lowercase') return str.toLowerCase();
    if (transform === 'capitalize') return str.replace(/\b\w/g, c => c.toUpperCase());
    return str;
  }

  function getElementZDepth(el, cs) {
    let z = 0;
    const zi = parseFloat(cs.zIndex);
    if (Number.isFinite(zi)) z += zi * 1000;
    const tf = cs.transform;
    if (tf && tf.startsWith('matrix3d(')) {
      const nums = tf.slice(9, -1).split(',').map(Number);
      if (nums.length === 16 && Number.isFinite(nums[14])) {
        z += nums[14];
      }
    }
    return z;
  }

  function renderCanvasToPngDataUrl(srcCanvas, stageBgRgb) {
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    if (!w || !h) return null;

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const outW = Math.max(1, Math.round(w * scale));
    const outH = Math.max(1, Math.round(h * scale));

    const off = document.createElement('canvas');
    off.width = outW;
    off.height = outH;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(srcCanvas, 0, 0, outW, outH);

    // If stage background is pure/near-black and canvas corners are also dark black,
    // knock out black to true alpha with unpremultiplied color recovery so over Stage_Background
    // it is pixel-identical yet completely transparent when moved/recolored in Figma!
    const bgLum = (0.299 * stageBgRgb.r + 0.587 * stageBgRgb.g + 0.114 * stageBgRgb.b) / 255;
    if (bgLum < 0.05) {
      try {
        const imgData = ctx.getImageData(0, 0, outW, outH);
        const d = imgData.data;
        const cornerIdx = [0, (outW - 1) * 4, ((outH - 1) * outW) * 4, (outW * outH - 1) * 4];
        const darkCorners = cornerIdx.every(idx => d[idx] < 18 && d[idx + 1] < 18 && d[idx + 2] < 18);
        if (darkCorners) {
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i], g = d[i + 1], b = d[i + 2];
            const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
            if (maxC === 0) {
              d[i + 3] = 0;
            } else {
              const inv = 255 / maxC;
              d[i] = Math.min(255, Math.round(r * inv));
              d[i + 1] = Math.min(255, Math.round(g * inv));
              d[i + 2] = Math.min(255, Math.round(b * inv));
              d[i + 3] = maxC;
            }
          }
          ctx.putImageData(imgData, 0, 0);
        }
      } catch (_) {}
    }

    try {
      return off.toDataURL('image/png');
    } catch (_) {
      return null;
    }
  }

  function renderImgElementToDataUrl(imgEl, targetW, targetH) {
    const nw = imgEl.naturalWidth || imgEl.width;
    const nh = imgEl.naturalHeight || imgEl.height;
    if (!nw || !nh) return null;
    const cw = Math.max(1, Math.min(800, Math.round(targetW * 1.5)));
    const ch = Math.max(1, Math.min(800, Math.round(targetH * 1.5)));
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const ctx = off.getContext('2d');
    if (!ctx) return null;

    // Cover crop matching CSS object-fit: cover
    const srcRatio = nw / nh;
    const dstRatio = cw / ch;
    let sx = 0, sy = 0, sw = nw, sh = nh;
    if (srcRatio > dstRatio) {
      sw = nh * dstRatio;
      sx = (nw - sw) / 2;
    } else {
      sh = nw / dstRatio;
      sy = (nh - sh) / 2;
    }
    try {
      ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, cw, ch);
      return off.toDataURL('image/jpeg', 0.88);
    } catch (_) {
      return null;
    }
  }

  async function captureLiveComponentToFigmaSvg(comp, bundle, includeSwatches) {
    const w = bundle.width || 1440;
    const h = bundle.height || 900;

    // Resolve preview URL with ?capture=1 so WebGL preserveDrawingBuffer is enabled
    let previewUrl = `/api/preview/${encodeURIComponent(comp.id)}?capture=1`;
    if (customizedSet.has(comp.id) && comp.controlParameterSet) {
      try {
        const res = await fetch(`/api/preview/${encodeURIComponent(comp.id)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ controlParameterSet: comp.controlParameterSet })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.previewUrl) {
            previewUrl = data.previewUrl + (data.previewUrl.includes('?') ? '&capture=1' : '?capture=1');
          }
        }
      } catch (_) {}
    }

    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    iframe.style.position = 'fixed';
    iframe.style.left = '-10000px';
    iframe.style.top = '0';
    iframe.style.width = `${w}px`;
    iframe.style.height = `${h}px`;
    iframe.style.border = '0';
    iframe.style.opacity = '0.01';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);

    try {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 3500);
        iframe.onload = () => {
          clearTimeout(timer);
          resolve();
        };
        iframe.src = previewUrl;
      });

      const doc = iframe.contentDocument;
      const win = iframe.contentWindow;
      if (!doc || !win || !doc.body) return null;

      // Wait for all <img> elements inside the preview to finish decoding
      const imgs = Array.from(doc.querySelectorAll('img'));
      if (imgs.length > 0) {
        await Promise.race([
          Promise.all(
            imgs.map(img =>
              img.complete
                ? Promise.resolve()
                : new Promise(r => {
                    img.addEventListener('load', r, { once: true });
                    img.addEventListener('error', r, { once: true });
                  })
            )
          ),
          new Promise(r => setTimeout(r, 2200))
        ]);
      }

      // Let WebGL / Canvas / DOM 3D settle for a few animation frames
      await new Promise(r =>
        win.requestAnimationFrame(() =>
          win.requestAnimationFrame(() =>
            win.requestAnimationFrame(() => setTimeout(r, 160))
          )
        )
      );

      const bodyCs = win.getComputedStyle(doc.body);
      const htmlCs = win.getComputedStyle(doc.documentElement);
      const bgParsed =
        parseCssColorToHexOpacity(bodyCs.backgroundColor) ||
        parseCssColorToHexOpacity(htmlCs.backgroundColor) ||
        { r: 0, g: 0, b: 0, a: 1, hex: bundle.palette?.background || '#000000' };

      const defs = [];
      const canvasLayers = [];
      const domItems = [];
      let patSeq = 0;

      // 1. Capture live <canvas> layers (WebGL 3D shaders & Canvas 2D)
      const canvases = Array.from(doc.querySelectorAll('canvas'));
      canvases.forEach((cv, idx) => {
        const cs = win.getComputedStyle(cv);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) <= 0.01) return;
        const rect = cv.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) return;
        const dataUrl = renderCanvasToPngDataUrl(cv, bgParsed);
        if (!dataUrl) return;
        const rx = Math.round(parseFloat(cs.borderTopLeftRadius) || 0);
        const op = Number(cs.opacity);
        const opAttr = op < 0.99 ? ` opacity="${op.toFixed(2)}"` : '';
        const x = Math.round(rect.left);
        const y = Math.round(rect.top);
        const cw = Math.round(rect.width);
        const ch = Math.round(rect.height);
        let clipAttr = '';
        if (rx > 0) {
          const clipId = `fv_clip_cv_${++patSeq}`;
          defs.push(`    <clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="${rx}" /></clipPath>`);
          clipAttr = ` clip-path="url(#${clipId})"`;
        }
        canvasLayers.push(
          `    <image id="${sanitizeSvgId(cv.id || `Rendered_Visual_${idx + 1}`, `Rendered_Visual_${idx + 1}`)}" x="${x}" y="${y}" width="${cw}" height="${ch}" href="${dataUrl}" xlink:href="${dataUrl}" preserveAspectRatio="none"${clipAttr}${opAttr} />`
        );
      });

      // 2. Walk live DOM elements (cards, images, buttons, headers, SVGs, text)
      const skipIds = new Set(['ok-tint-layer', 'ok-vignette-layer']);
      const allEls = Array.from(doc.body.querySelectorAll('*'));
      allEls.forEach((el, domIdx) => {
        const tag = el.tagName.toLowerCase();
        if (
          tag === 'script' || tag === 'style' || tag === 'canvas' ||
          tag === 'defs' || tag === 'filter' || tag === 'feturbulence' ||
          tag === 'fedisplacementmap' || tag === 'fecolormatrix' ||
          skipIds.has(el.id)
        ) {
          return;
        }
        // Skip SVG child shapes here (handled by their parent <svg>)
        if (el.closest('svg') && tag !== 'svg') return;

        const cs = win.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        const opacity = Number(cs.opacity);
        if (opacity <= 0.02) return;

        const rect = el.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return;
        if (rect.right < -20 || rect.left > w + 20 || rect.bottom < -20 || rect.top > h + 20) return;

        const z = getElementZDepth(el, cs);

        // A. Inline <svg> overlays (guide lines, icons, apertures)
        if (tag === 'svg') {
          const shapes = [];
          el.querySelectorAll('path, line, circle, ellipse, rect, polyline, polygon').forEach((sh, sIdx) => {
            const scs = win.getComputedStyle(sh);
            if (scs.display === 'none' || scs.visibility === 'hidden') return;
            const shTag = sh.tagName.toLowerCase();
            const fillC = parseCssColorToHexOpacity(scs.fill);
            const strokeC = parseCssColorToHexOpacity(scs.stroke);
            const sw = parseFloat(scs.strokeWidth) || 0;
            if (!fillC && (!strokeC || sw <= 0)) return;
            const fillAttr = fillC ? ` fill="${fillC.hex}"${fillC.a < 0.99 ? ` fill-opacity="${fillC.a.toFixed(2)}"` : ''}` : ' fill="none"';
            const strokeAttr = strokeC && sw > 0
              ? ` stroke="${strokeC.hex}" stroke-width="${sw.toFixed(2)}"${strokeC.a < 0.99 ? ` stroke-opacity="${strokeC.a.toFixed(2)}"` : ''}`
              : '';
            const attrs = ['d', 'x', 'y', 'width', 'height', 'rx', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points']
              .filter(a => sh.hasAttribute(a))
              .map(a => ` ${a}="${escapeHtml(sh.getAttribute(a))}"`)
              .join('');
            shapes.push(`      <${shTag} id="${sanitizeSvgId(sh.id || `${shTag}_${sIdx + 1}`, `Vector_${sIdx + 1}`)}"${attrs}${fillAttr}${strokeAttr} />`);
          });
          if (shapes.length > 0) {
            const vb = el.getAttribute('viewBox');
            let transformAttr = ` transform="translate(${Math.round(rect.left)} ${Math.round(rect.top)})"`;
            if (vb) {
              const parts = vb.trim().split(/[\s,]+/).map(Number);
              if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
                const sx = rect.width / parts[2];
                const sy = rect.height / parts[3];
                transformAttr = ` transform="translate(${Math.round(rect.left - parts[0] * sx)} ${Math.round(rect.top - parts[1] * sy)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})"`;
              }
            }
            const opAttr = opacity < 0.99 ? ` opacity="${opacity.toFixed(2)}"` : '';
            domItems.push({
              z,
              order: domIdx,
              svg: `    <g id="${sanitizeSvgId(el.id || `Vector_Overlay_${domIdx}`, 'Vector_Overlay')}"${transformAttr}${opAttr}>\n${shapes.join('\n')}\n    </g>`
            });
          }
          return;
        }

        // B. <img> elements (carousel photo cards, thumbnails, artwork)
        if (tag === 'img') {
          const dataUrl = renderImgElementToDataUrl(el, rect.width, rect.height);
          if (!dataUrl) return;
          const imgSeq = ++patSeq;
          const rx = Math.round(parseFloat(cs.borderTopLeftRadius) || parseFloat(win.getComputedStyle(el.parentElement)?.borderTopLeftRadius) || 0);
          const opAttr = opacity < 0.99 ? ` opacity="${opacity.toFixed(2)}"` : '';
          const x = Math.round(rect.left);
          const y = Math.round(rect.top);
          const iw = Math.round(rect.width);
          const ih = Math.round(rect.height);
          let clipAttr = '';
          if (rx > 0) {
            const clipId = `fv_clip_img_${imgSeq}`;
            defs.push(`    <clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${iw}" height="${ih}" rx="${rx}" /></clipPath>`);
            clipAttr = ` clip-path="url(#${clipId})"`;
          }
          domItems.push({
            z,
            order: domIdx,
            svg: `    <image id="${sanitizeSvgId(el.alt || el.id || `Card_Image_${imgSeq}`, `Card_Image_${imgSeq}`)}" x="${x}" y="${y}" width="${iw}" height="${ih}" href="${dataUrl}" xlink:href="${dataUrl}" preserveAspectRatio="xMidYMid slice"${clipAttr}${opAttr} />`
          });
          return;
        }

        // C. Styled containers / cards / buttons / badges
        const fillC = parseCssColorToHexOpacity(cs.backgroundColor);
        const bw = parseFloat(cs.borderTopWidth) || 0;
        const borderC = bw > 0 ? parseCssColorToHexOpacity(cs.borderTopColor) : null;
        if (fillC || borderC) {
          const rx = Math.round(parseFloat(cs.borderTopLeftRadius) || 0);
          const fillAttr = fillC ? ` fill="${fillC.hex}"${fillC.a < 0.99 ? ` fill-opacity="${fillC.a.toFixed(2)}"` : ''}` : ' fill="none"';
          const strokeAttr = borderC && bw > 0
            ? ` stroke="${borderC.hex}" stroke-width="${bw.toFixed(1)}"${borderC.a < 0.99 ? ` stroke-opacity="${borderC.a.toFixed(2)}"` : ''}`
            : '';
          const opAttr = opacity < 0.99 ? ` opacity="${opacity.toFixed(2)}"` : '';
          const layerId = sanitizeSvgId(el.id || (el.className && typeof el.className === 'string' ? el.className.split(/\s+/)[0] : tag), `${tag}_${domIdx}`);
          domItems.push({
            z,
            order: domIdx,
            svg: `    <rect id="${layerId}" x="${Math.round(rect.left)}" y="${Math.round(rect.top)}" width="${Math.round(rect.width)}" height="${Math.round(rect.height)}"${rx > 0 ? ` rx="${rx}"` : ''}${fillAttr}${strokeAttr}${opAttr} />`
          });
        }

        // D. Direct visible text nodes (exact sub-pixel Range coordinates!)
        for (const child of Array.from(el.childNodes)) {
          if (child.nodeType !== 3) continue;
          const rawText = child.textContent.replace(/\s+/g, ' ').trim();
          if (!rawText) continue;
          const range = doc.createRange();
          range.selectNodeContents(child);
          const tRect = range.getBoundingClientRect();
          if (tRect.width < 1 || tRect.height < 1) continue;
          const txtC = parseCssColorToHexOpacity(cs.color) || { hex: '#ffffff', a: 1 };
          const fontSize = Math.max(8, Math.round(parseFloat(cs.fontSize) || 14));
          const fontWeight = cs.fontWeight || '400';
          const fontFamily = (cs.fontFamily || 'Inter, sans-serif').split(',')[0].replace(/['"]/g, '').trim() || 'Inter';
          const letterSpacing = parseFloat(cs.letterSpacing);
          const lsAttr = Number.isFinite(letterSpacing) && Math.abs(letterSpacing) > 0.1 ? ` letter-spacing="${letterSpacing.toFixed(2)}"` : '';
          const displayText = applyTextTransform(rawText, cs.textTransform);
          const baselineY = Math.round(tRect.top + fontSize * 0.82);
          const opAttr = opacity * txtC.a < 0.99 ? ` fill-opacity="${(opacity * txtC.a).toFixed(2)}"` : '';
          domItems.push({
            z: z + 0.5,
            order: domIdx + 0.5,
            svg: `    <text id="${sanitizeSvgId(displayText.slice(0, 24), `Text_${domIdx}`)}" x="${Math.round(tRect.left)}" y="${baselineY}" fill="${txtC.hex}"${opAttr} font-family="${escapeHtml(fontFamily)}, sans-serif" font-size="${fontSize}" font-weight="${escapeHtml(fontWeight)}"${lsAttr}>${escapeHtml(displayText)}</text>`
          });
        }
      });

      domItems.sort((a, b) => (a.z !== b.z ? a.z - b.z : a.order - b.order));

      if (canvasLayers.length === 0 && domItems.length === 0) return null;

      let swatchXml = '';
      if (includeSwatches && bundle.palette && w >= 640) {
        const pal = bundle.palette;
        const swY = h - 78;
        const swatches = [
          { name: 'BG', hex: bgParsed.hex },
          { name: 'Primary', hex: pal.primary },
          { name: 'Secondary', hex: pal.secondary },
          { name: 'Accent', hex: pal.tertiary }
        ];
        swatchXml = `\n  <g id="Color_Swatches">\n` + swatches.map((sw, idx) => {
          const x = 36 + idx * 144;
          return `    <g id="Swatch_${sw.name}"><rect x="${x}" y="${swY}" width="132" height="44" rx="10" fill="${pal.surface}" stroke="${pal.border}" stroke-width="1" /><rect x="${x + 8}" y="${swY + 8}" width="28" height="28" rx="6" fill="${sw.hex}" /><text x="${x + 44}" y="${swY + 20}" fill="${pal.foreground}" font-family="Inter, sans-serif" font-size="11" font-weight="600">${sw.name}</text><text x="${x + 44}" y="${swY + 34}" fill="${pal.foregroundMuted}" font-family="monospace" font-size="10">${sw.hex.toUpperCase()}</text></g>`;
        }).join('\n') + `\n  </g>`;
      }

      const defsBlock = defs.length > 0 ? `\n  <defs>\n${defs.join('\n')}\n  </defs>` : '';
      const canvasBlock = canvasLayers.length > 0 ? `\n  <g id="Visual_Stage">\n${canvasLayers.join('\n')}\n  </g>` : '';
      const domBlock = domItems.length > 0 ? `\n  <g id="Component_Layers">\n${domItems.map(item => item.svg).join('\n')}\n  </g>` : '';

      // Start directly with <svg ...> (NO <?xml?> header) so Figma Ctrl+V always imports editable layers
      return `<svg id="${sanitizeSvgId(bundle.componentName || comp.name, 'FrameVault')}_Frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">${defsBlock}
  <g id="Stage_Background">
    <rect id="Background_Fill" x="0" y="0" width="${w}" height="${h}" fill="${bgParsed.hex}" />
  </g>${canvasBlock}${domBlock}${swatchXml}
</svg>`;
    } catch (_) {
      return null;
    } finally {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }
  }

  async function refreshFigmaPreview() {
    const comp = compMap.get(activeFigmaCompId);
    const stage = document.getElementById('figmaPreviewStage');
    if (!comp || !stage) return;

    const preset = document.getElementById('figmaFramePreset')?.value || 'desktop';
    const includeSwatches = Boolean(document.getElementById('figmaIncludeSwatches')?.checked);
    stage.innerHTML = '<span style="color:var(--text-muted);font-size:12.5px;">Capturing live component layers for Figma...</span>';

    try {
      const res = await fetch('/api/figma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: comp.id,
          preset,
          includeSwatches,
          controlParameterSet: comp.controlParameterSet
        })
      });
      if (res.status === 402) {
        const errData = await res.json().catch(() => ({}));
        closeFigmaModal();
        if (errData.dailyUsage) applyDailyUsageFromResponse(errData.dailyUsage);
        else {
          accessState.unlocked = false;
          syncAccessUI();
        }
        promptAccessForComponent(comp.id, () => openFigmaModal(comp));
        return;
      }
      if (!res.ok) {
        stage.innerHTML = '<span style="color:#ef4444;font-size:12.5px;">Unable to generate Figma preview.</span>';
        return;
      }
      const bundle = await res.json();
      if (bundle.dailyUsage) applyDailyUsageFromResponse(bundle.dailyUsage);
      const liveSvg = await captureLiveComponentToFigmaSvg(comp, bundle, includeSwatches);
      if (activeFigmaCompId !== comp.id) return;
      if (liveSvg) {
        bundle.svg = liveSvg;
      }
      activeFigmaBundle = bundle;
      const svgBlob = new Blob([bundle.svg], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(svgBlob);
      const prevUrl = stage.dataset.blobUrl;
      if (prevUrl) URL.revokeObjectURL(prevUrl);
      stage.dataset.blobUrl = blobUrl;
      stage.innerHTML = `<img src="${blobUrl}" alt="${escapeHtml(bundle.componentName)} editable Figma preview">`;
    } catch (_) {
      stage.innerHTML = '<span style="color:#ef4444;font-size:12.5px;">Network error generating Figma layers.</span>';
    }
  }

  async function openFigmaModal(comp) {
    const liveComp = (comp && compMap.get(comp.id)) || comp;
    if (!liveComp) return;
    if (!canUseComponent(liveComp.id)) {
      promptAccessForComponent(liveComp.id, () => openFigmaModal(liveComp));
      return;
    }
    activeFigmaCompId = liveComp.id;
    activeFigmaBundle = null;
    await ensureComponentParams(liveComp);

    const badgeEl = document.getElementById('figmaCompBadge');
    const titleEl = document.getElementById('figmaModalTitle');
    if (badgeEl) badgeEl.textContent = `Editable Figma · ${liveComp.section.toUpperCase()} / ${liveComp.name.toUpperCase()}`;
    if (titleEl) titleEl.textContent = `Edit in Figma — ${liveComp.displayTitle}`;

    document.getElementById('figmaBackdrop')?.classList.add('open');
    await refreshFigmaPreview();
  }

  function closeFigmaModal() {
    document.getElementById('figmaBackdrop')?.classList.remove('open');
  }

  async function exportFigmaFile(format = 'svg') {
    const comp = compMap.get(activeFigmaCompId);
    if (!comp) return;
    if (!canUseComponent(comp.id)) {
      closeFigmaModal();
      promptAccessForComponent(comp.id, () => openFigmaModal(comp));
      return;
    }
    const preset = document.getElementById('figmaFramePreset')?.value || 'desktop';
    const includeSwatches = Boolean(document.getElementById('figmaIncludeSwatches')?.checked);
    try {
      const res = await fetch('/api/export-figma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: comp.id,
          format,
          preset,
          includeSwatches,
          controlParameterSet: comp.controlParameterSet,
          ...(format === 'svg' && activeFigmaBundle?.svg ? { clientSvg: activeFigmaBundle.svg } : {})
        })
      });
      if (res.status === 402) {
        const errData = await res.json().catch(() => ({}));
        closeFigmaModal();
        if (errData.dailyUsage) applyDailyUsageFromResponse(errData.dailyUsage);
        else {
          accessState.unlocked = false;
          syncAccessUI();
        }
        promptAccessForComponent(comp.id, () => openFigmaModal(comp));
        return;
      }
      if (!res.ok) {
        showToast('Figma export failed on server');
        return;
      }
      applyDailyUsageFromResponse(null, res.headers, comp.id);
      const blob = await res.blob();
      const filename = format === 'tokens'
        ? (activeFigmaBundle?.filenameTokens || `${comp.name}.figma-tokens.json`)
        : (activeFigmaBundle?.filenameSvg || `${comp.name}-figma.svg`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${filename}`);
    } catch (_) {
      showToast('Figma download error');
    }
  }

  async function handleCardFramerAction(comp, event) {
    const liveComp = (comp && compMap.get(comp.id)) || comp;
    if (!liveComp) return;
    if (!canUseComponent(liveComp.id)) {
      promptAccessForComponent(liveComp.id, () => handleCardFramerAction(liveComp, null));
      return;
    }
    const wantsModal = Boolean(event && event.shiftKey) || customizedSet.has(liveComp.id) || !hasFramerCanvasUrl(liveComp.id);
    if (wantsModal) {
      await openFramerModal(liveComp);
      return;
    }
    const btnEl = event?.target?.closest?.('.btn-copy-framer') || null;
    try {
      const result = await fetchLicensedSource(liveComp, 'framer');
      if (result.locked) {
        if (!result.dailyLimitReached) {
          accessState.unlocked = false;
          syncAccessUI();
        }
        promptAccessForComponent(liveComp.id, () => handleCardFramerAction(liveComp, null));
        return;
      }
      if (result.moduleUrl) {
        await copyTextSafe(
          result.moduleUrl,
          `Copied ${liveComp.name} for Framer Canvas! Press Cmd+V / Ctrl+V directly onto your Framer canvas`,
          btnEl
        );
        return;
      }
      await openFramerModal(liveComp);
    } catch (_) {
      await openFramerModal(liveComp);
    }
  }

  function syncFramerModalDirectCard(bundle) {
    const directCard = document.getElementById('framerDirectUrlCard');
    const chipEl = document.getElementById('framerDirectStatusChip');
    const descEl = document.getElementById('framerDirectStatusDesc');
    const copyUrlBtn = document.getElementById('btnCopyFramerCanvasUrl');
    const ownerBox = document.getElementById('framerOwnerBox');
    const ownerInput = document.getElementById('framerOwnerModuleUrlInput');

    const hasUrl = Boolean(bundle && bundle.moduleUrl);
    const showOwner = Boolean(accessState.isOwner || (bundle && bundle.isOwner));

    if (ownerBox) ownerBox.style.display = showOwner ? 'flex' : 'none';
    if (ownerInput) ownerInput.value = bundle?.moduleUrl || '';

    if (directCard) directCard.classList.toggle('is-primary', hasUrl);
    if (chipEl) {
      chipEl.textContent = hasUrl ? 'Ready · Cmd+V on Canvas' : 'Via Framer Plugin';
      chipEl.className = hasUrl ? 'ok-framer-chip-ready' : 'ok-framer-chip-ctrl';
    }
    if (descEl) {
      descEl.innerHTML = hasUrl
        ? 'Copies the native <code>framer.com/m/...js</code> module link — press <strong>Cmd+V / Ctrl+V</strong> directly on any Framer canvas to drop the live 60fps component with 14 sidebar controls!'
        : 'Open <strong>FrameVault for Framer</strong> (<code>framer-plugin/</code>) inside Framer to click <strong>Insert to Canvas</strong> in 1 click (or sync direct <code>Cmd+V</code> URLs for all 243 components), or copy <code>.framer.tsx</code> / Embed / Canvas SVG below right now.';
    }
    if (copyUrlBtn) {
      copyUrlBtn.textContent = hasUrl ? 'Copy for Canvas' : 'Copy Plugin Command';
      copyUrlBtn.className = hasUrl ? 'ok-cta-blue' : 'ok-btn-secondary';
    }
  }

  async function refreshFramerModal() {
    const comp = compMap.get(activeFramerCompId);
    const stage = document.getElementById('framerPreviewStage');
    if (!comp || !stage) return;

    stage.innerHTML = '<span style="color:var(--text-muted);font-size:12.5px;">Preparing Framer component bundle...</span>';

    try {
      const res = await fetch('/api/framer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: comp.id,
          preset: 'card',
          controlParameterSet: comp.controlParameterSet
        })
      });
      if (res.status === 402) {
        const errData = await res.json().catch(() => ({}));
        closeFramerModal();
        if (errData.dailyUsage) applyDailyUsageFromResponse(errData.dailyUsage);
        else {
          accessState.unlocked = false;
          syncAccessUI();
        }
        promptAccessForComponent(comp.id, () => openFramerModal(comp));
        return;
      }
      if (!res.ok) {
        stage.innerHTML = '<span style="color:#ef4444;font-size:12.5px;">Unable to prepare Framer bundle.</span>';
        return;
      }
      const bundle = await res.json();
      if (bundle.dailyUsage) applyDailyUsageFromResponse(bundle.dailyUsage);
      if (bundle.isOwner) accessState.isOwner = true;

      activeFramerBundle = bundle;
      syncFramerModalDirectCard(bundle);

      // Show immediate server SVG preview, then upgrade cleanly with live WebGL/DOM capture
      if (bundle.svg) {
        const initBlob = new Blob([bundle.svg], { type: 'image/svg+xml;charset=utf-8' });
        const initUrl = URL.createObjectURL(initBlob);
        const prevUrl = stage.dataset.blobUrl;
        if (prevUrl) URL.revokeObjectURL(prevUrl);
        stage.dataset.blobUrl = initUrl;
        stage.innerHTML = `<img src="${initUrl}" alt="${escapeHtml(bundle.componentName)} Framer preview">`;
      }

      const liveSvg = await captureLiveComponentToFigmaSvg(comp, bundle, false);
      if (activeFramerCompId !== comp.id) return;
      if (liveSvg) {
        bundle.svg = liveSvg;
        activeFramerBundle = bundle;
        const svgBlob = new Blob([liveSvg], { type: 'image/svg+xml;charset=utf-8' });
        const blobUrl = URL.createObjectURL(svgBlob);
        const prevUrl = stage.dataset.blobUrl;
        if (prevUrl) URL.revokeObjectURL(prevUrl);
        stage.dataset.blobUrl = blobUrl;
        stage.innerHTML = `<img src="${blobUrl}" alt="${escapeHtml(bundle.componentName)} Framer preview">`;
      }
    } catch (_) {
      stage.innerHTML = '<span style="color:#ef4444;font-size:12.5px;">Network error preparing Framer bundle.</span>';
    }
  }

  async function openFramerModal(comp) {
    const liveComp = (comp && compMap.get(comp.id)) || comp;
    if (!liveComp) return;
    if (!canUseComponent(liveComp.id)) {
      promptAccessForComponent(liveComp.id, () => openFramerModal(liveComp));
      return;
    }
    activeFramerCompId = liveComp.id;
    activeFramerBundle = null;
    await ensureComponentParams(liveComp);

    const badgeEl = document.getElementById('framerCompBadge');
    const titleEl = document.getElementById('framerModalTitle');
    if (badgeEl) badgeEl.textContent = `Framer Canvas · ${liveComp.section.toUpperCase()} / ${liveComp.name.toUpperCase()}`;
    if (titleEl) titleEl.textContent = `Copy & Paste to Framer — ${liveComp.displayTitle || liveComp.name}`;

    syncFramerModalDirectCard({
      moduleUrl: hasFramerCanvasUrl(liveComp.id) ? 'pending' : null,
      isOwner: accessState.isOwner
    });
    document.getElementById('framerBackdrop')?.classList.add('open');
    await refreshFramerModal();
  }

  function closeFramerModal() {
    document.getElementById('framerBackdrop')?.classList.remove('open');
  }

  async function saveOwnerFramerModuleUrl() {
    if (!activeFramerCompId) return;
    const input = document.getElementById('framerOwnerModuleUrlInput');
    const saveBtn = document.getElementById('btnSaveFramerModuleUrl');
    const rawUrl = String(input?.value || '').trim();
    if (rawUrl && !/^https:\/\/(?:www\.)?framer\.com\/m\/|^https:\/\/framerusercontent\.com\/modules\//i.test(rawUrl)) {
      showToast('Enter a valid https://framer.com/m/...js URL (or leave empty to clear)');
      return;
    }
    if (saveBtn) saveBtn.disabled = true;
    try {
      const res = await fetch('/api/admin/framer-modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: activeFramerCompId, moduleUrl: rawUrl })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Unable to save Framer Canvas URL');
        return;
      }
      if (Array.isArray(data.framerSyncedIds)) {
        accessState.framerSyncedIds = data.framerSyncedIds;
      }
      if (activeFramerBundle) {
        activeFramerBundle.moduleUrl = rawUrl || null;
        activeFramerBundle.hasModuleUrl = Boolean(rawUrl);
        syncFramerModalDirectCard(activeFramerBundle);
      }
      syncAccessUI();
      showToast(rawUrl ? 'Saved direct Cmd+V Framer Canvas URL!' : 'Cleared Framer Canvas URL');
    } catch (_) {
      showToast('Network error saving Framer Canvas URL');
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  function formatMcpComponentId(comp) {
    const secSlug = String(comp.section || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const nameSlug = String(comp.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return `${secSlug}/${nameSlug}`;
  }

  function collectStudioOverrides(comp) {
    if (!comp || !comp.controlParameterSet) return [];
    const cps = comp.controlParameterSet;
    const overrides = [];

    const checkGroup = (group, groupName, skipKeys = new Set()) => {
      if (!group || typeof group !== 'object') return;
      Object.entries(group).forEach(([key, param]) => {
        if (skipKeys.has(key)) return;
        if (!param || typeof param !== 'object' || !('defaultValue' in param)) return;
        if (param.value !== param.defaultValue) {
          const unit = param.unit ? param.unit : '';
          overrides.push(`${groupName}.${key}: ${param.value}${unit}`);
        }
      });
    };

    checkGroup(cps.speeds, 'speeds', new Set(['componentSpeeds']));
    (cps.speeds?.componentSpeeds || []).forEach(p => {
      if (p && p.value !== p.defaultValue) overrides.push(`speed(${p.label || p.varName}): ${p.value}`);
    });

    checkGroup(cps.effects, 'effects', new Set(['componentEffects']));
    (cps.effects?.componentEffects || []).forEach(p => {
      if (p && p.value !== p.defaultValue) overrides.push(`effect(${p.label || p.varName}): ${p.value}`);
    });

    checkGroup(cps.colours, 'colours', new Set(['hexColorParams', 'shaderColorParams']));
    (cps.colours?.hexColorParams || []).forEach(p => {
      if (p && p.value !== p.defaultValue) overrides.push(`color(${p.label || p.defaultValue}): ${p.value}`);
    });
    (cps.colours?.shaderColorParams || []).forEach(p => {
      if (p && p.value !== p.defaultValue) overrides.push(`shaderColor(${p.label || p.varName}): ${p.value}`);
    });

    checkGroup(cps.htmlProperties, 'html', new Set(['domElements', 'cssRuleParams', 'stringParams', 'imageSlots']));
    (cps.htmlProperties?.domElements || []).forEach(p => {
      if (p && p.value !== p.defaultValue) overrides.push(`dom(${p.label || p.selector}): ${JSON.stringify(p.value)}`);
    });
    (cps.htmlProperties?.stringParams || []).forEach(p => {
      if (p && p.value !== p.defaultValue) overrides.push(`text(${p.label || 'copy'}): ${JSON.stringify(p.value)}`);
    });

    return overrides.slice(0, 14);
  }

  function resolveMcpEndpointUrl() {
    if (mcpInfoCache && mcpInfoCache.remoteMcpUrl) {
      return mcpInfoCache.remoteMcpUrl;
    }
    const origin = (window.location && window.location.origin) || '';
    const isLocalHost = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(origin);
    return (!isLocalHost && origin)
      ? `${origin.replace(/\/$/, '')}/api/mcp`
      : 'https://framevault.cloud/api/mcp';
  }

  function resolveMcpBearerToken() {
    const key = String(accessState.licenseKey || '').trim();
    if (key && key !== 'OWNER-ACCESS') return key;
    return '<YOUR_FRAMEVAULT_LICENSE_KEY>';
  }

  function buildMcpIntegrationBlock() {
    const mcpEndpointUrl = resolveMcpEndpointUrl();
    const bearerToken = resolveMcpBearerToken();
    const mcpJsonSnippet = JSON.stringify({
      mcpServers: {
        'framevault-ui': {
          url: mcpEndpointUrl,
          headers: {
            Authorization: `Bearer ${bearerToken}`
          }
        }
      }
    });

    return [
      'MCP Integration (auto-connect if `framevault-ui` is not yet configured — no separate setup needed):',
      '- Server Name: framevault-ui (Streamable HTTP / JSON-RPC 2.0)',
      `- Endpoint: ${mcpEndpointUrl}`,
      `- Header: Authorization: Bearer ${bearerToken}`,
      `- Config JSON (use \`serverUrl\` for Antigravity \`mcp_config.json\`, \`type: "http"\` + \`url\` for Claude \`.mcp.json\`, or \`url\` for Cursor \`.cursor/mcp.json\`): ${mcpJsonSnippet}`,
      '- If `framevault-ui` is not already connected in your IDE/agent, register it using the config above (or call the Streamable HTTP endpoint directly with `resources/read` and `tools/call`) before fetching the component.'
    ].join('\n');
  }

  function buildMcpPromptText(comp, options = {}) {
    const mcpId = formatMcpComponentId(comp);
    const framework = String(options.targetFramework || '').trim();
    const includeMcpIntegration = options.includeMcpIntegration !== false;
    const frameworkArg = framework
      ? `get_component("${mcpId}", { targetFramework: "${framework}" })`
      : `get_component("${mcpId}")`;
    const frameworkClause = framework
      ? `port it cleanly to ${framework}, `
      : `adapt it to my project's framework, `;

    const mcpEndpointUrl = resolveMcpEndpointUrl();

    const lines = [
      `Using the framevault-ui MCP server (${mcpEndpointUrl}), read ui://guidelines/design-system, call ${frameworkArg} to fetch "${comp.displayTitle}", and follow the returned Remix Prompt to ${frameworkClause}rendering ONLY the pure visual/animated component itself with NO invented headlines, captions, or extra text unless I explicitly ask for text, while preserving 60fps animations.`
    ];

    if (options.includeStudioEdits) {
      const overrides = collectStudioOverrides(comp);
      if (overrides.length > 0) {
        lines.push('');
        lines.push('Preserve these Studio parameter tweaks:');
        overrides.forEach(item => lines.push(`- ${item}`));
      }
    }

    if (includeMcpIntegration) {
      lines.push('');
      lines.push(buildMcpIntegrationBlock());
    }

    return lines.join('\n');
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  async function copyTextSafe(text, toastMsg, buttonEl = null) {
    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (_) {
        copied = fallbackCopyText(text);
      }
    } else {
      copied = fallbackCopyText(text);
    }

    if (copied) {
      if (toastMsg) showToast(toastMsg);
      if (buttonEl) {
        const origLabel = buttonEl.dataset.origLabel || buttonEl.textContent;
        buttonEl.dataset.origLabel = origLabel;
        buttonEl.textContent = 'Copied!';
        clearTimeout(buttonEl.__okCopyTimer);
        buttonEl.__okCopyTimer = setTimeout(() => {
          buttonEl.textContent = origLabel;
        }, 1600);
      }
    } else {
      showToast('Clipboard blocked by browser — select the text and press Ctrl+C');
    }
    return copied;
  }

  async function copyMcpAgentPrompt(comp, options = {}, buttonEl = null) {
    return copyTextSafe(
      buildMcpPromptText(comp, options),
      `Copied AI MCP prompt for ${comp.name}`,
      buttonEl
    );
  }

  function syncAiPromptModalText() {
    const comp = compMap.get(activeAiPromptCompId);
    const textarea = document.getElementById('aiPromptTextarea');
    const fwSelect = document.getElementById('aiPromptFramework');
    const editsCheckbox = document.getElementById('aiPromptIncludeEdits');
    const mcpCheckbox = document.getElementById('aiPromptIncludeMcpIntegration');
    if (!comp || !textarea) return;
    textarea.value = buildMcpPromptText(comp, {
      targetFramework: fwSelect?.value || '',
      includeStudioEdits: Boolean(editsCheckbox?.checked),
      includeMcpIntegration: mcpCheckbox ? Boolean(mcpCheckbox.checked) : true
    });
  }

  function openAiPromptModal(comp) {
    if (!comp) return;
    if (!canUseComponent(comp.id)) {
      promptAccessForComponent(comp.id, () => openAiPromptModal(comp));
      return;
    }
    activeAiPromptCompId = comp.id;

    const backdrop = document.getElementById('aiPromptBackdrop');
    const badgeEl = document.getElementById('aiPromptCompBadge');
    const titleEl = document.getElementById('aiPromptModalTitle');
    const editsWrap = document.getElementById('aiPromptIncludeEditsWrap');
    const editsCheckbox = document.getElementById('aiPromptIncludeEdits');
    const editsLabel = document.getElementById('aiPromptIncludeEditsLabel');
    const mcpCheckbox = document.getElementById('aiPromptIncludeMcpIntegration');

    const mcpId = formatMcpComponentId(comp);
    if (badgeEl) badgeEl.textContent = `framevault-ui · ${mcpId}`;
    if (titleEl) titleEl.textContent = `AI Prompt — ${comp.displayTitle}`;
    if (mcpCheckbox) mcpCheckbox.checked = true;

    const overrides = collectStudioOverrides(comp);
    if (editsCheckbox && editsLabel && editsWrap) {
      if (overrides.length > 0) {
        editsCheckbox.disabled = false;
        editsCheckbox.checked = true;
        editsWrap.classList.remove('is-disabled');
        editsLabel.textContent = `Include ${overrides.length} current Studio customization${overrides.length === 1 ? '' : 's'}`;
      } else {
        editsCheckbox.checked = false;
        editsCheckbox.disabled = true;
        editsWrap.classList.add('is-disabled');
        editsLabel.textContent = 'No Studio customizations yet (using default component parameters)';
      }
    }

    syncAiPromptModalText();
    backdrop?.classList.add('open');

    const textarea = document.getElementById('aiPromptTextarea');
    if (textarea) {
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(0, textarea.value.length);
      }, 40);
    }
  }

  function closeAiPromptModal() {
    document.getElementById('aiPromptBackdrop')?.classList.remove('open');
  }

  function syncSectionPromptPreview() {
    const selectEl = document.getElementById('mcpPromptCompSelect');
    const previewEl = document.getElementById('mcpPromptPreview');
    if (!previewEl) return;
    const comp = compMap.get(selectEl?.value) || components[0];
    if (!comp) return;
    if (!canUseComponent(comp.id)) {
      previewEl.textContent = accessState.authenticated
        ? `Daily free limit reached (3/3 used today) — Get the complete license (${accessState.price || '$4.99'} one-time, not monthly) for unlimited MCP prompts.`
        : `Create a free account to access any 3 components/day (including MCP prompts), or get the complete license (${accessState.price || '$4.99'} one-time, not monthly).`;
      return;
    }
    previewEl.textContent = buildMcpPromptText(comp);
  }

  function renderMcpIdeConfig(ideKey) {
    activeMcpIde = ideKey;
    document.querySelectorAll('[data-mcp-ide]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-mcp-ide') === ideKey);
    });
    if (!mcpInfoCache || !mcpInfoCache.configs) return;
    const cfg = mcpInfoCache.configs[ideKey] || mcpInfoCache.configs.antigravity;
    if (!cfg) return;

    const secPre = document.getElementById('mcpSectionConfigPre');
    const modPre = document.getElementById('mcpModalConfigPre');
    const secHint = document.getElementById('mcpSectionFileHint');
    const modHint = document.getElementById('mcpModalFileHint');
    if (secPre) secPre.textContent = cfg.json;
    if (modPre) modPre.textContent = cfg.json;
    if (secHint) secHint.textContent = cfg.fileHint;
    if (modHint) modHint.textContent = cfg.fileHint;
  }

  async function refreshMcpInfo() {
    try {
      const res = await fetch('/api/mcp-info', { cache: 'no-store' });
      if (!res.ok) return;
      mcpInfoCache = await res.json();
      const statusText = mcpInfoCache.ready
        ? `MCP Server Ready · ${mcpInfoCache.indexedCount} components indexed`
        : 'MCP Server Not Built';
      const secPill = document.getElementById('mcpStatusPill');
      const modPill = document.getElementById('mcpModalStatusPill');
      if (secPill) secPill.textContent = statusText;
      if (modPill) modPill.textContent = statusText;
      renderMcpIdeConfig(activeMcpIde);
      syncSectionPromptPreview();
      if (document.getElementById('aiPromptBackdrop')?.classList.contains('open')) {
        syncAiPromptModalText();
      }
    } catch (_) {}
  }

  async function initMcpIntegration() {
    // Populate component selector for AI prompt builder
    const selectEl = document.getElementById('mcpPromptCompSelect');
    if (selectEl) {
      selectEl.innerHTML = components
        .map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.section.toUpperCase())} / ${escapeHtml(c.name)} — ${escapeHtml(c.displayTitle)}</option>`)
        .join('');
      selectEl.addEventListener('change', syncSectionPromptPreview);
      syncSectionPromptPreview();
    }

    document.querySelectorAll('[data-mcp-ide]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ide = btn.getAttribute('data-mcp-ide') || 'antigravity';
        renderMcpIdeConfig(ide);
      });
    });

    const copyCurrentConfig = async (e) => {
      const btnEl = e?.currentTarget || null;
      if (!accessState.unlocked) {
        openCheckoutModal(async () => {
          await refreshMcpInfo();
          const cfg = mcpInfoCache?.configs?.[activeMcpIde] || mcpInfoCache?.configs?.antigravity;
          if (cfg?.json && !mcpInfoCache?.locked) {
            copyTextSafe(cfg.json, `Copied ${cfg.label} MCP JSON config`, btnEl);
          }
        });
        return;
      }
      if (mcpInfoCache?.locked) await refreshMcpInfo();
      const cfg = mcpInfoCache?.configs?.[activeMcpIde] || mcpInfoCache?.configs?.antigravity;
      if (cfg?.json && !mcpInfoCache?.locked) {
        copyTextSafe(cfg.json, `Copied ${cfg.label} MCP JSON config`, btnEl);
      } else {
        showToast('Start server.js (http://localhost:3000) to load MCP JSON config');
      }
    };
    const copySkillMd = async (e) => {
      const btnEl = e?.currentTarget || null;
      if (!accessState.unlocked) {
        openCheckoutModal(async () => {
          await refreshMcpInfo();
          if (mcpInfoCache?.skillMarkdown) {
            copyTextSafe(mcpInfoCache.skillMarkdown, 'Copied SKILL.md for .agent/skills/ & .claude/skills/', btnEl);
          }
        });
        return;
      }
      if (mcpInfoCache?.locked) await refreshMcpInfo();
      if (mcpInfoCache?.skillMarkdown) {
        copyTextSafe(mcpInfoCache.skillMarkdown, 'Copied SKILL.md for .agent/skills/ & .claude/skills/', btnEl);
      } else {
        showToast('Start server.js (http://localhost:3000) to load SKILL.md');
      }
    };

    document.getElementById('btnCopyMcpConfigSection')?.addEventListener('click', copyCurrentConfig);
    document.getElementById('btnCopyMcpConfigModal')?.addEventListener('click', copyCurrentConfig);
    document.getElementById('btnCopySkillMdSection')?.addEventListener('click', copySkillMd);
    document.getElementById('btnCopySkillMdModal')?.addEventListener('click', copySkillMd);
    document.getElementById('btnPreviewAgentPrompt')?.addEventListener('click', () => {
      const selId = document.getElementById('mcpPromptCompSelect')?.value;
      const comp = compMap.get(selId) || components[0];
      if (!comp) return;
      if (!canUseComponent(comp.id)) {
        promptAccessForComponent(comp.id, () => openAiPromptModal(comp));
        return;
      }
      openAiPromptModal(comp);
    });
    document.getElementById('btnCopyAgentPrompt')?.addEventListener('click', (e) => {
      const btnEl = e.currentTarget;
      const selId = document.getElementById('mcpPromptCompSelect')?.value;
      const comp = compMap.get(selId) || components[0];
      if (!comp) return;
      if (!canUseComponent(comp.id)) {
        promptAccessForComponent(comp.id, () => copyMcpAgentPrompt(comp, {}, btnEl));
        return;
      }
      copyMcpAgentPrompt(comp, {}, btnEl);
    });

    // AI Remix Prompt Modal bindings
    document.getElementById('btnCloseAiPromptModal')?.addEventListener('click', closeAiPromptModal);
    document.getElementById('aiPromptBackdrop')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'aiPromptBackdrop') closeAiPromptModal();
    });
    document.getElementById('aiPromptFramework')?.addEventListener('change', syncAiPromptModalText);
    document.getElementById('aiPromptIncludeMcpIntegration')?.addEventListener('change', syncAiPromptModalText);
    document.getElementById('aiPromptIncludeEdits')?.addEventListener('change', syncAiPromptModalText);
    document.getElementById('btnCopyAiPromptModal')?.addEventListener('click', (e) => {
      if (!accessState.unlocked) {
        closeAiPromptModal();
        openCheckoutModal();
        return;
      }
      const textarea = document.getElementById('aiPromptTextarea');
      const comp = compMap.get(activeAiPromptCompId);
      const text = textarea?.value?.trim();
      if (!text) return;
      copyTextSafe(text, `Copied AI prompt${comp ? ` for ${comp.name}` : ''}`, e.currentTarget);
    });
    document.getElementById('btnSelectAiPromptModal')?.addEventListener('click', () => {
      const textarea = document.getElementById('aiPromptTextarea');
      if (!textarea) return;
      textarea.focus();
      textarea.select();
      showToast('Prompt selected — press Ctrl+C to copy');
    });
    document.getElementById('btnOpenMcpFromPrompt')?.addEventListener('click', () => {
      closeAiPromptModal();
      document.getElementById('mcpBackdrop')?.classList.add('open');
    });

    // Edit in Figma Modal bindings
    document.getElementById('btnCloseFigmaModal')?.addEventListener('click', closeFigmaModal);
    document.getElementById('figmaBackdrop')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'figmaBackdrop') closeFigmaModal();
    });
    document.getElementById('figmaFramePreset')?.addEventListener('change', refreshFigmaPreview);
    document.getElementById('figmaIncludeSwatches')?.addEventListener('change', refreshFigmaPreview);
    document.getElementById('btnCopyFigmaSvg')?.addEventListener('click', (e) => {
      if (!activeFigmaBundle?.svg) {
        showToast('Generating Figma SVG — try again in a moment');
        return;
      }
      copyTextSafe(
        activeFigmaBundle.svg,
        'Copied editable Figma SVG — press Ctrl+V on any Figma canvas!',
        e.currentTarget
      );
    });
    document.getElementById('btnDownloadFigmaSvg')?.addEventListener('click', () => exportFigmaFile('svg'));
    document.getElementById('btnDownloadFigmaTokens')?.addEventListener('click', () => exportFigmaFile('tokens'));

    // Copy & Paste to Framer Modal bindings
    document.getElementById('btnCloseFramerModal')?.addEventListener('click', closeFramerModal);
    document.getElementById('framerBackdrop')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'framerBackdrop') closeFramerModal();
    });
    document.getElementById('btnCopyFramerCanvasUrl')?.addEventListener('click', (e) => {
      if (activeFramerBundle?.moduleUrl && activeFramerBundle.moduleUrl !== 'pending') {
        copyTextSafe(
          activeFramerBundle.moduleUrl,
          'Copied for Framer Canvas! Press Cmd+V / Ctrl+V directly onto your Framer canvas!',
          e.currentTarget
        );
        return;
      }
      copyTextSafe(
        'cd framer-plugin && npm install && npm run dev',
        'Copied Framer Plugin command — open https://localhost:5173 in Framer Plugins → Development!',
        e.currentTarget
      );
    });
    document.getElementById('btnCopyFramerTsx')?.addEventListener('click', (e) => {
      if (!activeFramerBundle?.tsx) {
        showToast('Preparing Framer .tsx — try again in a moment');
        return;
      }
      copyTextSafe(
        activeFramerBundle.tsx,
        `Copied ${activeFramerBundle.filename}! In Framer: Assets → Code → New File → Paste`,
        e.currentTarget
      );
    });
    document.getElementById('btnDownloadFramerTsx')?.addEventListener('click', () => {
      const comp = compMap.get(activeFramerCompId);
      if (comp) exportComponentHtml(comp, 'framer');
    });
    document.getElementById('btnCopyFramerEmbed')?.addEventListener('click', (e) => {
      if (!activeFramerBundle?.embedHtml) {
        showToast('Preparing Framer Embed HTML — try again in a moment');
        return;
      }
      copyTextSafe(
        activeFramerBundle.embedHtml,
        'Copied Framer Embed HTML! In Framer: press I → Embed → HTML → Paste!',
        e.currentTarget
      );
    });
    document.getElementById('btnCopyFramerSvg')?.addEventListener('click', (e) => {
      if (!activeFramerBundle?.svg) {
        showToast('Capturing Framer Canvas SVG — try again in a moment');
        return;
      }
      copyTextSafe(
        activeFramerBundle.svg,
        'Copied Canvas SVG — press Cmd+V / Ctrl+V directly onto any Framer canvas!',
        e.currentTarget
      );
    });
    document.getElementById('btnSaveFramerModuleUrl')?.addEventListener('click', saveOwnerFramerModuleUrl);

    await refreshMcpInfo();
  }

  // Expose lightweight bridge for canvas.js Website Builder
  window.FrameVaultApp = {
    openStudio: (compId, tab) => openStudio(compId, tab),
    openCheckoutModal: (onUnlocked) => openCheckoutModal(onUnlocked),
    showToast: (msg) => showToast(msg),
    getComponents: () => components,
    getSections: () => sections,
    getComponentById: (id) => compMap.get(id) || null,
    isCustomized: (id) => customizedSet.has(id),
    getRuntimeStatePayload: (comp) => getRuntimeStatePayload(comp),
    buildMcpIntegrationBlock: () => buildMcpIntegrationBlock()
  };

  // Initialize App
  renderNavigation();
  renderGallery();
  initGlobalListeners();
  syncAccessUI();
  initHeroWaveCanvas();
  if (initialBootRoute.type === 'component' && initialBootRoute.comp) {
    openStudio(initialBootRoute.comp.id, null, { historyMode: 'replace' });
  } else if (initialBootRoute.type === 'category') {
    syncHeroAndSpotlightForRoute('category', initialBootRoute.section, null);
    commitRouteUrl(
      getCategoryUrl(initialBootRoute.section),
      { fvType: 'category', section: initialBootRoute.section },
      buildCategoryPageTitle(initialBootRoute.section),
      'replace'
    );
    const matchedBtn = document.querySelector(`#topNavLinks .ok-top-link[data-quick-sec="${CSS.escape(initialBootRoute.section)}"]`);
    if (matchedBtn) setActiveTopNavLink(matchedBtn);
  } else if (window.location.hash) {
    const hashId = window.location.hash.slice(1);
    if (hashId === 'mcpSection' || hashId === 'pricingSection' || hashId === 'canvasSection') {
      const navId = hashId === 'mcpSection' ? 'btnNavMcp' : hashId === 'pricingSection' ? 'btnNavPricing' : 'btnNavCanvas';
      setTimeout(() => navigateToPageSection(hashId, navId), 80);
    }
  }
  fetchAccessStatus();
  initMcpIntegration();
})();
