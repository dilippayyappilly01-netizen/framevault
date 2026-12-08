const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { Readable, Writable } = require('node:stream');
const { createAppServer } = require('../server');

function startTestServer(overrides = {}, deps = {}) {
  const app = createAppServer({
    DATABASE_PATH: ':memory:',
    PORT: '3000',
    ORIGINKIT_SECRET: 'test-signing-secret-32-bytes-minimum-123456',
    LICENSE_CURRENCY: 'USD',
    LICENSE_PRICE_CENTS: '499',
    LICENSE_PRICE_DISPLAY: '',
    RAZORPAY_KEY_ID: '',
    RAZORPAY_KEY_SECRET: '',
    RAZORPAY_WEBHOOK_SECRET: '',
    STRIPE_SECRET_KEY: '',
    STRIPE_WEBHOOK_SECRET: '',
    TURSO_DATABASE_URL: '',
    TURSO_AUTH_TOKEN: '',
    ...overrides
  }, deps);
  return {
    ...app,
    baseUrl: app.server,
    close: async () => {
      app.shutdown();
    }
  };
}

function request(server, pathAndQuery, options = {}) {
  return new Promise((resolve, reject) => {
    const method = options.method || 'GET';
    const rawHeaders = {};
    for (const [k, v] of Object.entries(options.headers || {})) {
      rawHeaders[k.toLowerCase()] = v;
    }
    if (!rawHeaders.host) rawHeaders.host = '127.0.0.1:3000';

    const bodyBuf =
      options.body === undefined
        ? Buffer.alloc(0)
        : Buffer.isBuffer(options.body)
          ? options.body
          : Buffer.from(String(options.body), 'utf8');

    const req = new Readable({
      read() {
        if (bodyBuf.length > 0) this.push(bodyBuf);
        this.push(null);
      }
    });
    req.url = pathAndQuery;
    req.method = method;
    req.headers = rawHeaders;
    req.socket = { remoteAddress: '127.0.0.1', encrypted: false };

    const chunks = [];
    const resHeaders = {};
    const res = new Writable({
      write(chunk, encoding, callback) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
        callback();
      }
    });
    res.statusCode = 200;
    res.headersSent = false;
    res.writeHead = (statusCode, headers = {}) => {
      res.statusCode = statusCode;
      res.headersSent = true;
      for (const [k, v] of Object.entries(headers)) {
        resHeaders[k.toLowerCase()] = v;
      }
      return res;
    };
    res.setHeader = (k, v) => {
      resHeaders[k.toLowerCase()] = v;
    };
    res.getHeader = (k) => resHeaders[k.toLowerCase()];

    res.on('finish', () => {
      const buf = Buffer.concat(chunks);
      const text = buf.toString('utf8');
      let json = null;
      try {
        json = JSON.parse(text);
      } catch (_) {}
      resolve({
        status: res.statusCode,
        headers: resHeaders,
        body: buf,
        text,
        json
      });
    });
    res.on('error', reject);

    server.emit('request', req, res);
  });
}

function extractCookie(setCookieHeader) {
  if (!setCookieHeader) return '';
  const first = Array.isArray(setCookieHeader) ? setCookieHeader[0] : setCookieHeader;
  return first.split(';')[0];
}

