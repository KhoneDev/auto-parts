export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event, ['admin', 'cashier'])
  const body = await readBody<{
    customer_id?: number | null
    price_mode?: 'retail' | 'wholesale'
    discount?: number
    redeem_points?: number
    paid_amount?: number
    payment_method?: 'cash' | 'transfer' | 'credit'
    currency?: 'LAK' | 'THB'
    note?: string
    items?: Array<{
      part_id: number
      qty: number
      unit_price?: number
      discount?: number
    }>
  }>(event)

  if (!Array.isArray(body?.items) || body.items.length === 0) {
    throw apiError(400, 'ກະລຸນາເພີ່ມສິນຄ້າລົງກະຕ່າກ່ອນຊຳລະເງິນ')
  }

  const db = await loadDB(event)
  const priceMode = body.price_mode === 'wholesale' ? 'wholesale' : 'retail'
  const customer = body.customer_id ? db.customers.find(c => c.id === Number(body.customer_id)) : undefined

  const now = new Date().toISOString()
  db.seq.sales += 1
  const saleId = db.seq.sales
  const invoiceNo = `INV-${now.slice(0, 10).replace(/-/g, '')}-${String(saleId).padStart(4, '0')}`

  let subtotal = 0
  let totalLak = 0
  let totalThb = 0
  const saleItems = []

  // Validate stock first
  for (const row of body.items) {
    const qty = Number(row.qty || 0)
    if (qty <= 0) throw apiError(400, 'ຈຳນວນສິນຄ້າຕ້ອງຫຼາຍກວ່າ 0')
    const part = db.parts.find(p => p.id === Number(row.part_id) && p.is_active)
    if (!part) throw apiError(404, 'ບໍ່ພົບສິນຄ້າໃນລະບົບ')
    if (part.stock_qty < qty) {
      throw apiError(400, `ສິນຄ້າ "${part.name}" ມີສະຕັອກພຽງ ${part.stock_qty} ${part.unit}`)
    }
  }

  for (const row of body.items) {
    const qty = Number(row.qty)
    const part = db.parts.find(p => p.id === Number(row.part_id) && p.is_active)!
    const serverUnitPrice = priceMode === 'wholesale'
      ? Number(part.wholesale_price || part.retail_price)
      : Number(part.retail_price)
    const itemDiscount = Math.max(0, Number(row.discount || 0))
    const lineSub = Math.max(0, serverUnitPrice * qty - itemDiscount)
    const itemCurrency = part.currency || 'LAK'

    subtotal += lineSub
    if (itemCurrency === 'THB') totalThb += lineSub
    else totalLak += lineSub

    db.seq.sale_items += 1
    saleItems.push({
      id: db.seq.sale_items,
      sale_id: saleId,
      part_id: part.id,
      qty,
      currency: itemCurrency,
      unit_price: serverUnitPrice,
      cost_price: part.cost_price,
      discount: itemDiscount,
      subtotal: lineSub
    })

    const qtyBefore = part.stock_qty
    part.stock_qty -= qty
    part.updated_at = now

    db.seq.stock_movements += 1
    db.stock_movements.push({
      id: db.seq.stock_movements,
      part_id: part.id,
      user_id: claims.user_id,
      type: 'out',
      qty_change: -qty,
      qty_before: qtyBefore,
      qty_after: part.stock_qty,
      reference_type: 'sale',
      reference_id: saleId,
      note: `ຂາຍໜ້າຮ້ານ (${invoiceNo})`,
      created_at: now
    })
  }

  // Loyalty points redeem
  let redeemUsed = 0
  const requestedRedeem = Math.max(0, Number(body.redeem_points || 0))
  if (customer && requestedRedeem > 0) {
    redeemUsed = Math.min(requestedRedeem, customer.loyalty_points || 0, subtotal)
    customer.loyalty_points = Math.max(0, (customer.loyalty_points || 0) - redeemUsed)
  }

  const billDiscount = Math.max(0, Number(body.discount || 0)) + redeemUsed
  const totalAmount = Math.max(0, subtotal - billDiscount)

  // Adjust LAK total by bill discount if LAK items exist
  if (totalLak > 0 && billDiscount > 0) {
    totalLak = Math.max(0, totalLak - billDiscount)
  } else if (totalThb > 0 && billDiscount > 0) {
    totalThb = Math.max(0, totalThb - billDiscount)
  }

  let saleCurrency: 'LAK' | 'THB' | 'MIXED' = 'LAK'
  if (totalLak > 0 && totalThb > 0) saleCurrency = 'MIXED'
  else if (totalThb > 0) saleCurrency = 'THB'

  const paymentMethod = (['cash', 'transfer', 'credit'].includes(String(body.payment_method))
    ? body.payment_method
    : 'cash') as 'cash' | 'transfer' | 'credit'

  const paidAmount = paymentMethod === 'credit'
    ? Math.max(0, Number(body.paid_amount || 0))
    : totalAmount

  let status: 'paid' | 'partial' | 'unpaid' = 'paid'
  if (paymentMethod === 'credit') {
    if (paidAmount <= 0) status = 'unpaid'
    else if (paidAmount < totalAmount) status = 'partial'
    else status = 'paid'
  }

  // Earn 1% loyalty points for non-walkin customers
  if (customer && customer.code !== '1001') {
    const earned = Math.floor(totalAmount * 0.01)
    customer.loyalty_points = (customer.loyalty_points || 0) + earned
    if (paymentMethod === 'credit' && paidAmount < totalAmount) {
      customer.credit_balance = (customer.credit_balance || 0) + (totalAmount - paidAmount)
    }
  }

  const sale = {
    id: saleId,
    invoice_no: invoiceNo,
    customer_id: customer ? customer.id : null,
    user_id: claims.user_id,
    subtotal,
    discount: billDiscount,
    total_amount: totalAmount,
    total_lak: totalLak,
    total_thb: totalThb,
    paid_amount: paidAmount,
    payment_method: paymentMethod,
    currency: saleCurrency,
    status,
    note: (body.note || '').trim(),
    items: saleItems,
    created_at: now
  }

  db.sales.push(sale)
  await saveDB(event, db)

  return { data: hydrateSale(db, sale, claims.role === 'cashier') }
})
