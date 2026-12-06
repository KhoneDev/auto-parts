import type { H3Event } from 'h3'

const BUCKET_NAME = 'part-images'

function getSupabaseStorageConfig(event: H3Event) {
  const cfEnv = (event.context as { cloudflare?: { env?: Record<string, unknown> } })?.cloudflare?.env
  const config = useRuntimeConfig(event)
  const url = String(cfEnv?.NUXT_SUPABASE_URL || cfEnv?.SUPABASE_URL || config.supabaseUrl || '').trim().replace(/\/+$/, '')
  const key = String(cfEnv?.NUXT_SUPABASE_KEY || cfEnv?.SUPABASE_KEY || config.supabaseKey || '').trim()
  return { url, key }
}

function buildAuthHeaders(key: string, extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: key,
    ...extra
  }
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`
  }
  return headers
}

async function ensurePublicBucket(url: string, key: string) {
  await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST',
    headers: buildAuthHeaders(key, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      id: BUCKET_NAME,
      name: BUCKET_NAME,
      public: true,
      file_size_limit: 5 * 1024 * 1024,
      allowed_mime_types: ['image/webp', 'image/jpeg', 'image/png', 'image/gif', 'image/svg+xml']
    })
  }).catch(() => null)
}

export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const form = await readMultipartFormData(event)
  const file = form?.find(f => f.name === 'file') || form?.[0]

  if (!file || !file.data) {
    throw apiError(400, 'ກະລຸນາເລືອກໄຟລ໌ຮູບພາບ')
  }

  if (file.data.byteLength > 5 * 1024 * 1024) {
    throw apiError(400, 'ຂະໜາດຮູບພາບຕ້ອງບໍ່ເກີນ 5MB')
  }

  const { url, key } = getSupabaseStorageConfig(event)
  if (!url || !key) {
    throw apiError(500, 'ຍັງບໍ່ທັນໄດ້ຕັ້ງຄ່າ SUPABASE_URL ແລະ SUPABASE_KEY')
  }

  const mime = file.type || 'image/webp'
  const extMap: Record<string, string> = {
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/svg+xml': 'svg'
  }
  const ext = extMap[mime] || 'webp'
  const randomId = Math.random().toString(36).slice(2, 8)
  const filePath = `parts/part-${Date.now()}-${randomId}.${ext}`

  const uploadUrl = `${url}/storage/v1/object/${BUCKET_NAME}/${filePath}`
  let res = await fetch(uploadUrl, {
    method: 'POST',
    headers: buildAuthHeaders(key, {
      'Content-Type': mime,
      'x-upsert': 'true',
      'cache-control': '31536000'
    }),
    body: new Uint8Array(file.data)
  })

  // Auto-create public bucket on first upload if missing
  if (!res.ok && (res.status === 400 || res.status === 404)) {
    await ensurePublicBucket(url, key)
    res = await fetch(uploadUrl, {
      method: 'POST',
      headers: buildAuthHeaders(key, {
        'Content-Type': mime,
        'x-upsert': 'true',
        'cache-control': '31536000'
      }),
      body: new Uint8Array(file.data)
    })
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw apiError(502, `ອັບໂຫຼດຮູບຂຶ້ນ Supabase Storage ບໍ່ສຳເລັດ (${res.status}): ${errText || 'ກະລຸນາກວດສອບ Secret Key'}`)
  }

  const publicUrl = `${url}/storage/v1/object/public/${BUCKET_NAME}/${filePath}`
  return {
    url: publicUrl
  }
})