function signStripeWebhookPayload(payloadStr, secret, timestampSec = Math.floor(Date.now() / 1000)) {
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${timestampSec}.${payloadStr}`, 'utf8')
    .digest('hex');
  return `t=${timestampSec},v1=${sig}`;
}

test('health check and static file security boundaries', async () => {
  const srv = await startTestServer({ NODE_ENV: 'development' });
  try {
    const health = await request(srv.baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.ok, true);
    assert.equal(health.json.db, 'sqlite');
    assert.ok(health.json.components >= 50);
    assert.equal(health.headers['x-content-type-options'], 'nosniff');
    assert.equal(health.headers['x-frame-options'], 'SAMEORIGIN');

    // Sensitive files MUST be blocked (403)
    const blockedPaths = [
      '/server.js',
      '/start.bat',
      '/package.json',
      '/.env.example',
      '/.ok-licenses.json',
      '/backend/db.js',
      '/backend/config.js',
      '/mcp-server/package.json',
      '/test/backend.test.js'
    ];
    for (const p of blockedPaths) {
      const res = await request(srv.baseUrl, p);
      assert.equal(res.status, 403, `Expected 403 for ${p}, got ${res.status}`);
    }

    // Public frontend files work
    const indexRes = await request(srv.baseUrl, '/');
    assert.equal(indexRes.status, 200);
    assert.match(indexRes.text, /FrameVault/);

    // Raw HTML & React TSX under /designs/ are both blocked with 402 when unpaid
    const rawDesignRes = await request(srv.baseUrl, '/designs/orbs/orb%201/index.html');
    assert.equal(rawDesignRes.status, 402);
    const rawTsxRes = await request(srv.baseUrl, '/designs/orbs/orb%201/Orb1.tsx');
    assert.equal(rawTsxRes.status, 402);
    const scriptsRes = await request(srv.baseUrl, '/scripts/generate-tsx.js');
    assert.equal(scriptsRes.status, 403);
  } finally {
    await srv.close();
  }
});

test('paywall leak closed: catalog endpoints never expose htmlSource or htmlPath', async () => {
  const srv = await startTestServer({ NODE_ENV: 'development' });
  try {
    const libRes = await request(srv.baseUrl, '/api/library');
    assert.equal(libRes.status, 200);
    assert.equal(libRes.json.unlocked, false);
    assert.ok(libRes.json.components.length >= 50);
    for (const comp of libRes.json.components) {
      assert.equal('htmlSource' in comp, false, `htmlSource leaked on ${comp.id}`);
      assert.equal('htmlPath' in comp, false, `htmlPath leaked on ${comp.id}`);
    }

    const scriptRes = await request(srv.baseUrl, '/components-data.js');
    assert.equal(scriptRes.status, 200);
    assert.equal(scriptRes.text.includes('"htmlSource"'), false);
    assert.equal(scriptRes.text.includes('<!DOCTYPE html>'), false);
  } finally {
    await srv.close();
  }
});

test('iframe preview endpoint enforces iframe dest and compiles customized state', async () => {
  const srv = await startTestServer({ NODE_ENV: 'development' });
  try {
    // Direct document navigation & headerless CLI scraping blocked
    const directRes = await request(srv.baseUrl, '/api/preview/orbs__orb-1', {
      headers: { 'Sec-Fetch-Dest': 'document' }
    });
    assert.equal(directRes.status, 403);
    const cliRes = await request(srv.baseUrl, '/api/preview/orbs__orb-1');
    assert.equal(cliRes.status, 403);

    // Embedded iframe request succeeds with root-relative base href
    const iframeRes = await request(srv.baseUrl, '/api/preview/orbs__orb-1', {
      headers: { 'Sec-Fetch-Dest': 'iframe' }
    });
    assert.equal(iframeRes.status, 200);
    assert.match(iframeRes.text, /<base href="\/designs\/orbs\/orb%201\/">/);
    assert.match(iframeRes.text, /window\.__OK_STATE__/);

    // Server-side recompile preview token
    const comp = srv.catalog.byId.get('orbs__orb-1');
    const customCps = JSON.parse(JSON.stringify(comp.controlParameterSet));
    customCps.htmlProperties.documentTitle.value = 'Custom Preview Orb';

    const postRes = await request(srv.baseUrl, '/api/preview/orbs__orb-1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ controlParameterSet: customCps })
    });
    assert.equal(postRes.status, 200);
    assert.ok(postRes.json.previewUrl);

    const customIframeRes = await request(srv.baseUrl, postRes.json.previewUrl, {
      headers: { 'Sec-Fetch-Dest': 'iframe' }
    });
    assert.equal(customIframeRes.status, 200);
    assert.match(customIframeRes.text, /<title>Custom Preview Orb<\/title>/);
  } finally {
    await srv.close();
  }
});

test('demo checkout unlocks /api/source and /api/export-html in development mode', async () => {
  const srv = await startTestServer({ NODE_ENV: 'development' });
  try {
    // Locked before payment
    const lockedSrc = await request(srv.baseUrl, '/api/source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'orbs__orb-1' })
    });
    assert.equal(lockedSrc.status, 402);

    const lockedExp = await request(srv.baseUrl, '/api/export-html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'orbs__orb-1' })
    });
    assert.equal(lockedExp.status, 402);

    // Unauthenticated checkout attempts are rejected with 401
    const unauthSession = await request(srv.baseUrl, '/api/checkout/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@studio.dev' })
    });
    assert.equal(unauthSession.status, 401);
    assert.equal(unauthSession.json.authRequired, true);

    const unauthPay = await request(srv.baseUrl, '/api/checkout/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'buyer@studio.dev',
        cardholder: 'Alex Morgan',
        cardNumber: '4242 4242 4242 4242',
        expiry: '12 / 28',
        cvc: '424'
      })
    });
    assert.equal(unauthPay.status, 401);
    assert.equal(unauthPay.json.authRequired, true);

    // Sign up first to obtain a valid user session cookie
    const signupRes = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'buyer@studio.dev',
        password: 'secure-password-123',
        name: 'Alex Morgan'
      })
    });
    assert.equal(signupRes.status, 201);
    const sessionCookie = extractCookie(signupRes.headers['set-cookie']);
    assert.ok(sessionCookie.startsWith('ok_session='));

    // Complete local demo checkout while signed in (license binds to signed-in email)
    const payRes = await request(srv.baseUrl, '/api/checkout/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({
        email: 'spoofed@evil.dev',
        cardholder: 'Alex Morgan',
        cardNumber: '4242 4242 4242 4242',
        expiry: '12 / 28',
        cvc: '424'
      })
    });
    assert.equal(payRes.status, 200);
    assert.equal(payRes.json.unlocked, true);
    assert.equal(payRes.json.email, 'buyer@studio.dev');
    assert.match(payRes.json.licenseKey, /^OK-PRO-/);
    assert.equal(payRes.json.enablingKey, payRes.json.licenseKey);

    const cookie = extractCookie(payRes.headers['set-cookie']);
    assert.ok(cookie.startsWith('ok_access='));

    // Source & export now succeed
    const comp = srv.catalog.byId.get('orbs__orb-1');
    const customCps = JSON.parse(JSON.stringify(comp.controlParameterSet));
    customCps.htmlProperties.documentTitle.value = 'Exported Orb Title';

    const srcRes = await request(srv.baseUrl, '/api/source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ id: 'orbs__orb-1', controlParameterSet: customCps })
    });
    assert.equal(srcRes.status, 200);
    assert.match(srcRes.json.html, /<title>Exported Orb Title<\/title>/);
    assert.equal(srcRes.json.html.includes('<base href='), false);

    const expRes = await request(srv.baseUrl, '/api/export-html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ id: 'orbs__orb-1', controlParameterSet: customCps })
    });
    assert.equal(expRes.status, 200);
    assert.match(expRes.headers['content-disposition'], /attachment; filename="orbs-orb-1-custom\.html"/);
    assert.match(expRes.text, /<title>Exported Orb Title<\/title>/);
    assert.equal(srv.db.getExportCount(payRes.json.licenseKey), 1);

    // Raw /designs/ HTML & React TSX also accessible with valid license
    const rawRes = await request(srv.baseUrl, '/designs/orbs/orb%201/index.html', {
      headers: { Cookie: cookie }
    });
    assert.equal(rawRes.status, 200);
    const rawTsx = await request(srv.baseUrl, '/designs/orbs/orb%201/Orb1.tsx', {
      headers: { Cookie: cookie }
    });
    assert.equal(rawTsx.status, 200);
    assert.match(rawTsx.text, /'use client'/);
    assert.match(rawTsx.text, /export function Orb1/);

    // /api/source and /api/export-html also compile customized React TypeScript (.tsx)
    const tsxSrcRes = await request(srv.baseUrl, '/api/source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ id: 'orbs__orb-1', format: 'tsx', controlParameterSet: customCps })
    });
    assert.equal(tsxSrcRes.status, 200);
    assert.equal(tsxSrcRes.json.format, 'tsx');
    assert.equal(tsxSrcRes.json.filename, 'Orb1.tsx');
    assert.match(tsxSrcRes.json.tsx, /Exported Orb Title/);
    assert.match(tsxSrcRes.json.tsx, /export interface Orb1Props/);

    const tsxExpRes = await request(srv.baseUrl, '/api/export-html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ id: 'orbs__orb-1', format: 'tsx', controlParameterSet: customCps })
    });
    assert.equal(tsxExpRes.status, 200);
    assert.match(tsxExpRes.headers['content-disposition'], /Orb1\.tsx/);
    assert.match(tsxExpRes.text, /export function Orb1/);

    // Editable Figma endpoints: blocked without cookie (402), unlocked with paid cookie
    const lockedFigma = await request(srv.baseUrl, '/api/figma', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'orbs__orb-1' })
    });
    assert.equal(lockedFigma.status, 402);

    const figmaRes = await request(srv.baseUrl, '/api/figma', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ id: 'orbs__orb-1', preset: 'desktop', controlParameterSet: customCps })
    });
    assert.equal(figmaRes.status, 200);
    assert.equal(figmaRes.json.filenameSvg, 'Orb1-figma.svg');
    assert.match(figmaRes.json.svg, /<svg id="Orb1_Frame"/);
    assert.match(figmaRes.json.svg, /Exported Orb Title/);
    assert.match(figmaRes.json.tokensJson, /"framevault"/);

    const figmaDownload = await request(srv.baseUrl, '/api/export-figma', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ id: 'orbs__orb-1', format: 'svg', preset: 'card', controlParameterSet: customCps })
    });
    assert.equal(figmaDownload.status, 200);
    assert.match(figmaDownload.headers['content-disposition'], /Orb1-figma\.svg/);
    assert.equal(figmaDownload.headers['content-type'], 'image/svg+xml; charset=utf-8');
  } finally {
    await srv.close();
  }
});

test('production / Stripe mode disables demo checkout and enforces Stripe webhooks + restore + refunds', async () => {
  const webhookSecret = 'whsec_test_secret_1234567890';
  const srv = await startTestServer({
    NODE_ENV: 'production',
    STRIPE_SECRET_KEY: 'sk_test_fake_key',
    STRIPE_WEBHOOK_SECRET: webhookSecret
  });

  try {
    // Demo checkout MUST be rejected with 403
    const demoAttempt = await request(srv.baseUrl, '/api/checkout/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'attacker@evil.dev',
        cardholder: 'Free Rider',
        cardNumber: '4242 4242 4242 4242',
        expiry: '12 / 28',
        cvc: '424'
      })
    });
    assert.equal(demoAttempt.status, 403);

    // Webhook rejects invalid signature
    const checkoutEvent = JSON.stringify({
      id: 'evt_checkout_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_live_abc123',
          payment_status: 'paid',
          amount_total: 499,
          currency: 'usd',
          payment_intent: 'pi_live_999',
          customer_details: { email: 'realbuyer@example.com' }
        }
      }
    });

    const badSigRes = await request(srv.baseUrl, '/api/webhooks/stripe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': 't=12345,v1=deadbeef'
      },
      body: checkoutEvent
    });
    assert.equal(badSigRes.status, 400);

    // Webhook accepts valid signed event and issues license in SQLite
    const validSig = signStripeWebhookPayload(checkoutEvent, webhookSecret);
    const okWebhookRes = await request(srv.baseUrl, '/api/webhooks/stripe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': validSig
      },
      body: checkoutEvent
    });
    assert.equal(okWebhookRes.status, 200);
    assert.equal(okWebhookRes.json.received, true);

    // Replaying exact same event is idempotent
    const dupWebhookRes = await request(srv.baseUrl, '/api/webhooks/stripe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': validSig
      },
      body: checkoutEvent
    });
    assert.equal(dupWebhookRes.status, 200);
    assert.equal(dupWebhookRes.json.duplicate, true);

    const issuedLicense = srv.db.findLicenseByExternalId('cs_live_abc123');
    assert.ok(issuedLicense);
    assert.equal(issuedLicense.email, 'realbuyer@example.com');
    assert.equal(issuedLicense.active, true);

    // Restore license on a new browser with wrong email fails (403)
    const wrongEmailRestore = await request(srv.baseUrl, '/api/license/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        licenseKey: issuedLicense.licenseKey,
        email: 'wrong@example.com'
      })
    });
    assert.equal(wrongEmailRestore.status, 403);

    // Restore with matching email succeeds and sets Secure cookie (NODE_ENV=production)
    const restoreRes = await request(srv.baseUrl, '/api/license/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        licenseKey: issuedLicense.licenseKey,
        email: 'realbuyer@example.com'
      })
    });
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.json.unlocked, true);
    const rawSetCookie = String(restoreRes.headers['set-cookie']);
    assert.match(rawSetCookie, /HttpOnly/);
    assert.match(rawSetCookie, /Secure/);

    const cookie = extractCookie(restoreRes.headers['set-cookie']);

    // Locking on this device clears cookie WITHOUT revoking a paid Stripe license
    const lockRes = await request(srv.baseUrl, '/api/license/lock', {
      method: 'POST',
      headers: { Cookie: cookie }
    });
    assert.equal(lockRes.status, 200);
    assert.ok(srv.db.findActiveLicenseByKey(issuedLicense.licenseKey), 'Paid Stripe license should stay active');

    // Refund webhook automatically revokes the license
    const refundEvent = JSON.stringify({
      id: 'evt_refund_1',
      type: 'charge.refunded',
      data: {
        object: {
          id: 'ch_live_999',
          payment_intent: 'pi_live_999'
        }
      }
    });
    const refundSig = signStripeWebhookPayload(refundEvent, webhookSecret);
    const refundRes = await request(srv.baseUrl, '/api/webhooks/stripe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': refundSig
      },
      body: refundEvent
    });
    assert.equal(refundRes.status, 200);
    assert.equal(srv.db.findActiveLicenseByKey(issuedLicense.licenseKey), null);

    // Previously issued cookie is now immediately rejected
    const afterRefundStatus = await request(srv.baseUrl, '/api/access-status', {
      headers: { Cookie: cookie }
    });
    assert.equal(afterRefundStatus.status, 200);
    assert.equal(afterRefundStatus.json.unlocked, false);
  } finally {
    await srv.close();
  }
});

test('rate limiting protects license restore endpoint from brute force', async () => {
  const srv = await startTestServer({ NODE_ENV: 'development' });
  try {
    let hit429 = false;
    for (let i = 0; i < 12; i++) {
      const res = await request(srv.baseUrl, '/api/license/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: 'OK-PRO-0000-0000-0000-0000' })
      });
      if (res.status === 429) {
        hit429 = true;
        assert.ok(res.headers['retry-after']);
        break;
      }
    }
    assert.equal(hit429, true, 'Expected 429 Too Many Requests after exceeding restore rate limit');
  } finally {
    await srv.close();
  }
});

test('SQLite file persistence survives restart and serves /api/mcp-info + design assets', async () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'originkit-db-'));
  const dbPath = path.join(tmpDir, 'originkit.sqlite');

  try {
    // 1. First server instance issues a license and writes to SQLite on disk
    const srv1 = createAppServer({
      NODE_ENV: 'development',
      DATABASE_PATH: dbPath,
      ORIGINKIT_SECRET: 'persist-test-secret-0123456789abcdef'
    });
    const issued = srv1.db.issueLicense({
      email: 'persist@studio.dev',
      method: 'stripe',
      externalId: 'cs_persist_1'
    });
    assert.equal(issued.created, true);

    // Verify /api/mcp-info works and redacts MCP config & SKILL.md when unpaid
    const mcpRes = await request(srv1.server, '/api/mcp-info');
    assert.equal(mcpRes.status, 200);
    assert.equal(mcpRes.json.ready, true);
    assert.equal(mcpRes.json.locked, true);
    assert.equal(mcpRes.json.skillMarkdown, '');
    assert.ok(mcpRes.json.indexedCount >= 50);

    // Verify carousel image asset under /designs/ is served cleanly
    const imgRes = await request(srv1.server, '/designs/carasols/carasol%201/images/1.jpg');
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers['content-type'], 'image/jpeg');

    srv1.shutdown();

    // 2. Second server instance reopens same SQLite file and still finds the license
    const srv2 = createAppServer({
      NODE_ENV: 'development',
      DATABASE_PATH: dbPath,
      ORIGINKIT_SECRET: 'persist-test-secret-0123456789abcdef'
    });
    const found = srv2.db.findActiveLicenseByKey(issued.license.licenseKey);
    assert.ok(found);
    assert.equal(found.email, 'persist@studio.dev');
    srv2.shutdown();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('performance: Brotli compression, ETag 304, lite catalog, and lazy /api/component/:id/params', async () => {
  const srv = await startTestServer({ NODE_ENV: 'development' });
  try {
    // 1. Lite components-data.js is dramatically smaller than full catalog and supports Brotli + ETag 304
    const rawCatalog = await request(srv.baseUrl, '/components-data.js');
    assert.equal(rawCatalog.status, 200);
    assert.ok(Buffer.byteLength(rawCatalog.text, 'utf8') < 180_000, 'Lite catalog should be under 180 KB');
    assert.ok(rawCatalog.headers.etag);

    const brCatalog = await request(srv.baseUrl, '/components-data.js', {
      headers: { 'Accept-Encoding': 'br, gzip' }
    });
    assert.equal(brCatalog.status, 200);
    assert.equal(brCatalog.headers['content-encoding'], 'br');
    assert.ok(Number(brCatalog.headers['content-length']) < 30_000, 'Brotli catalog should be under 30 KB');

    const notModified = await request(srv.baseUrl, '/components-data.js', {
      headers: { 'If-None-Match': rawCatalog.headers.etag }
    });
    assert.equal(notModified.status, 304);

    // 2. Lazy params endpoint serves full controlParameterSet on demand
    const paramsRes = await request(srv.baseUrl, '/api/component/orbs__orb-1/params');
    assert.equal(paramsRes.status, 200);
    assert.equal(paramsRes.json.id, 'orbs__orb-1');
    assert.ok(paramsRes.json.controlParameterSet?.speeds?.animationSpeed);

    // 3. Cached default iframe preview supports Brotli + ETag 304
    const prev1 = await request(srv.baseUrl, '/api/preview/orbs__orb-1', {
      headers: { 'Sec-Fetch-Dest': 'iframe', 'Accept-Encoding': 'br' }
    });
    assert.equal(prev1.status, 200);
    assert.equal(prev1.headers['content-encoding'], 'br');
    assert.ok(prev1.headers.etag);

    const prev304 = await request(srv.baseUrl, '/api/preview/orbs__orb-1', {
      headers: { 'Sec-Fetch-Dest': 'iframe', 'If-None-Match': prev1.headers.etag }
    });
    assert.equal(prev304.status, 304);
  } finally {
    await srv.close();
  }
});

test('Razorpay mode: disables demo checkout, verifies HMAC payment & webhook, and revokes on refund', async () => {
  const keySecret = 'rzp_test_secret_987654321';
  const webhookSecret = 'rzp_whsec_test_123456789';

  const srv = await startTestServer(
    {
      NODE_ENV: 'development',
      RAZORPAY_KEY_ID: 'rzp_test_framevault01',
      RAZORPAY_KEY_SECRET: keySecret,
      RAZORPAY_WEBHOOK_SECRET: webhookSecret,
      LICENSE_CURRENCY: 'INR',
      LICENSE_PRICE_CENTS: '39900'
    },
    {
      razorpay: {
        createOrder: async (cfg, opts) => ({
          id: 'order_TestOrder001',
          amount: cfg.licensePriceCents,
          currency: cfg.licenseCurrency,
          notes: { email: opts.email }
        }),
        fetchPayment: async (paymentId) => ({
          id: paymentId,
          order_id: 'order_TestOrder001',
          amount: 39900,
          currency: 'INR',
          status: 'captured',
          email: 'buyer@framevault.in'
        })
      }
    }
  );

  try {
    // 1. Access status reports Razorpay enabled, INR price formatted, demo disabled
    const status = await request(srv.baseUrl, '/api/access-status');
    assert.equal(status.status, 200);
    assert.equal(status.json.razorpayConfigured, true);
    assert.equal(status.json.demoCheckoutEnabled, false);
    assert.equal(status.json.price, '₹399');
    assert.equal(status.json.currency, 'INR');

    // 2. Demo card checkout is blocked (403) when Razorpay is configured
    const demoBlocked = await request(srv.baseUrl, '/api/checkout/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bypass@evil.dev' })
    });
    assert.equal(demoBlocked.status, 403);

    // 3. Unauthenticated Razorpay checkout session & verify are rejected with 401
    const unauthOrder = await request(srv.baseUrl, '/api/checkout/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@framevault.in' })
    });
    assert.equal(unauthOrder.status, 401);
    assert.equal(unauthOrder.json.authRequired, true);

    const unauthVerify = await request(srv.baseUrl, '/api/checkout/razorpay/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: 'order_TestOrder001',
        razorpay_payment_id: 'pay_TestPay001',
        razorpay_signature: 'deadbeef'
      })
    });
    assert.equal(unauthVerify.status, 401);
    assert.equal(unauthVerify.json.authRequired, true);

    // Sign up to obtain an authenticated session cookie
    const rzpSignup = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'buyer@framevault.in',
        password: 'razorpay-password-123',
        name: 'Razorpay Buyer'
      })
    });
    assert.equal(rzpSignup.status, 201);
    const rzpSessionCookie = extractCookie(rzpSignup.headers['set-cookie']);

    // Checkout session creates a Razorpay order for authenticated user
    const orderRes = await request(srv.baseUrl, '/api/checkout/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: rzpSessionCookie },
      body: JSON.stringify({ email: 'buyer@framevault.in' })
    });
    assert.equal(orderRes.status, 200);
    assert.equal(orderRes.json.mode, 'razorpay');
    assert.equal(orderRes.json.orderId, 'order_TestOrder001');
    assert.equal(orderRes.json.amount, 39900);
    assert.equal(orderRes.json.currency, 'INR');

    // 4. Forged Razorpay signature is rejected (400)
    const badVerify = await request(srv.baseUrl, '/api/checkout/razorpay/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: rzpSessionCookie },
      body: JSON.stringify({
        razorpay_order_id: 'order_TestOrder001',
        razorpay_payment_id: 'pay_TestPay001',
        razorpay_signature: 'deadbeef'
      })
    });
    assert.equal(badVerify.status, 400);

    // 5. Valid HMAC-SHA256 payment signature issues license & unlocks downloads
    const validSig = crypto
      .createHmac('sha256', keySecret)
      .update('order_TestOrder001|pay_TestPay001')
      .digest('hex');

    const okVerify = await request(srv.baseUrl, '/api/checkout/razorpay/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: rzpSessionCookie },
      body: JSON.stringify({
        razorpay_order_id: 'order_TestOrder001',
        razorpay_payment_id: 'pay_TestPay001',
        razorpay_signature: validSig,
        email: 'buyer@framevault.in'
      })
    });
    assert.equal(okVerify.status, 200);
    assert.equal(okVerify.json.unlocked, true);
    assert.equal(okVerify.json.method, 'razorpay');
    assert.ok(okVerify.json.licenseKey.startsWith('OK-PRO-'));
    assert.equal(okVerify.json.enablingKey, okVerify.json.licenseKey);
    const cookieHeader = String(okVerify.headers['set-cookie'] || '').split(';')[0];
    assert.ok(cookieHeader.includes('ok_access='));

    // 6. Webhook: invalid signature rejected (400)
    const capturePayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_WebhookPay002',
            order_id: 'order_WebhookOrder002',
            amount: 39900,
            currency: 'INR',
            email: 'webhookbuyer@framevault.in'
          }
        }
      }
    });
    const badWh = await request(srv.baseUrl, '/api/webhooks/razorpay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Razorpay-Signature': 'invalid'
      },
      body: capturePayload
    });
    assert.equal(badWh.status, 400);

    // 7. Webhook: valid payment.captured fulfills & duplicate is idempotent
    const captureSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(capturePayload, 'utf8')
      .digest('hex');

    const okWh = await request(srv.baseUrl, '/api/webhooks/razorpay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Razorpay-Signature': captureSig,
        'X-Razorpay-Event-Id': 'evt_rzp_capture_002'
      },
      body: capturePayload
    });
    assert.equal(okWh.status, 200);
    assert.equal(okWh.json.received, true);
    assert.ok(srv.db.findLicenseByExternalId('order_WebhookOrder002')?.active);

    const dupWh = await request(srv.baseUrl, '/api/webhooks/razorpay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Razorpay-Signature': captureSig,
        'X-Razorpay-Event-Id': 'evt_rzp_capture_002'
      },
      body: capturePayload
    });
    assert.equal(dupWh.status, 200);
    assert.equal(dupWh.json.duplicate, true);

    // 8. Webhook: refund.processed revokes the license immediately
    const refundPayload = JSON.stringify({
      event: 'refund.processed',
      payload: {
        refund: {
          entity: {
            id: 'rfnd_Test001',
            payment_id: 'pay_TestPay001'
          }
        }
      }
    });
    const refundSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(refundPayload, 'utf8')
      .digest('hex');

    const refundRes = await request(srv.baseUrl, '/api/webhooks/razorpay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Razorpay-Signature': refundSig,
        'X-Razorpay-Event-Id': 'evt_rzp_refund_001'
      },
      body: refundPayload
    });
    assert.equal(refundRes.status, 200);

    const afterRefund = await request(srv.baseUrl, '/api/access-status', {
      headers: { Cookie: cookieHeader }
    });
    assert.equal(afterRefund.json.unlocked, false);
  } finally {
    await srv.close();
  }
});

test('Remote Streamable HTTP MCP (/api/mcp) requires license Bearer key and serves remote config when PUBLIC_URL is set', async () => {
  const srv = await startTestServer({
    NODE_ENV: 'development',
    PUBLIC_URL: 'https://framevault.dev'
  });

  try {
    // 1. Unauthenticated /api/mcp request is rejected with 401
    const unauthRes = await request(srv.baseUrl, '/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' })
    });
    assert.equal(unauthRes.status, 401);

    // 2. Issue a paid license
    const { license } = srv.db.issueLicense({
      email: 'remote@framevault.dev',
      method: 'razorpay',
      externalId: 'order_remote_mcp_1',
      paymentIntentId: 'pay_remote_mcp_1'
    });

    // 3. Authenticated initialize + tools/list + get_component (tsx) + resources/read
    const initRes = await request(srv.baseUrl, '/api/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${license.licenseKey}`
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' })
    });
    assert.equal(initRes.status, 200);
    assert.equal(initRes.json.result.serverInfo.name, 'framevault-ui-mcp');

    const getTsxRes = await request(srv.baseUrl, '/api/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${license.licenseKey}`
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: { name: 'get_component', arguments: { id: 'orbs/orb-1', format: 'tsx' } }
      })
    });
    assert.equal(getTsxRes.status, 200);
    assert.match(getTsxRes.json.result.content[0].text, /export function Orb1/);

    const guideRes = await request(srv.baseUrl, '/api/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${license.licenseKey}`
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'resources/read',
        params: { uri: 'ui://guidelines/design-system' }
      })
    });
    assert.equal(guideRes.status, 200);
    assert.match(guideRes.json.result.contents[0].text, /FrameVault UI Design System Guidelines/);

    // 4. Paid /api/mcp-info returns universal remote URL config (no local C:\ paths!)
    const restoreRes = await request(srv.baseUrl, '/api/license/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey: license.licenseKey, email: 'remote@framevault.dev' })
    });
    const cookie = String(restoreRes.headers['set-cookie'] || '').split(';')[0];

    const mcpInfoRes = await request(srv.baseUrl, '/api/mcp-info', {
      headers: { Cookie: cookie }
    });
    assert.equal(mcpInfoRes.status, 200);
    assert.equal(mcpInfoRes.json.transport, 'streamable-http');
    assert.equal(mcpInfoRes.json.remoteMcpUrl, 'https://framevault.dev/api/mcp');
    assert.match(mcpInfoRes.json.configs.claude.json, /https:\/\/framevault\.dev\/api\/mcp/);
    assert.match(mcpInfoRes.json.configs.claude.json, new RegExp(license.licenseKey));
  } finally {
    await srv.close();
  }
});

