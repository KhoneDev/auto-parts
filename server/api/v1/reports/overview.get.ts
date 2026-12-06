export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const query = getQuery(event)
  const now = new Date()
  const defaultFrom = `${now.toISOString().slice(0, 7)}-01`
  const defaultTo = now.toISOString().slice(0, 10)
  const from = String(query.from || defaultFrom).trim()
  const to = String(query.to || defaultTo).trim()

  const db = await loadDB(event)

  const filteredSales = db.sales.filter((s) => {
    if (s.status === 'cancelled') return false
    const day = (s.created_at || '').slice(0, 10)
    return day >= from && day <= to
  })

  const filteredPurchases = db.purchases.filter((po) => {
    if (po.status === 'cancelled') return false
    const day = (po.created_at || '').slice(0, 10)
    return day >= from && day <= to
  })

  let totalSales = 0
  let totalCost = 0

  const cashflow = {
    income_cash_lak: 0,
    income_transfer_lak: 0,
    income_cash_thb: 0,
    income_transfer_thb: 0,
    income_credit_lak: 0,
    expense_cash_lak: 0,
    expense_transfer_lak: 0,
    expense_cash_thb: 0,
    expense_transfer_thb: 0
  }

  const partAgg = new Map<number, {
    part_id: number
    part_name: string
    sku: string
    image_url: string
    total_qty: number
    revenue: number
    profit: number
  }>()

  for (const s of filteredSales) {
    totalSales += s.total_amount
    const lakPart = s.total_lak || (s.currency === 'THB' ? 0 : s.total_amount)
    const thbPart = s.total_thb || (s.currency === 'THB' ? s.total_amount : 0)

    if (s.payment_method === 'cash') {
      cashflow.income_cash_lak += lakPart
      cashflow.income_cash_thb += thbPart
    } else if (s.payment_method === 'transfer') {
      cashflow.income_transfer_lak += lakPart
      cashflow.income_transfer_thb += thbPart
    } else {
      cashflow.income_credit_lak += s.total_amount
    }

    for (const item of s.items || []) {
      const lineCost = item.cost_price * item.qty
      totalCost += lineCost
      const part = db.parts.find(p => p.id === item.part_id)
      const prev = partAgg.get(item.part_id) || {
        part_id: item.part_id,
        part_name: part?.name || `Part #${item.part_id}`,
        sku: part?.sku || '-',
        image_url: part?.image_url || '',
        total_qty: 0,
        revenue: 0,
        profit: 0
      }
      prev.total_qty += item.qty
      prev.revenue += item.subtotal
      prev.profit += Math.max(0, item.subtotal - lineCost)
      partAgg.set(item.part_id, prev)
    }
  }

  let totalPurchases = 0
  for (const po of filteredPurchases) {
    totalPurchases += po.total_amount
    if (po.currency === 'THB') {
      if (po.payment_method === 'transfer') cashflow.expense_transfer_thb += po.total_amount
      else cashflow.expense_cash_thb += po.total_amount
    } else {
      if (po.payment_method === 'transfer') cashflow.expense_transfer_lak += po.total_amount
      else cashflow.expense_cash_lak += po.total_amount
    }
  }

  const activeParts = db.parts.filter(p => p.is_active)
  const inventoryCostValue = activeParts.reduce((sum, p) => sum + p.cost_price * p.stock_qty, 0)
  const inventoryRetailValue = activeParts.reduce((sum, p) => sum + p.retail_price * p.stock_qty, 0)

  const topParts = Array.from(partAgg.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10)

  return {
    from,
    to,
    total_sales: totalSales,
    total_orders: filteredSales.length,
    total_cost: totalCost,
    gross_profit: Math.max(0, totalSales - totalCost),
    total_purchases: totalPurchases,
    inventory_cost_value: inventoryCostValue,
    inventory_retail_value: inventoryRetailValue,
    cashflow,
    top_parts: topParts
  }
})
