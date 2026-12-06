import crypto from 'node:crypto';
import type { ApiRequest, ApiResponse } from './http.ts';
import { readJsonBody, sendJson } from './http.ts';
import { requireAdmin } from './auth.ts';
import {
  extractStoragePathFromPublicUrl,
  GALLERY_ITEMS_TABLE,
  getSupabaseAdmin,
  getSupabaseServerReader,
  removeStorageObjectServer,
  sanitizeStoragePath,
  SISTE_MEDIA_TABLE,
  SUPABASE_STORAGE_BUCKET,
  validateSafeMediaUrl,
} from './supabaseAdmin.ts';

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

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

function mapGalleryRow(row: GalleryDbRow) {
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

function sanitizeHomeInfos(rawInfos: unknown) {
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

export async function handleHomeMediaRoute(req: ApiRequest, res: ApiResponse): Promise<void> {
  const method = String(req.method || 'GET').toUpperCase();

  if (method === 'GET') {
    const reader = getSupabaseServerReader();
    if (!reader) {
      sendJson(res, 200, { configured: false, home: null });
      return;
    }

    const { data, error } = await reader
      .from(SISTE_MEDIA_TABLE)
      .select('payload, storage_path')
      .eq('key', 'home_hero')
      .maybeSingle();

    if (error) {
      sendJson(res, 500, {
        error: `Gagal mengambil pengaturan beranda dari tabel siste_media: ${error.message}`,
      });
      return;
    }

    if (!data) {
      sendJson(res, 200, { configured: true, home: null });
      return;
    }

    const payload = (data.payload || {}) as Record<string, unknown>;
    const heroPhoto = validateSafeMediaUrl(payload.heroPhoto);
    sendJson(res, 200, {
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
    });
    return;
  }

  if (method === 'PUT' || method === 'POST') {
    if (!requireAdmin(req, res)) return;

    const admin = getSupabaseAdmin();
    if (!admin) {
      sendJson(res, 503, {
        error:
          'Server API belum dikonfigurasi. Tambahkan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di Environment Variables.',
      });
      return;
    }

    try {
      const body = await readJsonBody(req);
      const safeHeroPhoto = validateSafeMediaUrl(body.heroPhoto);
      if (!safeHeroPhoto) {
        sendJson(res, 400, {
          error: 'URL foto utama tidak valid. Unggah gambar atau gunakan URL HTTPS.',
        });
        return;
      }

      const nextStoragePath =
        sanitizeStoragePath(body.storagePath) || extractStoragePathFromPublicUrl(safeHeroPhoto);
      const oldStoragePath = sanitizeStoragePath(body.previousStoragePath);

      const { data: existingRow } = await admin
        .from(SISTE_MEDIA_TABLE)
        .select('payload, storage_path')
        .eq('key', 'home_hero')
        .maybeSingle();

      const existingPayload = (existingRow?.payload || {}) as Record<string, unknown>;
      const existingStoredPath =
        sanitizeStoragePath(existingRow?.storage_path) ||
        extractStoragePathFromPublicUrl(existingPayload.heroPhoto);

      const mergedInfos =
        body.infos !== undefined
          ? sanitizeHomeInfos(body.infos)
          : sanitizeHomeInfos(existingPayload.infos);

      const payload: Record<string, unknown> = {
        heroPhoto: safeHeroPhoto,
        heroTitle: String(body.heroTitle || 'LIKASAN RT 07 RW 03').trim().slice(0, 120),
        welcomeQuote: String(body.welcomeQuote || '').trim().slice(0, 300),
        heroBadge: String(body.heroBadge || '').trim().slice(0, 60),
        heroBadgeEnabled: Boolean(body.heroBadgeEnabled),
      };

      if (body.headerTitle) {
        payload.headerTitle = String(body.headerTitle).trim().slice(0, 120);
      } else if (existingPayload.headerTitle) {
        payload.headerTitle = String(existingPayload.headerTitle).trim().slice(0, 120);
      }

      if (mergedInfos !== undefined) {
        payload.infos = mergedInfos;
      }

      const { error } = await admin.from(SISTE_MEDIA_TABLE).upsert(
        {
          key: 'home_hero',
          payload,
          storage_path: nextStoragePath,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );

      if (error) {
        sendJson(res, 500, {
          error: `Gagal menyimpan pengaturan beranda ke tabel siste_media: ${error.message}`,
        });
        return;
      }

      const pathToDelete = oldStoragePath || existingStoredPath;
      if (pathToDelete && pathToDelete !== nextStoragePath) {
        await removeStorageObjectServer(pathToDelete).catch(() => undefined);
      }

      sendJson(res, 200, {
        home: {
          heroPhoto: safeHeroPhoto,
          heroTitle: String(payload.heroTitle),
          welcomeQuote: String(payload.welcomeQuote),
          heroBadge: String(payload.heroBadge),
          heroBadgeEnabled: Boolean(payload.heroBadgeEnabled),
          headerTitle: payload.headerTitle ? String(payload.headerTitle) : undefined,
          infos: mergedInfos,
          storagePath: nextStoragePath,
        },
      });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Gagal memperbarui pengaturan beranda.',
      });
    }
    return;
  }

  sendJson(res, 405, { error: 'Method tidak diizinkan.' });
}

export async function handleGalleryRoute(req: ApiRequest, res: ApiResponse): Promise<void> {
  const method = String(req.method || 'GET').toUpperCase();

  if (method === 'GET') {
    const reader = getSupabaseServerReader();
    if (!reader) {
      sendJson(res, 200, { configured: false, items: [] });
      return;
    }

    const { data, error } = await reader
      .from(GALLERY_ITEMS_TABLE)
      .select('id, title, type, category, date, url, poster, storage_path, created_at')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      sendJson(res, 500, { error: `Gagal mengambil data galeri: ${error.message}` });
      return;
    }

    sendJson(res, 200, {
      configured: true,
      items: (Array.isArray(data) ? data : []).map((row) => mapGalleryRow(row as GalleryDbRow)),
    });
    return;
  }

  if (method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const admin = getSupabaseAdmin();
    if (!admin) {
      sendJson(res, 503, {
        error: 'Server API belum dikonfigurasi (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).',
      });
      return;
    }

    try {
      const body = await readJsonBody(req);
      const safeUrl = validateSafeMediaUrl(body.url);
      if (!safeUrl) {
        sendJson(res, 400, {
          error: 'URL foto/video tidak valid. Unggah file ke Supabase Storage atau gunakan URL HTTPS.',
        });
        return;
      }

      const title = String(body.title || '').trim().slice(0, 200);
      if (!title) {
        sendJson(res, 400, { error: 'Nama kegiatan wajib diisi.' });
        return;
      }

      const now = new Date().toISOString();
      const id = `gal-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const storagePath =
        sanitizeStoragePath(body.storagePath) || extractStoragePathFromPublicUrl(safeUrl);
      const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || '').trim())
        ? String(body.date).trim()
        : now.slice(0, 10);

      const { data, error } = await admin
        .from(GALLERY_ITEMS_TABLE)
        .insert({
          id,
          title,
          type: body.type === 'video' ? 'video' : 'photo',
          category: String(body.category || '').trim().slice(0, 100),
          date: dateStr,
          url: safeUrl,
          poster: body.poster ? validateSafeMediaUrl(body.poster) : '',
          storage_path: storagePath,
          created_at: now,
          updated_at: now,
        })
        .select('id, title, type, category, date, url, poster, storage_path')
        .single();

      if (error || !data) {
        sendJson(res, 500, {
          error: `Gagal menyimpan foto ke database Supabase: ${error?.message || 'Unknown error'}`,
        });
        return;
      }

      sendJson(res, 201, { item: mapGalleryRow(data as GalleryDbRow) });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Gagal menambah item galeri.',
      });
    }
    return;
  }

  if (method === 'PUT' || method === 'PATCH') {
    if (!requireAdmin(req, res)) return;
    const admin = getSupabaseAdmin();
    if (!admin) {
      sendJson(res, 503, {
        error: 'Server API belum dikonfigurasi (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).',
      });
      return;
    }

    try {
      const body = await readJsonBody(req);
      const id = String(body.id || '').trim();
      if (!id) {
        sendJson(res, 400, { error: 'ID item galeri wajib disertakan.' });
        return;
      }

      const safeUrl = validateSafeMediaUrl(body.url);
      if (!safeUrl) {
        sendJson(res, 400, { error: 'URL foto/video tidak valid.' });
        return;
      }

      const title = String(body.title || '').trim().slice(0, 200);
      if (!title) {
        sendJson(res, 400, { error: 'Nama kegiatan wajib diisi.' });
        return;
      }

      const { data: existingRow } = await admin
        .from(GALLERY_ITEMS_TABLE)
        .select('storage_path, url')
        .eq('id', id)
        .maybeSingle();

      const nextStoragePath =
        sanitizeStoragePath(body.storagePath) || extractStoragePathFromPublicUrl(safeUrl);
      const oldStoragePath =
        sanitizeStoragePath(body.previousStoragePath) ||
        sanitizeStoragePath(existingRow?.storage_path) ||
        extractStoragePathFromPublicUrl(body.previousUrl || existingRow?.url);

      const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || '').trim())
        ? String(body.date).trim()
        : new Date().toISOString().slice(0, 10);

      const { data, error } = await admin
        .from(GALLERY_ITEMS_TABLE)
        .update({
          title,
          type: body.type === 'video' ? 'video' : 'photo',
          category: String(body.category || '').trim().slice(0, 100),
          date: dateStr,
          url: safeUrl,
          poster: body.poster ? validateSafeMediaUrl(body.poster) : '',
          storage_path: nextStoragePath,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('id, title, type, category, date, url, poster, storage_path')
        .single();

      if (error || !data) {
        sendJson(res, 500, {
          error: `Gagal memperbarui item galeri di Supabase: ${error?.message || 'Unknown error'}`,
        });
        return;
      }

      if (oldStoragePath && oldStoragePath !== nextStoragePath) {
        await removeStorageObjectServer(oldStoragePath).catch(() => undefined);
      }

      sendJson(res, 200, { item: mapGalleryRow(data as GalleryDbRow) });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Gagal memperbarui item galeri.',
      });
    }
    return;
  }

  if (method === 'DELETE') {
    if (!requireAdmin(req, res)) return;
    const admin = getSupabaseAdmin();
    if (!admin) {
      sendJson(res, 503, {
        error: 'Server API belum dikonfigurasi (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).',
      });
      return;
    }

    try {
      const body = await readJsonBody(req).catch(() => ({} as Record<string, unknown>));
      const queryId =
        typeof req.query?.id === 'string' ? req.query.id : '';
      const id = String(body.id || queryId || '').trim();
      if (!id) {
        sendJson(res, 400, { error: 'ID item galeri wajib diisi.' });
        return;
      }

      let storagePath =
        sanitizeStoragePath(body.storagePath) || extractStoragePathFromPublicUrl(body.url);

      if (!storagePath) {
        const { data: row, error: lookupError } = await admin
          .from(GALLERY_ITEMS_TABLE)
          .select('storage_path, url')
          .eq('id', id)
          .maybeSingle();

        if (lookupError) {
          sendJson(res, 500, {
            error: `Gagal memeriksa data foto di Supabase: ${lookupError.message}`,
          });
          return;
        }
        storagePath =
          sanitizeStoragePath(row?.storage_path) || extractStoragePathFromPublicUrl(row?.url);
      }

      if (storagePath) {
        await removeStorageObjectServer(storagePath);
      }

      const { error } = await admin.from(GALLERY_ITEMS_TABLE).delete().eq('id', id);
      if (error) {
        sendJson(res, 500, { error: `Gagal menghapus data foto dari Supabase: ${error.message}` });
        return;
      }

      sendJson(res, 200, { deleted: true });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Gagal menghapus item galeri.',
      });
    }
    return;
  }

  sendJson(res, 405, { error: 'Method tidak diizinkan.' });
}

export async function handleUploadUrlRoute(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (String(req.method || '').toUpperCase() !== 'POST') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  if (!requireAdmin(req, res)) return;

  const admin = getSupabaseAdmin();
  if (!admin) {
    sendJson(res, 503, {
      error:
        'Server API belum dikonfigurasi. Tambahkan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di Environment Variables.',
    });
    return;
  }

  try {
    const body = await readJsonBody(req, 16 * 1024);
    const folder = body.folder === 'beranda' ? 'beranda' : 'galeri';
    const mime = String(body.contentType || 'image/jpeg').toLowerCase().trim();
    const isAllowed = ALLOWED_IMAGE_MIME.has(mime) || ALLOWED_VIDEO_MIME.has(mime);
    if (!isAllowed) {
      sendJson(res, 400, {
        error: 'Format file harus berupa foto (JPG/PNG/WebP/GIF) atau video (MP4/WebM).',
      });
      return;
    }

    const ext = EXT_BY_MIME[mime] || 'jpg';
    const storagePath = `${folder}/${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${ext}`;

    const { data, error } = await admin.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .createSignedUploadUrl(storagePath);

    if (error || !data) {
      sendJson(res, 500, {
        error: `Gagal membuat izin unggah ke bucket ${SUPABASE_STORAGE_BUCKET}: ${error?.message || 'Unknown error'}`,
      });
      return;
    }

    const { data: pub } = admin.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    sendJson(res, 200, {
      storagePath,
      token: data.token,
      signedUrl: data.signedUrl,
      publicUrl: pub.publicUrl,
      contentType: mime,
    });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Gagal menyiapkan unggahan Storage.',
    });
  }
}

export async function handleStorageRemoveRoute(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (String(req.method || '').toUpperCase() !== 'POST') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  if (!requireAdmin(req, res)) return;

  const admin = getSupabaseAdmin();
  if (!admin) {
    sendJson(res, 503, {
      error: 'Server API belum dikonfigurasi (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).',
    });
    return;
  }

  try {
    const body = await readJsonBody(req, 16 * 1024);
    const storagePath = sanitizeStoragePath(body.storagePath);
    if (!storagePath) {
      sendJson(res, 400, { error: 'Path storage tidak valid.' });
      return;
    }

    await removeStorageObjectServer(storagePath);
    sendJson(res, 200, { removed: true });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Gagal menghapus file dari Supabase Storage.',
    });
  }
}
