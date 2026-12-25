// Pure domain types — zero dependency on Express or Prisma

export type UserRole = 'CUSTOMER' | 'TECHNICIAN' | 'ADMIN';
export type VerificationStatus = 'UNSUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type JobStatus = 'OPEN' | 'ASSIGNED' | 'COMPLETED' | 'CANCELLED';
export type TransactionType = 'TOPUP' | 'UNLOCK_DEDUCT' | 'REFUND';
export type PaymentProviderType = 'MOCK' | 'BKASH';
export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export interface UserEntity {
  id: string;
  phone: string;
  name: string;
  role: UserRole;
  area: string | null;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServiceCategoryEntity {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  icon: string;
  unlockCost: number;
  maxUnlocks: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TechnicianProfileEntity {
  id: string;
  userId: string;
  bio: string | null;
  experienceYears: number;
  nidNumber: string | null;
  nidFrontUrl: string | null;
  nidBackUrl: string | null;
  selfieUrl: string | null;
  skills: string[];
  serviceAreas: string[];
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  verifiedAt: Date | null;
  ratingAvg: number;
  reviewCount: number;
  completedJobsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TechnicianServiceEntity {
  id: string;
  technicianId: string;
  categoryId: string;
  title: string;
  baseVisitFee: number;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface JobEntity {
  id: string;
  customerId: string;
  categoryId: string;
  assignedTechnicianId: string | null;
  title: string;
  description: string;
  area: string;
  exactAddress: string;
  contactPhone: string;
  preferredTime: string | null;
  mediaUrls: string[];
  voiceNoteUrl: string | null;
  voiceDurationSec: number | null;
  unlockCost: number;
  maxUnlocks: number;
  status: JobStatus;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface JobUnlockEntity {
  id: string;
  jobId: string;
  technicianId: string;
  creditsSpent: number;
  unlockedAt: Date;
}

export interface WalletEntity {
  id: string;
  technicianId: string;
  balance: number;
  updatedAt: Date;
}

export interface CreditTransactionEntity {
  id: string;
  walletId: string;
  type: TransactionType;
  amount: number;
  balanceAfter: number;
  provider: PaymentProviderType;
  trxId: string;
  idempotencyKey: string | null;
  status: TransactionStatus;
  description: string;
  referenceJobId: string | null;
  createdAt: Date;
}

export interface ReviewEntity {
  id: string;
  jobId: string;
  customerId: string;
  technicianId: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

export interface AuthPayload {
  userId: string;
  role: UserRole;
  phone: string;
  technicianProfileId?: string;
}

// View DTOs returned by repositories/services
export interface TechnicianPublicDTO {
  id: string;
  userId: string;
  name: string;
  avatarUrl: string | null;
  area: string | null;
  bio: string | null;
  experienceYears: number;
  skills: string[];
  serviceAreas: string[];
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  ratingAvg: number;
  reviewCount: number;
  completedJobsCount: number;
  services: Array<TechnicianServiceEntity & { categoryNameEn: string; categoryNameBn: string }>;
  recentReviews?: Array<{
    id: string;
    rating: number;
    comment: string;
    customerName: string;
    createdAt: string;
  }>;
}

export interface UnlockedTechnicianSummary {
  technicianId: string;
  name: string;
  avatarUrl: string | null;
  phone: string;
  area: string | null;
  verificationStatus: VerificationStatus;
  ratingAvg: number;
  reviewCount: number;
  unlockedAt: string;
}

export interface JobViewDTO {
  id: string;
  customerId: string;
  customerName: string;
  categoryId: string;
  categorySlug: string;
  categoryNameEn: string;
  categoryNameBn: string;
  assignedTechnicianId: string | null;
  title: string;
  description: string;
  area: string;
  exactAddress: string;
  contactPhone: string;
  preferredTime: string | null;
  mediaUrls: string[];
  voiceNoteUrl: string | null;
  voiceDurationSec: number | null;
  unlockCost: number;
  maxUnlocks: number;
  unlockCount: number;
  slotsRemaining: number;
  isContactMasked: boolean;
  isUnlockedByMe: boolean;
  status: JobStatus;
  hasReview: boolean;
  review?: {
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
  } | null;
  unlockedTechnicians?: UnlockedTechnicianSummary[];
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminStatsDTO {
  totalUsers: number;
  totalCustomers: number;
  totalTechnicians: number;
  verifiedTechnicians: number;
  pendingVerifications: number;
  totalJobs: number;
  openJobs: number;
  completedJobs: number;
  totalUnlocks: number;
  totalCreditsSold: number;
  totalCreditsSpent: number;
}
