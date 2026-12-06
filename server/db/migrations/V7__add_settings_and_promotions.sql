-- ============================================================================
-- V7: Shop Settings (VAT & Discount Control) & Promotions
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.shop_settings (
  id INT PRIMARY KEY DEFAULT 1,
  vat_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 10,
  discount_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  max_discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 20,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.shop_settings (id, vat_enabled, vat_rate, discount_enabled, max_discount_pct)
VALUES (1, FALSE, 10, TRUE, 20)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.promotions (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('percent', 'fixed')) DEFAULT 'percent',
  value NUMERIC(14, 2) NOT NULL DEFAULT 0,
  min_order_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS promotion_id BIGINT REFERENCES public.promotions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS promotion_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS promotion_discount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vat_amount NUMERIC(14, 2) NOT NULL DEFAULT 0;

ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