test('Turso cloud SQLite sync persists licenses & revocations across ephemeral Render Free Tier restarts', async () => {
  const http = require('node:http');
  const { DatabaseSync } = require('node:sqlite');

  // Mock Turso Hrana HTTP v2 server backed by an in-memory SQLite DB
  const cloudDb = new DatabaseSync(':memory:');
  const expectedToken = 'turso_test_token_abc123';

  const mockTurso = http.createServer((req, res) => {
    if (req.url !== '/v2/pipeline' || req.method !== 'POST') {
      res.writeHead(404);
      return res.end('not found');
    }
    if (req.headers.authorization !== `Bearer ${expectedToken}`) {
      res.writeHead(401);
      return res.end('unauthorized');
    }
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const results = [];
      for (const item of body.requests || []) {
        if (item.type === 'close') {
          results.push({ type: 'ok', response: { type: 'close' } });
          continue;
        }
        const sql = item.stmt.sql;
        const args = (item.stmt.args || []).map(a => {
          if (a.type === 'null') return null;
          if (a.type === 'integer') return Number(a.value);
          if (a.type === 'float') return Number(a.value);
          return a.value;
        });
        try {
          if (/^\s*SELECT\b/i.test(sql)) {
            const rows = cloudDb.prepare(sql).all(...args);
            const colNames = rows.length > 0 ? Object.keys(rows[0]) : [];
            results.push({
              type: 'ok',
              response: {
                type: 'execute',
                result: {
                  cols: colNames.map(name => ({ name })),
                  rows: rows.map(r =>
                    colNames.map(c => {
                      const v = r[c];
                      if (v === null || v === undefined) return { type: 'null' };
                      if (typeof v === 'number') return { type: 'integer', value: String(v) };
                      return { type: 'text', value: String(v) };
                    })
                  )
                }
              }
            });
          } else {
            if (args.length > 0) cloudDb.prepare(sql).run(...args);
            else cloudDb.exec(sql);
            results.push({
              type: 'ok',
              response: { type: 'execute', result: { cols: [], rows: [] } }
            });
          }
        } catch (err) {
          results.push({ type: 'error', error: { message: err.message } });
        }
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ results }));
    });
  });

  await new Promise(resolve => mockTurso.listen(0, '127.0.0.1', resolve));
  const { port } = mockTurso.address();
  const tursoUrl = `http://127.0.0.1:${port}`;

  try {
    // Boot #1: fresh ephemeral :memory: DB issues 2 licenses and revokes 1
    const srv1 = await startTestServer({
      TURSO_DATABASE_URL: tursoUrl,
      TURSO_AUTH_TOKEN: expectedToken
    });
    await srv1.db.ready;
    const lic1 = srv1.db.issueLicense({
      email: 'kept@framevault.dev',
      method: 'razorpay',
      externalId: 'order_turso_1',
      paymentIntentId: 'pay_turso_1'
    }).license;
    const lic2 = srv1.db.issueLicense({
      email: 'refunded@framevault.dev',
      method: 'razorpay',
      externalId: 'order_turso_2',
      paymentIntentId: 'pay_turso_2'
    }).license;
    srv1.db.revokeLicenseByPaymentIntent('pay_turso_2');
    await srv1.db.flush();
    await srv1.close();

    // Boot #2: brand-new empty :memory: DB (simulating Render Free Tier wipe) hydrates from Turso
    const srv2 = await startTestServer({
      TURSO_DATABASE_URL: tursoUrl,
      TURSO_AUTH_TOKEN: expectedToken
    });
    const hydrateInfo = await srv2.db.ready;
    assert.equal(hydrateInfo.hydrated, true);
    assert.equal(hydrateInfo.licenseCount, 2);

    const restored1 = srv2.db.findActiveLicenseByKey(lic1.licenseKey);
    assert.ok(restored1, 'Paid license should survive ephemeral container wipe via Turso');
    assert.equal(restored1.email, 'kept@framevault.dev');

    const restored2 = srv2.db.findActiveLicenseByKey(lic2.licenseKey);
    assert.equal(restored2, null, 'Revoked license must remain revoked after Turso hydration');

    const health = await request(srv2.baseUrl, '/api/health');
    assert.equal(health.json.db, 'sqlite+turso');
    assert.equal(health.json.tursoHydrated, true);

    await srv2.close();
  } finally {
    mockTurso.close();
    cloudDb.close();
  }
});

