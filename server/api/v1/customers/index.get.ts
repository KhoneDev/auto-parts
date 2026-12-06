export default defineEventHandler(async (event) => {
  await requireAuth(event)
  const db = await loadDB(event)

  const enriched = db.customers.map((c) => {
    const custSales = db.sales.filter(s => s.customer_id === c.id && s.status !== 'cancelled')
    const totalVisits = custSales.length
    const totalSpent = custSales.reduce((sum, s) => sum + s.total_amount, 0)
    return {
      ...c,
      total_visits: totalVisits,
      total_spent: totalSpent
    }
  })

  return { data: enriched }
})
