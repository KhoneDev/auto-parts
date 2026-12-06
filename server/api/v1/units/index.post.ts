export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const body = await readBody<{ name?: string }>(event)
  const name = (body?.name || '').trim()
  if (!name) throw apiError(400, 'ກະລຸນາປ້ອນຊື່ຫົວໜ່ວຍ')

  const db = await loadDB(event)
  db.seq.units += 1
  const item = { id: db.seq.units, name }
  db.units.push(item)
  await saveDB(event, db)
  return { data: item }
})
