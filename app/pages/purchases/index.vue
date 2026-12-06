<script setup lang="ts">
import type { Part, PurchaseOrder, Supplier } from '~/types'

const { request } = useApi()
const { formatLAK, formatDateTime } = useCurrency()
const toast = useToast()

const orders = ref<PurchaseOrder[]>([])
const suppliers = ref<Supplier[]>([])
const parts = ref<Part[]>([])
const loading = ref(false)
const showCreateModal = ref(false)
const saving = ref(false)

const selectedPO = ref<PurchaseOrder | null>(null)
const showDetailModal = ref(false)

const form = reactive({
  supplier_id: 0,
  supplier_invoice_no: '',
  shipping_cost: 0,
  discount: 0,
  payment_method: 'cash',
  currency: 'LAK',
  exchange_rate: 650,
  payment_status: 'paid',
  note: '',
  receive_now: true,
  items: [] as Array<{
    part_id: number
    qty: number
    unit_cost: number
    retail_price: number
    wholesale_price: number
  }>
})

const selectedPartId = ref<number>(0)

const poSubtotal = computed(() =>
  form.items.reduce((sum, item) => sum + item.qty * item.unit_cost, 0)
)
const poTotal = computed(() =>
  Math.max(0, poSubtotal.value + Number(form.shipping_cost || 0) - Number(form.discount || 0))
)
const estimatedProfit = computed(() =>
  form.items.reduce((sum, item) => sum + (item.retail_price - item.unit_cost) * item.qty, 0)
)
const unitProfit = (item: { unit_cost: number, retail_price: number }) =>
  Number(item.retail_price || 0) - Number(item.unit_cost || 0)
const unitMarginPct = (item: { unit_cost: number, retail_price: number }) => {
  if (!item.unit_cost || item.unit_cost <= 0) return 0
  return Math.round(((item.retail_price - item.unit_cost) / item.unit_cost) * 100)
}

