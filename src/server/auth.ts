import crypto from 'node:crypto';
import type { ApiRequest, ApiResponse } from './http.ts';
import {
  appendSetCookie,
  checkCsrfOrigin,
  isHttpsRequest,
  parseCookies,
  sendJson,
} from './http.ts';
import { getSupabaseAdmin } from './supabaseAdmin.ts';

const COOKIE_NAME = 'erte_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24;
const ADMIN_HASH_KEY = 'admin_password_hash';

let ephemeralSigningSecret: Buffer | null = null;
let memoryClaimedHash: string | null = null;

function getSessionSigningKey(): Buffer {
  const envSecret = String(
    process.env.ADMIN_SESSION_SECRET || process.env.SESSION_SECRET || ''
  ).trim();
  if (envSecret) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (serviceKey) {
    return crypto.createHmac('sha256', serviceKey).update('galeri-erte-session-v1').digest();
  }
  if (!ephemeralSigningSecret) {
    ephemeralSigningSecret = crypto.randomBytes(32);
  }
  return ephemeralSigningSecret;
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export async function getStoredAdminHash(): Promise<string | null> {
  if (memoryClaimedHash) return memoryClaimedHash;
  const sb = getSupabaseAdmin();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from('admin_settings')
      .select('value')
      .eq('key', ADMIN_HASH_KEY)
      .maybeSingle();
    if (!error && data && typeof data.value === 'string' && data.value.includes(':')) {
      memoryClaimedHash = data.value;
      return data.value;
    }
  } catch {
    // Table may not exist yet before schema.sql is executed
  }
  return null;
}

export async function saveClaimedAdminHash(hash: string): Promise<{ ok: boolean; conflict?: boolean }> {
  if (memoryClaimedHash) {
    return { ok: false, conflict: true };
  }
  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const existing = await getStoredAdminHash();
      if (existing) {
        return { ok: false, conflict: true };
      }
      const { error } = await sb.from('admin_settings').insert({
        key: ADMIN_HASH_KEY,
        value: hash,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        if (String(error.code) === '23505') {
          return { ok: false, conflict: true };
        }
      }
    } catch {
      // Fall back to process memory if admin_settings table isn't created yet
    }
  }
  memoryClaimedHash = hash;
  return { ok: true };
}

export async function getAuthConfigurationState(): Promise<{
  envConfigured: boolean;
  setupRequired: boolean;
}> {
  const envPass = String(process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    return { envConfigured: true, setupRequired: false };
  }
  const claimedHash = await getStoredAdminHash();
  return {
    envConfigured: false,
    setupRequired: !claimedHash,
  };
}

export async function verifyAdminCredentials(username: string, password: string): Promise<boolean> {
  if (username.trim().toLowerCase() !== 'admin') {
    return false;
  }
  const envPass = String(process.env.ADMIN_PASSWORD || '');
  if (envPass) {
    return safeEqualStrings(password, envPass);
  }
  const claimedHash = await getStoredAdminHash();
  if (!claimedHash) {
    return false;
  }
  return verifyPasswordScrypt(password, claimedHash);
}

export function createSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'admin',
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payload)
    .digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (parsed.sub !== 'admin') return false;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}

export function setAdminSessionCookie(req: ApiRequest, res: ApiResponse, token: string): void {
  const secure = isHttpsRequest(req);
  const attrs = secure
    ? `Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${SESSION_TTL_SECONDS}`
    : `Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}`;
  appendSetCookie(res, `${COOKIE_NAME}=${encodeURIComponent(token)}; ${attrs}`);
}

export function clearAdminSessionCookie(req: ApiRequest, res: ApiResponse): void {
  const secure = isHttpsRequest(req);
  const attrs = secure
    ? 'Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0'
    : 'Path=/; HttpOnly; SameSite=Lax; Max-Age=0';
  appendSetCookie(res, `${COOKIE_NAME}=; ${attrs}`);
}

export function isRequestAuthenticated(req: ApiRequest): boolean {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  return verifySessionToken(token);
}

export function requireAdminAuth(req: ApiRequest, res: ApiResponse): boolean {
  if (!checkCsrfOrigin(req)) {
    sendJson(res, 403, { error: 'Permintaan lintas domain tidak diizinkan.' });
    return false;
  }
  if (!isRequestAuthenticated(req)) {
    sendJson(res, 401, { error: 'Sesi admin belum aktif atau sudah berakhir. Silakan login ulang.' });
    return false;
  }
  return true;
}
