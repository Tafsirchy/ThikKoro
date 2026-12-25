export interface DhakaArea {
  name: string;
  nameBn: string;
  lat: number;
  lng: number;
}

export const DHAKA_AREAS: readonly DhakaArea[] = [
  { name: 'Uttara', nameBn: 'উত্তরা', lat: 23.8759, lng: 90.3795 },
  { name: 'Mirpur', nameBn: 'মিরপুর', lat: 23.8223, lng: 90.3654 },
  { name: 'Dhanmondi', nameBn: 'ধানমন্ডি', lat: 23.7461, lng: 90.3742 },
  { name: 'Gulshan', nameBn: 'গুলশান', lat: 23.7925, lng: 90.4078 },
  { name: 'Banani', nameBn: 'বনানী', lat: 23.7937, lng: 90.4066 },
  { name: 'Bashundhara', nameBn: 'বসুন্ধরা', lat: 23.8191, lng: 90.4526 },
  { name: 'Mohammadpur', nameBn: 'মোহাম্মদপুর', lat: 23.7662, lng: 90.3589 },
  { name: 'Badda', nameBn: 'বাড্ডা', lat: 23.7805, lng: 90.4267 },
  { name: 'Motijheel', nameBn: 'মতিঝিল', lat: 23.7330, lng: 90.4172 },
  { name: 'Farmgate', nameBn: 'ফার্মগেট', lat: 23.7561, lng: 90.3872 },
  { name: 'Khilgaon', nameBn: 'খিলগাঁও', lat: 23.7516, lng: 90.4243 },
  { name: 'Jatrabari', nameBn: 'যাত্রাবাড়ী', lat: 23.7104, lng: 90.4349 },
] as const;

export const UPLOAD_LIMITS = {
  maxImageBytes: 5 * 1024 * 1024, // 5 MB
  maxAudioBytes: 3 * 1024 * 1024, // 3 MB (~15s voice note)
  maxJobPhotos: 4,
  allowedImageMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  allowedAudioMimeTypes: ['audio/webm', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/x-m4a'],
} as const;

export const OTP_CONFIG = {
  ttlMs: 5 * 60 * 1000, // 5 minutes
  maxAttempts: 5,
  cooldownMs: 30 * 1000, // 30 seconds between requests
} as const;

export const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;
