import type { User } from './auth'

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
