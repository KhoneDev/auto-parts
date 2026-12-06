-- ============================================================================
-- V3: Suppliers & Purchase Orders (PO)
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
