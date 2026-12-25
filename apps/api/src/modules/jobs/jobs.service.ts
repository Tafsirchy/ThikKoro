import type { AuthPayload, JobStatus, JobViewDTO } from '../../domain/types.js';
import { getStorageProvider } from '../../providers/storage/storage.factory.js';
import { getStore } from '../../repositories/index.js';
import type { JobWithRelations } from '../../repositories/interfaces.js';
import { ForbiddenError, NotFoundError, UnprocessableError } from '../../shared/errors.js';
import { maskAddress, maskPhoneNumber } from '../../shared/security.js';

function presentJob(hydrated: JobWithRelations, viewer?: AuthPayload): JobViewDTO {
  const { job, customer, category, unlocks, review } = hydrated;
  const isOwner = viewer?.userId === job.customerId;
  const isAdmin = viewer?.role === 'ADMIN';
  const myUnlock = viewer?.technicianProfileId
    ? unlocks.find((u) => u.technician.id === viewer.technicianProfileId)
    : undefined;
  const isUnlockedByMe = Boolean(myUnlock);
  const canViewContact = isOwner || isAdmin || isUnlockedByMe;

  const dto: JobViewDTO = {
    id: job.id,
    customerId: job.customerId,
    customerName: customer.name,
    categoryId: category.id,
    categorySlug: category.slug,
    categoryNameEn: category.nameEn,
    categoryNameBn: category.nameBn,
    assignedTechnicianId: job.assignedTechnicianId,
    title: job.title,
    description: job.description,
    area: job.area,
    exactAddress: canViewContact ? job.exactAddress : maskAddress(job.area),
    contactPhone: canViewContact ? job.contactPhone : maskPhoneNumber(job.contactPhone),
    preferredTime: job.preferredTime,
    mediaUrls: job.mediaUrls,
    voiceNoteUrl: job.voiceNoteUrl,
    voiceDurationSec: job.voiceDurationSec,
    unlockCost: job.unlockCost,
    maxUnlocks: job.maxUnlocks,
    unlockCount: unlocks.length,
    slotsRemaining: Math.max(0, job.maxUnlocks - unlocks.length),
    isContactMasked: !canViewContact,
    isUnlockedByMe,
    status: job.status,
    hasReview: Boolean(review),
    review: review
      ? {
          id: review.id,
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt.toISOString(),
        }
      : null,
    completedAt: job.completedAt ? job.completedAt.toISOString() : null,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };

  // Only the customer who posted the job or an admin can see the list of unlocked technicians
  if (isOwner || isAdmin) {
    dto.unlockedTechnicians = unlocks.map((u) => ({
      technicianId: u.technician.id,
      name: u.user.name,
      avatarUrl: u.technician.selfieUrl,
      phone: u.user.phone,
      area: u.user.area,
      verificationStatus: u.technician.verificationStatus,
      ratingAvg: u.technician.ratingAvg,
      reviewCount: u.technician.reviewCount,
      unlockedAt: u.unlock.unlockedAt.toISOString(),
    }));
  }

  return dto;
}

