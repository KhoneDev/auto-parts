export default defineEventHandler(async (event) => {
  await requireAuth(event, ['admin', 'stock'])
  const form = await readMultipartFormData(event)
  const file = form?.find(f => f.name === 'file') || form?.[0]

  if (!file || !file.data) {
    throw apiError(400, 'ກະລຸນາເລືອກໄຟລ໌ຮູບພາບ')
  }

  if (file.data.byteLength > 2 * 1024 * 1024) {
    throw apiError(400, 'ຂະໜາດຮູບພາບຕ້ອງບໍ່ເກີນ 2MB')
  }

  const mime = file.type || 'image/png'
  let binary = ''
  const bytes = new Uint8Array(file.data)
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!)
  }
  const base64 = btoa(binary)
  return {
    url: `data:${mime};base64,${base64}`
  }
})
