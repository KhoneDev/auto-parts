export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const body = await readBody<{ name?: string, country?: string }>(event)
  const name = (body?.name || '').trim()
  if (!name) throw apiError(400, 'ກະລຸນາປ້ອນຊື່ຍີ່ຫໍ້')

  const db = await loadDB(event)
  db.seq.brands += 1
  const item = {
    id: db.seq.brands,
    name,
    country: (body?.country || '').trim()
  }
  db.brands.push(item)
  await saveDB(event, db)
  return { data: item }
})
