// Supabase owns Google/Email verification. Provider secrets never enter browser or application data.
export function authSettings(env) {
  const external = !!env.MEMBER_AUTH_PROVIDER && env.MEMBER_AUTH_PROVIDER !== 'sites';
  let url = null;
  try { const u = new URL(env.SUPABASE_URL); if (u.protocol === 'https:' && /^[a-z0-9-]+\.supabase\.co$/.test(u.hostname) && !u.username && !u.password && u.pathname === '/' && !u.search && !u.hash) url = u.origin; } catch {}
  const key = String(env.SUPABASE_PUBLISHABLE_KEY || '');
  let publicKey = key.startsWith('sb_publishable_');
  if (!publicKey) try { publicKey = JSON.parse(atob(key.split('.')[1])).role === 'anon'; } catch {}
  return { provider: external ? 'supabase' : 'sites', enabled: env.MEMBER_AUTH_PROVIDER === 'supabase' && !!url && publicKey, url, key };
}
export function publicAuthSettings(env) {
  const s = authSettings(env);
  return { provider: s.provider, enabled: s.enabled, ...(s.enabled ? { url: s.url, publishableKey: s.key, emailMode: env.MEMBER_EMAIL_MODE === 'otp' ? 'otp' : 'link', googleEnabled: env.SUPABASE_GOOGLE_ENABLED === 'true', emailTestOnly: env.MEMBER_EMAIL_TEST_ONLY === 'true' } : {}) };
}
export async function memberIdentity(request, env) {
  const settings = authSettings(env);
  if (settings.provider === 'sites') {
    const id = request.headers.get('oai-authenticated-user-id');
    return id && id.length <= 200 ? { id, email: request.headers.get('oai-authenticated-user-email') || '', provider: 'sites' } : null;
  }
  // A partial external configuration never falls back to the platform identity.
  if (!settings.enabled) throw Object.assign(new Error('會員登入服務尚未完成設定。'), { status: 503 });
  const authorization = request.headers.get('Authorization');
  if (!authorization) return null;
  if (!/^Bearer [A-Za-z0-9._-]{20,8192}$/.test(authorization)) throw Object.assign(new Error('登入已失效，請重新登入。'), { status: 401 });
  let response;
  try {
    response = await fetch(settings.url + '/auth/v1/user', { headers: { apikey: settings.key, Authorization: authorization }, redirect: 'manual', signal: AbortSignal.timeout(8000) });
  } catch { throw Object.assign(new Error('會員驗證暫時無法連線，資料尚未變更。'), { status: 503 }); }
  if (response.status === 401 || response.status === 403) throw Object.assign(new Error('登入已失效，請重新登入。'), { status: 401 });
  if (!response.ok) throw Object.assign(new Error('會員驗證暫時無法使用。'), { status: 503 });
  const user = await response.json();
  if (!/^[a-f0-9-]{36}$/i.test(user.id || '') || !user.email_confirmed_at || typeof user.email !== 'string') throw Object.assign(new Error('請先完成電子郵件驗證。'), { status: 401 });
  return { id: 'supabase:' + user.id, email: user.email, provider: 'supabase' };
}
