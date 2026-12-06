export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event, ['admin', 'cashier'])
  const id = Number(getRouterParam(event, 'id'))
  const db = await loadDB(event)
  const sale = db.sales.find(s => s.id === id)
  if (!sale) throw apiError(404, 'ບໍ່ພົບໃບບິນຂາຍ')
  if (sale.status === 'cancelled') throw apiError(400, 'ໃບບິນນີ້ຖືກຍົກເລີກແລ້ວ')

  const now = new Date().toISOString()
  sale.status = 'cancelled'

  for (const item of sale.items || []) {
    const part = db.parts.find(p => p.id === item.part_id)
    if (!part) continue
    const qtyBefore = part.stock_qty
    part.stock_qty += item.qty
    part.updated_at = now

    db.seq.stock_movements += 1
    db.stock_movements.push({
      id: db.seq.stock_movements,
      part_id: part.id,
      user_id: claims.user_id,
      type: 'return',
      qty_change: item.qty,
      qty_before: qtyBefore,
      qty_after: part.stock_qty,
      reference_type: 'sale_cancel',
      reference_id: sale.id,
      note: `ຍົກເລີກບິນ ${sale.invoice_no} (ຄືນສະຕັອກອັດຕະໂນມັດ)`,
      created_at: now
    })
  }

  await saveDB(event, db)
  return { data: hydrateSale(db, sale, claims.role === 'cashier') }
})
