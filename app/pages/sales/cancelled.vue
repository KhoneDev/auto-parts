<script setup lang="ts">
import type { Sale } from '~/types'

const { request } = useApi()
const { formatLAK, formatDateTime } = useCurrency()

const sales = ref<Sale[]>([])
const loading = ref(false)
const search = ref('')

const toISODate = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const todayStr = toISODate(new Date())
const selectedDate = ref(todayStr)

const selectedSale = ref<Sale | null>(null)
const showDetail = ref(false)

const totalCancelledAmount = computed(() =>
  sales.value.reduce((sum, s) => sum + Number(s.total_amount || 0), 0)
)

const loadCancelled = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams()
    params.set('status', 'cancelled')
    if (search.value.trim()) params.set('q', search.value.trim())
    if (selectedDate.value) {
      params.set('from', selectedDate.value)
      params.set('to', selectedDate.value)
    }
    const res = await request<{ data: Sale[] }>(`/sales?${params.toString()}`)
    sales.value = res.data || []
  } finally {
    loading.value = false
  }
}

const showAllDates = async () => {
  selectedDate.value = ''
  await loadCancelled()
}

const showToday = async () => {
  selectedDate.value = toISODate(new Date())
  await loadCancelled()
}

const openDetail = (sale: Sale) => {
  selectedSale.value = sale
  showDetail.value = true
}

onMounted(loadCancelled)
</script>

<template>
  <div class="space-y-4">
    <!-- Top Header -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <h2 class="text-lg font-bold text-highlighted">
          ປະຫວັດການຍົກເລີກລາຍການ
        </h2>
        <span class="badge badge-error badge-soft badge-sm">
          {{ sales.length }} ບິນ
        </span>
      </div>

      <div class="text-xs text-muted tabular-nums">
        ຍອດລວມທີ່ຍົກເລີກ: <strong class="text-error text-sm">{{ formatLAK(totalCancelledAmount) }}</strong>
      </div>
    </div>

    <!-- Clean Single-Row Search & Date Picker Bar -->
    <div class="card bg-default border border-default shadow-xs">
      <div class="card-body p-3">
        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາ ເລກບິນ (INV-...) / ຊື່ລູກຄ້າ / ເບີໂທ..."
            class="input input-bordered input-sm flex-1 min-w-56"
            @keyup.enter="loadCancelled"
          >
          <input
            v-model="selectedDate"
            type="date"
            class="input input-bordered input-sm w-40"
            @change="loadCancelled"
          >
          <button
            v-if="selectedDate"
            type="button"
            class="btn btn-sm btn-ghost"
            @click="showAllDates"
          >
            ເບິ່ງທັງໝົດ
          </button>
          <button
            v-else
            type="button"
            class="btn btn-sm btn-ghost"
            @click="showToday"
          >
            ມື້ນີ້
          </button>
          <button type="button" class="btn btn-sm btn-primary" @click="loadCancelled">
            <UIcon name="i-lucide-search" class="size-3.5" />
            ຄົ້ນຫາ
          </button>
        </div>
      </div>
    </div>

    <!-- Cancelled Invoices Table -->
    <div class="card bg-default border border-default shadow-xs">
      <div class="overflow-x-auto">
        <table class="table table-sm table-zebra">
          <thead>
            <tr>
              <th>ເລກບິນ</th>
              <th>ວັນທີ / ເວລາ</th>
              <th>ລູກຄ້າ</th>
              <th>ພະນັກງານ</th>
              <th class="text-center">
                ຈຳນວນລາຍການ
              </th>
              <th class="text-right">
                ມູນຄ່າບິນ
              </th>
              <th class="text-right">
                ລາຍລະອຽດ
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="7" class="py-8 text-center text-muted">
                ກຳລັງໂຫຼດ...
              </td>
            </tr>
            <tr v-else-if="!sales.length">
              <td colspan="7" class="py-8 text-center text-muted">
                ຍັງບໍ່ມີປະຫວັດການຍົກເລີກລາຍການ
              </td>
            </tr>
            <tr v-for="s in sales" :key="s.id">
              <td class="font-semibold text-error line-through">
                {{ s.invoice_no }}
              </td>
              <td class="text-xs text-muted">
                {{ formatDateTime(s.created_at) }}
              </td>
              <td>
                {{ s.customer?.name || 'ລູກຄ້າທົ່ວໄປ' }}
              </td>
              <td class="text-xs text-muted">
                {{ s.user?.name || '-' }}
              </td>
              <td class="text-center">
                <span class="badge badge-xs badge-ghost">
                  {{ s.items?.length || 0 }} ລາຍການ
                </span>
              </td>
              <td class="text-right font-semibold text-error line-through tabular-nums">
                {{ formatLAK(s.total_amount) }}
              </td>
              <td class="text-right">
                <button type="button" class="btn btn-xs btn-ghost" @click="openDetail(s)">
                  <UIcon name="i-lucide-eye" class="size-3.5" />
                  ເບິ່ງລາຍການ
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Detail Modal -->
    <UModal v-model:open="showDetail" :title="`ບິນທີ່ຍົກເລີກ ${selectedSale?.invoice_no || ''}`">
      <template #body>
        <div v-if="selectedSale" class="space-y-3 text-sm">
          <div role="alert" class="alert alert-error alert-soft text-xs py-2">
            <UIcon name="i-lucide-ban" class="size-4 shrink-0" />
            <span>ບິນນີ້ຖືກຍົກເລີກແລ້ວ ແລະ ສະຕັອກອາໄຫຼ່ຖືກຄືນເຂົ້າຄັງແລ້ວ</span>
          </div>

          <p class="text-xs text-muted">
            ລູກຄ້າ: {{ selectedSale.customer?.name || 'ລູກຄ້າທົ່ວໄປ' }} • {{ formatDateTime(selectedSale.created_at) }}
          </p>

          <div class="divide-y divide-default">
            <div v-for="item in selectedSale.items" :key="item.id" class="py-2 flex justify-between">
              <div>
                <p class="font-medium text-highlighted">
                  {{ item.part?.name }}
                </p>
                <p class="text-xs text-muted">
                  {{ item.qty }} × {{ formatLAK(item.unit_price) }}
                </p>
              </div>
              <span class="font-medium tabular-nums">{{ formatLAK(item.subtotal) }}</span>
            </div>
          </div>

          <div class="border-t border-default pt-2 flex justify-between font-bold text-base text-error">
            <span>ຍອດທີ່ຍົກເລີກ</span>
            <span class="tabular-nums">{{ formatLAK(selectedSale.total_amount) }}</span>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
