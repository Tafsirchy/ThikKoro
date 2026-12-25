import multer from 'multer';
import { UPLOAD_LIMITS } from '../config/constants.js';
import { ValidationError } from '../shared/errors.js';

const imageAllowed = new Set<string>(UPLOAD_LIMITS.allowedImageMimeTypes);
const audioAllowed = new Set<string>(UPLOAD_LIMITS.allowedAudioMimeTypes);

export const jobUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.max(UPLOAD_LIMITS.maxImageBytes, UPLOAD_LIMITS.maxAudioBytes),
    files: UPLOAD_LIMITS.maxJobPhotos + 1,
  },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'photos') {
      if (!imageAllowed.has(file.mimetype)) {
        cb(new ValidationError('Only JPEG, PNG, or WebP images are allowed for job photos.'));
        return;
      }
      cb(null, true);
      return;
    }
    if (file.fieldname === 'voiceNote') {
      if (!audioAllowed.has(file.mimetype)) {
        cb(new ValidationError('Unsupported audio format for voice note. Use WebM, MP3, M4A, OGG, or WAV.'));
        return;
      }
      cb(null, true);
      return;
    }
    cb(new ValidationError(`Unexpected upload field: ${file.fieldname}`));
  },
}).fields([
  { name: 'photos', maxCount: UPLOAD_LIMITS.maxJobPhotos },
  { name: 'voiceNote', maxCount: 1 },
]);

export const kycUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: UPLOAD_LIMITS.maxImageBytes,
    files: 3,
  },
  fileFilter: (_req, file, cb) => {
    if (!imageAllowed.has(file.mimetype)) {
      cb(new ValidationError('Only JPEG, PNG, or WebP images are allowed for NID and selfie uploads.'));
      return;
    }
    cb(null, true);
  },
}).fields([
  { name: 'nidFront', maxCount: 1 },
  { name: 'nidBack', maxCount: 1 },
  { name: 'selfie', maxCount: 1 },
]);
