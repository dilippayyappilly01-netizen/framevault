const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const { createConfig } = require('./backend/config');
const { createDatabase, toPublicUser, AFFILIATE_COMMISSION_RATE } = require('./backend/db');
const {
  isRequestSecure,
  hashPassword,
  verifyPassword,
  buildAccessCookieHeader,
  buildClearCookieHeader,
  buildSessionCookieHeader,
  buildClearSessionCookieHeader,
  buildOAuthStateCookieHeader,
  buildClearOAuthStateCookieHeader,
  buildAffiliateCookieHeader,
  verifyOAuthStateFromRequest,
  verifyAffiliateCodeFromRequest,
  verifySessionFromRequest,
  verifyLicenseFromRequest
} = require('./backend/auth');
const googleAuthDefault = require('./backend/googleAuth');
const { RateLimiter, getClientIp } = require('./backend/rateLimit');
const {
  resolveOrigin,
  createCheckoutSession,
  fetchCheckoutSession,
  verifyWebhookSignature
} = require('./backend/stripe');
const razorpayDefault = require('./backend/razorpay');
const { sendLicenseReceiptEmail } = require('./backend/email');
const { loadCatalog, compileComponentHtml, makeCompressedAsset } = require('./backend/compiler');
const {
  convertHtmlToReactTsx,
  convertHtmlToFramerTsx,
  buildFramerEmbedHtml,
  getFramerIntrinsicSize
} = require('./backend/reactConverter');
const {
  getComponentCliSlug,
  buildCliCommands,
  buildUsageSnippet,
  buildShadcnRegistryItem,
  createCliTokenStore,
  buildSlugIndex
} = require('./backend/cliRegistry');
const { buildFigmaBundle } = require('./backend/figmaExporter');
const { handleMcpJsonRpc } = require('./backend/remoteMcp');
const { renderAnalyticsDashboardHtml } = require('./backend/analyticsDashboard');
const {
  DEFAULT_CANONICAL_ORIGIN,
  resolveCategorySection,
  resolveHubBySlug,
  resolveComponentBySlug,
  renderCategoryPageHtml,
  renderHubPageHtml,
  renderComponentPageHtml,
  buildDynamicSitemapXml
} = require('./backend/seoPages');
const {
  MCP_PAGES,
  GUIDE_PAGES,
  resolveMcpPage,
  resolveGuidePage,
  renderMcpPageHtml,
  renderGuidesIndexHtml,
  renderGuidePageHtml
} = require('./backend/mcpGuidesPages');
const { renderOgImagePng } = require('./backend/ogImage');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.tsx': 'text/plain; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2'
};

const PUBLIC_ROOT_FILES = new Set([
  '/index.html',
  '/privacy.html',
  '/affiliate.html',
  '/segments.html',
  '/landing-vibe-coders.html',
  '/landing-developers.html',
  '/landing-designers.html',
  '/landing-agencies.html',
  '/landing-founders.html',
  '/styles.css',
  '/landing.css',
  '/app.js',
  '/canvas.js',
  '/landing.js',
  '/favicon.svg',
  '/sitemap.xml',
  '/robots.txt'
]);

const PRETTY_PAGE_ROUTES = new Map([
  ['/', '/index.html'],
  ['/privacy', '/privacy.html'],
  ['/affiliate', '/affiliate.html'],
  ['/affiliates', '/affiliate.html'],
  ['/for', '/segments.html'],
  ['/segments', '/segments.html'],
  ['/solutions', '/segments.html'],
  ['/for/vibe-coders', '/landing-vibe-coders.html'],
  ['/for/developers', '/landing-developers.html'],
  ['/for/designers', '/landing-designers.html'],
  ['/for/agencies', '/landing-agencies.html'],
  ['/for/founders', '/landing-founders.html']
]);
const ALLOWED_DESIGN_ASSET_EXTS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.svg',
  '.mp4',
  '.woff2',
  '.html',
  '.tsx'
]);

const SENSITIVE_PREFIXES = [
  '/.',
  '/backend',
  '/data',
  '/test',
  '/scripts',
  '/mcp-server',
  '/node_modules'
];
const SENSITIVE_FILES = new Set([
  '/server.js',
  '/start.bat',
  '/package.json',
  '/package-lock.json',
  '/orb-1-adapted.html'
]);

function applySecurityHeaders(req, res, config, extra = {}) {
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    ...extra
  };
  if (isRequestSecure(req, config)) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }
  return headers;
}

function pickEncoding(req) {
  const ae = String(req.headers['accept-encoding'] || '').toLowerCase();
  if (ae.includes('br')) return 'br';
  if (ae.includes('gzip')) return 'gzip';
  return null;
}

function sendCompressedAsset(req, res, config, asset, contentType, extraHeaders = {}) {
  const ifNoneMatch = String(req.headers['if-none-match'] || '').trim();
  if (ifNoneMatch && asset.etag && ifNoneMatch === asset.etag) {
    res.writeHead(
      304,
      applySecurityHeaders(req, res, config, {
        ETag: asset.etag,
        Vary: 'Accept-Encoding',
        ...extraHeaders
      })
    );
    return res.end();
  }

  const enc = pickEncoding(req);
  const body = enc === 'br' ? asset.br : enc === 'gzip' ? asset.gzip : asset.raw;
  const headers = {
    'Content-Type': contentType,
    'Content-Length': body.length,
    ETag: asset.etag,
    Vary: 'Accept-Encoding',
    ...extraHeaders
  };
  if (enc) headers['Content-Encoding'] = enc;

  res.writeHead(200, applySecurityHeaders(req, res, config, headers));
  return res.end(req.method === 'HEAD' ? undefined : body);
}

function sendJson(req, res, config, status, data, extraHeaders = {}) {
  const raw = Buffer.from(JSON.stringify(data), 'utf8');
  const enc = raw.length >= 1024 ? pickEncoding(req) : null;
  let body = raw;
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders
  };
  if (enc === 'br') {
    body = zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } });
    headers['Content-Encoding'] = 'br';
    headers.Vary = 'Accept-Encoding';
  } else if (enc === 'gzip') {
    body = zlib.gzipSync(raw, { level: 5 });
    headers['Content-Encoding'] = 'gzip';
    headers.Vary = 'Accept-Encoding';
  }
  headers['Content-Length'] = body.length;
  res.writeHead(status, applySecurityHeaders(req, res, config, headers));
  res.end(body);
}

function readRawBody(req, maxBytes = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        req.destroy();
        const err = new Error('Payload too large');
        err.statusCode = 413;
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req, maxBytes = 6 * 1024 * 1024) {
  const rawBuf = await readRawBody(req, maxBytes);
  if (rawBuf.length === 0) return {};
  try {
    return JSON.parse(rawBuf.toString('utf8'));
  } catch (_) {
    const err = new Error('Invalid JSON body');
    err.statusCode = 400;
    throw err;
  }
}

function createPreviewStore(maxEntries = 120, ttlMs = 60_000) {
  const map = new Map();

  function set(compId, controlParameterSet) {
    const now = Date.now();
    for (const [k, v] of map.entries()) {
      if (now - v.createdAt > ttlMs) map.delete(k);
    }
    while (map.size >= maxEntries) {
      const oldestKey = map.keys().next().value;
      map.delete(oldestKey);
    }
    const token = crypto.randomBytes(16).toString('hex');
    map.set(token, { compId, controlParameterSet, createdAt: now });
    return token;
  }

  function get(token, compId) {
    if (!token) return null;
    const entry = map.get(token);
    if (!entry) return null;
    if (Date.now() - entry.createdAt > ttlMs || entry.compId !== compId) {
      map.delete(token);
      return null;
    }
    return entry.controlParameterSet;
  }

  return { set, get, clear: () => map.clear() };
}

