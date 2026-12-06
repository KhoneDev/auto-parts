import type { UserRole } from '../utils/auth'

export interface StoredUser {
  id: number
  name: string
  username: string
  password_hash: string
  role: UserRole
  is_active: boolean
  created_at: string
}

export interface StoredCategory {
  id: number
  name: string
  description: string
}

export interface StoredUnit {
  id: number
  name: string
}

export interface StoredBrand {
  id: number
  name: string
  country: string
}

export interface StoredVehicle {
  id: number
  make: string
  model: string
  year_from: number
  year_to: number
  engine: string
}

export interface StoredPart {
  id: number
  sku: string
  oem_number: string
  barcode: string
  name: string
  category_id: number | null
  brand_id: number | null
  unit: string
  rack_location: string
  currency: 'LAK' | 'THB'
  cost_price: number
  retail_price: number
  wholesale_price: number
  stock_qty: number
  min_stock: number
  image_url: string
  is_active: boolean
  vehicle_ids: number[]
  updated_at: string
}

export interface StoredPriceHistory {
  id: number
  part_id: number
  user_id: number
  old_cost_price: number
  new_cost_price: number
  old_retail_price: number
  new_retail_price: number
  old_wholesale_price: number
  new_wholesale_price: number
  reason: string
  created_at: string
}

export interface StoredSupplier {
  id: number
  name: string
  contact_name: string
  phone: string
  address: string
}

export interface StoredPurchaseItem {
  id: number
  purchase_order_id: number
  part_id: number
  qty: number
  unit_cost: number
  retail_price?: number
  wholesale_price?: number
  subtotal: number
}

export interface StoredPurchaseOrder {
  id: number
  po_number: string
  supplier_invoice_no: string
  supplier_id: number
  user_id: number
  subtotal: number
  shipping_cost: number
  discount: number
  total_amount: number
  payment_method: 'cash' | 'transfer' | 'credit'
  currency: 'LAK' | 'THB'
  payment_status: 'unpaid' | 'partial' | 'paid'
  status: 'draft' | 'ordered' | 'received' | 'cancelled'
  note: string
  items: StoredPurchaseItem[]
  ordered_at: string
  received_at: string | null
  created_at: string
}

export interface StoredCustomer {
  id: number
  code: string
  name: string
  phone: string
  address: string
  type: 'retail' | 'garage'
  credit_limit: number
  credit_balance: number
  loyalty_points: number
}

export interface StoredSaleItem {
  id: number
  sale_id: number
  part_id: number
  qty: number
  currency: 'LAK' | 'THB'
  unit_price: number
  cost_price: number
  discount: number
  subtotal: number
}

export interface StoredShopSettings {
  vat_enabled: boolean
  vat_rate: number
  discount_enabled: boolean
  max_discount_pct: number
  updated_at: string
}

export interface StoredPromotion {
  id: number
  code: string
  name: string
  type: 'percent' | 'fixed'
  value: number
  min_order_amount: number
  start_date: string
  end_date: string
  is_active: boolean
  created_at: string
}

export interface StoredSale {
  id: number
  invoice_no: string
  customer_id: number | null
  user_id: number
  subtotal: number
  discount: number
  promotion_id?: number | null
  promotion_name?: string
  promotion_discount?: number
  vat_rate?: number
  vat_amount?: number
  total_amount: number
  total_lak: number
  total_thb: number
  paid_amount: number
  payment_method: 'cash' | 'transfer' | 'credit'
  currency: 'LAK' | 'THB' | 'MIXED'
  status: 'paid' | 'partial' | 'unpaid' | 'cancelled'
  note: string
  items: StoredSaleItem[]
  created_at: string
}

export interface StoredStockMovement {
  id: number
  part_id: number
  user_id: number
  type: 'in' | 'out' | 'adjust' | 'return'
  qty_change: number
  qty_before: number
  qty_after: number
  reference_type: string
  reference_id: number | null
  note: string
  created_at: string
}

export interface AppDatabase {
  seq: {
    users: number
    categories: number
    units: number
    brands: number
    vehicles: number
    parts: number
    price_histories: number
    suppliers: number
    purchases: number
    purchase_items: number
    customers: number
    sales: number
    sale_items: number
    stock_movements: number
    promotions?: number
  }
  settings?: StoredShopSettings
  promotions?: StoredPromotion[]
  users: StoredUser[]
  categories: StoredCategory[]
  units: StoredUnit[]
  brands: StoredBrand[]
  vehicles: StoredVehicle[]
  parts: StoredPart[]
  price_histories: StoredPriceHistory[]
  suppliers: StoredSupplier[]
  purchases: StoredPurchaseOrder[]
  customers: StoredCustomer[]
  sales: StoredSale[]
  stock_movements: StoredStockMovement[]
}

export interface D1PreparedStatement {
  bind: (...values: unknown[]) => D1PreparedStatement
  first: <T = Record<string, unknown>>() => Promise<T | null>
  run: () => Promise<unknown>
}

export interface D1Database {
  exec: (query: string) => Promise<unknown>
  prepare: (query: string) => D1PreparedStatement
}
