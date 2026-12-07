import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { db, migrate, seedIfEmpty } from './db.js';
import { adminRouter } from './routes/admin.js';
import { publicRouter } from './routes/public.js';
import { accountRouter, authRouter, ordersRouter } from './routes/shop.js';
import { HttpError } from './validate.js';

export function createApp({ serveStatic = true } = {}) {
  migrate();
  seedIfEmpty();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Lightweight request log (only for API traffic)
  app.use('/api', (req, _res, next) => {
    if (process.env.API_LOG !== '0') {
      console.log(`[api] ${req.method} ${req.originalUrl}`);
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    const products = db.prepare('SELECT COUNT(*) AS c FROM products').get();
    res.json({
      data: {
        ok: true,
        service: 'kafsh-api',
        products: Number(products.c),
        time: new Date().toISOString(),
      },
    });
  });

  app.use('/api', publicRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/account', accountRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/admin', adminRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'این مسیر API وجود ندارد.' } });
  });

  if (serveStatic) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false, maxAge: '1h' }));
      app.get(/^(?!\/api).*/, (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.get(/^(?!\/api).*/, (_req, res) => {
        res
          .status(200)
          .type('html')
          .send(
            '<!doctype html><html lang="fa" dir="rtl"><body style="font-family: sans-serif; padding: 40px"><h1>دیجی‌استایل</h1><p>برای مشاهده سایت، ابتدا <code>npm run build</code> را اجرا کنید یا از <code>npm run dev</code> استفاده کنید (Vite روی پورت ۳۰۰۰).</p><p>API در دسترس است: <a href="/api/health">/api/health</a></p></body></html>'
          );
      });
    }
  }

  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({
        error: { code: err.code, message: err.message, details: err.details || null },
      });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'بدنه درخواست معتبر نیست.' } });
    }
    console.error('[api] unhandled error:', err);
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'خطای غیرمنتظره‌ای در سرور رخ داد.' },
    });
  });

  return app;
}

const isEntry = process.argv[1] && process.argv[1].endsWith('server/index.js');
if (isEntry) {
  const port = Number(process.env.PORT || 4000);
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`[api] Kafsh API listening on http://0.0.0.0:${port}`);
  });
}
