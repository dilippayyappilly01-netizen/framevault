const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const { createTursoClient } = require('./turso');

function mapLicenseRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    licenseKey: row.license_key,
    email: row.email,
    amountCents: row.amount_cents,
    currency: row.currency,
    method: row.method,
    externalId: row.external_id,
    paymentIntentId: row.payment_intent_id,
    active: Boolean(row.active),
    paidAt: row.created_at,
    revokedAt: row.revoked_at || null
  };
}

function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.user_id,
    email: row.email,
    name: row.name || '',
    avatarUrl: row.avatar_url || null,
    hasPassword: Boolean(row.password_hash),
    passwordHash: row.password_hash || null,
    googleSub: row.google_sub || null,
    provider: row.google_sub ? (row.password_hash ? 'email+google' : 'google') : 'email',
    emailVerified: Boolean(row.email_verified),
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at || null
  };
}

function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name || '',
    avatarUrl: user.avatarUrl || null,
    provider: user.provider || 'email',
    emailVerified: Boolean(user.emailVerified),
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt || null
  };
}

function generateUserId() {
  return `usr_${crypto.randomBytes(12).toString('hex')}`;
}

const AFFILIATE_COMMISSION_RATE = 0.4;
const AFFILIATE_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function generateAffiliateCode() {
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += AFFILIATE_CODE_ALPHABET[bytes[i] % AFFILIATE_CODE_ALPHABET.length];
  }
  return `fv_${suffix}`;
}

function generateReferralId() {
  return `ref_${crypto.randomBytes(8).toString('hex')}`;
}

function maskEmail(email) {
  const str = String(email || '').trim().toLowerCase();
  const at = str.indexOf('@');
  if (at <= 1) return '***';
  const local = str.slice(0, at);
  const domain = str.slice(at + 1);
  return `${local[0]}***${local.length > 2 ? local[local.length - 1] : ''}@${domain}`;
}

function mapAffiliateLinkRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    creatorUserId: row.creator_user_id,
    creatorEmail: row.creator_email,
    label: row.label || '',
    commissionRate: Number(row.commission_rate ?? AFFILIATE_COMMISSION_RATE),
    clicks: Number(row.clicks || 0),
    active: Boolean(row.active),
    createdAt: row.created_at
  };
}

function mapAffiliateReferralRow(row, { maskCustomer = true } = {}) {
  if (!row) return null;
  return {
    id: row.id,
    referralId: row.referral_id,
    affiliateCode: row.affiliate_code,
    creatorUserId: row.creator_user_id,
    creatorEmail: row.creator_email,
    customerEmail: maskCustomer ? maskEmail(row.customer_email) : row.customer_email,
    licenseKey: row.license_key,
    paymentIntentId: row.payment_intent_id || null,
    orderAmountCents: Number(row.order_amount_cents || 0),
    commissionRate: Number(row.commission_rate ?? AFFILIATE_COMMISSION_RATE),
    commissionCents: Number(row.commission_cents || 0),
    currency: String(row.currency || 'usd').toLowerCase(),
    method: row.method || 'unknown',
    status: row.status || 'pending',
    createdAt: row.created_at,
    paidAt: row.paid_at || null,
    refundedAt: row.refunded_at || null
  };
}

function sanitizeFramerModuleUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return null;
  if (
    /^https:\/\/(?:www\.)?framer\.com\/m\/[A-Za-z0-9._/-]+\.js(?:@[A-Za-z0-9._-]+)?(?:\?[A-Za-z0-9._=&%-]+)?$/.test(s) ||
    /^https:\/\/framerusercontent\.com\/modules\/[A-Za-z0-9._/-]+\.js(?:@[A-Za-z0-9._-]+)?(?:\?[A-Za-z0-9._=&%-]+)?$/.test(s)
  ) {
    return s;
  }
  return null;
}

