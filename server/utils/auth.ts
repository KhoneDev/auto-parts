import type { H3Event } from 'h3'

export type UserRole = 'admin' | 'cashier' | 'stock'

export interface AuthClaims {
  user_id: number
  username: string
  name: string
  role: UserRole
  exp: number
}

const DEFAULT_SECRET = 'auto-parts-laos-nuxt-workers-secret-2026'

function getSecret(): string {
  try {
    const config = useRuntimeConfig()
    if (config.jwtSecret) return String(config.jwtSecret)
  } catch {
    // fallback if called outside request context
  }
  return DEFAULT_SECRET
}

const encoder = new TextEncoder()

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function hashPassword(password: string, salt?: string): Promise<string> {
  const usedSalt = salt || toHex(crypto.getRandomValues(new Uint8Array(8)).buffer)
  const data = encoder.encode(`${usedSalt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return `sha256$${usedSalt}$${toHex(digest)}`
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (storedHash.startsWith('sha256$')) {
    const parts = storedHash.split('$')
    if (parts.length !== 3) return false
    const computed = await hashPassword(password, parts[1])
    return computed === storedHash
  }
  return password === storedHash
}

async function getHmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

export async function signJWT(claims: Omit<AuthClaims, 'exp'>, ttlSeconds = 60 * 60 * 24 * 7): Promise<string> {
  const header = toBase64Url(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })))
  const payloadObj: AuthClaims = {
    ...claims,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  }
  const payload = toBase64Url(encoder.encode(JSON.stringify(payloadObj)))
  const signingInput = `${header}.${payload}`
  const key = await getHmacKey()
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(signingInput))
  return `${signingInput}.${toBase64Url(new Uint8Array(sig))}`
}

export async function verifyJWT(token: string): Promise<AuthClaims | null> {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [header, payload, sigB64] = parts
    const key = await getHmacKey()
    const sigBytes = fromBase64Url(sigB64!)
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(`${header}.${payload}`)
    )
    if (!valid) return null
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(payload!))) as AuthClaims
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return decoded
  } catch {
    return null
  }
}

export function apiError(statusCode: number, message: string) {
  return createError({
    statusCode,
    statusMessage: message,
    data: { error: message }
  })
}

export async function requireAuth(event: H3Event, allowedRoles?: UserRole[]): Promise<AuthClaims> {
  const authHeader = getHeader(event, 'authorization') || ''
  if (!authHeader.startsWith('Bearer ')) {
    throw apiError(401, 'ກະລຸນາເຂົ້າສູ່ລະບົບກ່ອນ')
  }
  const token = authHeader.slice(7).trim()
  const claims = await verifyJWT(token)
  if (!claims) {
    throw apiError(401, 'Token ໝົດອາຍຸ ຫຼື ບໍ່ຖືກຕ້ອງ')
  }
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(claims.role)) {
    throw apiError(403, 'ທ່ານບໍ່ມີສິດເຂົ້າເຖິງສ່ວນນີ້')
  }
  return claims
}
