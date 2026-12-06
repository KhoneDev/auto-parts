<script setup lang="ts">
import type { Sale } from '~/types'

const { request } = useApi()
const { formatLAK, formatTHB, formatDateTime } = useCurrency()
const toast = useToast()

const sales = ref<Sale[]>([])
const loading = ref(false)
const cancellingId = ref<number | null>(null)
const selectedSale = ref<Sale | null>(null)
const showDetail = ref(false)
const cancelTarget = ref<Sale | null>(null)
const showCancelConfirm = ref(false)

const search = ref('')
const statusFilter = ref('all')

const toISODate = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const todayStr = toISODate(new Date())
const selectedDate = ref(todayStr)

const filteredTotal = computed(() =>
  sales.value.filter(s => s.status !== 'cancelled').reduce((sum, s) => sum + Number(s.total_amount || 0), 0)
)

const loadSales = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams()
    if (search.value.trim()) params.set('q', search.value.trim())
    if (statusFilter.value !== 'all') params.set('status', statusFilter.value)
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
  await loadSales()
}

const showToday = async () => {
  selectedDate.value = toISODate(new Date())
  await loadSales()
}

const openDetail = (sale: Sale) => {
  selectedSale.value = sale
  showDetail.value = true
}

const printSale = (sale: Sale) => {
  const lakItems = (sale.items || []).filter(i => (i.currency || 'LAK') !== 'THB')
  const thbItems = (sale.items || []).filter(i => i.currency === 'THB')

  const renderRows = (items: typeof lakItems, curr: 'LAK' | 'THB') => items.map(it => `
    <tr>
      <td style="padding:4px 0;border-bottom:1px dashed #ccc;">
        <div>${it.part?.name || '-'}</div>
        <div style="font-size:11px;color:#555;">${it.qty} × ${curr === 'THB' ? formatTHB(it.unit_price) : formatLAK(it.unit_price)}</div>
      </td>
      <td style="padding:4px 0;border-bottom:1px dashed #ccc;text-align:right;white-space:nowrap;">
        ${curr === 'THB' ? formatTHB(it.subtotal) : formatLAK(it.subtotal)}
      </td>
    </tr>
  `).join('')

  const lakSection = lakItems.length
    ? `<div style="font-weight:bold;font-size:12px;margin:8px 0 4px;">ລາຍການເງິນກີບ (LAK)</div><table><tbody>${renderRows(lakItems, 'LAK')}</tbody></table>`
    : ''
  const thbSection = thbItems.length
    ? `<div style="font-weight:bold;font-size:12px;margin:10px 0 4px;">ລາຍການເງິນບາດ (THB)</div><table><tbody>${renderRows(thbItems, 'THB')}</tbody></table>`
    : ''

  const totalsHtml = `
    ${sale.discount > 0 ? `<div class="row"><span>ສ່ວນຫຼຸດ</span><span>${formatLAK(sale.discount)}</span></div>` : ''}
    ${(sale.total_lak || 0) > 0 || !(sale.total_thb || 0) ? `<div class="row total"><span>ລວມເງິນກີບ (LAK)</span><span>${formatLAK(sale.total_lak || sale.total_amount)}</span></div>` : ''}
    ${(sale.total_thb || 0) > 0 ? `<div class="row total"><span>ລວມເງິນບາດ (THB)</span><span>${formatTHB(sale.total_thb)}</span></div>` : ''}
  `

  const win = window.open('', '_blank', 'width=420,height=650')
  if (!win) return
  win.document.write(`<!doctype html>
  <html lang="lo">
  <head>
    <meta charset="utf-8" />
    <title>ໃບບິນ ${sale.invoice_no}</title>
    <style>
      body { font-family: 'Noto Sans Lao', sans-serif; margin: 0; padding: 16px; color: #111; font-size: 13px; }
      .center { text-align: center; }
      h2 { margin: 0 0 4px; font-size: 16px; }
      .meta { font-size: 11px; color: #444; margin: 2px 0; }
      hr { border: none; border-top: 1px dashed #999; margin: 10px 0; }
      table { width: 100%; border-collapse: collapse; }
      .row { display: flex; justify-content: space-between; margin: 4px 0; }
      .total { font-size: 15px; font-weight: bold; margin-top: 6px; }
      .cancelled { color: #dc2626; font-weight: bold; border: 1px solid #dc2626; padding: 3px 8px; display: inline-block; margin-top: 6px; }
    </style>
  </head>
  <body>
    <div class="center">
      <img src="/images/logo-dark.png" alt="Logo" style="height:44px;margin:0 auto 6px;display:block;object-fit:contain;" />
      <h2>ຮ້ານຂາຍອາໄຫຼ່ລົດ</h2>
      <div class="meta">ໃບບິນຮັບເງິນ (Receipt)</div>
      <div class="meta">ເລກບິນ: <strong>${sale.invoice_no}</strong></div>
      <div class="meta">ວັນທີ: ${formatDateTime(sale.created_at)}</div>
      <div class="meta">ລູກຄ້າ: ${sale.customer?.name || 'ລູກຄ້າທົ່ວໄປ'}</div>
      <div class="meta">ພະນັກງານ: ${sale.user?.name || '-'}</div>
      ${sale.status === 'cancelled' ? '<div class="cancelled">ຍົກເລີກແລ້ວ (CANCELLED)</div>' : ''}
    </div>
    <hr />
    ${lakSection}
    ${thbSection}
    <hr />
    ${totalsHtml}
    <div class="row"><span>ຊຳລະດ້ວຍ</span><span>${sale.payment_method}</span></div>
    <hr />
    <div class="center meta">ຂອບໃຈທີ່ໃຊ້ບໍລິການ</div>
  </body>
  </html>`)
  win.document.close()
  win.focus()
  setTimeout(() => {
    win.print()
  }, 250)
}

