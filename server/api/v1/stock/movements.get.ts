export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const db = await loadDB(event)
  const list = [...db.stock_movements]
    .sort((a, b) => b.id - a.id)
    .slice(0, 200)
    .map(m => hydrateMovement(db, m))
  return { data: list }
})
