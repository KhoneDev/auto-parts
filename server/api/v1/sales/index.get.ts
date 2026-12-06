export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event)
  const hideCost = claims.role === 'cashier'
  const query = getQuery(event)
  const q = String(query.q || '').trim().toLowerCase()
  const status = String(query.status || '').trim()
  const customerId = query.customer_id ? Number(query.customer_id) : 0
  const from = String(query.from || '').trim()
  const to = String(query.to || '').trim()

  const db = await loadDB(event)
  let list = [...db.sales]

  if (status) {
    list = list.filter(s => s.status === status)
  }

  if (customerId > 0) {
    list = list.filter(s => s.customer_id === customerId)
  }

  if (from) {
    list = list.filter(s => (s.created_at || '').slice(0, 10) >= from)
  }

  if (to) {
    list = list.filter(s => (s.created_at || '').slice(0, 10) <= to)
  }

  if (q) {
    list = list.filter((s) => {
      const cust = s.customer_id ? db.customers.find(c => c.id === s.customer_id) : undefined
      return (
        s.invoice_no.toLowerCase().includes(q)
        || (cust?.name || '').toLowerCase().includes(q)
        || (cust?.code || '').toLowerCase().includes(q)
        || (cust?.phone || '').toLowerCase().includes(q)
      )
    })
  }

  list.sort((a, b) => b.id - a.id)

  return {
    data: list.map(s => hydrateSale(db, s, hideCost))
  }
})