test('OWNER_LICENSE_KEY unlocks all paid features in production without exposing the raw secret', async () => {
  const secretOwnerKey = 'FV-OWNER-PRIVATE-TEST-2026';
  const srv = await startTestServer({
    NODE_ENV: 'production',
    OWNER_LICENSE_KEY: secretOwnerKey,
    RAZORPAY_KEY_ID: 'rzp_live_dummy',
    RAZORPAY_KEY_SECRET: 'rzp_secret_dummy'
  });
  try {
    // Wrong key stays rejected
    const badRes = await request(srv.baseUrl, '/api/license/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey: 'WRONG-OWNER-KEY-999' })
    });
    assert.equal(badRes.status, 400);

    // Valid owner key unlocks via /api/license/restore and masks key in response
    const unlockRes = await request(srv.baseUrl, '/api/license/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey: secretOwnerKey })
    });
    assert.equal(unlockRes.status, 200);
    assert.equal(unlockRes.json.unlocked, true);
    assert.equal(unlockRes.json.licenseKey, 'OWNER-ACCESS');
    assert.equal(unlockRes.json.method, 'owner-key');

    const cookie = extractCookie(unlockRes.headers['set-cookie']);
    assert.ok(cookie.startsWith('ok_access='));

    // /api/access-status confirms unlocked & masked key
    const statusRes = await request(srv.baseUrl, '/api/access-status', {
      headers: { Cookie: cookie }
    });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.json.unlocked, true);
    assert.equal(statusRes.json.licenseKey, 'OWNER-ACCESS');

    // Paid /api/source endpoint succeeds with owner cookie (HTML & Framer Code Component)
    const srcRes = await request(srv.baseUrl, '/api/source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ id: 'backgrounds__background-151', format: 'html' })
    });
    assert.equal(srcRes.status, 200);
    assert.ok(srcRes.json.code.includes('Background 151'));

    const framerRes = await request(srv.baseUrl, '/api/source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ id: 'orbs__orb-1', format: 'framer' })
    });
    assert.equal(framerRes.status, 200);
    assert.equal(framerRes.json.format, 'framer');
    assert.ok(framerRes.json.filename.endsWith('.framer.tsx'));
    assert.ok(framerRes.json.code.includes("from 'framer'"));
    assert.ok(framerRes.json.code.includes('@framerSupportedLayoutWidth'));
    assert.ok(framerRes.json.code.includes('addPropertyControls('));

    // Remote MCP Bearer auth also accepts owner key & Codex Streamable HTTP methods
    const getRes = await request(srv.baseUrl, '/api/mcp', { method: 'GET' });
    assert.equal(getRes.status, 405);
    const delRes = await request(srv.baseUrl, '/api/mcp', { method: 'DELETE' });
    assert.equal(delRes.status, 204);

    const initRes = await request(srv.baseUrl, '/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secretOwnerKey}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18' } })
    });
    assert.equal(initRes.status, 200);
    assert.equal(initRes.json.result?.protocolVersion, '2025-06-18');

    const promptsRes = await request(srv.baseUrl, '/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secretOwnerKey}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'prompts/list', params: {} })
    });
    assert.equal(promptsRes.status, 200);
    assert.ok(Array.isArray(promptsRes.json.result?.prompts));

    const mcpRes = await request(srv.baseUrl, '/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secretOwnerKey}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
    });
    assert.equal(mcpRes.status, 200);
    assert.ok(Array.isArray(mcpRes.json.result?.tools));
  } finally {
    await srv.close();
  }
});

