import type { H3Event } from 'h3'
import type {
  AppDatabase,
  D1Database,
  StoredBrand,
  StoredCategory,
  StoredCustomer,
  StoredPart,
  StoredPriceHistory,
  StoredPromotion,
  StoredPurchaseItem,
  StoredPurchaseOrder,
  StoredSale,
  StoredSaleItem,
  StoredShopSettings,
  StoredStockMovement,
  StoredSupplier,
  StoredUnit,
  StoredUser,
  StoredVehicle
} from '../types/db'
import { createEmptyDatabase } from './seed'

let memoryDB: AppDatabase | null = null
let d1TableReady = false

function getSupabaseConfig(event?: H3Event) {
  const cfEnv = (event?.context as { cloudflare?: { env?: Record<string, unknown> } } | undefined)?.cloudflare?.env
  let url = String(cfEnv?.NUXT_SUPABASE_URL || cfEnv?.SUPABASE_URL || '').trim()
  let key = String(cfEnv?.NUXT_SUPABASE_KEY || cfEnv?.SUPABASE_KEY || '').trim()

  if (!url || !key) {
    try {
      const config = useRuntimeConfig(event)
      url = url || String(config.supabaseUrl || '').trim()
      key = key || String(config.supabaseKey || '').trim()
    } catch {
      // ignore outside request context
    }
  }

  url = url.replace(/\/+$/, '')
  if (url && key) {
    return { url, key }
  }
  return null
}

