export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event, ['admin', 'stock'])
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody<{
    sku?: string
    oem_number?: string
    barcode?: string
    name?: string
    category_id?: number | null
    brand_id?: number | null
    unit?: string
    rack_location?: string
    currency?: 'LAK' | 'THB'
    cost_price?: number
    retail_price?: number
    wholesale_price?: number
    min_stock?: number
    image_url?: string
    vehicle_ids?: number[]
    price_reason?: string
  }>(event)

  const db = await loadDB(event)
  const part = db.parts.find(p => p.id === id && p.is_active)
  if (!part) {
    throw apiError(404, 'ບໍ່ພົບຂໍ້ມູນອາໄຫຼ່')
  }

  const nextSku = body?.sku !== undefined ? body.sku.trim() : part.sku
  if (nextSku.toLowerCase() !== part.sku.toLowerCase() && db.parts.some(p => p.is_active && p.id !== id && p.sku.toLowerCase() === nextSku.toLowerCase())) {
    throw apiError(400, `ລະຫັດ SKU "${nextSku}" ມີໃນລະບົບແລ້ວ`)
  }

  const oldCost = part.cost_price
  const oldRetail = part.retail_price
  const oldWholesale = part.wholesale_price

  const newCost = body?.cost_price !== undefined ? Number(body.cost_price) : part.cost_price
  const newRetail = body?.retail_price !== undefined ? Number(body.retail_price) : part.retail_price
  const newWholesale = body?.wholesale_price !== undefined ? Number(body.wholesale_price) : part.wholesale_price
  const now = new Date().toISOString()

  if (oldCost !== newCost || oldRetail !== newRetail || oldWholesale !== newWholesale) {
    db.seq.price_histories += 1
    db.price_histories.push({
      id: db.seq.price_histories,
      part_id: part.id,
      user_id: claims.user_id,
      old_cost_price: oldCost,
      new_cost_price: newCost,
      old_retail_price: oldRetail,
      new_retail_price: newRetail,
      old_wholesale_price: oldWholesale,
      new_wholesale_price: newWholesale,
      reason: (body?.price_reason || 'ແກ້ໄຂລາຄາອາໄຫຼ່').trim(),
      created_at: now
    })
  }

  part.sku = nextSku
  if (body?.oem_number !== undefined) part.oem_number = body.oem_number.trim()
  if (body?.barcode !== undefined) part.barcode = body.barcode.trim()
  if (body?.name !== undefined) part.name = body.name.trim()
  if (body?.category_id !== undefined) part.category_id = body.category_id ? Number(body.category_id) : null
  if (body?.brand_id !== undefined) part.brand_id = body.brand_id ? Number(body.brand_id) : null
  if (body?.unit !== undefined) part.unit = body.unit.trim()
  if (body?.rack_location !== undefined) part.rack_location = body.rack_location.trim()
  if (body?.currency !== undefined) part.currency = body.currency === 'THB' ? 'THB' : 'LAK'
  part.cost_price = newCost
  part.retail_price = newRetail
  part.wholesale_price = newWholesale
  if (body?.min_stock !== undefined) part.min_stock = Number(body.min_stock)
  if (body?.image_url !== undefined) part.image_url = body.image_url.trim()
  if (Array.isArray(body?.vehicle_ids)) part.vehicle_ids = body.vehicle_ids.map(Number).filter(Boolean)
  part.updated_at = now

  await saveDB(event, db)
  return { data: hydratePart(db, part) }
})