test('Figma Plugin API (/api/figma-plugin/*) supports CORS, Bearer auth, live preview bundle, and TSX code', async () => {
  const secretOwnerKey = 'FV-OWNER-FIGMA-PLUGIN-TEST-9999';
  const srv = await startTestServer({
    NODE_ENV: 'production',
    OWNER_LICENSE_KEY: secretOwnerKey,
    PUBLIC_URL: 'https://framevault-qtim.onrender.com'
  });

  try {
    // 1. CORS preflight succeeds for Figma null-origin iframe
    const preflight = await request(srv.baseUrl, '/api/figma-plugin/catalog', {
      method: 'OPTIONS'
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers['access-control-allow-origin'], '*');

    // 2. Unauthorized without Bearer license key returns 401 with CORS header
    const unauth = await request(srv.baseUrl, '/api/figma-plugin/verify');
    assert.equal(unauth.status, 401);
    assert.equal(unauth.headers['access-control-allow-origin'], '*');

    // 3. Authorized /verify succeeds and returns MCP URL + count
    const authHeaders = { Authorization: `Bearer ${secretOwnerKey}` };
    const verifyRes = await request(srv.baseUrl, '/api/figma-plugin/verify', { headers: authHeaders });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.json.unlocked, true);
    assert.equal(verifyRes.json.mcpUrl, 'https://framevault-qtim.onrender.com/api/mcp');
    assert.ok(verifyRes.json.totalComponents >= 50);

    // 4. /catalog returns searchable items + sections
    const catRes = await request(srv.baseUrl, '/api/figma-plugin/catalog', { headers: authHeaders });
    assert.equal(catRes.status, 200);
    assert.ok(Array.isArray(catRes.json.components) && catRes.json.components.length >= 50);
    const sample = catRes.json.components[0];

    // 5. /preview/:id returns live previewHtml with <base href> & preserveDrawingBuffer
    const prevRes = await request(srv.baseUrl, `/api/figma-plugin/preview/${encodeURIComponent(sample.id)}`, {
      headers: authHeaders
    });
    assert.equal(prevRes.status, 200);
    assert.ok(prevRes.json.previewHtml.includes('<base href="https://framevault-qtim.onrender.com/'));
    assert.ok(prevRes.json.previewHtml.includes('preserveDrawingBuffer'));

    // 6. /code/:id?format=tsx returns valid React TSX source
    const codeRes = await request(srv.baseUrl, `/api/figma-plugin/code/${encodeURIComponent(sample.id)}?format=tsx`, {
      headers: authHeaders
    });
    assert.equal(codeRes.status, 200);
    assert.equal(codeRes.json.format, 'tsx');
    assert.ok(codeRes.json.code.includes("import React"));
  } finally {
    await srv.close();
  }
});

test('Email sign-up, sign-in, session verification, license auto-restore, and sign-out', async () => {
  const srv = await startTestServer({
    NODE_ENV: 'development',
    GOOGLE_CLIENT_ID: '',
    GOOGLE_CLIENT_SECRET: ''
  });
  try {
    // 1. Unauthenticated /api/auth/me
    const meAnon = await request(srv.baseUrl, '/api/auth/me');
    assert.equal(meAnon.status, 200);
    assert.equal(meAnon.json.authenticated, false);
    assert.equal(meAnon.json.user, null);
    assert.equal(meAnon.json.googleAuthConfigured, false);

    // 2. Google OAuth returns 503 when unconfigured
    const googleUnconf = await request(srv.baseUrl, '/api/auth/google');
    assert.equal(googleUnconf.status, 503);

    // 3. Validation errors on signup
    const badEmail = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: 'password123' })
    });
    assert.equal(badEmail.status, 400);

    const shortPw = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@framevault.dev', password: 'short' })
    });
    assert.equal(shortPw.status, 400);

    // Pre-issue a license for alice@framevault.dev to verify auto-restore on sign-up
    srv.db.issueLicense({
      email: 'alice@framevault.dev',
      amountCents: 499,
      currency: 'usd',
      method: 'demo-card'
    });

    // 4. Successful signup sets ok_session + ok_access cookies
    const signupRes = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'Alice@FrameVault.dev',
        password: 'super-secret-password',
        name: 'Alice Dev'
      })
    });
    assert.equal(signupRes.status, 201);
    assert.equal(signupRes.json.authenticated, true);
    assert.equal(signupRes.json.user.email, 'alice@framevault.dev');
    assert.equal(signupRes.json.user.name, 'Alice Dev');
    assert.equal(signupRes.json.user.provider, 'email');
    assert.equal(signupRes.json.licenseUnlocked, true);

    const setCookies = Array.isArray(signupRes.headers['set-cookie'])
      ? signupRes.headers['set-cookie']
      : [signupRes.headers['set-cookie']];
    const sessionCookie = setCookies.find(c => c.startsWith('ok_session='))?.split(';')[0];
    const accessCookie = setCookies.find(c => c.startsWith('ok_access='))?.split(';')[0];
    assert.ok(sessionCookie, 'Expected ok_session cookie');
    assert.ok(accessCookie, 'Expected ok_access cookie for licensed email');

    // 5. Duplicate signup returns 409
    const dupRes = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@framevault.dev', password: 'another-password' })
    });
    assert.equal(dupRes.status, 409);

    // 6. /api/auth/me and /api/access-status recognize session cookie
    const meAuthed = await request(srv.baseUrl, '/api/auth/me', {
      headers: { Cookie: sessionCookie }
    });
    assert.equal(meAuthed.status, 200);
    assert.equal(meAuthed.json.authenticated, true);
    assert.equal(meAuthed.json.user.email, 'alice@framevault.dev');
    assert.equal(meAuthed.json.hasActiveLicense, true);

    const statusAuthed = await request(srv.baseUrl, '/api/access-status', {
      headers: { Cookie: sessionCookie }
    });
    assert.equal(statusAuthed.status, 200);
    assert.equal(statusAuthed.json.authenticated, true);
    assert.equal(statusAuthed.json.unlocked, true);
    assert.equal(statusAuthed.json.user.email, 'alice@framevault.dev');

    // 7. Login rejects wrong password and succeeds with right password
    const badLogin = await request(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@framevault.dev', password: 'wrong-password' })
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await request(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@framevault.dev', password: 'super-secret-password' })
    });
    assert.equal(goodLogin.status, 200);
    assert.equal(goodLogin.json.authenticated, true);
    assert.equal(goodLogin.json.licenseUnlocked, true);

    // 8. Logout clears session cookie
    const logoutRes = await request(srv.baseUrl, '/api/auth/logout', {
      method: 'POST',
      headers: { Cookie: sessionCookie }
    });
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.json.authenticated, false);
    const cleared = String(logoutRes.headers['set-cookie'] || '');
    assert.ok(cleared.includes('ok_session=') && cleared.includes('Max-Age=0'));
  } finally {
    await srv.close();
  }
});

test('Google OAuth 2.0 flow: CSRF state validation, account creation, and email linking', async () => {
  const srv = await startTestServer(
    {
      NODE_ENV: 'development',
      PUBLIC_URL: 'https://framevault.dev',
      GOOGLE_CLIENT_ID: 'test-google-client-id.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'test-google-client-secret'
    },
    {
      googleAuth: {
        exchangeGoogleCodeForProfile: async ({ code }) => {
          if (code === 'valid-google-code') {
            return {
              googleSub: 'google-sub-123456',
              email: 'guser@gmail.com',
              name: 'Google Designer',
              avatarUrl: 'https://lh3.googleusercontent.com/avatar.png'
            };
          }
          throw new Error('Invalid OAuth code');
        }
      }
    }
  );
  try {
    // 1. /api/auth/google redirects to Google with state + sets ok_oauth_state cookie
    const startRes = await request(srv.baseUrl, '/api/auth/google');
    assert.equal(startRes.status, 302);
    const location = startRes.headers.location || '';
    assert.ok(location.startsWith('https://accounts.google.com/o/oauth2/v2/auth?'));
    const parsedLoc = new URL(location);
    const state = parsedLoc.searchParams.get('state');
    assert.ok(state && state.length >= 32);
    assert.equal(parsedLoc.searchParams.get('client_id'), 'test-google-client-id.apps.googleusercontent.com');
    assert.equal(parsedLoc.searchParams.get('redirect_uri'), 'https://framevault.dev/api/auth/google/callback');
    const stateCookie = extractCookie(startRes.headers['set-cookie']);
    assert.ok(stateCookie.startsWith('ok_oauth_state='));

    // 2. Callback with mismatched state fails CSRF check
    const badStateRes = await request(
      srv.baseUrl,
      '/api/auth/google/callback?code=valid-google-code&state=tampered-state',
      { headers: { Cookie: stateCookie } }
    );
    assert.equal(badStateRes.status, 302);
    assert.equal(badStateRes.headers.location, '/?auth_error=invalid_state');

    // 3. Callback with valid state + code signs user in and redirects to /?auth=google_success
    const okCb = await request(
      srv.baseUrl,
      `/api/auth/google/callback?code=valid-google-code&state=${encodeURIComponent(state)}`,
      { headers: { Cookie: stateCookie } }
    );
    assert.equal(okCb.status, 302);
    assert.equal(okCb.headers.location, '/?auth=google_success');
    const cbCookies = Array.isArray(okCb.headers['set-cookie'])
      ? okCb.headers['set-cookie']
      : [okCb.headers['set-cookie']];
    const sessionCookie = cbCookies.find(c => c.startsWith('ok_session='))?.split(';')[0];
    assert.ok(sessionCookie, 'Expected ok_session cookie from Google callback');

    // 4. Verify authenticated Google user via /api/auth/me
    const meRes = await request(srv.baseUrl, '/api/auth/me', {
      headers: { Cookie: sessionCookie }
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.json.authenticated, true);
    assert.equal(meRes.json.user.email, 'guser@gmail.com');
    assert.equal(meRes.json.user.name, 'Google Designer');
    assert.equal(meRes.json.user.provider, 'google');
    assert.equal(meRes.json.user.avatarUrl, 'https://lh3.googleusercontent.com/avatar.png');

    // 5. Email/password login on Google-only user returns helpful 401 message
    const pwAttempt = await request(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'guser@gmail.com', password: 'some-password' })
    });
    assert.equal(pwAttempt.status, 401);
    assert.match(pwAttempt.json.error, /Google/i);
  } finally {
    await srv.close();
  }
});

