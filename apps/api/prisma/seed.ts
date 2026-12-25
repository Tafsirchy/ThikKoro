import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { buildSeedDataset } from '../src/shared/seed-data.js';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const data = buildSeedDataset();
  console.log('Seeding ThikKoro PostgreSQL database...');

  for (const cat of data.categories) {
    await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: { nameEn: cat.nameEn, nameBn: cat.nameBn, icon: cat.icon, unlockCost: cat.unlockCost, maxUnlocks: cat.maxUnlocks, sortOrder: cat.sortOrder },
      create: cat,
    });
  }

  for (const user of data.users) {
    await prisma.user.upsert({
      where: { phone: user.phone },
      update: { name: user.name, role: user.role, area: user.area, isVerified: user.isVerified },
      create: user,
    });
  }

  for (const profile of data.technicianProfiles) {
    await prisma.technicianProfile.upsert({
      where: { userId: profile.userId },
      update: {
        bio: profile.bio,
        experienceYears: profile.experienceYears,
        skills: profile.skills,
        serviceAreas: profile.serviceAreas,
        verificationStatus: profile.verificationStatus,
        ratingAvg: profile.ratingAvg,
        reviewCount: profile.reviewCount,
        completedJobsCount: profile.completedJobsCount,
      },
      create: profile,
    });
  }

  for (const service of data.technicianServices) {
    await prisma.technicianService.upsert({
      where: { id: service.id },
      update: {},
      create: service,
    });
  }

  for (const job of data.jobs) {
    await prisma.job.upsert({
      where: { id: job.id },
      update: {},
      create: job,
    });
  }

  for (const wallet of data.wallets) {
    await prisma.wallet.upsert({
      where: { technicianId: wallet.technicianId },
      update: {},
      create: wallet,
    });
  }

  for (const unlock of data.jobUnlocks) {
    await prisma.jobUnlock.upsert({
      where: { jobId_technicianId: { jobId: unlock.jobId, technicianId: unlock.technicianId } },
      update: {},
      create: unlock,
    });
  }

  for (const tx of data.creditTransactions) {
    await prisma.creditTransaction.upsert({
      where: { trxId: tx.trxId },
      update: {},
      create: tx,
    });
  }

  for (const review of data.reviews) {
    await prisma.review.upsert({
      where: { jobId: review.jobId },
      update: {},
      create: review,
    });
  }

  console.log(
    `Seed complete: ${data.categories.length} categories, ${data.users.length} users, ${data.technicianProfiles.length} technicians, ${data.jobs.length} jobs.`,
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
