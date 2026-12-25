import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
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
import { ConflictError, NotFoundError, UnprocessableError } from '../shared/errors.js';
import { generateId, generateTrxId } from '../shared/security.js';
import { buildSeedDataset, type SeedDataset } from '../shared/seed-data.js';
import type {
  CreateJobInput,
  CreateUserInput,
  IDataStore,
  JobWithRelations,
  ListJobsFilter,
  TopUpWalletResult,
  UnlockJobResult,
} from './interfaces.js';

/**
 * Simple async mutex keyed by resource ID so concurrent unlock/topup calls
 * serialize identically to PostgreSQL `SELECT ... FOR UPDATE` row locks.
 */
class KeyedMutex {
  private readonly chains = new Map<string, Promise<unknown>>();

  async runExclusive<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.chains.get(key) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    const chained = prev.then(() => next);
    this.chains.set(key, chained);

    await prev;
    try {
      return await fn();
    } finally {
      release();
      if (this.chains.get(key) === chained) {
        this.chains.delete(key);
      }
    }
  }
}

function reviveDates<T>(raw: T): T {
  const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
  return JSON.parse(JSON.stringify(raw), (_k, value) => {
    if (typeof value === 'string' && isoPattern.test(value)) {
      const d = new Date(value);
      if (!Number.isNaN(d.getTime())) return d;
    }
    return value;
  }) as T;
}

export interface MemoryStoreOptions {
  persistFile?: string | null;
  autoSeed?: boolean;
}

export class MemoryDataStore implements IDataStore {
  readonly mode = 'memory' as const;
  private state: SeedDataset = buildSeedDataset();
  private readonly mutex = new KeyedMutex();
  private readonly persistFile: string | null;
  private readonly autoSeed: boolean;
  private persistTimer: NodeJS.Timeout | null = null;

  constructor(options?: MemoryStoreOptions) {
    this.persistFile = options?.persistFile === undefined ? env.DEMO_DATA_FILE : options.persistFile;
    this.autoSeed = options?.autoSeed ?? env.DEMO_AUTO_SEED;
  }

  async init(): Promise<void> {
    if (this.persistFile) {
      try {
        const content = await fs.readFile(path.resolve(this.persistFile), 'utf8');
        const parsed = reviveDates(JSON.parse(content) as SeedDataset);
        this.state = parsed;
        logger.info('[MemoryDataStore] Loaded persisted demo dataset', { file: this.persistFile });
        return;
      } catch {
        // File missing or invalid -> seed fresh
      }
    }

    if (this.autoSeed) {
      this.state = buildSeedDataset();
      await this.flush();
      logger.info('[MemoryDataStore] Seeded fresh demo dataset', {
        categories: this.state.categories.length,
        users: this.state.users.length,
        jobs: this.state.jobs.length,
      });
    } else {
      this.state = {
        users: [],
        categories: [],
        technicianProfiles: [],
        technicianServices: [],
        jobs: [],
        jobUnlocks: [],
        wallets: [],
        creditTransactions: [],
        reviews: [],
      };
    }
  }

