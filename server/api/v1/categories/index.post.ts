export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const body = await readBody<{ name?: string, description?: string }>(event)
  const name = (body?.name || '').trim()
  if (!name) throw apiError(400, 'ກະລຸນາປ້ອນຊື່ໝວດໝູ່')

  const db = await loadDB(event)
  db.seq.categories += 1
  const item = {
    id: db.seq.categories,
    name,
    description: (body?.description || '').trim()
  }
  db.categories.push(item)
  await saveDB(event, db)
  return { data: item }
})
