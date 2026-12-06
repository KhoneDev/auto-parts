export default defineEventHandler(async (event) => {
  await requireAuth(event)
  const db = await loadDB(event)
  return { data: db.categories }
})
