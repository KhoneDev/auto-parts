export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event, ['admin', 'stock'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const po = db.purchases.find(p => p.id === id)
  if (!po) throw apiError(404, 'ບໍ່ພົບໃບສັ່ງຊື້')
  if (po.status === 'received') throw apiError(400, 'ໃບສັ່ງຊື້ນີ້ໄດ້ຮັບສິນຄ້າແລ້ວ')
  if (po.status === 'cancelled') throw apiError(400, 'ໃບສັ່ງຊື້ນີ້ຖືກຍົກເລີກແລ້ວ')

  const now = new Date().toISOString()
  po.status = 'received'
  po.received_at = now

  for (const item of po.items) {
    const part = db.parts.find(p => p.id === item.part_id)
    if (!part) continue
    const qtyBefore = part.stock_qty
    part.stock_qty += item.qty
    if (item.unit_cost > 0) part.cost_price = item.unit_cost
    if (item.retail_price && item.retail_price > 0) part.retail_price = item.retail_price
    if (item.wholesale_price && item.wholesale_price > 0) part.wholesale_price = item.wholesale_price
    part.updated_at = now

    db.seq.stock_movements += 1
    db.stock_movements.push({
      id: db.seq.stock_movements,
      part_id: part.id,
      user_id: claims.user_id,
      type: 'in',
      qty_change: item.qty,
      qty_before: qtyBefore,
      qty_after: part.stock_qty,
      reference_type: 'purchase',
      reference_id: po.id,
      note: `ຮັບສິນຄ້າເຂົ້າຄັງ (${po.po_number})`,
      created_at: now
    })
  }

  await saveDB(event, db)
  return { data: hydratePurchase(db, po) }
})
