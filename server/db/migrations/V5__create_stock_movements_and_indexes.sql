-- ============================================================================
-- V5: Stock Movements Audit Trail & Performance Indexes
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

-- Indexes for fast POS search, reports, and audit lookups
CREATE INDEX IF NOT EXISTS idx_parts_sku ON public.parts(sku);
CREATE INDEX IF NOT EXISTS idx_parts_oem ON public.parts(oem_number);
CREATE INDEX IF NOT EXISTS idx_parts_category ON public.parts(category_id);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_customer ON public.sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_status ON public.sales(status);
CREATE INDEX IF NOT EXISTS idx_po_created_at ON public.purchase_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_part ON public.stock_movements(part_id);
CREATE INDEX IF NOT EXISTS idx_customers_code ON public.customers(code);
