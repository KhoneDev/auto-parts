-- ============================================================================
-- V4: Customers (4-digit code + 1% Loyalty Points) & POS Sales
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.customers (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL CHECK (type IN ('retail', 'garage')) DEFAULT 'retail',
  credit_limit NUMERIC(14, 2) NOT NULL DEFAULT 0,
  credit_balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
  loyalty_points INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sales (
  id BIGSERIAL PRIMARY KEY,
  invoice_no TEXT NOT NULL UNIQUE,
  customer_id BIGINT REFERENCES public.customers(id) ON DELETE SET NULL,
  user_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
  subtotal NUMERIC(14, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_lak NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_thb NUMERIC(14, 2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'transfer', 'credit')) DEFAULT 'cash',
  currency TEXT NOT NULL CHECK (currency IN ('LAK', 'THB', 'MIXED')) DEFAULT 'LAK',
  status TEXT NOT NULL CHECK (status IN ('paid', 'partial', 'unpaid', 'cancelled')) DEFAULT 'paid',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sale_items (
  id BIGSERIAL PRIMARY KEY,
  sale_id BIGINT NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  part_id BIGINT NOT NULL REFERENCES public.parts(id) ON DELETE RESTRICT,
  qty INT NOT NULL CHECK (qty > 0),
  currency TEXT NOT NULL CHECK (currency IN ('LAK', 'THB')) DEFAULT 'LAK',
  unit_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  cost_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  subtotal NUMERIC(14, 2) NOT NULL DEFAULT 0
);