function createAppServer(configOverrides = {}, deps = {}) {
  const rootDir = __dirname;
  const config = createConfig(rootDir, configOverrides);
  const razorpay = { ...razorpayDefault, ...(deps.razorpay || {}) };
  const googleAuth = { ...googleAuthDefault, ...(deps.googleAuth || {}) };
  const db = createDatabase(config);
  const catalog = loadCatalog(config.catalogFile);
  const rateLimiter = new RateLimiter();
  const previewStore = createPreviewStore();
  const canvasPreviewStore = createPreviewStore(60, 10 * 60_000);
  const cliTokenStore = createCliTokenStore();
  const cliSlugIndex = buildSlugIndex(catalog);
  const staticAssetCache = new Map();
  let mcpInfoCache = null;
  const startedAt = Date.now();

  function getCachedStaticFile(resolvedPath) {
    const stat = fs.statSync(resolvedPath);
    if (!stat.isFile()) return null;
    const prev = staticAssetCache.get(resolvedPath);
    if (prev && prev.mtimeMs === stat.mtimeMs && prev.size === stat.size) {
      return prev.asset;
    }
    const asset = makeCompressedAsset(fs.readFileSync(resolvedPath));
    staticAssetCache.set(resolvedPath, { mtimeMs: stat.mtimeMs, size: stat.size, asset });
    return asset;
  }

  function enforceRateLimit(req, res, bucketName, limit, windowMs) {
    const ip = getClientIp(req, config.trustProxy);
    const result = rateLimiter.check(`${bucketName}:${ip}`, limit, windowMs);
    if (!result.allowed) {
      sendJson(
        req,
        res,
        config,
        429,
        { error: 'Too many requests. Please wait and try again.' },
        { 'Retry-After': String(result.retryAfterSec) }
      );
      return false;
    }
    return true;
  }

  async function handleApi(req, res, safeUrl, fullUrl) {
    // 1. Health check
    if (safeUrl === '/api/health' && req.method === 'GET') {
      return sendJson(req, res, config, 200, {
        ok: true,
        db: config.tursoConfigured ? 'sqlite+turso' : 'sqlite',
        tursoConfigured: config.tursoConfigured,
        tursoHydrated: Boolean(db.tursoStatus().hydrated),
        components: catalog.components.length,
        sections: catalog.sections.length,
        stripeConfigured: config.stripeConfigured,
        webhookConfigured: config.webhookConfigured,
        razorpayConfigured: config.razorpayConfigured,
        razorpayWebhookConfigured: config.razorpayWebhookConfigured,
        currency: config.licenseCurrency,
        demoCheckoutEnabled: config.demoCheckoutEnabled,
        emailConfigured: Boolean(config.resendApiKey),
        googleAuthConfigured: config.googleAuthConfigured,
        uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000)
      }, { 'Cache-Control': 'no-store' });
    }

    // 1b. User Authentication (Email + Password & Google OAuth 2.0)
    const FREE_DAILY_COMPONENT_LIMIT = 3;

    function resolveUserDailyUsage(sessionUser, hasLicense) {
      if (!sessionUser || hasLicense) return null;
      return db.getDailyUsage(sessionUser.id, FREE_DAILY_COMPONENT_LIMIT);
    }

    function authorizeSignedInComponentUsage(sessionUser, componentId, actionLabel) {
      const check = db.checkAndRecordDailyUsage(sessionUser.id, componentId, FREE_DAILY_COMPONENT_LIMIT);
      if (!check.allowed) {
        return {
          allowed: false,
          status: 402,
          body: {
            error: `Daily free limit reached (${FREE_DAILY_COMPONENT_LIMIT}/${FREE_DAILY_COMPONENT_LIMIT} components used today). Get the complete license (${config.licensePriceDisplay} one-time, not monthly) for unlimited ${actionLabel}.`,
            dailyLimitReached: true,
            dailyUsage: check.usage,
            priceCents: config.licensePriceCents,
            price: config.licensePriceDisplay
          }
        };
      }
      return { allowed: true, dailyUsage: check.usage };
    }

    if (safeUrl === '/api/auth/me' && req.method === 'GET') {
      const user = verifySessionFromRequest(req, db);
      const activeLicenses = user ? db.findActiveLicensesByEmail(user.email) : [];
      const hasActiveLicense = activeLicenses.length > 0;
      return sendJson(req, res, config, 200, {
        authenticated: Boolean(user),
        user: toPublicUser(user),
        googleAuthConfigured: config.googleAuthConfigured,
        hasActiveLicense,
        dailyUsage: resolveUserDailyUsage(user, hasActiveLicense)
      }, { 'Cache-Control': 'no-store' });
    }

    if (safeUrl === '/api/auth/signup' && req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'auth-signup', 15, 15 * 60_000)) return;
      let body = {};
      try {
        body = await readJsonBody(req, 16 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const name = String(body.name || '').trim().slice(0, 80);

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(req, res, config, 400, { error: 'Please enter a valid email address.' });
      }
      if (password.length < 8) {
        return sendJson(req, res, config, 400, { error: 'Password must be at least 8 characters.' });
      }
      if (password.length > 128) {
        return sendJson(req, res, config, 400, { error: 'Password must be 128 characters or fewer.' });
      }

      const existing = db.findUserByEmail(email);
      if (existing) {
        const msg = existing.googleSub && !existing.hasPassword
          ? 'An account with this email already exists via Google. Please continue with Google.'
          : 'An account with this email already exists. Please sign in instead.';
        return sendJson(req, res, config, 409, { error: msg });
      }

      const passwordHash = hashPassword(password);
      const user = db.createEmailUser({ email, passwordHash, name });
      const cookies = [buildSessionCookieHeader(user.id, req, config, db.signingSecret)];

      const existingLicenses = db.findActiveLicensesByEmail(user.email);
      let licenseUnlocked = false;
      if (existingLicenses.length > 0) {
        cookies.push(buildAccessCookieHeader(existingLicenses[0].licenseKey, req, config, db.signingSecret));
        licenseUnlocked = true;
      }

      return sendJson(
        req,
        res,
        config,
        201,
        {
          authenticated: true,
          user: toPublicUser(user),
          licenseUnlocked,
          dailyUsage: resolveUserDailyUsage(user, licenseUnlocked)
        },
        { 'Set-Cookie': cookies, 'Cache-Control': 'no-store' }
      );
    }

    if (safeUrl === '/api/auth/login' && req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'auth-login', 20, 15 * 60_000)) return;
      let body = {};
      try {
        body = await readJsonBody(req, 16 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
        return sendJson(req, res, config, 400, { error: 'Enter your email and password.' });
      }

      const user = db.findUserByEmail(email);
      if (!user) {
        return sendJson(req, res, config, 401, { error: 'Invalid email or password.' });
      }
      if (!user.hasPassword) {
        return sendJson(req, res, config, 401, {
          error: 'This account uses Google Sign-In. Please continue with Google.'
        });
      }
      if (!verifyPassword(password, user.passwordHash)) {
        return sendJson(req, res, config, 401, { error: 'Invalid email or password.' });
      }

      db.touchUserLogin(user.id);
      const refreshed = db.findUserById(user.id) || user;
      const cookies = [buildSessionCookieHeader(refreshed.id, req, config, db.signingSecret)];

      const existingLicenses = db.findActiveLicensesByEmail(refreshed.email);
      let licenseUnlocked = false;
      if (existingLicenses.length > 0) {
        cookies.push(buildAccessCookieHeader(existingLicenses[0].licenseKey, req, config, db.signingSecret));
        licenseUnlocked = true;
      }

      return sendJson(
        req,
        res,
        config,
        200,
        {
          authenticated: true,
          user: toPublicUser(refreshed),
          licenseUnlocked,
          dailyUsage: resolveUserDailyUsage(refreshed, licenseUnlocked)
        },
        { 'Set-Cookie': cookies, 'Cache-Control': 'no-store' }
      );
    }

    if (safeUrl === '/api/auth/logout' && req.method === 'POST') {
      return sendJson(
        req,
        res,
        config,
        200,
        { ok: true, authenticated: false },
        {
          'Set-Cookie': buildClearSessionCookieHeader(req, config),
          'Cache-Control': 'no-store'
        }
      );
    }

    if (safeUrl === '/api/auth/google' && req.method === 'GET') {
      if (!config.googleAuthConfigured) {
        return sendJson(req, res, config, 503, {
          error: 'Google Sign-In is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.'
        }, { 'Cache-Control': 'no-store' });
      }
      const state = crypto.randomBytes(24).toString('hex');
      const authUrl = googleAuth.buildGoogleAuthorizationUrl({ req, config, state });
      const stateCookie = buildOAuthStateCookieHeader(state, req, config, db.signingSecret);
      res.writeHead(
        302,
        applySecurityHeaders(req, res, config, {
          Location: authUrl,
          'Set-Cookie': stateCookie,
          'Cache-Control': 'no-store'
        })
      );
      return res.end();
    }

    if (safeUrl === '/api/auth/google/callback' && req.method === 'GET') {
      const clearStateCookie = buildClearOAuthStateCookieHeader(req, config);
      const redirectWithError = (code) => {
        res.writeHead(
          302,
          applySecurityHeaders(req, res, config, {
            Location: `/?auth_error=${encodeURIComponent(code)}`,
            'Set-Cookie': clearStateCookie,
            'Cache-Control': 'no-store'
          })
        );
        return res.end();
      };

      if (!config.googleAuthConfigured) {
        return redirectWithError('google_not_configured');
      }

      const oauthError = fullUrl.searchParams.get('error');
      if (oauthError) {
        return redirectWithError('google_cancelled');
      }

      const code = fullUrl.searchParams.get('code');
      const state = fullUrl.searchParams.get('state');
      if (!code || !state || !verifyOAuthStateFromRequest(req, state, db.signingSecret)) {
        return redirectWithError('invalid_state');
      }

      try {
        const profile = await googleAuth.exchangeGoogleCodeForProfile({ code, req, config });
        const { user } = db.upsertGoogleUser(profile);
        const cookies = [
          clearStateCookie,
          buildSessionCookieHeader(user.id, req, config, db.signingSecret)
        ];
        const existingLicenses = db.findActiveLicensesByEmail(user.email);
        if (existingLicenses.length > 0) {
          cookies.push(buildAccessCookieHeader(existingLicenses[0].licenseKey, req, config, db.signingSecret));
        }

        res.writeHead(
          302,
          applySecurityHeaders(req, res, config, {
            Location: '/?auth=google_success',
            'Set-Cookie': cookies,
            'Cache-Control': 'no-store'
          })
        );
        return res.end();
      } catch (_) {
        return redirectWithError('google_exchange_failed');
      }
    }

    // 2. Access status + idempotent Stripe Checkout redirect verification
    if (safeUrl === '/api/access-status' && req.method === 'GET') {
      const querySessionId = fullUrl.searchParams.get('session_id');
      const sessionUser = verifySessionFromRequest(req, db);
      let license = verifyLicenseFromRequest(req, db);
      let newCookieHeader = null;

      if (!license && sessionUser) {
        const userLicenses = db.findActiveLicensesByEmail(sessionUser.email);
        if (userLicenses.length > 0) {
          license = userLicenses[0];
          newCookieHeader = buildAccessCookieHeader(license.licenseKey, req, config, db.signingSecret);
        }
      }

      if (!license && config.stripeConfigured && querySessionId) {
        if (!enforceRateLimit(req, res, 'stripe-verify', 20, 15 * 60_000)) return;
        try {
          // Check DB first for idempotency (e.g. already issued by webhook or earlier redirect)
          const existing = db.findLicenseByExternalId(querySessionId);
          if (existing && existing.active) {
            license = existing;
            newCookieHeader = buildAccessCookieHeader(license.licenseKey, req, config, db.signingSecret);
          } else if (!existing) {
            const session = await fetchCheckoutSession(querySessionId, config);
            if (
              session.payment_status === 'paid' &&
              Number(session.amount_total) >= config.licensePriceCents
            ) {
              const issued = db.issueLicense({
                email: sessionUser?.email || session.customer_details?.email || session.customer_email || 'stripe-customer@framevault.dev',
                amountCents: Number(session.amount_total) || config.licensePriceCents,
                currency: session.currency || 'usd',
                method: 'stripe',
                externalId: session.id,
                paymentIntentId: typeof session.payment_intent === 'string'
                  ? session.payment_intent
                  : session.payment_intent?.id || null
              });
              license = issued.license;
              const stripeRefCode =
                session.metadata?.affiliate_code ||
                verifyAffiliateCodeFromRequest(req, db.signingSecret);
              if (stripeRefCode) {
                db.recordAffiliateConversion({
                  affiliateCode: stripeRefCode,
                  customerEmail: license.email,
                  licenseKey: license.licenseKey,
                  paymentIntentId: license.paymentIntentId,
                  orderAmountCents: license.amountCents,
                  currency: license.currency,
                  method: 'stripe'
                });
              }
              newCookieHeader = buildAccessCookieHeader(license.licenseKey, req, config, db.signingSecret);
              if (issued.created) {
                sendLicenseReceiptEmail(config, license).catch(() => {});
              }
            }
          }
        } catch (_) {
          // Keep unlocked: false if Stripe verification fails
        }
      }

      const headers = { 'Cache-Control': 'no-store' };
      if (newCookieHeader) headers['Set-Cookie'] = newCookieHeader;

      const resolvedKey = license ? (license.displayKey || license.licenseKey) : null;
      const framerModules = db.getFramerModuleMap();
      return sendJson(req, res, config, 200, {
        unlocked: Boolean(license),
        isOwner: Boolean(license && license.isOwner),
        priceCents: config.licensePriceCents,
        currency: config.licenseCurrency,
        price: config.licensePriceDisplay,
        stripeConfigured: config.stripeConfigured,
        razorpayConfigured: config.razorpayConfigured,
        demoCheckoutEnabled: config.demoCheckoutEnabled,
        emailConfigured: Boolean(config.resendApiKey),
        googleAuthConfigured: config.googleAuthConfigured,
        authenticated: Boolean(sessionUser),
        user: toPublicUser(sessionUser),
        dailyUsage: resolveUserDailyUsage(sessionUser, Boolean(license)),
        licenseKey: resolvedKey,
        enablingKey: resolvedKey,
        email: license ? license.email : (sessionUser ? sessionUser.email : null),
        method: license ? license.method : null,
        framerSyncedIds: Object.keys(framerModules)
      }, headers);
    }

    // 3. Create Checkout Session (Stripe when configured, local demo only when allowed)
    if (safeUrl === '/api/checkout/session' && req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'checkout-session', 20, 15 * 60_000)) return;

      const sessionUser = verifySessionFromRequest(req, db);
      if (!sessionUser) {
        return sendJson(
          req,
          res,
          config,
          401,
          { error: 'Please sign in before purchasing.', authRequired: true },
          { 'Cache-Control': 'no-store' }
        );
      }

      let body = {};
      try {
        body = await readJsonBody(req, 16 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const email = sessionUser.email;
      const affiliateCode = verifyAffiliateCodeFromRequest(req, db.signingSecret);

      if (config.razorpayConfigured) {
        try {
          const order = await razorpay.createOrder(config, { email, affiliateCode });
          return sendJson(req, res, config, 200, {
            mode: 'razorpay',
            keyId: config.razorpayKeyId,
            orderId: order.id,
            amount: Number(order.amount) || config.licensePriceCents,
            currency: order.currency || config.licenseCurrency,
            price: config.licensePriceDisplay,
            name: 'FrameVault',
            description: 'FrameVault All-Access Component Library (50 Components)',
            email
          });
        } catch (err) {
          return sendJson(req, res, config, 502, {
            error: err.message || 'Unable to reach Razorpay API'
          });
        }
      }

      if (config.stripeConfigured) {
        try {
          const session = await createCheckoutSession(req, config, { email, affiliateCode });
          return sendJson(req, res, config, 200, { mode: 'stripe', checkoutUrl: session.url });
        } catch (err) {
          return sendJson(req, res, config, 502, { error: err.message || 'Unable to reach Stripe API' });
        }
      }

      if (!config.demoCheckoutEnabled) {
        return sendJson(req, res, config, 503, {
          error: 'Payments are not configured yet. Please set RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET or STRIPE_SECRET_KEY on the server.'
        });
      }

      return sendJson(req, res, config, 200, {
        mode: 'local',
        amountCents: config.licensePriceCents,
        price: config.licensePriceDisplay,
        email
      });
    }

    // 4. Local Demo Checkout (STRICTLY disabled when Stripe is configured or NODE_ENV=production)
    if (safeUrl === '/api/checkout/complete' && req.method === 'POST') {
      if (!config.demoCheckoutEnabled) {
        return sendJson(req, res, config, 403, {
          error: 'Demo checkout is disabled in production. Complete payment via Stripe Checkout.'
        });
      }
      if (!enforceRateLimit(req, res, 'checkout-demo', 15, 15 * 60_000)) return;

      const sessionUser = verifySessionFromRequest(req, db);
      if (!sessionUser) {
        return sendJson(
          req,
          res,
          config,
          401,
          { error: 'Please sign in before purchasing.', authRequired: true },
          { 'Cache-Control': 'no-store' }
        );
      }

      let body;
      try {
        body = await readJsonBody(req, 64 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const email = sessionUser.email;
      const cardholder = String(body.cardholder || '').trim();
      const digits = String(body.cardNumber || '').replace(/\D/g, '');
      const expiry = String(body.expiry || '').trim();
      const cvc = String(body.cvc || '').replace(/\D/g, '');

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(req, res, config, 400, { error: 'Enter a valid email address for your receipt.' });
      }
      if (cardholder.length < 2) {
        return sendJson(req, res, config, 400, { error: 'Enter the cardholder name.' });
      }
      if (digits.length < 13 || digits.length > 19) {
        return sendJson(req, res, config, 400, { error: 'Enter a valid 16-digit card number.' });
      }
      if (!/^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test(expiry)) {
        return sendJson(req, res, config, 400, { error: 'Enter expiry in MM / YY format.' });
      }
      if (cvc.length < 3 || cvc.length > 4) {
        return sendJson(req, res, config, 400, { error: 'Enter a valid 3 or 4 digit CVC.' });
      }

      const issued = db.issueLicense({
        email,
        amountCents: config.licensePriceCents,
        currency: String(config.licenseCurrency || 'usd').toLowerCase(),
        method: 'demo-card',
        externalId: null
      });
      const { license } = issued;
      const demoRefCode = verifyAffiliateCodeFromRequest(req, db.signingSecret);
      if (demoRefCode) {
        db.recordAffiliateConversion({
          affiliateCode: demoRefCode,
          customerEmail: license.email,
          licenseKey: license.licenseKey,
          paymentIntentId: license.paymentIntentId,
          orderAmountCents: license.amountCents,
          currency: license.currency,
          method: 'demo-card'
        });
      }
      let emailSent = false;
      if (issued.created && config.resendApiKey) {
        const emailResult = await sendLicenseReceiptEmail(config, license).catch(() => ({ sent: false }));
        emailSent = Boolean(emailResult?.sent);
      }
      const cookie = buildAccessCookieHeader(license.licenseKey, req, config, db.signingSecret);

      return sendJson(req, res, config, 200, {
        unlocked: true,
        price: config.licensePriceDisplay,
        licenseKey: license.licenseKey,
        enablingKey: license.licenseKey,
        email: license.email,
        emailSent,
        method: license.method
      }, { 'Set-Cookie': cookie });
    }

    // 4B. Razorpay Payment Verification (HMAC-SHA256 signature + Razorpay API check + idempotent license)
    if (safeUrl === '/api/checkout/razorpay/verify' && req.method === 'POST') {
      if (!config.razorpayConfigured) {
        return sendJson(req, res, config, 503, { error: 'Razorpay is not configured on the server.' });
      }
      if (!enforceRateLimit(req, res, 'razorpay-verify', 20, 15 * 60_000)) return;

      const sessionUser = verifySessionFromRequest(req, db);
      if (!sessionUser) {
        return sendJson(
          req,
          res,
          config,
          401,
          { error: 'Please sign in before verifying your purchase.', authRequired: true },
          { 'Cache-Control': 'no-store' }
        );
      }

      let body;
      try {
        body = await readJsonBody(req, 32 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const orderId = String(body.razorpay_order_id || '').trim();
      const paymentId = String(body.razorpay_payment_id || '').trim();
      const signature = String(body.razorpay_signature || '').trim();
      const fallbackEmail = String(body.email || '').trim().toLowerCase();

      const sigCheck = razorpay.verifyPaymentSignature(
        orderId,
        paymentId,
        signature,
        config.razorpayKeySecret
      );
      if (!sigCheck.valid) {
        return sendJson(req, res, config, 400, { error: sigCheck.error });
      }

      let license = db.findLicenseByExternalId(orderId);
      if (license && !license.active) {
        return sendJson(req, res, config, 403, { error: 'License for this order has been revoked.' });
      }

      if (!license) {
        let payment;
        try {
          payment = await razorpay.fetchPayment(paymentId, config);
        } catch (err) {
          return sendJson(req, res, config, 502, {
            error: err.message || 'Unable to verify payment with Razorpay.'
          });
        }

        const validStatus = payment.status === 'captured' || payment.status === 'authorized';
        const validOrder = !payment.order_id || payment.order_id === orderId;
        const validAmount = Number(payment.amount) >= config.licensePriceCents;
        if (!validStatus || !validOrder || !validAmount) {
          return sendJson(req, res, config, 400, {
            error: 'Razorpay payment status or amount could not be verified.'
          });
        }

        const verifiedEmail =
          sessionUser.email ||
          payment.email ||
          payment.notes?.email ||
          fallbackEmail ||
          'razorpay-customer@framevault.dev';

        const issued = db.issueLicense({
          email: verifiedEmail,
          amountCents: Number(payment.amount) || config.licensePriceCents,
          currency: String(payment.currency || config.licenseCurrency).toLowerCase(),
          method: 'razorpay',
          externalId: orderId,
          paymentIntentId: paymentId
        });
        license = issued.license;
        const rzpRefCode =
          payment.notes?.affiliate_code ||
          verifyAffiliateCodeFromRequest(req, db.signingSecret);
        if (rzpRefCode) {
          db.recordAffiliateConversion({
            affiliateCode: rzpRefCode,
            customerEmail: license.email,
            licenseKey: license.licenseKey,
            paymentIntentId: license.paymentIntentId,
            orderAmountCents: license.amountCents,
            currency: license.currency,
            method: 'razorpay'
          });
        }
        let emailSent = false;
        if (issued.created && config.resendApiKey) {
          const emailResult = await sendLicenseReceiptEmail(config, license).catch(() => ({ sent: false }));
          emailSent = Boolean(emailResult?.sent);
        }

        const cookie = buildAccessCookieHeader(license.licenseKey, req, config, db.signingSecret);
        return sendJson(req, res, config, 200, {
          unlocked: true,
          price: config.licensePriceDisplay,
          currency: config.licenseCurrency,
          licenseKey: license.licenseKey,
          enablingKey: license.licenseKey,
          email: license.email,
          emailSent,
          method: license.method
        }, { 'Set-Cookie': cookie });
      }

      const cookie = buildAccessCookieHeader(license.licenseKey, req, config, db.signingSecret);
      return sendJson(req, res, config, 200, {
        unlocked: true,
        price: config.licensePriceDisplay,
        currency: config.licenseCurrency,
        licenseKey: license.licenseKey,
        enablingKey: license.licenseKey,
        email: license.email,
        emailSent: false,
        method: license.method
      }, { 'Set-Cookie': cookie });
    }

    // 5. Stripe Webhook (HMAC-SHA256 verified, idempotent, handles fulfillment + refunds/disputes)
    if (safeUrl === '/api/webhooks/stripe' && req.method === 'POST') {
      if (!config.webhookConfigured) {
        return sendJson(req, res, config, 503, { error: 'Stripe webhook secret not configured' });
      }

      let rawBuf;
      try {
        rawBuf = await readRawBody(req, 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const sigHeader = req.headers['stripe-signature'];
      const verification = verifyWebhookSignature(rawBuf, sigHeader, config.stripeWebhookSecret);
      if (!verification.valid) {
        return sendJson(req, res, config, 400, { error: verification.error });
      }

      let event;
      try {
        event = JSON.parse(rawBuf.toString('utf8'));
      } catch (_) {
        return sendJson(req, res, config, 400, { error: 'Invalid webhook JSON payload' });
      }

      if (!event || !event.id || !event.type) {
        return sendJson(req, res, config, 400, { error: 'Missing Stripe event id or type' });
      }

      const isNewEvent = db.recordStripeEvent(event.id, event.type);
      if (!isNewEvent) {
        return sendJson(req, res, config, 200, { received: true, duplicate: true });
      }

      const obj = event.data?.object || {};
      if (
        event.type === 'checkout.session.completed' ||
        event.type === 'checkout.session.async_payment_succeeded'
      ) {
        if (
          obj.payment_status === 'paid' &&
          Number(obj.amount_total) >= config.licensePriceCents
        ) {
          const issued = db.issueLicense({
            email: obj.customer_details?.email || obj.customer_email || 'stripe-customer@framevault.dev',
            amountCents: Number(obj.amount_total) || config.licensePriceCents,
            currency: obj.currency || 'usd',
            method: 'stripe-webhook',
            externalId: obj.id,
            paymentIntentId: typeof obj.payment_intent === 'string'
              ? obj.payment_intent
              : obj.payment_intent?.id || null
          });
          if (obj.metadata?.affiliate_code) {
            db.recordAffiliateConversion({
              affiliateCode: obj.metadata.affiliate_code,
              customerEmail: issued.license.email,
              licenseKey: issued.license.licenseKey,
              paymentIntentId: issued.license.paymentIntentId,
              orderAmountCents: issued.license.amountCents,
              currency: issued.license.currency,
              method: 'stripe-webhook'
            });
          }
          if (issued.created) {
            sendLicenseReceiptEmail(config, issued.license).catch(() => {});
          }
        }
      } else if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created') {
        const paymentIntentId = typeof obj.payment_intent === 'string'
          ? obj.payment_intent
          : obj.payment_intent?.id || null;
        if (paymentIntentId) {
          db.revokeLicenseByPaymentIntent(paymentIntentId);
          db.refundAffiliateConversionByPaymentIntent(paymentIntentId);
        }
      }

      return sendJson(req, res, config, 200, { received: true, eventId: event.id });
    }

    // 5B. Razorpay Webhook (HMAC-SHA256 verified, idempotent, handles fulfillment + refunds/disputes)
    if (safeUrl === '/api/webhooks/razorpay' && req.method === 'POST') {
      if (!config.razorpayWebhookConfigured) {
        return sendJson(req, res, config, 503, { error: 'Razorpay webhook secret not configured' });
      }

      let rawBuf;
      try {
        rawBuf = await readRawBody(req, 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const sigHeader = req.headers['x-razorpay-signature'];
      const verification = razorpay.verifyWebhookSignature(
        rawBuf,
        sigHeader,
        config.razorpayWebhookSecret
      );
      if (!verification.valid) {
        return sendJson(req, res, config, 400, { error: verification.error });
      }

      let event;
      try {
        event = JSON.parse(rawBuf.toString('utf8'));
      } catch (_) {
        return sendJson(req, res, config, 400, { error: 'Invalid webhook JSON payload' });
      }

      if (!event || !event.event) {
        return sendJson(req, res, config, 400, { error: 'Missing Razorpay event name' });
      }

      const eventId =
        String(req.headers['x-razorpay-event-id'] || '').trim() ||
        `rzp_${crypto.createHash('sha256').update(rawBuf).digest('hex').slice(0, 24)}`;

      const isNewEvent = db.recordStripeEvent(`rzp:${eventId}`, event.event);
      if (!isNewEvent) {
        return sendJson(req, res, config, 200, { received: true, duplicate: true });
      }

      const paymentEntity = event.payload?.payment?.entity || {};
      const orderEntity = event.payload?.order?.entity || {};
      const refundEntity = event.payload?.refund?.entity || {};
      const disputeEntity = event.payload?.dispute?.entity || {};

      if (event.event === 'payment.captured' || event.event === 'order.paid') {
        const amount = Number(paymentEntity.amount || orderEntity.amount_paid || orderEntity.amount || 0);
        const orderId = paymentEntity.order_id || orderEntity.id || paymentEntity.id || null;
        const paymentId = paymentEntity.id || null;
        const email =
          paymentEntity.email ||
          paymentEntity.notes?.email ||
          orderEntity.notes?.email ||
          'razorpay-customer@framevault.dev';

        if (orderId && amount >= config.licensePriceCents) {
          const issued = db.issueLicense({
            email,
            amountCents: amount,
            currency: String(paymentEntity.currency || orderEntity.currency || config.licenseCurrency).toLowerCase(),
            method: 'razorpay-webhook',
            externalId: orderId,
            paymentIntentId: paymentId
          });
          const rzpWebhookRef =
            paymentEntity.notes?.affiliate_code ||
            orderEntity.notes?.affiliate_code ||
            null;
          if (rzpWebhookRef) {
            db.recordAffiliateConversion({
              affiliateCode: rzpWebhookRef,
              customerEmail: issued.license.email,
              licenseKey: issued.license.licenseKey,
              paymentIntentId: issued.license.paymentIntentId,
              orderAmountCents: issued.license.amountCents,
              currency: issued.license.currency,
              method: 'razorpay-webhook'
            });
          }
          if (issued.created) {
            sendLicenseReceiptEmail(config, issued.license).catch(() => {});
          }
        }
      } else if (
        event.event === 'refund.processed' ||
        event.event === 'refund.created' ||
        event.event === 'payment.dispute.created'
      ) {
        const paymentId =
          refundEntity.payment_id ||
          disputeEntity.payment_id ||
          paymentEntity.id ||
          null;
        if (paymentId) {
          db.revokeLicenseByPaymentIntent(paymentId);
          db.refundAffiliateConversionByPaymentIntent(paymentId);
        }
      }

      return sendJson(req, res, config, 200, { received: true, eventId });
    }

    // 6. License Restore (restore access across devices/browsers via License Key + Email, or Resend)
    if (safeUrl === '/api/license/restore' && req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'license-restore', 10, 15 * 60_000)) return;

      let body;
      try {
        body = await readJsonBody(req, 16 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const email = String(body.email || '').trim().toLowerCase();
      const rawKey = String(body.licenseKey || '').trim();
      const licenseKey = rawKey.toUpperCase();
      const wantsResend = Boolean(body.resend);

      if (wantsResend) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return sendJson(req, res, config, 400, { error: 'Enter a valid email address.' });
        }
        if (!config.resendApiKey) {
          return sendJson(req, res, config, 503, {
            error: 'Email delivery is not configured. Enter your license key directly to restore access.'
          });
        }
        const matches = db.findActiveLicensesByEmail(email);
        if (matches.length > 0) {
          sendLicenseReceiptEmail(config, matches[0]).catch(() => {});
        }
        // Always return generic success message to prevent email enumeration
        return sendJson(req, res, config, 200, {
          sent: true,
          message: 'If an active license exists for that email, we sent your license key.'
        });
      }

      // Check private owner unlock key (OWNER_LICENSE_KEY env var, >= 12 chars)
      const ownerLicense = rawKey ? db.findActiveLicenseByKey(rawKey) : null;
      if (ownerLicense && ownerLicense.isOwner) {
        const cookie = buildAccessCookieHeader(ownerLicense.licenseKey, req, config, db.signingSecret);
        return sendJson(req, res, config, 200, {
          unlocked: true,
          isOwner: true,
          licenseKey: ownerLicense.displayKey || 'OWNER-ACCESS',
          email: ownerLicense.email,
          method: ownerLicense.method,
          framerSyncedIds: Object.keys(db.getFramerModuleMap())
        }, { 'Set-Cookie': cookie });
      }

      if (!licenseKey || !/^OK-PRO-[A-Z0-9-]{8,32}$/.test(licenseKey)) {
        return sendJson(req, res, config, 400, { error: 'Enter a valid FrameVault license key (OK-PRO-...).' });
      }

      const license = db.findActiveLicenseByKey(licenseKey);
      if (!license) {
        return sendJson(req, res, config, 404, { error: 'License key not found or no longer active.' });
      }
      if (email && license.email.toLowerCase() !== email) {
        return sendJson(req, res, config, 403, { error: 'Email does not match this license key.' });
      }

      const cookie = buildAccessCookieHeader(license.licenseKey, req, config, db.signingSecret);
      return sendJson(req, res, config, 200, {
        unlocked: true,
        licenseKey: license.licenseKey,
        email: license.email,
        method: license.method
      }, { 'Set-Cookie': cookie });
    }

    // 7. Lock / Sign out access on this device (only revokes demo-card keys; paid Stripe keys stay restorable)
    if (safeUrl === '/api/license/lock' && req.method === 'POST') {
      const existing = verifyLicenseFromRequest(req, db);
      if (existing && (existing.method === 'demo-card' || existing.method === 'local-card')) {
        db.revokeLicenseByKey(existing.licenseKey);
      }
      return sendJson(req, res, config, 200, { unlocked: false }, {
        'Set-Cookie': buildClearCookieHeader(req, config)
      });
    }

    // 8. Sanitized Public Catalog (NEVER exposes htmlSource or htmlPath!)
    if (safeUrl === '/api/library' && req.method === 'GET') {
      const license = verifyLicenseFromRequest(req, db);
      const payload = catalog.buildPublicCatalog(Boolean(license));
      return sendJson(req, res, config, 200, payload, { 'Cache-Control': 'no-store' });
    }

    // 8B. Lazy per-component controlParameterSet (keeps initial catalog tiny ~20 KB!)
    if (safeUrl.startsWith('/api/component/') && safeUrl.endsWith('/params') && req.method === 'GET') {
      const compId = safeUrl.slice('/api/component/'.length, -'/params'.length);
      const asset = catalog.getParamsAsset(compId);
      if (!asset) {
        return sendJson(req, res, config, 404, { error: 'Component not found' });
      }
      return sendCompressedAsset(req, res, config, asset, 'application/json; charset=utf-8', {
        'Cache-Control': 'public, max-age=3600'
      });
    }

    // 9. Live Interactive Iframe Preview (GET /api/preview/:id and POST /api/preview/:id)
    if (safeUrl.startsWith('/api/preview/')) {
      const compId = safeUrl.slice('/api/preview/'.length);
      const comp = catalog.byId.get(compId);
      if (!comp) {
        return sendJson(req, res, config, 404, { error: 'Component not found' });
      }

      if (req.method === 'POST') {
        if (!enforceRateLimit(req, res, 'preview-compile', 180, 60_000)) return;
        let body;
        try {
          body = await readJsonBody(req, 8 * 1024 * 1024);
        } catch (err) {
          return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
        }
        const token = previewStore.set(compId, body.controlParameterSet || null);
        return sendJson(req, res, config, 200, {
          previewUrl: `/api/preview/${encodeURIComponent(compId)}?token=${encodeURIComponent(token)}`
        }, { 'Cache-Control': 'no-store' });
      }

      if (req.method === 'GET') {
        // Block direct browser navigation & CLI scraping of preview endpoint; only allow same-origin iframe embedding
        const fetchDest = String(req.headers['sec-fetch-dest'] || '').toLowerCase();
        const referer = String(req.headers.referer || '');
        const host = String(req.headers.host || '');
        const hasSameOriginReferer = Boolean(referer && host && referer.includes(host));
        if (fetchDest !== 'iframe' && !(!fetchDest && hasSameOriginReferer)) {
          return sendJson(req, res, config, 403, {
            error: 'Preview endpoint can only be loaded inside an embedded iframe.'
          });
        }
        const token = fullUrl.searchParams.get('token');
        const userCps = token ? previewStore.get(token, compId) : null;
        if (!userCps) {
          const cachedAsset = catalog.getDefaultPreviewAsset(compId);
          return sendCompressedAsset(req, res, config, cachedAsset, 'text/html; charset=utf-8', {
            'Content-Security-Policy': "frame-ancestors 'self'",
            'Cache-Control': 'private, max-age=600, stale-while-revalidate=3600'
          });
        }
        const previewHtml = compileComponentHtml(comp, userCps, { forIframe: true });
        const customAsset = makeCompressedAsset(previewHtml);
        return sendCompressedAsset(req, res, config, customAsset, 'text/html; charset=utf-8', {
          'Content-Security-Policy': "frame-ancestors 'self'",
          'Cache-Control': 'private, no-store'
        });
      }
    }

    // 10. Licensed or Signed-In (3/day free) Clean Source Inspection / Copy HTML (POST /api/source)
    if (safeUrl === '/api/source' && req.method === 'POST') {
      const license = verifyLicenseFromRequest(req, db);
      const sessionUser = license ? null : verifySessionFromRequest(req, db);
      if (!license && !sessionUser) {
        return sendJson(req, res, config, 402, {
          error: `Create a free account (or sign in) for any 3 free components/day, or get the complete license (${config.licensePriceDisplay} one-time, not monthly) for unlimited access.`,
          authSuggested: true,
          dailyLimit: FREE_DAILY_COMPONENT_LIMIT,
          priceCents: config.licensePriceCents,
          price: config.licensePriceDisplay
        });
      }
      if (!enforceRateLimit(req, res, 'source-read', 120, 60_000)) return;

      let body;
      try {
        body = await readJsonBody(req, 8 * 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const comp = catalog.byId.get(String(body.id || ''));
      if (!comp) {
        return sendJson(req, res, config, 404, { error: 'Component not found' });
      }

      let dailyUsage = null;
      if (!license && sessionUser) {
        const authCheck = authorizeSignedInComponentUsage(sessionUser, comp.id, 'source & code access');
        if (!authCheck.allowed) {
          return sendJson(req, res, config, authCheck.status, authCheck.body, { 'Cache-Control': 'no-store' });
        }
        dailyUsage = authCheck.dailyUsage;
      }

      const rawFmt = String(body.format || 'html').trim().toLowerCase();
      const format = rawFmt === 'framer' ? 'framer' : rawFmt === 'tsx' ? 'tsx' : 'html';
      const html = compileComponentHtml(comp, body.controlParameterSet || null, { forIframe: false });
      const publicBase = (config.publicUrl || resolveOrigin(req, config)).replace(/\/+$/, '');
      if (format === 'tsx' || format === 'framer') {
        const convMeta = {
          section: comp.section,
          name: comp.name,
          id: comp.id,
          folderPath: comp.folderPath,
          defaultBgColor: comp.defaultBgColor,
           ...(format === 'framer' ? { publicBaseUrl: publicBase } : {})
        };
        const reactOut = format === 'framer'
          ? convertHtmlToFramerTsx(html, convMeta)
          : convertHtmlToReactTsx(html, convMeta);
        const moduleUrl = format === 'framer' ? db.getFramerModuleUrl(comp.id) : null;
        const embedHtml = format === 'framer'
          ? buildFramerEmbedHtml(html, {
              title: comp.displayTitle || comp.name,
              publicBaseUrl: publicBase,
              folderPath: comp.folderPath
            })
          : undefined;
        return sendJson(
          req,
          res,
          config,
          200,
          {
            format,
            code: reactOut.tsx,
            tsx: reactOut.tsx,
            html,
            componentName: reactOut.componentName,
            filename: reactOut.filename,
            ...(format === 'framer'
              ? {
                  moduleUrl,
                  hasModuleUrl: Boolean(moduleUrl),
                  embedHtml,
                  intrinsicWidth: reactOut.intrinsicWidth,
                  intrinsicHeight: reactOut.intrinsicHeight
                }
              : {}),
            dailyUsage
          },
          { 'Cache-Control': 'no-store' }
        );
      }
      const filename = `${comp.section}-${comp.name.replace(/\s+/g, '-')}-custom.html`;
      return sendJson(req, res, config, 200, { format: 'html', code: html, html, filename, dailyUsage }, { 'Cache-Control': 'no-store' });
    }

    // 10b. Licensed or Signed-In (3/day free) CLI Registry Install Command Generator (POST /api/cli/install)
    if (safeUrl === '/api/cli/install' && req.method === 'POST') {
      const license = verifyLicenseFromRequest(req, db);
      const sessionUser = license ? null : verifySessionFromRequest(req, db);
      if (!license && !sessionUser) {
        return sendJson(req, res, config, 402, {
          error: `Create a free account (or sign in) for any 3 free components/day, or get the complete license (${config.licensePriceDisplay} one-time, not monthly) for unlimited CLI access.`,
          authSuggested: true,
          dailyLimit: FREE_DAILY_COMPONENT_LIMIT,
          priceCents: config.licensePriceCents,
          price: config.licensePriceDisplay
        });
      }
      if (!enforceRateLimit(req, res, 'cli-install', 120, 60_000)) return;

      let body;
      try {
        body = await readJsonBody(req, 8 * 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const lookupKey = String(body.id || body.slug || '').trim();
      const comp = catalog.byId.get(lookupKey) || cliSlugIndex.get(lookupKey);
      if (!comp) {
        return sendJson(req, res, config, 404, { error: 'Component not found' });
      }

      let dailyUsage = null;
      if (!license && sessionUser) {
        const authCheck = authorizeSignedInComponentUsage(sessionUser, comp.id, 'CLI installation');
        if (!authCheck.allowed) {
          return sendJson(req, res, config, authCheck.status, authCheck.body, { 'Cache-Control': 'no-store' });
        }
        dailyUsage = authCheck.dailyUsage;
      }

      const customParams = body.controlParameterSet || null;
      const html = compileComponentHtml(comp, customParams, { forIframe: false });
      const reactOut = convertHtmlToReactTsx(html, { section: comp.section, name: comp.name, id: comp.id });
      const slug = getComponentCliSlug(comp);
      const targetPath = `components/framevault/${reactOut.filename}`;
      const token = cliTokenStore.create({
        compId: comp.id,
        slug,
        controlParameterSet: customParams,
        ownerTag: license ? license.licenseKey : `free-daily:${sessionUser.id}`
      });

      const publicBase = (config.publicUrl || resolveOrigin(req, config)).replace(/\/+$/, '');
      const registryUrl = `${publicBase}/r/${encodeURIComponent(token)}/${encodeURIComponent(slug)}.json`;
      const commands = buildCliCommands(registryUrl);
      const usageSnippet = buildUsageSnippet(reactOut.componentName, targetPath);

      db.logExport(license ? license.licenseKey : `free-daily:${sessionUser.id}`, `${comp.id}:cli`);

      return sendJson(
        req,
        res,
        config,
        200,
        {
          id: comp.id,
          slug,
          componentName: reactOut.componentName,
          filename: reactOut.filename,
          targetPath,
          registryUrl,
          commands,
          usageSnippet,
          customized: Boolean(customParams),
          expiresInHours: 24,
          dailyUsage
        },
        { 'Cache-Control': 'no-store' }
      );
    }

    // 11. Licensed or Signed-In (3/day free) Standalone .HTML / React .TSX Export (POST /api/export-html or /api/export-code)
    if ((safeUrl === '/api/export-html' || safeUrl === '/api/export-code') && req.method === 'POST') {
      const license = verifyLicenseFromRequest(req, db);
      const sessionUser = license ? null : verifySessionFromRequest(req, db);
      if (!license && !sessionUser) {
        return sendJson(req, res, config, 402, {
          error: `Create a free account (or sign in) for any 3 free components/day, or get the complete license (${config.licensePriceDisplay} one-time, not monthly) for unlimited access.`,
          authSuggested: true,
          dailyLimit: FREE_DAILY_COMPONENT_LIMIT,
          priceCents: config.licensePriceCents,
          price: config.licensePriceDisplay
        });
      }
      if (!enforceRateLimit(req, res, 'export-html', 60, 60_000)) return;

      let body;
      try {
        body = await readJsonBody(req, 8 * 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const rawFmt = String(body.format || 'html').trim().toLowerCase();
      const format = rawFmt === 'framer' ? 'framer' : rawFmt === 'tsx' ? 'tsx' : 'html';
      let html = '';
      let compMeta = null;
      let componentId = 'custom';
      let defaultName = 'component-custom.html';

      if (body.id) {
        const comp = catalog.byId.get(String(body.id));
        if (!comp) {
          return sendJson(req, res, config, 404, { error: 'Component not found' });
        }
        compMeta = comp;
        componentId = comp.id;
        defaultName = `${comp.section}-${comp.name.replace(/\s+/g, '-')}-custom.html`;
        html = compileComponentHtml(comp, body.controlParameterSet || null, { forIframe: false });
      } else if (body.html) {
        html = String(body.html);
      }

      if (!html) {
        return sendJson(req, res, config, 400, { error: 'Missing component id or HTML payload' });
      }

      let dailyUsage = null;
      if (!license && sessionUser) {
        const authCheck = authorizeSignedInComponentUsage(sessionUser, componentId, 'component exports');
        if (!authCheck.allowed) {
          return sendJson(req, res, config, authCheck.status, authCheck.body, { 'Cache-Control': 'no-store' });
        }
        dailyUsage = authCheck.dailyUsage;
      }

      db.logExport(license ? license.licenseKey : `free-daily:${sessionUser.id}`, `${componentId}:${format}`);

      let outContent = html;
      let contentType = 'text/html; charset=utf-8';
      let safeFilename;

      if (format === 'tsx' || format === 'framer') {
        const publicBase = (config.publicUrl || resolveOrigin(req, config)).replace(/\/+$/, '');
        const convMeta = {
          section: compMeta?.section,
          name: compMeta?.name,
          id: compMeta?.id,
          folderPath: compMeta?.folderPath,
          defaultBgColor: compMeta?.defaultBgColor,
          ...(format === 'framer' ? { publicBaseUrl: publicBase } : {})
        };
        const reactOut = format === 'framer'
          ? convertHtmlToFramerTsx(html, convMeta)
          : convertHtmlToReactTsx(html, convMeta);
        outContent = reactOut.tsx;
        contentType = 'text/plain; charset=utf-8';
        const rawTsx = path
          .basename(String(body.filename || reactOut.filename))
          .replace(/[^a-zA-Z0-9._-]/g, '-');
        safeFilename = rawTsx.toLowerCase().endsWith('.tsx')
          ? rawTsx
          : `${rawTsx.replace(/\.html$/i, '')}.tsx`;
      } else {
        const rawName = path
          .basename(String(body.filename || defaultName))
          .replace(/[^a-zA-Z0-9._-]/g, '-');
        safeFilename = rawName.toLowerCase().endsWith('.html') ? rawName : `${rawName}.html`;
      }

      const exportHeaders = {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${safeFilename}"`,
        'Content-Length': Buffer.byteLength(outContent, 'utf8'),
        'Cache-Control': 'no-store'
      };
      if (dailyUsage) {
        exportHeaders['X-Daily-Usage-Used'] = String(dailyUsage.used);
        exportHeaders['X-Daily-Usage-Remaining'] = String(dailyUsage.remaining);
        exportHeaders['X-Daily-Usage-Limit'] = String(dailyUsage.limit);
      }

      res.writeHead(200, applySecurityHeaders(req, res, config, exportHeaders));
      return res.end(outContent);
    }

    // Helper: Build composed Website Canvas HTML (mode: 'preview' uses same-origin /api/preview/:id; 'export' embeds compiled srcdoc)
    function escapeCanvasHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function safeCanvasLayerId(id) {
      return 'fv-layer-' + String(id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    }

    function sanitizeCanvasUrl(raw) {
      const s = String(raw || '').trim().slice(0, 500);
      if (!s) return '';
      if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(s)) return s;
      if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(s)) return 'https://' + s;
      return '';
    }

    function parseCanvasNavLinks(raw) {
      return String(raw || '')
        .split(/[,\n]/)
        .map(s => s.trim())
        .filter(Boolean)
        .map(item => {
          const idx = item.indexOf('|');
          if (idx === -1) return { label: item, href: '' };
          return {
            label: item.slice(0, idx).trim(),
            href: sanitizeCanvasUrl(item.slice(idx + 1).trim())
          };
        })
        .filter(item => item.label);
    }

    function resolveCanvasAction(actionType, actionUrl, actionTargetId, openInNewTab) {
      const type = actionType || 'none';
      if (type === 'scroll' && actionTargetId) {
        return { href: `#${safeCanvasLayerId(actionTargetId)}`, targetAttr: '' };
      }
      if (type === 'url') {
        const url = sanitizeCanvasUrl(actionUrl);
        if (url) {
          const isExt = /^https?:\/\//i.test(url);
          const newTab = openInNewTab !== undefined ? Boolean(openInNewTab) : isExt;
          return {
            href: url,
            targetAttr: newTab && !url.startsWith('#') ? ' target="_blank" rel="noopener noreferrer"' : ''
          };
        }
      }
      return { href: '', targetAttr: '' };
    }

    function buildCanvasBlockHtml(l) {
      const e = escapeCanvasHtml;
      if (l.blockType === 'navbar') {
        const links = parseCanvasNavLinks(l.navLinks);
        const ctaAct = resolveCanvasAction(l.ctaActionType || 'url', l.ctaUrl, l.ctaTargetId, l.ctaNewTab);
        const linksHtml = links.map(lk => {
          if (!lk.href) return `<span>${e(lk.label)}</span>`;
          const isExt = /^https?:\/\//i.test(lk.href);
          return `<a class="ok-cb-nav-link" href="${e(lk.href)}"${isExt ? ' target="_blank" rel="noopener noreferrer"' : ''}>${e(lk.label)}</a>`;
        }).join('');
        const ctaHtml = l.ctaText
          ? (ctaAct.href
            ? `<a class="ok-cb-nav-cta" href="${e(ctaAct.href)}"${ctaAct.targetAttr} style="background:${e(l.ctaBg || '#0b4dff')};">${e(l.ctaText)}</a>`
            : `<span class="ok-cb-nav-cta" style="background:${e(l.ctaBg || '#0b4dff')};">${e(l.ctaText)}</span>`)
          : '';
        return `<div class="ok-cb-navbar" style="background:${e(l.bgColor)};border:1px solid ${e(l.borderColor)};color:${e(l.textColor)};border-radius:${Number(l.borderRadius) || 0}px;backdrop-filter:blur(${Number(l.backdropBlur) || 0}px);-webkit-backdrop-filter:blur(${Number(l.backdropBlur) || 0}px);padding:0 ${Number(l.padding) || 20}px;"><div class="ok-cb-nav-brand">${e(l.brandText || 'Brand')}</div><div class="ok-cb-nav-links">${linksHtml}</div>${ctaHtml}</div>`;
      }
      if (l.blockType === 'heading') {
        return `<div class="ok-cb-heading" style="color:${e(l.textColor)};font-size:${Number(l.fontSize) || 48}px;font-weight:${e(l.fontWeight || '700')};text-align:${e(l.textAlign || 'center')};background:${e(l.bgColor || 'transparent')};border-radius:${Number(l.borderRadius) || 0}px;padding:${Number(l.padding) || 8}px;">${e(l.text || 'Heading')}</div>`;
      }
      if (l.blockType === 'text') {
        return `<div class="ok-cb-text" style="color:${e(l.textColor)};font-size:${Number(l.fontSize) || 16}px;font-weight:${e(l.fontWeight || '400')};text-align:${e(l.textAlign || 'center')};background:${e(l.bgColor || 'transparent')};border-radius:${Number(l.borderRadius) || 0}px;padding:${Number(l.padding) || 8}px;">${e(l.text || '')}</div>`;
      }
      if (l.blockType === 'button') {
        const act = resolveCanvasAction(l.actionType || 'url', l.actionUrl, l.actionTargetId, l.openInNewTab);
        const btnStyle = `background:${e(l.bgColor || '#0b4dff')};color:${e(l.textColor || '#ffffff')};border:1px solid ${e(l.borderColor || 'transparent')};border-radius:${l.borderRadius !== undefined ? Number(l.borderRadius) : 999}px;font-size:${Number(l.fontSize) || 15}px;font-weight:${e(l.fontWeight || '600')};`;
        if (act.href) {
          return `<a class="ok-cb-button" href="${e(act.href)}"${act.targetAttr} style="${btnStyle}">${e(l.text || 'Button')}</a>`;
        }
        return `<div class="ok-cb-button" style="${btnStyle}">${e(l.text || 'Button')}</div>`;
      }
      const cardAct = resolveCanvasAction(l.actionType || 'none', l.actionUrl, l.actionTargetId, l.openInNewTab);
      const cardStyle = `background:${e(l.bgColor)};border:1px solid ${e(l.borderColor)};color:${e(l.textColor)};border-radius:${l.borderRadius !== undefined ? Number(l.borderRadius) : 20}px;backdrop-filter:blur(${Number(l.backdropBlur) || 0}px);-webkit-backdrop-filter:blur(${Number(l.backdropBlur) || 0}px);padding:${Number(l.padding) || 24}px;text-align:${e(l.textAlign || 'left')};`;
      const cardInner = `<div class="ok-cb-card-title">${e(l.title || 'Card Title')}</div><div class="ok-cb-card-body" style="font-size:${Number(l.fontSize) || 14}px;">${e(l.text || '')}</div>`;
      if (cardAct.href) {
        return `<a class="ok-cb-card ok-cb-card-link" href="${e(cardAct.href)}"${cardAct.targetAttr} style="${cardStyle}">${cardInner}</a>`;
      }
      return `<div class="ok-cb-card" style="${cardStyle}">${cardInner}</div>`;
    }

    function buildComposedCanvasHtml(payload, mode, originBase) {
      const e = escapeCanvasHtml;
      const pageBg = String(payload?.pageBg || '#09090b').slice(0, 80);
      const pageWidth = Math.max(320, Math.min(2560, Number(payload?.pageWidth) || 1280));
      const pageHeight = Math.max(400, Math.min(6000, Number(payload?.pageHeight) || 1200));
      const rawLayers = Array.isArray(payload?.layers) ? payload.layers.slice(0, 80) : [];
      const sorted = rawLayers
        .filter(l => l && l.visible !== false)
        .sort((a, b) => (Number(a.zIndex) || 0) - (Number(b.zIndex) || 0));

      const nodesHtml = sorted.map(l => {
        const x = Math.round(Number(l.x) || 0);
        const y = Math.round(Number(l.y) || 0);
        const w = Math.max(20, Math.round(Number(l.w) || 200));
        const h = Math.max(20, Math.round(Number(l.h) || 100));
        const z = Math.round(Number(l.zIndex) || 1);
        const op = Math.max(0, Math.min(1, (l.opacity !== undefined ? Number(l.opacity) : 100) / 100));
        const br = Math.max(0, Math.round(Number(l.borderRadius) || 0));
        const style = [
          'position:absolute',
          `left:${x}px`,
          `top:${y}px`,
          `width:${w}px`,
          `height:${h}px`,
          `z-index:${z}`,
          `opacity:${op.toFixed(2)}`,
          `border-radius:${br}px`,
          'overflow:hidden'
        ];
        const allowedBlends = new Set(['normal', 'screen', 'lighten', 'multiply', 'overlay', 'plus-lighter']);
        if (l.blendMode && allowedBlends.has(l.blendMode) && l.blendMode !== 'normal') {
          style.push(`mix-blend-mode:${l.blendMode}`);
        }
        const feather = Math.max(0, Math.min(100, Math.round(Number(l.edgeFeather) || 0)));
        if (feather > 0) {
          const aspect = w / Math.max(1, h);
          const shape = (l.featherShape === 'radial' || l.featherShape === 'edges')
            ? l.featherShape
            : ((l.section === 'backgrounds' || l.section === 'carasols' || aspect > 1.75) ? 'edges' : 'radial');
          if (shape === 'edges') {
            const edgePct = Math.max(4, Math.min(44, Math.round(feather * 0.42)));
            const mid1 = Math.round(edgePct * 0.35);
            const mid2 = Math.round(edgePct * 0.7);
            const rightStart = 100 - edgePct;
            const rightMid1 = 100 - mid2;
            const rightMid2 = 100 - mid1;
            // Edges flush with the page boundary stay solid (fading them exposes a dark page-colour strip)
            const fadeL = x > 2, fadeR = x + w < pageWidth - 2, fadeT = y > 2, fadeB = y + h < pageHeight - 2;
            const axisGrad = (dir, fadeStart, fadeEnd) => {
              const a = fadeStart ? `transparent 0%, rgba(0,0,0,0.22) ${mid1}%, rgba(0,0,0,0.72) ${mid2}%, #000 ${edgePct}%` : '#000 0%';
              const b = fadeEnd ? `#000 ${rightStart}%, rgba(0,0,0,0.72) ${rightMid1}%, rgba(0,0,0,0.22) ${rightMid2}%, transparent 100%` : '#000 100%';
              return `linear-gradient(${dir}, ${a}, ${b})`;
            };
            const hGrad = axisGrad('to right', fadeL, fadeR);
            const vGrad = axisGrad('to bottom', fadeT, fadeB);
            const maskVal = `${hGrad}, ${vGrad}`;
            style.push(`mask-image:${maskVal}`, `-webkit-mask-image:${maskVal}`, 'mask-composite:intersect', '-webkit-mask-composite:source-in');
          } else {
            const core = Math.max(18, Math.min(88, Math.round(92 - feather * 0.68)));
            const span = 100 - core;
            const s1 = Math.round(core + span * 0.25);
            const s2 = Math.round(core + span * 0.52);
            const s3 = Math.round(core + span * 0.76);
            const s4 = Math.round(core + span * 0.92);
            const maskVal = `radial-gradient(ellipse closest-side at center, #000 ${core}%, rgba(0,0,0,0.88) ${s1}%, rgba(0,0,0,0.52) ${s2}%, rgba(0,0,0,0.18) ${s3}%, rgba(0,0,0,0.03) ${s4}%, transparent 100%)`;
            style.push(`mask-image:${maskVal}`, `-webkit-mask-image:${maskVal}`);
          }
        }

        if (l.kind === 'component') {
          const comp = catalog.byId.get(String(l.compId || ''));
          if (!comp) return '';
          const filters = [];
          if (Number(l.hueRotate)) filters.push(`hue-rotate(${Number(l.hueRotate)}deg)`);
          const cutoff = Math.max(0, Math.min(50, Number(l.bgCutoff) || 0));
          let bright = l.brightness !== undefined ? Number(l.brightness) : 100;
          let contrast = 100;
          if (cutoff > 0) {
            if (l.blendMode === 'multiply') {
              contrast += cutoff * 0.7;
              bright += cutoff * 0.45;
            } else {
              contrast += cutoff * 0.9;
              bright -= cutoff * 0.35;
            }
          }
          if (Math.round(contrast) !== 100) filters.push(`contrast(${Math.round(contrast)}%)`);
          if (Math.round(bright) !== 100) filters.push(`brightness(${Math.max(10, Math.round(bright))}%)`);
          if (l.saturate !== undefined && Number(l.saturate) !== 100) filters.push(`saturate(${Number(l.saturate)}%)`);
          if (Number(l.blur)) filters.push(`blur(${Number(l.blur)}px)`);
          if (filters.length) style.push(`filter:${filters.join(' ')}`);
          const pe = l.interactive === false ? 'none' : 'auto';
          const wantTransparent = Boolean(l.transparentBg || l.completeBlend);

          if (mode === 'export') {
            let exportCps = l.controlParameterSet || null;
            if (wantTransparent) {
              exportCps = exportCps ? JSON.parse(JSON.stringify(exportCps)) : {};
              exportCps.colours = exportCps.colours || {};
              exportCps.colours.blendIntoBg = { value: true };
            }
            let compiled = compileComponentHtml(comp, exportCps, { forIframe: false });
            if (originBase && comp.folderPath && !/<base\s/i.test(compiled)) {
              const baseHref = `${originBase.replace(/\/$/, '')}/${encodeURI(comp.folderPath)}`;
              if (/<head[^>]*>/i.test(compiled)) {
                compiled = compiled.replace(/<head([^>]*)>/i, `<head$1><base href="${e(baseHref)}">`);
              } else {
                compiled = `<base href="${e(baseHref)}">${compiled}`;
              }
            }
            const domId = l.id ? ` id="${e(safeCanvasLayerId(l.id))}"` : '';
            return `    <!-- FrameVault Component: ${e(comp.id)} (${e(comp.displayTitle || comp.name)}) -->
    <div${domId} style="${style.join(';')}">
      <iframe srcdoc="${e(compiled)}" style="width:100%;height:100%;border:0;display:block;background:transparent;pointer-events:${pe};" sandbox="allow-scripts allow-same-origin"></iframe>
    </div>`;
          }

          // Same-origin live preview mode
          const src = `/api/preview/${encodeURIComponent(comp.id)}${wantTransparent ? '?transparent=1' : ''}`;
          const domId = l.id ? ` id="${e(safeCanvasLayerId(l.id))}"` : '';
          return `    <div${domId} style="${style.join(';')}">
      <iframe src="${e(src)}" style="width:100%;height:100%;border:0;display:block;background:transparent;pointer-events:${pe};" sandbox="allow-scripts allow-same-origin" loading="lazy"></iframe>
    </div>`;
        }

        const domId = l.id ? ` id="${e(safeCanvasLayerId(l.id))}"` : '';
        return `    <div${domId} style="${style.join(';')}">${buildCanvasBlockHtml(l)}</div>`;
      }).filter(Boolean).join('\n');

      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FrameVault Canvas Website Design</title>
  <link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    html, body {
      min-height: 100vh;
      background: ${e(pageBg)};
      font-family: 'General Sans', Inter, -apple-system, BlinkMacSystemFont, sans-serif;
      color: #ffffff;
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }
    .fv-stage-wrap { position: relative; width: 100%; overflow: hidden; }
    .fv-page {
      position: relative;
      width: ${pageWidth}px;
      min-height: ${pageHeight}px;
      background: ${e(pageBg)};
      overflow: hidden;
      transform-origin: top left;
    }
    .ok-cb-navbar { width:100%; height:100%; display:flex; align-items:center; justify-content:space-between; gap:16px; }
    .ok-cb-nav-brand { font-weight:700; font-size:15px; letter-spacing:-0.02em; white-space:nowrap; }
    .ok-cb-nav-links { display:flex; align-items:center; gap:24px; font-size:13.5px; opacity:0.85; }
    .ok-cb-nav-link { color:inherit; text-decoration:none; transition:opacity 0.15s ease; }
    .ok-cb-nav-link:hover { opacity:1; text-decoration:underline; }
    .ok-cb-nav-cta { padding:8px 16px; border-radius:999px; font-size:13px; font-weight:600; color:#fff; white-space:nowrap; text-decoration:none; display:inline-flex; align-items:center; transition:opacity 0.15s ease, transform 0.15s ease; }
    .ok-cb-nav-cta:hover { opacity:0.92; transform:translateY(-1px); }
    .ok-cb-heading { width:100%; height:100%; line-height:1.06; letter-spacing:-0.035em; word-break:break-word; }
    .ok-cb-text { width:100%; height:100%; line-height:1.55; }
    .ok-cb-button { width:100%; height:100%; display:flex; align-items:center; justify-content:center; cursor:pointer; text-decoration:none; transition:opacity 0.15s ease, transform 0.15s ease; }
    .ok-cb-button:hover { opacity:0.92; transform:translateY(-1px); }
    .ok-cb-card { width:100%; height:100%; display:flex; flex-direction:column; justify-content:center; gap:10px; text-decoration:none; }
    .ok-cb-card-link { cursor:pointer; transition:transform 0.18s ease, border-color 0.18s ease; }
    .ok-cb-card-link:hover { transform:translateY(-2px); }
    .ok-cb-card-title { font-size:18px; font-weight:650; letter-spacing:-0.02em; }
    .ok-cb-card-body { line-height:1.5; opacity:0.78; }
  </style>
</head>
<body>
  <div class="fv-stage-wrap">
    <main class="fv-page">
${nodesHtml}
    </main>
  </div>
  <script>
    (function () {
      var DESIGN_W = ${pageWidth};
      var wrap = document.querySelector('.fv-stage-wrap');
      var page = document.querySelector('.fv-page');
      function fit() {
        var vw = document.documentElement.clientWidth || window.innerWidth || DESIGN_W;
        var s = vw / DESIGN_W;
        page.style.transform = 'scale(' + s + ')';
        wrap.style.height = Math.ceil(page.offsetHeight * s) + 'px';
      }
      window.addEventListener('resize', fit);
      window.addEventListener('load', fit);
      fit();
    })();
  </script>
</body>
</html>`;
    }

    // 11b. Same-Origin Live Canvas Preview (POST & GET /api/preview-canvas)
    if (safeUrl === '/api/preview-canvas') {
      if (req.method === 'POST') {
        if (!enforceRateLimit(req, res, 'canvas-preview', 60, 60_000)) return;
        let body;
        try {
          body = await readJsonBody(req, 4 * 1024 * 1024);
        } catch (err) {
          return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
        }
        const previewHtml = buildComposedCanvasHtml(body, 'preview', resolveOrigin(req, config));
        const token = canvasPreviewStore.set('canvas', previewHtml);
        return sendJson(req, res, config, 200, {
          previewUrl: `/api/preview-canvas?token=${encodeURIComponent(token)}`
        }, { 'Cache-Control': 'no-store' });
      }
      if (req.method === 'GET') {
        const token = fullUrl.searchParams.get('token');
        const html = canvasPreviewStore.get(token, 'canvas');
        if (!html) {
          res.writeHead(404, applySecurityHeaders(req, res, config, { 'Content-Type': 'text/plain; charset=utf-8' }));
          return res.end('Canvas preview expired. Click Preview again from the FrameVault Canvas.');
        }
        const asset = makeCompressedAsset(html);
        return sendCompressedAsset(req, res, config, asset, 'text/html; charset=utf-8', {
          'Cache-Control': 'private, no-store'
        });
      }
    }

    // 11c. Licensed Standalone Self-Contained Canvas Export (POST /api/export-canvas)
    if (safeUrl === '/api/export-canvas' && req.method === 'POST') {
      const license = verifyLicenseFromRequest(req, db);
      if (!license) {
        return sendJson(req, res, config, 402, {
          error: `All-Access Pass (${config.licensePriceDisplay}) required to export standalone Website Canvas HTML with embedded components.`,
          priceCents: config.licensePriceCents,
          price: config.licensePriceDisplay
        });
      }
      if (!enforceRateLimit(req, res, 'export-canvas', 30, 60_000)) return;
      let body;
      try {
        body = await readJsonBody(req, 8 * 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }
      const originBase = resolveOrigin(req, config);
      const outHtml = buildComposedCanvasHtml(body, 'export', originBase);
      db.logExport(license.licenseKey, 'canvas:html');
      res.writeHead(
        200,
        applySecurityHeaders(req, res, config, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Disposition': 'attachment; filename="framevault-website-canvas.html"',
          'Content-Length': Buffer.byteLength(outHtml, 'utf8'),
          'Cache-Control': 'no-store'
        })
      );
      return res.end(outHtml);
    }

    // 11B. Licensed or Signed-In (3/day free) Editable Figma Bundle (POST /api/figma — returns editable SVG + Design Tokens JSON)
    if (safeUrl === '/api/figma' && req.method === 'POST') {
      const license = verifyLicenseFromRequest(req, db);
      const sessionUser = license ? null : verifySessionFromRequest(req, db);
      if (!license && !sessionUser) {
        return sendJson(req, res, config, 402, {
          error: `Create a free account (or sign in) for any 3 free components/day, or get the complete license (${config.licensePriceDisplay} one-time, not monthly) for unlimited Figma exports.`,
          authSuggested: true,
          dailyLimit: FREE_DAILY_COMPONENT_LIMIT,
          priceCents: config.licensePriceCents,
          price: config.licensePriceDisplay
        });
      }
      if (!enforceRateLimit(req, res, 'figma-preview', 120, 60_000)) return;

      let body;
      try {
        body = await readJsonBody(req, 8 * 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const comp = catalog.byId.get(String(body.id || ''));
      if (!comp) {
        return sendJson(req, res, config, 404, { error: 'Component not found' });
      }

      let dailyUsage = null;
      if (!license && sessionUser) {
        const authCheck = authorizeSignedInComponentUsage(sessionUser, comp.id, 'Figma exports');
        if (!authCheck.allowed) {
          return sendJson(req, res, config, authCheck.status, authCheck.body, { 'Cache-Control': 'no-store' });
        }
        dailyUsage = authCheck.dailyUsage;
      }

      const compiledHtml = compileComponentHtml(comp, body.controlParameterSet || null, { forIframe: false });
      const bundle = buildFigmaBundle(comp, body.controlParameterSet || comp.controlParameterSet, compiledHtml, {
        preset: body.preset || 'desktop',
        includeSwatches: Boolean(body.includeSwatches)
      });

      return sendJson(req, res, config, 200, { ...bundle, dailyUsage }, { 'Cache-Control': 'no-store' });
    }

    // 11B-Framer. Licensed or Signed-In (3/day free) Framer Canvas Copy-Paste Bundle (POST /api/framer)
    if (safeUrl === '/api/framer' && req.method === 'POST') {
      const license = verifyLicenseFromRequest(req, db);
      const sessionUser = license ? null : verifySessionFromRequest(req, db);
      if (!license && !sessionUser) {
        return sendJson(req, res, config, 402, {
          error: `Create a free account (or sign in) for any 3 free components/day, or get the complete license (${config.licensePriceDisplay} one-time, not monthly) for unlimited Framer components.`,
          authSuggested: true,
          dailyLimit: FREE_DAILY_COMPONENT_LIMIT,
          priceCents: config.licensePriceCents,
          price: config.licensePriceDisplay
        });
      }
      if (!enforceRateLimit(req, res, 'framer-bundle', 120, 60_000)) return;

      let body;
      try {
        body = await readJsonBody(req, 8 * 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const comp = catalog.byId.get(String(body.id || ''));
      if (!comp) {
        return sendJson(req, res, config, 404, { error: 'Component not found' });
      }

      let dailyUsage = null;
      if (!license && sessionUser) {
        const authCheck = authorizeSignedInComponentUsage(sessionUser, comp.id, 'Framer exports');
        if (!authCheck.allowed) {
          return sendJson(req, res, config, authCheck.status, authCheck.body, { 'Cache-Control': 'no-store' });
        }
        dailyUsage = authCheck.dailyUsage;
      }

      const publicBase = (config.publicUrl || resolveOrigin(req, config)).replace(/\/+$/, '');
      const compiledHtml = compileComponentHtml(comp, body.controlParameterSet || null, { forIframe: false });
      const framerOut = convertHtmlToFramerTsx(compiledHtml, {
        section: comp.section,
        name: comp.name,
        id: comp.id,
        folderPath: comp.folderPath,
        defaultBgColor: comp.defaultBgColor,
        publicBaseUrl: publicBase
      });
      const embedHtml = buildFramerEmbedHtml(compiledHtml, {
        title: comp.displayTitle || comp.name,
        publicBaseUrl: publicBase,
        folderPath: comp.folderPath
      });
      const figmaBundle = buildFigmaBundle(comp, body.controlParameterSet || comp.controlParameterSet, compiledHtml, {
        preset: body.preset || 'desktop',
        includeSwatches: false
      });
      const moduleUrl = db.getFramerModuleUrl(comp.id);

      db.logExport(license ? license.licenseKey : `free-daily:${sessionUser.id}`, `${comp.id}:framer`);

      return sendJson(
        req,
        res,
        config,
        200,
        {
          id: comp.id,
          section: comp.section,
          name: comp.name,
          title: comp.displayTitle || comp.name,
          componentName: framerOut.componentName,
          filename: framerOut.filename,
          moduleUrl,
          hasModuleUrl: Boolean(moduleUrl),
          tsx: framerOut.tsx,
          code: framerOut.tsx,
          embedHtml,
          svg: figmaBundle.svg,
          width: figmaBundle.width,
          height: figmaBundle.height,
          intrinsicWidth: framerOut.intrinsicWidth,
          intrinsicHeight: framerOut.intrinsicHeight,
          palette: figmaBundle.palette,
          isOwner: Boolean(license && license.isOwner),
          dailyUsage
        },
        { 'Cache-Control': 'no-store' }
      );
    }

    // 11C. Licensed or Signed-In (3/day free) Editable Figma Download (POST /api/export-figma — .svg or .figma-tokens.json)
    if (safeUrl === '/api/export-figma' && req.method === 'POST') {
      const license = verifyLicenseFromRequest(req, db);
      const sessionUser = license ? null : verifySessionFromRequest(req, db);
      if (!license && !sessionUser) {
        return sendJson(req, res, config, 402, {
          error: `Create a free account (or sign in) for any 3 free components/day, or get the complete license (${config.licensePriceDisplay} one-time, not monthly) for unlimited Figma downloads.`,
          authSuggested: true,
          dailyLimit: FREE_DAILY_COMPONENT_LIMIT,
          priceCents: config.licensePriceCents,
          price: config.licensePriceDisplay
        });
      }
      if (!enforceRateLimit(req, res, 'export-figma', 60, 60_000)) return;

      let body;
      try {
        body = await readJsonBody(req, 12 * 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const comp = catalog.byId.get(String(body.id || ''));
      if (!comp) {
        return sendJson(req, res, config, 404, { error: 'Component not found' });
      }

      let dailyUsage = null;
      if (!license && sessionUser) {
        const authCheck = authorizeSignedInComponentUsage(sessionUser, comp.id, 'Figma downloads');
        if (!authCheck.allowed) {
          return sendJson(req, res, config, authCheck.status, authCheck.body, { 'Cache-Control': 'no-store' });
        }
        dailyUsage = authCheck.dailyUsage;
      }

      const format = String(body.format || 'svg').trim().toLowerCase() === 'tokens' ? 'tokens' : 'svg';
      const compiledHtml = compileComponentHtml(comp, body.controlParameterSet || null, { forIframe: false });
      const bundle = buildFigmaBundle(comp, body.controlParameterSet || comp.controlParameterSet, compiledHtml, {
        preset: body.preset || 'desktop',
        includeSwatches: Boolean(body.includeSwatches)
      });

      db.logExport(license ? license.licenseKey : `free-daily:${sessionUser.id}`, `${comp.id}:figma-${format}`);

      const rawClientSvg = typeof body.clientSvg === 'string' ? body.clientSvg.trim() : '';
      const useClientSvg =
        format === 'svg' &&
        rawClientSvg.startsWith('<svg') &&
        rawClientSvg.endsWith('</svg>');

      const content = format === 'tokens'
        ? bundle.tokensJson
        : (useClientSvg ? rawClientSvg : bundle.svg);
      const contentType = format === 'tokens'
        ? 'application/json; charset=utf-8'
        : 'image/svg+xml; charset=utf-8';
      const safeFilename = (format === 'tokens' ? bundle.filenameTokens : bundle.filenameSvg)
        .replace(/[^a-zA-Z0-9._-]/g, '-');

      const figmaHeaders = {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${safeFilename}"`,
        'Content-Length': Buffer.byteLength(content, 'utf8'),
        'Cache-Control': 'no-store'
      };
      if (dailyUsage) {
        figmaHeaders['X-Daily-Usage-Used'] = String(dailyUsage.used);
        figmaHeaders['X-Daily-Usage-Remaining'] = String(dailyUsage.remaining);
        figmaHeaders['X-Daily-Usage-Limit'] = String(dailyUsage.limit);
      }

      res.writeHead(200, applySecurityHeaders(req, res, config, figmaHeaders));
      return res.end(content);
    }

    // 12. MCP Info endpoint (config JSON & SKILL.md gated behind All-Access license)
    if (safeUrl === '/api/mcp-info' && req.method === 'GET') {
      const license = verifyLicenseFromRequest(req, db);
      if (!mcpInfoCache || fullUrl.searchParams.get('refresh') === '1') {
        const mcpEntry = path.join(rootDir, 'mcp-server', 'dist', 'index.js');
        const designsDir = path.join(rootDir, 'designs');
        const skillAgentPath = path.join(rootDir, '.agent', 'skills', 'originkit-ui', 'SKILL.md');
        let skillMarkdown = '';
        try {
          if (fs.existsSync(skillAgentPath)) {
            skillMarkdown = fs.readFileSync(skillAgentPath, 'utf8');
          }
        } catch (_) {}

        const mcpBuilt = fs.existsSync(mcpEntry);
        let indexedCount = catalog.components.length;
        try {
          const countHtmlFiles = (dir) => {
            let total = 0;
            for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
              if (e.name.startsWith('.') || e.name === 'images') continue;
              const p = path.join(dir, e.name);
              if (e.isDirectory()) total += countHtmlFiles(p);
              else if (/\.(html|htm|tsx|jsx|vue|svelte)$/i.test(e.name)) total++;
            }
            return total;
          };
          if (fs.existsSync(designsDir)) indexedCount = countHtmlFiles(designsDir);
        } catch (_) {}

        const baseConfig = {
          mcpServers: {
            'framevault-ui': {
              command: process.execPath || 'node',
              args: [mcpEntry],
              env: {
                ORIGINKIT_COMPONENTS_DIR: designsDir
              }
            }
          }
        };

        const sharedMeta = {
          ready: mcpBuilt,
          indexedCount,
          skillPaths: [
            '.agent/skills/framevault-ui/SKILL.md',
            '.claude/skills/framevault-ui/SKILL.md'
          ],
          tools: [
            { name: 'search_components', desc: 'Natural-language search across filenames, titles, engines, tags & comments' },
            { name: 'get_component', desc: 'Returns exact raw source from disk + tailored Remix Prompt wrapper' }
          ],
          resources: [
            { uri: 'ui://guidelines/design-system', desc: 'Extracted surface palettes, engine patterns & styles.css design tokens' }
          ]
        };

        const lockedStub = `// Locked — Unlock FrameVault All-Access (${config.licensePriceDisplay}) to access MCP server config & raw source delivery.`;

        mcpInfoCache = {
          unlocked: makeCompressedAsset(JSON.stringify({
            ...sharedMeta,
            locked: false,
            mcpEntry,
            designsDir,
            skillMarkdown,
            configs: {
              antigravity: {
                label: 'Antigravity',
                fileHint: 'mcp_config.json',
                json: JSON.stringify(baseConfig, null, 2)
              },
              claude: {
                label: 'Claude Desktop / Code',
                fileHint: 'claude_desktop_config.json or .mcp.json',
                json: JSON.stringify(baseConfig, null, 2)
              },
              cursor: {
                label: 'Cursor',
                fileHint: '.cursor/mcp.json',
                json: JSON.stringify(baseConfig, null, 2)
              },
              codex: {
                label: 'Codex (TOML)',
                fileHint: '~/.codex/config.toml',
                json: `[mcp_servers.framevault-ui]\ncommand = "node"\nargs = ["${mcpEntry.replace(/\\/g, '/')}"]\n\n[mcp_servers.framevault-ui.env]\nORIGINKIT_DESIGNS_DIR = "${designsDir.replace(/\\/g, '/')}"`
              }
            }
          })),
          locked: makeCompressedAsset(JSON.stringify({
            ...sharedMeta,
            locked: true,
            skillMarkdown: '',
            configs: {
              antigravity: { label: 'Antigravity', fileHint: 'mcp_config.json', json: lockedStub },
              claude: { label: 'Claude Desktop / Code', fileHint: 'claude_desktop_config.json or .mcp.json', json: lockedStub },
              cursor: { label: 'Cursor', fileHint: '.cursor/mcp.json', json: lockedStub },
              codex: { label: 'Codex (TOML)', fileHint: '~/.codex/config.toml', json: lockedStub }
            }
          }))
        };
      }

      const targetAsset = license ? mcpInfoCache.unlocked : mcpInfoCache.locked;
      // When deployed on a public URL (or non-localhost host), serve universal remote Streamable HTTP MCP config
      if (license) {
        const origin = resolveOrigin(req, config);
        const isLocalOrigin = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(origin);
        if (!isLocalOrigin || config.publicUrl) {
          const remoteBase = config.publicUrl || origin;
          const remoteMcpUrl = `${remoteBase}/api/mcp`;
          const displayBearerKey = license.isOwner ? '<YOUR_OWNER_OR_LICENSE_KEY>' : license.licenseKey;
          const remoteConfig = {
            mcpServers: {
              'framevault-ui': {
                url: remoteMcpUrl,
                headers: {
                  Authorization: `Bearer ${displayBearerKey}`
                }
              }
            }
          };
          const claudeRemoteConfig = {
            mcpServers: {
              'framevault-ui': {
                type: 'http',
                url: remoteMcpUrl,
                headers: {
                  Authorization: `Bearer ${displayBearerKey}`
                }
              }
            }
          };
          const antigravityRemoteConfig = {
            mcpServers: {
              'framevault-ui': {
                serverUrl: remoteMcpUrl,
                headers: {
                  Authorization: `Bearer ${displayBearerKey}`
                }
              }
            }
          };
          const codexToml = [
            `[mcp_servers.framevault-ui]`,
            `url = "${remoteMcpUrl}"`,
            `startup_timeout_sec = 60`,
            `tool_timeout_sec = 60`,
            ``,
            `[mcp_servers.framevault-ui.http_headers]`,
            `Authorization = "Bearer ${displayBearerKey}"`
          ].join('\n');
          const parsedUnlocked = JSON.parse(mcpInfoCache.unlocked.raw.toString('utf8'));
          const remotePayload = {
            ...parsedUnlocked,
            remoteMcpUrl,
            transport: 'streamable-http',
            configs: {
              antigravity: {
                label: 'Antigravity',
                fileHint: 'mcp_config.json',
                json: JSON.stringify(antigravityRemoteConfig, null, 2)
              },
              claude: {
                label: 'Claude Desktop / Code',
                fileHint: 'claude_desktop_config.json or .mcp.json',
                json: JSON.stringify(claudeRemoteConfig, null, 2)
              },
              cursor: {
                label: 'Cursor',
                fileHint: '.cursor/mcp.json',
                json: JSON.stringify(remoteConfig, null, 2)
              },
              codex: {
                label: 'Codex (TOML)',
                fileHint: '~/.codex/config.toml',
                json: codexToml
              }
            }
          };
          return sendJson(req, res, config, 200, remotePayload, {
            'Cache-Control': 'private, no-store'
          });
        }
      }

      return sendCompressedAsset(req, res, config, targetAsset, 'application/json; charset=utf-8', {
        'Cache-Control': 'private, no-store'
      });
    }

    // 13. Universal Remote Streamable HTTP MCP Endpoint (/api/mcp — Lovable, Codex, Cursor, Claude, Antigravity)
    if (safeUrl === '/api/mcp' || safeUrl === '/api/mcp/') {
      const incomingSessionId = String(req.headers['mcp-session-id'] || '').trim();
      const mcpCorsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, X-API-Key, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version',
        'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version',
        'Cache-Control': 'no-store'
      };

      if (req.method === 'OPTIONS') {
        res.writeHead(204, applySecurityHeaders(req, res, config, mcpCorsHeaders));
        return res.end();
      }

      // Per MCP Streamable HTTP spec: stateless servers without SSE server-push return 405 on GET
      if (req.method === 'GET') {
        console.log(`[mcp] GET ${safeUrl} -> 405`);
        res.writeHead(405, applySecurityHeaders(req, res, config, {
          ...mcpCorsHeaders,
          Allow: 'POST, DELETE, OPTIONS'
        }));
        return res.end();
      }

      // Clean session close for clients that send DELETE on shutdown
      if (req.method === 'DELETE') {
        console.log(`[mcp] DELETE ${safeUrl} -> 204`);
        res.writeHead(204, applySecurityHeaders(req, res, config, mcpCorsHeaders));
        return res.end();
      }

      if (req.method !== 'POST') {
        res.writeHead(405, applySecurityHeaders(req, res, config, {
          ...mcpCorsHeaders,
          Allow: 'POST, DELETE, OPTIONS'
        }));
        return res.end();
      }

      if (!enforceRateLimit(req, res, 'remote-mcp', 120, 60_000)) return;

      let license = verifyLicenseFromRequest(req, db);
      if (!license) {
        // Support Bearer <key>, double-prefixed Bearer Bearer <key>, raw Authorization <key>, X-API-Key, or ?token=
        const candidates = [];
        const authHeader = String(req.headers.authorization || '').trim();
        if (authHeader) {
          const stripped = authHeader.replace(/^(?:Bearer\s+)+/i, '').trim();
          if (stripped) candidates.push(stripped);
        }
        const apiKeyHeader = String(req.headers['x-api-key'] || '').trim();
        if (apiKeyHeader) candidates.push(apiKeyHeader);
        const queryToken = String(fullUrl.searchParams.get('token') || fullUrl.searchParams.get('api_key') || '').trim();
        if (queryToken) candidates.push(queryToken);

        for (const rawKey of candidates) {
          license = db.findActiveLicenseByKey(rawKey) || db.findActiveLicenseByKey(rawKey.toUpperCase());
          if (license) break;
        }
      }
      if (!license) {
        console.log(`[mcp] POST ${safeUrl} -> 401 (unauthenticated)`);
        return sendJson(req, res, config, 401, {
          jsonrpc: '2.0',
          id: null,
          error: {
            code: -32001,
            message: `Unauthorized — valid FrameVault All-Access license key (${config.licensePriceDisplay}) required in Authorization: Bearer <LICENSE_KEY>.`
          }
        }, mcpCorsHeaders);
      }

      let body;
      try {
        body = await readJsonBody(req, 512 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, {
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: err.message || 'Parse error' }
        }, mcpCorsHeaders);
      }

      const responseHeaders = { ...mcpCorsHeaders };
      const sessionId = incomingSessionId || crypto.randomUUID();

      const mcpPublicBase = (config.publicUrl || resolveOrigin(req, config)).replace(/\/+$/, '');
      const mcpCtx = {
        catalog,
        rootDir,
        publicBaseUrl: mcpPublicBase,
        getFramerModuleUrl: (compId) => db.getFramerModuleUrl(compId)
      };

      // Support JSON-RPC 2.0 batch requests as well as single messages
      if (Array.isArray(body)) {
        const responses = [];
        for (const item of body) {
          if (item && item.method === 'initialize') {
            responseHeaders['Mcp-Session-Id'] = sessionId;
          }
          const resItem = handleMcpJsonRpc(item, mcpCtx);
          if (resItem.payload !== null) responses.push(resItem.payload);
        }
        console.log(`[mcp] POST ${safeUrl} batch(${body.length}) -> ${responses.length ? 200 : 202}`);
        if (responses.length === 0) {
          res.writeHead(202, applySecurityHeaders(req, res, config, responseHeaders));
          return res.end();
        }
        return sendJson(req, res, config, 200, responses, responseHeaders);
      }

      if (body && body.method === 'initialize') {
        responseHeaders['Mcp-Session-Id'] = sessionId;
      }
      const result = handleMcpJsonRpc(body, mcpCtx);
      console.log(`[mcp] POST ${safeUrl} method=${body?.method || 'unknown'} -> ${result.status}`);
      if (result.status === 202 || result.payload === null) {
        res.writeHead(202, applySecurityHeaders(req, res, config, responseHeaders));
        return res.end();
      }
      return sendJson(req, res, config, result.status, result.payload, responseHeaders);
    }

    // 14. Official FrameVault Figma Plugin API (/api/figma-plugin/* — CORS enabled for Figma plugin iframe)
    if (safeUrl.startsWith('/api/figma-plugin/')) {
      const figmaCorsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Cache-Control': 'no-store'
      };

      if (req.method === 'OPTIONS') {
        res.writeHead(204, applySecurityHeaders(req, res, config, figmaCorsHeaders));
        return res.end();
      }

      // Authenticate via Bearer license key (OK-PRO-... or OWNER_LICENSE_KEY) or cookie
      let license = verifyLicenseFromRequest(req, db);
      if (!license) {
        const authHeader = String(req.headers.authorization || '').trim();
        const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
        if (bearerMatch) {
          const rawKey = bearerMatch[1].trim();
          license = db.findActiveLicenseByKey(rawKey) || db.findActiveLicenseByKey(rawKey.toUpperCase());
        }
      }

      if (!license) {
        return sendJson(
          req,
          res,
          config,
          401,
          {
            error: `Valid FrameVault All-Access license key (${config.licensePriceDisplay}) required. Sign in with your OK-PRO-... license key.`
          },
          figmaCorsHeaders
        );
      }

      const publicBase = (config.publicUrl || resolveOrigin(req, config)).replace(/\/$/, '');
      const mcpUrl = `${publicBase}/api/mcp`;

      // 14A. Verify license key & return plugin metadata
      if (safeUrl === '/api/figma-plugin/verify' && req.method === 'GET') {
        return sendJson(
          req,
          res,
          config,
          200,
          {
            unlocked: true,
            email: license.email,
            licenseKey: license.isOwner ? (license.displayKey || 'OWNER-ACCESS') : license.licenseKey,
            totalComponents: catalog.components.length,
            mcpUrl
          },
          figmaCorsHeaders
        );
      }

      // 14B. Return full searchable catalog for Figma plugin
      if (safeUrl === '/api/figma-plugin/catalog' && req.method === 'GET') {
        const sectionsMap = new Map();
        const items = catalog.components.map(c => {
          sectionsMap.set(c.section, (sectionsMap.get(c.section) || 0) + 1);
          return {
            id: c.id,
            name: c.name,
            section: c.section,
            category: c.category,
            title: c.title,
            description: c.description,
            tech: c.tech,
            tags: c.tags || [],
            aspectRatio: c.aspectRatio || '16 / 10'
          };
        });
        const sections = Array.from(sectionsMap.entries()).map(([name, count]) => ({ name, count }));
        return sendJson(
          req,
          res,
          config,
          200,
          {
            totalComponents: items.length,
            mcpUrl,
            sections,
            components: items
          },
          figmaCorsHeaders
        );
      }

      // 14C. Return live-renderable preview HTML bundle (with WebGL preserveDrawingBuffer + absolute asset base)
      if (safeUrl.startsWith('/api/figma-plugin/preview/') && req.method === 'GET') {
        const compId = safeUrl.slice('/api/figma-plugin/preview/'.length);
        const comp = catalog.byId.get(compId);
        if (!comp) {
          return sendJson(req, res, config, 404, { error: 'Component not found' }, figmaCorsHeaders);
        }
        let previewHtml = compileComponentHtml(comp, null, { forIframe: true, captureWebGL: true });
        // Rewrite relative base URL so carousel images load over HTTPS inside Figma plugin srcdoc iframe
        const htmlDirRel = path.posix.dirname(String(comp.htmlPath || '').replace(/\\/g, '/'));
        const encodedDir = htmlDirRel
          .split('/')
          .filter(Boolean)
          .map(seg => encodeURIComponent(seg))
          .join('/');
        const baseHref = `${publicBase}/${encodedDir}/`;
        if (/<head[^>]*>/i.test(previewHtml)) {
          previewHtml = previewHtml.replace(/<head([^>]*)>/i, `<head$1><base href="${baseHref}">`);
        } else {
          previewHtml = `<base href="${baseHref}">` + previewHtml;
        }
        return sendJson(
          req,
          res,
          config,
          200,
          {
            id: comp.id,
            name: comp.name,
            section: comp.section,
            category: comp.category,
            title: comp.title,
            description: comp.description,
            tech: comp.tech,
            mcpUrl,
            previewHtml
          },
          figmaCorsHeaders
        );
      }

      // 14D. Return clean TSX or HTML code directly inside Figma plugin
      if (safeUrl.startsWith('/api/figma-plugin/code/') && req.method === 'GET') {
        const compId = safeUrl.slice('/api/figma-plugin/code/'.length);
        const comp = catalog.byId.get(compId);
        if (!comp) {
          return sendJson(req, res, config, 404, { error: 'Component not found' }, figmaCorsHeaders);
        }
        const format = String(fullUrl.searchParams.get('format') || 'tsx').toLowerCase() === 'html' ? 'html' : 'tsx';
        const html = compileComponentHtml(comp, null, { forIframe: false });
        if (format === 'tsx') {
          const reactOut = convertHtmlToReactTsx(html, {
            section: comp.section,
            name: comp.name,
            id: comp.id
          });
          return sendJson(
            req,
            res,
            config,
            200,
            {
              id: comp.id,
              format: 'tsx',
              componentName: reactOut.componentName,
              filename: reactOut.filename,
              code: reactOut.tsx
            },
            figmaCorsHeaders
          );
        }
        return sendJson(
          req,
          res,
          config,
          200,
          {
            id: comp.id,
            format: 'html',
            filename: `${comp.section}-${comp.name.replace(/\s+/g, '-')}.html`,
            code: html
          },
          figmaCorsHeaders
        );
      }

      return sendJson(req, res, config, 404, { error: 'Unknown Figma plugin endpoint' }, figmaCorsHeaders);
    }

    // 14B-Framer. Official FrameVault Framer Plugin API (/api/framer-plugin/* — CORS enabled for Framer plugin iframe)
    if (safeUrl.startsWith('/api/framer-plugin/')) {
      const framerCorsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, X-Owner-Key, Content-Type',
        'Cache-Control': 'no-store'
      };

      if (req.method === 'OPTIONS') {
        res.writeHead(204, applySecurityHeaders(req, res, config, framerCorsHeaders));
        return res.end();
      }

      let license = verifyLicenseFromRequest(req, db);
      if (!license) {
        const authHeader = String(req.headers.authorization || '').trim();
        const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
        if (bearerMatch) {
          const rawKey = bearerMatch[1].trim();
          license = db.findActiveLicenseByKey(rawKey) || db.findActiveLicenseByKey(rawKey.toUpperCase());
        }
      }

      if (!license) {
        return sendJson(
          req,
          res,
          config,
          401,
          {
            error: `Valid FrameVault All-Access license key (${config.licensePriceDisplay}) required. Sign in with your OK-PRO-... license key.`
          },
          framerCorsHeaders
        );
      }

      const publicBase = (config.publicUrl || resolveOrigin(req, config)).replace(/\/$/, '');
      const mcpUrl = `${publicBase}/api/mcp`;
      const moduleMap = db.getFramerModuleMap();

      if (safeUrl === '/api/framer-plugin/verify' && req.method === 'GET') {
        return sendJson(
          req,
          res,
          config,
          200,
          {
            unlocked: true,
            isOwner: Boolean(license.isOwner),
            email: license.email,
            licenseKey: license.isOwner ? (license.displayKey || 'OWNER-ACCESS') : license.licenseKey,
            totalComponents: catalog.components.length,
            syncedModulesCount: Object.keys(moduleMap).length,
            mcpUrl
          },
          framerCorsHeaders
        );
      }

      if (safeUrl === '/api/framer-plugin/catalog' && req.method === 'GET') {
        const sectionsMap = new Map();
        const items = catalog.components.map(c => {
          sectionsMap.set(c.section, (sectionsMap.get(c.section) || 0) + 1);
          const intrinsic = getFramerIntrinsicSize(c.section);
          const modUrl = moduleMap[c.id] || null;
          return {
            id: c.id,
            name: c.name,
            section: c.section,
            title: c.displayTitle || c.rawTitle || c.name,
            engine: c.engine || 'WEBGL 3D',
            defaultBgColor: c.defaultBgColor || '#000000',
            hasImages: Boolean(c.hasImages),
            intrinsicWidth: intrinsic.width,
            intrinsicHeight: intrinsic.height,
            moduleUrl: modUrl,
            hasModuleUrl: Boolean(modUrl)
          };
        });
        const sections = Array.from(sectionsMap.entries()).map(([name, count]) => ({ name, count }));
        return sendJson(
          req,
          res,
          config,
          200,
          {
            totalComponents: items.length,
            syncedModulesCount: Object.keys(moduleMap).length,
            isOwner: Boolean(license.isOwner),
            mcpUrl,
            sections,
            components: items
          },
          framerCorsHeaders
        );
      }

      if (safeUrl.startsWith('/api/framer-plugin/preview/') && req.method === 'GET') {
        const compId = decodeURIComponent(safeUrl.slice('/api/framer-plugin/preview/'.length));
        const comp = catalog.byId.get(compId);
        if (!comp) {
          return sendJson(req, res, config, 404, { error: 'Component not found' }, framerCorsHeaders);
        }
        let previewHtml = compileComponentHtml(comp, null, { forIframe: true });
        const htmlDirRel = path.posix.dirname(String(comp.htmlPath || '').replace(/\\/g, '/'));
        const encodedDir = htmlDirRel
          .split('/')
          .filter(Boolean)
          .map(seg => encodeURIComponent(seg))
          .join('/');
        const baseHref = `${publicBase}/${encodedDir}/`;
        if (/<base\b[^>]*>/i.test(previewHtml)) {
          previewHtml = previewHtml.replace(/<base\b[^>]*>/i, `<base href="${baseHref}">`);
        } else if (/<head[^>]*>/i.test(previewHtml)) {
          previewHtml = previewHtml.replace(/<head([^>]*)>/i, `<head$1><base href="${baseHref}">`);
        } else {
          previewHtml = `<base href="${baseHref}">` + previewHtml;
        }
        return sendJson(
          req,
          res,
          config,
          200,
          {
            id: comp.id,
            name: comp.name,
            section: comp.section,
            title: comp.displayTitle || comp.name,
            previewHtml
          },
          framerCorsHeaders
        );
      }

      if (safeUrl.startsWith('/api/framer-plugin/code/') && req.method === 'GET') {
        const compId = decodeURIComponent(safeUrl.slice('/api/framer-plugin/code/'.length));
        const comp = catalog.byId.get(compId);
        if (!comp) {
          return sendJson(req, res, config, 404, { error: 'Component not found' }, framerCorsHeaders);
        }
        const html = compileComponentHtml(comp, null, { forIframe: false });
        const framerOut = convertHtmlToFramerTsx(html, {
          section: comp.section,
          name: comp.name,
          id: comp.id,
          folderPath: comp.folderPath,
          defaultBgColor: comp.defaultBgColor,
          publicBaseUrl: publicBase
        });
        return sendJson(
          req,
          res,
          config,
          200,
          {
            id: comp.id,
            format: 'framer',
            componentName: framerOut.componentName,
            filename: framerOut.filename,
            code: framerOut.tsx,
            tsx: framerOut.tsx,
            intrinsicWidth: framerOut.intrinsicWidth,
            intrinsicHeight: framerOut.intrinsicHeight,
            moduleUrl: moduleMap[comp.id] || null
          },
          framerCorsHeaders
        );
      }

      if (safeUrl === '/api/framer-plugin/sync-modules' && req.method === 'POST') {
        if (!license.isOwner) {
          return sendJson(
            req,
            res,
            config,
            403,
            { error: 'Owner license key (OWNER_LICENSE_KEY) required to publish global Framer module URLs.' },
            framerCorsHeaders
          );
        }
        let body;
        try {
          body = await readJsonBody(req, 2 * 1024 * 1024);
        } catch (err) {
          return sendJson(req, res, config, err.statusCode || 400, { error: err.message }, framerCorsHeaders);
        }
        const rawModules = body && typeof body.modules === 'object' ? body.modules : {};
        const filtered = {};
        for (const [k, v] of Object.entries(rawModules)) {
          if (catalog.byId.has(k)) {
            filtered[k] = v;
          }
        }
        const saved = db.saveFramerModuleUrls(filtered, { replace: Boolean(body.replace) });
        return sendJson(
          req,
          res,
          config,
          200,
          {
            ok: true,
            savedCount: saved.savedCount,
            totalSynced: saved.totalCount,
            invalidIds: saved.invalidIds,
            framerSyncedIds: Object.keys(saved.modules)
          },
          framerCorsHeaders
        );
      }

      return sendJson(req, res, config, 404, { error: 'Unknown Framer plugin endpoint' }, framerCorsHeaders);
    }

    // Hosted FrameVault Framer Plugin bundle (/framer-plugin/* — trusted HTTPS URL for Framer dev/plugin loader)
    if (safeUrl === '/framer-plugin' || safeUrl.startsWith('/framer-plugin/')) {
      if (safeUrl === '/framer-plugin') {
        res.writeHead(302, { Location: '/framer-plugin/' });
        return res.end();
      }
      const pluginCorsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Private-Network': 'true',
        'Content-Security-Policy': "frame-ancestors 'self' https://framer.com https://*.framer.com https://*.framercanvas.com",
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-cache'
      };
      if (req.method === 'OPTIONS') {
        res.writeHead(204, pluginCorsHeaders);
        return res.end();
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, pluginCorsHeaders);
        return res.end('Method not allowed');
      }
      const pluginDistDir = path.resolve(rootDir, 'framer-plugin', 'dist');
      const relAsset = safeUrl.slice('/framer-plugin/'.length) || 'index.html';
      const targetPath = path.resolve(pluginDistDir, relAsset);
      if (
        (targetPath !== pluginDistDir && !targetPath.startsWith(pluginDistDir + path.sep)) ||
        !fs.existsSync(targetPath) ||
        !fs.statSync(targetPath).isFile()
      ) {
        res.writeHead(404, pluginCorsHeaders);
        return res.end('Not found');
      }
      const ext = path.extname(targetPath).toLowerCase();
      const ctype = MIME_TYPES[ext] || 'application/octet-stream';
      const buf = fs.readFileSync(targetPath);
      res.writeHead(200, {
        ...pluginCorsHeaders,
        'Content-Type': ctype,
        'Content-Length': buf.length
      });
      return res.end(req.method === 'HEAD' ? undefined : buf);
    }

    // Owner-only Framer Canvas Module URL Registry Admin Endpoint (GET / POST /api/admin/framer-modules)
    if (safeUrl === '/api/admin/framer-modules' && (req.method === 'GET' || req.method === 'POST')) {
      const cookieLicense = verifyLicenseFromRequest(req, db);
      const isOwner = Boolean((cookieLicense && cookieLicense.isOwner) || isOwnerRequest(req, fullUrl));
      if (!isOwner) {
        return sendJson(req, res, config, 401, { error: 'Owner access required.' }, { 'Cache-Control': 'no-store' });
      }
      if (req.method === 'GET') {
        const modules = db.getFramerModuleMap();
        return sendJson(
          req,
          res,
          config,
          200,
          {
            totalComponents: catalog.components.length,
            syncedCount: Object.keys(modules).length,
            modules
          },
          { 'Cache-Control': 'no-store' }
        );
      }
      let body;
      try {
        body = await readJsonBody(req, 2 * 1024 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }
      const rawModules = body && typeof body.modules === 'object'
        ? body.modules
        : (body && body.id !== undefined ? { [String(body.id)]: body.moduleUrl ?? '' } : {});
      const filtered = {};
      for (const [k, v] of Object.entries(rawModules)) {
        if (catalog.byId.has(k)) {
          filtered[k] = v;
        }
      }
      const saved = db.saveFramerModuleUrls(filtered, { replace: Boolean(body.replace) });
      return sendJson(
        req,
        res,
        config,
        200,
        {
          ok: true,
          savedCount: saved.savedCount,
          totalSynced: saved.totalCount,
          invalidIds: saved.invalidIds,
          framerSyncedIds: Object.keys(saved.modules)
        },
        { 'Cache-Control': 'no-store' }
      );
    }

    // First-party privacy-friendly analytics ingestion (POST /api/analytics/event)
    if (safeUrl === '/api/analytics/event' && req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'analytics-event', 120, 15 * 60_000)) return;
      const ua = String(req.headers['user-agent'] || '');
      if (/(bot|crawler|spider|slurp|headless|lighthouse|pingdom|uptimerobot|curl\/|wget\/|python-requests)/i.test(ua)) {
        res.writeHead(204, applySecurityHeaders(req, res, config, { 'Cache-Control': 'no-store' }));
        return res.end();
      }
      let body = {};
      try {
        body = await readJsonBody(req, 4096);
      } catch (_) {
        res.writeHead(204, applySecurityHeaders(req, res, config, { 'Cache-Control': 'no-store' }));
        return res.end();
      }

      const ALLOWED_EVENTS = new Set(['pageview', 'component_view', 'canvas_open', 'checkout_open', 'search']);
      const eventType = ALLOWED_EVENTS.has(body.type) ? body.type : 'pageview';
      const reqPath = String(body.path || '/').slice(0, 200);
      const target = body.target ? String(body.target).slice(0, 120) : null;

      let referrer = 'direct';
      const rawRef = String(body.referrer || req.headers.referer || '').trim();
      if (rawRef) {
        try {
          const refHost = new URL(rawRef).hostname.toLowerCase().replace(/^www\./, '');
          const reqHost = String(req.headers.host || '').split(':')[0].toLowerCase().replace(/^www\./, '');
          if (refHost && refHost !== reqHost && refHost !== 'localhost' && refHost !== '127.0.0.1') {
            referrer = refHost;
          }
        } catch (_) {
          // Ignore malformed referrer
        }
      }

      const device = /ipad|tablet/i.test(ua)
        ? 'tablet'
        : (/mobile|iphone|android/i.test(ua) ? 'mobile' : 'desktop');

      const ip = getClientIp(req, config.trustProxy);
      const utcDay = new Date().toISOString().slice(0, 10);
      const visitorHash = crypto
        .createHmac('sha256', db.signingSecret)
        .update(`${ip}|${ua}|${utcDay}`)
        .digest('hex')
        .slice(0, 32);

      db.recordAnalyticsEvent({
        eventType,
        path: reqPath,
        target,
        referrer,
        visitorHash,
        device
      });

      res.writeHead(204, applySecurityHeaders(req, res, config, { 'Cache-Control': 'no-store' }));
      return res.end();
    }

    // Owner-only first-party analytics summary (GET /api/admin/analytics?days=30)
    if (safeUrl === '/api/admin/analytics' && req.method === 'GET') {
      const providedKey = String(
        req.headers['x-owner-key'] ||
        (String(req.headers.authorization || '').startsWith('Bearer ')
          ? String(req.headers.authorization).slice(7)
          : '') ||
        fullUrl.searchParams.get('key') ||
        ''
      ).trim();

      const ownerLicense = verifyLicenseFromRequest(req, db);
      const isOwnerCookie = Boolean(ownerLicense && ownerLicense.isOwner);
      const configuredOwnerKey = config.ownerLicenseKey;
      let isOwnerKeyMatch = false;
      if (configuredOwnerKey && providedKey) {
        const a = Buffer.from(providedKey, 'utf8');
        const b = Buffer.from(configuredOwnerKey, 'utf8');
        isOwnerKeyMatch = a.length === b.length && crypto.timingSafeEqual(a, b);
      }
      const allowLocalDev = !config.isProd && !configuredOwnerKey;

      if (!isOwnerCookie && !isOwnerKeyMatch && !allowLocalDev) {
        return sendJson(req, res, config, 401, {
          error: 'Owner access required. Provide OWNER_LICENSE_KEY via x-owner-key header or unlock as owner.'
        }, { 'Cache-Control': 'no-store' });
      }

      const days = Number(fullUrl.searchParams.get('days') || 30);
      const summary = db.getAnalyticsSummary(days);
      return sendJson(req, res, config, 200, summary, { 'Cache-Control': 'no-store' });
    }

    // Helper for owner-only admin routes
    function isOwnerRequest(req, fullUrl) {
      const providedKey = String(
        req.headers['x-owner-key'] ||
        (String(req.headers.authorization || '').startsWith('Bearer ')
          ? String(req.headers.authorization).slice(7)
          : '') ||
        fullUrl.searchParams.get('key') ||
        ''
      ).trim();
      const ownerLicense = verifyLicenseFromRequest(req, db);
      const isOwnerCookie = Boolean(ownerLicense && ownerLicense.isOwner);
      const configuredOwnerKey = config.ownerLicenseKey;
      let isOwnerKeyMatch = false;
      if (configuredOwnerKey && providedKey) {
        const a = Buffer.from(providedKey, 'utf8');
        const b = Buffer.from(configuredOwnerKey, 'utf8');
        isOwnerKeyMatch = a.length === b.length && crypto.timingSafeEqual(a, b);
      }
      const allowLocalDev = !config.isProd && !configuredOwnerKey;
      return isOwnerCookie || isOwnerKeyMatch || allowLocalDev;
    }

    // 15. Affiliate Program APIs (/api/affiliate/*)
    if (safeUrl === '/api/affiliate/me' && req.method === 'GET') {
      const sessionUser = verifySessionFromRequest(req, db);
      const origin = resolveOrigin(req, config);
      const commissionCentsPerSale = Math.round(config.licensePriceCents * AFFILIATE_COMMISSION_RATE);

      if (!sessionUser) {
        return sendJson(req, res, config, 200, {
          authenticated: false,
          googleAuthConfigured: config.googleAuthConfigured,
          origin,
          commissionRate: AFFILIATE_COMMISSION_RATE,
          priceCents: config.licensePriceCents,
          currency: config.licenseCurrency,
          price: config.licensePriceDisplay,
          commissionCentsPerSale
        }, { 'Cache-Control': 'no-store' });
      }

      const dashboard = db.getAffiliateDashboard(sessionUser.id);
      const linksWithUrl = dashboard.links.map(link => ({
        ...link,
        url: `${origin}/ref/${encodeURIComponent(link.code)}`
      }));

      return sendJson(req, res, config, 200, {
        authenticated: true,
        googleAuthConfigured: config.googleAuthConfigured,
        user: toPublicUser(sessionUser),
        origin,
        commissionRate: dashboard.commissionRate,
        priceCents: config.licensePriceCents,
        currency: config.licenseCurrency,
        price: config.licensePriceDisplay,
        commissionCentsPerSale,
        stats: dashboard.stats,
        links: linksWithUrl,
        referrals: dashboard.referrals,
        payoutProfile: dashboard.payoutProfile
      }, { 'Cache-Control': 'no-store' });
    }

    if (safeUrl === '/api/affiliate/links' && req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'affiliate-create-link', 30, 15 * 60_000)) return;
      const sessionUser = verifySessionFromRequest(req, db);
      if (!sessionUser) {
        return sendJson(req, res, config, 401, {
          error: 'Please sign in to generate a referral link.',
          authRequired: true
        }, { 'Cache-Control': 'no-store' });
      }

      let body = {};
      try {
        body = await readJsonBody(req, 16 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      try {
        const link = db.createAffiliateLink({
          userId: sessionUser.id,
          email: sessionUser.email,
          label: String(body.label || '').trim()
        });
        const origin = resolveOrigin(req, config);
        return sendJson(req, res, config, 201, {
          link: {
            ...link,
            conversions: 0,
            earnedCents: 0,
            url: `${origin}/ref/${encodeURIComponent(link.code)}`
          }
        }, { 'Cache-Control': 'no-store' });
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, {
          error: err.message || 'Unable to generate referral link.'
        }, { 'Cache-Control': 'no-store' });
      }
    }

    if (safeUrl.startsWith('/api/affiliate/links/') && req.method === 'DELETE') {
      if (!enforceRateLimit(req, res, 'affiliate-delete-link', 40, 15 * 60_000)) return;
      const sessionUser = verifySessionFromRequest(req, db);
      if (!sessionUser) {
        return sendJson(req, res, config, 401, {
          error: 'Please sign in to manage referral links.',
          authRequired: true
        }, { 'Cache-Control': 'no-store' });
      }

      const code = safeUrl.slice('/api/affiliate/links/'.length).trim();
      if (!code || code.includes('/')) {
        return sendJson(req, res, config, 400, { error: 'Invalid referral link code.' });
      }

      const removed = db.deactivateAffiliateLink(sessionUser.id, code);
      if (!removed) {
        return sendJson(req, res, config, 404, { error: 'Referral link not found.' });
      }
      return sendJson(req, res, config, 200, { deleted: true, code }, { 'Cache-Control': 'no-store' });
    }

    if (safeUrl === '/api/affiliate/payout-profile' && req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'affiliate-payout-profile', 20, 15 * 60_000)) return;
      const sessionUser = verifySessionFromRequest(req, db);
      if (!sessionUser) {
        return sendJson(req, res, config, 401, {
          error: 'Please sign in to save payout preferences.',
          authRequired: true
        }, { 'Cache-Control': 'no-store' });
      }

      let body = {};
      try {
        body = await readJsonBody(req, 16 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }

      const payoutMethod = String(body.payoutMethod || '').trim();
      const payoutDetails = String(body.payoutDetails || '').trim();
      if (payoutDetails.length > 180) {
        return sendJson(req, res, config, 400, { error: 'Payout details must be 180 characters or fewer.' });
      }

      const payoutProfile = db.saveAffiliatePayoutProfile(sessionUser.id, {
        payoutMethod,
        payoutDetails
      });
      return sendJson(req, res, config, 200, { saved: true, payoutProfile }, { 'Cache-Control': 'no-store' });
    }

    // Owner-only Affiliate Overview & Payout Settlement
    if (safeUrl === '/api/admin/affiliates' && req.method === 'GET') {
      if (!isOwnerRequest(req, fullUrl)) {
        return sendJson(req, res, config, 401, {
          error: 'Owner access required.'
        }, { 'Cache-Control': 'no-store' });
      }
      return sendJson(req, res, config, 200, db.getAdminAffiliateOverview(), { 'Cache-Control': 'no-store' });
    }

    if (safeUrl === '/api/admin/affiliates/mark-paid' && req.method === 'POST') {
      if (!isOwnerRequest(req, fullUrl)) {
        return sendJson(req, res, config, 401, {
          error: 'Owner access required.'
        }, { 'Cache-Control': 'no-store' });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 16 * 1024);
      } catch (err) {
        return sendJson(req, res, config, err.statusCode || 400, { error: err.message });
      }
      const referralId = String(body.referralId || '').trim();
      if (!referralId) {
        return sendJson(req, res, config, 400, { error: 'referralId is required.' });
      }
      const updated = db.markAffiliateReferralPaid(referralId);
      if (!updated) {
        return sendJson(req, res, config, 404, { error: 'Pending referral not found.' });
      }
      return sendJson(req, res, config, 200, { paid: true, referral: updated }, { 'Cache-Control': 'no-store' });
    }

    return sendJson(req, res, config, 404, { error: 'Unknown API endpoint' });
  }

  const server = http.createServer(async (req, res) => {
    try {
      let fullUrl;
      let safeUrl;
      try {
        fullUrl = new URL(req.url, `http://localhost:${config.port}`);
        safeUrl = decodeURIComponent(fullUrl.pathname);
      } catch (_) {
        return sendJson(req, res, config, 400, { error: 'Malformed request URL' });
      }

      if (safeUrl.startsWith('/api/')) {
        await handleApi(req, res, safeUrl, fullUrl);
        return;
      }

      // Shadcn-compatible CLI Component Registry (/r/index.json, /r/:token/:slug.json, /r/:slug.json)
      if (safeUrl.startsWith('/r/')) {
        const registryCorsHeaders = {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type'
        };
        if (req.method === 'OPTIONS') {
          res.writeHead(204, applySecurityHeaders(req, res, config, registryCorsHeaders));
          return res.end();
        }
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405, applySecurityHeaders(req, res, config, { Allow: 'GET, HEAD, OPTIONS', ...registryCorsHeaders }));
          return res.end('Method Not Allowed');
        }

        const publicBase = (config.publicUrl || resolveOrigin(req, config)).replace(/\/+$/, '');
        if (safeUrl === '/r/index.json' || safeUrl === '/r/registry.json') {
          const items = catalog.components.map(comp => ({
            name: getComponentCliSlug(comp),
            type: 'registry:component',
            title: comp.displayTitle || comp.rawTitle || comp.name,
            description: `FrameVault ${comp.engine || 'WEBGL 3D'} component from the ${comp.section} collection.`,
            meta: {
              id: comp.id,
              section: comp.section,
              engine: comp.engine || 'WEBGL 3D'
            }
          }));
          return sendJson(
            req,
            res,
            config,
            200,
            {
              $schema: 'https://ui.shadcn.com/schema/registry.json',
              name: 'framevault',
              homepage: publicBase,
              items
            },
            { ...registryCorsHeaders, 'Cache-Control': 'public, max-age=300' }
          );
        }

        const parts = safeUrl.slice('/r/'.length).split('/').filter(Boolean);
        let comp = null;
        let customParams = null;

        if (parts.length === 2 && parts[1].endsWith('.json')) {
          const [token, rawSlugFile] = parts;
          const slug = rawSlugFile.slice(0, -'.json'.length);
          const entry = cliTokenStore.get(token);
          if (!entry || (entry.slug !== slug && entry.compId !== slug)) {
            return sendJson(
              req,
              res,
              config,
              401,
              { error: 'CLI install link expired or invalid. Generate a fresh CLI command from FrameVault Studio.' },
              { ...registryCorsHeaders, 'Cache-Control': 'no-store' }
            );
          }
          comp = catalog.byId.get(entry.compId) || cliSlugIndex.get(slug);
          customParams = entry.controlParameterSet || null;
        } else if (parts.length === 1 && parts[0].endsWith('.json')) {
          const slug = parts[0].slice(0, -'.json'.length);
          let license = verifyLicenseFromRequest(req, db);
          if (!license) {
            const authHeader = String(req.headers.authorization || '').trim();
            const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
            const rawKey = (bearerMatch ? bearerMatch[1] : fullUrl.searchParams.get('key') || '').trim();
            if (rawKey) {
              license = db.findActiveLicenseByKey(rawKey) || db.findActiveLicenseByKey(rawKey.toUpperCase());
            }
          }
          if (!license) {
            return sendJson(
              req,
              res,
              config,
              401,
              {
                error: `FrameVault CLI registry requires a valid install token or Complete License key (${config.licensePriceDisplay}). Open any component in FrameVault Studio -> CLI to copy an install command.`
              },
              { ...registryCorsHeaders, 'Cache-Control': 'no-store' }
            );
          }
          comp = cliSlugIndex.get(slug) || catalog.byId.get(slug);
        } else {
          return sendJson(req, res, config, 404, { error: 'Registry item not found' }, registryCorsHeaders);
        }

        if (!comp) {
          return sendJson(req, res, config, 404, { error: 'Component not found in registry' }, registryCorsHeaders);
        }

        const html = compileComponentHtml(comp, customParams, { forIframe: false });
        const reactOut = convertHtmlToReactTsx(html, { section: comp.section, name: comp.name, id: comp.id });
        const registryItem = buildShadcnRegistryItem(comp, reactOut);
        return sendJson(
          req,
          res,
          config,
          200,
          registryItem,
          { ...registryCorsHeaders, 'Cache-Control': 'private, no-store' }
        );
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, applySecurityHeaders(req, res, config, { Allow: 'GET, HEAD' }));
        return res.end('Method Not Allowed');
      }

      // Affiliate Referral Redirect (/ref/:code -> sets 30-day signed cookie + tracks click + redirects to /)
      if (safeUrl.startsWith('/ref/') && (req.method === 'GET' || req.method === 'HEAD')) {
        const rawCode = safeUrl.slice('/ref/'.length).replace(/\/+$/, '').trim();
        const extraHeaders = { Location: '/', 'Cache-Control': 'no-store' };
        if (rawCode && !rawCode.includes('/') && rawCode.length <= 40) {
          const link = req.method === 'GET'
            ? db.incrementAffiliateClick(rawCode)
            : db.findAffiliateLinkByCode(rawCode);
          if (link && link.active) {
            extraHeaders['Set-Cookie'] = buildAffiliateCookieHeader(link.code, req, config, db.signingSecret);
          }
        }
        res.writeHead(302, applySecurityHeaders(req, res, config, extraHeaders));
        return res.end();
      }

      // Support /?ref=<code> directly on homepage as well
      if (safeUrl === '/' && req.method === 'GET' && fullUrl.searchParams.has('ref')) {
        const rawCode = String(fullUrl.searchParams.get('ref') || '').trim();
        if (rawCode && rawCode.length <= 40) {
          const link = db.incrementAffiliateClick(rawCode);
          if (link && link.active) {
            const cookie = buildAffiliateCookieHeader(link.code, req, config, db.signingSecret);
            res.writeHead(302, applySecurityHeaders(req, res, config, {
              Location: '/',
              'Set-Cookie': cookie,
              'Cache-Control': 'no-store'
            }));
            return res.end();
          }
        }
      }

      // Private Owner Analytics Dashboard (/analytics)
      if (safeUrl === '/analytics') {
        const html = renderAnalyticsDashboardHtml();
        res.writeHead(200, applySecurityHeaders(req, res, config, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow'
        }));
        return res.end(req.method === 'HEAD' ? undefined : html);
      }

      // Dynamic sanitized & compressed components-data.js (~20 KB raw / ~3 KB brotli, ZERO htmlSource!)
      if (safeUrl === '/components-data.js') {
        return sendCompressedAsset(req, res, config, catalog.publicScriptAsset, 'application/javascript; charset=utf-8', {
          'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600'
        });
      }

      const trimmedUrl = safeUrl.length > 1 && safeUrl.endsWith('/') ? safeUrl.slice(0, -1) : safeUrl;
      const canonicalOrigin = /^https:\/\//i.test(config.publicUrl)
        ? config.publicUrl
        : DEFAULT_CANONICAL_ORIGIN;

      // Dynamic Open Graph PNG preview images (/og/*.png) for X, Discord, Reddit & Slack
      if ((req.method === 'GET' || req.method === 'HEAD') && trimmedUrl.startsWith('/og/') && trimmedUrl.endsWith('.png')) {
        const ogCacheKey = `og-png:${trimmedUrl}`;
        let cachedPng = staticAssetCache.get(ogCacheKey);
        if (!cachedPng) {
          let ogOpts = null;
          if (trimmedUrl === '/og/home.png') {
            ogOpts = {
              eyebrow: 'FRAMEVAULT CLOUD',
              badge: `${catalog.components.length}+ REACT & TAILWIND UI BLOCKS`,
              title: 'Modern UI Components & MCP Registry for React & Tailwind',
              subtitle: 'WebGL 3D, Canvas Physics & DOM Components with shadcn CLI & Remote MCP Server.',
              footerLeft: 'framevault.cloud',
              footerRight: 'Cursor | Claude Code | Windsurf | Next.js',
              theme: 'default'
            };
          } else {
            const compOg = trimmedUrl.match(/^\/og\/components\/([^/]+)\.png$/);
            const catOg = trimmedUrl.match(/^\/og\/category\/([^/]+)\.png$/);
            const hubOg = trimmedUrl.match(/^\/og\/hub\/([^/]+)\.png$/);
            const mcpOg = trimmedUrl.match(/^\/og\/mcp\/([^/]+)\.png$/);
            const guideOg = trimmedUrl.match(/^\/og\/guides\/([^/]+)\.png$/);

            if (compOg) {
              const resolved = resolveComponentBySlug(compOg[1], catalog, cliSlugIndex);
              if (resolved) {
                const c = resolved.comp;
                ogOpts = {
                  eyebrow: 'FRAMEVAULT CLOUD · UI COMPONENT',
                  badge: `${c.engine} | ${c.section.toUpperCase()}`,
                  title: c.displayTitle || c.rawTitle || c.name,
                  subtitle: `Interactive ${c.engine} component for React, Next.js & Tailwind CSS (${c.controlCount || 50}+ live controls).`,
                  footerLeft: `framevault.cloud/components/${resolved.canonicalSlug}`,
                  footerRight: 'npx shadcn add | MCP Ready',
                  theme: c.section
                };
              }
            } else if (catOg) {
              const sec = resolveCategorySection(catOg[1], catalog);
              if (sec) {
                ogOpts = {
                  eyebrow: 'FRAMEVAULT CLOUD · CATEGORY',
                  badge: `${sec.count} INTERACTIVE COMPONENTS`,
                  title: `${sec.name} Components for React & Tailwind`,
                  subtitle: `Customizable ${sec.name.toLowerCase()} built with WebGL 3D, Canvas & DOM for Next.js, Tailwind & MCP.`,
                  footerLeft: `framevault.cloud/category/${sec.id}`,
                  footerRight: 'React TSX | shadcn CLI | MCP',
                  theme: sec.id
                };
              }
            } else if (hubOg) {
              const hub = resolveHubBySlug(hubOg[1]);
              if (hub) {
                ogOpts = {
                  eyebrow: 'FRAMEVAULT CLOUD · COMPONENT HUB',
                  badge: hub.label.toUpperCase(),
                  title: hub.h1,
                  subtitle: hub.description,
                  footerLeft: `framevault.cloud/components/${hub.slug}`,
                  footerRight: 'React TSX | Tailwind | MCP',
                  theme: hub.theme
                };
              }
            } else if (mcpOg) {
              const mp = MCP_PAGES.find(p => p.ogSlug === mcpOg[1]);
              if (mp) {
                ogOpts = {
                  eyebrow: 'FRAMEVAULT CLOUD · MCP DOCS',
                  badge: mp.badge,
                  title: mp.h1,
                  subtitle: mp.description,
                  footerLeft: `framevault.cloud${mp.path}`,
                  footerRight: 'Streamable HTTP MCP Server',
                  theme: 'mcp'
                };
              }
            } else if (guideOg) {
              if (guideOg[1] === 'guides-index') {
                ogOpts = {
                  eyebrow: 'FRAMEVAULT CLOUD · AI GUIDES',
                  badge: 'PROMPT & WORKFLOW TUTORIALS',
                  title: 'Build Full Landing Pages in Cursor, Claude Code & Windsurf',
                  subtitle: 'Practical tutorials for generating React & Tailwind UI with FrameVault Cloud MCP.',
                  footerLeft: 'framevault.cloud/guides',
                  footerRight: 'Cursor | Claude Code | Windsurf',
                  theme: 'guides'
                };
              } else {
                const gp = GUIDE_PAGES.find(g => g.ogSlug === guideOg[1]);
                if (gp) {
                  ogOpts = {
                    eyebrow: 'FRAMEVAULT CLOUD · WORKFLOW GUIDE',
                    badge: `${gp.editor} | ${gp.readTime}`,
                    title: gp.h1,
                    subtitle: gp.description,
                    footerLeft: `framevault.cloud${gp.path}`,
                    footerRight: 'React + Tailwind + MCP',
                    theme: 'guides'
                  };
                }
              }
            }
          }

          if (!ogOpts) {
            res.writeHead(404, applySecurityHeaders(req, res, config));
            return res.end('Not found');
          }

          const pngBuf = renderOgImagePng(ogOpts);
          const etag = `"${crypto.createHash('sha1').update(pngBuf).digest('hex').slice(0, 16)}"`;
          cachedPng = { buf: pngBuf, etag };
          staticAssetCache.set(ogCacheKey, cachedPng);
        }

        const ifNoneMatch = String(req.headers['if-none-match'] || '').trim();
        if (ifNoneMatch && ifNoneMatch === cachedPng.etag) {
          res.writeHead(304, applySecurityHeaders(req, res, config, {
            ETag: cachedPng.etag,
            'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800'
          }));
          return res.end();
        }

        res.writeHead(200, applySecurityHeaders(req, res, config, {
          'Content-Type': 'image/png',
          'Content-Length': cachedPng.buf.length,
          ETag: cachedPng.etag,
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800'
        }));
        return res.end(req.method === 'HEAD' ? undefined : cachedPng.buf);
      }

      // Dedicated MCP Documentation & AI Prompt/Workflow Guide Routes (/mcp, /mcp/*, /guides, /guides/*)
      if (req.method === 'GET' || req.method === 'HEAD') {
        const mcpPage = resolveMcpPage(trimmedUrl);
        if (mcpPage) {
          const cacheKey = `ssr-mcp:${mcpPage.path}:${canonicalOrigin}`;
          let entry = staticAssetCache.get(cacheKey);
          if (!entry) {
            const html = renderMcpPageHtml(mcpPage, canonicalOrigin);
            entry = { asset: makeCompressedAsset(Buffer.from(html, 'utf8')) };
            staticAssetCache.set(cacheKey, entry);
          }
          return sendCompressedAsset(req, res, config, entry.asset, 'text/html; charset=utf-8', {
            'Cache-Control': 'no-cache'
          });
        }

        if (trimmedUrl === '/guides') {
          const cacheKey = `ssr-guides-index:${canonicalOrigin}`;
          let entry = staticAssetCache.get(cacheKey);
          if (!entry) {
            const html = renderGuidesIndexHtml(canonicalOrigin);
            entry = { asset: makeCompressedAsset(Buffer.from(html, 'utf8')) };
            staticAssetCache.set(cacheKey, entry);
          }
          return sendCompressedAsset(req, res, config, entry.asset, 'text/html; charset=utf-8', {
            'Cache-Control': 'no-cache'
          });
        }

        const guidePage = resolveGuidePage(trimmedUrl);
        if (guidePage) {
          const cacheKey = `ssr-guide:${guidePage.path}:${canonicalOrigin}`;
          let entry = staticAssetCache.get(cacheKey);
          if (!entry) {
            const html = renderGuidePageHtml(guidePage, canonicalOrigin);
            entry = { asset: makeCompressedAsset(Buffer.from(html, 'utf8')) };
            staticAssetCache.set(cacheKey, entry);
          }
          return sendCompressedAsset(req, res, config, entry.asset, 'text/html; charset=utf-8', {
            'Cache-Control': 'no-cache'
          });
        }
      }

      // Standalone crawlable Category, Framework Hub & Component Detail Routes (/category/:section & /components/:slug)
      if (req.method === 'GET' || req.method === 'HEAD') {
        if (trimmedUrl === '/category' || trimmedUrl === '/categories' || trimmedUrl === '/components') {
          res.writeHead(302, applySecurityHeaders(req, res, config, { Location: '/' }));
          return res.end();
        }

        const catMatch = trimmedUrl.match(/^\/category\/([^/]+)$/);
        if (catMatch) {
          const rawSec = catMatch[1];
          const section = resolveCategorySection(rawSec, catalog);
          if (!section) {
            res.writeHead(404, applySecurityHeaders(req, res, config));
            return res.end('Not found');
          }
          let decodedSec = '';
          try { decodedSec = decodeURIComponent(rawSec); } catch (_) {}
          if (decodedSec !== section.id) {
            res.writeHead(301, applySecurityHeaders(req, res, config, {
              Location: `/category/${encodeURIComponent(section.id)}`
            }));
            return res.end();
          }

          const indexPath = path.resolve(rootDir, './index.html');
          const stat = fs.statSync(indexPath);
          const cacheKey = `ssr-cat:${section.id}:${canonicalOrigin}`;
          const prev = staticAssetCache.get(cacheKey);
          let asset;
          if (prev && prev.mtimeMs === stat.mtimeMs && prev.size === stat.size) {
            asset = prev.asset;
          } else {
            const baseHtml = fs.readFileSync(indexPath, 'utf8');
            const html = renderCategoryPageHtml({
              baseHtml,
              section,
              catalog,
              origin: canonicalOrigin
            });
            asset = makeCompressedAsset(Buffer.from(html, 'utf8'));
            staticAssetCache.set(cacheKey, { mtimeMs: stat.mtimeMs, size: stat.size, asset });
          }
          return sendCompressedAsset(req, res, config, asset, 'text/html; charset=utf-8', {
            'Cache-Control': 'no-cache'
          });
        }

        const compMatch = trimmedUrl.match(/^\/components\/([^/]+)$/);
        if (compMatch) {
          const rawSlug = compMatch[1];

          // Check Framework & Use-Case Hub slugs first (/components/react, /components/tailwind, /components/hero-sections, etc.)
          const hub = resolveHubBySlug(rawSlug);
          if (hub) {
            const indexPath = path.resolve(rootDir, './index.html');
            const stat = fs.statSync(indexPath);
            const cacheKey = `ssr-hub:${hub.slug}:${canonicalOrigin}`;
            const prev = staticAssetCache.get(cacheKey);
            let asset;
            if (prev && prev.mtimeMs === stat.mtimeMs && prev.size === stat.size) {
              asset = prev.asset;
            } else {
              const baseHtml = fs.readFileSync(indexPath, 'utf8');
              const html = renderHubPageHtml({
                baseHtml,
                hub,
                catalog,
                origin: canonicalOrigin
              });
              asset = makeCompressedAsset(Buffer.from(html, 'utf8'));
              staticAssetCache.set(cacheKey, { mtimeMs: stat.mtimeMs, size: stat.size, asset });
            }
            return sendCompressedAsset(req, res, config, asset, 'text/html; charset=utf-8', {
              'Cache-Control': 'no-cache'
            });
          }

          const resolved = resolveComponentBySlug(rawSlug, catalog, cliSlugIndex);
          if (!resolved) {
            res.writeHead(404, applySecurityHeaders(req, res, config));
            return res.end('Not found');
          }
          let decodedSlug = '';
          try { decodedSlug = decodeURIComponent(rawSlug); } catch (_) {}
          if (decodedSlug !== resolved.canonicalSlug) {
            res.writeHead(301, applySecurityHeaders(req, res, config, {
              Location: `/components/${encodeURIComponent(resolved.canonicalSlug)}`
            }));
            return res.end();
          }

          const indexPath = path.resolve(rootDir, './index.html');
          const stat = fs.statSync(indexPath);
          const cacheKey = `ssr-comp:${resolved.canonicalSlug}:${canonicalOrigin}`;
          const prev = staticAssetCache.get(cacheKey);
          let asset;
          if (prev && prev.mtimeMs === stat.mtimeMs && prev.size === stat.size) {
            asset = prev.asset;
          } else {
            const baseHtml = fs.readFileSync(indexPath, 'utf8');
            const html = renderComponentPageHtml({
              baseHtml,
              comp: resolved.comp,
              canonicalSlug: resolved.canonicalSlug,
              catalog,
              origin: canonicalOrigin
            });
            asset = makeCompressedAsset(Buffer.from(html, 'utf8'));
            staticAssetCache.set(cacheKey, { mtimeMs: stat.mtimeMs, size: stat.size, asset });
          }
          return sendCompressedAsset(req, res, config, asset, 'text/html; charset=utf-8', {
            'Cache-Control': 'no-cache'
          });
        }
      }

      const relPath = PRETTY_PAGE_ROUTES.get(trimmedUrl) || safeUrl;
      const normalizedRel = relPath.replace(/\\/g, '/');

      // Block dotfiles, traversal, and backend/internal directories & files
      const lowerRel = normalizedRel.toLowerCase();
      if (
        normalizedRel.includes('\0') ||
        normalizedRel.includes('..') ||
        SENSITIVE_FILES.has(lowerRel) ||
        SENSITIVE_PREFIXES.some(prefix => lowerRel === prefix || lowerRel.startsWith(prefix + '/') || lowerRel.startsWith(prefix)) ||
        normalizedRel.split('/').some(seg => seg.startsWith('.'))
      ) {
        res.writeHead(403, applySecurityHeaders(req, res, config));
        return res.end('Forbidden');
      }

      // Strict public static allowlist: only root frontend files, GSC verification files, or /designs/* assets
      const isGoogleVerificationFile = /^\/google[a-f0-9]{8,32}\.html$/.test(normalizedRel);
      const isPublicRootFile = PUBLIC_ROOT_FILES.has(normalizedRel) || isGoogleVerificationFile;
      const isDesignsAsset = normalizedRel.startsWith('/designs/');
      if (!isPublicRootFile && !isDesignsAsset) {
        res.writeHead(404, applySecurityHeaders(req, res, config));
        return res.end('Not found');
      }

      const resolvedPath = path.resolve(rootDir, '.' + normalizedRel);
      const rootPrefix = rootDir.endsWith(path.sep) ? rootDir : rootDir + path.sep;
      if (!resolvedPath.startsWith(rootPrefix)) {
        res.writeHead(403, applySecurityHeaders(req, res, config));
        return res.end('Forbidden');
      }

      const ext = path.extname(resolvedPath).toLowerCase();
      if (isDesignsAsset) {
        if (!ALLOWED_DESIGN_ASSET_EXTS.has(ext)) {
          res.writeHead(403, applySecurityHeaders(req, res, config));
          return res.end('Forbidden');
        }
        // Raw HTML & React TSX files under /designs/ require an active paid license
        if (ext === '.html' || ext === '.tsx') {
          const license = verifyLicenseFromRequest(req, db);
          if (!license) {
            return sendJson(req, res, config, 402, {
              error: `All-Access Pass (${config.licensePriceDisplay}) required to access or download raw HTML/TSX component files.`
            });
          }
        }
      }

      // Serve core frontend text files (/index.html, /sitemap.xml, /robots.txt, /styles.css, /app.js) with Brotli/Gzip + ETag + in-memory cache
      if (isPublicRootFile) {
        try {
          let asset;
          if (normalizedRel === '/sitemap.xml') {
            const stat = fs.statSync(resolvedPath);
            if (!stat.isFile()) {
              res.writeHead(404, applySecurityHeaders(req, res, config));
              return res.end('Not found');
            }
            const cacheKey = `sitemap:${resolvedPath}:${canonicalOrigin}`;
            const prev = staticAssetCache.get(cacheKey);
            if (prev && prev.mtimeMs === stat.mtimeMs && prev.size === stat.size) {
              asset = prev.asset;
            } else {
              const rawXml = fs.readFileSync(resolvedPath, 'utf8');
              const filteredXml = rawXml.replace(/<url>[\s\S]*?<\/url>\s*/g, block => {
                const locMatch = block.match(/<loc>\s*https?:\/\/[^/<]+(\/[^<\s]*)?\s*<\/loc>/i);
                if (!locMatch) return block;
                const urlPath = (locMatch[1] || '/').replace(/\/+$/, '') || '/';
                const mappedFile = PRETTY_PAGE_ROUTES.get(urlPath);
                if (!mappedFile) return block;
                return fs.existsSync(path.resolve(rootDir, '.' + mappedFile)) ? block : '';
              });
              const dynamicXml = buildDynamicSitemapXml({
                baseXml: filteredXml,
                catalog,
                origin: canonicalOrigin
              });
              asset = makeCompressedAsset(Buffer.from(dynamicXml, 'utf8'));
              staticAssetCache.set(cacheKey, { mtimeMs: stat.mtimeMs, size: stat.size, asset });
            }
          } else {
            asset = getCachedStaticFile(resolvedPath);
          }
          if (!asset) {
            res.writeHead(404, applySecurityHeaders(req, res, config));
            return res.end('Not found');
          }
          const contentType = MIME_TYPES[ext] || 'application/octet-stream';
          const cacheControl = ext === '.html' ? 'no-cache' : 'public, max-age=300, stale-while-revalidate=3600';
          return sendCompressedAsset(req, res, config, asset, contentType, {
            'Cache-Control': cacheControl
          });
        } catch (_) {
          res.writeHead(404, applySecurityHeaders(req, res, config));
          return res.end('Not found');
        }
      }

      fs.stat(resolvedPath, (err, stat) => {
        if (err || !stat.isFile()) {
          res.writeHead(404, applySecurityHeaders(req, res, config));
          return res.end('Not found');
        }

        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        const range = req.headers.range;
        const isMediaAsset = ext === '.mp4' || ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp' || ext === '.gif' || ext === '.svg' || ext === '.woff2';
        const fileEtag = isMediaAsset ? `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"` : null;

        if (fileEtag && !range && String(req.headers['if-none-match'] || '').trim() === fileEtag) {
          res.writeHead(
            304,
            applySecurityHeaders(req, res, config, {
              ETag: fileEtag,
              'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
              'Access-Control-Allow-Origin': '*'
            })
          );
          return res.end();
        }

        if (range && ext === '.mp4') {
          const parts = range.replace(/bytes=/, '').split('-');
          const start = Math.max(0, parseInt(parts[0], 10) || 0);
          const parsedEnd = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
          const end = Math.min(stat.size - 1, Number.isNaN(parsedEnd) ? stat.size - 1 : parsedEnd);
          if (start >= stat.size || start > end) {
            res.writeHead(
              416,
              applySecurityHeaders(req, res, config, { 'Content-Range': `bytes */${stat.size}` })
            );
            return res.end();
          }
          res.writeHead(
            206,
            applySecurityHeaders(req, res, config, {
              'Content-Range': `bytes ${start}-${end}/${stat.size}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': end - start + 1,
              'Content-Type': contentType,
              ETag: fileEtag,
              'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800'
            })
          );
          if (req.method === 'HEAD') return res.end();
          const stream = fs.createReadStream(resolvedPath, { start, end });
          req.on('close', () => stream.destroy());
          stream.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
          stream.pipe(res);
          return;
        }

        const headers = {
          'Content-Length': stat.size,
          'Content-Type': contentType
        };
        if (isMediaAsset) {
          headers['Accept-Ranges'] = 'bytes';
          headers.ETag = fileEtag;
          headers['Cache-Control'] = 'public, max-age=86400, stale-while-revalidate=604800';
          headers['Access-Control-Allow-Origin'] = '*';
        }
        res.writeHead(200, applySecurityHeaders(req, res, config, headers));
        if (req.method === 'HEAD') return res.end();
        const stream = fs.createReadStream(resolvedPath);
        req.on('close', () => stream.destroy());
        stream.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
        stream.pipe(res);
      });
    } catch (err) {
      if (!res.headersSent) {
        sendJson(req, res, config, 500, { error: 'Internal server error' });
      }
    }
  });

  function shutdown() {
    rateLimiter.destroy();
    previewStore.clear();
    canvasPreviewStore.clear();
    db.close();
  }

  return { server, config, db, catalog, shutdown };
}

if (require.main === module) {
  const app = createAppServer();
  const onListen = () => {
    const tursoInfo = app.db.tursoStatus();
    console.log(`\n======================================================`);
    console.log(`  FRAMEVAULT COMPONENT VAULT (${app.config.nodeEnv.toUpperCase()})`);
    console.log(`  URL:      http://localhost:${app.config.port}`);
    console.log(`  DB:       ${app.config.databasePath}`);
    console.log(`  Turso:    ${tursoInfo.enabled ? (tursoInfo.hydrated ? 'CONNECTED & HYDRATED' : 'CONFIGURED') : 'NOT CONFIGURED (local SQLite only)'}`);
    console.log(`  Razorpay: ${app.config.razorpayConfigured ? 'ENABLED' : 'NOT CONFIGURED'} (Webhook: ${app.config.razorpayWebhookConfigured ? 'YES' : 'NO'})`);
    console.log(`  Stripe:   ${app.config.stripeConfigured ? 'ENABLED' : 'NOT CONFIGURED'} (Webhook: ${app.config.webhookConfigured ? 'YES' : 'NO'})`);
    console.log(`  Price:    ${app.config.licensePriceDisplay} (${app.config.licenseCurrency})`);
    console.log(`  Demo Pay: ${app.config.demoCheckoutEnabled ? 'ENABLED (local dev)' : 'DISABLED'}`);
    console.log(`======================================================\n`);
  };

  Promise.resolve(app.db.ready).finally(() => {
    if (app.config.host) {
      app.server.listen(app.config.port, app.config.host, onListen);
    } else {
      app.server.listen(app.config.port, onListen);
    }
  });

  const handleSignal = () => {
    app.server.close(async () => {
      try { await app.db.flush(); } catch (_) {}
      app.shutdown();
      process.exit(0);
    });
  };
  process.on('SIGINT', handleSignal);
  process.on('SIGTERM', handleSignal);
}

module.exports = { createAppServer };
