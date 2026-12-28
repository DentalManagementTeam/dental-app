import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();

  // Raw proxy so JSON and multipart uploads reach the .NET API unchanged.
  // There is no in-memory fallback: a down API returns 503 instead of a fake clinic.
  app.use('/api/v1', (req, res) => {
    const headers = { ...req.headers, host: '127.0.0.1:5000' };
    const proxyReq = http.request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: req.originalUrl,
        method: req.method,
        headers,
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode ?? 502, proxyRes.headers);
        proxyRes.pipe(res);
      }
    );

    proxyReq.on('error', () => {
      if (res.headersSent) return;
      res.status(503).json({
        success: false,
        message: 'DentFlow API is not reachable at http://127.0.0.1:5000. Start dms_api and try again.',
      });
    });

    req.pipe(proxyReq);
  });

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'DentFlow API', time: new Date().toISOString() });
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    // In dev mode, mount Vite as middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[DentFlow] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[DentFlow] Server bootstrap failed:', err);
  process.exit(1);
});
