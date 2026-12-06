export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event, ['admin'])
  const id = Number(getRouterParam(event, 'id'))
  if (id === claims.user_id) {
    throw apiError(400, 'ບໍ່ສາມາດລຶບບັນຊີທີ່ກຳລັງໃຊ້ງານຢູ່ໄດ້')
  }
  const db = await loadDB(event)
  const idx = db.users.findIndex(u => u.id === id)
  if (idx === -1) throw apiError(404, 'ບໍ່ພົບບັນຊີພະນັກງານ')
  db.users.splice(idx, 1)
  await saveDB(event, db)
  return { message: 'ລຶບບັນຊີພະນັກງານສຳເລັດ' }
})
