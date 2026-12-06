export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const body = await readBody<{
    name?: string
    username?: string
    password?: string
    role?: 'admin' | 'cashier' | 'stock'
    is_active?: boolean
  }>(event)

  const name = (body?.name || '').trim()
  const username = (body?.username || '').trim()
  const password = body?.password || ''
  if (!name || !username || !password) {
    throw apiError(400, 'ກະລຸນາປ້ອນຊື່, ຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານ')
  }

  const db = await loadDB(event)
  if (db.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
    throw apiError(400, `ຊື່ຜູ້ໃຊ້ "${username}" ມີໃນລະບົບແລ້ວ`)
  }

  const role = (['admin', 'cashier', 'stock'].includes(String(body?.role)) ? body?.role : 'cashier') as 'admin' | 'cashier' | 'stock'
  db.seq.users += 1
  const newUser = {
    id: db.seq.users,
    name,
    username,
    password_hash: await hashPassword(password),
    role,
    is_active: body?.is_active !== false,
    created_at: new Date().toISOString()
  }
  db.users.push(newUser)
  await saveDB(event, db)
  return { data: sanitizeUser(newUser) }
})