  private scheduleFlush(): void {
    if (!this.persistFile) return;
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.flush().catch((err) => logger.warn('[MemoryDataStore] Flush failed', { err: String(err) }));
    }, 50);
  }

  private async flush(): Promise<void> {
    if (!this.persistFile) return;
    const resolved = path.resolve(this.persistFile);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, JSON.stringify(this.state, null, 2), 'utf8');
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }

  // ---- Users ----
  async findUserById(id: string): Promise<UserEntity | null> {
    return this.state.users.find((u) => u.id === id) ?? null;
  }

  async findUserByPhone(phone: string): Promise<UserEntity | null> {
    return this.state.users.find((u) => u.phone === phone) ?? null;
  }

  async findFirstUserByRole(role: UserRole): Promise<UserEntity | null> {
    return this.state.users.find((u) => u.role === role) ?? null;
  }

  async createUser(input: CreateUserInput) {
    const now = new Date();
    if (this.state.users.some((u) => u.phone === input.phone)) {
      throw new ConflictError('An account with this phone number already exists.');
    }

    const user: UserEntity = {
      id: generateId('usr'),
      phone: input.phone,
      name: input.name,
      role: input.role,
      area: input.area ?? null,
      isVerified: input.isVerified ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.state.users.push(user);

    let technicianProfile: TechnicianProfileEntity | null = null;
    let wallet: WalletEntity | null = null;

    if (input.role === 'TECHNICIAN') {
      technicianProfile = {
        id: generateId('tech'),
        userId: user.id,
        bio: null,
        experienceYears: 1,
        nidNumber: null,
        nidFrontUrl: null,
        nidBackUrl: null,
        selfieUrl: null,
        skills: [],
        serviceAreas: input.area ? [input.area] : [],
        verificationStatus: 'UNSUBMITTED',
        rejectionReason: null,
        verifiedAt: null,
        ratingAvg: 0,
        reviewCount: 0,
        completedJobsCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      this.state.technicianProfiles.push(technicianProfile);

      wallet = {
        id: generateId('wal'),
        technicianId: technicianProfile.id,
        balance: 0,
        updatedAt: now,
      };
      this.state.wallets.push(wallet);
    }

    this.scheduleFlush();
    return { user, technicianProfile, wallet };
  }

  async updateUser(id: string, data: Partial<Pick<UserEntity, 'name' | 'area' | 'isVerified'>>): Promise<UserEntity> {
    const user = this.state.users.find((u) => u.id === id);
    if (!user) throw new NotFoundError('User not found.');
    Object.assign(user, data, { updatedAt: new Date() });
    this.scheduleFlush();
    return user;
  }

  // ---- Categories ----
  async listCategories(includeInactive = false): Promise<ServiceCategoryEntity[]> {
    return this.state.categories
      .filter((c) => includeInactive || c.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async findCategoryById(id: string): Promise<ServiceCategoryEntity | null> {
    return this.state.categories.find((c) => c.id === id) ?? null;
  }

  async findCategoryBySlug(slug: string): Promise<ServiceCategoryEntity | null> {
    return this.state.categories.find((c) => c.slug === slug) ?? null;
  }

  async updateCategory(
    id: string,
    data: Partial<Pick<ServiceCategoryEntity, 'unlockCost' | 'maxUnlocks' | 'isActive'>>,
  ): Promise<ServiceCategoryEntity> {
    const cat = this.state.categories.find((c) => c.id === id);
    if (!cat) throw new NotFoundError('Service category not found.');
    Object.assign(cat, data, { updatedAt: new Date() });
    this.scheduleFlush();
    return cat;
  }

  // ---- Technicians ----
  async findTechnicianByUserId(userId: string): Promise<TechnicianProfileEntity | null> {
    return this.state.technicianProfiles.find((t) => t.userId === userId) ?? null;
  }

  async findTechnicianById(id: string): Promise<TechnicianProfileEntity | null> {
    return this.state.technicianProfiles.find((t) => t.id === id) ?? null;
  }

  private toPublicDTO(profile: TechnicianProfileEntity, includeReviews = false): TechnicianPublicDTO {
    const user = this.state.users.find((u) => u.id === profile.userId);
    const services = this.state.technicianServices
      .filter((s) => s.technicianId === profile.id && s.isActive)
      .map((s) => {
        const cat = this.state.categories.find((c) => c.id === s.categoryId);
        return {
          ...s,
          categoryNameEn: cat?.nameEn ?? 'General',
          categoryNameBn: cat?.nameBn ?? 'সাধারণ',
        };
      });

    const dto: TechnicianPublicDTO = {
      id: profile.id,
      userId: profile.userId,
      name: user?.name ?? 'Technician',
      avatarUrl: profile.selfieUrl,
      area: user?.area ?? null,
      bio: profile.bio,
      experienceYears: profile.experienceYears,
      skills: profile.skills,
      serviceAreas: profile.serviceAreas,
      verificationStatus: profile.verificationStatus,
      verifiedAt: profile.verifiedAt ? profile.verifiedAt.toISOString() : null,
      ratingAvg: profile.ratingAvg,
      reviewCount: profile.reviewCount,
      completedJobsCount: profile.completedJobsCount,
      services,
    };

    if (includeReviews) {
      dto.recentReviews = this.state.reviews
        .filter((r) => r.technicianId === profile.id)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 10)
        .map((r) => ({
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          customerName: this.state.users.find((u) => u.id === r.customerId)?.name ?? 'Customer',
          createdAt: r.createdAt.toISOString(),
        }));
    }

    return dto;
  }

  async listPublicTechnicians(filter: { area?: string; categorySlug?: string; includePending?: boolean }): Promise<TechnicianPublicDTO[]> {
    return this.state.technicianProfiles
      .filter((t) => (filter.includePending ? true : t.verificationStatus === 'APPROVED'))
      .filter((t) => !filter.area || t.serviceAreas.some((a) => a.toLowerCase() === filter.area!.toLowerCase()))
      .filter((t) => !filter.categorySlug || t.skills.includes(filter.categorySlug!))
      .sort((a, b) => b.ratingAvg - a.ratingAvg || b.completedJobsCount - a.completedJobsCount)
      .map((t) => this.toPublicDTO(t, false));
  }

  async getPublicTechnicianDetail(id: string): Promise<TechnicianPublicDTO | null> {
    const profile = this.state.technicianProfiles.find((t) => t.id === id);
    if (!profile) return null;
    return this.toPublicDTO(profile, true);
  }

  async listPendingTechnicians() {
    return this.state.technicianProfiles
      .filter((t) => t.verificationStatus === 'PENDING')
      .map((t) => {
        const user = this.state.users.find((u) => u.id === t.userId)!;
        return {
          ...t,
          user: { id: user.id, name: user.name, phone: user.phone, area: user.area },
        };
      });
  }

  async submitTechnicianVerification(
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
  ): Promise<TechnicianProfileEntity> {
    const profile = this.state.technicianProfiles.find((t) => t.id === technicianId);
    if (!profile) throw new NotFoundError('Technician profile not found.');
    Object.assign(profile, {
      bio: data.bio ?? profile.bio,
      experienceYears: data.experienceYears ?? profile.experienceYears,
      nidNumber: data.nidNumber,
      nidFrontUrl: data.nidFrontUrl,
      nidBackUrl: data.nidBackUrl,
      selfieUrl: data.selfieUrl,
      skills: data.skills,
      serviceAreas: data.serviceAreas,
      verificationStatus: 'PENDING' as VerificationStatus,
      rejectionReason: null,
      updatedAt: new Date(),
    });
    this.scheduleFlush();
    return profile;
  }

  async reviewTechnicianVerification(
    technicianId: string,
    status: Exclude<VerificationStatus, 'UNSUBMITTED' | 'PENDING'>,
    rejectionReason?: string | null,
  ): Promise<TechnicianProfileEntity> {
    const profile = this.state.technicianProfiles.find((t) => t.id === technicianId);
    if (!profile) throw new NotFoundError('Technician profile not found.');
    profile.verificationStatus = status;
    profile.rejectionReason = status === 'REJECTED' ? (rejectionReason ?? 'Documents unclear') : null;
    profile.verifiedAt = status === 'APPROVED' ? new Date() : null;
    profile.updatedAt = new Date();
    this.scheduleFlush();
    return profile;
  }

  // ---- Technician Services ----
  async listTechnicianServices(technicianId: string): Promise<TechnicianServiceEntity[]> {
    return this.state.technicianServices
      .filter((s) => s.technicianId === technicianId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createTechnicianService(
    technicianId: string,
    data: { categoryId: string; title: string; baseVisitFee: number; description: string },
  ): Promise<TechnicianServiceEntity> {
    const now = new Date();
    const service: TechnicianServiceEntity = {
      id: generateId('svc'),
      technicianId,
      categoryId: data.categoryId,
      title: data.title,
      baseVisitFee: data.baseVisitFee,
      description: data.description,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    this.state.technicianServices.push(service);
    this.scheduleFlush();
    return service;
  }

  async updateTechnicianService(
    serviceId: string,
    technicianId: string,
    data: Partial<Pick<TechnicianServiceEntity, 'title' | 'baseVisitFee' | 'description' | 'isActive'>>,
  ): Promise<TechnicianServiceEntity> {
    const svc = this.state.technicianServices.find((s) => s.id === serviceId && s.technicianId === technicianId);
    if (!svc) throw new NotFoundError('Service not found.');
    Object.assign(svc, data, { updatedAt: new Date() });
    this.scheduleFlush();
    return svc;
  }

  async deleteTechnicianService(serviceId: string, technicianId: string): Promise<void> {
    const idx = this.state.technicianServices.findIndex((s) => s.id === serviceId && s.technicianId === technicianId);
    if (idx === -1) throw new NotFoundError('Service not found.');
    this.state.technicianServices.splice(idx, 1);
    this.scheduleFlush();
  }

  // ---- Jobs ----
  private hydrateJob(job: JobEntity): JobWithRelations {
    const customer = this.state.users.find((u) => u.id === job.customerId)!;
    const category = this.state.categories.find((c) => c.id === job.categoryId)!;
    const unlocks = this.state.jobUnlocks
      .filter((u) => u.jobId === job.id)
      .sort((a, b) => a.unlockedAt.getTime() - b.unlockedAt.getTime())
      .map((unlock) => {
        const technician = this.state.technicianProfiles.find((t) => t.id === unlock.technicianId)!;
        const user = this.state.users.find((u) => u.id === technician.userId)!;
        return {
          unlock,
          technician,
          user: { id: user.id, name: user.name, phone: user.phone, area: user.area },
        };
      });
    const review = this.state.reviews.find((r) => r.jobId === job.id) ?? null;

    return {
      job,
      customer: { id: customer.id, name: customer.name, phone: customer.phone },
      category,
      unlocks,
      review,
    };
  }

  async createJob(input: CreateJobInput): Promise<JobWithRelations> {
    const now = new Date();
    const job: JobEntity = {
      id: generateId('job'),
      customerId: input.customerId,
      categoryId: input.categoryId,
      assignedTechnicianId: null,
      title: input.title,
      description: input.description,
      area: input.area,
      exactAddress: input.exactAddress,
      contactPhone: input.contactPhone,
      preferredTime: input.preferredTime ?? null,
      mediaUrls: input.mediaUrls,
      voiceNoteUrl: input.voiceNoteUrl ?? null,
      voiceDurationSec: input.voiceDurationSec ?? null,
      unlockCost: input.unlockCost,
      maxUnlocks: input.maxUnlocks,
      status: 'OPEN',
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.state.jobs.push(job);
    this.scheduleFlush();
    return this.hydrateJob(job);
  }

  async findJobWithRelations(jobId: string): Promise<JobWithRelations | null> {
    const job = this.state.jobs.find((j) => j.id === jobId);
    if (!job) return null;
    return this.hydrateJob(job);
  }

  async listJobs(filter: ListJobsFilter): Promise<{ items: JobWithRelations[]; total: number }> {
    let list = [...this.state.jobs];
    if (filter.area) {
      list = list.filter((j) => j.area.toLowerCase() === filter.area!.toLowerCase());
    }
    if (filter.categorySlug) {
      const cat = this.state.categories.find((c) => c.slug === filter.categorySlug);
      list = cat ? list.filter((j) => j.categoryId === cat.id) : [];
    }
    if (filter.status) {
      list = list.filter((j) => j.status === filter.status);
    }
    if (filter.customerId) {
      list = list.filter((j) => j.customerId === filter.customerId);
    }
    if (filter.unlockedByTechnicianId) {
      const unlockedJobIds = new Set(
        this.state.jobUnlocks
          .filter((u) => u.technicianId === filter.unlockedByTechnicianId)
          .map((u) => u.jobId),
      );
      list = list.filter((j) => unlockedJobIds.has(j.id));
    }

    list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const total = list.length;
    const start = (filter.page - 1) * filter.limit;
    const items = list.slice(start, start + filter.limit).map((j) => this.hydrateJob(j));
    return { items, total };
  }

  async updateJobStatus(
    jobId: string,
    status: JobStatus,
    assignedTechnicianId?: string | null,
  ): Promise<JobWithRelations> {
    const job = this.state.jobs.find((j) => j.id === jobId);
    if (!job) throw new NotFoundError('Job not found.');
    const wasCompleted = job.status === 'COMPLETED';
    job.status = status;
    if (assignedTechnicianId !== undefined) {
      job.assignedTechnicianId = assignedTechnicianId;
    }
    if (status === 'COMPLETED' && !wasCompleted) {
      job.completedAt = new Date();
      if (job.assignedTechnicianId) {
        const tech = this.state.technicianProfiles.find((t) => t.id === job.assignedTechnicianId);
        if (tech) tech.completedJobsCount += 1;
      }
    }
    job.updatedAt = new Date();
    this.scheduleFlush();
    return this.hydrateJob(job);
  }

  // ---- Atomic Transactions ----
  async unlockJobAtomic(params: { jobId: string; technicianId: string }): Promise<UnlockJobResult> {
    // Nested locks ordered deterministically (job -> wallet) to avoid deadlocks
    return this.mutex.runExclusive(`job:${params.jobId}`, () =>
      this.mutex.runExclusive(`wallet:${params.technicianId}`, async () => {
        const job = this.state.jobs.find((j) => j.id === params.jobId);
        if (!job) throw new NotFoundError('Job not found.');
        if (job.status !== 'OPEN') {
          throw new ConflictError('Only open jobs can be unlocked.', 'JOB_NOT_OPEN');
        }

        const tech = this.state.technicianProfiles.find((t) => t.id === params.technicianId);
        if (!tech) throw new NotFoundError('Technician profile not found.');
        if (tech.verificationStatus !== 'APPROVED') {
          throw new UnprocessableError(
            'Your NID verification must be approved before unlocking customer leads.',
            'TECHNICIAN_NOT_VERIFIED',
          );
        }

        const existingUnlock = this.state.jobUnlocks.find(
          (u) => u.jobId === params.jobId && u.technicianId === params.technicianId,
        );
        if (existingUnlock) {
          throw new ConflictError('You have already unlocked this job.', 'ALREADY_UNLOCKED');
        }

        const currentCount = this.state.jobUnlocks.filter((u) => u.jobId === params.jobId).length;
        if (currentCount >= job.maxUnlocks) {
          throw new ConflictError(
            `All ${job.maxUnlocks} technician slots for this job are already filled.`,
            'MAX_UNLOCKS_REACHED',
          );
        }

        let wallet = this.state.wallets.find((w) => w.technicianId === params.technicianId);
        if (!wallet) {
          wallet = { id: generateId('wal'), technicianId: params.technicianId, balance: 0, updatedAt: new Date() };
          this.state.wallets.push(wallet);
        }

        if (wallet.balance < job.unlockCost) {
          throw new UnprocessableError(
            `Insufficient Lead Credits. Required: ${job.unlockCost} BDT, Available: ${wallet.balance} BDT.`,
            'INSUFFICIENT_CREDITS',
          );
        }

        // Apply atomic state changes
        const now = new Date();
        wallet.balance -= job.unlockCost;
        wallet.updatedAt = now;

        const unlock: JobUnlockEntity = {
          id: generateId('unl'),
          jobId: job.id,
          technicianId: tech.id,
          creditsSpent: job.unlockCost,
          unlockedAt: now,
        };
        this.state.jobUnlocks.push(unlock);

        const transaction: CreditTransactionEntity = {
          id: generateId('tx'),
          walletId: wallet.id,
          type: 'UNLOCK_DEDUCT',
          amount: job.unlockCost,
          balanceAfter: wallet.balance,
          provider: 'MOCK',
          trxId: generateTrxId('UNLOCK'),
          idempotencyKey: null,
          status: 'SUCCESS',
          description: `Unlocked job: ${job.title.slice(0, 60)}`,
          referenceJobId: job.id,
          createdAt: now,
        };
        this.state.creditTransactions.push(transaction);

        const customer = this.state.users.find((u) => u.id === job.customerId)!;
        this.scheduleFlush();

        return {
          unlock,
          walletBalanceAfter: wallet.balance,
          transaction,
          unmaskedContact: {
            contactPhone: job.contactPhone,
            exactAddress: job.exactAddress,
            customerName: customer.name,
          },
          unlockCount: currentCount + 1,
          maxUnlocks: job.maxUnlocks,
        };
      }),
    );
  }

  async topUpWalletAtomic(params: {
    technicianId: string;
    amount: number;
    provider: PaymentProviderType;
    trxId: string;
    idempotencyKey?: string | null;
    description: string;
  }): Promise<TopUpWalletResult> {
    return this.mutex.runExclusive(`wallet:${params.technicianId}`, async () => {
      if (params.amount <= 0) {
        throw new UnprocessableError('Top-up amount must be greater than zero.');
      }

      const existing = this.state.creditTransactions.find(
        (t) =>
          t.trxId === params.trxId ||
          (params.idempotencyKey && t.idempotencyKey === params.idempotencyKey),
      );
      if (existing) {
        const wallet = this.state.wallets.find((w) => w.id === existing.walletId)!;
        return { wallet, transaction: existing, idempotentReplay: true };
      }

      let wallet = this.state.wallets.find((w) => w.technicianId === params.technicianId);
      if (!wallet) {
        wallet = { id: generateId('wal'), technicianId: params.technicianId, balance: 0, updatedAt: new Date() };
        this.state.wallets.push(wallet);
      }

      const now = new Date();
      wallet.balance += params.amount;
      wallet.updatedAt = now;

      const transaction: CreditTransactionEntity = {
        id: generateId('tx'),
        walletId: wallet.id,
        type: 'TOPUP',
        amount: params.amount,
        balanceAfter: wallet.balance,
        provider: params.provider,
        trxId: params.trxId,
        idempotencyKey: params.idempotencyKey ?? null,
        status: 'SUCCESS',
        description: params.description,
        referenceJobId: null,
        createdAt: now,
      };
      this.state.creditTransactions.push(transaction);
      this.scheduleFlush();

      return { wallet, transaction, idempotentReplay: false };
    });
  }

  async createReviewAtomic(params: {
    jobId: string;
    customerId: string;
    rating: number;
    comment: string;
  }): Promise<ReviewEntity> {
    return this.mutex.runExclusive(`job:${params.jobId}`, async () => {
      const job = this.state.jobs.find((j) => j.id === params.jobId);
      if (!job) throw new NotFoundError('Job not found.');
      if (job.customerId !== params.customerId) {
        throw new UnprocessableError('Only the job owner can submit a review.');
      }
      if (job.status !== 'COMPLETED') {
        throw new UnprocessableError('You can only review a completed job.');
      }
      if (!job.assignedTechnicianId) {
        throw new UnprocessableError('No technician is assigned to this job.');
      }
      if (this.state.reviews.some((r) => r.jobId === params.jobId)) {
        throw new ConflictError('A review has already been submitted for this job.');
      }

      const review: ReviewEntity = {
        id: generateId('rev'),
        jobId: params.jobId,
        customerId: params.customerId,
        technicianId: job.assignedTechnicianId,
        rating: params.rating,
        comment: params.comment,
        createdAt: new Date(),
      };
      this.state.reviews.push(review);

      const tech = this.state.technicianProfiles.find((t) => t.id === job.assignedTechnicianId);
      if (tech) {
        const techReviews = this.state.reviews.filter((r) => r.technicianId === tech.id);
        const avg = techReviews.reduce((sum, r) => sum + r.rating, 0) / techReviews.length;
        tech.ratingAvg = Math.round(avg * 10) / 10;
        tech.reviewCount = techReviews.length;
        tech.updatedAt = new Date();
      }

      this.scheduleFlush();
      return review;
    });
  }

  // ---- Wallet & Ledger ----
  async getWalletByTechnicianId(technicianId: string): Promise<WalletEntity | null> {
    return this.state.wallets.find((w) => w.technicianId === technicianId) ?? null;
  }

  async listWalletTransactions(walletId: string, page: number, limit: number) {
    const all = this.state.creditTransactions
      .filter((t) => t.walletId === walletId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const start = (page - 1) * limit;
    return { items: all.slice(start, start + limit), total: all.length };
  }

  async listAllTransactions(page: number, limit: number) {
    const all = [...this.state.creditTransactions].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const start = (page - 1) * limit;
    const items = all.slice(start, start + limit).map((tx) => {
      const wallet = this.state.wallets.find((w) => w.id === tx.walletId);
      const tech = wallet ? this.state.technicianProfiles.find((t) => t.id === wallet.technicianId) : undefined;
      const user = tech ? this.state.users.find((u) => u.id === tech.userId) : undefined;
      return {
        ...tx,
        technicianName: user?.name ?? 'Unknown',
        technicianPhone: user?.phone ?? '',
      };
    });
    return { items, total: all.length };
  }

  // ---- Admin Stats ----
  async getAdminStats(): Promise<AdminStatsDTO> {
    const totalCreditsSold = this.state.creditTransactions
      .filter((t) => t.type === 'TOPUP' && t.status === 'SUCCESS')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalCreditsSpent = this.state.creditTransactions
      .filter((t) => t.type === 'UNLOCK_DEDUCT' && t.status === 'SUCCESS')
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      totalUsers: this.state.users.length,
      totalCustomers: this.state.users.filter((u) => u.role === 'CUSTOMER').length,
      totalTechnicians: this.state.technicianProfiles.length,
      verifiedTechnicians: this.state.technicianProfiles.filter((t) => t.verificationStatus === 'APPROVED').length,
      pendingVerifications: this.state.technicianProfiles.filter((t) => t.verificationStatus === 'PENDING').length,
      totalJobs: this.state.jobs.length,
      openJobs: this.state.jobs.filter((j) => j.status === 'OPEN').length,
      completedJobs: this.state.jobs.filter((j) => j.status === 'COMPLETED').length,
      totalUnlocks: this.state.jobUnlocks.length,
      totalCreditsSold,
      totalCreditsSpent,
    };
  }
}
