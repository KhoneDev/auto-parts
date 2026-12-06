<script setup lang="ts">
import type { DashboardSummary } from '~/types'

const { request } = useApi()
const { formatLAK, formatDateTime } = useCurrency()
const { isAdmin } = useAuth()

const period = ref<'day' | 'month' | 'year'>('day')
const loading = ref(true)
const summary = ref<DashboardSummary | null>(null)
const hoveredIndex = ref<number | null>(null)

const loadSummary = async () => {
  loading.value = true
  try {
    summary.value = await request<DashboardSummary>(`/dashboard/summary?period=${period.value}`)
  } finally {
    loading.value = false
  }
}

const setPeriod = async (p: 'day' | 'month' | 'year') => {
  period.value = p
  await loadSummary()
}

const chartSeries = computed(() => summary.value?.chart_series || [])

const maxChartValue = computed(() =>
  Math.max(...chartSeries.value.map(pt => Math.max(pt.sales, pt.profit)), 100000)
)

const barHeightPct = (value: number) => {
  if (!value || value <= 0) return 2
  return Math.max(4, Math.round((value / maxChartValue.value) * 100))
}

const totalPaymentAmount = computed(() =>
  (summary.value?.payment_breakdown || []).reduce((sum, p) => sum + p.amount, 0)
)

const paymentLabel = (method: string) => {
  if (method === 'cash') return 'ເງິນສົດ'
  if (method === 'transfer') return 'ໂອນ QR'
  return 'ຕິດໜີ້'
}

const paymentPct = (amount: number) => {
  if (!totalPaymentAmount.value) return 0
  return Math.round((amount / totalPaymentAmount.value) * 100)
}

const periodTitle = computed(() => {
  if (period.value === 'month') return 'ຍອດຂາຍ ແລະ ກຳໄລ ລາຍເດືອນ (12 ເດືອນ)'
  if (period.value === 'year') return 'ຍອດຂາຍ ແລະ ກຳໄລ ລາຍປີ (5 ປີ)'
  return 'ຍອດຂາຍ ແລະ ກຳໄລ ລາຍວັນ (7 ວັນລ່າສຸດ)'
})

onMounted(loadSummary)
</script>

