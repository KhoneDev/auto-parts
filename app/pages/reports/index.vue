<script setup lang="ts">
import type { ReportOverview } from '~/types'

const { request } = useApi()
const { formatLAK, formatTHB, resolveImageUrl } = useCurrency()

const toISODate = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const now = new Date()
const from = ref(toISODate(new Date(now.getFullYear(), now.getMonth(), 1)))
const to = ref(toISODate(now))
const loading = ref(false)
const report = ref<ReportOverview | null>(null)

const profitMarginPct = computed(() => {
  if (!report.value?.total_sales) return 0
  return Math.round((report.value.gross_profit / report.value.total_sales) * 1000) / 10
})

const inventoryProfitPotential = computed(() => {
  if (!report.value) return 0
  return Math.max(0, report.value.inventory_retail_value - report.value.inventory_cost_value)
})

const topParts = computed(() => report.value?.top_parts || [])
const topThree = computed(() => topParts.value.slice(0, 3))
const maxPartRevenue = computed(() =>
  Math.max(...topParts.value.map(p => p.revenue), 1)
)

const hoveredChannel = ref<number | null>(null)

const cashflowChannels = computed(() => {
  const cf = report.value?.cashflow
  const thbRate = 650
  return [
    {
      key: 'cash_lak',
      label: 'ເງິນສົດ (₭)',
      short: 'ສົດ ₭',
      currency: 'LAK' as const,
      color: '#2563eb',
      income: cf?.income_cash_lak || 0,
      expense: cf?.expense_cash_lak || 0,
      incomeLAK: cf?.income_cash_lak || 0,
      expenseLAK: cf?.expense_cash_lak || 0
    },
    {
      key: 'transfer_lak',
      label: 'ໂອນ QR (₭)',
      short: 'ໂອນ ₭',
      currency: 'LAK' as const,
      color: '#10b981',
      income: cf?.income_transfer_lak || 0,
      expense: cf?.expense_transfer_lak || 0,
      incomeLAK: cf?.income_transfer_lak || 0,
      expenseLAK: cf?.expense_transfer_lak || 0
    },
    {
      key: 'cash_thb',
      label: 'ເງິນສົດ (฿)',
      short: 'ສົດ ฿',
      currency: 'THB' as const,
      color: '#f59e0b',
      income: cf?.income_cash_thb || 0,
      expense: cf?.expense_cash_thb || 0,
      incomeLAK: (cf?.income_cash_thb || 0) * thbRate,
      expenseLAK: (cf?.expense_cash_thb || 0) * thbRate
    },
    {
      key: 'transfer_thb',
      label: 'ໂອນເງິນ (฿)',
      short: 'ໂອນ ฿',
      currency: 'THB' as const,
      color: '#8b5cf6',
      income: cf?.income_transfer_thb || 0,
      expense: cf?.expense_transfer_thb || 0,
      incomeLAK: (cf?.income_transfer_thb || 0) * thbRate,
      expenseLAK: (cf?.expense_transfer_thb || 0) * thbRate
    }
  ]
})

const maxCashflowVal = computed(() =>
  Math.max(
    ...cashflowChannels.value.flatMap(c => [c.incomeLAK, c.expenseLAK]),
    100000
  )
)

const cfBarHeight = (lakVal: number) => {
  if (!lakVal || lakVal <= 0) return 3
  return Math.max(6, Math.round((lakVal / maxCashflowVal.value) * 100))
}

const totalIncomeForDonut = computed(() =>
  cashflowChannels.value.reduce((s, c) => s + c.incomeLAK, 0)
)

const donutSegments = computed(() => {
  const total = totalIncomeForDonut.value
  const radius = 42
  const circumference = 2 * Math.PI * radius
  let offset = 0
  return cashflowChannels.value.map((ch) => {
    const pct = total > 0 ? ch.incomeLAK / total : 0
    const length = pct * circumference
    const seg = {
      ...ch,
      pct: Math.round(pct * 100),
      dasharray: `${length} ${circumference}`,
      dashoffset: -offset
    }
    offset += length
    return seg
  })
})