function generateLicenseKey() {
  const hex = crypto.randomBytes(8).toString('hex').toUpperCase();
  return `OK-PRO-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}

function createDatabase(config) {
  const isMemory = config.databasePath === ':memory:';
  if (!isMemory) {
    fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
  }

  const db = new DatabaseSync(config.databasePath);
  if (!isMemory) {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS licenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      license_key TEXT UNIQUE NOT NULL,
      email TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'usd',
      method TEXT NOT NULL,
      external_id TEXT UNIQUE,
      payment_intent_id TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      revoked_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_licenses_email ON licenses(lower(email));
    CREATE INDEX IF NOT EXISTS idx_licenses_payment_intent ON licenses(payment_intent_id);

    CREATE TABLE IF NOT EXISTS stripe_events (
      event_id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      processed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS export_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      license_key TEXT NOT NULL,
      component_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      path TEXT NOT NULL DEFAULT '/',
      target TEXT,
      referrer TEXT,
      visitor_hash TEXT NOT NULL,
      device TEXT NOT NULL DEFAULT 'desktop',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_analytics_type_created ON analytics_events(event_type, created_at);

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      name TEXT,
      avatar_url TEXT,
      password_hash TEXT,
      google_sub TEXT UNIQUE,
      email_verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(lower(email));
    CREATE INDEX IF NOT EXISTS idx_users_google_sub ON users(google_sub);

    CREATE TABLE IF NOT EXISTS daily_component_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      component_id TEXT NOT NULL,
      usage_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, component_id, usage_date)
    );

    CREATE INDEX IF NOT EXISTS idx_daily_usage_user_date ON daily_component_usage(user_id, usage_date);

    CREATE TABLE IF NOT EXISTS affiliate_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      creator_user_id TEXT NOT NULL,
      creator_email TEXT NOT NULL,
      label TEXT NOT NULL DEFAULT '',
      commission_rate REAL NOT NULL DEFAULT 0.4,
      clicks INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_affiliate_links_creator ON affiliate_links(creator_user_id);
    CREATE INDEX IF NOT EXISTS idx_affiliate_links_code ON affiliate_links(lower(code));

    CREATE TABLE IF NOT EXISTS affiliate_referrals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      referral_id TEXT UNIQUE NOT NULL,
      affiliate_code TEXT NOT NULL,
      creator_user_id TEXT NOT NULL,
      creator_email TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      license_key TEXT UNIQUE NOT NULL,
      payment_intent_id TEXT,
      order_amount_cents INTEGER NOT NULL,
      commission_rate REAL NOT NULL DEFAULT 0.4,
      commission_cents INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'usd',
      method TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      paid_at TEXT,
      refunded_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_creator ON affiliate_referrals(creator_user_id);
    CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_code ON affiliate_referrals(affiliate_code);
    CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_pi ON affiliate_referrals(payment_intent_id);

    CREATE TABLE IF NOT EXISTS affiliate_profiles (
      user_id TEXT PRIMARY KEY,
      payout_method TEXT NOT NULL DEFAULT '',
      payout_details TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
  `);

  const stmtGetSetting = db.prepare('SELECT value FROM settings WHERE key = ?');
  const stmtSetSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  const stmtCountLicenses = db.prepare('SELECT COUNT(*) AS cnt FROM licenses');
  const stmtFindByKey = db.prepare('SELECT * FROM licenses WHERE license_key = ?');
  const stmtFindByExternalId = db.prepare('SELECT * FROM licenses WHERE external_id = ?');
  const stmtFindActiveByEmail = db.prepare(
    'SELECT * FROM licenses WHERE lower(email) = lower(?) AND active = 1 ORDER BY id DESC'
  );
  const stmtInsertLicense = db.prepare(`
    INSERT INTO licenses (
      license_key, email, amount_cents, currency, method, external_id, payment_intent_id, active, created_at, revoked_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const stmtRevokeByKey = db.prepare(
    'UPDATE licenses SET active = 0, revoked_at = ? WHERE license_key = ? AND active = 1'
  );
  const stmtRevokeByPaymentIntent = db.prepare(
    'UPDATE licenses SET active = 0, revoked_at = ? WHERE payment_intent_id = ? AND active = 1'
  );
  const stmtInsertStripeEvent = db.prepare(
    'INSERT OR IGNORE INTO stripe_events (event_id, event_type, processed_at) VALUES (?, ?, ?)'
  );
  const stmtLogExport = db.prepare(
    'INSERT INTO export_logs (license_key, component_id, created_at) VALUES (?, ?, ?)'
  );
  const stmtExportStats = db.prepare(
    'SELECT COUNT(*) AS total FROM export_logs WHERE license_key = ?'
  );
  const stmtInsertAnalytics = db.prepare(`
    INSERT INTO analytics_events (event_type, path, target, referrer, visitor_hash, device, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const stmtCountActiveLicenses = db.prepare(
    'SELECT COUNT(*) AS cnt FROM licenses WHERE active = 1'
  );
  const stmtCountTotalExports = db.prepare(
    'SELECT COUNT(*) AS cnt FROM export_logs'
  );
  const stmtFindUserById = db.prepare('SELECT * FROM users WHERE user_id = ?');
  const stmtFindUserByEmail = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)');
  const stmtFindUserByGoogleSub = db.prepare('SELECT * FROM users WHERE google_sub = ?');
  const stmtInsertUser = db.prepare(`
    INSERT INTO users (
      user_id, email, name, avatar_url, password_hash, google_sub, email_verified, created_at, last_login_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const stmtTouchUserLogin = db.prepare('UPDATE users SET last_login_at = ? WHERE user_id = ?');
  const stmtGetDailyUsageRows = db.prepare(
    'SELECT component_id FROM daily_component_usage WHERE user_id = ? AND usage_date = ? ORDER BY id ASC'
  );
  const stmtHasDailyComponentUsage = db.prepare(
    'SELECT 1 AS found FROM daily_component_usage WHERE user_id = ? AND component_id = ? AND usage_date = ?'
  );
  const stmtInsertDailyUsage = db.prepare(
    'INSERT OR IGNORE INTO daily_component_usage (user_id, component_id, usage_date, created_at) VALUES (?, ?, ?, ?)'
  );
  const stmtLinkGoogleUser = db.prepare(`
    UPDATE users
    SET google_sub = COALESCE(google_sub, ?),
        name = CASE WHEN ? != '' THEN ? ELSE name END,
        avatar_url = CASE WHEN ? IS NOT NULL AND ? != '' THEN ? ELSE avatar_url END,
        email_verified = 1,
        last_login_at = ?
    WHERE user_id = ?
  `);

  // Affiliate statements
  const stmtFindAffiliateLinkByCode = db.prepare(
    'SELECT * FROM affiliate_links WHERE lower(code) = lower(?) LIMIT 1'
  );
  const stmtListAffiliateLinksByUser = db.prepare(
    'SELECT * FROM affiliate_links WHERE creator_user_id = ? AND active = 1 ORDER BY id DESC'
  );
  const stmtCountActiveAffiliateLinksByUser = db.prepare(
    'SELECT COUNT(*) AS cnt FROM affiliate_links WHERE creator_user_id = ? AND active = 1'
  );
  const stmtInsertAffiliateLink = db.prepare(`
    INSERT INTO affiliate_links (
      code, creator_user_id, creator_email, label, commission_rate, clicks, active, created_at
    ) VALUES (?, ?, ?, ?, ?, 0, 1, ?)
  `);
  const stmtIncrementAffiliateClick = db.prepare(
    'UPDATE affiliate_links SET clicks = clicks + 1 WHERE lower(code) = lower(?) AND active = 1'
  );
  const stmtDeactivateAffiliateLink = db.prepare(
    'UPDATE affiliate_links SET active = 0 WHERE creator_user_id = ? AND lower(code) = lower(?) AND active = 1'
  );
  const stmtFindAffiliateReferralByLicense = db.prepare(
    'SELECT * FROM affiliate_referrals WHERE license_key = ? LIMIT 1'
  );
  const stmtFindAffiliateReferralById = db.prepare(
    'SELECT * FROM affiliate_referrals WHERE referral_id = ? LIMIT 1'
  );
  const stmtInsertAffiliateReferral = db.prepare(`
    INSERT INTO affiliate_referrals (
      referral_id, affiliate_code, creator_user_id, creator_email, customer_email,
      license_key, payment_intent_id, order_amount_cents, commission_rate,
      commission_cents, currency, method, status, created_at, paid_at, refunded_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)
  `);
  const stmtListAffiliateReferralsByUser = db.prepare(
    'SELECT * FROM affiliate_referrals WHERE creator_user_id = ? ORDER BY id DESC LIMIT 200'
  );
  const stmtListAllAffiliateReferrals = db.prepare(
    'SELECT * FROM affiliate_referrals ORDER BY id DESC LIMIT 500'
  );
  const stmtRefundAffiliateByPaymentIntent = db.prepare(`
    UPDATE affiliate_referrals
    SET status = 'refunded', refunded_at = ?
    WHERE payment_intent_id = ? AND status != 'refunded'
  `);
  const stmtMarkAffiliateReferralPaid = db.prepare(`
    UPDATE affiliate_referrals
    SET status = 'paid', paid_at = ?
    WHERE referral_id = ? AND status = 'pending'
  `);
  const stmtGetAffiliateProfile = db.prepare(
    'SELECT * FROM affiliate_profiles WHERE user_id = ?'
  );
  const stmtUpsertAffiliateProfile = db.prepare(`
    INSERT INTO affiliate_profiles (user_id, payout_method, payout_details, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      payout_method = excluded.payout_method,
      payout_details = excluded.payout_details,
      updated_at = excluded.updated_at
  `);
  const stmtListAllAffiliateProfiles = db.prepare('SELECT * FROM affiliate_profiles');
  const stmtListAllAffiliateLinks = db.prepare('SELECT * FROM affiliate_links WHERE active = 1 ORDER BY id DESC');

  // One-time migration from legacy .ok-licenses.json if DB is brand new
  if (!isMemory && config.legacyLicenseFile && fs.existsSync(config.legacyLicenseFile)) {
    try {
      const existingCount = stmtCountLicenses.get().cnt;
      const existingSecret = stmtGetSetting.get('signing_secret');
      if (existingCount === 0 && !existingSecret) {
        const legacy = JSON.parse(fs.readFileSync(config.legacyLicenseFile, 'utf8'));
        if (legacy && typeof legacy === 'object') {
          if (legacy.secret && !config.signingSecretEnv) {
            stmtSetSetting.run('signing_secret', String(legacy.secret));
          }
          if (Array.isArray(legacy.licenses)) {
            for (const lic of legacy.licenses) {
              if (!lic || !lic.licenseKey) continue;
              const externalId = lic.method === 'stripe' ? lic.externalId : null;
              try {
                stmtInsertLicense.run(
                  String(lic.licenseKey),
                  String(lic.email || 'customer@framevault.dev').trim().toLowerCase(),
                  Number(lic.amountCents || config.licensePriceCents),
                  String(lic.currency || 'usd'),
                  String(lic.method || 'local-card'),
                  externalId,
                  null,
                  lic.active === false ? 0 : 1,
                  String(lic.paidAt || new Date().toISOString()),
                  lic.active === false ? new Date().toISOString() : null
                );
              } catch (_) {
                // Skip duplicate legacy entries
              }
            }
          }
        }
      }
    } catch (_) {
      // Ignore malformed legacy license file
    }
  }

  const turso = createTursoClient(config);

  // Resolve HMAC signing secret (env takes precedence; otherwise persistent DB secret)
  function getSigningSecret() {
    if (config.signingSecretEnv) {
      return config.signingSecretEnv;
    }
    const row = stmtGetSetting.get('signing_secret');
    if (row && row.value) return row.value;
    const generated = crypto.randomBytes(32).toString('hex');
    stmtSetSetting.run('signing_secret', generated);
    return generated;
  }

  let signingSecret = getSigningSecret();

  // Hydrate local SQLite from Turso cloud DB on startup (survives Render Free Tier restarts)
  const ready = turso.enabled
    ? turso
        .hydrateLocalDb(db)
        .then(res => {
          if (!config.signingSecretEnv) {
            const hydratedSecret = stmtGetSetting.get('signing_secret')?.value;
            if (hydratedSecret) {
              signingSecret = hydratedSecret;
            } else {
              turso.enqueueWrite(
                'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
                ['signing_secret', signingSecret]
              );
            }
          }
          return res;
        })
        .catch(err => ({ hydrated: false, error: err.message }))
    : Promise.resolve({ hydrated: false, licenseCount: 0 });

  function issueLicense({
    email,
    amountCents = config.licensePriceCents,
    currency = 'usd',
    method = 'demo-card',
    externalId = null,
    paymentIntentId = null
  }) {
    const cleanExternalId = externalId ? String(externalId).trim() : null;
    if (cleanExternalId) {
      const existing = stmtFindByExternalId.get(cleanExternalId);
      if (existing) {
        return { license: mapLicenseRow(existing), created: false };
      }
    }

    const cleanEmail = String(email || 'customer@framevault.dev')
      .trim()
      .toLowerCase()
      .slice(0, 140);
    const now = new Date().toISOString();

    for (let attempt = 0; attempt < 5; attempt++) {
      const licenseKey = generateLicenseKey();
      try {
        stmtInsertLicense.run(
          licenseKey,
          cleanEmail,
          Number(amountCents),
          String(currency || 'usd').toLowerCase(),
          String(method),
          cleanExternalId,
          paymentIntentId ? String(paymentIntentId) : null,
          1,
          now,
          null
        );
        const inserted = stmtFindByKey.get(licenseKey);
        turso.enqueueWrite(
          `INSERT OR IGNORE INTO licenses (
            license_key, email, amount_cents, currency, method, external_id, payment_intent_id, active, created_at, revoked_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            licenseKey,
            cleanEmail,
            Number(amountCents),
            String(currency || 'usd').toLowerCase(),
            String(method),
            cleanExternalId,
            paymentIntentId ? String(paymentIntentId) : null,
            1,
            now,
            null
          ]
        );
        return { license: mapLicenseRow(inserted), created: true };
      } catch (err) {
        if (cleanExternalId) {
          const raceExisting = stmtFindByExternalId.get(cleanExternalId);
          if (raceExisting) {
            return { license: mapLicenseRow(raceExisting), created: false };
          }
        }
        if (attempt === 4) throw err;
      }
    }
    throw new Error('Failed to issue license');
  }

  function isOwnerKeyMatch(candidate) {
    const configured = String(config.ownerLicenseKey || '').trim();
    if (configured.length < 12) return false;
    const raw = String(candidate || '').trim();
    const a = Buffer.from(raw, 'utf8');
    const b = Buffer.from(configured, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  function findActiveLicenseByKey(licenseKey) {
    if (!licenseKey) return null;
    if (isOwnerKeyMatch(licenseKey)) {
      return {
        id: 0,
        licenseKey: config.ownerLicenseKey,
        displayKey: 'OWNER-ACCESS',
        email: 'owner@framevault.dev',
        method: 'owner-key',
        active: true,
        isOwner: true,
        amountCents: 0,
        currency: config.licenseCurrency,
        createdAt: new Date(0).toISOString()
      };
    }
    const row = stmtFindByKey.get(String(licenseKey).trim());
    if (!row || !row.active) return null;
    return mapLicenseRow(row);
  }

  function findLicenseByExternalId(externalId) {
    if (!externalId) return null;
    return mapLicenseRow(stmtFindByExternalId.get(String(externalId).trim()));
  }

  function findActiveLicensesByEmail(email) {
    if (!email) return [];
    const rows = stmtFindActiveByEmail.all(String(email).trim().toLowerCase());
    return rows.map(mapLicenseRow);
  }

  function revokeLicenseByKey(licenseKey) {
    const now = new Date().toISOString();
    const key = String(licenseKey).trim();
    const res = stmtRevokeByKey.run(now, key);
    if (res.changes > 0) {
      turso.enqueueWrite(
        'UPDATE licenses SET active = 0, revoked_at = ? WHERE license_key = ? AND active = 1',
        [now, key]
      );
    }
    return res.changes > 0;
  }

  function revokeLicenseByPaymentIntent(paymentIntentId) {
    if (!paymentIntentId) return false;
    const now = new Date().toISOString();
    const pid = String(paymentIntentId).trim();
    const res = stmtRevokeByPaymentIntent.run(now, pid);
    if (res.changes > 0) {
      turso.enqueueWrite(
        'UPDATE licenses SET active = 0, revoked_at = ? WHERE payment_intent_id = ? AND active = 1',
        [now, pid]
      );
    }
    return res.changes > 0;
  }

  function recordStripeEvent(eventId, eventType) {
    const now = new Date().toISOString();
    const eid = String(eventId);
    const etype = String(eventType || 'unknown');
    const res = stmtInsertStripeEvent.run(eid, etype, now);
    if (res.changes > 0) {
      turso.enqueueWrite(
        'INSERT OR IGNORE INTO stripe_events (event_id, event_type, processed_at) VALUES (?, ?, ?)',
        [eid, etype, now]
      );
    }
    return res.changes > 0;
  }

  function logExport(licenseKey, componentId) {
    try {
      const now = new Date().toISOString();
      stmtLogExport.run(String(licenseKey), String(componentId || 'unknown'), now);
      turso.enqueueWrite(
        'INSERT INTO export_logs (license_key, component_id, created_at) VALUES (?, ?, ?)',
        [String(licenseKey), String(componentId || 'unknown'), now]
      );
    } catch (_) {
      // Non-fatal telemetry error
    }
  }

  function getExportCount(licenseKey) {
    return stmtExportStats.get(String(licenseKey))?.total || 0;
  }

  function recordAnalyticsEvent({ eventType, path: reqPath, target, referrer, visitorHash, device }) {
    try {
      const now = new Date().toISOString();
      const eType = String(eventType || 'pageview').slice(0, 40);
      const ePath = String(reqPath || '/').slice(0, 200);
      const eTarget = target ? String(target).slice(0, 120) : null;
      const eRef = referrer ? String(referrer).slice(0, 160) : 'direct';
      const eHash = String(visitorHash || 'anon').slice(0, 64);
      const eDevice = String(device || 'desktop').slice(0, 20);
      stmtInsertAnalytics.run(eType, ePath, eTarget, eRef, eHash, eDevice, now);
      turso.enqueueWrite(
        'INSERT INTO analytics_events (event_type, path, target, referrer, visitor_hash, device, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [eType, ePath, eTarget, eRef, eHash, eDevice, now]
      );
    } catch (_) {
      // Non-fatal analytics error
    }
  }

  function getAnalyticsSummary(daysInput = 30) {
    const days = Math.max(1, Math.min(90, Number(daysInput) || 30));
    const now = Date.now();
    const sinceIso = new Date(now - days * 86_400_000).toISOString();
    const todayIso = new Date(now - 86_400_000).toISOString();
    const liveIso = new Date(now - 5 * 60_000).toISOString();

    const rangePageviews = db.prepare(
      "SELECT COUNT(*) AS pv, COUNT(DISTINCT visitor_hash) AS uv FROM analytics_events WHERE event_type = 'pageview' AND created_at >= ?"
    ).get(sinceIso) || { pv: 0, uv: 0 };

    const todayStats = db.prepare(
      "SELECT COUNT(*) AS pv, COUNT(DISTINCT visitor_hash) AS uv FROM analytics_events WHERE event_type = 'pageview' AND created_at >= ?"
    ).get(todayIso) || { pv: 0, uv: 0 };

    const liveStats = db.prepare(
      'SELECT COUNT(DISTINCT visitor_hash) AS cnt FROM analytics_events WHERE created_at >= ?'
    ).get(liveIso) || { cnt: 0 };

    const compViews = db.prepare(
      "SELECT COUNT(*) AS cnt FROM analytics_events WHERE event_type = 'component_view' AND created_at >= ?"
    ).get(sinceIso) || { cnt: 0 };

    const checkoutClicks = db.prepare(
      "SELECT COUNT(*) AS cnt FROM analytics_events WHERE event_type = 'checkout_open' AND created_at >= ?"
    ).get(sinceIso) || { cnt: 0 };

    const canvasOpens = db.prepare(
      "SELECT COUNT(*) AS cnt FROM analytics_events WHERE event_type = 'canvas_open' AND created_at >= ?"
    ).get(sinceIso) || { cnt: 0 };

    const dailyRows = db.prepare(`
      SELECT substr(created_at, 1, 10) AS day,
             COUNT(*) AS pageviews,
             COUNT(DISTINCT visitor_hash) AS unique_visitors
      FROM analytics_events
      WHERE event_type = 'pageview' AND created_at >= ?
      GROUP BY day
      ORDER BY day ASC
    `).all(sinceIso);

    const dailyMap = new Map(dailyRows.map(r => [r.day, r]));
    const daily = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now - i * 86_400_000).toISOString().slice(0, 10);
      const row = dailyMap.get(d);
      daily.push({
        date: d,
        pageviews: row ? Number(row.pageviews) : 0,
        uniqueVisitors: row ? Number(row.unique_visitors) : 0
      });
    }

    const topReferrers = db.prepare(`
      SELECT COALESCE(NULLIF(referrer, ''), 'direct') AS referrer, COUNT(*) AS count
      FROM analytics_events
      WHERE event_type = 'pageview' AND created_at >= ?
      GROUP BY referrer
      ORDER BY count DESC
      LIMIT 10
    `).all(sinceIso).map(r => ({ referrer: r.referrer, count: Number(r.count) }));

    const topComponents = db.prepare(`
      SELECT target AS componentId, COUNT(*) AS count
      FROM analytics_events
      WHERE event_type = 'component_view' AND target IS NOT NULL AND target != '' AND created_at >= ?
      GROUP BY target
      ORDER BY count DESC
      LIMIT 10
    `).all(sinceIso).map(r => ({ componentId: r.componentId, count: Number(r.count) }));

    const deviceRows = db.prepare(`
      SELECT device, COUNT(*) AS count
      FROM analytics_events
      WHERE event_type = 'pageview' AND created_at >= ?
      GROUP BY device
    `).all(sinceIso);
    const devices = { desktop: 0, mobile: 0, tablet: 0 };
    for (const r of deviceRows) {
      const key = r.device === 'mobile' || r.device === 'tablet' ? r.device : 'desktop';
      devices[key] += Number(r.count);
    }

    const recentEvents = db.prepare(`
      SELECT event_type AS eventType, path, target, referrer, device, created_at AS createdAt
      FROM analytics_events
      ORDER BY id DESC
      LIMIT 25
    `).all();

    const topPages = db.prepare(`
      SELECT path, COUNT(*) AS count
      FROM analytics_events
      WHERE event_type = 'pageview' AND path IS NOT NULL AND path != '' AND created_at >= ?
      GROUP BY path
      ORDER BY count DESC
      LIMIT 10
    `).all(sinceIso).map(r => ({ path: r.path, count: Number(r.count) }));

    const pvTotal = Number(rangePageviews.pv || 0);
    const uvTotal = Number(rangePageviews.uv || 0);
    const pvToday = Number(todayStats.pv || 0);
    const uvToday = Number(todayStats.uv || 0);

    return {
      rangeDays: days,
      generatedAt: new Date().toISOString(),
      totals: {
        liveNow: Number(liveStats.cnt || 0),
        pageviewsToday: pvToday,
        uniqueToday: uvToday,
        pagesPerVisitToday: uvToday > 0 ? Number((pvToday / uvToday).toFixed(2)) : 0,
        pageviews: pvTotal,
        uniqueVisitors: uvTotal,
        pagesPerVisit: uvTotal > 0 ? Number((pvTotal / uvTotal).toFixed(2)) : 0,
        componentViews: Number(compViews.cnt || 0),
        canvasOpens: Number(canvasOpens.cnt || 0),
        checkoutClicks: Number(checkoutClicks.cnt || 0),
        activeLicenses: Number(stmtCountActiveLicenses.get()?.cnt || 0),
        totalExports: Number(stmtCountTotalExports.get()?.cnt || 0)
      },
      daily,
      topPages,
      topReferrers,
      topComponents,
      devices,
      recentEvents
    };
  }

  function findUserById(userId) {
    if (!userId) return null;
    return mapUserRow(stmtFindUserById.get(String(userId).trim()));
  }

  function findUserByEmail(email) {
    if (!email) return null;
    return mapUserRow(stmtFindUserByEmail.get(String(email).trim().toLowerCase()));
  }

  function findUserByGoogleSub(googleSub) {
    if (!googleSub) return null;
    return mapUserRow(stmtFindUserByGoogleSub.get(String(googleSub).trim()));
  }

  function createEmailUser({ email, passwordHash, name = '' }) {
    const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 140);
    const cleanName = String(name || '').trim().slice(0, 80);
    const now = new Date().toISOString();
    const userId = generateUserId();
    stmtInsertUser.run(userId, cleanEmail, cleanName, null, String(passwordHash), null, 0, now, now);
    turso.enqueueWrite(
      `INSERT OR IGNORE INTO users (
        user_id, email, name, avatar_url, password_hash, google_sub, email_verified, created_at, last_login_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, cleanEmail, cleanName, null, String(passwordHash), null, 0, now, now]
    );
    return mapUserRow(stmtFindUserById.get(userId));
  }

  function touchUserLogin(userId) {
    if (!userId) return;
    const now = new Date().toISOString();
    const uid = String(userId).trim();
    stmtTouchUserLogin.run(now, uid);
    turso.enqueueWrite('UPDATE users SET last_login_at = ? WHERE user_id = ?', [now, uid]);
  }

  function upsertGoogleUser({ googleSub, email, name = '', avatarUrl = null }) {
    const cleanSub = String(googleSub || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 140);
    const cleanName = String(name || '').trim().slice(0, 80);
    const cleanAvatar = avatarUrl ? String(avatarUrl).trim().slice(0, 500) : null;
    const now = new Date().toISOString();

    const existing = findUserByGoogleSub(cleanSub) || findUserByEmail(cleanEmail);
    if (existing) {
      stmtLinkGoogleUser.run(
        cleanSub,
        cleanName,
        cleanName,
        cleanAvatar,
        cleanAvatar,
        cleanAvatar,
        now,
        existing.id
      );
      turso.enqueueWrite(
        `UPDATE users
         SET google_sub = COALESCE(google_sub, ?),
             name = CASE WHEN ? != '' THEN ? ELSE name END,
             avatar_url = CASE WHEN ? IS NOT NULL AND ? != '' THEN ? ELSE avatar_url END,
             email_verified = 1,
             last_login_at = ?
         WHERE user_id = ?`,
        [cleanSub, cleanName, cleanName, cleanAvatar, cleanAvatar, cleanAvatar, now, existing.id]
      );
      return { user: findUserById(existing.id), created: false };
    }

    const userId = generateUserId();
    stmtInsertUser.run(userId, cleanEmail, cleanName, cleanAvatar, null, cleanSub, 1, now, now);
    turso.enqueueWrite(
      `INSERT OR IGNORE INTO users (
        user_id, email, name, avatar_url, password_hash, google_sub, email_verified, created_at, last_login_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, cleanEmail, cleanName, cleanAvatar, null, cleanSub, 1, now, now]
    );
    return { user: findUserById(userId), created: true };
  }

  function getTodayUtcDate() {
    return new Date().toISOString().slice(0, 10);
  }

  function getDailyUsage(userId, limit = 3, dateStr = getTodayUtcDate()) {
    const uid = String(userId || '').trim();
    const maxLimit = Math.max(1, Number(limit) || 3);
    if (!uid) {
      return { limit: maxLimit, used: 0, remaining: maxLimit, date: dateStr, componentIds: [] };
    }
    const rows = stmtGetDailyUsageRows.all(uid, dateStr);
    const componentIds = rows.map(r => r.component_id);
    const used = componentIds.length;
    return {
      limit: maxLimit,
      used,
      remaining: Math.max(0, maxLimit - used),
      date: dateStr,
      componentIds
    };
  }

  function checkAndRecordDailyUsage(userId, componentId, limit = 3, dateStr = getTodayUtcDate()) {
    const uid = String(userId || '').trim();
    const compId = String(componentId || '').trim();
    const maxLimit = Math.max(1, Number(limit) || 3);
    if (!uid || !compId) {
      return { allowed: false, limitReached: false, usage: getDailyUsage(uid, maxLimit, dateStr) };
    }

    const existing = stmtHasDailyComponentUsage.get(uid, compId, dateStr);
    if (existing) {
      return { allowed: true, alreadyUsed: true, usage: getDailyUsage(uid, maxLimit, dateStr) };
    }

    const current = getDailyUsage(uid, maxLimit, dateStr);
    if (current.used >= maxLimit) {
      return { allowed: false, limitReached: true, usage: current };
    }

    const now = new Date().toISOString();
    stmtInsertDailyUsage.run(uid, compId, dateStr, now);
    turso.enqueueWrite(
      `INSERT OR IGNORE INTO daily_component_usage (user_id, component_id, usage_date, created_at)
       VALUES (?, ?, ?, ?)`,
      [uid, compId, dateStr, now]
    );
    return { allowed: true, alreadyUsed: false, usage: getDailyUsage(uid, maxLimit, dateStr) };
  }

  function findAffiliateLinkByCode(code) {
    const clean = String(code || '').trim();
    if (!clean) return null;
    return mapAffiliateLinkRow(stmtFindAffiliateLinkByCode.get(clean));
  }

  function createAffiliateLink({ userId, email, label = '' }) {
    const uid = String(userId || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 140);
    const cleanLabel = String(label || '').trim().slice(0, 60);
    if (!uid || !cleanEmail) {
      throw new Error('Creator account required to generate an affiliate link.');
    }

    const activeCount = Number(stmtCountActiveAffiliateLinksByUser.get(uid)?.cnt || 0);
    if (activeCount >= 50) {
      const err = new Error('Maximum of 50 active referral links reached. Delete an unused link first.');
      err.statusCode = 400;
      throw err;
    }

    let code = generateAffiliateCode();
    for (let attempt = 0; attempt < 8 && stmtFindAffiliateLinkByCode.get(code); attempt++) {
      code = generateAffiliateCode();
    }

    const now = new Date().toISOString();
    stmtInsertAffiliateLink.run(code, uid, cleanEmail, cleanLabel, AFFILIATE_COMMISSION_RATE, now);
    turso.enqueueWrite(
      `INSERT OR IGNORE INTO affiliate_links (
        code, creator_user_id, creator_email, label, commission_rate, clicks, active, created_at
      ) VALUES (?, ?, ?, ?, ?, 0, 1, ?)`,
      [code, uid, cleanEmail, cleanLabel, AFFILIATE_COMMISSION_RATE, now]
    );
    return findAffiliateLinkByCode(code);
  }

  function incrementAffiliateClick(code) {
    const clean = String(code || '').trim();
    if (!clean) return null;
    const link = findAffiliateLinkByCode(clean);
    if (!link || !link.active) return null;
    stmtIncrementAffiliateClick.run(link.code);
    turso.enqueueWrite(
      'UPDATE affiliate_links SET clicks = clicks + 1 WHERE lower(code) = lower(?) AND active = 1',
      [link.code]
    );
    return findAffiliateLinkByCode(link.code);
  }

  function deactivateAffiliateLink(userId, code) {
    const uid = String(userId || '').trim();
    const clean = String(code || '').trim();
    if (!uid || !clean) return false;
    const info = stmtDeactivateAffiliateLink.run(uid, clean);
    if (info.changes > 0) {
      turso.enqueueWrite(
        'UPDATE affiliate_links SET active = 0 WHERE creator_user_id = ? AND lower(code) = lower(?) AND active = 1',
        [uid, clean]
      );
      return true;
    }
    return false;
  }

  function recordAffiliateConversion({
    affiliateCode,
    customerEmail,
    licenseKey,
    paymentIntentId = null,
    orderAmountCents,
    currency = 'usd',
    method = 'unknown'
  }) {
    const cleanCode = String(affiliateCode || '').trim();
    const cleanCustomerEmail = String(customerEmail || '').trim().toLowerCase().slice(0, 140);
    const cleanLicenseKey = String(licenseKey || '').trim();
    if (!cleanCode || !cleanLicenseKey) return { recorded: false, reason: 'missing_fields' };

    const existing = stmtFindAffiliateReferralByLicense.get(cleanLicenseKey);
    if (existing) {
      return {
        recorded: false,
        duplicate: true,
        referral: mapAffiliateReferralRow(existing, { maskCustomer: false })
      };
    }

    const link = findAffiliateLinkByCode(cleanCode);
    if (!link || !link.active) {
      return { recorded: false, reason: 'invalid_code' };
    }

    // Prevent self-referral fraud
    if (cleanCustomerEmail && cleanCustomerEmail === link.creatorEmail.toLowerCase()) {
      return { recorded: false, reason: 'self_referral' };
    }

    const amount = Math.max(0, Math.round(Number(orderAmountCents || 0)));
    if (amount <= 0) {
      return { recorded: false, reason: 'zero_amount' };
    }

    const rate = Number(link.commissionRate || AFFILIATE_COMMISSION_RATE);
    const commissionCents = Math.round(amount * rate);
    const referralId = generateReferralId();
    const now = new Date().toISOString();
    const cleanCurrency = String(currency || 'usd').trim().toLowerCase();
    const cleanMethod = String(method || 'unknown').trim().slice(0, 40);
    const cleanPi = paymentIntentId ? String(paymentIntentId).trim() : null;

    stmtInsertAffiliateReferral.run(
      referralId,
      link.code,
      link.creatorUserId,
      link.creatorEmail,
      cleanCustomerEmail || 'customer@framevault.dev',
      cleanLicenseKey,
      cleanPi,
      amount,
      rate,
      commissionCents,
      cleanCurrency,
      cleanMethod,
      'pending',
      now
    );

    turso.enqueueWrite(
      `INSERT OR IGNORE INTO affiliate_referrals (
        referral_id, affiliate_code, creator_user_id, creator_email, customer_email,
        license_key, payment_intent_id, order_amount_cents, commission_rate,
        commission_cents, currency, method, status, created_at, paid_at, refunded_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)`,
      [
        referralId,
        link.code,
        link.creatorUserId,
        link.creatorEmail,
        cleanCustomerEmail || 'customer@framevault.dev',
        cleanLicenseKey,
        cleanPi,
        amount,
        rate,
        commissionCents,
        cleanCurrency,
        cleanMethod,
        'pending',
        now
      ]
    );

    return {
      recorded: true,
      referral: mapAffiliateReferralRow(stmtFindAffiliateReferralById.get(referralId), {
        maskCustomer: false
      })
    };
  }

  function refundAffiliateConversionByPaymentIntent(paymentIntentId) {
    const pi = String(paymentIntentId || '').trim();
    if (!pi) return 0;
    const now = new Date().toISOString();
    const info = stmtRefundAffiliateByPaymentIntent.run(now, pi);
    if (info.changes > 0) {
      turso.enqueueWrite(
        `UPDATE affiliate_referrals SET status = 'refunded', refunded_at = ? WHERE payment_intent_id = ? AND status != 'refunded'`,
        [now, pi]
      );
    }
    return info.changes;
  }

  function saveAffiliatePayoutProfile(userId, { payoutMethod = '', payoutDetails = '' }) {
    const uid = String(userId || '').trim();
    if (!uid) throw new Error('User ID required');
    const allowedMethods = new Set(['', 'paypal', 'upi', 'wise', 'bank', 'stripe']);
    const method = String(payoutMethod || '').trim().toLowerCase();
    const cleanMethod = allowedMethods.has(method) ? method : 'other';
    const cleanDetails = String(payoutDetails || '').trim().slice(0, 180);
    const now = new Date().toISOString();

    stmtUpsertAffiliateProfile.run(uid, cleanMethod, cleanDetails, now);
    turso.enqueueWrite(
      `INSERT INTO affiliate_profiles (user_id, payout_method, payout_details, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         payout_method = excluded.payout_method,
         payout_details = excluded.payout_details,
         updated_at = excluded.updated_at`,
      [uid, cleanMethod, cleanDetails, now]
    );
    return {
      payoutMethod: cleanMethod,
      payoutDetails: cleanDetails,
      updatedAt: now
    };
  }

  function getAffiliateDashboard(userId) {
    const uid = String(userId || '').trim();
    const linkRows = stmtListAffiliateLinksByUser.all(uid).map(mapAffiliateLinkRow);
    const referralRows = stmtListAffiliateReferralsByUser.all(uid).map(r =>
      mapAffiliateReferralRow(r, { maskCustomer: true })
    );

    const perCodeStats = new Map();
    let totalConversions = 0;
    let pendingCents = 0;
    let paidCents = 0;
    let refundedCents = 0;

    for (const ref of referralRows) {
      const bucket = perCodeStats.get(ref.affiliateCode) || {
        conversions: 0,
        earnedCents: 0
      };
      if (ref.status === 'refunded') {
        refundedCents += ref.commissionCents;
      } else {
        totalConversions += 1;
        bucket.conversions += 1;
        bucket.earnedCents += ref.commissionCents;
        if (ref.status === 'paid') {
          paidCents += ref.commissionCents;
        } else {
          pendingCents += ref.commissionCents;
        }
      }
      perCodeStats.set(ref.affiliateCode, bucket);
    }

    let totalClicks = 0;
    const links = linkRows.map(link => {
      totalClicks += link.clicks;
      const stats = perCodeStats.get(link.code) || { conversions: 0, earnedCents: 0 };
      return {
        ...link,
        conversions: stats.conversions,
        earnedCents: stats.earnedCents
      };
    });

    const conversionRate =
      totalClicks > 0 ? Number(((totalConversions / totalClicks) * 100).toFixed(1)) : 0;

    const profileRow = stmtGetAffiliateProfile.get(uid);
    const payoutProfile = profileRow
      ? {
          payoutMethod: profileRow.payout_method || '',
          payoutDetails: profileRow.payout_details || '',
          updatedAt: profileRow.updated_at || null
        }
      : { payoutMethod: '', payoutDetails: '', updatedAt: null };

    return {
      commissionRate: AFFILIATE_COMMISSION_RATE,
      stats: {
        totalLinks: links.length,
        totalClicks,
        totalConversions,
        conversionRate,
        pendingCents,
        paidCents,
        totalEarnedCents: pendingCents + paidCents,
        refundedCents
      },
      links,
      referrals: referralRows,
      payoutProfile
    };
  }

  function markAffiliateReferralPaid(referralId) {
    const rid = String(referralId || '').trim();
    if (!rid) return null;
    const now = new Date().toISOString();
    const info = stmtMarkAffiliateReferralPaid.run(now, rid);
    if (info.changes > 0) {
      turso.enqueueWrite(
        `UPDATE affiliate_referrals SET status = 'paid', paid_at = ? WHERE referral_id = ? AND status = 'pending'`,
        [now, rid]
      );
      return mapAffiliateReferralRow(stmtFindAffiliateReferralById.get(rid), { maskCustomer: false });
    }
    return null;
  }

  function getAdminAffiliateOverview() {
    const allLinks = stmtListAllAffiliateLinks.all().map(mapAffiliateLinkRow);
    const allReferrals = stmtListAllAffiliateReferrals.all().map(r =>
      mapAffiliateReferralRow(r, { maskCustomer: false })
    );
    const profileMap = new Map();
    for (const p of stmtListAllAffiliateProfiles.all()) {
      profileMap.set(p.user_id, {
        payoutMethod: p.payout_method || '',
        payoutDetails: p.payout_details || ''
      });
    }

    let totalClicks = 0;
    let totalConversions = 0;
    let pendingCents = 0;
    let paidCents = 0;
    const creatorsMap = new Map();

    const ensureCreator = (userId, email) => {
      if (!creatorsMap.has(userId)) {
        const prof = profileMap.get(userId) || { payoutMethod: '', payoutDetails: '' };
        creatorsMap.set(userId, {
          creatorUserId: userId,
          creatorEmail: email,
          payoutMethod: prof.payoutMethod,
          payoutDetails: prof.payoutDetails,
          linksCount: 0,
          clicks: 0,
          conversions: 0,
          pendingCents: 0,
          paidCents: 0
        });
      }
      return creatorsMap.get(userId);
    };

    for (const link of allLinks) {
      totalClicks += link.clicks;
      const c = ensureCreator(link.creatorUserId, link.creatorEmail);
      c.linksCount += 1;
      c.clicks += link.clicks;
    }

    for (const ref of allReferrals) {
      const c = ensureCreator(ref.creatorUserId, ref.creatorEmail);
      if (ref.status !== 'refunded') {
        totalConversions += 1;
        c.conversions += 1;
        if (ref.status === 'paid') {
          paidCents += ref.commissionCents;
          c.paidCents += ref.commissionCents;
        } else {
          pendingCents += ref.commissionCents;
          c.pendingCents += ref.commissionCents;
        }
      }
    }

    return {
      commissionRate: AFFILIATE_COMMISSION_RATE,
      summary: {
        totalCreators: creatorsMap.size,
        totalLinks: allLinks.length,
        totalClicks,
        totalConversions,
        pendingCents,
        paidCents,
        totalCommissionCents: pendingCents + paidCents
      },
      creators: Array.from(creatorsMap.values()),
      referrals: allReferrals
    };
  }

  function readSeedFramerModules() {
    if (isMemory || !config.framerModulesFile) return {};
    try {
      if (!fs.existsSync(config.framerModulesFile)) return {};
      const parsed = JSON.parse(fs.readFileSync(config.framerModulesFile, 'utf8'));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      const clean = {};
      for (const [compId, url] of Object.entries(parsed)) {
        const valid = sanitizeFramerModuleUrl(url);
        if (compId && valid) clean[String(compId).trim()] = valid;
      }
      return clean;
    } catch (_) {
      return {};
    }
  }

  function getFramerModuleMap() {
    const base = readSeedFramerModules();
    try {
      const row = stmtGetSetting.get('framer_module_urls');
      if (row && row.value) {
        const parsed = JSON.parse(row.value);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [compId, url] of Object.entries(parsed)) {
            if (url === null || url === '') {
              delete base[String(compId).trim()];
            } else {
              const valid = sanitizeFramerModuleUrl(url);
              if (compId && valid) base[String(compId).trim()] = valid;
            }
          }
        }
      }
    } catch (_) {
      // Ignore malformed JSON in settings
    }
    return base;
  }

  function getFramerModuleUrl(compId) {
    if (!compId) return null;
    const map = getFramerModuleMap();
    return map[String(compId).trim()] || null;
  }

  function saveFramerModuleUrls(updates, { replace = false } = {}) {
    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      return { savedCount: 0, totalCount: Object.keys(getFramerModuleMap()).length, invalidIds: [] };
    }
    const next = replace ? {} : getFramerModuleMap();
    let savedCount = 0;
    const invalidIds = [];

    for (const [rawId, rawUrl] of Object.entries(updates)) {
      const compId = String(rawId || '').trim();
      if (!compId) continue;
      if (rawUrl === null || rawUrl === '') {
        if (compId in next) {
          delete next[compId];
          savedCount += 1;
        }
        continue;
      }
      const valid = sanitizeFramerModuleUrl(rawUrl);
      if (!valid) {
        invalidIds.push(compId);
        continue;
      }
      next[compId] = valid;
      savedCount += 1;
    }

    const serialized = JSON.stringify(next);
    stmtSetSetting.run('framer_module_urls', serialized);
    turso.enqueueWrite(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      ['framer_module_urls', serialized]
    );

    if (!isMemory && !config.isProd && config.framerModulesFile) {
      try {
        fs.writeFileSync(config.framerModulesFile, JSON.stringify(next, null, 2) + '\n', 'utf8');
      } catch (_) {
        // Ignore read-only filesystem errors
      }
    }

    return {
      savedCount,
      totalCount: Object.keys(next).length,
      invalidIds,
      modules: next
    };
  }

  function close() {
    db.close();
  }

  return {
    get signingSecret() {
      return signingSecret;
    },
    ready,
    flush: () => turso.flush(),
    tursoStatus: () => turso.getStatus(),
    issueLicense,
    findActiveLicenseByKey,
    findLicenseByExternalId,
    findActiveLicensesByEmail,
    revokeLicenseByKey,
    revokeLicenseByPaymentIntent,
    recordStripeEvent,
    logExport,
    getExportCount,
    recordAnalyticsEvent,
    getAnalyticsSummary,
    findUserById,
    findUserByEmail,
    findUserByGoogleSub,
    createEmailUser,
    touchUserLogin,
    upsertGoogleUser,
    getDailyUsage,
    checkAndRecordDailyUsage,
    findAffiliateLinkByCode,
    createAffiliateLink,
    incrementAffiliateClick,
    deactivateAffiliateLink,
    recordAffiliateConversion,
    refundAffiliateConversionByPaymentIntent,
    saveAffiliatePayoutProfile,
    getAffiliateDashboard,
    markAffiliateReferralPaid,
    getAdminAffiliateOverview,
    getFramerModuleMap,
    getFramerModuleUrl,
    saveFramerModuleUrls,
    close
  };
}

module.exports = {
  createDatabase,
  generateLicenseKey,
  toPublicUser,
  sanitizeFramerModuleUrl,
  AFFILIATE_COMMISSION_RATE
};
