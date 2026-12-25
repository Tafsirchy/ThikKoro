import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmetModule from 'helmet';
const helmet = (
  typeof helmetModule === 'function'
    ? helmetModule
    : (helmetModule as unknown as { default: (...args: unknown[]) => express.RequestHandler }).default
) as (options?: Record<string, unknown>) => express.RequestHandler;
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { requestIdMiddleware } from './middlewares/request-id.js';
import adminRoutes from './modules/admin/admin.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import jobsRoutes from './modules/jobs/jobs.routes.js';
import metaRoutes from './modules/meta/meta.routes.js';
import reviewsRoutes from './modules/reviews/reviews.routes.js';
import techniciansRoutes from './modules/technicians/technicians.routes.js';
import walletRoutes from './modules/wallet/wallet.routes.js';
import { getStore } from './repositories/index.js';

export function createApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(requestIdMiddleware);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow web app to render uploaded media/audio
    }),
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOriginList.includes(origin) || env.isDemo) {
          callback(null, true);
          return;
        }
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve local uploads cleanly in demo/local storage mode
  if (env.STORAGE_PROVIDER === 'local') {
    app.use('/uploads', express.static(path.resolve(env.LOCAL_UPLOAD_DIR)));
  }

  // Health & readiness probes
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'thikkoro-api', mode: env.APP_MODE, ts: new Date().toISOString() });
  });

  app.get('/ready', async (_req, res) => {
    const dbOk = await getStore().healthCheck();
    res.status(dbOk ? 200 : 503).json({ status: dbOk ? 'ready' : 'not_ready', db: getStore().mode });
  });

  // API Routes
  app.use('/api/meta', metaRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/jobs', jobsRoutes);
  app.use('/api/technicians', techniciansRoutes);
  app.use('/api/wallet', walletRoutes);
  app.use('/api/reviews', reviewsRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