const loadData = async () => {
  loading.value = true
  try {
    const [poRes, supRes, partRes] = await Promise.all([
      request<{ data: PurchaseOrder[] }>('/purchases'),
      request<{ data: Supplier[] }>('/suppliers'),
      request<{ data: Part[] }>('/parts')
    ])
    orders.value = poRes.data || []
    suppliers.value = supRes.data || []
    parts.value = partRes.data || []
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  form.supplier_id = suppliers.value[0]?.id || 0
  form.supplier_invoice_no = ''
  form.shipping_cost = 0
  form.discount = 0
  form.payment_status = 'paid'
  form.note = ''
  form.receive_now = true
  form.items = []
  selectedPartId.value = parts.value[0]?.id || 0
  showCreateModal.value = true
}

const addPartRow = () => {
  const part = parts.value.find(p => p.id === Number(selectedPartId.value))
  if (!part) return
  const existing = form.items.find(i => i.part_id === part.id)
  if (existing) {
    existing.qty += 1
  } else {
    form.items.push({
      part_id: part.id,
      qty: 1,
      unit_cost: Number(part.cost_price) || 0,
      retail_price: Number(part.retail_price) || 0,
      wholesale_price: Number(part.wholesale_price) || 0
    })
  }
}

const removeRow = (index: number) => {
  form.items.splice(index, 1)
}

const partById = (id: number) => parts.value.find(p => p.id === id)

const createPurchase = async () => {
  if (!form.supplier_id || !form.items.length) {
    toast.add({ title: 'ກະລຸນາເລືອກຜູ້ສະໜອງ ແລະ ເພີ່ມອາໄຫຼ່ຢ່າງໜ້ອຍ 1 ລາຍການ', color: 'warning' })
    return
  }
  saving.value = true
  try {
    await request('/purchases', { method: 'POST', body: form })
    toast.add({
      title: form.receive_now ? 'ບັນທຶກຊື້ເຂົ້າຮ້ານ & ເພີ່ມສະຕັອກສຳເລັດ' : 'ສ້າງໃບສັ່ງຊື້ (PO) ສຳເລັດ',
      color: 'success'
    })
    showCreateModal.value = false
    await loadData()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    saving.value = false
  }
}

const receiveOrder = async (po: PurchaseOrder) => {
  try {
    await request(`/purchases/${po.id}/receive`, { method: 'POST' })
    toast.add({ title: `ຮັບສິນຄ້າ ${po.po_number} ເຂົ້າຄັງສຳເລັດ`, color: 'success' })
    await loadData()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ເກີດຂໍ້ຜິດພາດ'
    toast.add({ title: msg, color: 'error' })
  }
}

const openDetail = (po: PurchaseOrder) => {
  selectedPO.value = po
  showDetailModal.value = true
}

onMounted(loadData)
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold text-highlighted">
          ຊື້ເຂົ້າຮ້ານ
        </h2>
        <p class="text-xs text-muted">
          ບັນທຶກການຊື້ອາໄຫຼ່ເຂົ້າຮ້ານ ພ້ອມອັບເດດສະຕັອກ ແລະ ຕົ້ນທຶນອັດຕະໂນມັດ
        </p>
      </div>
      <button type="button" class="btn btn-sm btn-primary" @click="openCreate">
        <UIcon name="i-lucide-package-plus" class="size-4" />
        ບັນທຶກຊື້ເຂົ້າຮ້ານ
      </button>
    </div>

    <div class="card bg-default border border-default shadow-xs">
      <div class="overflow-x-auto">
        <table class="table table-sm table-zebra">
          <thead>
            <tr>
              <th>ເລກ PO / ບິນຜູ້ສະໜອງ</th>
              <th>ຜູ້ສະໜອງ</th>
              <th>ລາຍການ</th>
              <th class="text-right">
                ຄ່າຂົນສົ່ງ
              </th>
              <th class="text-right">
                ຍອດລວມ
              </th>
              <th class="text-center">
                ສະຖານະ
              </th>
              <th class="text-right">
                ຈັດການ
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="7" class="py-8 text-center text-muted">
                ກຳລັງໂຫຼດ...
              </td>
            </tr>
            <tr v-else-if="!orders.length">
              <td colspan="7" class="py-8 text-center text-muted">
                ຍັງບໍ່ມີລາຍການຊື້ເຂົ້າຮ້ານ
              </td>
            </tr>
            <tr v-for="po in orders" :key="po.id">
              <td>
                <p class="font-semibold text-highlighted">
                  {{ po.po_number }}
                </p>
                <p class="text-xs text-muted">
                  {{ po.supplier_invoice_no || '-' }} • {{ formatDateTime(po.created_at) }}
                </p>
              </td>
              <td>
                {{ po.supplier?.name || '-' }}
              </td>
              <td class="text-xs text-muted">
                {{ po.items?.length || 0 }} ລາຍການ
              </td>
              <td class="text-right text-muted tabular-nums">
                {{ formatLAK(po.shipping_cost) }}
              </td>
              <td class="text-right font-semibold text-highlighted tabular-nums">
                {{ formatLAK(po.total_amount) }}
              </td>
              <td class="text-center">
                <span
                  class="badge badge-xs badge-soft"
                  :class="po.status === 'received' ? 'badge-success' : po.status === 'cancelled' ? 'badge-error' : 'badge-warning'"
                >
                  {{ po.status === 'received' ? 'ຮັບເຂົ້າຄັງແລ້ວ' : po.status === 'ordered' ? 'ລໍຖ້າຮັບສິນຄ້າ' : po.status }}
                </span>
              </td>
              <td class="text-right">
                <div class="flex items-center justify-end gap-1">
                  <button type="button" class="btn btn-xs btn-ghost" @click="openDetail(po)">
                    <UIcon name="i-lucide-eye" class="size-3.5" />
                    ເບິ່ງ
                  </button>
                  <button
                    v-if="po.status === 'ordered'"
                    type="button"
                    class="btn btn-xs btn-success"
                    @click="receiveOrder(po)"
                  >
                    ຮັບເຂົ້າຄັງ
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Redesigned Wide Purchase Order Modal -->
    <UModal
      v-model:open="showCreateModal"
      title="ບັນທຶກຊື້ອາໄຫຼ່ເຂົ້າຮ້ານ"
      :ui="{ content: 'sm:max-w-5xl' }"
    >
      <template #body>
        <form class="space-y-4 overflow-x-hidden" @submit.prevent="createPurchase">
          <!-- Row 1: Supplier, Invoice No, Payment Status -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="space-y-1">
              <label class="text-xs font-medium text-highlighted block">ຜູ້ສະໜອງ / ຮ້ານຂາຍສົ່ງ *</label>
              <select v-model="form.supplier_id" class="select select-bordered select-sm w-full">
                <option v-for="s in suppliers" :key="s.id" :value="s.id">
                  {{ s.name }}
                </option>
              </select>
            </div>
            <div class="space-y-1">
              <label class="text-xs font-medium text-highlighted block">ເລກໃບບິນຜູ້ສະໜອງ</label>
              <input v-model="form.supplier_invoice_no" type="text" placeholder="SUP-2026-001" class="input input-bordered input-sm w-full">
            </div>
            <div class="space-y-1">
              <label class="text-xs font-medium text-highlighted block">ຊ່ອງທາງ & ສະກຸນເງິນ</label>
              <div class="grid grid-cols-2 gap-1.5">
                <select v-model="form.payment_method" class="select select-bordered select-sm w-full">
                  <option value="cash">
                    ເງິນສົດ
                  </option>
                  <option value="transfer">
                    ໂອນເງິນ
                  </option>
                </select>
                <select v-model="form.currency" class="select select-bordered select-sm w-full">
                  <option value="LAK">
                    ກີບ (₭)
                  </option>
                  <option value="THB">
                    ບາດ (฿)
                  </option>
                </select>
              </div>
            </div>
          </div>

          <!-- Row 2: Part Selector (Zero Overflow) -->
          <div class="p-3 rounded-lg bg-elevated border border-default space-y-3">
            <div class="flex items-center gap-2">
              <select v-model="selectedPartId" class="select select-bordered select-sm flex-1 min-w-0">
                <option v-for="p in parts" :key="p.id" :value="p.id">
                  {{ p.sku }} — {{ p.name }} (ເຫຼືອ {{ p.stock_qty }})
                </option>
              </select>
              <button type="button" class="btn btn-sm btn-primary shrink-0" @click="addPartRow">
                <UIcon name="i-lucide-plus" class="size-4" />
                ເພີ່ມລາຍການ
              </button>
            </div>

            <!-- Items Table -->
            <div v-if="!form.items.length" class="py-5 text-center text-xs text-muted border border-dashed border-default rounded-md">
              ເລືອກອາໄຫຼ່ດ້ານເທິງ ແລ້ວກົດ "+ ເພີ່ມລາຍການ"
            </div>
            <div v-else class="overflow-x-auto max-h-60 overflow-y-auto rounded-md border border-default bg-default">
              <table class="table table-xs">
                <thead>
                  <tr>
                    <th>ອາໄຫຼ່</th>
                    <th class="w-16 text-center">
                      ຈຳນວນ
                    </th>
                    <th class="w-28 text-right">
                      ລາຄາຊື້ (₭)
                    </th>
                    <th class="w-28 text-right">
                      ຂາຍທົ່ວໄປ (₭)
                    </th>
                    <th class="w-28 text-right">
                      ຂາຍສົ່ງ (₭)
                    </th>
                    <th class="w-28 text-right">
                      ກຳໄລ/ໜ່ວຍ
                    </th>
                    <th class="w-28 text-right">
                      ລວມຊື້
                    </th>
                    <th class="w-8" />
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(item, idx) in form.items" :key="item.part_id">
                    <td class="min-w-40">
                      <p class="font-medium text-highlighted text-xs leading-tight">
                        {{ partById(item.part_id)?.name }}
                      </p>
                      <p class="text-[10px] text-muted">
                        {{ partById(item.part_id)?.sku }}
                      </p>
                    </td>
                    <td>
                      <input
                        v-model.number="item.qty"
                        type="number"
                        min="1"
                        class="input input-bordered input-xs w-14 text-center tabular-nums"
                      >
                    </td>
                    <td>
                      <input
                        v-model.number="item.unit_cost"
                        type="number"
                        min="0"
                        class="input input-bordered input-xs w-24 text-right tabular-nums"
                      >
                    </td>
                    <td>
                      <input
                        v-model.number="item.retail_price"
                        type="number"
                        min="0"
                        class="input input-bordered input-xs w-24 text-right tabular-nums"
                      >
                    </td>
                    <td>
                      <input
                        v-model.number="item.wholesale_price"
                        type="number"
                        min="0"
                        class="input input-bordered input-xs w-24 text-right tabular-nums"
                      >
                    </td>
                    <td class="text-right tabular-nums">
                      <p class="font-semibold text-xs" :class="unitProfit(item) >= 0 ? 'text-success' : 'text-error'">
                        {{ formatLAK(unitProfit(item)) }}
                      </p>
                      <p class="text-[10px] text-muted">
                        {{ unitMarginPct(item) }}%
                      </p>
                    </td>
                    <td class="text-right font-semibold tabular-nums">
                      {{ formatLAK(item.qty * item.unit_cost) }}
                    </td>
                    <td class="text-right">
                      <button
                        type="button"
                        class="btn btn-xs btn-ghost text-error"
                        @click="removeRow(idx)"
                      >
                        <UIcon name="i-lucide-trash-2" class="size-3.5" />
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Row 3: Costs & Totals -->
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div class="sm:col-span-7 space-y-2.5">
              <div class="grid grid-cols-2 gap-2.5">
                <div class="space-y-1">
                  <label class="text-xs font-medium text-highlighted block">ຄ່າຂົນສົ່ງ / ນຳເຂົ້າ (₭)</label>
                  <input v-model.number="form.shipping_cost" type="number" min="0" class="input input-bordered input-sm w-full tabular-nums">
                </div>
                <div class="space-y-1">
                  <label class="text-xs font-medium text-highlighted block">ສ່ວນຫຼຸດ (₭)</label>
                  <input v-model.number="form.discount" type="number" min="0" class="input input-bordered input-sm w-full tabular-nums">
                </div>
              </div>
              <label class="flex items-center gap-2 cursor-pointer text-xs text-highlighted pt-1">
                <input v-model="form.receive_now" type="checkbox" class="checkbox checkbox-primary checkbox-xs">
                <span>ຮັບເຂົ້າຄັງທັນທີ (ບວກສະຕັອກ & ອັບເດດຕົ້ນທຶນອັດຕະໂນມັດ)</span>
              </label>
            </div>

            <div class="sm:col-span-5 p-3 rounded-lg bg-elevated border border-default space-y-1.5 text-xs">
              <div class="flex justify-between text-muted tabular-nums">
                <span>ລວມຄ່າອາໄຫຼ່</span>
                <span>{{ formatLAK(poSubtotal) }}</span>
              </div>
              <div class="flex justify-between text-muted tabular-nums">
                <span>+ ຄ່າຂົນສົ່ງ</span>
                <span>{{ formatLAK(form.shipping_cost) }}</span>
              </div>
              <div class="flex justify-between text-muted tabular-nums">
                <span>- ສ່ວນຫຼຸດ</span>
                <span>{{ formatLAK(form.discount) }}</span>
              </div>
              <div class="flex justify-between font-bold text-base text-primary pt-1.5 border-t border-default tabular-nums">
                <span>ຍອດຊື້ສຸດທິ</span>
                <span>{{ formatLAK(poTotal) }}</span>
              </div>
              <div class="flex justify-between font-semibold text-xs pt-1 tabular-nums" :class="estimatedProfit >= 0 ? 'text-success' : 'text-error'">
                <span>ຄາດຄະເນກຳໄລລວມ (ຂາຍທົ່ວໄປ)</span>
                <span>{{ formatLAK(estimatedProfit) }}</span>
              </div>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-default">
            <button type="button" class="btn btn-sm btn-ghost" @click="showCreateModal = false">
              ຍົກເລີກ
            </button>
            <button type="submit" class="btn btn-sm btn-primary" :disabled="saving">
              <span v-if="saving" class="loading loading-spinner loading-xs" />
              ບັນທຶກການຊື້ເຂົ້າ
            </button>
          </div>
        </form>
      </template>
    </UModal>

    <!-- View PO Detail Modal -->
    <UModal v-model:open="showDetailModal" :title="`ລາຍລະອຽດໃບຊື້ ${selectedPO?.po_number || ''}`">
      <template #body>
        <div v-if="selectedPO" class="space-y-3 text-sm">
          <p class="text-xs text-muted">
            ຜູ້ສະໜອງ: {{ selectedPO.supplier?.name || '-' }} • {{ formatDateTime(selectedPO.created_at) }}
          </p>
          <table class="table table-xs">
            <thead>
              <tr>
                <th>ອາໄຫຼ່</th>
                <th class="text-right">
                  ຈຳນວນ × ຕົ້ນທຶນ
                </th>
                <th class="text-right">
                  ລວມ
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="it in selectedPO.items" :key="it.id">
                <td class="font-medium">
                  {{ it.part?.name }}
                </td>
                <td class="text-right text-muted tabular-nums">
                  {{ it.qty }} × {{ formatLAK(it.unit_cost) }}
                </td>
                <td class="text-right font-semibold tabular-nums">
                  {{ formatLAK(it.subtotal) }}
                </td>
              </tr>
            </tbody>
          </table>
          <div class="border-t border-default pt-2 flex justify-between font-bold text-base text-primary tabular-nums">
            <span>ຍອດລວມທັງໝົດ</span>
            <span>{{ formatLAK(selectedPO.total_amount) }}</span>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
