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

    return {
      rangeDays: days,
      generatedAt: new Date().toISOString(),
      totals: {
        liveNow: Number(liveStats.cnt || 0),
        pageviewsToday: Number(todayStats.pv || 0),
        uniqueToday: Number(todayStats.uv || 0),
        pageviews: Number(rangePageviews.pv || 0),
        uniqueVisitors: Number(rangePageviews.uv || 0),
        componentViews: Number(compViews.cnt || 0),
        canvasOpens: Number(canvasOpens.cnt || 0),
        checkoutClicks: Number(checkoutClicks.cnt || 0),
        activeLicenses: Number(stmtCountActiveLicenses.get()?.cnt || 0),
        totalExports: Number(stmtCountTotalExports.get()?.cnt || 0)
      },
      daily,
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
    close
  };
}

module.exports = { createDatabase, generateLicenseKey, toPublicUser };
