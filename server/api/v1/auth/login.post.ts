export default defineEventHandler(async (event) => {
  const body = await readBody<{ username?: string, password?: string }>(event)
  const username = (body?.username || '').trim()
  const password = body?.password || ''

  if (!username || !password) {
    throw apiError(400, 'ກະລຸນາປ້ອນຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານ')
  }

  const db = await loadDB(event)
  const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase())
  if (!user || !user.is_active) {
    throw apiError(401, 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ')
  }

  const valid = await verifyPassword(password, user.password_hash)
  if (!valid) {
    throw apiError(401, 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ')
  }

  const token = await signJWT({
    user_id: user.id,
    username: user.username,
    name: user.name,
    role: user.role
  })

  return {
    token,
    user: sanitizeUser(user)
  }
})
