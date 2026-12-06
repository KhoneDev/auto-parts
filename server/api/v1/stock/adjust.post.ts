export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event, ['admin', 'stock'])
  const body = await readBody<{
    part_id?: number
    type?: 'in' | 'out' | 'adjust' | 'return'
    qty?: number
    qty_change?: number
    note?: string
  }>(event)

  const partId = Number(body?.part_id || 0)
  const db = await loadDB(event)
  const part = db.parts.find(p => p.id === partId && p.is_active)
  if (!part) throw apiError(404, 'ບໍ່ພົບຂໍ້ມູນອາໄຫຼ່')

  const type = (['in', 'out', 'adjust', 'return'].includes(String(body?.type)) ? body?.type : 'adjust') as 'in' | 'out' | 'adjust' | 'return'
  const rawQty = body?.qty_change !== undefined ? Number(body.qty_change) : Number(body?.qty || 0)
  if (!rawQty) throw apiError(400, 'ກະລຸນາປ້ອນຈຳນວນທີ່ຕ້ອງການປັບ')

  const qtyBefore = part.stock_qty
  let qtyChange = rawQty
  if (type === 'out' && qtyChange > 0) qtyChange = -qtyChange
  if ((type === 'in' || type === 'return') && qtyChange < 0) qtyChange = Math.abs(qtyChange)

  const qtyAfter = qtyBefore + qtyChange
  if (qtyAfter < 0) throw apiError(400, 'ສະຕັອກຄົງເຫຼືອບໍ່ສາມາດຕິດລົບໄດ້')

  const now = new Date().toISOString()
  part.stock_qty = qtyAfter
  part.updated_at = now

  db.seq.stock_movements += 1
  const movement = {
    id: db.seq.stock_movements,
    part_id: part.id,
    user_id: claims.user_id,
    type,
    qty_change: qtyChange,
    qty_before: qtyBefore,
    qty_after: qtyAfter,
    reference_type: 'manual',
    reference_id: null,
    note: (body?.note || 'ປັບປຸງສະຕັອກດ້ວຍຕົນເອງ').trim(),
    created_at: now
  }
  db.stock_movements.push(movement)
  await saveDB(event, db)

  return { data: hydrateMovement(db, movement) }
})
