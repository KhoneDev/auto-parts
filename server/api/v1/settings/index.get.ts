export default defineEventHandler(async (event) => {
  await requireAuth(event)
  const db = await loadDB(event)
  return {
    data: db.settings || {
      vat_enabled: false,
      vat_rate: 10,
      discount_enabled: true,
      max_discount_pct: 20,
      updated_at: new Date().toISOString()
    }
  }
})
