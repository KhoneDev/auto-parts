export interface User {
  id: number
  name: string
  username: string
  role: 'admin' | 'cashier' | 'stock'
  is_active: boolean
  created_at: string
}

export interface Category {
  id: number
  name: string
  description: string
}

export interface Unit {
  id: number
  name: string
}

export interface Brand {
  id: number
  name: string
  country: string
}

export interface Vehicle {
  id: number
  make: string
  model: string
  year_from: number
  year_to: number
  engine: string
}

export interface Part {
  id: number
  sku: string
  oem_number: string
  barcode: string
  name: string
  category_id: number | null
  category?: Category
  brand_id: number | null
  brand?: Brand
  unit: string
  rack_location: string
  currency?: 'LAK' | 'THB'
  cost_price: number
  retail_price: number
  wholesale_price: number
  stock_qty: number
  min_stock: number
  image_url: string
  is_active: boolean
  vehicles?: Vehicle[]
  updated_at: string
}

export interface PriceHistory {
  id: number
  part_id: number
  user_id: number
  user?: User
  old_cost_price: number
  new_cost_price: number
  old_retail_price: number
  new_retail_price: number
  old_wholesale_price: number
  new_wholesale_price: number
  reason: string
  created_at: string
}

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

export interface Sale {
  id: number
  invoice_no: string
  customer_id: number | null
  customer?: Customer
  user_id: number
  user?: User
  subtotal: number
  discount: number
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

export interface StockMovement {
  id: number
  part_id: number
  part?: Part
  user_id: number
  user?: User
  type: 'in' | 'out' | 'adjust' | 'return'
  qty_change: number
  qty_before: number
  qty_after: number
  reference_type: string
  reference_id: number | null
  note: string
  created_at: string
}

export interface DashboardChartPoint {
  label: string
  sales: number
  profit: number
  orders: number
}

export interface PaymentBreakdown {
  method: 'cash' | 'transfer' | 'credit'
  amount: number
  count: number
}

export interface DashboardSummary {
  period: 'day' | 'month' | 'year'
  today_sales: number
  today_profit: number
  today_count: number
  month_sales: number
  month_profit: number
  month_count: number
  year_sales: number
  year_profit: number
  year_count: number
  month_purchases: number
  total_parts: number
  low_stock_count: number
  inventory_value: number
  chart_series: DashboardChartPoint[]
  payment_breakdown: PaymentBreakdown[]
  low_stock_parts: Part[]
  recent_sales: Sale[]
}

export interface ReportOverview {
  from: string
  to: string
  total_sales: number
  total_orders: number
  total_cost: number
  gross_profit: number
  total_purchases: number
  inventory_cost_value: number
  inventory_retail_value: number
  cashflow?: {
    income_cash_lak: number
    income_transfer_lak: number
    income_cash_thb: number
    income_transfer_thb: number
    income_credit_lak: number
    expense_cash_lak: number
    expense_transfer_lak: number
    expense_cash_thb: number
    expense_transfer_thb: number
  }
  top_parts: Array<{
    part_id: number
    part_name: string
    sku: string
    image_url?: string
    total_qty: number
    revenue: number
    profit: number
  }>
}
