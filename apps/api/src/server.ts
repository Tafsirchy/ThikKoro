import { createApp } from './app.js';
import { disconnectPrisma } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { getStore } from './repositories/index.js';

async function bootstrap(): Promise<void> {
  const store = getStore();
  await store.init();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info('ThikKoro API started', {
      port: env.PORT,
      appMode: env.APP_MODE,
      dbProvider: store.mode,
      paymentProvider: env.PAYMENT_PROVIDER,
      smsProvider: env.SMS_PROVIDER,
      storageProvider: env.STORAGE_PROVIDER,
    });
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectPrisma();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error('Failed to start ThikKoro API', { error: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
