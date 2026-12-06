export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const po = db.purchases.find(p => p.id === id)
  if (!po) throw apiError(404, 'ບໍ່ພົບໃບສັ່ງຊື້')
  if (po.status === 'received') throw apiError(400, 'ບໍ່ສາມາດຍົກເລີກໃບສັ່ງຊື້ທີ່ຮັບເຂົ້າຄັງແລ້ວ')

  po.status = 'cancelled'
  await saveDB(event, db)
  return { data: hydratePurchase(db, po) }
})
