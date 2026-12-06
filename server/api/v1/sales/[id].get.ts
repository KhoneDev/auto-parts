export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event)
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const sale = db.sales.find(s => s.id === id)
  if (!sale) throw apiError(404, 'ບໍ່ພົບໃບບິນຂາຍ')
  return { data: hydrateSale(db, sale, claims.role === 'cashier') }
})
