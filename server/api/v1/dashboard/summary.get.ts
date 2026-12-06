export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event)
  const hideCost = claims.role === 'cashier'
  const query = getQuery(event)
  const period = (['day', 'month', 'year'].includes(String(query.period)) ? String(query.period) : 'day') as 'day' | 'month' | 'year'

  const db = await loadDB(event)
  const now = new Date()
  const todayStr = now.toISOString().slice(0, 10)
  const monthStr = now.toISOString().slice(0, 7)
  const yearStr = String(now.getFullYear())

  const activeSales = db.sales.filter(s => s.status !== 'cancelled')

  const calcProfit = (s: typeof activeSales[number]) => {
    if (hideCost) return 0
    const cost = (s.items || []).reduce((sum, item) => sum + item.cost_price * item.qty, 0)
    return Math.max(0, s.total_amount - cost)
  }

  let todaySales = 0
  let todayProfit = 0
  let todayCount = 0
  let monthSales = 0
  let monthProfit = 0
  let monthCount = 0
  let yearSales = 0
  let yearProfit = 0
  let yearCount = 0

  for (const s of activeSales) {
    const created = s.created_at || ''
    const profit = calcProfit(s)
    if (created.startsWith(todayStr)) {
      todaySales += s.total_amount
      todayProfit += profit
      todayCount += 1
    }
    if (created.startsWith(monthStr)) {
      monthSales += s.total_amount
      monthProfit += profit
      monthCount += 1
    }
    if (created.startsWith(yearStr)) {
      yearSales += s.total_amount
      yearProfit += profit
      yearCount += 1
    }
  }

  const monthPurchases = db.purchases
    .filter(po => po.status !== 'cancelled' && (po.created_at || '').startsWith(monthStr))
    .reduce((sum, po) => sum + po.total_amount, 0)

  const activeParts = db.parts.filter(p => p.is_active)
  const lowStockParts = activeParts
    .filter(p => p.stock_qty <= p.min_stock)
    .sort((a, b) => a.stock_qty - b.stock_qty)
    .slice(0, 10)
    .map(p => hydratePart(db, p, hideCost))

  const inventoryValue = hideCost
    ? 0
    : activeParts.reduce((sum, p) => sum + p.cost_price * p.stock_qty, 0)

  // Chart series
  const chartSeries: Array<{ label: string, sales: number, profit: number, orders: number }> = []
  if (period === 'day') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(now.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
      const daySalesList = activeSales.filter(s => (s.created_at || '').startsWith(key))
      chartSeries.push({
        label,
        sales: daySalesList.reduce((sum, s) => sum + s.total_amount, 0),
        profit: daySalesList.reduce((sum, s) => sum + calcProfit(s), 0),
        orders: daySalesList.length
      })
    }
  } else if (period === 'month') {
    const year = now.getFullYear()
    for (let m = 0; m < 12; m++) {
      const key = `${year}-${String(m + 1).padStart(2, '0')}`
      const label = `ດ.${m + 1}`
      const mSalesList = activeSales.filter(s => (s.created_at || '').startsWith(key))
      chartSeries.push({
        label,
        sales: mSalesList.reduce((sum, s) => sum + s.total_amount, 0),
        profit: mSalesList.reduce((sum, s) => sum + calcProfit(s), 0),
        orders: mSalesList.length
      })
    }
  } else {
    const curYear = now.getFullYear()
    for (let y = curYear - 4; y <= curYear; y++) {
      const key = String(y)
      const ySalesList = activeSales.filter(s => (s.created_at || '').startsWith(key))
      chartSeries.push({
        label: key,
        sales: ySalesList.reduce((sum, s) => sum + s.total_amount, 0),
        profit: ySalesList.reduce((sum, s) => sum + calcProfit(s), 0),
        orders: ySalesList.length
      })
    }
  }

  // Payment breakdown for selected period
  const periodPrefix = period === 'day' ? todayStr : period === 'month' ? monthStr : yearStr
  const periodSales = activeSales.filter(s => (s.created_at || '').startsWith(periodPrefix))
  const methods: Array<'cash' | 'transfer' | 'credit'> = ['cash', 'transfer', 'credit']
  const paymentBreakdown = methods.map((method) => {
    const matched = periodSales.filter(s => s.payment_method === method)
    return {
      method,
      amount: matched.reduce((sum, s) => sum + s.total_amount, 0),
      count: matched.length
    }
  })

  const recentSales = [...db.sales]
    .sort((a, b) => b.id - a.id)
    .slice(0, 8)
    .map(s => hydrateSale(db, s, hideCost))

  return {
    period,
    today_sales: todaySales,
    today_profit: todayProfit,
    today_count: todayCount,
    month_sales: monthSales,
    month_profit: monthProfit,
    month_count: monthCount,
    year_sales: yearSales,
    year_profit: yearProfit,
    year_count: yearCount,
    month_purchases: monthPurchases,
    total_parts: activeParts.length,
    low_stock_count: activeParts.filter(p => p.stock_qty <= p.min_stock).length,
    inventory_value: inventoryValue,
    chart_series: chartSeries,
    payment_breakdown: paymentBreakdown,
    low_stock_parts: lowStockParts,
    recent_sales: recentSales
  }
})
