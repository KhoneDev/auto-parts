export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin'])
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody<{
    code?: string
    name?: string
    type?: 'percent' | 'fixed'
    value?: number
    min_order_amount?: number
    start_date?: string
    end_date?: string
    is_active?: boolean
  }>(event)

  const db = await loadDB(event)
  const promo = (db.promotions || []).find(p => p.id === id)
  if (!promo) throw apiError(404, 'ບໍ່ພົບຂໍ້ມູນໂປຣໂມຊັ່ນ')

  if (body?.code !== undefined) {
    const nextCode = body.code.trim().toUpperCase()
    if (!nextCode) throw apiError(400, 'ກະລຸນາປ້ອນລະຫັດໂປຣໂມຊັ່ນ')
    if (nextCode !== promo.code && (db.promotions || []).some(p => p.id !== id && p.code.toUpperCase() === nextCode)) {
      throw apiError(400, `ລະຫັດໂປຣໂມຊັ່ນ "${nextCode}" ມີໃນລະບົບແລ້ວ`)
    }
    promo.code = nextCode
  }
  if (body?.name !== undefined) promo.name = body.name.trim()
  if (body?.type !== undefined) promo.type = body.type === 'fixed' ? 'fixed' : 'percent'
  if (body?.value !== undefined) promo.value = Math.max(0, Number(body.value))
  if (body?.min_order_amount !== undefined) promo.min_order_amount = Math.max(0, Number(body.min_order_amount))
  if (body?.start_date !== undefined) promo.start_date = body.start_date.trim()
  if (body?.end_date !== undefined) promo.end_date = body.end_date.trim()
  if (body?.is_active !== undefined) promo.is_active = Boolean(body.is_active)

  await saveDB(event, db)
  return { data: promo }
})
