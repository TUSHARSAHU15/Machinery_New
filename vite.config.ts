import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

/**
 * Local Studio middleware active only during `vite dev`.
 * Allows the /admin panel to upload images/videos straight into `public/assets/uploads/`
 * and persist changes into `public/data/media-overrides.json`.
 */
function machineryAdminMediaPlugin(): Plugin {
  const sendJson = (res: any, statusCode: number, data: unknown) => {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(data));
  };

  return {
    name: 'machinery-admin-media-api',
    configureServer(server) {
      server.middlewares.use('/__admin_api', (req, res, next) => {
        const reqUrl = req.url || '';

        if (req.method === 'GET' && reqUrl.startsWith('/ping')) {
          return sendJson(res, 200, { ok: true, mode: 'local-studio' });
        }

        if (req.method === 'POST' && reqUrl.startsWith('/save-config')) {
          const chunks: Buffer[] = [];
          req.on('data', (chunk: Buffer) => chunks.push(chunk));
          req.on('end', () => {
            try {
              const raw = Buffer.concat(chunks).toString('utf-8');
              const parsed = JSON.parse(raw);
              const outDir = path.resolve(__dirname, 'public/data');
              fs.mkdirSync(outDir, { recursive: true });
              const outFile = path.join(outDir, 'media-overrides.json');
              fs.writeFileSync(outFile, JSON.stringify(parsed, null, 2), 'utf-8');
              return sendJson(res, 200, { ok: true, savedTo: '/data/media-overrides.json' });
            } catch (err: any) {
              return sendJson(res, 400, { ok: false, error: err?.message || 'Invalid JSON payload' });
            }
          });
          return;
        }

        if (req.method === 'POST' && reqUrl.startsWith('/upload')) {
          try {
            const rawHeaderName = String(req.headers['x-filename'] || `media-${Date.now()}.bin`);
            const decodedName = decodeURIComponent(rawHeaderName);
            const folder = req.headers['x-folder'] === 'videos' ? 'videos' : 'images';

            const ext = path.extname(decodedName).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
            const base = path
              .basename(decodedName, path.extname(decodedName))
              .toLowerCase()
              .replace(/[^a-z0-9-_]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 60) || 'upload';

            const safeFilename = `${base}-${Date.now()}${ext}`;
            const uploadDir = path.resolve(__dirname, 'public/assets/uploads', folder);
            fs.mkdirSync(uploadDir, { recursive: true });

            const targetPath = path.join(uploadDir, safeFilename);
            const stream = fs.createWriteStream(targetPath);

            req.pipe(stream);
            stream.on('finish', () => {
              return sendJson(res, 200, {
                ok: true,
                url: `/assets/uploads/${folder}/${safeFilename}`,
                filename: safeFilename,
              });
            });
            stream.on('error', (err) => {
              return sendJson(res, 500, { ok: false, error: err.message });
            });
          } catch (err: any) {
            return sendJson(res, 500, { ok: false, error: err?.message || 'Upload failed' });
          }
          return;
        }

        next();
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), machineryAdminMediaPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
  },
});