test('Signed-in free users get 3 distinct components per day (HTML, TSX, Figma) and unlimited after $4.99 purchase', async () => {
  const srv = await startTestServer({ NODE_ENV: 'development' });
  try {
    // Sign up a free user
    const signup = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'freeuser@framevault.dev',
        password: 'free-user-password-123',
        name: 'Free User'
      })
    });
    assert.equal(signup.status, 201);
    assert.equal(signup.json.dailyUsage.limit, 3);
    assert.equal(signup.json.dailyUsage.remaining, 3);
    const sessionCookie = extractCookie(signup.headers['set-cookie']);

    const compIds = srv.catalog.components.slice(0, 4).map(c => c.id);
    assert.equal(compIds.length, 4);

    // Component #1 via /api/figma (consumes 1/3)
    const fig1 = await request(srv.baseUrl, '/api/figma', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ id: compIds[0], preset: 'desktop' })
    });
    assert.equal(fig1.status, 200);
    assert.match(fig1.json.svg, /^<svg /);
    assert.equal(fig1.json.dailyUsage.used, 1);
    assert.equal(fig1.json.dailyUsage.remaining, 2);

    // Re-using Component #1 via /api/export-figma and /api/source does NOT burn another slot
    const fig1Dl = await request(srv.baseUrl, '/api/export-figma', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ id: compIds[0], format: 'svg' })
    });
    assert.equal(fig1Dl.status, 200);
    assert.equal(fig1Dl.headers['x-daily-usage-used'], '1');
    assert.equal(fig1Dl.headers['x-daily-usage-remaining'], '2');

    // Component #2 via /api/source (consumes 2/3)
    const src2 = await request(srv.baseUrl, '/api/source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ id: compIds[1], format: 'tsx' })
    });
    assert.equal(src2.status, 200);
    assert.equal(src2.json.dailyUsage.used, 2);
    assert.equal(src2.json.dailyUsage.remaining, 1);

    // Component #3 via /api/export-html (consumes 3/3)
    const exp3 = await request(srv.baseUrl, '/api/export-html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ id: compIds[2], format: 'html' })
    });
    assert.equal(exp3.status, 200);
    assert.equal(exp3.headers['x-daily-usage-used'], '3');
    assert.equal(exp3.headers['x-daily-usage-remaining'], '0');

    // Component #4 is blocked with 402 dailyLimitReached
    const blocked4 = await request(srv.baseUrl, '/api/figma', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ id: compIds[3] })
    });
    assert.equal(blocked4.status, 402);
    assert.equal(blocked4.json.dailyLimitReached, true);
    assert.equal(blocked4.json.dailyUsage.remaining, 0);

    // After purchasing ($4.99 subscription), Component #4 unlocks immediately
    const payRes = await request(srv.baseUrl, '/api/checkout/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({
        cardholder: 'Free User',
        cardNumber: '4242 4242 4242 4242',
        expiry: '12 / 28',
        cvc: '424'
      })
    });
    assert.equal(payRes.status, 200);
    const accessCookie = extractCookie(payRes.headers['set-cookie']);

    const unlocked4 = await request(srv.baseUrl, '/api/figma', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: `${sessionCookie}; ${accessCookie}` },
      body: JSON.stringify({ id: compIds[3] })
    });
    assert.equal(unlocked4.status, 200);
    assert.equal(unlocked4.json.dailyUsage, null);
  } finally {
    await srv.close();
  }
});

test('CLI Registry (/api/cli/install & /r/*) supports pnpm, npm, yarn, bun with shadcn registry-item schema and paywall protection', async () => {
  const srv = await startTestServer({
    nodeEnv: 'development',
    demoCheckoutEnabled: true,
    stripeSecretKey: '',
    razorpayKeyId: '',
    razorpayKeySecret: ''
  });
  try {
    // 1. /r/index.json exposes metadata only (no htmlSource leak)
    const indexRes = await request(srv.baseUrl, '/r/index.json');
    assert.equal(indexRes.status, 200);
    assert.equal(indexRes.json.$schema, 'https://ui.shadcn.com/schema/registry.json');
    assert.ok(Array.isArray(indexRes.json.items) && indexRes.json.items.length > 0);
    assert.equal(indexRes.text.includes('htmlSource'), false);

    const firstItem = indexRes.json.items[0];
    const compId = firstItem.meta.id;
    const slug = firstItem.name;

    // 2. Unauthenticated POST /api/cli/install and GET /r/:slug.json are rejected
    const unauthInstall = await request(srv.baseUrl, '/api/cli/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: compId })
    });
    assert.equal(unauthInstall.status, 402);

    const unauthDirect = await request(srv.baseUrl, `/r/${slug}.json`);
    assert.equal(unauthDirect.status, 401);

    // 3. Sign up and purchase Complete License
    const signup = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'cli-tester@example.com', password: 'password123', name: 'CLI Tester' })
    });
    assert.equal(signup.status, 201);
    const sessionCookie = extractCookie(signup.headers['set-cookie'], 'ok_session');

    // Free signed-in user can generate CLI commands (counts toward 3/day)
    const freeInstall = await request(srv.baseUrl, '/api/cli/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ id: compId })
    });
    assert.equal(freeInstall.status, 200);
    assert.equal(freeInstall.json.slug, slug);
    assert.ok(freeInstall.json.commands.pnpm.startsWith('pnpm dlx shadcn@latest add '));
    assert.ok(freeInstall.json.commands.npm.startsWith('npx shadcn@latest add '));
    assert.ok(freeInstall.json.commands.yarn.startsWith('yarn dlx shadcn@latest add '));
    assert.ok(freeInstall.json.commands.bun.startsWith('bunx --bun shadcn@latest add '));
    assert.equal(freeInstall.json.dailyUsage.used, 1);

    // 4. Fetching the generated token URL returns a valid shadcn registry-item with React TSX content
    const registryPath = new URL(freeInstall.json.registryUrl).pathname;
    const itemRes = await request(srv.baseUrl, registryPath);
    assert.equal(itemRes.status, 200);
    assert.equal(itemRes.json.$schema, 'https://ui.shadcn.com/schema/registry-item.json');
    assert.equal(itemRes.json.name, slug);
    assert.equal(itemRes.json.type, 'registry:component');
    assert.ok(Array.isArray(itemRes.json.files) && itemRes.json.files.length === 1);
    assert.ok(itemRes.json.files[0].target.startsWith('components/framevault/'));
    assert.ok(itemRes.json.files[0].content.includes('export function'));

    // 5. Direct /r/:slug.json works with Bearer license key after checkout
    const payRes = await request(srv.baseUrl, '/api/checkout/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({
        cardholder: 'CLI Tester',
        cardNumber: '4242 4242 4242 4242',
        expiry: '12 / 28',
        cvc: '424'
      })
    });
    assert.equal(payRes.status, 200);
    const licenseKey = payRes.json.licenseKey;

    const bearerItem = await request(srv.baseUrl, `/r/${slug}.json`, {
      headers: { Authorization: `Bearer ${licenseKey}` }
    });
    assert.equal(bearerItem.status, 200);
    assert.equal(bearerItem.json.name, slug);
    assert.ok(bearerItem.json.files[0].content.includes('export function'));
  } finally {
    await srv.close();
  }
});

test('Affiliate program: random link generation, click tracking, 40% commission on paid checkout, self-referral guard, and payout management', async () => {
  const srv = await startTestServer({
    NODE_ENV: 'development',
    STRIPE_SECRET_KEY: '',
    STRIPE_WEBHOOK_SECRET: '',
    RAZORPAY_KEY_ID: '',
    RAZORPAY_KEY_SECRET: '',
    RAZORPAY_WEBHOOK_SECRET: '',
    LICENSE_PRICE_CENTS: '499',
    LICENSE_CURRENCY: 'USD',
    OWNER_LICENSE_KEY: 'owner-aff-secret-key'
  });

  try {
    // 1. Public /affiliate page serves HTML with 40% commission program
    const pageRes = await request(srv.baseUrl, '/affiliate');
    assert.equal(pageRes.status, 200);
    assert.ok(pageRes.text.includes('40%'));
    assert.ok(pageRes.text.includes('Generate Random Link'));

    // 2. Creator signs up and generates two distinct random affiliate links
    const creatorSignup = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Creator One',
        email: 'creator@example.com',
        password: 'password123'
      })
    });
    assert.equal(creatorSignup.status, 201);
    const creatorCookie = extractCookie(creatorSignup.headers['set-cookie'], 'ok_session');

    const link1Res = await request(srv.baseUrl, '/api/affiliate/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: creatorCookie },
      body: JSON.stringify({ label: 'YouTube Description' })
    });
    assert.equal(link1Res.status, 201);
    const link1 = link1Res.json.link;
    assert.ok(link1.code.startsWith('fv_'));
    assert.equal(link1.commissionRate, 0.4);
    assert.ok(link1.url.endsWith(`/ref/${link1.code}`));

    const link2Res = await request(srv.baseUrl, '/api/affiliate/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: creatorCookie },
      body: JSON.stringify({ label: 'X Thread' })
    });
    assert.equal(link2Res.status, 201);
    const link2 = link2Res.json.link;
    assert.notEqual(link1.code, link2.code, 'Generated links must be random and unique');

    // 3. Visitor clicks /ref/<code> -> gets 302 redirect + signed ok_ref cookie
    const refRes = await request(srv.baseUrl, `/ref/${link1.code}`);
    assert.equal(refRes.status, 302);
    assert.equal(refRes.headers.location, '/');
    const refCookie = extractCookie(refRes.headers['set-cookie'], 'ok_ref');
    assert.ok(refCookie && refCookie.startsWith('ok_ref='));

    // 4. Referred customer signs up and completes paid checkout ($4.99 = 499 cents)
    const buyerSignup = await request(srv.baseUrl, '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: refCookie },
      body: JSON.stringify({
        name: 'Paid Customer',
        email: 'buyer@example.com',
        password: 'password123'
      })
    });
    assert.equal(buyerSignup.status, 201);
    const buyerCookie = extractCookie(buyerSignup.headers['set-cookie'], 'ok_session');

    const checkoutRes = await request(srv.baseUrl, '/api/checkout/complete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${buyerCookie}; ${refCookie}`
      },
      body: JSON.stringify({
        cardholder: 'Paid Customer',
        cardNumber: '4242 4242 4242 4242',
        expiry: '12 / 28',
        cvc: '424'
      })
    });
    assert.equal(checkoutRes.status, 200);
    assert.equal(checkoutRes.json.unlocked, true);

    // 5. Self-referral guard: creator buying with their own referral cookie should NOT earn commission
    const selfPayRes = await request(srv.baseUrl, '/api/checkout/complete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${creatorCookie}; ${refCookie}`
      },
      body: JSON.stringify({
        cardholder: 'Creator One',
        cardNumber: '4242 4242 4242 4242',
        expiry: '12 / 28',
        cvc: '424'
      })
    });
    assert.equal(selfPayRes.status, 200);

    // 6. Creator dashboard shows 1 click, 1 conversion, and 40% commission (Math.round(499 * 0.4) = 200 cents)
    const dashRes = await request(srv.baseUrl, '/api/affiliate/me', {
      headers: { Cookie: creatorCookie }
    });
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.json.authenticated, true);
    assert.equal(dashRes.json.commissionRate, 0.4);
    assert.equal(dashRes.json.stats.totalLinks, 2);
    assert.equal(dashRes.json.stats.totalClicks, 1);
    assert.equal(dashRes.json.stats.totalConversions, 1);
    assert.equal(dashRes.json.stats.pendingCents, 200);
    assert.equal(dashRes.json.stats.totalEarnedCents, 200);
    assert.equal(dashRes.json.referrals.length, 1);
    assert.equal(dashRes.json.referrals[0].commissionCents, 200);
    assert.equal(dashRes.json.referrals[0].status, 'pending');

    // 7. Creator saves payout profile
    const payoutRes = await request(srv.baseUrl, '/api/affiliate/payout-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: creatorCookie },
      body: JSON.stringify({ payoutMethod: 'paypal', payoutDetails: 'creator@example.com' })
    });
    assert.equal(payoutRes.status, 200);
    assert.equal(payoutRes.json.payoutProfile.payoutMethod, 'paypal');

    // 8. Non-owner requests to /api/admin/affiliates are strictly rejected with 401
    const unauthAdminRes = await request(srv.baseUrl, '/api/admin/affiliates', {
      headers: { Cookie: creatorCookie }
    });
    assert.equal(unauthAdminRes.status, 401);

    const wrongKeyAdminRes = await request(srv.baseUrl, '/api/admin/affiliates', {
      headers: { 'x-owner-key': 'wrong-key' }
    });
    assert.equal(wrongKeyAdminRes.status, 401);

    // Owner console HTML includes the private Affiliate Payouts tab
    const ownerConsoleRes = await request(srv.baseUrl, '/analytics');
    assert.equal(ownerConsoleRes.status, 200);
    assert.ok(ownerConsoleRes.text.includes('Affiliate Payouts'));

    // Owner can view admin overview and mark referral as paid
    const adminRes = await request(srv.baseUrl, '/api/admin/affiliates', {
      headers: { 'x-owner-key': 'owner-aff-secret-key' }
    });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.json.summary.totalConversions, 1);
    assert.equal(adminRes.json.summary.pendingCents, 200);

    const referralId = adminRes.json.referrals[0].referralId;
    const markPaidRes = await request(srv.baseUrl, '/api/admin/affiliates/mark-paid', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-owner-key': 'owner-aff-secret-key' },
      body: JSON.stringify({ referralId })
    });
    assert.equal(markPaidRes.status, 200);
    assert.equal(markPaidRes.json.referral.status, 'paid');

    const dashAfterPaid = await request(srv.baseUrl, '/api/affiliate/me', {
      headers: { Cookie: creatorCookie }
    });
    assert.equal(dashAfterPaid.json.stats.pendingCents, 0);
    assert.equal(dashAfterPaid.json.stats.paidCents, 200);

    // 9. Creator can delete an unused link
    const delRes = await request(srv.baseUrl, `/api/affiliate/links/${link2.code}`, {
      method: 'DELETE',
      headers: { Cookie: creatorCookie }
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.deleted, true);
  } finally {
    await srv.close();
  }
});

