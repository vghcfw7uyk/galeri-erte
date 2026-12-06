import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_STORAGE_BUCKET = 'galeri-erte';
export const SISTE_MEDIA_TABLE = 'siste_media';
export const GALLERY_ITEMS_TABLE = 'gallery_items';

const rawSupabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawSupabaseAnonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

function isValidHttpUrl(value: string): boolean {
  return /^https?:\/\/.+/i.test(value);
}

export const isSupabaseConfigured = Boolean(
  rawSupabaseUrl && rawSupabaseAnonKey && isValidHttpUrl(rawSupabaseUrl)
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawSupabaseUrl, rawSupabaseAnonKey)
  : null;

export interface CloudGalleryItem {
  id: string;
  title: string;
  type: 'photo' | 'video';
  category: string;
  date: string;
  url: string;
  poster: string;
  storagePath: string;
}

export interface CloudHomeInfoItem {
  id: string;
  category: string;
  date: string;
  title: string;
  body: string;
}

export interface CloudHomeMedia {
  heroPhoto: string;
  heroTitle: string;
  welcomeQuote: string;
  heroBadge: string;
  heroBadgeEnabled: boolean;
  headerTitle?: string;
  infos?: CloudHomeInfoItem[];
  storagePath: string;
}

interface GalleryDbRow {
  id: string;
  title: string;
  type: string;
  category: string | null;
  date: string;
  url: string;
  poster: string | null;
  storage_path: string | null;
  created_at?: string;
}

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_VIDEO_MIME = new Set(['video/mp4', 'video/webm']);

function mapDbRow(row: GalleryDbRow): CloudGalleryItem {
  return {
    id: String(row.id),
    title: String(row.title || ''),
    type: row.type === 'video' ? 'video' : 'photo',
    category: String(row.category || ''),
    date: String(row.date || ''),
    url: String(row.url || ''),
    poster: String(row.poster || ''),
    storagePath: String(row.storage_path || ''),
  };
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

function compressImageToBlob(file: File): Promise<{ blob: Blob; contentType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1440;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ blob: file, contentType: file.type || 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Gagal memproses gambar.'));
              return;
            }
            resolve({ blob, contentType: 'image/jpeg' });
          },
          'image/jpeg',
          0.84
        );
      };
      img.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg =
      typeof payload.error === 'string' && payload.error
        ? payload.error
        : `Permintaan server gagal (${res.status})`;
    throw new Error(msg);
  }
  return payload as T;
}

export async function loginAdminSession(username: string, password: string): Promise<boolean> {
  const data = await apiRequest<{ authenticated?: boolean }>('/api/admin-login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return Boolean(data.authenticated);
}

export async function logoutAdminSession(): Promise<void> {
  await apiRequest<{ authenticated?: boolean }>('/api/admin-logout', {
    method: 'POST',
  }).catch(() => undefined);
}

export async function checkAdminSession(): Promise<boolean> {
  try {
    const data = await apiRequest<{ authenticated?: boolean }>('/api/admin-status', {
      method: 'GET',
    });
    return Boolean(data.authenticated);
  } catch {
    return false;
  }
}

export async function removeStorageObject(storagePath: string): Promise<void> {
  const safePath = sanitizeStoragePath(storagePath);
  if (!safePath) return;

  await apiRequest<{ removed: boolean }>('/api/storage-remove', {
    method: 'POST',
    body: JSON.stringify({ storagePath: safePath }),
  });
}

export async function uploadMediaToBucket(
  file: File,
  folder: 'galeri' | 'beranda' = 'galeri'
): Promise<{ publicUrl: string; storagePath: string }> {
  const mime = String(file.type || '').toLowerCase();
  const isVideo = ALLOWED_VIDEO_MIME.has(mime);
  const isImage = ALLOWED_IMAGE_MIME.has(mime) || mime.startsWith('image/');

  if (!isVideo && !isImage) {
    throw new Error('Format file harus berupa foto (JPG/PNG/WebP/GIF) atau video (MP4/WebM).');
  }

  let uploadBody: Blob = file;
  let contentType = mime || 'image/jpeg';

  if (isVideo) {
    if (file.size > 30 * 1024 * 1024) {
      throw new Error('Ukuran video maksimal 30 MB.');
    }
  } else {
    const compressed = await compressImageToBlob(file);
    uploadBody = compressed.blob;
    contentType = compressed.contentType;
  }

  const safeFolder = folder === 'beranda' ? 'beranda' : 'galeri';
  const signed = await apiRequest<{
    storagePath: string;
    token: string;
    signedUrl: string;
    publicUrl: string;
    contentType: string;
  }>('/api/upload-url', {
    method: 'POST',
    body: JSON.stringify({
      folder: safeFolder,
      contentType,
    }),
  });

  if (supabase && signed.token) {
    const { error: uploadError } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .uploadToSignedUrl(signed.storagePath, signed.token, uploadBody, {
        contentType: signed.contentType || contentType,
        cacheControl: '31536000',
      });

    if (uploadError) {
      throw new Error(
        `Gagal mengunggah ke Supabase Storage (${SUPABASE_STORAGE_BUCKET}): ${uploadError.message}`
      );
    }
  } else if (signed.signedUrl) {
    const putRes = await fetch(signed.signedUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': signed.contentType || contentType,
        'x-upsert': 'true',
      },
      body: uploadBody,
    });
    if (!putRes.ok) {
      throw new Error(`Gagal mengunggah file ke Supabase Storage (${putRes.status}).`);
    }
  } else {
    throw new Error('URL unggahan bertanda tangan tidak valid.');
  }

  return {
    publicUrl: signed.publicUrl,
    storagePath: signed.storagePath,
  };
}

