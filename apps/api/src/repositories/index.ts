import { env } from '../config/env.js';
import type { IDataStore } from './interfaces.js';
import { MemoryDataStore } from './memory.store.js';
import { PrismaDataStore } from './prisma.store.js';

let storeInstance: IDataStore | null = null;

export function getStore(): IDataStore {
  if (!storeInstance) {
    storeInstance = env.DB_PROVIDER === 'postgres' ? new PrismaDataStore() : new MemoryDataStore();
  }
  return storeInstance;
}

/**
 * Allows automated tests to inject an isolated in-memory store.
 */
export function setStoreForTests(store: IDataStore): void {
  storeInstance = store;
}
