export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const idx = db.customers.findIndex(c => c.id === id)
  if (idx === -1) throw apiError(404, 'ບໍ່ພົບຂໍ້ມູນລູກຄ້າ')
  if (db.customers[idx]!.code === '1001') {
    throw apiError(400, 'ບໍ່ສາມາດລຶບລູກຄ້າທົ່ວໄປໜ້າຮ້ານ (1001) ໄດ້')
  }
  db.customers.splice(idx, 1)
  await saveDB(event, db)
  return { message: 'ລຶບຂໍ້ມູນລູກຄ້າສຳເລັດ' }
})
