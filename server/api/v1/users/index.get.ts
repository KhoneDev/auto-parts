export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const db = await loadDB(event)
  return {
    data: db.users.map(u => sanitizeUser(u))
  }
})
