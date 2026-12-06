export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const body = await readBody<{
    code?: string
    name?: string
    type?: 'percent' | 'fixed'
    value?: number
    min_order_amount?: number
    start_date?: string
    end_date?: string
    is_active?: boolean
  }>(event)

  const code = (body?.code || '').trim().toUpperCase()
  const name = (body?.name || '').trim()
  const value = Number(body?.value || 0)

  if (!code || !name || value <= 0) {
    throw apiError(400, 'ກະລຸນາປ້ອນລະຫັດ, ຊື່ໂປຣໂມຊັ່ນ ແລະ ມູນຄ່າສ່ວນຫຼຸດ')
  }

  const db = await loadDB(event)
  db.promotions = db.promotions || []
  if (db.promotions.some(p => p.code.toUpperCase() === code)) {
    throw apiError(400, `ລະຫັດໂປຣໂມຊັ່ນ "${code}" ມີໃນລະບົບແລ້ວ`)
  }

  const nextId = Math.max(db.seq.promotions || 0, ...db.promotions.map(p => p.id), 0) + 1
  db.seq.promotions = nextId

  const now = new Date().toISOString()
  const item = {
    id: nextId,
    code,
    name,
    type: (body?.type === 'fixed' ? 'fixed' : 'percent') as 'percent' | 'fixed',
    value,
    min_order_amount: Math.max(0, Number(body?.min_order_amount || 0)),
    start_date: (body?.start_date || now.slice(0, 10)).trim(),
    end_date: (body?.end_date || '').trim(),
    is_active: body?.is_active !== false,
    created_at: now
  }

  db.promotions.push(item)
  await saveDB(event, db)
  return { data: item }
})
