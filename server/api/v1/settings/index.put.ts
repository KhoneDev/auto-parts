export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const body = await readBody<{
    vat_enabled?: boolean
    vat_rate?: number
    discount_enabled?: boolean
    max_discount_pct?: number
  }>(event)

  const db = await loadDB(event)
  const current = db.settings || {
    vat_enabled: false,
    vat_rate: 10,
    discount_enabled: true,
    max_discount_pct: 20,
    updated_at: new Date().toISOString()
  }

  const vatRate = body?.vat_rate !== undefined ? Math.min(50, Math.max(0, Number(body.vat_rate))) : current.vat_rate
  const maxDisc = body?.max_discount_pct !== undefined ? Math.min(100, Math.max(0, Number(body.max_discount_pct))) : current.max_discount_pct

  db.settings = {
    vat_enabled: body?.vat_enabled !== undefined ? Boolean(body.vat_enabled) : current.vat_enabled,
    vat_rate: vatRate,
    discount_enabled: body?.discount_enabled !== undefined ? Boolean(body.discount_enabled) : current.discount_enabled,
    max_discount_pct: maxDisc,
    updated_at: new Date().toISOString()
  }

  await saveDB(event, db)
  return { data: db.settings }
})
