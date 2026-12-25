import { env } from '../../config/env.js';
import { CloudinaryStorageProvider } from './cloudinary.provider.js';
import { LocalStorageProvider } from './local-storage.provider.js';
import type { IStorageProvider } from './storage.interface.js';

let cached: IStorageProvider | null = null;

export function getStorageProvider(): IStorageProvider {
  if (!cached) {
    cached = env.STORAGE_PROVIDER === 'cloudinary' ? new CloudinaryStorageProvider() : new LocalStorageProvider();
  }
  return cached;
}
