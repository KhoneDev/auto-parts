<script setup lang="ts">
import type { Part, StockMovement } from '~/types'

const { request } = useApi()
const { formatDateTime } = useCurrency()
const toast = useToast()

const movements = ref<StockMovement[]>([])
const parts = ref<Part[]>([])
const loading = ref(false)
const showModal = ref(false)
const saving = ref(false)

const form = reactive({
  part_id: 0,
  type: 'adjust',
  qty_change: 0,
  note: ''
})

const loadData = async () => {
  loading.value = true
  try {
    const [mRes, pRes] = await Promise.all([
      request<{ data: StockMovement[] }>('/stock/movements'),
      request<{ data: Part[] }>('/parts')
    ])
    movements.value = mRes.data || []
    parts.value = pRes.data || []
    if (!form.part_id && parts.value.length) {
      form.part_id = parts.value[0]?.id || 0
    }
  } finally {
    loading.value = false
  }
}

const submitAdjust = async () => {
  saving.value = true
  try {
    await request('/stock/adjust', { method: 'POST', body: form })
    toast.add({ title: 'ປັບຍອດສະຕັອກສຳເລັດ', color: 'success' })
    showModal.value = false
    form.qty_change = 0
    form.note = ''
    await loadData()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ເກີດຂໍ້ຜິດພາດ'
    toast.add({ title: msg, color: 'error' })
  } finally {
    saving.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-bold text-highlighted">
          ປະຫວັດເຄື່ອນໄຫວສະຕັອກ (Stock Audit Trail)
        </h2>
        <p class="text-xs text-muted">
          ຕິດຕາມທຸກການຮັບເຂົ້າ, ຂາຍອອກ, ປັບຍອດ ແລະ ຄືນສິນຄ້າ
        </p>
      </div>
      <UButton icon="i-lucide-sliders-horizontal" label="ປັບຍອດສະຕັອກ" @click="showModal = true" />
    </div>

    <UCard>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-default text-left text-muted">
              <th class="py-3 px-2">
                ວັນທີ / ເວລາ
              </th>
              <th class="py-3 px-2">
                ອາໄຫຼ່
              </th>
              <th class="py-3 px-2 text-center">
                ປະເພດ
              </th>
              <th class="py-3 px-2 text-right">
                ປ່ຽນແປງ
              </th>
              <th class="py-3 px-2 text-right">
                ກ່ອນ → ຫຼັງ
              </th>
              <th class="py-3 px-2">
                ໝາຍເຫດ / ຜູ້ບັນທຶກ
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-default">
            <tr v-if="loading">
              <td colspan="6" class="py-8 text-center text-muted">
                ກຳລັງໂຫຼດ...
              </td>
            </tr>
            <tr v-else-if="!movements.length">
              <td colspan="6" class="py-8 text-center text-muted">
                ຍັງບໍ່ມີປະຫວັດເຄື່ອນໄຫວສະຕັອກ
              </td>
            </tr>
            <tr v-for="m in movements" :key="m.id">
              <td class="py-3 px-2 text-xs text-muted">
                {{ formatDateTime(m.created_at) }}
              </td>
              <td class="py-3 px-2 font-medium text-highlighted">
                {{ m.part?.name }} <span class="text-xs text-muted">({{ m.part?.sku }})</span>
              </td>
              <td class="py-3 px-2 text-center">
                <UBadge
                  size="xs"
                  :color="m.type === 'in' ? 'success' : m.type === 'out' ? 'error' : 'warning'"
                  variant="subtle"
                >
                  {{ m.type.toUpperCase() }}
                </UBadge>
              </td>
              <td class="py-3 px-2 text-right font-bold" :class="m.qty_change >= 0 ? 'text-success' : 'text-error'">
                {{ m.qty_change > 0 ? `+${m.qty_change}` : m.qty_change }}
              </td>
              <td class="py-3 px-2 text-right text-muted">
                {{ m.qty_before }} → <strong class="text-highlighted">{{ m.qty_after }}</strong>
              </td>
              <td class="py-3 px-2 text-xs text-muted">
                {{ m.note || '-' }} • {{ m.user?.name }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UCard>

    <UModal v-model:open="showModal" title="ປັບຍອດສະຕັອກດ້ວຍມື">
      <template #body>
        <form class="space-y-4" @submit.prevent="submitAdjust">
          <UFormField label="ເລືອກອາໄຫຼ່" required>
            <select v-model="form.part_id" class="w-full h-9 rounded-md border border-default bg-default px-3 text-sm">
              <option v-for="p in parts" :key="p.id" :value="p.id">
                {{ p.sku }} - {{ p.name }} (ຄົງເຫຼືອ {{ p.stock_qty }})
              </option>
            </select>
          </UFormField>

          <div class="grid grid-cols-2 gap-3">
            <UFormField label="ປະເພດ">
              <select v-model="form.type" class="w-full h-9 rounded-md border border-default bg-default px-3 text-sm">
                <option value="adjust">
                  ກວດນັບ/ປັບຍອດ
                </option>
                <option value="return">
                  ລູກຄ້າຄືນສິນຄ້າ
                </option>
              </select>
            </UFormField>
            <UFormField label="ຈຳນວນ (+ ເພີ່ມ / - ລົບ)" required>
              <UInput v-model.number="form.qty_change" type="number" class="w-full" required />
            </UFormField>
          </div>

          <UFormField label="ໝາຍເຫດ">
            <UInput v-model="form.note" placeholder="ເຊັ່ນ: ກວດນັບປະຈຳເດືອນ / ສິນຄ້າຊຳລຸດ" class="w-full" />
          </UFormField>

          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" label="ຍົກເລີກ" @click="showModal = false" />
            <UButton type="submit" :loading="saving" label="ບັນທຶກ" />
          </div>
        </form>
      </template>
    </UModal>
  </div>
</template>
