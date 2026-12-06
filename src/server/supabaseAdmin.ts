import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedConfigSignature = '';
let bucketVerified = false;

export function getSupabaseConfig() {
  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = String(process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const bucket = String(process.env.SUPABASE_STORAGE_BUCKET || 'galeri-erte').trim() || 'galeri-erte';

  return {
    url,
    serviceRoleKey,
    anonKey,
    bucket,
    isServerConfigured: Boolean(url && serviceRoleKey),
  };
}

export function getPublicSupabaseClientConfig(): { url: string; anonKey: string; bucket: string } | null {
  const url = String(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const anonKey = String(process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  const bucket = String(process.env.SUPABASE_STORAGE_BUCKET || 'galeri-erte').trim() || 'galeri-erte';
  if (!url || !anonKey) return null;
  return { url, anonKey, bucket };
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.isServerConfigured) {
    return null;
  }
  const signature = `${cfg.url}|${cfg.serviceRoleKey}`;
  if (cachedClient && cachedConfigSignature === signature) {
    return cachedClient;
  }
  cachedClient = createClient(cfg.url, cfg.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  cachedConfigSignature = signature;
  bucketVerified = false;
  return cachedClient;
}

export async function ensureStorageBucket(client: SupabaseClient, bucketName: string): Promise<void> {
  if (bucketVerified) return;
  try {
    const { data, error } = await client.storage.getBucket(bucketName);
    if (!error && data) {
      if (!data.public) {
        await client.storage.updateBucket(bucketName, { public: true });
      }
      bucketVerified = true;
      return;
    }
    const { error: createErr } = await client.storage.createBucket(bucketName, {
      public: true,
      fileSizeLimit: 31457280,
      allowedMimeTypes: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
        'video/mp4',
        'video/webm',
      ],
    });
    if (!createErr || String(createErr.message || '').toLowerCase().includes('already exists')) {
      bucketVerified = true;
    }
  } catch {
    // Allow upload attempt to surface specific storage errors if needed
  }
}

export function sanitizeStoragePath(input: unknown): string {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (raw.includes('..') || raw.startsWith('/') || raw.includes('\\') || raw.includes('\0')) {
    return '';
  }
  if (!/^(galeri|beranda)\/[a-zA-Z0-9._-]+$/.test(raw)) {
    return '';
  }
  return raw;
}

export function validateMediaUrl(url: unknown): string {
  const trimmed = String(url || '').trim();
  if (!trimmed || trimmed.length > 2048) return '';
  if (trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeFilenameExtension(filename: string, contentType: string): string {
  const mimeToExt: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
  };
  const fromMime = mimeToExt[contentType.toLowerCase()];
  if (fromMime) return fromMime;
  const match = String(filename || '').toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  if (match && ['jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4', 'webm'].includes(match[1])) {
    return match[1] === 'jpeg' ? 'jpg' : match[1];
  }
  return 'bin';
}
