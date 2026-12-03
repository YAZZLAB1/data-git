-- Debt details for liability accounts. Purely additive: every new column is
-- optional and no existing row or value is changed.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS interest_rate numeric(7,4)
  CHECK (interest_rate IS NULL OR (interest_rate >= 0 AND interest_rate <= 100));    -- APR, percent
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS minimum_payment numeric(14,2)
  CHECK (minimum_payment IS NULL OR minimum_payment >= 0);                          -- per month, account currency
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS payment_due_day smallint
  CHECK (payment_due_day IS NULL OR payment_due_day BETWEEN 1 AND 31);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS credit_limit numeric(14,2)
  CHECK (credit_limit IS NULL OR credit_limit >= 0);                                -- credit cards
