import { env } from '../../config/env.js';
import { ServiceUnavailableError } from '../../shared/errors.js';
import type { IStorageProvider } from './storage.interface.js';

/**
 * Production Cloudinary storage adapter stub.
 * Activate by setting STORAGE_PROVIDER="cloudinary" and CLOUDINARY_URL before handover.
 */
export class CloudinaryStorageProvider implements IStorageProvider {
  readonly name = 'CLOUDINARY' as const;

  async uploadFile(_file: Express.Multer.File, _folder: string): Promise<string> {
    if (!env.CLOUDINARY_URL) {
      throw new ServiceUnavailableError(
        'Cloudinary storage provider is not configured. Set CLOUDINARY_URL or use STORAGE_PROVIDER="local".',
        'STORAGE_NOT_CONFIGURED',
      );
    }
    throw new ServiceUnavailableError('Cloudinary live upload wiring pending credentials.', 'CLOUDINARY_NOT_WIRED');
  }
}
