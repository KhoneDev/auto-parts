export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody<{ name?: string }>(event)
  const name = (body?.name || '').trim()
  if (!name) throw apiError(400, 'ກະລຸນາປ້ອນຊື່ຫົວໜ່ວຍ')

  const db = await loadDB(event)
  const unit = db.units.find(u => u.id === id)
  if (!unit) throw apiError(404, 'ບໍ່ພົບຫົວໜ່ວຍ')

  if (db.units.some(u => u.id !== id && u.name.toLowerCase() === name.toLowerCase())) {
    throw apiError(400, `ຫົວໜ່ວຍ "${name}" ມີໃນລະບົບແລ້ວ`)
  }

  const oldName = unit.name
  unit.name = name

  // Sync unit name on existing parts using the renamed unit
  if (oldName !== name) {
    for (const part of db.parts) {
      if (part.unit === oldName) {
        part.unit = name
      }
    }
  }

  await saveDB(event, db)
  return { data: unit }
})
