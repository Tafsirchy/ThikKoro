import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import test, { describe } from 'node:test';
import { createApp } from '../src/app.js';
import { setStoreForTests } from '../src/repositories/index.js';
import { MemoryDataStore } from '../src/repositories/memory.store.js';

async function withFreshStoreAndServer(fn: (ctx: { baseUrl: string; store: MemoryDataStore }) => Promise<void>) {
  const store = new MemoryDataStore({ persistFile: null, autoSeed: true });
  await store.init();
  setStoreForTests(store);

  const app = createApp();
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await fn({ baseUrl, store });
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

async function apiJson<T = Record<string, unknown>>(
  baseUrl: string,
  path: string,
  options: RequestInit = {},
): Promise<{ status: number; body: { success: boolean; data?: T; error?: { code: string; message: string }; meta?: Record<string, unknown> } }> {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  const body = (await res.json()) as { success: boolean; data?: T; error?: { code: string; message: string }; meta?: Record<string, unknown> };
  return { status: res.status, body };
}

describe('ThikKoro API Core Invariants', () => {
  test('Health check & bootstrap return demo provider status and categories', async () => {
    await withFreshStoreAndServer(async ({ baseUrl }) => {
      const health = await fetch(`${baseUrl}/health`);
      assert.equal(health.status, 200);
      const hJson = (await health.json()) as { status: string; mode: string };
      assert.equal(hJson.status, 'ok');
      assert.equal(hJson.mode, 'demo');

      const boot = await apiJson<{ categories: unknown[]; areas: unknown[]; providers: { db: string } }>(
        baseUrl,
        '/api/meta/bootstrap',
      );
      assert.equal(boot.status, 200);
      assert.equal(boot.body.data?.providers.db, 'memory');
      assert.ok((boot.body.data?.categories.length ?? 0) >= 8);
      assert.ok((boot.body.data?.areas.length ?? 0) >= 10);
    });
  });

  test('Public & un-unlocked job feed strictly masks contactPhone and exactAddress', async () => {
    await withFreshStoreAndServer(async ({ baseUrl }) => {
      const publicJobs = await apiJson<Array<{ id: string; contactPhone: string; exactAddress: string; isContactMasked: boolean }>>(
        baseUrl,
        '/api/jobs',
      );
      assert.equal(publicJobs.status, 200);
      const job1 = publicJobs.body.data?.find((j) => j.id === 'job_1');
      assert.ok(job1);
      assert.equal(job1.isContactMasked, true);
      assert.equal(job1.contactPhone, '017XX-XXXXXX');
      assert.ok(!job1.exactAddress.includes('House 14'));
    });
  });

  test('Concurrent 4-way unlock on maxUnlocks=3 allows strictly 3 unlocks and blocks the 4th', async () => {
    await withFreshStoreAndServer(async ({ baseUrl, store }) => {
      // Approve tech_5 and top up its wallet so all 4 techs compete for job_2 (0 unlocks yet)
      await store.reviewTechnicianVerification('tech_5', 'APPROVED');
      await store.topUpWalletAtomic({
        technicianId: 'tech_5',
        amount: 200,
        provider: 'MOCK',
        trxId: 'TEST-TOPUP-TECH5',
        description: 'Test credit',
      });

      const techIds = ['tech_1', 'tech_2', 'tech_3', 'tech_5'];
      const results = await Promise.allSettled(
        techIds.map((technicianId) => store.unlockJobAtomic({ jobId: 'job_2', technicianId })),
      );

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');
      assert.equal(fulfilled.length, 3, 'Exactly 3 technicians must succeed');
      assert.equal(rejected.length, 1, 'The 4th concurrent technician must be rejected');

      const err = (rejected[0] as PromiseRejectedResult).reason as { code?: string };
      assert.equal(err.code, 'MAX_UNLOCKS_REACHED');

      // Double-check DB state via HTTP
      const job = await store.findJobWithRelations('job_2');
      assert.equal(job?.unlocks.length, 3);
      assert.ok(baseUrl.startsWith('http://'));
    });
  });

  test('Duplicate unlock & insufficient credits & unverified tech are properly blocked', async () => {
    await withFreshStoreAndServer(async ({ store }) => {
      // tech_4 already unlocked job_1 in seed data
      await assert.rejects(
        () => store.unlockJobAtomic({ jobId: 'job_1', technicianId: 'tech_4' }),
        (err: { code?: string }) => err.code === 'ALREADY_UNLOCKED',
      );

      // tech_5 is PENDING verification
      await assert.rejects(
        () => store.unlockJobAtomic({ jobId: 'job_2', technicianId: 'tech_5' }),
        (err: { code?: string }) => err.code === 'TECHNICIAN_NOT_VERIFIED',
      );

      // Approve tech_5 but balance is 0
      await store.reviewTechnicianVerification('tech_5', 'APPROVED');
      await assert.rejects(
        () => store.unlockJobAtomic({ jobId: 'job_2', technicianId: 'tech_5' }),
        (err: { code?: string }) => err.code === 'INSUFFICIENT_CREDITS',
      );

      const wallet = await store.getWalletByTechnicianId('tech_5');
      assert.equal(wallet?.balance, 0);
    });
  });

  test('Wallet top-up is idempotent on repeated idempotencyKey', async () => {
    await withFreshStoreAndServer(async ({ baseUrl }) => {
      const login = await apiJson<{ token: string }>(baseUrl, '/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: 'TECHNICIAN', userId: 'usr_tech_1' }),
      });
      const token = login.body.data!.token;

      const first = await apiJson<{ balance: number; idempotentReplay: boolean }>(baseUrl, '/api/wallet/topup', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: 100, idempotencyKey: 'idem-key-001' }),
      });
      const second = await apiJson<{ balance: number; idempotentReplay: boolean }>(baseUrl, '/api/wallet/topup', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: 100, idempotencyKey: 'idem-key-001' }),
      });

      assert.equal(first.status, 200);
      assert.equal(second.status, 200);
      assert.equal(first.body.data?.idempotentReplay, false);
      assert.equal(second.body.data?.idempotentReplay, true);
      assert.equal(first.body.data?.balance, second.body.data?.balance);
    });
  });

  test('Full E2E: Customer posts job -> Tech unlocks -> Unmasked contact -> Assign -> Complete -> Review', async () => {
    await withFreshStoreAndServer(async ({ baseUrl }) => {
      const custLogin = await apiJson<{ token: string }>(baseUrl, '/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: 'CUSTOMER', userId: 'usr_cust_1' }),
      });
      const techLogin = await apiJson<{ token: string }>(baseUrl, '/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: 'TECHNICIAN', userId: 'usr_tech_1' }),
      });
      const custToken = custLogin.body.data!.token;
      const techToken = techLogin.body.data!.token;

      // 1. Customer posts a job
      const created = await apiJson<{ id: string; unlockCost: number }>(baseUrl, '/api/jobs', {
        method: 'POST',
        headers: { Authorization: `Bearer ${custToken}` },
        body: JSON.stringify({
          categorySlug: 'ac-repair',
          title: 'Office AC compressor not starting',
          description: 'Need urgent diagnosis for a 2 ton split AC unit.',
          area: 'Uttara',
          exactAddress: 'House 99, Road 5, Sector 7, Uttara',
          contactPhone: '01799998888',
        }),
      });
      assert.equal(created.status, 201);
      const jobId = created.body.data!.id;
      assert.equal(created.body.data!.unlockCost, 40);

      // 2. Tech unlocks job
      const unlocked = await apiJson<{ unmaskedContact: { contactPhone: string; exactAddress: string }; creditsSpent: number }>(
        baseUrl,
        `/api/jobs/${jobId}/unlock`,
        { method: 'POST', headers: { Authorization: `Bearer ${techToken}` } },
      );
      assert.equal(unlocked.status, 200);
      assert.equal(unlocked.body.data?.creditsSpent, 40);
      assert.equal(unlocked.body.data?.unmaskedContact.contactPhone, '01799998888');
      assert.equal(unlocked.body.data?.unmaskedContact.exactAddress, 'House 99, Road 5, Sector 7, Uttara');

      // 3. Tech sees unmasked job on GET /api/jobs/:id
      const fetched = await apiJson<{ isContactMasked: boolean; contactPhone: string }>(baseUrl, `/api/jobs/${jobId}`, {
        headers: { Authorization: `Bearer ${techToken}` },
      });
      assert.equal(fetched.body.data?.isContactMasked, false);
      assert.equal(fetched.body.data?.contactPhone, '01799998888');

      // 4. Customer assigns tech_1 and completes job
      const assigned = await apiJson<{ status: string }>(baseUrl, `/api/jobs/${jobId}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${custToken}` },
        body: JSON.stringify({ status: 'ASSIGNED', assignedTechnicianId: 'tech_1' }),
      });
      assert.equal(assigned.status, 200);
      assert.equal(assigned.body.data?.status, 'ASSIGNED');

      const completed = await apiJson<{ status: string }>(baseUrl, `/api/jobs/${jobId}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${custToken}` },
        body: JSON.stringify({ status: 'COMPLETED' }),
      });
      assert.equal(completed.status, 200);
      assert.equal(completed.body.data?.status, 'COMPLETED');

      // 5. Customer leaves a review
      const reviewed = await apiJson<{ rating: number }>(baseUrl, '/api/reviews', {
        method: 'POST',
        headers: { Authorization: `Bearer ${custToken}` },
        body: JSON.stringify({ jobId, rating: 5, comment: 'Excellent fast AC repair!' }),
      });
      assert.equal(reviewed.status, 201);
      assert.equal(reviewed.body.data?.rating, 5);
    });
  });

  test('Admin routes enforce RBAC and approve pending technicians', async () => {
    await withFreshStoreAndServer(async ({ baseUrl }) => {
      const custLogin = await apiJson<{ token: string }>(baseUrl, '/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: 'CUSTOMER' }),
      });
      const denied = await apiJson(baseUrl, '/api/admin/stats', {
        headers: { Authorization: `Bearer ${custLogin.body.data!.token}` },
      });
      assert.equal(denied.status, 403);

      const adminLogin = await apiJson<{ token: string }>(baseUrl, '/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: 'ADMIN' }),
      });
      const adminToken = adminLogin.body.data!.token;

      const stats = await apiJson<{ pendingVerifications: number }>(baseUrl, '/api/admin/stats', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(stats.status, 200);
      assert.equal(stats.body.data?.pendingVerifications, 1);

      const approved = await apiJson<{ verificationStatus: string }>(baseUrl, '/api/admin/technicians/tech_5/verify', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ status: 'APPROVED' }),
      });
      assert.equal(approved.status, 200);
      assert.equal(approved.body.data?.verificationStatus, 'APPROVED');
    });
  });
});
