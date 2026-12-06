export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const body = await readBody<{
    name?: string
    contact_name?: string
    phone?: string
    address?: string
  }>(event)

  const name = (body?.name || '').trim()
  if (!name) throw apiError(400, 'ກະລຸນາປ້ອນຊື່ຜູ້ສະໜອງ')

  const db = await loadDB(event)
  db.seq.suppliers += 1
  const item = {
    id: db.seq.suppliers,
    name,
    contact_name: (body?.contact_name || '').trim(),
    phone: (body?.phone || '').trim(),
    address: (body?.address || '').trim()
  }
  db.suppliers.push(item)
  await saveDB(event, db)
  return { data: item }
})