test('Segment landing pages (/for, /segments, /for/*) and shared assets serve cleanly', async () => {
  const srv = await startTestServer();
  try {
    const routes = [
      ['/for', 'Five tailored workflows'],
      ['/segments', 'Five tailored workflows'],
      ['/solutions/', 'Five tailored workflows'],
      ['/for/vibe-coders', 'generic AI slop'],
      ['/for/developers', 'shadcn CLI'],
      ['/for/designers', 'Parametric Studio'],
      ['/for/agencies', 'Awwwards-level'],
      ['/for/founders', 'Series-A funded'],
      ['/landing.css', '--seg-accent'],
      ['/landing.js', 'calcClientSites']
    ];

    for (const [route, expectedSnippet] of routes) {
      const res = await request(srv.baseUrl, route);
      assert.equal(res.status, 200, `Expected 200 for ${route}, got ${res.status}`);
      assert.ok(
        res.text.includes(expectedSnippet),
        `Expected ${route} to include "${expectedSnippet}"`
      );
    }
  } finally {
    await srv.close();
  }
});

test('SEO sitemap.xml and robots.txt serve valid XML/text and canonical public URLs', async () => {
  const srv = await startTestServer();
  try {
    const sitemapRes = await request(srv.baseUrl, '/sitemap.xml');
    assert.equal(sitemapRes.status, 200);
    assert.match(String(sitemapRes.headers['content-type'] || ''), /application\/xml/i);
    assert.ok(sitemapRes.text.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(sitemapRes.text.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));

    const expectedLocs = [
      'https://framevault.cloud/',
      'https://framevault.cloud/for',
      'https://framevault.cloud/for/vibe-coders',
      'https://framevault.cloud/for/developers',
      'https://framevault.cloud/for/designers',
      'https://framevault.cloud/for/agencies',
      'https://framevault.cloud/for/founders',
      'https://framevault.cloud/affiliate',
      'https://framevault.cloud/privacy'
    ];
    for (const loc of expectedLocs) {
      assert.ok(sitemapRes.text.includes(`<loc>${loc}</loc>`), `Missing ${loc} in sitemap.xml`);
      const routePath = new URL(loc).pathname;
      const pageRes = await request(srv.baseUrl, routePath);
      assert.equal(pageRes.status, 200, `Expected 200 for sitemap route ${routePath}`);
      assert.ok(
        pageRes.text.includes(`<link rel="canonical" href="${loc}">`),
        `Expected canonical tag on ${routePath}`
      );
    }

    const robotsRes = await request(srv.baseUrl, '/robots.txt');
    assert.equal(robotsRes.status, 200);
    assert.match(String(robotsRes.headers['content-type'] || ''), /text\/plain/i);
    assert.ok(robotsRes.text.includes('Sitemap: https://framevault.cloud/sitemap.xml'));

    const gscFileRes = await request(srv.baseUrl, '/googlea24b85eeeb734ea0.html');
    assert.equal(gscFileRes.status, 200);
    assert.equal(gscFileRes.text.trim(), 'google-site-verification: googlea24b85eeeb734ea0.html');

    const homeRes = await request(srv.baseUrl, '/');
    assert.ok(homeRes.text.includes('name="google-site-verification" content="s9E5KZMuqjCIHeSUUEAg2GDAeqsC_bNpGmIBcZO19RY"'));
  } finally {
    await srv.close();
  }
});

test('Dedicated /category/:section and /components/:slug SSR pages, canonical redirects, dynamic sitemap, and Pages/Visit analytics', async () => {
  const srv = await startTestServer({ OWNER_LICENSE_KEY: 'owner-secret-key-for-analytics-test' });
  try {
    // 1. Category SSR route (/category/orbs) serves dedicated title, canonical, JSON-LD, initial route, and component links
    const catRes = await request(srv.baseUrl, '/category/orbs');
    assert.equal(catRes.status, 200);
    assert.match(String(catRes.headers['content-type'] || ''), /text\/html/i);
    assert.ok(catRes.text.includes('<link rel="canonical" href="https://framevault.cloud/category/orbs">'));
    assert.ok(catRes.text.includes('window.__FV_INITIAL_ROUTE__={"type":"category","section":"orbs"}'));
    assert.ok(catRes.text.includes('href="/components/orbs-orb-1"'));
    assert.ok(catRes.text.includes('src="/app.js"'));
    assert.equal(catRes.text.includes('htmlSource'), false);

    // Category spelling alias (/category/carousels) redirects 301 to canonical /category/carasols
    const aliasCatRes = await request(srv.baseUrl, '/category/carousels');
    assert.equal(aliasCatRes.status, 301);
    assert.equal(aliasCatRes.headers.location, '/category/carasols');

    // Unknown category returns 404
    const missingCatRes = await request(srv.baseUrl, '/category/unknown-collection');
    assert.equal(missingCatRes.status, 404);

    // 2. Component SSR route (/components/orbs-orb-1) serves dedicated title, single <h1>, canonical, related links, and zero raw source leak
    const compRes = await request(srv.baseUrl, '/components/orbs-orb-1');
    assert.equal(compRes.status, 200);
    assert.ok(compRes.text.includes('<link rel="canonical" href="https://framevault.cloud/components/orbs-orb-1">'));
    assert.ok(compRes.text.includes('"type":"component","compId":"orbs__orb-1","slug":"orbs-orb-1","section":"orbs"'));
    assert.ok(compRes.text.includes('id="fvComponentSpotlight"'));
    assert.ok(compRes.text.includes('"@type":"SoftwareSourceCode"'));
    assert.ok(compRes.text.includes('href="/category/orbs"'));
    assert.equal((compRes.text.match(/<h1[\s>]/gi) || []).length, 1, 'Expected single semantic <h1> on component detail page');
    assert.equal(compRes.text.includes('gl_FragColor'), false, 'Component SSR page must not leak raw shader/HTML source');

    // Short slug and raw ID aliases redirect 301 to canonical /components/orbs-orb-1
    const shortSlugRes = await request(srv.baseUrl, '/components/orb-1');
    assert.equal(shortSlugRes.status, 301);
    assert.equal(shortSlugRes.headers.location, '/components/orbs-orb-1');

    const rawIdSlugRes = await request(srv.baseUrl, '/components/orbs__orb-1');
    assert.equal(rawIdSlugRes.status, 301);
    assert.equal(rawIdSlugRes.headers.location, '/components/orbs-orb-1');

    // Index paths /category and /components redirect cleanly to /
    const catIndexRes = await request(srv.baseUrl, '/category');
    assert.equal(catIndexRes.status, 302);
    assert.equal(catIndexRes.headers.location, '/');
    const compIndexRes = await request(srv.baseUrl, '/components');
    assert.equal(compIndexRes.status, 302);
    assert.equal(compIndexRes.headers.location, '/');

    // Unknown component slug returns 404
    const missingCompRes = await request(srv.baseUrl, '/components/nonexistent-widget-999');
    assert.equal(missingCompRes.status, 404);

    // 3. Dynamic sitemap.xml includes all /category/* and /components/* canonical URLs
    const sitemapRes = await request(srv.baseUrl, '/sitemap.xml');
    assert.equal(sitemapRes.status, 200);
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/category/orbs</loc>'));
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/category/backgrounds</loc>'));
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/components/orbs-orb-1</loc>'));

    // 4. First-party analytics computes Pages/Visit & topPages across multi-route pushState / standalone visits
    const browserHeaders = {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'
    };
    const visitedPaths = ['/', '/category/orbs', '/components/orbs-orb-1', '/components/orbs-orb-2', '/for/vibe-coders'];
    for (const p of visitedPaths) {
      const evRes = await request(srv.baseUrl, '/api/analytics/event', {
        method: 'POST',
        headers: browserHeaders,
        body: JSON.stringify({ type: 'pageview', path: p })
      });
      assert.equal(evRes.status, 204);
    }

    const adminAnalytics = await request(srv.baseUrl, '/api/admin/analytics?days=7', {
      headers: { 'x-owner-key': 'owner-secret-key-for-analytics-test' }
    });
    assert.equal(adminAnalytics.status, 200);
    assert.equal(adminAnalytics.json.totals.uniqueVisitors, 1);
    assert.equal(adminAnalytics.json.totals.pageviews, 5);
    assert.equal(adminAnalytics.json.totals.pagesPerVisit, 5);
    assert.equal(adminAnalytics.json.topPages.length, 5);
  } finally {
    await srv.close();
  }
});

