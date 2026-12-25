import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../src/app.js';
import { getStore } from '../src/repositories/index.js';

let initializedApp: ReturnType<typeof createApp> | null = null;
let initPromise: Promise<ReturnType<typeof createApp>> | null = null;

async function ensureApp(): Promise<ReturnType<typeof createApp>> {
  if (initializedApp) return initializedApp;
  if (!initPromise) {
    initPromise = (async () => {
      await getStore().init();
      initializedApp = createApp();
      return initializedApp;
    })();
  }
  return initPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const app = await ensureApp();
  app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
