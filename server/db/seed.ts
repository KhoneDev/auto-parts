import type { AppDatabase } from '../types/db'
import { hashPassword } from '../utils/auth'

/**
 * Minimal empty fallback database used only when running offline without Supabase.
 * In production, all real data (users, parts, vehicles, sales, etc.) lives in
 * Supabase PostgreSQL tables seeded via Flyway (server/db/migrations/V8__seed_initial_data.sql).
 */
export async function createEmptyDatabase(): Promise<AppDatabase> {
  const now = new Date().toISOString()
  const adminHash = await hashPassword('admin123', 'seed_admin')

  return {
    seq: {
      users: 1,
      categories: 0,
      units: 0,
      brands: 0,
      vehicles: 0,
      parts: 0,
      price_histories: 0,
      suppliers: 0,
      purchases: 0,
      purchase_items: 0,
      customers: 0,
      sales: 0,
      sale_items: 0,
      stock_movements: 0,
      promotions: 0
    },
    settings: {
      vat_enabled: false,
      vat_rate: 10,
      discount_enabled: true,
      max_discount_pct: 20,
      updated_at: now
    },
    users: [
      { id: 1, name: 'ເຈົ້າຂອງຮ້ານ (Admin)', username: 'admin', password_hash: adminHash, role: 'admin', is_active: true, created_at: now }
    ],
    categories: [],
    units: [],
    brands: [],
    vehicles: [],
    parts: [],
    price_histories: [],
    suppliers: [],
    purchases: [],
    customers: [],
    sales: [],
    stock_movements: [],
    promotions: []
  }
}
