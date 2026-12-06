export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const db = await loadDB(event)
  const list = [...db.purchases]
    .sort((a, b) => b.id - a.id)
    .map(po => hydratePurchase(db, po))
  return { data: list }
})