export async function fetchGalleryItems(): Promise<{
  configured: boolean;
  items: CloudGalleryItem[];
}> {
  if (supabase) {
    const { data, error } = await supabase
      .from(GALLERY_ITEMS_TABLE)
      .select('id, title, type, category, date, url, poster, storage_path, created_at')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (!error) {
      return {
        configured: true,
        items: (Array.isArray(data) ? data : []).map((r) => mapDbRow(r as GalleryDbRow)),
      };
    }

    try {
      return await apiRequest<{ configured: boolean; items: CloudGalleryItem[] }>('/api/gallery', {
        method: 'GET',
      });
    } catch {
      throw new Error(`Gagal mengambil data galeri dari Supabase: ${error.message}`);
    }
  }

  return await apiRequest<{ configured: boolean; items: CloudGalleryItem[] }>('/api/gallery', {
    method: 'GET',
  });
}

export async function createGalleryItem(input: {
  title: string;
  type: 'photo' | 'video';
  category?: string;
  date: string;
  url: string;
  poster?: string;
  storagePath?: string;
}): Promise<CloudGalleryItem> {
  const safeUrl = validateSafeMediaUrl(input.url);
  if (!safeUrl) {
    throw new Error('URL foto/video tidak valid. Unggah file ke Supabase Storage atau gunakan URL HTTPS.');
  }
  const title = String(input.title || '').trim().slice(0, 200);
  if (!title) {
    throw new Error('Nama kegiatan wajib diisi.');
  }

  const res = await apiRequest<{ item: CloudGalleryItem }>('/api/gallery', {
    method: 'POST',
    body: JSON.stringify({
      title,
      type: input.type === 'video' ? 'video' : 'photo',
      category: String(input.category || '').trim().slice(0, 100),
      date: input.date,
      url: safeUrl,
      poster: input.poster ? validateSafeMediaUrl(input.poster) : '',
      storagePath: sanitizeStoragePath(input.storagePath) || extractStoragePathFromPublicUrl(safeUrl),
    }),
  });

  return res.item;
}

export async function updateGalleryItem(
  input: {
    id: string;
    title: string;
    type: 'photo' | 'video';
    category?: string;
    date: string;
    url: string;
    poster?: string;
    storagePath?: string;
  },
  previousStoragePath = '',
  previousUrl = ''
): Promise<CloudGalleryItem> {
  const safeUrl = validateSafeMediaUrl(input.url);
  if (!safeUrl) {
    throw new Error('URL foto/video tidak valid.');
  }
  const title = String(input.title || '').trim().slice(0, 200);
  if (!title) {
    throw new Error('Nama kegiatan wajib diisi.');
  }

  const res = await apiRequest<{ item: CloudGalleryItem }>('/api/gallery', {
    method: 'PUT',
    body: JSON.stringify({
      id: input.id,
      title,
      type: input.type === 'video' ? 'video' : 'photo',
      category: String(input.category || '').trim().slice(0, 100),
      date: input.date,
      url: safeUrl,
      poster: input.poster ? validateSafeMediaUrl(input.poster) : '',
      storagePath: sanitizeStoragePath(input.storagePath) || extractStoragePathFromPublicUrl(safeUrl),
      previousStoragePath: sanitizeStoragePath(previousStoragePath),
      previousUrl: validateSafeMediaUrl(previousUrl),
    }),
  });

  return res.item;
}

