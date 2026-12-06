export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody<{ name?: string, country?: string }>(event)
  const name = (body?.name || '').trim()
  if (!name) throw apiError(400, 'ກະລຸນາປ້ອນຊື່ຍີ່ຫໍ້')

  const db = await loadDB(event)
  const brand = db.brands.find(b => b.id === id)
  if (!brand) throw apiError(404, 'ບໍ່ພົບຍີ່ຫໍ້')

  if (db.brands.some(b => b.id !== id && b.name.toLowerCase() === name.toLowerCase())) {
    throw apiError(400, `ຍີ່ຫໍ້ "${name}" ມີໃນລະບົບແລ້ວ`)
  }

  brand.name = name
  if (body?.country !== undefined) {
    brand.country = body.country.trim()
  }
  await saveDB(event, db)
  return { data: brand }
})
