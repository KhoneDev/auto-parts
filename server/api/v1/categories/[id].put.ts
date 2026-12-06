export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody<{ name?: string, description?: string }>(event)
  const name = (body?.name || '').trim()
  if (!name) throw apiError(400, 'ກະລຸນາປ້ອນຊື່ໝວດໝູ່')

  const db = await loadDB(event)
  const cat = db.categories.find(c => c.id === id)
  if (!cat) throw apiError(404, 'ບໍ່ພົບໝວດໝູ່')

  if (db.categories.some(c => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
    throw apiError(400, `ໝວດໝູ່ "${name}" ມີໃນລະບົບແລ້ວ`)
  }

  cat.name = name
  if (body?.description !== undefined) {
    cat.description = body.description.trim()
  }
  await saveDB(event, db)
  return { data: cat }
})
