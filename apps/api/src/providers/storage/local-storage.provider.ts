import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';
import type { IStorageProvider } from './storage.interface.js';

const MIME_EXT_MAP: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'audio/webm': '.webm',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/ogg': '.ogg',
  'audio/wav': '.wav',
};

function sanitizeFolder(folder: string): string {
  return folder.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase() || 'misc';
}

export class LocalStorageProvider implements IStorageProvider {
  readonly name = 'LOCAL' as const;

  async uploadFile(file: Express.Multer.File, folder: string): Promise<string> {
    const safeFolder = sanitizeFolder(folder);
    const ext = MIME_EXT_MAP[file.mimetype] || path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.bin';
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    const targetDir = path.resolve(env.LOCAL_UPLOAD_DIR, safeFolder);
    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(path.join(targetDir, filename), file.buffer);
    return `${env.PUBLIC_API_URL.replace(/\/$/, '')}/uploads/${safeFolder}/${filename}`;
  }
}
