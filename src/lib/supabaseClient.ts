import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_STORAGE_BUCKET = 'galeri-erte';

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
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

function generateRandomHex(bytes = 4): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2, 10);
}

function compressImageToBlob(file: File): Promise<{ blob: Blob; contentType: string; ext: string }> {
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
          resolve({ blob: file, contentType: file.type || 'image/jpeg', ext: 'jpg' });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Gagal memproses gambar.'));
              return;
            }
            resolve({ blob, contentType: 'image/jpeg', ext: 'jpg' });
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

function isStorageNotFoundError(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes('not found') || lower.includes('404') || lower.includes('no such');
}

export async function removeStorageObject(storagePath: string): Promise<void> {
  if (!supabase) return;
  const safePath = sanitizeStoragePath(storagePath);
  if (!safePath) return;

  const { error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .remove([safePath]);

  if (error && !isStorageNotFoundError(String(error.message || ''))) {
    throw new Error(`Gagal menghapus file dari Supabase Storage: ${error.message}`);
  }
}

export async function uploadMediaToBucket(
  file: File,
  folder: 'galeri' | 'beranda' = 'galeri'
): Promise<{ publicUrl: string; storagePath: string }> {
  if (!supabase) {
    throw new Error(
      'Supabase belum terhubung. Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY terlebih dahulu.'
    );
  }

  const mime = String(file.type || '').toLowerCase();
  const isVideo = ALLOWED_VIDEO_MIME.has(mime);
  const isImage = ALLOWED_IMAGE_MIME.has(mime) || mime.startsWith('image/');

  if (!isVideo && !isImage) {
    throw new Error('Format file harus berupa foto (JPG/PNG/WebP/GIF) atau video (MP4/WebM).');
  }

  let uploadBody: Blob = file;
  let contentType = mime || 'image/jpeg';
  let ext = isVideo ? (mime.includes('webm') ? 'webm' : 'mp4') : 'jpg';

  if (isVideo) {
    if (file.size > 30 * 1024 * 1024) {
      throw new Error('Ukuran video maksimal 30 MB.');
    }
  } else {
    const compressed = await compressImageToBlob(file);
    uploadBody = compressed.blob;
    contentType = compressed.contentType;
    ext = compressed.ext;
  }

  const safeFolder = folder === 'beranda' ? 'beranda' : 'galeri';
  const storagePath = `${safeFolder}/${Date.now()}-${generateRandomHex(5)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .upload(storagePath, uploadBody, {
      contentType,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah ke Supabase Storage (${SUPABASE_STORAGE_BUCKET}): ${uploadError.message}`);
  }

  const { data: publicData } = supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .getPublicUrl(storagePath);

  if (!publicData || !publicData.publicUrl) {
    throw new Error('Gagal mendapatkan URL publik dari Supabase Storage.');
  }

  return {
    publicUrl: publicData.publicUrl,
    storagePath,
  };
}

