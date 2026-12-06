import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleAdminLogin,
  handleAdminLogout,
  handleAdminStatus,
} from './src/server/auth.ts';
import {
  handleGalleryRoute,
  handleHomeMediaRoute,
  handleStorageRemoveRoute,
  handleUploadUrlRoute,
} from './src/server/galleryHandlers.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use('/api', express.json({ limit: '512kb' }));

  app.all('/api/admin-login', async (req, res) => {
    await handleAdminLogin(req, res);
  });
  app.all('/api/admin-logout', (req, res) => {
    handleAdminLogout(req, res);
  });
  app.all('/api/admin-status', (req, res) => {
    handleAdminStatus(req, res);
  });
  app.all('/api/home-media', async (req, res) => {
    await handleHomeMediaRoute(req, res);
  });
  app.all('/api/gallery', async (req, res) => {
    await handleGalleryRoute(req, res);
  });
  app.all('/api/upload-url', async (req, res) => {
    await handleUploadUrlRoute(req, res);
  });
  app.all('/api/storage-remove', async (req, res) => {
    await handleStorageRemoveRoute(req, res);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const reqPath = req.path === '/' ? '/index.html' : req.path;
      const safeRel = reqPath.replace(/^\/+/, '');
      const candidate = path.resolve(distDir, safeRel);
      if (candidate.startsWith(distDir + path.sep) && fs.existsSync(candidate)) {
        res.sendFile(candidate);
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GALERI ERTE server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
