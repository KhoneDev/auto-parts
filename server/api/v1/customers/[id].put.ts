export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'cashier'])
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody<{
    code?: string
    name?: string
    phone?: string
    address?: string
    type?: 'retail' | 'garage'
    credit_limit?: number
  }>(event)

  const db = await loadDB(event)
  const cust = db.customers.find(c => c.id === id)
  if (!cust) throw apiError(404, 'ບໍ່ພົບຂໍ້ມູນລູກຄ້າ')

  if (body?.code !== undefined) {
    const nextCode = body.code.trim()
    if (!/^\d{4,}$/.test(nextCode)) {
      throw apiError(400, 'ລະຫັດລູກຄ້າຕ້ອງເປັນຕົວເລກຢ່າງໜ້ອຍ 4 ຫຼັກ')
    }
    if (nextCode !== cust.code && db.customers.some(c => c.id !== id && c.code === nextCode)) {
      throw apiError(400, `ລະຫັດລູກຄ້າ ${nextCode} ມີໃນລະບົບແລ້ວ`)
    }
    cust.code = nextCode
  }
  if (body?.name !== undefined) cust.name = body.name.trim()
  if (body?.phone !== undefined) cust.phone = body.phone.trim()
  if (body?.address !== undefined) cust.address = body.address.trim()
  if (body?.type !== undefined) cust.type = body.type === 'garage' ? 'garage' : 'retail'
  if (body?.credit_limit !== undefined) cust.credit_limit = Number(body.credit_limit)

  await saveDB(event, db)
  return { data: cust }
})