export async function fetchGalleryItems(): Promise<{
  configured: boolean;
  items: CloudGalleryItem[];
}> {
  if (!supabase) {
    return { configured: false, items: [] };
  }

  const { data, error } = await supabase
    .from('gallery_items')
    .select('id, title, type, category, date, url, poster, storage_path, created_at')
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Gagal mengambil data galeri dari Supabase: ${error.message}`);
  }

  return {
    configured: true,
    items: (Array.isArray(data) ? data : []).map((r) => mapDbRow(r as GalleryDbRow)),
  };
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
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
  }

  const safeUrl = validateSafeMediaUrl(input.url);
  if (!safeUrl) {
    throw new Error('URL foto/video tidak valid. Unggah file ke Supabase Storage atau gunakan URL HTTPS.');
  }
  const title = String(input.title || '').trim().slice(0, 200);
  if (!title) {
    throw new Error('Nama kegiatan wajib diisi.');
  }

  const now = new Date().toISOString();
  const id = `gal-${Date.now()}-${generateRandomHex(3)}`;
  const storagePath =
    sanitizeStoragePath(input.storagePath) || extractStoragePathFromPublicUrl(safeUrl);

  const { data, error } = await supabase
    .from('gallery_items')
    .insert({
      id,
      title,
      type: input.type === 'video' ? 'video' : 'photo',
      category: String(input.category || '').trim().slice(0, 100),
      date: input.date || now.slice(0, 10),
      url: safeUrl,
      poster: input.poster ? validateSafeMediaUrl(input.poster) : '',
      storage_path: storagePath,
      created_at: now,
      updated_at: now,
    })
    .select('id, title, type, category, date, url, poster, storage_path')
    .single();

  if (error || !data) {
    throw new Error(`Gagal menyimpan foto ke database Supabase: ${error?.message || 'Unknown error'}`);
  }

  return mapDbRow(data as GalleryDbRow);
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
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  const safeUrl = validateSafeMediaUrl(input.url);
  if (!safeUrl) {
    throw new Error('URL foto/video tidak valid.');
  }
  const title = String(input.title || '').trim().slice(0, 200);
  if (!title) {
    throw new Error('Nama kegiatan wajib diisi.');
  }

  const nextStoragePath =
    sanitizeStoragePath(input.storagePath) || extractStoragePathFromPublicUrl(safeUrl);
  const oldStoragePath =
    sanitizeStoragePath(previousStoragePath) || extractStoragePathFromPublicUrl(previousUrl);

  const { data, error } = await supabase
    .from('gallery_items')
    .update({
      title,
      type: input.type === 'video' ? 'video' : 'photo',
      category: String(input.category || '').trim().slice(0, 100),
      date: input.date,
      url: safeUrl,
      poster: input.poster ? validateSafeMediaUrl(input.poster) : '',
      storage_path: nextStoragePath,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.id)
    .select('id, title, type, category, date, url, poster, storage_path')
    .single();

  if (error || !data) {
    throw new Error(`Gagal memperbarui foto di Supabase: ${error?.message || 'Unknown error'}`);
  }

  if (oldStoragePath && oldStoragePath !== nextStoragePath) {
    await removeStorageObject(oldStoragePath).catch(() => undefined);
  }

  return mapDbRow(data as GalleryDbRow);
}

export async function deleteGalleryItem(
  id: string,
  knownStoragePath = '',
  knownUrl = ''
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  let storagePath =
    sanitizeStoragePath(knownStoragePath) || extractStoragePathFromPublicUrl(knownUrl);

  if (!storagePath) {
    const { data: row, error: lookupError } = await supabase
      .from('gallery_items')
      .select('storage_path, url')
      .eq('id', id)
      .maybeSingle();

    if (lookupError) {
      throw new Error(`Gagal memeriksa data foto di Supabase: ${lookupError.message}`);
    }
    const typedRow = row as { storage_path?: string; url?: string } | null;
    storagePath =
      sanitizeStoragePath(typedRow?.storage_path) ||
      extractStoragePathFromPublicUrl(typedRow?.url);
  }

  if (storagePath) {
    await removeStorageObject(storagePath);
  }

  const { error } = await supabase.from('gallery_items').delete().eq('id', id);
  if (error) {
    throw new Error(`Gagal menghapus data foto dari Supabase: ${error.message}`);
  }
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

const HOME_MEDIA_TABLES = ['siste_media', 'site_media'] as const;
type HomeMediaTable = (typeof HOME_MEDIA_TABLES)[number];
let activeHomeMediaTable: HomeMediaTable = 'siste_media';

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

export async function fetchHomeMedia(): Promise<{
  configured: boolean;
  home: CloudHomeMedia | null;
}> {
  if (!supabase) {
    return { configured: false, home: null };
  }

  const orderedTables: HomeMediaTable[] = [
    activeHomeMediaTable,
    ...HOME_MEDIA_TABLES.filter((t) => t !== activeHomeMediaTable),
  ];

  let rowData: { payload?: unknown; storage_path?: string | null } | null = null;
  let lastError: { code?: string; message?: string } | null = null;

  for (const table of orderedTables) {
    const { data, error } = await supabase
      .from(table)
      .select('payload, storage_path')
      .eq('key', 'home_hero')
      .maybeSingle();

    if (!error) {
      activeHomeMediaTable = table;
      rowData = data;
      lastError = null;
      break;
    }

    lastError = error;
    if (!isMissingTableError(error)) {
      throw new Error(`Gagal mengambil pengaturan beranda dari Supabase: ${error.message}`);
    }
  }

  if (lastError) {
    throw new Error(`Gagal mengambil pengaturan beranda dari Supabase: ${lastError.message || 'Tabel tidak ditemukan'}`);
  }

  if (!rowData) {
    return { configured: true, home: null };
  }

  const payload = (rowData.payload || {}) as Record<string, unknown>;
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
        sanitizeStoragePath(rowData.storage_path) || extractStoragePathFromPublicUrl(heroPhoto),
    },
  };
}

export async function saveHomeMedia(
  input: Omit<CloudHomeMedia, 'storagePath'> & { storagePath?: string },
  previousStoragePath = ''
): Promise<CloudHomeMedia> {
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
  }

  const safeHeroPhoto = validateSafeMediaUrl(input.heroPhoto);
  if (!safeHeroPhoto) {
    throw new Error('URL foto utama tidak valid. Unggah gambar atau gunakan URL HTTPS.');
  }

  const nextStoragePath =
    sanitizeStoragePath(input.storagePath) || extractStoragePathFromPublicUrl(safeHeroPhoto);
  const oldStoragePath = sanitizeStoragePath(previousStoragePath);

  let mergedInfos = sanitizeHomeInfos(input.infos);
  if (mergedInfos === undefined) {
    const existingRes = await fetchHomeMedia().catch(() => null);
    mergedInfos = existingRes?.home?.infos;
  }

  const payload: Record<string, unknown> = {
    heroPhoto: safeHeroPhoto,
    heroTitle: String(input.heroTitle || 'LIKASAN RT 07 RW 03').trim().slice(0, 120),
    welcomeQuote: String(input.welcomeQuote || '').trim().slice(0, 300),
    heroBadge: String(input.heroBadge || '').trim().slice(0, 60),
    heroBadgeEnabled: Boolean(input.heroBadgeEnabled),
  };

  if (input.headerTitle) {
    payload.headerTitle = String(input.headerTitle).trim().slice(0, 120);
  }
  if (mergedInfos !== undefined) {
    payload.infos = mergedInfos;
  }

  const orderedTables: HomeMediaTable[] = [
    activeHomeMediaTable,
    ...HOME_MEDIA_TABLES.filter((t) => t !== activeHomeMediaTable),
  ];

  let lastError: { code?: string; message?: string } | null = null;
  for (const table of orderedTables) {
    const { error } = await supabase.from(table).upsert(
      {
        key: 'home_hero',
        payload,
        storage_path: nextStoragePath,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );

    if (!error) {
      activeHomeMediaTable = table;
      lastError = null;
      break;
    }

    lastError = error;
    if (!isMissingTableError(error)) {
      throw new Error(`Gagal menyimpan pengaturan beranda ke Supabase: ${error.message}`);
    }
  }

  if (lastError) {
    throw new Error(`Gagal menyimpan pengaturan beranda ke Supabase: ${lastError.message || 'Tabel tidak ditemukan'}`);
  }

  if (oldStoragePath && oldStoragePath !== nextStoragePath) {
    await removeStorageObject(oldStoragePath).catch(() => undefined);
  }

  return {
    heroPhoto: safeHeroPhoto,
    heroTitle: String(payload.heroTitle),
    welcomeQuote: String(payload.welcomeQuote),
    heroBadge: String(payload.heroBadge),
    heroBadgeEnabled: Boolean(payload.heroBadgeEnabled),
    headerTitle: input.headerTitle,
    infos: mergedInfos,
    storagePath: nextStoragePath,
  };
}

export function subscribeGalleryRealtime(channelName: string, onChange: () => void): (() => void) | null {
  if (!supabase) return null;
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'gallery_items' },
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
      { event: '*', schema: 'public', table: 'siste_media', filter: 'key=eq.home_hero' },
      () => {
        onChange();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'site_media', filter: 'key=eq.home_hero' },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