export async function deleteGalleryItem(
  id: string,
  knownStoragePath = '',
  knownUrl = ''
): Promise<void> {
  await apiRequest<{ deleted: boolean }>('/api/gallery', {
    method: 'DELETE',
    body: JSON.stringify({
      id,
      storagePath: sanitizeStoragePath(knownStoragePath),
      url: validateSafeMediaUrl(knownUrl),
    }),
  });
}

function sanitizeHomeInfos(rawInfos: unknown): CloudHomeInfoItem[] | undefined {
  if (!Array.isArray(rawInfos)) return undefined;
  return rawInfos
    .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
    .slice(0, 50)
    .map((it, idx) => ({
      id: String(it.id || `info-${idx + 1}`).slice(0, 80),
      category: String(it.category || '').trim().slice(0, 80),
      date: String(it.date || '').trim().slice(0, 20),
      title: String(it.title || '').trim().slice(0, 160),
      body: String(it.body || '').trim().slice(0, 1000),
    }))
    .filter((it) => Boolean(it.title || it.body));
}

export async function fetchHomeMedia(): Promise<{
  configured: boolean;
  home: CloudHomeMedia | null;
}> {
  if (supabase) {
    const { data, error } = await supabase
      .from(SISTE_MEDIA_TABLE)
      .select('payload, storage_path')
      .eq('key', 'home_hero')
      .maybeSingle();

    if (!error) {
      if (!data) {
        return { configured: true, home: null };
      }

      const payload = (data.payload || {}) as Record<string, unknown>;
      const heroPhoto = validateSafeMediaUrl(payload.heroPhoto);
      return {
        configured: true,
        home: {
          heroPhoto,
          heroTitle: String(payload.heroTitle || '').trim(),
          welcomeQuote: String(payload.welcomeQuote || '').trim(),
          heroBadge: String(payload.heroBadge || '').trim(),
          heroBadgeEnabled: Boolean(payload.heroBadgeEnabled),
          headerTitle: String(payload.headerTitle || '').trim() || undefined,
          infos: sanitizeHomeInfos(payload.infos),
          storagePath:
            sanitizeStoragePath(data.storage_path) || extractStoragePathFromPublicUrl(heroPhoto),
        },
      };
    }

    try {
      return await apiRequest<{ configured: boolean; home: CloudHomeMedia | null }>(
        '/api/home-media',
        { method: 'GET' }
      );
    } catch {
      throw new Error(`Gagal mengambil pengaturan beranda dari Supabase: ${error.message}`);
    }
  }

  return await apiRequest<{ configured: boolean; home: CloudHomeMedia | null }>('/api/home-media', {
    method: 'GET',
  });
}

export async function saveHomeMedia(
  input: Omit<CloudHomeMedia, 'storagePath'> & { storagePath?: string },
  previousStoragePath = ''
): Promise<CloudHomeMedia> {
  const safeHeroPhoto = validateSafeMediaUrl(input.heroPhoto);
  if (!safeHeroPhoto) {
    throw new Error('URL foto utama tidak valid. Unggah gambar atau gunakan URL HTTPS.');
  }

  const res = await apiRequest<{ home: CloudHomeMedia }>('/api/home-media', {
    method: 'PUT',
    body: JSON.stringify({
      heroPhoto: safeHeroPhoto,
      heroTitle: String(input.heroTitle || 'LIKASAN RT 07 RW 03').trim().slice(0, 120),
      welcomeQuote: String(input.welcomeQuote || '').trim().slice(0, 300),
      heroBadge: String(input.heroBadge || '').trim().slice(0, 60),
      heroBadgeEnabled: Boolean(input.heroBadgeEnabled),
      headerTitle: input.headerTitle,
      infos: input.infos,
      storagePath:
        sanitizeStoragePath(input.storagePath) || extractStoragePathFromPublicUrl(safeHeroPhoto),
      previousStoragePath: sanitizeStoragePath(previousStoragePath),
    }),
  });

  return res.home;
}

export function subscribeGalleryRealtime(channelName: string, onChange: () => void): (() => void) | null {
  if (!supabase) return null;
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: GALLERY_ITEMS_TABLE },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function subscribeHomeMediaRealtime(channelName: string, onChange: () => void): (() => void) | null {
  if (!supabase) return null;
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: SISTE_MEDIA_TABLE, filter: 'key=eq.home_hero' },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
