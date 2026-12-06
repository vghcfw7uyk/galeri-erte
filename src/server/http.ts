import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, unknown>;
  cookies?: Record<string, string>;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => void;
}

export function getHeader(req: ApiRequest, name: string): string {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return String(val[0] || '');
  return typeof val === 'string' ? val : '';
}

export function parseCookies(req: ApiRequest): Record<string, string> {
  if (req.cookies && typeof req.cookies === 'object') {
    return req.cookies;
  }
  const header = getHeader(req, 'cookie');
  const out: Record<string, string> = {};
  if (!header) return out;

  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function isHttpsRequest(req: ApiRequest): boolean {
  const xfProto = getHeader(req, 'x-forwarded-proto').toLowerCase();
  if (xfProto.includes('https')) return true;
  const origin = getHeader(req, 'origin').toLowerCase();
  if (origin.startsWith('https://')) return true;
  const referer = getHeader(req, 'referer').toLowerCase();
  if (referer.startsWith('https://')) return true;
  return process.env.NODE_ENV === 'production';
}

export function isValidCsrfOrSameOrigin(req: ApiRequest): boolean {
  const method = String(req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const origin = getHeader(req, 'origin').trim();
  const host = (getHeader(req, 'x-forwarded-host') || getHeader(req, 'host')).trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return false;
      }
    } catch {
      return false;
    }
  }

  const xRequestedWith = getHeader(req, 'x-requested-with').trim();
  if (xRequestedWith === 'XMLHttpRequest') {
    return true;
  }

  return Boolean(origin && host);
}

export async function readJsonBody(
  req: ApiRequest,
  maxBytes = 256 * 1024
): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    const parsed = JSON.parse(req.body || '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  }

  const chunks: Buffer[] = [];
  let total = 0;

  await new Promise<void>((resolve, reject) => {
    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        reject(new Error('Ukuran permintaan melebihi batas.'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => resolve());
    req.on('error', (err) => reject(err));
  });

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
}

export function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const nextRes = res.status(statusCode);
    if (typeof nextRes.json === 'function') {
      nextRes.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
