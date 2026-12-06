-- ============================================================================
-- Auto Parts Inventory & POS System — Supabase (PostgreSQL) Database Schema
-- ລັນໄຟລ໌ນີ້ 1 ຄັ້ງໃນ Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 0. State Sync Table (ໃຊ້ກັບ Nuxt Server API ປັດຈຸບັນ)
CREATE TABLE IF NOT EXISTS public.app_state (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 1. ພະນັກງານ & ສິດທິ (Users & RBAC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'cashier', 'stock')) DEFAULT 'cashier',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. ຂໍ້ມູນພື້ນຖານ (Master Data: Categories, Units, Brands, Vehicles)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.units (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS public.brands (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.vehicles (
  id BIGSERIAL PRIMARY KEY,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year_from INT NOT NULL DEFAULT 2015,
  year_to INT NOT NULL DEFAULT 2026,
  engine TEXT NOT NULL DEFAULT ''
);

-- ============================================================================
-- 3. ຄັງອາໄຫຼ່ & ປະຫວັດລາຄາ (Parts, Vehicle Compatibility, Price History)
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

-- ============================================================================
-- 4. ຜູ້ສະໜອງ & ການຊື້ເຂົ້າຮ້ານ (Suppliers & Purchase Orders)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.suppliers (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  contact_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id BIGSERIAL PRIMARY KEY,
  po_number TEXT NOT NULL UNIQUE,
  supplier_invoice_no TEXT NOT NULL DEFAULT '',
  supplier_id BIGINT NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  user_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
  subtotal NUMERIC(14, 2) NOT NULL DEFAULT 0,
  shipping_cost NUMERIC(14, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'transfer', 'credit')) DEFAULT 'cash',
  currency TEXT NOT NULL CHECK (currency IN ('LAK', 'THB')) DEFAULT 'LAK',
  payment_status TEXT NOT NULL CHECK (payment_status IN ('unpaid', 'partial', 'paid')) DEFAULT 'paid',
  status TEXT NOT NULL CHECK (status IN ('draft', 'ordered', 'received', 'cancelled')) DEFAULT 'ordered',
  note TEXT NOT NULL DEFAULT '',
  ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  received_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id BIGSERIAL PRIMARY KEY,
  purchase_order_id BIGINT NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  part_id BIGINT NOT NULL REFERENCES public.parts(id) ON DELETE RESTRICT,
  qty INT NOT NULL CHECK (qty > 0),
  unit_cost NUMERIC(14, 2) NOT NULL DEFAULT 0,
  retail_price NUMERIC(14, 2),
  wholesale_price NUMERIC(14, 2),
  subtotal NUMERIC(14, 2) NOT NULL DEFAULT 0
);

-- ============================================================================
-- 5. ລູກຄ້າ & ການຂາຍໜ້າຮ້ານ POS (Customers, Sales, Sale Items)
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

-- ============================================================================
-- 6. ປະຫວັດການເຄື່ອນໄຫວສະຕັອກ (Stock Movements Audit Trail)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id BIGSERIAL PRIMARY KEY,
  part_id BIGINT NOT NULL REFERENCES public.parts(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('in', 'out', 'adjust', 'return')),
  qty_change INT NOT NULL,
  qty_before INT NOT NULL,
  qty_after INT NOT NULL,
  reference_type TEXT NOT NULL DEFAULT '',
  reference_id BIGINT,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 7. Indexes ເພື່ອຄົ້ນຫາ ແລະ ອອກລາຍງານໄວ
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_parts_sku ON public.parts(sku);
CREATE INDEX IF NOT EXISTS idx_parts_oem ON public.parts(oem_number);
CREATE INDEX IF NOT EXISTS idx_parts_category ON public.parts(category_id);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_customer ON public.sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_status ON public.sales(status);
CREATE INDEX IF NOT EXISTS idx_po_created_at ON public.purchase_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_part ON public.stock_movements(part_id);
CREATE INDEX IF NOT EXISTS idx_customers_code ON public.customers(code);

-- ============================================================================
-- 8. ປິດ RLS ຊົ່ວຄາວເພື່ອໃຫ້ Nuxt Server API ເຊື່ອມຕໍ່ໄດ້ທັນທີ
-- ============================================================================
ALTER TABLE public.app_state DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.units DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.parts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.part_vehicles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_histories DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements DISABLE ROW LEVEL SECURITY;
