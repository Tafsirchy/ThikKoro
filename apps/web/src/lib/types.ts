export type UserRole = 'CUSTOMER' | 'TECHNICIAN' | 'ADMIN';
export type VerificationStatus = 'UNSUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type JobStatus = 'OPEN' | 'ASSIGNED' | 'COMPLETED' | 'CANCELLED';

export interface DhakaArea {
  name: string;
  nameBn: string;
  lat: number;
  lng: number;
}

export interface ServiceCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  icon: string;
  unlockCost: number;
  maxUnlocks: number;
  isActive: boolean;
  sortOrder: number;
}

export interface User {
  id: string;
  phone: string;
  name: string;
  role: UserRole;
  area: string | null;
  isVerified: boolean;
}

export interface TechnicianProfile {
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
  verifiedAt: string | null;
  ratingAvg: number;
  reviewCount: number;
  completedJobsCount: number;
}

export interface TechnicianServiceItem {
  id: string;
  technicianId: string;
  categoryId: string;
  categorySlug?: string;
  categoryNameEn: string;
  categoryNameBn: string;
  title: string;
  baseVisitFee: number;
  description: string;
  isActive: boolean;
}

export interface TechnicianPublic {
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
  services: TechnicianServiceItem[];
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

export interface JobView {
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

export interface CreditTransaction {
  id: string;
  walletId: string;
  type: 'TOPUP' | 'UNLOCK_DEDUCT' | 'REFUND';
  amount: number;
  balanceAfter: number;
  provider: 'MOCK' | 'BKASH';
  trxId: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  description: string;
  referenceJobId: string | null;
  createdAt: string;
  technicianName?: string;
  technicianPhone?: string;
}

export interface AdminStats {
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

export interface PendingTechnician extends TechnicianProfile {
  user: {
    id: string;
    name: string;
    phone: string;
    area: string | null;
  };
}

export interface BootstrapData {
  appMode: 'demo' | 'production';
  providers: {
    db: string;
    payment: string;
    sms: string;
    storage: string;
  };
  categories: ServiceCategory[];
  areas: DhakaArea[];
}
