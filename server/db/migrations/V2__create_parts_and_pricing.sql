-- ============================================================================
-- V2: Auto Parts Inventory, Vehicle Compatibility & Price History
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.parts (
  id BIGSERIAL PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  oem_number TEXT NOT NULL DEFAULT '',
  barcode TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  category_id BIGINT REFERENCES public.categories(id) ON DELETE SET NULL,
  brand_id BIGINT REFERENCES public.brands(id) ON DELETE SET NULL,
  unit TEXT NOT NULL DEFAULT 'ອັນ',
  rack_location TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL CHECK (currency IN ('LAK', 'THB')) DEFAULT 'LAK',
  cost_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  retail_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  wholesale_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  stock_qty INT NOT NULL DEFAULT 0,
  min_stock INT NOT NULL DEFAULT 5,
  image_url TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.part_vehicles (
  part_id BIGINT NOT NULL REFERENCES public.parts(id) ON DELETE CASCADE,
  vehicle_id BIGINT NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  PRIMARY KEY (part_id, vehicle_id)
);

CREATE TABLE IF NOT EXISTS public.price_histories (
  id BIGSERIAL PRIMARY KEY,
  part_id BIGINT NOT NULL REFERENCES public.parts(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
  old_cost_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  new_cost_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  old_retail_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  new_retail_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  old_wholesale_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  new_wholesale_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
