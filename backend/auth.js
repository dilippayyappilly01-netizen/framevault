const crypto = require('crypto');

const ACCESS_COOKIE_NAME = 'ok_access';
const SESSION_COOKIE_NAME = 'ok_session';
const OAUTH_STATE_COOKIE_NAME = 'ok_oauth_state';
const AFFILIATE_COOKIE_NAME = 'ok_ref';
const ONE_YEAR_SECONDS = 31536000;
const THIRTY_DAYS_SECONDS = 2592000;
const OAUTH_STATE_TTL_SECONDS = 600;

function signLicensePayload(licenseKey, secret) {
  const sig = crypto
    .createHmac('sha256', secret)
    .update(String(licenseKey))
    .digest('hex');
  return `${licenseKey}.${sig}`;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!password || !storedHash) return false;
  const parts = String(storedHash).split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch (_) {
    return false;
  }
}

function signTokenPayload(payloadObj, secret) {
  const encoded = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('hex');
  return `${encoded}.${sig}`;
}

function verifyTokenPayload(rawToken, secret) {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const dotIdx = rawToken.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = rawToken.slice(0, dotIdx);
  const sig = rawToken.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('hex');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.exp && Date.now() > Number(parsed.exp)) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const map = {};
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const k = pair.slice(0, idx).trim();
      const rawV = pair.slice(idx + 1).trim();
      try {
        map[k] = decodeURIComponent(rawV);
      } catch (_) {
        map[k] = rawV;
      }
    }
  }
  return map;
}

function isRequestSecure(req, config) {
  if (config.cookieSecure) return true;
  if (req.socket && req.socket.encrypted) return true;
  if (config.trustProxy) {
    const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
    if (proto === 'https') return true;
  }
  return false;
}

function buildAccessCookieHeader(licenseKey, req, config, secret) {
  const signed = signLicensePayload(licenseKey, secret);
  const securePart = isRequestSecure(req, config) ? '; Secure' : '';
  return `${ACCESS_COOKIE_NAME}=${encodeURIComponent(signed)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${ONE_YEAR_SECONDS}${securePart}`;
}

function buildClearCookieHeader(req, config) {
  const securePart = isRequestSecure(req, config) ? '; Secure' : '';
  return `${ACCESS_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${securePart}`;
}

function buildSessionCookieHeader(userId, req, config, secret) {
  const token = signTokenPayload(
    { uid: String(userId), exp: Date.now() + THIRTY_DAYS_SECONDS * 1000 },
    secret
  );
  const securePart = isRequestSecure(req, config) ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${THIRTY_DAYS_SECONDS}${securePart}`;
}

function buildClearSessionCookieHeader(req, config) {
  const securePart = isRequestSecure(req, config) ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${securePart}`;
}

function buildOAuthStateCookieHeader(state, req, config, secret) {
  const token = signTokenPayload(
    { state: String(state), exp: Date.now() + OAUTH_STATE_TTL_SECONDS * 1000 },
    secret
  );
  const securePart = isRequestSecure(req, config) ? '; Secure' : '';
  return `${OAUTH_STATE_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${OAUTH_STATE_TTL_SECONDS}${securePart}`;
}

function buildClearOAuthStateCookieHeader(req, config) {
  const securePart = isRequestSecure(req, config) ? '; Secure' : '';
  return `${OAUTH_STATE_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${securePart}`;
}

function verifyOAuthStateFromRequest(req, expectedState, secret) {
  if (!expectedState) return false;
  const cookies = parseCookies(req);
  const payload = verifyTokenPayload(cookies[OAUTH_STATE_COOKIE_NAME], secret);
  if (!payload || !payload.state) return false;
  const a = Buffer.from(String(payload.state), 'utf8');
  const b = Buffer.from(String(expectedState), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function buildAffiliateCookieHeader(code, req, config, secret) {
  const token = signTokenPayload(
    { ref: String(code), exp: Date.now() + THIRTY_DAYS_SECONDS * 1000 },
    secret
  );
  const securePart = isRequestSecure(req, config) ? '; Secure' : '';
  return `${AFFILIATE_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${THIRTY_DAYS_SECONDS}${securePart}`;
}

function verifyAffiliateCodeFromRequest(req, secret) {
  const cookies = parseCookies(req);
  const payload = verifyTokenPayload(cookies[AFFILIATE_COOKIE_NAME], secret);
  if (!payload || !payload.ref) return null;
  return String(payload.ref).trim();
}

function verifySessionFromRequest(req, db) {
  const cookies = parseCookies(req);
  const payload = verifyTokenPayload(cookies[SESSION_COOKIE_NAME], db.signingSecret);
  if (!payload || !payload.uid) return null;
  return db.findUserById(payload.uid);
}

function verifyLicenseFromRequest(req, db) {
  const cookies = parseCookies(req);
  const rawToken = cookies[ACCESS_COOKIE_NAME] || '';
  const dotIdx = rawToken.lastIndexOf('.');
  if (dotIdx <= 0) return null;

  const key = rawToken.slice(0, dotIdx);
  const sig = rawToken.slice(dotIdx + 1);
  if (!key || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', db.signingSecret)
    .update(key)
    .digest('hex');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  return db.findActiveLicenseByKey(key);
}

module.exports = {
  ACCESS_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  OAUTH_STATE_COOKIE_NAME,
  AFFILIATE_COOKIE_NAME,
  signLicensePayload,
  hashPassword,
  verifyPassword,
  signTokenPayload,
  verifyTokenPayload,
  parseCookies,
  isRequestSecure,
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
};
