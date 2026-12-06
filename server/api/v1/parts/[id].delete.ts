export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const part = db.parts.find(p => p.id === id && p.is_active)
  if (!part) {
    throw apiError(404, 'ບໍ່ພົບຂໍ້ມູນອາໄຫຼ່')
  }
  part.is_active = false
  part.updated_at = new Date().toISOString()
  await saveDB(event, db)
  return { message: 'ລຶບອາໄຫຼ່ສຳເລັດ' }
})
