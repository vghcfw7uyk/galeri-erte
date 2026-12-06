import crypto from 'node:crypto';
import type { ApiRequest, ApiResponse } from './http.ts';
import { checkCsrfOrigin, getQueryParam, readJsonBody, sendJson } from './http.ts';
import {
  clearAdminSessionCookie,
  createSessionToken,
  getAuthConfigurationState,
  hashPasswordScrypt,
  isRequestAuthenticated,
  requireAdminAuth,
  saveClaimedAdminHash,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from './auth.ts';
import {
  ensureStorageBucket,
  getPublicSupabaseClientConfig,
  getSupabaseAdmin,
  getSupabaseConfig,
  sanitizeFilenameExtension,
  sanitizeStoragePath,
  validateMediaUrl,
} from './supabaseAdmin.ts';

interface GalleryRow {
  id: string;
  title: string;
  type: 'photo' | 'video';
  category: string;
  date: string;
  url: string;
  poster: string;
  storage_path: string;
  created_at?: string;
  updated_at?: string;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
]);

function mapGalleryRow(row: GalleryRow) {
  return {
    id: row.id,
    title: row.title,
    type: row.type === 'video' ? 'video' : 'photo',
    category: row.category || '',
    date: row.date,
    url: row.url,
    poster: row.poster || '',
    storagePath: row.storage_path || '',
  };
}

