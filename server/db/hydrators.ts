import type {
  AppDatabase,
  StoredPart,
  StoredPriceHistory,
  StoredPurchaseOrder,
  StoredSale,
  StoredStockMovement,
  StoredUser,
  StoredVehicle
} from '../types/db'

export function sanitizeUser(u: StoredUser | undefined) {
  if (!u) return undefined
  const { password_hash: _, ...rest } = u
  return rest
}

export function hydratePart(db: AppDatabase, p: StoredPart, hideCost = false) {
  const category = p.category_id ? db.categories.find(c => c.id === p.category_id) : undefined
  const brand = p.brand_id ? db.brands.find(b => b.id === p.brand_id) : undefined
  const vehicles = (p.vehicle_ids || [])
    .map(vid => db.vehicles.find(v => v.id === vid))
    .filter((v): v is StoredVehicle => Boolean(v))

  return {
    id: p.id,
    sku: p.sku,
    oem_number: p.oem_number,
    barcode: p.barcode,
    name: p.name,
    category_id: p.category_id,
    category,
    brand_id: p.brand_id,
    brand,
    unit: p.unit,
    rack_location: p.rack_location,
    currency: p.currency || 'LAK',
    cost_price: hideCost ? 0 : p.cost_price,
    retail_price: p.retail_price,
    wholesale_price: p.wholesale_price,
    stock_qty: p.stock_qty,
    min_stock: p.min_stock,
    image_url: p.image_url,
    is_active: p.is_active,
    vehicles,
    updated_at: p.updated_at
  }
}

export function hydrateSale(db: AppDatabase, s: StoredSale, hideCost = false) {
  const customer = s.customer_id ? db.customers.find(c => c.id === s.customer_id) : undefined
  const user = sanitizeUser(db.users.find(u => u.id === s.user_id))
  const items = (s.items || []).map((item) => {
    const part = db.parts.find(p => p.id === item.part_id)
    return {
      ...item,
      cost_price: hideCost ? 0 : item.cost_price,
      part: part ? hydratePart(db, part, hideCost) : undefined
    }
  })

  return {
    ...s,
    customer,
    user,
    items
  }
}

export function hydratePurchase(db: AppDatabase, po: StoredPurchaseOrder) {
  const supplier = db.suppliers.find(s => s.id === po.supplier_id)
  const user = sanitizeUser(db.users.find(u => u.id === po.user_id))
  const items = (po.items || []).map((item) => {
    const part = db.parts.find(p => p.id === item.part_id)
    return {
      ...item,
      part: part ? hydratePart(db, part) : undefined
    }
  })

  return {
    ...po,
    supplier,
    user,
    items
  }
}

export function hydrateMovement(db: AppDatabase, m: StoredStockMovement) {
  const part = db.parts.find(p => p.id === m.part_id)
  const user = sanitizeUser(db.users.find(u => u.id === m.user_id))
  return {
    ...m,
    part: part ? hydratePart(db, part) : undefined,
    user
  }
}

export function hydratePriceHistory(db: AppDatabase, ph: StoredPriceHistory) {
  const user = sanitizeUser(db.users.find(u => u.id === ph.user_id))
  return {
    ...ph,
    user
  }
}

export function nextCustomerCode(db: AppDatabase): string {
  let maxNum = 1000
  for (const c of db.customers) {
    const n = Number.parseInt(c.code, 10)
    if (!Number.isNaN(n) && n > maxNum) maxNum = n
  }
  return String(maxNum + 1)
}
