export default defineEventHandler(async (event) => {
  const claims = await requireAuth(event, ['admin', 'stock'])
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
    stock_qty?: number
    min_stock?: number
    image_url?: string
    vehicle_ids?: number[]
  }>(event)

  const name = (body?.name || '').trim()
  const sku = (body?.sku || '').trim()
  if (!name || !sku) {
    throw apiError(400, 'ກະລຸນາປ້ອນຊື່ອາໄຫຼ່ ແລະ ລະຫັດ SKU')
  }

  const db = await loadDB(event)
  if (db.parts.some(p => p.is_active && p.sku.toLowerCase() === sku.toLowerCase())) {
    throw apiError(400, `ລະຫັດ SKU "${sku}" ມີໃນລະບົບແລ້ວ`)
  }

  const now = new Date().toISOString()
  db.seq.parts += 1
  const newPart = {
    id: db.seq.parts,
    sku,
    oem_number: (body?.oem_number || '').trim(),
    barcode: (body?.barcode || '').trim(),
    name,
    category_id: body?.category_id ? Number(body.category_id) : null,
    brand_id: body?.brand_id ? Number(body.brand_id) : null,
    unit: (body?.unit || 'ອັນ').trim(),
    rack_location: (body?.rack_location || '').trim(),
    currency: (body?.currency === 'THB' ? 'THB' : 'LAK') as 'LAK' | 'THB',
    cost_price: Number(body?.cost_price || 0),
    retail_price: Number(body?.retail_price || 0),
    wholesale_price: Number(body?.wholesale_price || 0),
    stock_qty: Number(body?.stock_qty || 0),
    min_stock: Number(body?.min_stock || 0),
    image_url: (body?.image_url || '').trim(),
    is_active: true,
    vehicle_ids: Array.isArray(body?.vehicle_ids) ? body.vehicle_ids.map(Number).filter(Boolean) : [],
    updated_at: now
  }

  db.parts.push(newPart)

  if (newPart.stock_qty > 0) {
    db.seq.stock_movements += 1
    db.stock_movements.push({
      id: db.seq.stock_movements,
      part_id: newPart.id,
      user_id: claims.user_id,
      type: 'in',
      qty_change: newPart.stock_qty,
      qty_before: 0,
      qty_after: newPart.stock_qty,
      reference_type: 'initial',
      reference_id: newPart.id,
      note: 'ເພີ່ມສິນຄ້າໃໝ່ເຂົ້າຄັງ',
      created_at: now
    })
  }

  await saveDB(event, db)
  return { data: hydratePart(db, newPart) }
})
