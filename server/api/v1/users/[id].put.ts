export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody<{
    name?: string
    username?: string
    password?: string
    role?: 'admin' | 'cashier' | 'stock'
    is_active?: boolean
  }>(event)

  const db = await loadDB(event)
  const user = db.users.find(u => u.id === id)
  if (!user) throw apiError(404, 'ບໍ່ພົບບັນຊີພະນັກງານ')

  if (body?.username !== undefined) {
    const nextUsername = body.username.trim()
    if (nextUsername.toLowerCase() !== user.username.toLowerCase() && db.users.some(u => u.id !== id && u.username.toLowerCase() === nextUsername.toLowerCase())) {
      throw apiError(400, `ຊື່ຜູ້ໃຊ້ "${nextUsername}" ມີໃນລະບົບແລ້ວ`)
    }
    user.username = nextUsername
  }
  if (body?.name !== undefined) user.name = body.name.trim()
  if (body?.role !== undefined && ['admin', 'cashier', 'stock'].includes(body.role)) user.role = body.role
  if (body?.is_active !== undefined) user.is_active = Boolean(body.is_active)
  if (body?.password && body.password.trim().length > 0) {
    user.password_hash = await hashPassword(body.password.trim())
  }

  await saveDB(event, db)
  return { data: sanitizeUser(user) }
})
