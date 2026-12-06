export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const list = db.price_histories
    .filter(ph => ph.part_id === id)
    .sort((a, b) => b.id - a.id)
    .map(ph => hydratePriceHistory(db, ph))

  return { data: list }
})
