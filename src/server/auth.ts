import crypto from 'node:crypto';
import type { ApiRequest, ApiResponse } from './http.ts';
import {
  isHttpsRequest,
  isValidCsrfOrSameOrigin,
  parseCookies,
  readJsonBody,
  sendJson,
} from './http.ts';

const COOKIE_NAME = 'galeri_erte_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 12; // 12 jam
const DEFAULT_ADMIN_USERNAME = 'admin';
const DEFAULT_PASSWORD_SALT = 'galeri_erte_rt07_salt_v1';
const DEFAULT_PASSWORD_SCRYPT_HEX =
  'd6ebc07c657ad5c8594b8471c5dbcd19755f1dcca1b4b36d85ef38df332c38dd3312727d631d3f79e3f8677511d3d922531c9a5d5042845c478d09c4fdd5fe8a';

const FALLBACK_RUNTIME_SECRET = crypto.randomBytes(32);

function getSessionSecret(): Buffer {
  const explicit = String(process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit) {
    return crypto.createHash('sha256').update(explicit).digest();
  }
  const serverKey = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.ADMIN_PASSWORD || ''
  ).trim();
  if (serverKey) {
    return crypto
      .createHmac('sha256', 'galeri-erte-session-signing-v1')
      .update(serverKey)
      .digest();
  }
  return FALLBACK_RUNTIME_SECRET;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUser = String(process.env.ADMIN_USERNAME || DEFAULT_ADMIN_USERNAME).trim();
  if (!timingSafeStringEqual(username, expectedUser)) {
    return false;
  }

  const configuredPassword = String(process.env.ADMIN_PASSWORD || '');
  if (configuredPassword) {
    return timingSafeStringEqual(password, configuredPassword);
  }

  const derived = crypto.scryptSync(password, DEFAULT_PASSWORD_SALT, 64);
  const expected = Buffer.from(DEFAULT_PASSWORD_SCRYPT_HEX, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function signSessionToken(username: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      iat: nowSec,
      exp: nowSec + SESSION_TTL_SEC,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  if (!token || !token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');

  if (!timingSafeStringEqual(sigB64, expectedSig)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed || typeof parsed.exp !== 'number') return false;
    return parsed.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function buildCookieHeader(req: ApiRequest, value: string, maxAgeSec: number): string {
  const secure = isHttpsRequest(req);
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

export function isAdminAuthenticated(req: ApiRequest): boolean {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME] || '';
  return verifySessionToken(token);
}

export function requireAdmin(req: ApiRequest, res: ApiResponse): boolean {
  if (!isValidCsrfOrSameOrigin(req)) {
    sendJson(res, 403, { error: 'Permintaan lintas origin ditolak.' });
    return false;
  }
  if (!isAdminAuthenticated(req)) {
    sendJson(res, 401, { error: 'Sesi admin tidak valid atau telah berakhir. Silakan login ulang.' });
    return false;
  }
  return true;
}

export async function handleAdminLogin(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (String(req.method || '').toUpperCase() !== 'POST') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  if (!isValidCsrfOrSameOrigin(req)) {
    sendJson(res, 403, { error: 'Permintaan ditolak.' });
    return;
  }

  try {
    const body = await readJsonBody(req, 16 * 1024);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!verifyAdminCredentials(username, password)) {
      sendJson(res, 401, { error: 'Username atau password salah. Silakan coba kembali.' });
      return;
    }

    const token = signSessionToken(username);
    res.setHeader('Set-Cookie', buildCookieHeader(req, token, SESSION_TTL_SEC));
    sendJson(res, 200, { authenticated: true });
  } catch {
    sendJson(res, 400, { error: 'Format permintaan login tidak valid.' });
  }
}

export function handleAdminLogout(req: ApiRequest, res: ApiResponse): void {
  if (String(req.method || '').toUpperCase() !== 'POST') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  res.setHeader('Set-Cookie', buildCookieHeader(req, '', 0));
  sendJson(res, 200, { authenticated: false });
}

export function handleAdminStatus(req: ApiRequest, res: ApiResponse): void {
  if (String(req.method || '').toUpperCase() !== 'GET') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  sendJson(res, 200, { authenticated: isAdminAuthenticated(req) });
}
