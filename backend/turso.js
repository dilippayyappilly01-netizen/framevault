function normalizeTursoEndpoint(rawUrl) {
  const s = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  let httpUrl = s;
  if (httpUrl.startsWith('libsql://')) {
    httpUrl = 'https://' + httpUrl.slice('libsql://'.length);
  } else if (httpUrl.startsWith('wss://')) {
    httpUrl = 'https://' + httpUrl.slice('wss://'.length);
  } else if (httpUrl.startsWith('ws://')) {
    httpUrl = 'http://' + httpUrl.slice('ws://'.length);
  }
  return httpUrl.endsWith('/v2/pipeline') ? httpUrl : `${httpUrl}/v2/pipeline`;
}

function toHranaArg(val) {
  if (val === null || val === undefined) return { type: 'null' };
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return { type: 'integer', value: String(val) };
    return { type: 'float', value: val };
  }
  if (typeof val === 'boolean') return { type: 'integer', value: val ? '1' : '0' };
  return { type: 'text', value: String(val) };
}

function parseHranaCell(cell) {
  if (!cell || cell.type === 'null') return null;
  if (cell.type === 'integer') return Number(cell.value);
  if (cell.type === 'float') return Number(cell.value);
  return cell.value ?? null;
}

function parseHranaRows(executeResult) {
  const cols = (executeResult?.cols || []).map(c => c.name);
  const rows = executeResult?.rows || [];
  return rows.map(row => {
    const obj = {};
    for (let i = 0; i < cols.length; i++) {
      obj[cols[i]] = parseHranaCell(row[i]);
    }
    return obj;
  });
}

