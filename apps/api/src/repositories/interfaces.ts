import type {
  AdminStatsDTO,
  CreditTransactionEntity,
  JobEntity,
  JobStatus,
  JobUnlockEntity,
  PaymentProviderType,
  ReviewEntity,
  ServiceCategoryEntity,
  TechnicianProfileEntity,
  TechnicianPublicDTO,
  TechnicianServiceEntity,
  UserEntity,
  UserRole,
  VerificationStatus,
  WalletEntity,
} from '../domain/types.js';

export interface CreateUserInput {
  phone: string;
  name: string;
  role: UserRole;
  area?: string | null;
  isVerified?: boolean;
}

export interface CreateJobInput {
  customerId: string;
  categoryId: string;
  title: string;
  description: string;
  area: string;
  exactAddress: string;
  contactPhone: string;
  preferredTime?: string | null;
  mediaUrls: string[];
  voiceNoteUrl?: string | null;
  voiceDurationSec?: number | null;
  unlockCost: number;
  maxUnlocks: number;
}

export interface ListJobsFilter {
  area?: string;
  categorySlug?: string;
  status?: JobStatus;
  customerId?: string;
  unlockedByTechnicianId?: string;
  page: number;
  limit: number;
}

export interface JobWithRelations {
  job: JobEntity;
  customer: Pick<UserEntity, 'id' | 'name' | 'phone'>;
  category: ServiceCategoryEntity;
  unlocks: Array<{
    unlock: JobUnlockEntity;
    technician: TechnicianProfileEntity;
    user: Pick<UserEntity, 'id' | 'name' | 'phone' | 'area'>;
  }>;
  review: ReviewEntity | null;
}

export interface UnlockJobResult {
  unlock: JobUnlockEntity;
  walletBalanceAfter: number;
  transaction: CreditTransactionEntity;
  unmaskedContact: {
    contactPhone: string;
    exactAddress: string;
    customerName: string;
  };
  unlockCount: number;
  maxUnlocks: number;
}

export interface TopUpWalletResult {
  wallet: WalletEntity;
  transaction: CreditTransactionEntity;
  idempotentReplay: boolean;
}

export interface IDataStore {
  readonly mode: 'memory' | 'postgres';
  init(): Promise<void>;
  healthCheck(): Promise<boolean>;

  // Users
  findUserById(id: string): Promise<UserEntity | null>;
  findUserByPhone(phone: string): Promise<UserEntity | null>;
  createUser(input: CreateUserInput): Promise<{ user: UserEntity; technicianProfile: TechnicianProfileEntity | null; wallet: WalletEntity | null }>;
  updateUser(id: string, data: Partial<Pick<UserEntity, 'name' | 'area' | 'isVerified'>>): Promise<UserEntity>;
  findFirstUserByRole(role: UserRole): Promise<UserEntity | null>;

  // Categories
  listCategories(includeInactive?: boolean): Promise<ServiceCategoryEntity[]>;
  findCategoryById(id: string): Promise<ServiceCategoryEntity | null>;
  findCategoryBySlug(slug: string): Promise<ServiceCategoryEntity | null>;
  updateCategory(id: string, data: Partial<Pick<ServiceCategoryEntity, 'unlockCost' | 'maxUnlocks' | 'isActive'>>): Promise<ServiceCategoryEntity>;

  // Technicians
  findTechnicianByUserId(userId: string): Promise<TechnicianProfileEntity | null>;
  findTechnicianById(id: string): Promise<TechnicianProfileEntity | null>;
  listPublicTechnicians(filter: { area?: string; categorySlug?: string; includePending?: boolean }): Promise<TechnicianPublicDTO[]>;
  getPublicTechnicianDetail(id: string): Promise<TechnicianPublicDTO | null>;
  listPendingTechnicians(): Promise<Array<TechnicianProfileEntity & { user: Pick<UserEntity, 'id' | 'name' | 'phone' | 'area'> }>>;
  submitTechnicianVerification(
    technicianId: string,
    data: {
      bio?: string;
      experienceYears?: number;
      nidNumber: string;
      nidFrontUrl: string;
      nidBackUrl: string;
      selfieUrl: string;
      skills: string[];
      serviceAreas: string[];
    },
  ): Promise<TechnicianProfileEntity>;
  reviewTechnicianVerification(
    technicianId: string,
    status: Exclude<VerificationStatus, 'UNSUBMITTED' | 'PENDING'>,
    rejectionReason?: string | null,
  ): Promise<TechnicianProfileEntity>;

  // Technician Services
  listTechnicianServices(technicianId: string): Promise<TechnicianServiceEntity[]>;
  createTechnicianService(
    technicianId: string,
    data: { categoryId: string; title: string; baseVisitFee: number; description: string },
  ): Promise<TechnicianServiceEntity>;
  updateTechnicianService(
    serviceId: string,
    technicianId: string,
    data: Partial<Pick<TechnicianServiceEntity, 'title' | 'baseVisitFee' | 'description' | 'isActive'>>,
  ): Promise<TechnicianServiceEntity>;
  deleteTechnicianService(serviceId: string, technicianId: string): Promise<void>;

  // Jobs
  createJob(input: CreateJobInput): Promise<JobWithRelations>;
  findJobWithRelations(jobId: string): Promise<JobWithRelations | null>;
  listJobs(filter: ListJobsFilter): Promise<{ items: JobWithRelations[]; total: number }>;
  updateJobStatus(
    jobId: string,
    status: JobStatus,
    assignedTechnicianId?: string | null,
  ): Promise<JobWithRelations>;

  // Atomic Transactions (Concurrency-Critical)
  unlockJobAtomic(params: { jobId: string; technicianId: string }): Promise<UnlockJobResult>;
  topUpWalletAtomic(params: {
    technicianId: string;
    amount: number;
    provider: PaymentProviderType;
    trxId: string;
    idempotencyKey?: string | null;
    description: string;
  }): Promise<TopUpWalletResult>;
  createReviewAtomic(params: {
    jobId: string;
    customerId: string;
    rating: number;
    comment: string;
  }): Promise<ReviewEntity>;

  // Wallet & Ledger
  getWalletByTechnicianId(technicianId: string): Promise<WalletEntity | null>;
  listWalletTransactions(walletId: string, page: number, limit: number): Promise<{ items: CreditTransactionEntity[]; total: number }>;
  listAllTransactions(page: number, limit: number): Promise<{ items: Array<CreditTransactionEntity & { technicianName: string; technicianPhone: string }>; total: number }>;

  // Admin
  getAdminStats(): Promise<AdminStatsDTO>;
}