function supabaseHeaders(key: string, extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: key,
    ...extra
  }
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`
  }
  return headers
}

async function sbSelect<T>(url: string, key: string, table: string, orderCol = 'id'): Promise<T[]> {
  const q = orderCol ? `?select=*&order=${orderCol}.asc` : '?select=*'
  const res = await fetch(`${url}/rest/v1/${table}${q}`, {
    headers: supabaseHeaders(key, { Accept: 'application/json' })
  })
  if (!res.ok) return []
  return (await res.json()) as T[]
}

async function sbUpsert(url: string, key: string, table: string, rows: unknown[], conflict = 'id'): Promise<void> {
  if (!rows.length) return
  await fetch(`${url}/rest/v1/${table}?on_conflict=${conflict}`, {
    method: 'POST',
    headers: supabaseHeaders(key, {
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates'
    }),
    body: JSON.stringify(rows)
  })
}

async function sbSyncDeletedIds(url: string, key: string, table: string, keepIds: number[]): Promise<void> {
  const filter = keepIds.length > 0 ? `?id=not.in.(${keepIds.join(',')})` : '?id=gt.0'
  await fetch(`${url}/rest/v1/${table}${filter}`, {
    method: 'DELETE',
    headers: supabaseHeaders(key)
  })
}

function maxId(rows: Array<{ id: number }>): number {
  let max = 0
  for (const r of rows) {
    if (Number(r.id) > max) max = Number(r.id)
  }
  return max
}

async function readSupabaseRelational(event?: H3Event): Promise<AppDatabase | null> {
  const sb = getSupabaseConfig(event)
  if (!sb) return null

  try {
    const [
      users,
      categories,
      units,
      brands,
      vehicles,
      rawParts,
      partVehicles,
      priceHistories,
      suppliers,
      rawPurchases,
      purchaseItems,
      customers,
      rawSales,
      saleItems,
      stockMovements,
      settingsRows,
      promotions
    ] = await Promise.all([
      sbSelect<StoredUser>(sb.url, sb.key, 'users'),
      sbSelect<StoredCategory>(sb.url, sb.key, 'categories'),
      sbSelect<StoredUnit>(sb.url, sb.key, 'units'),
      sbSelect<StoredBrand>(sb.url, sb.key, 'brands'),
      sbSelect<StoredVehicle>(sb.url, sb.key, 'vehicles'),
      sbSelect<Omit<StoredPart, 'vehicle_ids'>>(sb.url, sb.key, 'parts'),
      sbSelect<{ part_id: number, vehicle_id: number }>(sb.url, sb.key, 'part_vehicles', ''),
      sbSelect<StoredPriceHistory>(sb.url, sb.key, 'price_histories'),
      sbSelect<StoredSupplier>(sb.url, sb.key, 'suppliers'),
      sbSelect<Omit<StoredPurchaseOrder, 'items'>>(sb.url, sb.key, 'purchase_orders'),
      sbSelect<StoredPurchaseItem>(sb.url, sb.key, 'purchase_order_items'),
      sbSelect<StoredCustomer>(sb.url, sb.key, 'customers'),
      sbSelect<Omit<StoredSale, 'items'>>(sb.url, sb.key, 'sales'),
      sbSelect<StoredSaleItem>(sb.url, sb.key, 'sale_items'),
      sbSelect<StoredStockMovement>(sb.url, sb.key, 'stock_movements'),
      sbSelect<StoredShopSettings & { id?: number }>(sb.url, sb.key, 'shop_settings'),
      sbSelect<StoredPromotion>(sb.url, sb.key, 'promotions')
    ])

    // If relational tables haven't been seeded yet, fall back cleanly
    if (users.length === 0 && rawParts.length === 0) {
      return null
    }

    const pvMap = new Map<number, number[]>()
    for (const pv of partVehicles) {
      const list = pvMap.get(Number(pv.part_id)) || []
      list.push(Number(pv.vehicle_id))
      pvMap.set(Number(pv.part_id), list)
    }

    const parts: StoredPart[] = rawParts.map(p => ({
      ...p,
      id: Number(p.id),
      category_id: p.category_id ? Number(p.category_id) : null,
      brand_id: p.brand_id ? Number(p.brand_id) : null,
      cost_price: Number(p.cost_price || 0),
      retail_price: Number(p.retail_price || 0),
      wholesale_price: Number(p.wholesale_price || 0),
      stock_qty: Number(p.stock_qty || 0),
      min_stock: Number(p.min_stock || 0),
      vehicle_ids: pvMap.get(Number(p.id)) || []
    }))

    const poItemsMap = new Map<number, StoredPurchaseItem[]>()
    for (const item of purchaseItems) {
      const poId = Number(item.purchase_order_id)
      const list = poItemsMap.get(poId) || []
      list.push({
        ...item,
        id: Number(item.id),
        purchase_order_id: poId,
        part_id: Number(item.part_id),
        qty: Number(item.qty),
        unit_cost: Number(item.unit_cost),
        retail_price: item.retail_price != null ? Number(item.retail_price) : undefined,
        wholesale_price: item.wholesale_price != null ? Number(item.wholesale_price) : undefined,
        subtotal: Number(item.subtotal)
      })
      poItemsMap.set(poId, list)
    }

    const purchases: StoredPurchaseOrder[] = rawPurchases.map(po => ({
      ...po,
      id: Number(po.id),
      supplier_id: Number(po.supplier_id),
      user_id: Number(po.user_id || 1),
      subtotal: Number(po.subtotal || 0),
      shipping_cost: Number(po.shipping_cost || 0),
      discount: Number(po.discount || 0),
      total_amount: Number(po.total_amount || 0),
      items: poItemsMap.get(Number(po.id)) || []
    }))

    const saleItemsMap = new Map<number, StoredSaleItem[]>()
    for (const item of saleItems) {
      const sId = Number(item.sale_id)
      const list = saleItemsMap.get(sId) || []
      list.push({
        ...item,
        id: Number(item.id),
        sale_id: sId,
        part_id: Number(item.part_id),
        qty: Number(item.qty),
        unit_price: Number(item.unit_price),
        cost_price: Number(item.cost_price),
        discount: Number(item.discount || 0),
        subtotal: Number(item.subtotal)
      })
      saleItemsMap.set(sId, list)
    }

    const sales: StoredSale[] = rawSales.map(s => ({
      ...s,
      id: Number(s.id),
      customer_id: s.customer_id ? Number(s.customer_id) : null,
      user_id: Number(s.user_id || 1),
      subtotal: Number(s.subtotal || 0),
      discount: Number(s.discount || 0),
      promotion_id: s.promotion_id ? Number(s.promotion_id) : null,
      promotion_discount: Number(s.promotion_discount || 0),
      vat_rate: Number(s.vat_rate || 0),
      vat_amount: Number(s.vat_amount || 0),
      total_amount: Number(s.total_amount || 0),
      total_lak: Number(s.total_lak || 0),
      total_thb: Number(s.total_thb || 0),
      paid_amount: Number(s.paid_amount || 0),
      items: saleItemsMap.get(Number(s.id)) || []
    }))

    const sRow = settingsRows[0]
    const settings: StoredShopSettings = sRow
      ? {
          vat_enabled: Boolean(sRow.vat_enabled),
          vat_rate: Number(sRow.vat_rate ?? 10),
          discount_enabled: sRow.discount_enabled !== false,
          max_discount_pct: Number(sRow.max_discount_pct ?? 20),
          updated_at: sRow.updated_at || new Date().toISOString()
        }
      : {
          vat_enabled: false,
          vat_rate: 10,
          discount_enabled: true,
          max_discount_pct: 20,
          updated_at: new Date().toISOString()
        }

    return {
      seq: {
        users: maxId(users),
        categories: maxId(categories),
        units: maxId(units),
        brands: maxId(brands),
        vehicles: maxId(vehicles),
        parts: maxId(parts),
        price_histories: maxId(priceHistories),
        suppliers: maxId(suppliers),
        purchases: maxId(purchases),
        purchase_items: maxId(purchaseItems),
        customers: maxId(customers),
        sales: maxId(sales),
        sale_items: maxId(saleItems),
        stock_movements: maxId(stockMovements),
        promotions: maxId(promotions)
      },
      settings,
      users: users.map(u => ({ ...u, id: Number(u.id) })),
      categories: categories.map(c => ({ ...c, id: Number(c.id) })),
      units: units.map(u => ({ ...u, id: Number(u.id) })),
      brands: brands.map(b => ({ ...b, id: Number(b.id) })),
      vehicles: vehicles.map(v => ({ ...v, id: Number(v.id), year_from: Number(v.year_from), year_to: Number(v.year_to) })),
      parts,
      price_histories: priceHistories.map(ph => ({
        ...ph,
        id: Number(ph.id),
        part_id: Number(ph.part_id),
        user_id: Number(ph.user_id || 1),
        old_cost_price: Number(ph.old_cost_price),
        new_cost_price: Number(ph.new_cost_price),
        old_retail_price: Number(ph.old_retail_price),
        new_retail_price: Number(ph.new_retail_price),
        old_wholesale_price: Number(ph.old_wholesale_price),
        new_wholesale_price: Number(ph.new_wholesale_price)
      })),
      suppliers: suppliers.map(s => ({ ...s, id: Number(s.id) })),
      purchases,
      customers: customers.map(c => ({
        ...c,
        id: Number(c.id),
        credit_limit: Number(c.credit_limit || 0),
        credit_balance: Number(c.credit_balance || 0),
        loyalty_points: Number(c.loyalty_points || 0)
      })),
      sales,
      stock_movements: stockMovements.map(m => ({
        ...m,
        id: Number(m.id),
        part_id: Number(m.part_id),
        user_id: Number(m.user_id || 1),
        qty_change: Number(m.qty_change),
        qty_before: Number(m.qty_before),
        qty_after: Number(m.qty_after),
        reference_id: m.reference_id ? Number(m.reference_id) : null
      })),
      promotions: promotions.map(p => ({
        ...p,
        id: Number(p.id),
        value: Number(p.value || 0),
        min_order_amount: Number(p.min_order_amount || 0),
        start_date: p.start_date || '',
        end_date: p.end_date || ''
      }))
    }
  } catch {
    return null
  }
}

async function writeSupabaseRelational(db: AppDatabase, event?: H3Event): Promise<boolean> {
  const sb = getSupabaseConfig(event)
  if (!sb) return false

  try {
    // Phase 1: Base tables (no foreign keys)
    await Promise.all([
      sbUpsert(sb.url, sb.key, 'users', db.users),
      sbUpsert(sb.url, sb.key, 'categories', db.categories),
      sbUpsert(sb.url, sb.key, 'units', db.units),
      sbUpsert(sb.url, sb.key, 'brands', db.brands),
      sbUpsert(sb.url, sb.key, 'vehicles', db.vehicles),
      sbUpsert(sb.url, sb.key, 'suppliers', db.suppliers),
      sbUpsert(sb.url, sb.key, 'customers', db.customers),
      sbUpsert(sb.url, sb.key, 'promotions', (db.promotions || []).map(p => ({
        ...p,
        start_date: p.start_date || null,
        end_date: p.end_date || null
      }))),
      db.settings ? sbUpsert(sb.url, sb.key, 'shop_settings', [{ id: 1, ...db.settings }]) : Promise.resolve()
    ])

    // Phase 2: Parts
    const partRows = db.parts.map(({ vehicle_ids: _, ...rest }) => rest)
    await sbUpsert(sb.url, sb.key, 'parts', partRows)

    // Phase 3: Dependent entities
    const pvRows = db.parts.flatMap(p => (p.vehicle_ids || []).map(vid => ({ part_id: p.id, vehicle_id: vid })))
    const poRows = db.purchases.map(({ items: _, ...rest }) => rest)
    const saleRows = db.sales.map(({ items: _, ...rest }) => ({
      ...rest,
      promotion_id: rest.promotion_id || null,
      promotion_name: rest.promotion_name || '',
      promotion_discount: rest.promotion_discount || 0,
      vat_rate: rest.vat_rate || 0,
      vat_amount: rest.vat_amount || 0
    }))

    await Promise.all([
      sbUpsert(sb.url, sb.key, 'part_vehicles', pvRows, 'part_id,vehicle_id'),
      sbUpsert(sb.url, sb.key, 'price_histories', db.price_histories),
      sbUpsert(sb.url, sb.key, 'purchase_orders', poRows),
      sbUpsert(sb.url, sb.key, 'sales', saleRows),
      sbUpsert(sb.url, sb.key, 'stock_movements', db.stock_movements)
    ])

    // Phase 4: Line items & deleted master cleanup
    const poItems = db.purchases.flatMap(po => po.items || [])
    const saleItems = db.sales.flatMap(s => s.items || [])

    await Promise.all([
      sbUpsert(sb.url, sb.key, 'purchase_order_items', poItems),
      sbUpsert(sb.url, sb.key, 'sale_items', saleItems),
      sbSyncDeletedIds(sb.url, sb.key, 'categories', db.categories.map(c => c.id)),
      sbSyncDeletedIds(sb.url, sb.key, 'units', db.units.map(u => u.id)),
      sbSyncDeletedIds(sb.url, sb.key, 'brands', db.brands.map(b => b.id)),
      sbSyncDeletedIds(sb.url, sb.key, 'customers', db.customers.map(c => c.id)),
      sbSyncDeletedIds(sb.url, sb.key, 'users', db.users.map(u => u.id)),
      sbSyncDeletedIds(sb.url, sb.key, 'promotions', (db.promotions || []).map(p => p.id))
    ])

    return true
  } catch {
    return false
  }
}

function getD1(event?: H3Event): D1Database | null {
  const cf = (event?.context as { cloudflare?: { env?: { DB?: D1Database } } } | undefined)?.cloudflare
  return cf?.env?.DB || null
}

async function ensureD1Table(d1: D1Database) {
  if (!d1TableReady) {
    await d1.exec('CREATE TABLE IF NOT EXISTS app_state (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL)')
    d1TableReady = true
  }
}

async function readLocalStorage(): Promise<AppDatabase | null> {
  try {
    const data = await useStorage('data').getItem<AppDatabase>('autoparts-db')
    return data || null
  } catch {
    return null
  }
}

async function writeLocalStorage(db: AppDatabase): Promise<void> {
  try {
    await useStorage('data').setItem('autoparts-db', db)
  } catch {
    // ignore on read-only edge runtimes
  }
}

export async function loadDB(event?: H3Event): Promise<AppDatabase> {
  // 1. Primary: Real Supabase PostgreSQL relational tables
  if (getSupabaseConfig(event)) {
    const remote = await readSupabaseRelational(event)
    if (remote) {
      memoryDB = remote
      return remote
    }
  }

  // 2. Secondary: Cloudflare D1
  const d1 = getD1(event)
  if (d1) {
    await ensureD1Table(d1)
    const row = await d1.prepare('SELECT data FROM app_state WHERE id = ?').bind('main').first<{ data: string }>()
    if (row?.data) {
      memoryDB = JSON.parse(row.data) as AppDatabase
      return memoryDB
    }
    const empty = await createEmptyDatabase()
    memoryDB = empty
    await d1.prepare('INSERT OR REPLACE INTO app_state (id, data, updated_at) VALUES (?, ?, ?)')
      .bind('main', JSON.stringify(empty), new Date().toISOString())
      .run()
    return empty
  }

  // 3. Memory cache / Local Dev Nitro storage
  if (memoryDB) return memoryDB

  const local = await readLocalStorage()
  if (local) {
    memoryDB = local
    return local
  }

  const empty = await createEmptyDatabase()
  memoryDB = empty
  await writeLocalStorage(empty)
  return empty
}

export async function saveDB(event: H3Event | undefined, db: AppDatabase): Promise<void> {
  memoryDB = db

  if (getSupabaseConfig(event)) {
    await writeSupabaseRelational(db, event)
    return
  }

  const d1 = getD1(event)
  if (d1) {
    await ensureD1Table(d1)
    await d1.prepare('INSERT OR REPLACE INTO app_state (id, data, updated_at) VALUES (?, ?, ?)')
      .bind('main', JSON.stringify(db), new Date().toISOString())
      .run()
    return
  }

  await writeLocalStorage(db)
}
