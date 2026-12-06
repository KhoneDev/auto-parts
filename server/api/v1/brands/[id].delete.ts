export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const idx = db.brands.findIndex(b => b.id === id)
  if (idx === -1) throw apiError(404, 'ບໍ່ພົບຍີ່ຫໍ້')
  db.brands.splice(idx, 1)
  await saveDB(event, db)
  return { message: 'ລຶບຍີ່ຫໍ້ສຳເລັດ' }
})
