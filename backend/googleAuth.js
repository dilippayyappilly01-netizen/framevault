const { resolveOrigin } = require('./stripe');

function resolveGoogleRedirectUri(req, config) {
  if (config.googleRedirectUri) return config.googleRedirectUri;
  const origin = resolveOrigin(req, config);
  return `${origin}/api/auth/google/callback`;
}

function buildGoogleAuthorizationUrl({ req, config, state }) {
  const redirectUri = resolveGoogleRedirectUri(req, config);
  const params = new URLSearchParams({
    client_id: config.googleClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state: String(state),
    prompt: 'select_account',
    access_type: 'online'
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

async function exchangeGoogleCodeForProfile({ code, req, config }) {
  const redirectUri = resolveGoogleRedirectUri(req, config);
  const tokenParams = new URLSearchParams({
    code: String(code),
    client_id: config.googleClientId,
    client_secret: config.googleClientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code'
  });

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenParams.toString()
  });

  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(tokenJson.error_description || tokenJson.error || 'Google token exchange failed');
  }

  const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` }
  });
  const profile = await profileRes.json().catch(() => ({}));
  if (!profileRes.ok || !profile.sub || !profile.email) {
    throw new Error('Failed to retrieve Google account profile');
  }

  if (profile.email_verified === false) {
    throw new Error('Google email address is not verified');
  }

  return {
    googleSub: String(profile.sub),
    email: String(profile.email).trim().toLowerCase(),
    name: String(profile.name || profile.given_name || '').trim(),
    avatarUrl: profile.picture ? String(profile.picture) : null
  };
}

module.exports = {
  resolveGoogleRedirectUri,
  buildGoogleAuthorizationUrl,
  exchangeGoogleCodeForProfile
};