export const jobsService = {
  async createJob(
    viewer: AuthPayload,
    input: {
      categorySlug: string;
      title: string;
      description: string;
      area: string;
      exactAddress: string;
      contactPhone: string;
      preferredTime?: string;
      voiceDurationSec?: number;
    },
    files?: { photos?: Express.Multer.File[]; voiceNote?: Express.Multer.File[] },
  ) {
    const store = getStore();
    const category = await store.findCategoryBySlug(input.categorySlug);
    if (!category || !category.isActive) {
      throw new NotFoundError('Selected service category was not found.');
    }

    const storage = getStorageProvider();
    const mediaUrls: string[] = [];
    if (files?.photos?.length) {
      for (const file of files.photos) {
        const url = await storage.uploadFile(file, 'jobs');
        mediaUrls.push(url);
      }
    }

    let voiceNoteUrl: string | null = null;
    if (files?.voiceNote?.[0]) {
      voiceNoteUrl = await storage.uploadFile(files.voiceNote[0], 'voice-notes');
    }

    // Server snapshots unlockCost and maxUnlocks from ServiceCategory (never trusted from client)
    const created = await store.createJob({
      customerId: viewer.userId,
      categoryId: category.id,
      title: input.title,
      description: input.description,
      area: input.area,
      exactAddress: input.exactAddress,
      contactPhone: input.contactPhone,
      preferredTime: input.preferredTime ?? null,
      mediaUrls,
      voiceNoteUrl,
      voiceDurationSec: input.voiceDurationSec ?? null,
      unlockCost: category.unlockCost,
      maxUnlocks: category.maxUnlocks,
    });

    return presentJob(created, viewer);
  },

  async listJobs(
    query: {
      area?: string;
      category?: string;
      status?: JobStatus;
      mine?: string;
      unlockedOnly?: string;
      page: number;
      limit: number;
    },
    viewer?: AuthPayload,
  ) {
    const store = getStore();
    const isMine = query.mine === 'true';
    const isUnlockedOnly = query.unlockedOnly === 'true';

    let customerId: string | undefined;
    let unlockedByTechnicianId: string | undefined;
    let status = query.status;

    if (isMine && viewer) {
      customerId = viewer.userId;
    } else if (isUnlockedOnly && viewer?.technicianProfileId) {
      unlockedByTechnicianId = viewer.technicianProfileId;
    } else if (!status && (!viewer || viewer.role !== 'ADMIN')) {
      status = 'OPEN';
    }

    const result = await store.listJobs({
      area: query.area,
      categorySlug: query.category,
      status,
      customerId,
      unlockedByTechnicianId,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: result.items.map((item) => presentJob(item, viewer)),
      total: result.total,
      page: query.page,
      limit: query.limit,
    };
  },

  async getJobById(jobId: string, viewer?: AuthPayload) {
    const store = getStore();
    const found = await store.findJobWithRelations(jobId);
    if (!found) throw new NotFoundError('Job not found.');
    return presentJob(found, viewer);
  },

  async unlockJob(jobId: string, viewer: AuthPayload) {
    if (!viewer.technicianProfileId) {
      throw new ForbiddenError('Only technicians can unlock customer leads.');
    }

    const store = getStore();
    const result = await store.unlockJobAtomic({
      jobId,
      technicianId: viewer.technicianProfileId,
    });

    const refreshed = await store.findJobWithRelations(jobId);
    return {
      job: refreshed ? presentJob(refreshed, viewer) : null,
      unmaskedContact: result.unmaskedContact,
      creditsSpent: result.unlock.creditsSpent,
      walletBalanceAfter: result.walletBalanceAfter,
      unlockCount: result.unlockCount,
      maxUnlocks: result.maxUnlocks,
      transactionId: result.transaction.trxId,
    };
  },

  async updateJobStatus(
    jobId: string,
    viewer: AuthPayload,
    input: { status: 'ASSIGNED' | 'COMPLETED' | 'CANCELLED'; assignedTechnicianId?: string },
  ) {
    const store = getStore();
    const existing = await store.findJobWithRelations(jobId);
    if (!existing) throw new NotFoundError('Job not found.');

    const isOwner = existing.job.customerId === viewer.userId;
    const isAdmin = viewer.role === 'ADMIN';
    if (!isOwner && !isAdmin) {
      throw new ForbiddenError('Only the customer who posted this job can update its status.');
    }

    if (existing.job.status === 'COMPLETED' || existing.job.status === 'CANCELLED') {
      throw new UnprocessableError(`Job is already ${existing.job.status} and cannot be modified.`);
    }

    if (input.assignedTechnicianId) {
      const unlocked = existing.unlocks.some((u) => u.technician.id === input.assignedTechnicianId);
      if (!unlocked) {
        throw new UnprocessableError('Assigned technician must have unlocked this job first.');
      }
    }

    if (input.status === 'ASSIGNED' && !input.assignedTechnicianId) {
      throw new UnprocessableError('Please select a technician to assign this job.');
    }

    const updated = await store.updateJobStatus(
      jobId,
      input.status,
      input.assignedTechnicianId ?? existing.job.assignedTechnicianId,
    );
    return presentJob(updated, viewer);
  },
};