const cancelSale = (sale: Sale) => {
  cancelTarget.value = sale
  showCancelConfirm.value = true
}

const confirmCancelSale = async () => {
  const sale = cancelTarget.value
  if (!sale) return
  cancellingId.value = sale.id
  try {
    const res = await request<{ data: Sale }>(`/sales/${sale.id}/cancel`, { method: 'PATCH' })
    toast.add({ title: `ຍົກເລີກບິນ ${sale.invoice_no} ແລະ ຄືນສະຕັອກສຳເລັດ`, color: 'success' })
    if (selectedSale.value?.id === sale.id) {
      selectedSale.value = res.data
    }
    showCancelConfirm.value = false
    cancelTarget.value = null
    await loadSales()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດຍົກເລີກບິນໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    cancellingId.value = null
  }
}

const statusLabel = (st: string) => {
  if (st === 'paid') return 'ຊຳລະແລ້ວ'
  if (st === 'cancelled') return 'ຍົກເລີກແລ້ວ'
  if (st === 'partial') return 'ຊຳລະບາງສ່ວນ'
  return 'ຄ້າງຊຳລະ'
}

onMounted(loadSales)
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold text-highlighted">
          ປະຫວັດການຂາຍ
        </h2>
        <p class="text-xs text-muted">
          ຄົ້ນຫາໃບບິນເກົ່າ, ພິມໃບບິນຄືນ ແລະ ຍົກເລີກໃບບິນ (ຄືນສະຕັອກອັດຕະໂນມັດ)
        </p>
      </div>
      <NuxtLink to="/pos" class="btn btn-sm btn-primary">
        <UIcon name="i-lucide-shopping-cart" class="size-4" />
        ໄປໜ້າຂາຍໜ້າຮ້ານ
      </NuxtLink>
    </div>

    <!-- Clean Single-Row Search & Date Picker Bar -->
    <div class="card bg-default border border-default shadow-xs">
      <div class="card-body p-3">
        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາ ເລກບິນ (INV-...) / ຊື່ລູກຄ້າ / ເບີໂທ..."
            class="input input-bordered input-sm flex-1 min-w-52"
            @keyup.enter="loadSales"
          >

          <input
            v-model="selectedDate"
            type="date"
            class="input input-bordered input-sm w-40"
            @change="loadSales"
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

          <select
            v-model="statusFilter"
            class="select select-bordered select-sm"
            @change="loadSales"
          >
            <option value="all">
              ທຸກສະຖານະ
            </option>
            <option value="paid">
              ຊຳລະແລ້ວ
            </option>
            <option value="unpaid">
              ຄ້າງຊຳລະ
            </option>
            <option value="cancelled">
              ຍົກເລີກແລ້ວ
            </option>
          </select>

          <button type="button" class="btn btn-sm btn-primary" @click="loadSales">
            <UIcon name="i-lucide-search" class="size-3.5" />
            ຄົ້ນຫາ
          </button>

          <div class="ml-auto text-xs text-muted tabular-nums">
            <strong>{{ sales.length }}</strong> ບິນ • <strong class="text-primary">{{ formatLAK(filteredTotal) }}</strong>
          </div>
        </div>
      </div>
    </div>

    <!-- Sales Table -->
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
                ສະຖານະ
              </th>
              <th class="text-right">
                ຍອດລວມ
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
            <tr v-else-if="!sales.length">
              <td colspan="7" class="py-8 text-center text-muted">
                ບໍ່ພົບໃບບິນທີ່ຄົ້ນຫາ
              </td>
            </tr>
            <tr
              v-for="s in sales"
              :key="s.id"
              :class="s.status === 'cancelled' ? 'opacity-60' : ''"
            >
              <td class="font-semibold text-highlighted">
                <span :class="s.status === 'cancelled' ? 'line-through' : ''">{{ s.invoice_no }}</span>
              </td>
              <td class="text-xs text-muted">
                {{ formatDateTime(s.created_at) }}
              </td>
              <td>
                {{ s.customer?.name || 'ລູກຄ້າທົ່ວໄປ' }}
              </td>
              <td class="text-muted text-xs">
                {{ s.user?.name || '-' }}
              </td>
              <td class="text-center">
                <span
                  class="badge badge-xs badge-soft"
                  :class="s.status === 'paid' ? 'badge-success' : s.status === 'cancelled' ? 'badge-error' : 'badge-warning'"
                >
                  {{ statusLabel(s.status) }}
                </span>
              </td>
              <td class="text-right font-semibold tabular-nums" :class="s.status === 'cancelled' ? 'line-through text-muted' : 'text-primary'">
                {{ formatLAK(s.total_amount) }}
              </td>
              <td class="text-right">
                <div class="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    class="btn btn-xs btn-ghost"
                    title="ເບິ່ງລາຍລະອຽດ"
                    @click="openDetail(s)"
                  >
                    <UIcon name="i-lucide-eye" class="size-3.5" />
                    ເບິ່ງ
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs btn-ghost text-primary"
                    title="ພິມໃບບິນ"
                    @click="printSale(s)"
                  >
                    <UIcon name="i-lucide-printer" class="size-3.5" />
                    ພິມ
                  </button>
                  <button
                    v-if="s.status !== 'cancelled'"
                    type="button"
                    class="btn btn-xs btn-ghost text-error"
                    :disabled="cancellingId === s.id"
                    title="ຍົກເລີກໃບບິນ"
                    @click="cancelSale(s)"
                  >
                    <UIcon name="i-lucide-ban" class="size-3.5" />
                    ຍົກເລີກ
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Invoice Detail Modal -->
    <UModal v-model:open="showDetail" :title="`ລາຍລະອຽດບິນ ${selectedSale?.invoice_no || ''}`">
      <template #body>
        <div v-if="selectedSale" class="space-y-3 text-sm">
          <div class="flex items-center justify-between text-xs text-muted">
            <span>ລູກຄ້າ: {{ selectedSale.customer?.name || 'ລູກຄ້າທົ່ວໄປ' }} • {{ formatDateTime(selectedSale.created_at) }}</span>
            <span
              class="badge badge-xs badge-soft"
              :class="selectedSale.status === 'paid' ? 'badge-success' : selectedSale.status === 'cancelled' ? 'badge-error' : 'badge-warning'"
            >
              {{ statusLabel(selectedSale.status) }}
            </span>
          </div>

          <div v-if="(selectedSale.items || []).some(i => (i.currency || 'LAK') !== 'THB')" class="space-y-1">
            <p class="text-xs font-semibold text-primary bg-primary/5 px-2 py-1 rounded">
              ລາຍການເງິນກີບ (LAK)
            </p>
            <div class="divide-y divide-default">
              <div
                v-for="item in (selectedSale.items || []).filter(i => (i.currency || 'LAK') !== 'THB')"
                :key="item.id"
                class="py-1.5 flex justify-between"
              >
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
          </div>

          <div v-if="(selectedSale.items || []).some(i => i.currency === 'THB')" class="space-y-1">
            <p class="text-xs font-semibold text-warning bg-warning/10 px-2 py-1 rounded">
              ລາຍການເງິນບາດ (THB)
            </p>
            <div class="divide-y divide-default">
              <div
                v-for="item in (selectedSale.items || []).filter(i => i.currency === 'THB')"
                :key="item.id"
                class="py-1.5 flex justify-between"
              >
                <div>
                  <p class="font-medium text-highlighted">
                    {{ item.part?.name }}
                  </p>
                  <p class="text-xs text-muted">
                    {{ item.qty }} × {{ formatTHB(item.unit_price) }}
                  </p>
                </div>
                <span class="font-medium text-warning tabular-nums">{{ formatTHB(item.subtotal) }}</span>
              </div>
            </div>
          </div>

          <div class="border-t border-default pt-2 space-y-1 text-xs">
            <div v-if="selectedSale.discount > 0" class="flex justify-between text-muted">
              <span>ສ່ວນຫຼຸດ</span>
              <span class="tabular-nums">{{ formatLAK(selectedSale.discount) }}</span>
            </div>
            <div v-if="(selectedSale.total_lak || 0) > 0 || !(selectedSale.total_thb || 0)" class="flex justify-between font-bold text-base text-primary">
              <span>ລວມເງິນກີບ (LAK)</span>
              <span class="tabular-nums">{{ formatLAK(selectedSale.total_lak || selectedSale.total_amount) }}</span>
            </div>
            <div v-if="(selectedSale.total_thb || 0) > 0" class="flex justify-between font-bold text-base text-warning">
              <span>ລວມເງິນບາດ (THB)</span>
              <span class="tabular-nums">{{ formatTHB(selectedSale.total_thb) }}</span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 pt-3 border-t border-default">
            <button
              v-if="selectedSale.status !== 'cancelled'"
              type="button"
              class="btn btn-sm btn-error btn-outline"
              :disabled="cancellingId === selectedSale.id"
              @click="cancelSale(selectedSale)"
            >
              <UIcon name="i-lucide-ban" class="size-4" />
              ຍົກເລີກໃບບິນ
            </button>
            <div class="flex items-center gap-2 ml-auto">
              <button type="button" class="btn btn-sm btn-ghost" @click="showDetail = false">
                ປິດ
              </button>
              <button type="button" class="btn btn-sm btn-primary" @click="printSale(selectedSale)">
                <UIcon name="i-lucide-printer" class="size-4" />
                ພິມໃບບິນ
              </button>
            </div>
          </div>
        </div>
      </template>
    </UModal>

    <ConfirmDialog
      v-model:open="showCancelConfirm"
      title="ຢືນຢັນການຍົກເລີກໃບບິນ"
      confirm-label="ຢືນຢັນຍົກເລີກບິນ"
      :message="`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການຍົກເລີກໃບບິນ ${cancelTarget?.invoice_no || ''}? ລະບົບຈະຄືນສະຕັອກອາໄຫຼ່ເຂົ້າຄັງອັດຕະໂນມັດ.`"
      :loading="cancellingId !== null"
      @confirm="confirmCancelSale"
    />
  </div>
</template>
