import { Prisma, type PrismaClient } from '@prisma/client';
import { getPrisma } from '../config/db.js';
import type {
  AdminStatsDTO,
  CreditTransactionEntity,
  JobStatus,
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
import { generateTrxId } from '../shared/security.js';
import type {
  CreateJobInput,
  CreateUserInput,
  IDataStore,
  JobWithRelations,
  ListJobsFilter,
  TopUpWalletResult,
  UnlockJobResult,
} from './interfaces.js';

const jobInclude = {
  customer: { select: { id: true, name: true, phone: true } },
  category: true,
  unlocks: {
    orderBy: { unlockedAt: 'asc' as const },
    include: {
      technician: {
        include: {
          user: { select: { id: true, name: true, phone: true, area: true } },
        },
      },
    },
  },
  review: true,
} satisfies Prisma.JobInclude;

type PrismaJobWithRelations = Prisma.JobGetPayload<{ include: typeof jobInclude }>;

function mapJob(row: PrismaJobWithRelations): JobWithRelations {
  const { customer, category, unlocks, review, ...job } = row;
  return {
    job,
    customer,
    category,
    unlocks: unlocks.map((u) => {
      const { technician, ...unlock } = u;
      const { user, ...profile } = technician;
      return { unlock, technician: profile, user };
    }),
    review,
  };
}

/**
 * Production Supabase PostgreSQL adapter using Prisma 6.
 * Uses real `SELECT ... FOR UPDATE` row locking inside `prisma.$transaction`
 * for strict concurrency safety on Lead-Credit unlocks.
 */
export class PrismaDataStore implements IDataStore {
  readonly mode = 'postgres' as const;
  private prisma!: PrismaClient;

  async init(): Promise<void> {
    this.prisma = getPrisma();
    await this.prisma.$connect();
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  // ---- Users ----
  async findUserById(id: string): Promise<UserEntity | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findUserByPhone(phone: string): Promise<UserEntity | null> {
    return this.prisma.user.findUnique({ where: { phone } });
  }

  async findFirstUserByRole(role: UserRole): Promise<UserEntity | null> {
    return this.prisma.user.findFirst({ where: { role }, orderBy: { createdAt: 'asc' } });
  }

  async createUser(input: CreateUserInput) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          phone: input.phone,
          name: input.name,
          role: input.role,
          area: input.area ?? null,
          isVerified: input.isVerified ?? true,
        },
      });

      if (input.role !== 'TECHNICIAN') {
        return { user, technicianProfile: null, wallet: null };
      }

      const technicianProfile = await tx.technicianProfile.create({
        data: {
          userId: user.id,
          serviceAreas: input.area ? [input.area] : [],
          verificationStatus: 'UNSUBMITTED',
        },
      });

      const wallet = await tx.wallet.create({
        data: { technicianId: technicianProfile.id, balance: 0 },
      });

      return { user, technicianProfile, wallet };
    });
  }

  async updateUser(id: string, data: Partial<Pick<UserEntity, 'name' | 'area' | 'isVerified'>>): Promise<UserEntity> {
    return this.prisma.user.update({ where: { id }, data });
  }

  // ---- Categories ----
  async listCategories(includeInactive = false): Promise<ServiceCategoryEntity[]> {
    return this.prisma.serviceCategory.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async findCategoryById(id: string): Promise<ServiceCategoryEntity | null> {
    return this.prisma.serviceCategory.findUnique({ where: { id } });
  }

  async findCategoryBySlug(slug: string): Promise<ServiceCategoryEntity | null> {
    return this.prisma.serviceCategory.findUnique({ where: { slug } });
  }

  async updateCategory(
    id: string,
    data: Partial<Pick<ServiceCategoryEntity, 'unlockCost' | 'maxUnlocks' | 'isActive'>>,
  ): Promise<ServiceCategoryEntity> {
    return this.prisma.serviceCategory.update({ where: { id }, data });
  }

  // ---- Technicians ----
  async findTechnicianByUserId(userId: string): Promise<TechnicianProfileEntity | null> {
    return this.prisma.technicianProfile.findUnique({ where: { userId } });
  }

  async findTechnicianById(id: string): Promise<TechnicianProfileEntity | null> {
    return this.prisma.technicianProfile.findUnique({ where: { id } });
  }

  async listPublicTechnicians(filter: { area?: string; categorySlug?: string; includePending?: boolean }): Promise<TechnicianPublicDTO[]> {
    const rows = await this.prisma.technicianProfile.findMany({
      where: {
        ...(filter.includePending ? {} : { verificationStatus: 'APPROVED' }),
        ...(filter.area ? { serviceAreas: { has: filter.area } } : {}),
        ...(filter.categorySlug ? { skills: { has: filter.categorySlug } } : {}),
      },
      include: {
        user: { select: { name: true, area: true } },
        services: { where: { isActive: true }, include: { category: { select: { nameEn: true, nameBn: true } } } },
      },
      orderBy: [{ ratingAvg: 'desc' }, { completedJobsCount: 'desc' }],
    });

    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      name: r.user.name,
      avatarUrl: r.selfieUrl,
      area: r.user.area,
      bio: r.bio,
      experienceYears: r.experienceYears,
      skills: r.skills,
      serviceAreas: r.serviceAreas,
      verificationStatus: r.verificationStatus,
      verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
      ratingAvg: r.ratingAvg,
      reviewCount: r.reviewCount,
      completedJobsCount: r.completedJobsCount,
      services: r.services.map(({ category, ...s }) => ({
        ...s,
        categoryNameEn: category.nameEn,
        categoryNameBn: category.nameBn,
      })),
    }));
  }

  async getPublicTechnicianDetail(id: string): Promise<TechnicianPublicDTO | null> {
    const r = await this.prisma.technicianProfile.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, area: true } },
        services: { where: { isActive: true }, include: { category: { select: { nameEn: true, nameBn: true } } } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { customer: { select: { name: true } } },
        },
      },
    });
    if (!r) return null;

    return {
      id: r.id,
      userId: r.userId,
      name: r.user.name,
      avatarUrl: r.selfieUrl,
      area: r.user.area,
      bio: r.bio,
      experienceYears: r.experienceYears,
      skills: r.skills,
      serviceAreas: r.serviceAreas,
      verificationStatus: r.verificationStatus,
      verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
      ratingAvg: r.ratingAvg,
      reviewCount: r.reviewCount,
      completedJobsCount: r.completedJobsCount,
      services: r.services.map(({ category, ...s }) => ({
        ...s,
        categoryNameEn: category.nameEn,
        categoryNameBn: category.nameBn,
      })),
      recentReviews: r.reviews.map((rev) => ({
        id: rev.id,
        rating: rev.rating,
        comment: rev.comment,
        customerName: rev.customer.name,
        createdAt: rev.createdAt.toISOString(),
      })),
    };
  }

  async listPendingTechnicians() {
    return this.prisma.technicianProfile.findMany({
      where: { verificationStatus: 'PENDING' },
      include: { user: { select: { id: true, name: true, phone: true, area: true } } },
      orderBy: { updatedAt: 'asc' },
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
    return this.prisma.technicianProfile.update({
      where: { id: technicianId },
      data: {
        ...data,
        verificationStatus: 'PENDING',
        rejectionReason: null,
      },
    });
  }

  async reviewTechnicianVerification(
    technicianId: string,
    status: Exclude<VerificationStatus, 'UNSUBMITTED' | 'PENDING'>,
    rejectionReason?: string | null,
  ): Promise<TechnicianProfileEntity> {
    return this.prisma.technicianProfile.update({
      where: { id: technicianId },
      data: {
        verificationStatus: status,
        rejectionReason: status === 'REJECTED' ? (rejectionReason ?? 'Documents unclear') : null,
        verifiedAt: status === 'APPROVED' ? new Date() : null,
      },
    });
  }

  // ---- Technician Services ----
  async listTechnicianServices(technicianId: string): Promise<TechnicianServiceEntity[]> {
    return this.prisma.technicianService.findMany({
      where: { technicianId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTechnicianService(
    technicianId: string,
    data: { categoryId: string; title: string; baseVisitFee: number; description: string },
  ): Promise<TechnicianServiceEntity> {
    return this.prisma.technicianService.create({ data: { technicianId, ...data } });
  }

  async updateTechnicianService(
    serviceId: string,
    technicianId: string,
    data: Partial<Pick<TechnicianServiceEntity, 'title' | 'baseVisitFee' | 'description' | 'isActive'>>,
  ): Promise<TechnicianServiceEntity> {
    const existing = await this.prisma.technicianService.findFirst({ where: { id: serviceId, technicianId } });
    if (!existing) throw new NotFoundError('Service not found.');
    return this.prisma.technicianService.update({ where: { id: serviceId }, data });
  }

  async deleteTechnicianService(serviceId: string, technicianId: string): Promise<void> {
    const deleted = await this.prisma.technicianService.deleteMany({ where: { id: serviceId, technicianId } });
    if (deleted.count === 0) throw new NotFoundError('Service not found.');
  }

  // ---- Jobs ----
  async createJob(input: CreateJobInput): Promise<JobWithRelations> {
    const row = await this.prisma.job.create({
      data: {
        customerId: input.customerId,
        categoryId: input.categoryId,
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
      },
      include: jobInclude,
    });
    return mapJob(row);
  }

  async findJobWithRelations(jobId: string): Promise<JobWithRelations | null> {
    const row = await this.prisma.job.findUnique({ where: { id: jobId }, include: jobInclude });
    return row ? mapJob(row) : null;
  }

  async listJobs(filter: ListJobsFilter): Promise<{ items: JobWithRelations[]; total: number }> {
    const where: Prisma.JobWhereInput = {
      ...(filter.area ? { area: { equals: filter.area, mode: 'insensitive' } } : {}),
      ...(filter.categorySlug ? { category: { slug: filter.categorySlug } } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.customerId ? { customerId: filter.customerId } : {}),
      ...(filter.unlockedByTechnicianId
        ? { unlocks: { some: { technicianId: filter.unlockedByTechnicianId } } }
        : {}),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.job.findMany({
        where,
        include: jobInclude,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.job.count({ where }),
    ]);

    return { items: rows.map(mapJob), total };
  }

  async updateJobStatus(
    jobId: string,
    status: JobStatus,
    assignedTechnicianId?: string | null,
  ): Promise<JobWithRelations> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.job.findUnique({ where: { id: jobId } });
      if (!existing) throw new NotFoundError('Job not found.');

      const targetTechId = assignedTechnicianId !== undefined ? assignedTechnicianId : existing.assignedTechnicianId;
      const updated = await tx.job.update({
        where: { id: jobId },
        data: {
          status,
          ...(assignedTechnicianId !== undefined ? { assignedTechnicianId } : {}),
          ...(status === 'COMPLETED' && existing.status !== 'COMPLETED' ? { completedAt: new Date() } : {}),
        },
        include: jobInclude,
      });

      if (status === 'COMPLETED' && existing.status !== 'COMPLETED' && targetTechId) {
        await tx.technicianProfile.update({
          where: { id: targetTechId },
          data: { completedJobsCount: { increment: 1 } },
        });
      }

      return mapJob(updated);
    });
  }

  // ---- Atomic Transactions with Row-Level Locks ----
  async unlockJobAtomic(params: { jobId: string; technicianId: string }): Promise<UnlockJobResult> {
    return this.prisma.$transaction(async (tx) => {
      // 1. Serialize concurrent unlocks on this job with PostgreSQL row lock
      const lockedJobs = await tx.$queryRaw<
        Array<{
          id: string;
          title: string;
          status: JobStatus;
          unlockCost: number;
          maxUnlocks: number;
          contactPhone: string;
          exactAddress: string;
          customerId: string;
        }>
      >`
        SELECT id, title, status, "unlockCost", "maxUnlocks", "contactPhone", "exactAddress", "customerId"
        FROM "Job"
        WHERE id = ${params.jobId}
        FOR UPDATE
      `;

      const job = lockedJobs[0];
      if (!job) throw new NotFoundError('Job not found.');
      if (job.status !== 'OPEN') {
        throw new ConflictError('Only open jobs can be unlocked.', 'JOB_NOT_OPEN');
      }

      const tech = await tx.technicianProfile.findUnique({ where: { id: params.technicianId } });
      if (!tech) throw new NotFoundError('Technician profile not found.');
      if (tech.verificationStatus !== 'APPROVED') {
        throw new UnprocessableError(
          'Your NID verification must be approved before unlocking customer leads.',
          'TECHNICIAN_NOT_VERIFIED',
        );
      }

      const alreadyUnlocked = await tx.jobUnlock.findUnique({
        where: { jobId_technicianId: { jobId: params.jobId, technicianId: params.technicianId } },
      });
      if (alreadyUnlocked) {
        throw new ConflictError('You have already unlocked this job.', 'ALREADY_UNLOCKED');
      }

      const unlockCount = await tx.jobUnlock.count({ where: { jobId: params.jobId } });
      if (unlockCount >= job.maxUnlocks) {
        throw new ConflictError(
          `All ${job.maxUnlocks} technician slots for this job are already filled.`,
          'MAX_UNLOCKS_REACHED',
        );
      }

      // 2. Atomic conditional decrement (prevents negative balance even under concurrency)
      const wallet = await tx.wallet.findUnique({ where: { technicianId: params.technicianId } });
      if (!wallet) {
        throw new UnprocessableError('Wallet not initialized for technician.', 'INSUFFICIENT_CREDITS');
      }

      const updatedWallet = await tx.$queryRaw<Array<{ id: string; balance: number }>>`
        UPDATE "Wallet"
        SET balance = balance - ${job.unlockCost}, "updatedAt" = NOW()
        WHERE id = ${wallet.id} AND balance >= ${job.unlockCost}
        RETURNING id, balance
      `;

      const newWallet = updatedWallet[0];
      if (!newWallet) {
        throw new UnprocessableError(
          `Insufficient Lead Credits. Required: ${job.unlockCost} BDT, Available: ${wallet.balance} BDT.`,
          'INSUFFICIENT_CREDITS',
        );
      }

      const unlock = await tx.jobUnlock.create({
        data: { jobId: job.id, technicianId: tech.id, creditsSpent: job.unlockCost },
      });

      const transaction = await tx.creditTransaction.create({
        data: {
          walletId: newWallet.id,
          type: 'UNLOCK_DEDUCT',
          amount: job.unlockCost,
          balanceAfter: newWallet.balance,
          provider: 'MOCK',
          trxId: generateTrxId('UNLOCK'),
          status: 'SUCCESS',
          description: `Unlocked job: ${job.title.slice(0, 60)}`,
          referenceJobId: job.id,
        },
      });

      const customer = await tx.user.findUnique({
        where: { id: job.customerId },
        select: { name: true },
      });

      return {
        unlock,
        walletBalanceAfter: newWallet.balance,
        transaction,
        unmaskedContact: {
          contactPhone: job.contactPhone,
          exactAddress: job.exactAddress,
          customerName: customer?.name ?? 'Customer',
        },
        unlockCount: unlockCount + 1,
        maxUnlocks: job.maxUnlocks,
      };
    });
  }

  async topUpWalletAtomic(params: {
    technicianId: string;
    amount: number;
    provider: PaymentProviderType;
    trxId: string;
    idempotencyKey?: string | null;
    description: string;
  }): Promise<TopUpWalletResult> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.creditTransaction.findFirst({
        where: {
          OR: [
            { trxId: params.trxId },
            ...(params.idempotencyKey ? [{ idempotencyKey: params.idempotencyKey }] : []),
          ],
        },
      });
      if (existing) {
        const wallet = await tx.wallet.findUniqueOrThrow({ where: { id: existing.walletId } });
        return { wallet, transaction: existing, idempotentReplay: true };
      }

      const wallet = await tx.wallet.upsert({
        where: { technicianId: params.technicianId },
        update: { balance: { increment: params.amount } },
        create: { technicianId: params.technicianId, balance: params.amount },
      });

      const transaction = await tx.creditTransaction.create({
        data: {
          walletId: wallet.id,
          type: 'TOPUP',
          amount: params.amount,
          balanceAfter: wallet.balance,
          provider: params.provider,
          trxId: params.trxId,
          idempotencyKey: params.idempotencyKey ?? null,
          status: 'SUCCESS',
          description: params.description,
        },
      });

      return { wallet, transaction, idempotentReplay: false };
    });
  }

  async createReviewAtomic(params: {
    jobId: string;
    customerId: string;
    rating: number;
    comment: string;
  }): Promise<ReviewEntity> {
    return this.prisma.$transaction(async (tx) => {
      const job = await tx.job.findUnique({ where: { id: params.jobId }, include: { review: true } });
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
      if (job.review) {
        throw new ConflictError('A review has already been submitted for this job.');
      }

      const review = await tx.review.create({
        data: {
          jobId: params.jobId,
          customerId: params.customerId,
          technicianId: job.assignedTechnicianId,
          rating: params.rating,
          comment: params.comment,
        },
      });

      const agg = await tx.review.aggregate({
        where: { technicianId: job.assignedTechnicianId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.technicianProfile.update({
        where: { id: job.assignedTechnicianId },
        data: {
          ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10,
          reviewCount: agg._count.rating,
        },
      });

      return review;
    });
  }

  // ---- Wallet & Ledger ----
  async getWalletByTechnicianId(technicianId: string): Promise<WalletEntity | null> {
    return this.prisma.wallet.findUnique({ where: { technicianId } });
  }

  async listWalletTransactions(walletId: string, page: number, limit: number) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.creditTransaction.findMany({
        where: { walletId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.creditTransaction.count({ where: { walletId } }),
    ]);
    return { items, total };
  }

  async listAllTransactions(page: number, limit: number) {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.creditTransaction.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          wallet: {
            include: {
              technician: { include: { user: { select: { name: true, phone: true } } } },
            },
          },
        },
      }),
      this.prisma.creditTransaction.count(),
    ]);

    return {
      items: rows.map(({ wallet, ...tx }) => ({
        ...tx,
        technicianName: wallet.technician.user.name,
        technicianPhone: wallet.technician.user.phone,
      })),
      total,
    };
  }

  // ---- Admin Stats ----
  async getAdminStats(): Promise<AdminStatsDTO> {
    const [
      totalUsers,
      totalCustomers,
      totalTechnicians,
      verifiedTechnicians,
      pendingVerifications,
      totalJobs,
      openJobs,
      completedJobs,
      totalUnlocks,
      topupSum,
      spentSum,
    ] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: 'CUSTOMER' } }),
      this.prisma.technicianProfile.count(),
      this.prisma.technicianProfile.count({ where: { verificationStatus: 'APPROVED' } }),
      this.prisma.technicianProfile.count({ where: { verificationStatus: 'PENDING' } }),
      this.prisma.job.count(),
      this.prisma.job.count({ where: { status: 'OPEN' } }),
      this.prisma.job.count({ where: { status: 'COMPLETED' } }),
      this.prisma.jobUnlock.count(),
      this.prisma.creditTransaction.aggregate({
        where: { type: 'TOPUP', status: 'SUCCESS' },
        _sum: { amount: true },
      }),
      this.prisma.creditTransaction.aggregate({
        where: { type: 'UNLOCK_DEDUCT', status: 'SUCCESS' },
        _sum: { amount: true },
      }),
    ]);

    return {
      totalUsers,
      totalCustomers,
      totalTechnicians,
      verifiedTechnicians,
      pendingVerifications,
      totalJobs,
      openJobs,
      completedJobs,
      totalUnlocks,
      totalCreditsSold: topupSum._sum.amount ?? 0,
      totalCreditsSpent: spentSum._sum.amount ?? 0,
    };
  }
}
