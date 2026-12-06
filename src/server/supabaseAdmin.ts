import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_STORAGE_BUCKET = 'galeri-erte';
export const SISTE_MEDIA_TABLE = 'siste_media';
export const GALLERY_ITEMS_TABLE = 'gallery_items';

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

function getServerSupabaseConfig(): { url: string; serviceRoleKey: string } {
  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, serviceRoleKey };
}

export function isSupabaseServerConfigured(): boolean {
  const { url, serviceRoleKey } = getServerSupabaseConfig();
  return Boolean(url && serviceRoleKey && /^https?:\/\/.+/i.test(url));
}

export function isSupabaseReadConfigured(): boolean {
  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
  ).trim();
  return Boolean(url && key && /^https?:\/\/.+/i.test(url));
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const { url, serviceRoleKey } = getServerSupabaseConfig();
  if (!url || !serviceRoleKey || !/^https?:\/\/.+/i.test(url)) {
    return null;
  }
  const sig = `${url}|${serviceRoleKey.slice(0, 12)}`;
  if (!cachedClient || cachedSignature !== sig) {
    cachedSignature = sig;
    cachedClient = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return cachedClient;
}

export function getSupabaseServerReader(): SupabaseClient | null {
  const admin = getSupabaseAdmin();
  if (admin) return admin;
  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = String(process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !anonKey || !/^https?:\/\/.+/i.test(url)) {
    return null;
  }
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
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

export function extractStoragePathFromPublicUrl(url: unknown): string {
  const raw = String(url || '').trim();
  if (!raw) return '';
  const marker = `/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/`;
  const idx = raw.indexOf(marker);
  if (idx === -1) return '';
  const withoutQuery = raw.slice(idx + marker.length).split('?')[0].split('#')[0];
  try {
    return sanitizeStoragePath(decodeURIComponent(withoutQuery));
  } catch {
    return sanitizeStoragePath(withoutQuery);
  }
}

export function validateSafeMediaUrl(url: unknown): string {
  const trimmed = String(url || '').trim();
  if (!trimmed || trimmed.length > 2048) return '';
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) return trimmed;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

function isStorageNotFoundError(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes('not found') || lower.includes('404') || lower.includes('no such');
}

export async function removeStorageObjectServer(storagePath: string): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) return;
  const safePath = sanitizeStoragePath(storagePath);
  if (!safePath) return;

  const { error } = await admin.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .remove([safePath]);

  if (error && !isStorageNotFoundError(String(error.message || ''))) {
    throw new Error(`Gagal menghapus file dari Supabase Storage: ${error.message}`);
  }
}