test('Framer canvas copy-paste bundle, module URL registry, and Framer Plugin API work end-to-end', async () => {
  const ownerKey = 'owner-framer-secret-key-2026';
  const srv = await startTestServer({
    OWNER_LICENSE_KEY: ownerKey,
    PUBLIC_URL: 'https://framevault.cloud'
  });
  try {
    // 1. Unauthenticated /api/framer returns 402
    const lockedRes = await request(srv.baseUrl, '/api/framer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'orbs__orb-1' })
    });
    assert.equal(lockedRes.status, 402);

    // 2. Owner unlocks via /api/license/restore and receives isOwner: true
    const restoreRes = await request(srv.baseUrl, '/api/license/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey: ownerKey })
    });
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.json.unlocked, true);
    assert.equal(restoreRes.json.isOwner, true);
    const ownerCookie = extractCookie(restoreRes.headers['set-cookie']);
    assert.ok(ownerCookie);

    // 3. POST /api/framer returns 14-control .framer.tsx, self-contained embedHtml, and SVG fallback
    const bundleRes = await request(srv.baseUrl, '/api/framer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({ id: 'orbs__orb-1' })
    });
    assert.equal(bundleRes.status, 200);
    assert.equal(bundleRes.json.id, 'orbs__orb-1');
    assert.equal(bundleRes.json.hasModuleUrl, false);
    assert.equal(bundleRes.json.intrinsicWidth, 640);
    assert.equal(bundleRes.json.intrinsicHeight, 640);
    assert.ok(bundleRes.json.tsx.includes('ControlType.Boolean'));
    assert.ok(bundleRes.json.tsx.includes('ControlType.Color'));
    assert.ok(bundleRes.json.tsx.includes('winStore'));
    assert.ok(bundleRes.json.embedHtml.startsWith('<iframe '));
    assert.ok(bundleRes.json.svg.includes('<svg'));

    // Carousel Framer TSX defaults imageBasePath to hosted HTTPS asset URL
    const carouselRes = await request(srv.baseUrl, '/api/framer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({ id: 'carasols__carasol-1' })
    });
    assert.equal(carouselRes.status, 200);
    assert.ok(carouselRes.json.tsx.includes('https://framevault.cloud/designs/carasols/'));

    // 4. Owner syncs Framer Canvas URL via Framer Plugin API (/api/framer-plugin/sync-modules)
    const testModUrl = 'https://framer.com/m/Orb1-AbCd123.js@v1';
    const syncRes = await request(srv.baseUrl, '/api/framer-plugin/sync-modules', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerKey}`
      },
      body: JSON.stringify({
        modules: {
          'orbs__orb-1': testModUrl,
          'orbs__orb-2': 'https://evil.example/not-framer.js'
        }
      })
    });
    assert.equal(syncRes.status, 200);
    assert.equal(syncRes.json.savedCount, 1);
    assert.equal(syncRes.json.totalSynced, 1);
    assert.deepEqual(syncRes.json.invalidIds, ['orbs__orb-2']);

    // 5. Public /api/access-status exposes synced IDs ONLY (never leaking raw module URLs unauthenticated)
    const publicStatus = await request(srv.baseUrl, '/api/access-status');
    assert.equal(publicStatus.status, 200);
    assert.deepEqual(publicStatus.json.framerSyncedIds, ['orbs__orb-1']);
    assert.ok(!JSON.stringify(publicStatus.json).includes('Orb1-AbCd123'));

    // 6. Authenticated /api/framer & /api/source now return the synced framer.com/m/ canvas paste URL
    const syncedBundleRes = await request(srv.baseUrl, '/api/framer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({ id: 'orbs__orb-1' })
    });
    assert.equal(syncedBundleRes.status, 200);
    assert.equal(syncedBundleRes.json.hasModuleUrl, true);
    assert.equal(syncedBundleRes.json.moduleUrl, testModUrl);

    const syncedSourceRes = await request(srv.baseUrl, '/api/source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({ id: 'orbs__orb-1', format: 'framer' })
    });
    assert.equal(syncedSourceRes.status, 200);
    assert.equal(syncedSourceRes.json.moduleUrl, testModUrl);

    // 7. Framer Plugin verify, catalog, preview, and code endpoints work with Bearer license key
    const verifyRes = await request(srv.baseUrl, '/api/framer-plugin/verify', {
      headers: { Authorization: `Bearer ${ownerKey}` }
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.json.unlocked, true);
    assert.equal(verifyRes.json.isOwner, true);
    assert.equal(verifyRes.json.syncedModulesCount, 1);

    const codeRes = await request(srv.baseUrl, '/api/framer-plugin/code/orbs__orb-1', {
      headers: { Authorization: `Bearer ${ownerKey}` }
    });
    assert.equal(codeRes.status, 200);
    assert.equal(codeRes.json.moduleUrl, testModUrl);
    assert.ok(codeRes.json.tsx.includes('addPropertyControls('));
  } finally {
    await srv.close();
  }
});


test('SEO brand disambiguation, framework hubs, MCP docs, workflow guides, dynamic PNG OG images, and sitemap', async () => {
  const srv = await startTestServer();
  try {
    // 1. Homepage brand disambiguation title + SoftwareApplication/WebSite JSON-LD + OG PNG
    const homeRes = await request(srv.baseUrl, '/');
    assert.equal(homeRes.status, 200);
    assert.ok(homeRes.text.includes('<title>FrameVault Cloud — Modern UI Components &amp; MCP Registry for React &amp; Tailwind</title>'));
    assert.ok(homeRes.text.includes('"@type": "SoftwareApplication"'));
    assert.ok(homeRes.text.includes('"applicationCategory": "DeveloperApplication"'));
    assert.ok(homeRes.text.includes('"@type": "WebSite"'));
    assert.ok(homeRes.text.includes('https://framevault.cloud/og/home.png'));

    // 2. Component page unique SEO metadata, indexable install/deps/a11y block, no duplicate OG tags
    const compRes = await request(srv.baseUrl, '/components/orbs-orb-1');
    assert.equal(compRes.status, 200);
    assert.ok(compRes.text.includes('Component for React &amp; Tailwind | FrameVault Cloud</title>'));
    assert.ok(compRes.text.includes('npx shadcn@latest add https://framevault.cloud/r/orbs-orb-1.json'));
    assert.ok(compRes.text.includes('prefers-reduced-motion'));
    assert.ok(compRes.text.includes('https://framevault.cloud/og/components/orbs-orb-1.png'));
    assert.equal((compRes.text.match(/property="og:title"/gi) || []).length, 1, 'Expected single og:title tag');
    assert.equal((compRes.text.match(/application\/ld\+json/gi) || []).length, 1, 'Expected single JSON-LD script');

    // 3. Framework & Category Hubs (/components/react, /components/tailwind, /components/hero-sections)
    for (const hubPath of ['/components/react', '/components/tailwind', '/components/hero-sections', '/components/interactive-buttons']) {
      const hubRes = await request(srv.baseUrl, hubPath);
      assert.equal(hubRes.status, 200, `Expected 200 for ${hubPath}`);
      assert.ok(hubRes.text.includes('FrameVault Cloud</title>'));
      assert.ok(hubRes.text.includes('"@type":"CollectionPage"'));
      assert.ok(hubRes.text.includes('/og/hub/'));
    }

    // 4. Dedicated MCP docs & AI prompt/workflow guides
    for (const docPath of ['/mcp', '/mcp/cursor', '/mcp/claude-code', '/mcp/windsurf', '/guides', '/guides/landing-page-cursor', '/guides/claude-code-ui-workflow', '/guides/windsurf-3d-hero-workflow']) {
      const docRes = await request(srv.baseUrl, docPath);
      assert.equal(docRes.status, 200, `Expected 200 for ${docPath}`);
      assert.ok(docRes.text.includes('FrameVault Cloud'));
      assert.ok(docRes.text.includes('application/ld+json'));
      assert.ok(docRes.text.includes('property="og:image"'));
    }

    // 5. Dynamic PNG Open Graph images return valid PNG bytes + ETag 304
    for (const ogPath of ['/og/home.png', '/og/components/orbs-orb-1.png', '/og/hub/react.png', '/og/mcp/mcp-overview.png', '/og/guides/guide-cursor-landing.png']) {
      const ogRes = await request(srv.baseUrl, ogPath);
      assert.equal(ogRes.status, 200, `Expected 200 for ${ogPath}`);
      assert.equal(ogRes.headers['content-type'], 'image/png');
      assert.ok(ogRes.body.length > 5000, `Expected non-trivial PNG buffer for ${ogPath}`);
      assert.equal(ogRes.body[0], 0x89);
      assert.equal(ogRes.body[1], 0x50);
      assert.equal(ogRes.body[2], 0x4e);
      assert.equal(ogRes.body[3], 0x47);
      assert.ok(ogRes.headers.etag);

      const cachedRes = await request(srv.baseUrl, ogPath, {
        headers: { 'If-None-Match': ogRes.headers.etag }
      });
      assert.equal(cachedRes.status, 304);
    }

    // 6. Dynamic sitemap.xml includes MCP docs, guides, framework hubs, categories, and components
    const sitemapRes = await request(srv.baseUrl, '/sitemap.xml');
    assert.equal(sitemapRes.status, 200);
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/mcp</loc>'));
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/mcp/cursor</loc>'));
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/guides</loc>'));
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/guides/landing-page-cursor</loc>'));
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/components/react</loc>'));
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/components/tailwind</loc>'));
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/components/hero-sections</loc>'));
    assert.ok(sitemapRes.text.includes('<loc>https://framevault.cloud/components/orbs-orb-1</loc>'));
  } finally {
    await srv.close();
  }
});
