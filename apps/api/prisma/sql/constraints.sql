-- =============================================================================
-- ThikKoro PostgreSQL Integrity Constraints
-- Append or run after initial Prisma migration to enforce invariants at DB level
-- =============================================================================

ALTER TABLE "Wallet"
  ADD CONSTRAINT "wallet_balance_non_negative"
  CHECK ("balance" >= 0);

ALTER TABLE "CreditTransaction"
  ADD CONSTRAINT "credit_transaction_amount_positive"
  CHECK ("amount" > 0);

ALTER TABLE "Job"
  ADD CONSTRAINT "job_unlock_cost_non_negative"
  CHECK ("unlockCost" >= 0),
  ADD CONSTRAINT "job_max_unlocks_positive"
  CHECK ("maxUnlocks" >= 1 AND "maxUnlocks" <= 10);

ALTER TABLE "ServiceCategory"
  ADD CONSTRAINT "category_unlock_cost_non_negative"
  CHECK ("unlockCost" >= 0),
  ADD CONSTRAINT "category_max_unlocks_positive"
  CHECK ("maxUnlocks" >= 1 AND "maxUnlocks" <= 10);

ALTER TABLE "Review"
  ADD CONSTRAINT "review_rating_range"
  CHECK ("rating" >= 1 AND "rating" <= 5);

ALTER TABLE "TechnicianService"
  ADD CONSTRAINT "service_base_visit_fee_non_negative"
  CHECK ("baseVisitFee" >= 0);
