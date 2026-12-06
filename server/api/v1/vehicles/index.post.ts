export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const body = await readBody<{
    make?: string
    model?: string
    year_from?: number
    year_to?: number
    engine?: string
  }>(event)

  const make = (body?.make || '').trim()
  const model = (body?.model || '').trim()
  if (!make || !model) throw apiError(400, 'ກະລຸນາປ້ອນຍີ່ຫໍ້ ແລະ ລຸ້ນລົດ')

  const db = await loadDB(event)
  db.seq.vehicles += 1
  const item = {
    id: db.seq.vehicles,
    make,
    model,
    year_from: Number(body?.year_from || 2015),
    year_to: Number(body?.year_to || new Date().getFullYear()),
    engine: (body?.engine || '').trim()
  }
  db.vehicles.push(item)
  await saveDB(event, db)
  return { data: item }
})
