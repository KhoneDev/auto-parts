export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event)
  const hideCost = claims.role === 'cashier'
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const part = db.parts.find(p => p.id === id && p.is_active)
  if (!part) {
    throw apiError(404, 'ບໍ່ພົບຂໍ້ມູນອາໄຫຼ່')
  }
  return { data: hydratePart(db, part, hideCost) }
})
