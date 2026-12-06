<script setup lang="ts">
import type { Customer, Sale } from '~/types'

const route = useRoute()
const { request } = useApi()
const { formatLAK, formatTHB, formatMoney, formatDateTime } = useCurrency()

const customerId = computed(() => String(route.params.id))
const customer = ref<Customer | null>(null)
const sales = ref<Sale[]>([])
const loading = ref(true)
const search = ref('')
const selectedDate = ref('')

const filteredSales = computed(() => {
  const q = search.value.trim().toLowerCase()
  return sales.value.filter((s) => {
    if (selectedDate.value) {
      const d = new Date(s.created_at)
      const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      if (ds !== selectedDate.value) return false
    }
    if (!q) return true
    const matchInv = s.invoice_no.toLowerCase().includes(q)
    const matchItem = (s.items || []).some(it =>
      (it.part?.name || '').toLowerCase().includes(q)
      || (it.part?.sku || '').toLowerCase().includes(q)
    )
    return matchInv || matchItem
  })
})

const validSales = computed(() => sales.value.filter(s => s.status !== 'cancelled'))
const totalSpent = computed(() =>
  validSales.value.reduce((sum, s) => sum + Number(s.total_amount || 0), 0)
)
const totalItemsBought = computed(() =>
  validSales.value.reduce((sum, s) => sum + (s.items || []).reduce((acc, it) => acc + it.qty, 0), 0)
)

const loadData = async () => {
  loading.value = true
  try {
    const [custRes, saleRes] = await Promise.all([
      request<{ data: Customer[] }>('/customers'),
      request<{ data: Sale[] }>(`/sales?customer_id=${customerId.value}`)
    ])
    customer.value = (custRes.data || []).find(c => String(c.id) === customerId.value) || null
    sales.value = saleRes.data || []
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <div class="space-y-4">
    <!-- Top Header with Back Button -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <NuxtLink to="/customers" class="btn btn-sm btn-ghost border border-default">
          <UIcon name="i-lucide-arrow-left" class="size-4" />
          ກັບຄືນ
        </NuxtLink>
        <div>
          <h2 class="text-lg font-bold text-highlighted">
            ປະຫວັດການຊື້: <span v-if="customer?.code" class="font-mono text-primary">[{{ customer.code }}]</span> {{ customer?.name || '...' }}
          </h2>
          <p class="text-xs text-muted">
            ເບີໂທ: {{ customer?.phone || '-' }}
          </p>
        </div>
      </div>

      <NuxtLink to="/pos" class="btn btn-sm btn-primary">
        <UIcon name="i-lucide-shopping-cart" class="size-4" />
        ໄປໜ້າຂາຍໜ້າຮ້ານ
      </NuxtLink>
    </div>

    <!-- Summary Stats -->
    <div class="stats stats-vertical sm:stats-horizontal w-full bg-default border border-default shadow-xs">
      <div class="stat py-3 px-5">
        <div class="stat-title text-xs">
          ຈຳນວນບິນທັງໝົດ
        </div>
        <div class="stat-value text-2xl text-highlighted tabular-nums mt-0.5">
          {{ validSales.length }} ບິນ
        </div>
      </div>

      <div class="stat py-3 px-5">
        <div class="stat-title text-xs">
          ຈຳນວນອາໄຫຼ່ທີ່ເຄີຍຊື້
        </div>
        <div class="stat-value text-2xl text-highlighted tabular-nums mt-0.5">
          {{ totalItemsBought }} ຊິ້ນ
        </div>
      </div>

      <div class="stat py-3 px-5">
        <div class="stat-title text-xs">
          ຍອດຊື້ສະສົມທັງໝົດ
        </div>
        <div class="stat-value text-2xl text-primary tabular-nums mt-0.5">
          {{ formatLAK(totalSpent) }}
        </div>
      </div>

      <div class="stat py-3 px-5">
        <div class="stat-title text-xs">
          ຍອດຄ້າງຊຳລະ
        </div>
        <div class="stat-value text-2xl tabular-nums mt-0.5" :class="(customer?.credit_balance || 0) > 0 ? 'text-error' : 'text-muted'">
          {{ formatLAK(customer?.credit_balance) }}
        </div>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="card bg-default border border-default shadow-xs">
      <div class="card-body p-3">
        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາ ເລກບິນ, ຊື່ອາໄຫຼ່ ຫຼື SKU ທີ່ເຄີຍຊື້..."
            class="input input-bordered input-sm flex-1 min-w-52"
          >
          <input
            v-model="selectedDate"
            type="date"
            class="input input-bordered input-sm w-40"
          >
          <button
            v-if="search || selectedDate"
            type="button"
            class="btn btn-sm btn-ghost"
            @click="search = ''; selectedDate = ''"
          >
            ລ້າງ
          </button>
        </div>
      </div>
    </div>

    <!-- Full-Page Invoice List -->
    <div v-if="loading" class="py-12 text-center text-sm text-muted">
      ກຳລັງໂຫຼດປະຫວັດການຊື້...
    </div>

    <div v-else-if="!filteredSales.length" class="card bg-default border border-default shadow-xs">
      <div class="card-body py-12 text-center text-sm text-muted">
        ບໍ່ພົບປະຫວັດການຊື້ຂອງລູກຄ້າທ່ານນີ້
      </div>
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="sale in filteredSales"
        :key="sale.id"
        class="card bg-default border border-default shadow-xs overflow-hidden"
        :class="sale.status === 'cancelled' ? 'opacity-60' : ''"
      >
        <div class="px-4 py-2.5 bg-elevated/60 border-b border-default flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="font-bold text-sm text-highlighted" :class="sale.status === 'cancelled' ? 'line-through' : ''">
              {{ sale.invoice_no }}
            </span>
            <span class="text-muted">{{ formatDateTime(sale.created_at) }}</span>
            <span
              class="badge badge-xs badge-soft"
              :class="sale.status === 'paid' ? 'badge-success' : sale.status === 'cancelled' ? 'badge-error' : 'badge-warning'"
            >
              {{ sale.status === 'paid' ? 'ຊຳລະແລ້ວ' : sale.status === 'cancelled' ? 'ຍົກເລີກແລ້ວ' : 'ຄ້າງຊຳລະ' }}
            </span>
            <span class="badge badge-xs badge-ghost">
              {{ sale.payment_method }}
            </span>
          </div>

          <div class="font-bold text-sm tabular-nums flex items-center gap-2">
            <span v-if="(sale.total_lak || 0) > 0 || !(sale.total_thb || 0)" class="text-primary">
              {{ formatLAK(sale.total_lak || sale.total_amount) }}
            </span>
            <span v-if="(sale.total_thb || 0) > 0" class="text-warning">
              + {{ formatTHB(sale.total_thb) }}
            </span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="table table-xs table-zebra">
            <thead>
              <tr>
                <th>ອາໄຫຼ່ທີ່ຊື້</th>
                <th class="w-32">
                  SKU
                </th>
                <th class="text-right w-36">
                  ຈຳນວນ × ລາຄາ
                </th>
                <th class="text-right w-32">
                  ລວມ
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in sale.items" :key="item.id">
                <td class="font-medium text-highlighted">
                  {{ item.part?.name || '-' }}
                </td>
                <td class="font-mono text-xs text-muted">
                  {{ item.part?.sku || '-' }}
                </td>
                <td class="text-right text-muted tabular-nums whitespace-nowrap">
                  {{ item.qty }} × {{ formatMoney(item.unit_price, item.currency) }}
                </td>
                <td class="text-right font-semibold tabular-nums whitespace-nowrap">
                  {{ formatMoney(item.subtotal, item.currency) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
