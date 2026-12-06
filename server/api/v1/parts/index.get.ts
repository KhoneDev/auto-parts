export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event)
  const hideCost = claims.role === 'cashier'
  const query = getQuery(event)
  const q = String(query.q || '').trim().toLowerCase()
  const categoryId = query.category_id ? Number(query.category_id) : 0
  const vehicleId = query.vehicle_id ? Number(query.vehicle_id) : 0
  const lowStock = String(query.low_stock || '') === 'true' || String(query.low_stock || '') === '1'

  const db = await loadDB(event)
  let list = db.parts.filter(p => p.is_active)

  if (q) {
    list = list.filter(p =>
      p.name.toLowerCase().includes(q)
      || p.sku.toLowerCase().includes(q)
      || p.oem_number.toLowerCase().includes(q)
      || p.barcode.toLowerCase().includes(q)
      || p.rack_location.toLowerCase().includes(q)
    )
  }

  if (categoryId > 0) {
    list = list.filter(p => p.category_id === categoryId)
  }

  if (vehicleId > 0) {
    list = list.filter(p => (p.vehicle_ids || []).includes(vehicleId))
  }

  if (lowStock) {
    list = list.filter(p => p.stock_qty <= p.min_stock)
  }

  list = [...list].sort((a, b) => b.id - a.id)

  return {
    data: list.map(p => hydratePart(db, p, hideCost))
  }
})
