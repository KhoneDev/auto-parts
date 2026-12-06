export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const idx = db.units.findIndex(u => u.id === id)
  if (idx === -1) throw apiError(404, 'ບໍ່ພົບຫົວໜ່ວຍ')
  db.units.splice(idx, 1)
  await saveDB(event, db)
  return { message: 'ລຶບຫົວໜ່ວຍສຳເລັດ' }
})
