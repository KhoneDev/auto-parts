export default defineEventHandler(async (event) => {
  await requireAuth(event)
  const query = getQuery(event)
  const activeOnly = String(query.active || '') === 'true' || String(query.active || '') === '1'

  const db = await loadDB(event)
  let list = [...(db.promotions || [])]

  if (activeOnly) {
    const today = new Date().toISOString().slice(0, 10)
    list = list.filter(p =>
      p.is_active
      && (!p.start_date || today >= p.start_date)
      && (!p.end_date || today <= p.end_date)
    )
  }

  list.sort((a, b) => b.id - a.id)
  return { data: list }
})