const fmtCh = (val: number, curr: 'LAK' | 'THB') =>
  curr === 'THB' ? formatTHB(val) : formatLAK(val)

const revenueSharePct = (rev: number) => {
  if (!report.value?.total_sales) return 0
  return Math.round((rev / report.value.total_sales) * 100)
}

const barPct = (rev: number) => Math.max(6, Math.round((rev / maxPartRevenue.value) * 100))

const partMarginPct = (rev: number, profit: number) => {
  if (!rev) return 0
  return Math.round((profit / rev) * 100)
}

const loadReport = async () => {
  loading.value = true
  try {
    report.value = await request<ReportOverview>(`/reports/overview?from=${from.value}&to=${to.value}`)
  } finally {
    loading.value = false
  }
}

const exportPDF = () => {
  if (!report.value) return
  const r = report.value
  const cfRows = cashflowChannels.value.map(ch => `
    <tr>
      <td>${ch.label}</td>
      <td class="right green">+${fmtCh(ch.income, ch.currency)}</td>
      <td class="right red">-${fmtCh(ch.expense, ch.currency)}</td>
      <td class="right bold">${fmtCh(ch.income - ch.expense, ch.currency)}</td>
    </tr>
  `).join('')

  const topRows = topParts.value.length
    ? topParts.value.map((p, idx) => `
      <tr>
        <td class="center bold">#${idx + 1}</td>
        <td class="mono">${p.sku}</td>
        <td>${p.part_name}</td>
        <td class="right">${p.total_qty}</td>
        <td class="right blue bold">${formatLAK(p.revenue)}</td>
        <td class="right green bold">${formatLAK(p.profit)}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="6" class="center muted">ບໍ່ມີຂໍ້ມູນການຂາຍໃນຊ່ວງເວລານີ້</td></tr>'

  const win = window.open('', '_blank', 'width=900,height=1000')
  if (!win) return
  win.document.write(`<!doctype html>
  <html lang="lo">
  <head>
    <meta charset="utf-8" />
    <title>ລາຍງານຮ້ານອາໄຫຼ່ລົດ (${r.from} - ${r.to})</title>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Lao:wght@400;600;700&display=swap" />
    <style>
      @page { size: A4; margin: 14mm; }
      body { font-family: 'Noto Sans Lao', sans-serif; color: #0f172a; margin: 0; font-size: 12px; line-height: 1.5; }
      .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
      .brand { display: flex; align-items: center; gap: 10px; }
      .brand img { height: 42px; width: auto; object-fit: contain; }
      h1 { margin: 0; font-size: 17px; }
      h2 { margin: 16px 0 6px; font-size: 13px; border-left: 3px solid #2563eb; padding-left: 8px; }
      .muted { color: #64748b; font-size: 11px; }
      .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
      .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #f8fafc; }
      .kpi-val { font-size: 15px; font-weight: 700; margin-top: 2px; }
      table { width: 100%; border-collapse: collapse; margin-top: 6px; }
      th, td { border: 1px solid #cbd5e1; padding: 6px 8px; font-size: 11.5px; }
      th { background: #f1f5f9; text-align: left; font-weight: 600; }
      .right { text-align: right; }
      .center { text-align: center; }
      .bold { font-weight: 700; }
      .mono { font-family: monospace; font-size: 11px; }
      .blue { color: #2563eb; }
      .green { color: #059669; }
      .red { color: #dc2626; }
      .signs { display: flex; justify-content: space-between; margin-top: 32px; padding: 0 24px; }
      .sign-box { text-align: center; width: 200px; }
      .sign-line { border-bottom: 1px dashed #64748b; height: 38px; margin-bottom: 6px; }
    </style>
  </head>
  <body>
    <div class="header">
      <div class="brand">
        <img src="/images/logo-dark.png" alt="Logo" />
        <div>
          <h1>ລາຍງານສະຫຼຸບຜົນປະກອບການຮ້ານອາໄຫຼ່ລົດ</h1>
          <div class="muted">ຊ່ວງວັນທີ: <strong>${r.from}</strong> ຫາ <strong>${r.to}</strong></div>
        </div>
      </div>
      <div class="right muted">
        <div>ວັນທີພິມລາຍງານ</div>
        <div>${new Date().toLocaleString('lo-LA')}</div>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi">
        <div class="muted">ຍອດຂາຍລວມ (${r.total_orders} ບິນ)</div>
        <div class="kpi-val blue">${formatLAK(r.total_sales)}</div>
      </div>
      <div class="kpi">
        <div class="muted">ຕົ້ນທຶນສິນຄ້າທີ່ຂາຍ</div>
        <div class="kpi-val">${formatLAK(r.total_cost)}</div>
      </div>
      <div class="kpi">
        <div class="muted">ກຳໄລຂັ້ນຕົ້ນ (${profitMarginPct.value}%)</div>
        <div class="kpi-val green">${formatLAK(r.gross_profit)}</div>
      </div>
      <div class="kpi">
        <div class="muted">ຍອດຊື້ເຂົ້າຮ້ານ</div>
        <div class="kpi-val">${formatLAK(r.total_purchases)}</div>
      </div>
    </div>

    <h2>1. ສະຫຼຸບລາຍຮັບ - ລາຍຈ່າຍ ແຍກຕາມຊ່ອງທາງ (ເງິນສົດ / ໂອນ / ເງິນບາດ)</h2>
    <table>
      <thead>
        <tr>
          <th>ຊ່ອງທາງ / ສະກຸນເງິນ</th>
          <th class="right">ລາຍຮັບ (ຂາຍອອກ)</th>
          <th class="right">ລາຍຈ່າຍ (ຊື້ເຂົ້າ)</th>
          <th class="right">ຄົງເຫຼືອສຸດທິ</th>
        </tr>
      </thead>
      <tbody>${cfRows}</tbody>
    </table>

    <h2>2. ມູນຄ່າສິນຄ້າຄົງຄັງປັດຈຸບັນ</h2>
    <table>
      <tbody>
        <tr>
          <td>ມູນຄ່າຄັງ (ລາຄາທຶນ)</td>
          <td class="right bold">${formatLAK(r.inventory_cost_value)}</td>
          <td>ມູນຄ່າຄັງ (ລາຄາຂາຍທົ່ວໄປ)</td>
          <td class="right blue bold">${formatLAK(r.inventory_retail_value)}</td>
        </tr>
      </tbody>
    </table>

    <h2>3. 10 ອັນດັບອາໄຫຼ່ຂາຍດີ</h2>
    <table>
      <thead>
        <tr>
          <th class="center" style="width:48px;">ອັນດັບ</th>
          <th style="width:110px;">SKU</th>
          <th>ຊື່ອາໄຫຼ່</th>
          <th class="right" style="width:65px;">ຈຳນວນ</th>
          <th class="right" style="width:110px;">ຍອດຂາຍ</th>
          <th class="right" style="width:100px;">ກຳໄລ</th>
        </tr>
      </thead>
      <tbody>${topRows}</tbody>
    </table>

    <div class="signs">
      <div class="sign-box">
        <div class="sign-line"></div>
        <div>ຜູ້ຈັດທຳລາຍງານ</div>
      </div>
      <div class="sign-box">
        <div class="sign-line"></div>
        <div>ຜູ້ອະນຸມັດ / ເຈົ້າຂອງຮ້ານ</div>
      </div>
    </div>
  </body>
  </html>`)
  win.document.close()
  win.focus()
  setTimeout(() => {
    win.print()
  }, 450)
}

const exportCSV = () => {
  if (!report.value) return
  const rows = [
    ['ອັນດັບ', 'SKU', 'ຊື່ອາໄຫຼ່', 'ຈຳນວນຂາຍ', 'ຍອດຂາຍ (LAK)', 'ກຳໄລ (LAK)'],
    ...topParts.value.map((p, i) => [
      String(i + 1),
      p.sku,
      `"${p.part_name.replace(/"/g, '""')}"`,
      String(p.total_qty),
      String(p.revenue),
      String(p.profit)
    ])
  ]
  const csv = '\uFEFF' + rows.map(r => r.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `auto-parts-report-${from.value}-to-${to.value}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

onMounted(loadReport)
</script>

<template>
  <div class="space-y-5">
    <!-- Top Header & Filter Controls -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold text-highlighted">
          ລາຍງານກຳໄລ & ອັນດັບສິນຄ້າຂາຍດີ
        </h2>
        <p class="text-xs text-muted">
          ສະຫຼຸບຍອດຂາຍ, ຕົ້ນທຶນ, ກຳໄລຂັ້ນຕົ້ນ ແລະ ອາໄຫຼ່ທີ່ຂາຍດີທີ່ສຸດ
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input v-model="from" type="date" class="input input-bordered input-sm w-36" @change="loadReport">
        <span class="text-xs text-muted">-</span>
        <input v-model="to" type="date" class="input input-bordered input-sm w-36" @change="loadReport">
        <button type="button" class="btn btn-sm btn-primary" :disabled="loading" @click="loadReport">
          <span v-if="loading" class="loading loading-spinner loading-xs" />
          <UIcon v-else name="i-lucide-refresh-cw" class="size-3.5" />
          ດຶງລາຍງານ
        </button>
        <button type="button" class="btn btn-sm btn-outline" :disabled="!report" @click="exportPDF">
          <UIcon name="i-lucide-file-text" class="size-3.5" />
          Export PDF
        </button>
        <button type="button" class="btn btn-sm btn-outline" :disabled="!topParts.length" @click="exportCSV">
          <UIcon name="i-lucide-download" class="size-3.5" />
          Export CSV
        </button>
      </div>
    </div>

    <!-- Financial KPI Strip -->
    <div class="stats stats-vertical lg:stats-horizontal w-full bg-default border border-default shadow-xs">
      <div class="stat py-3.5 px-5">
        <div class="stat-title text-xs">
          ຍອດຂາຍລວມ ({{ report?.total_orders || 0 }} ບິນ)
        </div>
        <div class="stat-value text-2xl text-primary tabular-nums mt-0.5">
          {{ formatLAK(report?.total_sales) }}
        </div>
      </div>

      <div class="stat py-3.5 px-5">
        <div class="stat-title text-xs">
          ຕົ້ນທຶນສິນຄ້າທີ່ຂາຍ
        </div>
        <div class="stat-value text-2xl text-highlighted tabular-nums mt-0.5">
          {{ formatLAK(report?.total_cost) }}
        </div>
      </div>

      <div class="stat py-3.5 px-5">
        <div class="stat-title text-xs flex items-center justify-between">
          <span>ກຳໄລຂັ້ນຕົ້ນ</span>
          <span class="badge badge-success badge-soft badge-xs font-semibold">
            {{ profitMarginPct }}%
          </span>
        </div>
        <div class="stat-value text-2xl text-success tabular-nums mt-0.5">
          {{ formatLAK(report?.gross_profit) }}
        </div>
      </div>

      <div class="stat py-3.5 px-5">
        <div class="stat-title text-xs">
          ຍອດຊື້ເຂົ້າຮ້ານ (ຮັບແລ້ວ)
        </div>
        <div class="stat-value text-2xl text-highlighted tabular-nums mt-0.5">
          {{ formatLAK(report?.total_purchases) }}
        </div>
      </div>
    </div>

    <!-- Income & Expense Visual Charts: Cash / Transfer / THB -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <!-- Left: Grouped Bar Chart (Income vs Expense by Channel) -->
      <div class="lg:col-span-7 card bg-default border border-default shadow-xs">
        <div class="card-body p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-default">
            <h3 class="font-semibold text-sm text-highlighted flex items-center gap-2">
              <UIcon name="i-lucide-bar-chart-2" class="size-4 text-primary" />
              ກຣາຟລາຍຮັບ - ລາຍຈ່າຍ ແຍກຊ່ອງທາງ (ສົດ / ໂອນ / ບາດ)
            </h3>
            <div class="flex items-center gap-3 text-xs text-muted">
              <span class="flex items-center gap-1.5">
                <span class="size-2.5 rounded-xs bg-success inline-block" />
                ລາຍຮັບ
              </span>
              <span class="flex items-center gap-1.5">
                <span class="size-2.5 rounded-xs bg-error inline-block" />
                ລາຍຈ່າຍ
              </span>
            </div>
          </div>

          <!-- Hover Summary Strip -->
          <div class="h-6 flex items-center justify-between px-2.5 rounded bg-elevated text-xs">
            <template v-if="hoveredChannel !== null && cashflowChannels[hoveredChannel]">
              <span class="font-semibold text-highlighted">
                {{ cashflowChannels[hoveredChannel]?.label }}
              </span>
              <div class="flex items-center gap-3 tabular-nums">
                <span class="text-success font-semibold">
                  ຮັບ: +{{ fmtCh(cashflowChannels[hoveredChannel]!.income, cashflowChannels[hoveredChannel]!.currency) }}
                </span>
                <span class="text-error font-semibold">
                  ຈ່າຍ: -{{ fmtCh(cashflowChannels[hoveredChannel]!.expense, cashflowChannels[hoveredChannel]!.currency) }}
                </span>
                <span class="font-bold text-highlighted">
                  ສຸດທິ: {{ fmtCh(cashflowChannels[hoveredChannel]!.income - cashflowChannels[hoveredChannel]!.expense, cashflowChannels[hoveredChannel]!.currency) }}
                </span>
              </div>
            </template>
            <template v-else>
              <span class="text-muted">ເລື່ອນເມົ້າໃສ່ແທ່ງກຣາຟເພື່ອເບິ່ງລາຍລະອຽດແຕ່ລະຊ່ອງທາງ</span>
              <span v-if="(report?.cashflow?.income_credit_lak || 0) > 0" class="text-warning font-medium tabular-nums">
                ຕິດໜີ້: {{ formatLAK(report?.cashflow?.income_credit_lak) }}
              </span>
            </template>
          </div>

          <!-- Grouped Bars -->
          <div class="h-48 flex items-end justify-around gap-4 pt-3 pb-1 px-2 border-b border-default">
            <div
              v-for="(ch, idx) in cashflowChannels"
              :key="ch.key"
              class="flex-1 h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer group"
              @mouseenter="hoveredChannel = idx"
              @mouseleave="hoveredChannel = null"
            >
              <div class="w-full h-full flex items-end justify-center gap-1.5">
                <div
                  class="w-7 rounded-t-sm bg-success transition-all duration-300 group-hover:opacity-85"
                  :style="{ height: `${cfBarHeight(ch.incomeLAK)}%` }"
                />
                <div
                  class="w-7 rounded-t-sm bg-error transition-all duration-300 group-hover:opacity-85"
                  :style="{ height: `${cfBarHeight(ch.expenseLAK)}%` }"
                />
              </div>
              <span class="text-xs font-medium text-highlighted">
                {{ ch.short }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: SVG Donut Chart + Channel Net Balance Legend -->
      <div class="lg:col-span-5 card bg-default border border-default shadow-xs">
        <div class="card-body p-4 space-y-3">
          <h3 class="font-semibold text-sm text-highlighted pb-2 border-b border-default flex items-center gap-2">
            <UIcon name="i-lucide-pie-chart" class="size-4 text-primary" />
            ສັດສ່ວນລາຍຮັບ & ຍອດຄົງເຫຼືອສຸດທິ
          </h3>

          <div class="flex items-center gap-4">
            <!-- Donut SVG -->
            <div class="relative size-28 shrink-0">
              <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="currentColor"
                  class="text-elevated"
                  stroke-width="12"
                />
                <circle
                  v-for="seg in donutSegments"
                  :key="seg.key"
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  :stroke="seg.color"
                  stroke-width="12"
                  :stroke-dasharray="seg.dasharray"
                  :stroke-dashoffset="seg.dashoffset"
                  class="transition-all duration-500"
                />
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span class="text-[10px] text-muted">ລາຍຮັບ</span>
                <span class="text-xs font-bold text-highlighted">100%</span>
              </div>
            </div>

            <!-- Channel Breakdown Legend -->
            <div class="flex-1 space-y-2 text-xs">
              <div
                v-for="seg in donutSegments"
                :key="seg.key"
                class="flex items-center justify-between gap-2"
              >
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="size-2.5 rounded-full shrink-0" :style="{ backgroundColor: seg.color }" />
                  <span class="truncate text-highlighted font-medium">{{ seg.label }}</span>
                </div>
                <div class="text-right tabular-nums shrink-0">
                  <span class="font-bold text-highlighted">{{ fmtCh(seg.income - seg.expense, seg.currency) }}</span>
                  <span class="text-[10px] text-muted ml-1">({{ seg.pct }}%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Inventory Valuation Bar -->
    <div class="card bg-default border border-default shadow-xs">
      <div class="card-body p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div>
          <p class="text-xs text-muted">
            ມູນຄ່າຄັງປັດຈຸບັນ (ລາຄາທຶນ)
          </p>
          <p class="text-lg font-bold text-highlighted tabular-nums mt-0.5">
            {{ formatLAK(report?.inventory_cost_value) }}
          </p>
        </div>
        <div>
          <p class="text-xs text-muted">
            ມູນຄ່າຄັງປັດຈຸບັນ (ລາຄາຂາຍທົ່ວໄປ)
          </p>
          <p class="text-lg font-bold text-primary tabular-nums mt-0.5">
            {{ formatLAK(report?.inventory_retail_value) }}
          </p>
        </div>
        <div class="md:text-right">
          <p class="text-xs text-muted">
            ຄາດຄະເນກຳໄລຈາກສະຕັອກຄົງຄັງ
          </p>
          <p class="text-lg font-bold text-success tabular-nums mt-0.5">
            +{{ formatLAK(inventoryProfitPotential) }}
          </p>
        </div>
      </div>
    </div>

    <!-- Top 3 Best-Selling Spotlight Cards -->
    <div v-if="topThree.length" class="space-y-2.5">
      <h3 class="text-sm font-bold text-highlighted flex items-center gap-2">
        <UIcon name="i-lucide-trophy" class="size-4 text-warning" />
        3 ອັນດັບອາໄຫຼ່ຂາຍດີທີ່ສຸດ
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div
          v-for="(item, idx) in topThree"
          :key="item.part_id"
          class="card bg-default border shadow-xs transition-all"
          :class="idx === 0 ? 'border-primary/50' : 'border-default'"
        >
          <div class="card-body p-3.5 space-y-3">
            <div class="flex items-start gap-3">
              <div class="relative size-14 rounded-lg border border-default bg-elevated overflow-hidden shrink-0 flex items-center justify-center">
                <img
                  v-if="item.image_url"
                  :src="resolveImageUrl(item.image_url)"
                  :alt="item.part_name"
                  class="w-full h-full object-contain p-0.5"
                >
                <UIcon v-else name="i-lucide-wrench" class="size-6 text-muted" />
                <span
                  class="badge badge-xs font-bold absolute top-0.5 left-0.5"
                  :class="idx === 0 ? 'badge-primary' : idx === 1 ? 'badge-neutral' : 'badge-warning'"
                >
                  #{{ idx + 1 }}
                </span>
              </div>
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-sm text-highlighted line-clamp-2 leading-snug">
                  {{ item.part_name }}
                </p>
                <p class="text-[11px] font-mono text-muted mt-0.5">
                  {{ item.sku }} • ຂາຍໄດ້ {{ item.total_qty }} ຊິ້ນ
                </p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2 pt-2 border-t border-default text-xs tabular-nums">
              <div>
                <p class="text-[11px] text-muted">
                  ຍອດຂາຍ ({{ revenueSharePct(item.revenue) }}%)
                </p>
                <p class="font-bold text-primary text-sm">
                  {{ formatLAK(item.revenue) }}
                </p>
              </div>
              <div class="text-right">
                <p class="text-[11px] text-muted">
                  ກຳໄລ ({{ partMarginPct(item.revenue, item.profit) }}%)
                </p>
                <p class="font-bold text-success text-sm">
                  {{ formatLAK(item.profit) }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Full Top 10 Ranking Leaderboard Table -->
    <div class="card bg-default border border-default shadow-xs">
      <div class="card-body p-4 space-y-3">
        <div class="flex items-center justify-between pb-2 border-b border-default">
          <h3 class="font-semibold text-sm text-highlighted">
            ຕາຕະລາງ 10 ອັນດັບອາໄຫຼ່ຂາຍດີ
          </h3>
          <span class="text-xs text-muted">
            {{ report?.from }} ຫາ {{ report?.to }}
          </span>
        </div>

        <div v-if="!topParts.length" class="py-10 text-center text-sm text-muted">
          ຍັງບໍ່ມີຂໍ້ມູນການຂາຍໃນຊ່ວງເວລານີ້
        </div>

        <div v-else class="overflow-x-auto">
          <table class="table table-sm table-zebra">
            <thead>
              <tr>
                <th class="w-14 text-center">
                  ອັນດັບ
                </th>
                <th>ອາໄຫຼ່</th>
                <th class="w-44">
                  ສັດສ່ວນຍອດຂາຍ
                </th>
                <th class="text-right">
                  ຈຳນວນ
                </th>
                <th class="text-right">
                  ຍອດຂາຍ
                </th>
                <th class="text-right">
                  ກຳໄລ
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(p, idx) in topParts" :key="p.part_id">
                <td class="text-center">
                  <span
                    class="badge badge-xs font-bold"
                    :class="idx === 0 ? 'badge-primary' : idx === 1 ? 'badge-neutral' : idx === 2 ? 'badge-warning' : 'badge-ghost'"
                  >
                    #{{ idx + 1 }}
                  </span>
                </td>
                <td>
                  <div class="flex items-center gap-2.5">
                    <div class="size-9 rounded border border-default bg-elevated overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        v-if="p.image_url"
                        :src="resolveImageUrl(p.image_url)"
                        :alt="p.part_name"
                        class="w-full h-full object-contain p-0.5"
                      >
                      <UIcon v-else name="i-lucide-wrench" class="size-4 text-muted" />
                    </div>
                    <div>
                      <p class="font-medium text-highlighted text-xs">
                        {{ p.part_name }}
                      </p>
                      <p class="text-[11px] font-mono text-muted">
                        {{ p.sku }}
                      </p>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="flex items-center gap-2">
                    <progress
                      class="progress progress-primary h-1.5 flex-1"
                      :value="barPct(p.revenue)"
                      max="100"
                    />
                    <span class="text-[11px] text-muted tabular-nums w-8 text-right">
                      {{ revenueSharePct(p.revenue) }}%
                    </span>
                  </div>
                </td>
                <td class="text-right font-medium tabular-nums">
                  {{ p.total_qty }}
                </td>
                <td class="text-right font-semibold text-primary tabular-nums">
                  {{ formatLAK(p.revenue) }}
                </td>
                <td class="text-right font-semibold text-success tabular-nums">
                  {{ formatLAK(p.profit) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
