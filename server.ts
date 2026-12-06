import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import {
  handleAuthLogin,
  handleAuthLogout,
  handleAuthSetup,
  handleAuthStatus,
  handleGallery,
  handleGalleryUpload,
  handleHomeMedia,
} from './src/server/galleryHandlers.ts';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/auth-status', (req, res) => {
    void handleAuthStatus(req, res);
  });
  app.post('/api/auth-login', (req, res) => {
    void handleAuthLogin(req, res);
  });
  app.post('/api/auth-setup', (req, res) => {
    void handleAuthSetup(req, res);
  });
  app.post('/api/auth-logout', (req, res) => {
    void handleAuthLogout(req, res);
  });
  app.all('/api/gallery', (req, res) => {
    void handleGallery(req, res);
  });
  app.post('/api/gallery-upload', (req, res) => {
    void handleGalleryUpload(req, res);
  });
  app.all('/api/home-media', (req, res) => {
    void handleHomeMedia(req, res);
  });

  if (isProduction) {
    const distDir = path.resolve(rootDir, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GALERI ERTE server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
