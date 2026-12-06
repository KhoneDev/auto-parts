import type { User } from './auth'
import type { Part } from './inventory'

export interface Supplier {
  id: number
  name: string
  contact_name: string
  phone: string
  address: string
}

export interface PurchaseOrderItem {
  id: number
  purchase_order_id: number
  part_id: number
  part?: Part
  qty: number
  unit_cost: number
  subtotal: number
}

export interface PurchaseOrder {
  id: number
  po_number: string
  supplier_invoice_no: string
  supplier_id: number
  supplier?: Supplier
  user_id: number
  user?: User
  subtotal: number
  shipping_cost: number
  discount: number
  total_amount: number
  payment_status: 'unpaid' | 'partial' | 'paid'
  status: 'draft' | 'ordered' | 'received' | 'cancelled'
  note: string
  items?: PurchaseOrderItem[]
  ordered_at: string
  received_at: string | null
  created_at: string
}

export interface Customer {
  id: number
  code: string
  name: string
  phone: string
  address: string
  type: 'retail' | 'garage'
  credit_limit: number
  credit_balance: number
  loyalty_points?: number
  total_visits?: number
  total_spent?: number
}

export interface SaleItem {
  id: number
  sale_id: number
  part_id: number
  part?: Part
  qty: number
  currency?: 'LAK' | 'THB'
  unit_price: number
  cost_price: number
  discount: number
  subtotal: number
}

export interface ShopSettings {
  vat_enabled: boolean
  vat_rate: number
  discount_enabled: boolean
  max_discount_pct: number
  updated_at?: string
}

export interface Promotion {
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

export interface Sale {
  id: number
  invoice_no: string
  customer_id: number | null
  customer?: Customer
  user_id: number
  user?: User
  subtotal: number
  discount: number
  promotion_id?: number | null
  promotion_name?: string
  promotion_discount?: number
  vat_rate?: number
  vat_amount?: number
  total_amount: number
  total_lak?: number
  total_thb?: number
  paid_amount: number
  payment_method: 'cash' | 'transfer' | 'credit'
  currency?: 'LAK' | 'THB' | 'MIXED'
  status: 'paid' | 'partial' | 'unpaid' | 'cancelled'
  note: string
  items?: SaleItem[]
  created_at: string
}