function isValidIsoDate(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

function sanitizeId(val: unknown): string {
  const s = String(val || '').trim();
  if (!s || s.length > 100 || !/^[a-zA-Z0-9_-]+$/.test(s)) return '';
  return s;
}

export async function handleAuthStatus(req: ApiRequest, res: ApiResponse): Promise<void> {
  if ((req.method || 'GET').toUpperCase() !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const authCfg = await getAuthConfigurationState();
  const authenticated = isRequestAuthenticated(req);
  sendJson(res, 200, {
    authenticated,
    setupRequired: authCfg.setupRequired,
    envConfigured: authCfg.envConfigured,
  });
}

export async function handleAuthLogin(req: ApiRequest, res: ApiResponse): Promise<void> {
  if ((req.method || 'GET').toUpperCase() !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!checkCsrfOrigin(req)) {
    sendJson(res, 403, { error: 'Permintaan tidak valid.' });
    return;
  }

  try {
    const body = await readJsonBody<{ username?: string; password?: string }>(req, 16 * 1024);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    const authCfg = await getAuthConfigurationState();
    if (authCfg.setupRequired) {
      sendJson(res, 428, {
        error: 'Password admin belum diaktivasi. Silakan buat password admin pertama kali.',
        setupRequired: true,
      });
      return;
    }

    const ok = await verifyAdminCredentials(username, password);
    if (!ok) {
      sendJson(res, 401, { error: 'Username atau password salah. Silakan coba kembali.' });
      return;
    }

    const token = createSessionToken();
    setAdminSessionCookie(req, res, token);
    sendJson(res, 200, { ok: true, authenticated: true });
  } catch {
    sendJson(res, 400, { error: 'Format permintaan login tidak valid.' });
  }
}

export async function handleAuthSetup(req: ApiRequest, res: ApiResponse): Promise<void> {
  if ((req.method || 'GET').toUpperCase() !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!checkCsrfOrigin(req)) {
    sendJson(res, 403, { error: 'Permintaan tidak valid.' });
    return;
  }

  const authCfg = await getAuthConfigurationState();
  if (!authCfg.setupRequired) {
    sendJson(res, 409, { error: 'Password admin sudah dikonfigurasi dan terkunci.' });
    return;
  }

  try {
    const body = await readJsonBody<{ password?: string }>(req, 16 * 1024);
    const password = String(body.password || '');
    if (password.length < 6 || password.length > 128) {
      sendJson(res, 400, { error: 'Password minimal 6 karakter.' });
      return;
    }

    const hash = hashPasswordScrypt(password);
    const saved = await saveClaimedAdminHash(hash);
    if (!saved.ok) {
      sendJson(res, 409, { error: 'Password admin sudah diklaim sebelumnya.' });
      return;
    }

    const token = createSessionToken();
    setAdminSessionCookie(req, res, token);
    sendJson(res, 200, { ok: true, authenticated: true });
  } catch {
    sendJson(res, 400, { error: 'Format data aktivasi admin tidak valid.' });
  }
}

export async function handleAuthLogout(req: ApiRequest, res: ApiResponse): Promise<void> {
  if ((req.method || 'GET').toUpperCase() !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!checkCsrfOrigin(req)) {
    sendJson(res, 403, { error: 'Permintaan tidak valid.' });
    return;
  }
  clearAdminSessionCookie(req, res);
  sendJson(res, 200, { ok: true, authenticated: false });
}

export async function handleGallery(req: ApiRequest, res: ApiResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const cfg = getSupabaseConfig();
  const sb = getSupabaseAdmin();

  if (method === 'GET') {
    const publicSupabase = getPublicSupabaseClientConfig();
    if (!sb) {
      sendJson(res, 200, {
        configured: false,
        items: [],
        publicSupabase,
      });
      return;
    }

    try {
      const { data, error } = await sb
        .from('gallery_items')
        .select('id, title, type, category, date, url, poster, storage_path, created_at, updated_at')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        sendJson(res, 500, {
          error: 'Gagal mengambil data galeri dari Supabase Database.',
          configured: true,
        });
        return;
      }

      const items = (Array.isArray(data) ? data : []).map((row) => mapGalleryRow(row as GalleryRow));
      sendJson(res, 200, {
        configured: true,
        items,
        publicSupabase,
      });
    } catch {
      sendJson(res, 500, { error: 'Terjadi kesalahan saat membaca data galeri.' });
    }
    return;
  }

  if (!requireAdminAuth(req, res)) {
    return;
  }

  if (!sb) {
    sendJson(res, 503, {
      error:
        'Supabase belum dikonfigurasi. Tambahkan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di environment server.',
    });
    return;
  }

  if (method === 'POST') {
    try {
      const body = await readJsonBody<Record<string, unknown>>(req, 64 * 1024);
      const id = sanitizeId(body.id) || `gal-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const title = String(body.title || '').trim().slice(0, 200);
      const type = body.type === 'video' ? 'video' : 'photo';
      const category = String(body.category || '').trim().slice(0, 100);
      const date = isValidIsoDate(body.date) ? body.date.trim() : new Date().toISOString().slice(0, 10);
      const url = validateMediaUrl(body.url);
      const poster = body.poster ? validateMediaUrl(body.poster) : '';
      const storagePath = sanitizeStoragePath(body.storagePath);

      if (!title) {
        sendJson(res, 400, { error: 'Nama kegiatan wajib diisi.' });
        return;
      }
      if (!url) {
        sendJson(res, 400, { error: 'URL foto/video tidak valid. Unggah file ke Supabase Storage atau gunakan URL HTTPS.' });
        return;
      }

      const now = new Date().toISOString();
      const { data, error } = await sb
        .from('gallery_items')
        .insert({
          id,
          title,
          type,
          category,
          date,
          url,
          poster,
          storage_path: storagePath,
          created_at: now,
          updated_at: now,
        })
        .select('id, title, type, category, date, url, poster, storage_path')
        .single();

      if (error || !data) {
        sendJson(res, 500, { error: 'Gagal menyimpan foto ke Supabase Database.' });
        return;
      }

      sendJson(res, 201, { item: mapGalleryRow(data as GalleryRow) });
    } catch {
      sendJson(res, 400, { error: 'Data foto tidak valid.' });
    }
    return;
  }

  if (method === 'PUT') {
    try {
      const body = await readJsonBody<Record<string, unknown>>(req, 64 * 1024);
      const id = sanitizeId(body.id);
      if (!id) {
        sendJson(res, 400, { error: 'ID item galeri tidak valid.' });
        return;
      }

      const title = String(body.title || '').trim().slice(0, 200);
      const type = body.type === 'video' ? 'video' : 'photo';
      const category = String(body.category || '').trim().slice(0, 100);
      const date = isValidIsoDate(body.date) ? body.date.trim() : new Date().toISOString().slice(0, 10);
      const url = validateMediaUrl(body.url);
      const poster = body.poster ? validateMediaUrl(body.poster) : '';
      const hasNewStoragePath = Object.prototype.hasOwnProperty.call(body, 'storagePath');
      const nextStoragePath = hasNewStoragePath ? sanitizeStoragePath(body.storagePath) : undefined;

      if (!title || !url) {
        sendJson(res, 400, { error: 'Nama kegiatan dan URL media yang valid wajib diisi.' });
        return;
      }

      const { data: existing } = await sb
        .from('gallery_items')
        .select('id, storage_path, url')
        .eq('id', id)
        .maybeSingle();

      if (!existing) {
        sendJson(res, 404, { error: 'Item galeri tidak ditemukan.' });
        return;
      }

      const oldPath = sanitizeStoragePath((existing as { storage_path?: string }).storage_path);
      const resolvedStoragePath =
        nextStoragePath !== undefined
          ? nextStoragePath
          : url === (existing as { url?: string }).url
            ? oldPath
            : '';

      const { data, error } = await sb
        .from('gallery_items')
        .update({
          title,
          type,
          category,
          date,
          url,
          poster,
          storage_path: resolvedStoragePath,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('id, title, type, category, date, url, poster, storage_path')
        .single();

      if (error || !data) {
        sendJson(res, 500, { error: 'Gagal memperbarui data di Supabase Database.' });
        return;
      }

      if (oldPath && oldPath !== resolvedStoragePath) {
        await sb.storage.from(cfg.bucket).remove([oldPath]).catch(() => undefined);
      }

      sendJson(res, 200, { item: mapGalleryRow(data as GalleryRow) });
    } catch {
      sendJson(res, 400, { error: 'Data perubahan galeri tidak valid.' });
    }
    return;
  }

  if (method === 'DELETE') {
    try {
      let id = sanitizeId(getQueryParam(req, 'id'));
      if (!id) {
        const body = await readJsonBody<{ id?: string }>(req, 16 * 1024);
        id = sanitizeId(body.id);
      }
      if (!id) {
        sendJson(res, 400, { error: 'ID item yang akan dihapus tidak valid.' });
        return;
      }

      const { data: existing } = await sb
        .from('gallery_items')
        .select('id, storage_path')
        .eq('id', id)
        .maybeSingle();

      const { error } = await sb.from('gallery_items').delete().eq('id', id);
      if (error) {
        sendJson(res, 500, { error: 'Gagal menghapus item galeri dari Supabase Database.' });
        return;
      }

      const storagePath = sanitizeStoragePath((existing as { storage_path?: string } | null)?.storage_path);
      if (storagePath) {
        await sb.storage.from(cfg.bucket).remove([storagePath]).catch(() => undefined);
      }

      sendJson(res, 200, { ok: true, id });
    } catch {
      sendJson(res, 400, { error: 'Permintaan hapus galeri tidak valid.' });
    }
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}

export async function handleGalleryUpload(req: ApiRequest, res: ApiResponse): Promise<void> {
  if ((req.method || 'GET').toUpperCase() !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!requireAdminAuth(req, res)) {
    return;
  }

  const cfg = getSupabaseConfig();
  const sb = getSupabaseAdmin();
  if (!sb) {
    sendJson(res, 503, {
      error:
        'Supabase belum dikonfigurasi. Tambahkan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di environment server.',
    });
    return;
  }

  try {
    const body = await readJsonBody<{
      action?: string;
      filename?: string;
      contentType?: string;
      folder?: string;
      dataBase64?: string;
    }>(req, 5 * 1024 * 1024);

    const contentType = String(body.contentType || 'image/jpeg').trim().toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(contentType)) {
      sendJson(res, 400, {
        error: 'Jenis file tidak didukung. Gunakan foto JPG, PNG, WebP, GIF atau video MP4/WebM.',
      });
      return;
    }

    const folder = body.folder === 'beranda' ? 'beranda' : 'galeri';
    const ext = sanitizeFilenameExtension(String(body.filename || ''), contentType);
    const objectPath = `${folder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

    await ensureStorageBucket(sb, cfg.bucket);

    if (body.action === 'sign') {
      const { data: signed, error: signErr } = await sb.storage
        .from(cfg.bucket)
        .createSignedUploadUrl(objectPath);

      if (signErr || !signed) {
        sendJson(res, 500, { error: 'Gagal membuat izin unggah Supabase Storage.' });
        return;
      }

      const { data: pub } = sb.storage.from(cfg.bucket).getPublicUrl(objectPath);
      sendJson(res, 200, {
        path: objectPath,
        signedUrl: signed.signedUrl,
        token: signed.token,
        publicUrl: pub.publicUrl,
      });
      return;
    }

    const rawBase64 = String(body.dataBase64 || '').trim();
    if (!rawBase64) {
      sendJson(res, 400, { error: 'Data file unggahan kosong.' });
      return;
    }
    const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
      sendJson(res, 400, { error: 'Ukuran file tidak valid atau melebihi batas 4 MB.' });
      return;
    }

    const { error: uploadErr } = await sb.storage.from(cfg.bucket).upload(objectPath, buffer, {
      contentType,
      upsert: false,
      cacheControl: '31536000',
    });

    if (uploadErr) {
      sendJson(res, 500, { error: 'Gagal mengunggah file ke Supabase Storage.' });
      return;
    }

    const { data: pub } = sb.storage.from(cfg.bucket).getPublicUrl(objectPath);
    sendJson(res, 200, {
      path: objectPath,
      publicUrl: pub.publicUrl,
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'Ukuran file terlalu besar untuk unggah langsung.' });
      return;
    }
    sendJson(res, 400, { error: 'Permintaan unggah file tidak valid.' });
  }
}

export async function handleHomeMedia(req: ApiRequest, res: ApiResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const cfg = getSupabaseConfig();
  const sb = getSupabaseAdmin();

  if (method === 'GET') {
    if (!sb) {
      sendJson(res, 200, { configured: false, home: null });
      return;
    }
    try {
      const { data, error } = await sb
        .from('site_media')
        .select('payload, storage_path')
        .eq('key', 'home_hero')
        .maybeSingle();

      if (error || !data) {
        sendJson(res, 200, { configured: true, home: null });
        return;
      }

      const payload = (data.payload || {}) as Record<string, unknown>;
      sendJson(res, 200, {
        configured: true,
        home: {
          heroPhoto: validateMediaUrl(payload.heroPhoto) || '',
          heroTitle: String(payload.heroTitle || '').trim(),
          welcomeQuote: String(payload.welcomeQuote || '').trim(),
          heroBadge: String(payload.heroBadge || '').trim(),
          heroBadgeEnabled: Boolean(payload.heroBadgeEnabled),
          storagePath: sanitizeStoragePath(data.storage_path),
        },
      });
    } catch {
      sendJson(res, 500, { error: 'Gagal membaca pengaturan media beranda.' });
    }
    return;
  }

  if (method === 'PUT') {
    if (!requireAdminAuth(req, res)) {
      return;
    }
    if (!sb) {
      sendJson(res, 503, {
        error:
          'Supabase belum dikonfigurasi. Tambahkan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di environment server.',
      });
      return;
    }

    try {
      const body = await readJsonBody<Record<string, unknown>>(req, 32 * 1024);
      const heroPhoto = validateMediaUrl(body.heroPhoto);
      if (!heroPhoto) {
        sendJson(res, 400, { error: 'URL foto utama tidak valid. Unggah ke Supabase Storage atau gunakan URL HTTPS.' });
        return;
      }

      const { data: existing } = await sb
        .from('site_media')
        .select('storage_path, payload')
        .eq('key', 'home_hero')
        .maybeSingle();

      const oldPath = sanitizeStoragePath((existing as { storage_path?: string } | null)?.storage_path);
      const oldUrl = String(
        ((existing as { payload?: Record<string, unknown> } | null)?.payload?.heroPhoto) || ''
      );
      const hasNewStoragePath = Object.prototype.hasOwnProperty.call(body, 'storagePath');
      const nextStoragePath = hasNewStoragePath
        ? sanitizeStoragePath(body.storagePath)
        : heroPhoto === oldUrl
          ? oldPath
          : '';

      const payload = {
        heroPhoto,
        heroTitle: String(body.heroTitle || 'LIKASAN RT 07 RW 03').trim().slice(0, 120),
        welcomeQuote: String(body.welcomeQuote || '').trim().slice(0, 300),
        heroBadge: String(body.heroBadge || '').trim().slice(0, 60),
        heroBadgeEnabled: Boolean(body.heroBadgeEnabled),
      };

      const { error } = await sb.from('site_media').upsert(
        {
          key: 'home_hero',
          payload,
          storage_path: nextStoragePath,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );

      if (error) {
        sendJson(res, 500, { error: 'Gagal menyimpan foto beranda ke Supabase Database.' });
        return;
      }

      if (oldPath && oldPath !== nextStoragePath) {
        await sb.storage.from(cfg.bucket).remove([oldPath]).catch(() => undefined);
      }

      sendJson(res, 200, {
        ok: true,
        home: { ...payload, storagePath: nextStoragePath },
      });
    } catch {
      sendJson(res, 400, { error: 'Data pengaturan beranda tidak valid.' });
    }
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}
