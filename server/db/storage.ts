import type { H3Event } from 'h3'
import type { AppDatabase, D1Database } from '../types/db'
import { createSeedDatabase } from './seed'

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
  // Legacy JWT keys (eyJ...) also use Authorization Bearer; new sb_secret_ keys use apikey header only
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`
  }
  return headers
}

async function readSupabase(event?: H3Event): Promise<AppDatabase | null> {
  const sb = getSupabaseConfig(event)
  if (!sb) return null
  try {
    const res = await fetch(`${sb.url}/rest/v1/app_state?id=eq.main&select=data`, {
      headers: supabaseHeaders(sb.key, { Accept: 'application/json' })
    })
    if (!res.ok) return null
    const rows = (await res.json()) as Array<{ data?: AppDatabase | string }>
    const raw = rows?.[0]?.data
    if (!raw) return null
    return typeof raw === 'string' ? (JSON.parse(raw) as AppDatabase) : raw
  } catch {
    return null
  }
}

async function writeSupabase(db: AppDatabase, event?: H3Event): Promise<boolean> {
  const sb = getSupabaseConfig(event)
  if (!sb) return false
  try {
    const res = await fetch(`${sb.url}/rest/v1/app_state?on_conflict=id`, {
      method: 'POST',
      headers: supabaseHeaders(sb.key, {
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      }),
      body: JSON.stringify({
        id: 'main',
        data: db,
        updated_at: new Date().toISOString()
      })
    })
    return res.ok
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
  // 1. Primary: Supabase (Cloud PostgreSQL via PostgREST - 100% Cloudflare Workers compatible)
  if (getSupabaseConfig(event)) {
    const remote = await readSupabase(event)
    if (remote) {
      memoryDB = remote
      return remote
    }
    const seeded = await createSeedDatabase()
    memoryDB = seeded
    await writeSupabase(seeded, event)
    return seeded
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
    const seeded = await createSeedDatabase()
    memoryDB = seeded
    await d1.prepare('INSERT OR REPLACE INTO app_state (id, data, updated_at) VALUES (?, ?, ?)')
      .bind('main', JSON.stringify(seeded), new Date().toISOString())
      .run()
    return seeded
  }

  // 3. Memory cache / Local Dev Nitro storage
  if (memoryDB) return memoryDB

  const local = await readLocalStorage()
  if (local) {
    memoryDB = local
    return local
  }

  const seeded = await createSeedDatabase()
  memoryDB = seeded
  await writeLocalStorage(seeded)
  return seeded
}

export async function saveDB(event: H3Event | undefined, db: AppDatabase): Promise<void> {
  memoryDB = db

  if (getSupabaseConfig(event)) {
    await writeSupabase(db, event)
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