function createTursoClient(config) {
  const endpoint = normalizeTursoEndpoint(config.tursoDatabaseUrl);
  const authToken = String(config.tursoAuthToken || '').trim();
  const enabled = Boolean(endpoint && authToken);

  let writeChain = Promise.resolve();
  let lastError = null;
  let hydrated = false;

  async function executePipeline(statements) {
    if (!enabled) return [];
    const requests = statements.map(st => ({
      type: 'execute',
      stmt: {
        sql: st.sql,
        ...(Array.isArray(st.args) && st.args.length > 0
          ? { args: st.args.map(toHranaArg) }
          : {})
      }
    }));
    requests.push({ type: 'close' });

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ requests })
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Turso HTTP ${res.status}: ${txt.slice(0, 200)}`);
    }

    const data = await res.json();
    const results = data?.results || [];
    const out = [];
    for (let i = 0; i < statements.length; i++) {
      const item = results[i];
      if (!item || item.type === 'error') {
        throw new Error(item?.error?.message || `Turso SQL error at statement ${i}`);
      }
      out.push(parseHranaRows(item.response?.result));
    }
    return out;
  }

  function enqueueWrite(sql, args = []) {
    if (!enabled) return Promise.resolve();
    const run = async () => {
      try {
        await executePipeline([{ sql, args }]);
        lastError = null;
      } catch (err) {
        // Retry once on transient network blip
        try {
          await executePipeline([{ sql, args }]);
          lastError = null;
        } catch (err2) {
          lastError = err2.message || String(err2);
        }
      }
    };
    writeChain = writeChain.then(run, run);
    return writeChain;
  }

  async function hydrateLocalDb(localDb) {
    if (!enabled) return { hydrated: false, licenseCount: 0 };

    const schemaStatements = [
      {
        sql: `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS licenses (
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
        )`
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS stripe_events (
          event_id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          processed_at TEXT NOT NULL
        )`
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS export_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          license_key TEXT NOT NULL,
          component_id TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS analytics_events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          event_type TEXT NOT NULL,
          path TEXT NOT NULL DEFAULT '/',
          target TEXT,
          referrer TEXT,
          visitor_hash TEXT NOT NULL,
          device TEXT NOT NULL DEFAULT 'desktop',
          created_at TEXT NOT NULL
        )`
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS users (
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
        )`
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS affiliate_links (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code TEXT UNIQUE NOT NULL,
          creator_user_id TEXT NOT NULL,
          creator_email TEXT NOT NULL,
          label TEXT NOT NULL DEFAULT '',
          commission_rate REAL NOT NULL DEFAULT 0.4,
          clicks INTEGER NOT NULL DEFAULT 0,
          active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL
        )`
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS affiliate_referrals (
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
        )`
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS affiliate_profiles (
          user_id TEXT PRIMARY KEY,
          payout_method TEXT NOT NULL DEFAULT '',
          payout_details TEXT NOT NULL DEFAULT '',
          updated_at TEXT NOT NULL
        )`
      }
    ];

    await executePipeline(schemaStatements);

    const ninetyDaysAgo = new Date(Date.now() - 90 * 86_400_000).toISOString();
    const [
      settingsRows,
      licenseRows,
      eventRows,
      analyticsRows,
      userRows,
      affLinkRows,
      affRefRows,
      affProfileRows
    ] = await executePipeline([
      { sql: 'SELECT key, value FROM settings' },
      {
        sql: 'SELECT license_key, email, amount_cents, currency, method, external_id, payment_intent_id, active, created_at, revoked_at FROM licenses ORDER BY id ASC'
      },
      { sql: 'SELECT event_id, event_type, processed_at FROM stripe_events' },
      {
        sql: 'SELECT event_type, path, target, referrer, visitor_hash, device, created_at FROM analytics_events WHERE created_at >= ? ORDER BY id DESC LIMIT 10000',
        args: [ninetyDaysAgo]
      },
      {
        sql: 'SELECT user_id, email, name, avatar_url, password_hash, google_sub, email_verified, created_at, last_login_at FROM users ORDER BY id ASC'
      },
      {
        sql: 'SELECT code, creator_user_id, creator_email, label, commission_rate, clicks, active, created_at FROM affiliate_links ORDER BY id ASC'
      },
      {
        sql: 'SELECT referral_id, affiliate_code, creator_user_id, creator_email, customer_email, license_key, payment_intent_id, order_amount_cents, commission_rate, commission_cents, currency, method, status, created_at, paid_at, refunded_at FROM affiliate_referrals ORDER BY id ASC'
      },
      {
        sql: 'SELECT user_id, payout_method, payout_details, updated_at FROM affiliate_profiles'
      }
    ]);

    const upsertSetting = localDb.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    for (const s of settingsRows) {
      if (s.key && s.value != null) upsertSetting.run(String(s.key), String(s.value));
    }

    const upsertLicense = localDb.prepare(`
      INSERT INTO licenses (
        license_key, email, amount_cents, currency, method, external_id, payment_intent_id, active, created_at, revoked_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(license_key) DO UPDATE SET
        active = excluded.active,
        revoked_at = excluded.revoked_at
    `);
    for (const r of licenseRows) {
      if (!r.license_key) continue;
      try {
        upsertLicense.run(
          String(r.license_key),
          String(r.email || 'customer@framevault.dev'),
          Number(r.amount_cents || config.licensePriceCents),
          String(r.currency || 'usd'),
          String(r.method || 'razorpay'),
          r.external_id != null ? String(r.external_id) : null,
          r.payment_intent_id != null ? String(r.payment_intent_id) : null,
          Number(r.active ? 1 : 0),
          String(r.created_at || new Date().toISOString()),
          r.revoked_at != null ? String(r.revoked_at) : null
        );
      } catch (_) {
        // Skip conflicting rows
      }
    }

    const upsertEvent = localDb.prepare(
      'INSERT OR IGNORE INTO stripe_events (event_id, event_type, processed_at) VALUES (?, ?, ?)'
    );
    for (const ev of eventRows) {
      if (ev.event_id) {
        upsertEvent.run(
          String(ev.event_id),
          String(ev.event_type || 'unknown'),
          String(ev.processed_at || new Date().toISOString())
        );
      }
    }

    if (Array.isArray(analyticsRows) && analyticsRows.length > 0) {
      const existingAnalytics = localDb.prepare('SELECT COUNT(*) AS cnt FROM analytics_events').get()?.cnt || 0;
      if (existingAnalytics === 0) {
        const insertAnalytics = localDb.prepare(`
          INSERT INTO analytics_events (event_type, path, target, referrer, visitor_hash, device, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        for (let i = analyticsRows.length - 1; i >= 0; i--) {
          const a = analyticsRows[i];
          if (!a || !a.event_type) continue;
          try {
            insertAnalytics.run(
              String(a.event_type),
              String(a.path || '/'),
              a.target != null ? String(a.target) : null,
              a.referrer != null ? String(a.referrer) : 'direct',
              String(a.visitor_hash || 'anon'),
              String(a.device || 'desktop'),
              String(a.created_at || new Date().toISOString())
            );
          } catch (_) {
            // Skip malformed analytics rows
          }
        }
      }
    }

    if (Array.isArray(userRows) && userRows.length > 0) {
      const upsertUser = localDb.prepare(`
        INSERT INTO users (
          user_id, email, name, avatar_url, password_hash, google_sub, email_verified, created_at, last_login_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          name = excluded.name,
          avatar_url = excluded.avatar_url,
          google_sub = COALESCE(users.google_sub, excluded.google_sub),
          email_verified = MAX(users.email_verified, excluded.email_verified),
          last_login_at = excluded.last_login_at
      `);
      for (const u of userRows) {
        if (!u || !u.user_id || !u.email) continue;
        try {
          upsertUser.run(
            String(u.user_id),
            String(u.email).trim().toLowerCase(),
            u.name != null ? String(u.name) : '',
            u.avatar_url != null ? String(u.avatar_url) : null,
            u.password_hash != null ? String(u.password_hash) : null,
            u.google_sub != null ? String(u.google_sub) : null,
            Number(u.email_verified ? 1 : 0),
            String(u.created_at || new Date().toISOString()),
            u.last_login_at != null ? String(u.last_login_at) : null
          );
        } catch (_) {
          // Skip conflicting user rows
        }
      }
    }

    if (Array.isArray(affLinkRows) && affLinkRows.length > 0) {
      const upsertAffLink = localDb.prepare(`
        INSERT INTO affiliate_links (
          code, creator_user_id, creator_email, label, commission_rate, clicks, active, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(code) DO UPDATE SET
          clicks = MAX(affiliate_links.clicks, excluded.clicks),
          active = excluded.active
      `);
      for (const l of affLinkRows) {
        if (!l || !l.code) continue;
        try {
          upsertAffLink.run(
            String(l.code),
            String(l.creator_user_id || ''),
            String(l.creator_email || ''),
            String(l.label || ''),
            Number(l.commission_rate ?? 0.4),
            Number(l.clicks || 0),
            Number(l.active ? 1 : 0),
            String(l.created_at || new Date().toISOString())
          );
        } catch (_) {
          // Skip conflicting rows
        }
      }
    }

    if (Array.isArray(affRefRows) && affRefRows.length > 0) {
      const upsertAffRef = localDb.prepare(`
        INSERT INTO affiliate_referrals (
          referral_id, affiliate_code, creator_user_id, creator_email, customer_email,
          license_key, payment_intent_id, order_amount_cents, commission_rate,
          commission_cents, currency, method, status, created_at, paid_at, refunded_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(license_key) DO UPDATE SET
          status = excluded.status,
          paid_at = excluded.paid_at,
          refunded_at = excluded.refunded_at
      `);
      for (const r of affRefRows) {
        if (!r || !r.referral_id || !r.license_key) continue;
        try {
          upsertAffRef.run(
            String(r.referral_id),
            String(r.affiliate_code || ''),
            String(r.creator_user_id || ''),
            String(r.creator_email || ''),
            String(r.customer_email || ''),
            String(r.license_key),
            r.payment_intent_id != null ? String(r.payment_intent_id) : null,
            Number(r.order_amount_cents || 0),
            Number(r.commission_rate ?? 0.4),
            Number(r.commission_cents || 0),
            String(r.currency || 'usd'),
            String(r.method || 'unknown'),
            String(r.status || 'pending'),
            String(r.created_at || new Date().toISOString()),
            r.paid_at != null ? String(r.paid_at) : null,
            r.refunded_at != null ? String(r.refunded_at) : null
          );
        } catch (_) {
          // Skip conflicting rows
        }
      }
    }

    if (Array.isArray(affProfileRows) && affProfileRows.length > 0) {
      const upsertAffProfile = localDb.prepare(`
        INSERT INTO affiliate_profiles (user_id, payout_method, payout_details, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          payout_method = excluded.payout_method,
          payout_details = excluded.payout_details,
          updated_at = excluded.updated_at
      `);
      for (const p of affProfileRows) {
        if (!p || !p.user_id) continue;
        try {
          upsertAffProfile.run(
            String(p.user_id),
            String(p.payout_method || ''),
            String(p.payout_details || ''),
            String(p.updated_at || new Date().toISOString())
          );
        } catch (_) {
          // Skip conflicting rows
        }
      }
    }

    hydrated = true;
    lastError = null;
    return { hydrated: true, licenseCount: licenseRows.length };
  }

  return {
    enabled,
    endpoint,
    executePipeline,
    enqueueWrite,
    hydrateLocalDb,
    flush: () => writeChain,
    getStatus: () => ({ enabled, hydrated, lastError })
  };
}

module.exports = {
  normalizeTursoEndpoint,
  createTursoClient
};
