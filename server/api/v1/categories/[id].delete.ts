export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const idx = db.categories.findIndex(c => c.id === id)
  if (idx === -1) throw apiError(404, 'ບໍ່ພົບໝວດໝູ່')
  db.categories.splice(idx, 1)
  await saveDB(event, db)
  return { message: 'ລຶບໝວດໝູ່ສຳເລັດ' }
})
