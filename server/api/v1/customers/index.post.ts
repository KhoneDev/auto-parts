export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'cashier'])
  const body = await readBody<{
    code?: string
    name?: string
    phone?: string
    address?: string
    type?: 'retail' | 'garage'
    credit_limit?: number
  }>(event)

  const name = (body?.name || '').trim()
  if (!name) throw apiError(400, 'ກະລຸນາປ້ອນຊື່ລູກຄ້າ')

  const db = await loadDB(event)
  const code = (body?.code || '').trim() || nextCustomerCode(db)
  if (!/^\d{4,}$/.test(code)) {
    throw apiError(400, 'ລະຫັດລູກຄ້າຕ້ອງເປັນຕົວເລກຢ່າງໜ້ອຍ 4 ຫຼັກ (ເຊັ່ນ 1004)')
  }
  if (db.customers.some(c => c.code === code)) {
    throw apiError(400, `ລະຫັດລູກຄ້າ ${code} ມີໃນລະບົບແລ້ວ`)
  }

  db.seq.customers += 1
  const item = {
    id: db.seq.customers,
    code,
    name,
    phone: (body?.phone || '').trim(),
    address: (body?.address || '').trim(),
    type: (body?.type === 'garage' ? 'garage' : 'retail') as 'retail' | 'garage',
    credit_limit: Number(body?.credit_limit || 0),
    credit_balance: 0,
    loyalty_points: 0
  }
  db.customers.push(item)
  await saveDB(event, db)
  return {
    data: {
      ...item,
      total_visits: 0,
      total_spent: 0
    }
  }
})