<template>
  <div class="space-y-4">
    <!-- Top Bar -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-lg font-bold text-highlighted">
        ພາບລວມຍອດຂາຍ
      </h2>

      <div class="join">
        <button
          type="button"
          class="btn btn-xs join-item"
          :class="period === 'day' ? 'btn-primary' : 'btn-ghost bg-default border border-default'"
          @click="setPeriod('day')"
        >
          ລາຍວັນ
        </button>
        <button
          type="button"
          class="btn btn-xs join-item"
          :class="period === 'month' ? 'btn-primary' : 'btn-ghost bg-default border border-default'"
          @click="setPeriod('month')"
        >
          ລາຍເດືອນ
        </button>
        <button
          type="button"
          class="btn btn-xs join-item"
          :class="period === 'year' ? 'btn-primary' : 'btn-ghost bg-default border border-default'"
          @click="setPeriod('year')"
        >
          ລາຍປີ
        </button>
      </div>
    </div>

    <!-- Clean ERP Stats Row (Day / Month / Year) -->
    <div class="stats stats-vertical md:stats-horizontal w-full bg-default border border-default shadow-xs">
      <div class="stat py-3.5 px-5">
        <div class="stat-title text-xs">
          ຍອດຂາຍມື້ນີ້ ({{ summary?.today_count || 0 }} ບິນ)
        </div>
        <div class="stat-value text-2xl text-highlighted tabular-nums mt-0.5">
          {{ formatLAK(summary?.today_sales) }}
        </div>
        <div v-if="isAdmin" class="stat-desc text-success font-medium mt-1">
          ກຳໄລ: {{ formatLAK(summary?.today_profit) }}
        </div>
      </div>

      <div class="stat py-3.5 px-5">
        <div class="stat-title text-xs">
          ຍອດຂາຍເດືອນນີ້ ({{ summary?.month_count || 0 }} ບິນ)
        </div>
        <div class="stat-value text-2xl text-highlighted tabular-nums mt-0.5">
          {{ formatLAK(summary?.month_sales) }}
        </div>
        <div v-if="isAdmin" class="stat-desc text-success font-medium mt-1">
          ກຳໄລ: {{ formatLAK(summary?.month_profit) }}
        </div>
      </div>

      <div class="stat py-3.5 px-5">
        <div class="stat-title text-xs">
          ຍອດຂາຍປີ {{ new Date().getFullYear() }} ({{ summary?.year_count || 0 }} ບິນ)
        </div>
        <div class="stat-value text-2xl text-primary tabular-nums mt-0.5">
          {{ formatLAK(summary?.year_sales) }}
        </div>
        <div v-if="isAdmin" class="stat-desc text-success font-medium mt-1">
          ກຳໄລ: {{ formatLAK(summary?.year_profit) }}
        </div>
      </div>
    </div>

    <!-- Chart + Payment & Inventory Summary -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div class="lg:col-span-8 card bg-default border border-default shadow-xs">
        <div class="card-body p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-default">
            <h3 class="font-semibold text-sm text-highlighted">
              {{ periodTitle }}
            </h3>
            <div class="flex items-center gap-4 text-xs text-muted">
              <span class="flex items-center gap-1.5">
                <span class="size-2.5 rounded-xs bg-primary inline-block" />
                ຍອດຂາຍ
              </span>
              <span v-if="isAdmin" class="flex items-center gap-1.5">
                <span class="size-2.5 rounded-xs bg-warning inline-block" />
                ກຳໄລ
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between text-xs h-5">
            <template v-if="hoveredIndex !== null && chartSeries[hoveredIndex]">
              <span class="font-semibold text-highlighted">
                {{ chartSeries[hoveredIndex]?.label }} • {{ chartSeries[hoveredIndex]?.orders }} ບິນ
              </span>
              <div class="flex gap-4 tabular-nums">
                <span>ຍອດຂາຍ: <strong class="text-primary">{{ formatLAK(chartSeries[hoveredIndex]?.sales) }}</strong></span>
                <span v-if="isAdmin">ກຳໄລ: <strong class="text-warning">{{ formatLAK(chartSeries[hoveredIndex]?.profit) }}</strong></span>
              </div>
            </template>
            <template v-else>
              <span class="text-muted">ເລື່ອນເມົ້າໃສ່ແທ່ງກຣາຟເພື່ອເບິ່ງລາຍລະອຽດ</span>
              <span class="text-muted tabular-nums">ສູງສຸດ: {{ formatLAK(maxChartValue) }}</span>
            </template>
          </div>

          <div class="h-52 flex items-end justify-between gap-2 pt-3 pb-1 border-b border-default">
            <div
              v-for="(pt, idx) in chartSeries"
              :key="pt.label"
              class="flex-1 h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer group"
              @mouseenter="hoveredIndex = idx"
              @mouseleave="hoveredIndex = null"
            >
              <div class="w-full h-full flex items-end justify-center gap-1">
                <div
                  class="w-full max-w-6 rounded-t-xs bg-primary transition-all duration-200 group-hover:opacity-80"
                  :style="{ height: `${barHeightPct(pt.sales)}%` }"
                />
                <div
                  v-if="isAdmin"
                  class="w-full max-w-6 rounded-t-xs bg-warning transition-all duration-200 group-hover:opacity-80"
                  :style="{ height: `${barHeightPct(pt.profit)}%` }"
                />
              </div>
              <span class="text-[11px] text-muted tabular-nums truncate max-w-full">
                {{ pt.label }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="lg:col-span-4 space-y-4">
        <div class="card bg-default border border-default shadow-xs">
          <div class="card-body p-4 space-y-3">
            <h3 class="font-semibold text-sm text-highlighted pb-2 border-b border-default">
              ຊ່ອງທາງຊຳລະເງິນ (ປີນີ້)
            </h3>
            <div class="space-y-2.5 text-xs">
              <div v-for="pm in summary?.payment_breakdown || []" :key="pm.method" class="space-y-1">
                <div class="flex justify-between tabular-nums">
                  <span class="font-medium text-highlighted">{{ paymentLabel(pm.method) }} ({{ pm.count }})</span>
                  <span class="text-muted">{{ formatLAK(pm.amount) }} ({{ paymentPct(pm.amount) }}%)</span>
                </div>
                <progress
                  class="progress w-full h-1.5"
                  :class="pm.method === 'cash' ? 'progress-primary' : pm.method === 'transfer' ? 'progress-info' : 'progress-warning'"
                  :value="paymentPct(pm.amount)"
                  max="100"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="card bg-default border border-default shadow-xs">
          <div class="card-body p-4 space-y-2.5 text-xs">
            <div class="flex justify-between items-center">
              <span class="text-muted">ສິນຄ້າໃກ້ໝົດ</span>
              <span class="badge badge-error badge-soft badge-sm font-semibold">
                {{ summary?.low_stock_count || 0 }} / {{ summary?.total_parts || 0 }}
              </span>
            </div>
            <div v-if="isAdmin" class="flex justify-between items-center tabular-nums">
              <span class="text-muted">ຊື້ເຂົ້າເດືອນນີ້</span>
              <span class="font-semibold text-highlighted">{{ formatLAK(summary?.month_purchases) }}</span>
            </div>
            <div v-if="isAdmin" class="flex justify-between items-center tabular-nums">
              <span class="text-muted">ມູນຄ່າຄັງ (ຕົ້ນທຶນ)</span>
              <span class="font-bold text-primary">{{ formatLAK(summary?.inventory_value) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Tables -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="card bg-default border border-default shadow-xs">
        <div class="card-body p-4 space-y-2">
          <div class="flex items-center justify-between pb-2 border-b border-default">
            <h3 class="font-semibold text-sm text-highlighted">
              ອາໄຫຼ່ໃກ້ໝົດສະຕັອກ
            </h3>
            <NuxtLink to="/purchases" class="btn btn-xs btn-primary">
              ສັ່ງຊື້ເພີ່ມ
            </NuxtLink>
          </div>

          <div v-if="!summary?.low_stock_parts?.length" class="text-xs text-muted py-6 text-center">
            ສະຕັອກອາໄຫຼ່ທັງໝົດຢູ່ໃນລະດັບປົກກະຕິ
          </div>
          <table v-else class="table table-xs table-zebra">
            <tbody>
              <tr v-for="part in summary.low_stock_parts" :key="part.id">
                <td>
                  <p class="font-medium text-highlighted">
                    {{ part.name }}
                  </p>
                  <p class="text-[11px] text-muted">
                    {{ part.sku }} • ຊັ້ນ {{ part.rack_location || '-' }}
                  </p>
                </td>
                <td class="text-right">
                  <span class="badge badge-error badge-soft badge-xs">
                    ເຫຼືອ {{ part.stock_qty }} / {{ part.min_stock }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card bg-default border border-default shadow-xs">
        <div class="card-body p-4 space-y-2">
          <div class="flex items-center justify-between pb-2 border-b border-default">
            <h3 class="font-semibold text-sm text-highlighted">
              ບິນຂາຍລ່າສຸດ
            </h3>
            <NuxtLink to="/sales" class="btn btn-xs btn-ghost">
              ເບິ່ງທັງໝົດ
            </NuxtLink>
          </div>

          <div v-if="!summary?.recent_sales?.length" class="text-xs text-muted py-6 text-center">
            ຍັງບໍ່ມີລາຍການຂາຍ
          </div>
          <table v-else class="table table-xs table-zebra">
            <tbody>
              <tr v-for="sale in summary.recent_sales" :key="sale.id">
                <td>
                  <p class="font-medium text-highlighted">
                    {{ sale.invoice_no }}
                  </p>
                  <p class="text-[11px] text-muted">
                    {{ sale.customer?.name || 'ລູກຄ້າທົ່ວໄປ' }} • {{ formatDateTime(sale.created_at) }}
                  </p>
                </td>
                <td class="text-right tabular-nums">
                  <p class="font-semibold text-primary">
                    {{ formatLAK(sale.total_amount) }}
                  </p>
                  <span class="badge badge-xs badge-ghost">
                    {{ sale.payment_method }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
