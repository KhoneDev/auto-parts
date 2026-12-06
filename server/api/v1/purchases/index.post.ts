export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event, ['admin', 'stock'])
  const body = await readBody<{
    supplier_id?: number
    supplier_invoice_no?: string
    shipping_cost?: number
    discount?: number
    payment_method?: 'cash' | 'transfer' | 'credit'
    currency?: 'LAK' | 'THB'
    payment_status?: 'unpaid' | 'partial' | 'paid'
    note?: string
    receive_now?: boolean
    items?: Array<{
      part_id: number
      qty: number
      unit_cost: number
      retail_price?: number
      wholesale_price?: number
    }>
  }>(event)

  if (!body?.supplier_id || !Array.isArray(body?.items) || body.items.length === 0) {
    throw apiError(400, 'ກະລຸນາເລືອກຜູ້ສະໜອງ ແລະ ລາຍການອາໄຫຼ່')
  }

  const db = await loadDB(event)
  const supplier = db.suppliers.find(s => s.id === Number(body.supplier_id))
  if (!supplier) {
    throw apiError(404, 'ບໍ່ພົບຂໍ້ມູນຜູ້ສະໜອງ')
  }

  const now = new Date().toISOString()
  db.seq.purchases += 1
  const poId = db.seq.purchases
  const poNumber = `PO-${now.slice(0, 10).replace(/-/g, '')}-${String(poId).padStart(4, '0')}`

  let subtotal = 0
  const poItems = []
  for (const row of body.items) {
    const qty = Number(row.qty || 0)
    const unitCost = Number(row.unit_cost || 0)
    if (qty <= 0) throw apiError(400, 'ຈຳນວນສິນຄ້າຕ້ອງຫຼາຍກວ່າ 0')
    const part = db.parts.find(p => p.id === Number(row.part_id))
    if (!part) throw apiError(404, 'ບໍ່ພົບອາໄຫຼ່ໃນລາຍການ')
    const lineSub = qty * unitCost
    subtotal += lineSub
    db.seq.purchase_items += 1
    poItems.push({
      id: db.seq.purchase_items,
      purchase_order_id: poId,
      part_id: part.id,
      qty,
      unit_cost: unitCost,
      retail_price: row.retail_price !== undefined ? Number(row.retail_price) : undefined,
      wholesale_price: row.wholesale_price !== undefined ? Number(row.wholesale_price) : undefined,
      subtotal: lineSub
    })
  }

  const shippingCost = Number(body.shipping_cost || 0)
  const discount = Number(body.discount || 0)
  const totalAmount = Math.max(0, subtotal + shippingCost - discount)
  const receiveNow = Boolean(body.receive_now)

  const po = {
    id: poId,
    po_number: poNumber,
    supplier_invoice_no: (body.supplier_invoice_no || '').trim(),
    supplier_id: supplier.id,
    user_id: claims.user_id,
    subtotal,
    shipping_cost: shippingCost,
    discount,
    total_amount: totalAmount,
    payment_method: (['cash', 'transfer', 'credit'].includes(String(body.payment_method)) ? body.payment_method : 'cash') as 'cash' | 'transfer' | 'credit',
    currency: (body.currency === 'THB' ? 'THB' : 'LAK') as 'LAK' | 'THB',
    payment_status: (['unpaid', 'partial', 'paid'].includes(String(body.payment_status)) ? body.payment_status : 'paid') as 'unpaid' | 'partial' | 'paid',
    status: (receiveNow ? 'received' : 'ordered') as 'ordered' | 'received',
    note: (body.note || '').trim(),
    items: poItems,
    ordered_at: now,
    received_at: receiveNow ? now : null,
    created_at: now
  }

  db.purchases.push(po)

  if (receiveNow) {
    for (const item of po.items) {
      const part = db.parts.find(p => p.id === item.part_id)
      if (!part) continue
      const qtyBefore = part.stock_qty
      part.stock_qty += item.qty
      const oldCost = part.cost_price
      const oldRetail = part.retail_price
      const oldWholesale = part.wholesale_price
      const nextRetail = item.retail_price && item.retail_price > 0 ? item.retail_price : part.retail_price
      const nextWholesale = item.wholesale_price && item.wholesale_price > 0 ? item.wholesale_price : part.wholesale_price

      if (oldCost !== item.unit_cost || oldRetail !== nextRetail || oldWholesale !== nextWholesale) {
        db.seq.price_histories += 1
        db.price_histories.push({
          id: db.seq.price_histories,
          part_id: part.id,
          user_id: claims.user_id,
          old_cost_price: oldCost,
          new_cost_price: item.unit_cost,
          old_retail_price: oldRetail,
          new_retail_price: nextRetail,
          old_wholesale_price: oldWholesale,
          new_wholesale_price: nextWholesale,
          reason: `ຊື້ເຂົ້າຮ້ານ ${po.po_number}`,
          created_at: now
        })
      }

      part.cost_price = item.unit_cost
      part.retail_price = nextRetail
      part.wholesale_price = nextWholesale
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
  }

  await saveDB(event, db)
  return { data: hydratePurchase(db, po) }
})
