export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const list = db.promotions || []
  const idx = list.findIndex(p => p.id === id)
  if (idx === -1) throw apiError(404, 'ບໍ່ພົບຂໍ້ມູນໂປຣໂມຊັ່ນ')
  list.splice(idx, 1)
  await saveDB(event, db)
  return { message: 'ລຶບໂປຣໂມຊັ່ນສຳເລັດ' }
})
