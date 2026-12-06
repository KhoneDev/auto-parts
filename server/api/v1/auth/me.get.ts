export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event)
  const db = await loadDB(event)
  const user = db.users.find(u => u.id === claims.user_id)
  if (!user || !user.is_active) {
    throw apiError(401, 'ບໍ່ພົບບັນຊີຜູ້ໃຊ້')
  }
  return {
    user: sanitizeUser(user)
  }
})
