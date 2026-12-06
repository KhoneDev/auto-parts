<script setup lang="ts">
import type { Category, Customer, Part, Promotion, Sale, ShopSettings, Vehicle } from '~/types'

const { request } = useApi()
const { formatLAK, formatTHB, formatMoney, formatDateTime, resolveImageUrl } = useCurrency()
const toast = useToast()

const parts = ref<Part[]>([])
const categories = ref<Category[]>([])
const customers = ref<Customer[]>([])
const vehicles = ref<Vehicle[]>([])
const activePromotions = ref<Promotion[]>([])
const shopSettings = ref<ShopSettings>({
  vat_enabled: false,
  vat_rate: 10,
  discount_enabled: true,
  max_discount_pct: 20
})
const selectedPromotionId = ref<number | null>(null)
const search = ref('')
const selectedCategory = ref('all')
const selectedVehicle = ref('all')

const selectedCustomerId = ref<number | null>(null)
const priceMode = ref<'retail' | 'wholesale'>('retail')
const paymentMethod = ref<'cash' | 'transfer' | 'credit'>('cash')
const currency = ref<'LAK' | 'THB'>('LAK')
const exchangeRate = ref(650)
const billDiscount = ref(0)
const redeemPoints = ref(0)
const paidAmount = ref(0)
const submitting = ref(false)

const selectedCustomer = computed(() =>
  customers.value.find(c => c.id === selectedCustomerId.value) || null
)

const applyLoyaltyDiscount = () => {
  const pts = Number(selectedCustomer.value?.loyalty_points || 0)
  if (pts <= 0) return
  const usable = Math.min(pts, subtotalLAK.value)
  redeemPoints.value = usable
  billDiscount.value = usable
  toast.add({ title: `ໃຊ້ສ່ວນຫຼຸດສະສົມ ${formatLAK(usable)} ແລ້ວ`, color: 'success' })
}

interface CartItem {
  part: Part
  qty: number
  unit_price: number
}
const cart = ref<CartItem[]>([])
const lastSale = ref<Sale | null>(null)
const showPaymentModal = ref(false)
const showReceiptModal = ref(false)
const showQuickCustomer = ref(false)
const quickCustForm = reactive({ name: '', phone: '' })
const savingQuickCust = ref(false)

const saveQuickCustomer = async () => {
  if (!quickCustForm.name.trim()) return
  savingQuickCust.value = true
  try {
    const res = await request<{ data: Customer }>('/customers', {
      method: 'POST',
      body: { name: quickCustForm.name, phone: quickCustForm.phone, type: 'retail' }
    })
    customers.value.push(res.data)
    selectedCustomerId.value = res.data.id
    onCustomerChange()
    quickCustForm.name = ''
    quickCustForm.phone = ''
    showQuickCustomer.value = false
    toast.add({ title: 'ເພີ່ມລູກຄ້າສຳເລັດ', color: 'success' })
  } catch {
    toast.add({ title: 'ບໍ່ສາມາດເພີ່ມລູກຄ້າໄດ້', color: 'error' })
  } finally {
    savingQuickCust.value = false
  }
}

const filteredParts = computed(() => {
  const q = search.value.trim().toLowerCase()
  return parts.value.filter((p) => {
    const matchCategory = selectedCategory.value === 'all'
      || String(p.category_id) === selectedCategory.value
    if (!matchCategory) return false
    const matchVehicle = selectedVehicle.value === 'all'
      || (p.vehicles || []).some(v => String(v.id) === selectedVehicle.value)
    if (!matchVehicle) return false
    if (!q) return true
    return p.name.toLowerCase().includes(q)
      || p.sku.toLowerCase().includes(q)
      || (p.oem_number || '').toLowerCase().includes(q)
      || (p.barcode || '').toLowerCase().includes(q)
  })
})

const lakCartItems = computed(() => cart.value.filter(i => (i.part.currency || 'LAK') !== 'THB'))
const thbCartItems = computed(() => cart.value.filter(i => i.part.currency === 'THB'))

const subtotalLAK = computed(() =>
  lakCartItems.value.reduce((sum, item) => sum + item.qty * item.unit_price, 0)
)
const subtotalTHB = computed(() =>
  thbCartItems.value.reduce((sum, item) => sum + item.qty * item.unit_price, 0)
)
const selectedPromotion = computed(() =>
  activePromotions.value.find(p => p.id === selectedPromotionId.value) || null
)

const promotionDiscount = computed(() => {
  const promo = selectedPromotion.value
  if (!promo) return 0
  if (subtotalLAK.value < promo.min_order_amount) return 0
  return promo.type === 'percent'
    ? Math.round((subtotalLAK.value * promo.value) / 100)
    : Math.min(promo.value, subtotalLAK.value)
})

const effectiveManualDiscount = computed(() =>
  shopSettings.value.discount_enabled ? Number(billDiscount.value || 0) : 0
)

const totalDiscountLAK = computed(() => effectiveManualDiscount.value + promotionDiscount.value)
const lakAfterDiscount = computed(() => Math.max(0, subtotalLAK.value - totalDiscountLAK.value))
const vatAmountLAK = computed(() =>
  shopSettings.value.vat_enabled && shopSettings.value.vat_rate > 0
    ? Math.round((lakAfterDiscount.value * shopSettings.value.vat_rate) / 100)
    : 0
)
const totalLAK = computed(() => lakAfterDiscount.value + vatAmountLAK.value)
const totalTHB = computed(() => subtotalTHB.value)

const subtotal = computed(() =>
  subtotalLAK.value + subtotalTHB.value * (Number(exchangeRate.value) || 650)
)
const totalAmount = computed(() =>
  Math.max(0, subtotal.value - totalDiscountLAK.value) + vatAmountLAK.value
)
const totalAmountTHB = computed(() => {
  const rate = Number(exchangeRate.value) || 650
  return Math.ceil(totalAmount.value / rate)
})
const changeAmount = computed(() =>
  Math.max(0, Number(paidAmount.value || 0) - totalLAK.value)
)

const removeCartByPartId = (partId: number) => {
  const idx = cart.value.findIndex(i => i.part.id === partId)
  if (idx >= 0) cart.value.splice(idx, 1)
}

const setPriceMode = (mode: 'retail' | 'wholesale') => {
  priceMode.value = mode
  for (const item of cart.value) {
    item.unit_price = mode === 'wholesale'
      ? Number(item.part.wholesale_price || item.part.retail_price)
      : Number(item.part.retail_price)
  }
}

const onCustomerChange = () => {
  const cust = customers.value.find(c => c.id === selectedCustomerId.value)
  redeemPoints.value = 0
  billDiscount.value = 0
  setPriceMode(cust?.type === 'garage' ? 'wholesale' : 'retail')
}

const addToCart = (part: Part) => {
  if (part.stock_qty <= 0) {
    toast.add({ title: 'ສິນຄ້າໝົດສະຕັອກແລ້ວ', color: 'error' })
    return
  }
  const existing = cart.value.find(i => i.part.id === part.id)
  if (existing) {
    if (existing.qty >= part.stock_qty) {
      toast.add({ title: `ສະຕັອກຄົງເຫຼືອພຽງ ${part.stock_qty} ${part.unit}`, color: 'warning' })
      return
    }
    existing.qty += 1
  } else {
    const unitPrice = priceMode.value === 'wholesale'
      ? Number(part.wholesale_price || part.retail_price)
      : Number(part.retail_price)
    cart.value.push({ part, qty: 1, unit_price: unitPrice })
  }
}

const removeFromCart = (idx: number) => {
  cart.value.splice(idx, 1)
}

const openPaymentModal = () => {
  if (!cart.value.length) return
  paidAmount.value = 0
  showPaymentModal.value = true
}

const checkout = async () => {
  if (!cart.value.length) return
  submitting.value = true
  try {
    const res = await request<{ data: Sale }>('/sales', {
      method: 'POST',
      body: {
        customer_id: selectedCustomerId.value,
        price_mode: priceMode.value,
        discount: effectiveManualDiscount.value,
        promotion_id: selectedPromotionId.value,
        redeem_points: Number(redeemPoints.value || 0),
        paid_amount: paymentMethod.value === 'credit' ? Number(paidAmount.value || 0) : totalAmount.value,
        payment_method: paymentMethod.value,
        currency: currency.value,
        exchange_rate: currency.value === 'THB' ? Number(exchangeRate.value || 650) : 1,
        items: cart.value.map(i => ({
          part_id: i.part.id,
          qty: i.qty,
          unit_price: i.unit_price,
          discount: 0
        }))
      }
    })
    lastSale.value = res.data
    showPaymentModal.value = false
    showReceiptModal.value = true
    cart.value = []
    billDiscount.value = 0
    selectedPromotionId.value = null
    redeemPoints.value = 0
    paidAmount.value = 0
    toast.add({ title: `ອອກບິນ ${res.data.invoice_no} ສຳເລັດ`, color: 'success' })
    await loadData()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກການຂາຍໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    submitting.value = false
  }
}

const printReceipt = () => {
  window.print()
}

const loadData = async () => {
  const [pRes, catRes, cRes, vRes, sRes, prRes] = await Promise.all([
    request<{ data: Part[] }>('/parts'),
    request<{ data: Category[] }>('/categories'),
    request<{ data: Customer[] }>('/customers'),
    request<{ data: Vehicle[] }>('/vehicles'),
    request<{ data: ShopSettings }>('/settings'),
    request<{ data: Promotion[] }>('/promotions?active=true')
  ])
  parts.value = pRes.data || []
  categories.value = catRes.data || []
  customers.value = cRes.data || []
  vehicles.value = vRes.data || []
  if (sRes.data) shopSettings.value = sRes.data
  activePromotions.value = prRes.data || []
  if (!selectedCustomerId.value && customers.value.length) {
    selectedCustomerId.value = customers.value[0]?.id ?? null
  }
}

onMounted(loadData)
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[calc(100vh-3rem)] lg:overflow-hidden">
    <!-- Left: Parts Catalog (Only the product grid scrolls) -->
    <div class="lg:col-span-7 xl:col-span-8 flex flex-col min-h-0 gap-2.5">
      <div class="shrink-0 p-2.5 rounded-lg border border-default bg-default flex flex-wrap items-center gap-2">
        <UInput
          v-model="search"
          size="sm"
          icon="i-lucide-barcode"
          placeholder="ສະແກນບາໂຄ້ດ ຫຼື ຄົ້ນຫາ ຊື່ / SKU / OEM..."
          class="flex-1 min-w-48"
        />
        <select
          v-model="selectedCategory"
          class="select select-bordered select-sm w-44"
        >
          <option value="all">
            ທຸກໝວດໝູ່
          </option>
          <option v-for="c in categories" :key="c.id" :value="String(c.id)">
            {{ c.name }}
          </option>
        </select>

        <select
          v-model="selectedVehicle"
          class="select select-bordered select-sm w-44"
        >
          <option value="all">
            ທຸກລຸ້ນລົດ
          </option>
          <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
            {{ v.make }} {{ v.model }}
          </option>
        </select>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto pr-1">
        <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 pb-2">
          <button
            v-for="part in filteredParts"
            :key="part.id"
            type="button"
            class="text-left rounded-lg border border-default bg-default hover:border-primary transition-all overflow-hidden flex flex-col justify-between group"
            :class="part.stock_qty <= 0 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:shadow-sm'"
            @click="addToCart(part)"
          >
            <div class="relative h-24 w-full bg-elevated flex items-center justify-center overflow-hidden border-b border-default">
              <img
                v-if="part.image_url"
                :src="resolveImageUrl(part.image_url)"
                :alt="part.name"
                class="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform duration-200"
              >
              <UIcon v-else name="i-lucide-wrench" class="size-7 text-muted" />
              <span
                class="badge badge-xs absolute top-1.5 right-1.5 font-semibold"
                :class="part.stock_qty <= part.min_stock ? 'badge-error' : 'badge-success'"
              >
                {{ part.stock_qty }}
              </span>
              <span class="absolute bottom-1 left-1.5 text-[10px] font-mono px-1 rounded bg-default/90 text-muted">
                {{ part.sku }}
              </span>
            </div>

            <div class="p-2.5 flex-1 flex flex-col justify-between gap-1.5">
              <div>
                <p class="font-semibold text-xs text-highlighted line-clamp-2 leading-snug">
                  {{ part.name }}
                </p>
                <p class="text-[10px] text-muted mt-0.5 truncate">
                  {{ part.oem_number || '-' }} • ຊັ້ນ {{ part.rack_location || '-' }}
                </p>
              </div>
              <div class="pt-1.5 border-t border-default flex items-baseline justify-between gap-1">
                <span class="text-sm font-bold tabular-nums" :class="part.currency === 'THB' ? 'text-warning' : 'text-primary'">
                  {{ formatMoney(priceMode === 'wholesale' ? part.wholesale_price : part.retail_price, part.currency) }}
                </span>
                <span class="text-[10px] text-muted shrink-0">
                  {{ priceMode === 'wholesale' ? 'ຂາຍສົ່ງ' : 'ຂາຍທົ່ວໄປ' }}
                </span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- Right: Compact Locked Cart & Checkout -->
    <div class="lg:col-span-5 xl:col-span-4 lg:h-full lg:min-h-0">
      <div class="h-full rounded-xl border border-default bg-default flex flex-col overflow-hidden">
        <!-- Cart Header with General / Wholesale Toggle -->
        <div class="px-3.5 py-2.5 border-b border-default flex items-center justify-between gap-2 shrink-0">
          <h2 class="font-bold text-sm text-highlighted">
            ກະຕ່າຂາຍ ({{ cart.length }})
          </h2>
          <div class="join">
            <button
              type="button"
              class="btn btn-xs join-item"
              :class="priceMode === 'retail' ? 'btn-primary' : 'btn-ghost border border-default'"
              @click="setPriceMode('retail')"
            >
              ຂາຍທົ່ວໄປ
            </button>
            <button
              type="button"
              class="btn btn-xs join-item"
              :class="priceMode === 'wholesale' ? 'btn-warning' : 'btn-ghost border border-default'"
              @click="setPriceMode('wholesale')"
            >
              ຂາຍສົ່ງ
            </button>
          </div>
        </div>

        <!-- Customer Picker + Loyalty Points Strip -->
        <div class="px-3.5 py-2 border-b border-default shrink-0 space-y-1.5">
          <div class="flex items-center gap-1.5">
            <select
              v-model="selectedCustomerId"
              class="select select-bordered select-xs flex-1"
              @change="onCustomerChange"
            >
              <option v-for="c in customers" :key="c.id" :value="c.id">
                [{{ c.code }}] {{ c.name }} {{ c.phone && c.phone !== '-' ? `(${c.phone})` : '' }}
              </option>
            </select>
            <UButton
              size="xs"
              color="primary"
              variant="soft"
              icon="i-lucide-user-plus"
              title="ເພີ່ມລູກຄ້າໃໝ່"
              @click="showQuickCustomer = true"
            />
          </div>

          <div
            v-if="(selectedCustomer?.loyalty_points || 0) > 0"
            class="flex items-center justify-between gap-2 px-2 py-1 rounded bg-success/10 text-[11px]"
          >
            <span class="text-success font-medium tabular-nums">
              ສ່ວນຫຼຸດສະສົມ: <strong>{{ formatLAK(selectedCustomer?.loyalty_points) }}</strong>
            </span>
            <button
              type="button"
              class="btn btn-xs btn-success h-5 min-h-0 px-2 text-[10px]"
              :disabled="!lakCartItems.length"
              @click="applyLoyaltyDiscount"
            >
              ໃຊ້ສ່ວນຫຼຸດນີ້
            </button>
          </div>
        </div>

        <!-- Scrollable Cart Items (Separated by LAK / THB) -->
        <div class="flex-1 min-h-0 overflow-y-auto px-3.5 py-1.5 space-y-2.5">
          <div v-if="!cart.length" class="h-full min-h-28 flex items-center justify-center text-center text-xs text-muted border border-dashed border-default rounded-lg">
            ກົດເລືອກອາໄຫຼ່ດ້ານຊ້າຍເພື່ອເພີ່ມໃສ່ກະຕ່າ
          </div>

          <template v-else>
            <!-- LAK Items Group -->
            <div v-if="lakCartItems.length" class="space-y-1">
              <div class="flex items-center justify-between text-[11px] font-semibold text-primary bg-primary/5 px-2 py-1 rounded">
                <span>ລາຍການເງິນກີບ (LAK)</span>
                <span class="tabular-nums">{{ formatLAK(subtotalLAK) }}</span>
              </div>
              <div class="divide-y divide-default">
                <div v-for="item in lakCartItems" :key="item.part.id" class="py-1.5 space-y-1">
                  <div class="flex items-center justify-between gap-1.5">
                    <p class="text-xs font-medium text-highlighted truncate">
                      {{ item.part.name }}
                    </p>
                    <UButton size="xs" color="error" variant="ghost" icon="i-lucide-x" @click="removeCartByPartId(item.part.id)" />
                  </div>
                  <div class="flex items-center justify-between gap-1.5">
                    <div class="flex items-center gap-1.5">
                      <UInput v-model.number="item.qty" type="number" min="1" :max="item.part.stock_qty" class="w-14" size="xs" />
                      <span class="text-xs text-muted">× {{ formatLAK(item.unit_price) }}</span>
                    </div>
                    <span class="text-xs font-semibold text-highlighted tabular-nums">
                      {{ formatLAK(item.qty * item.unit_price) }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- THB Items Group -->
            <div v-if="thbCartItems.length" class="space-y-1">
              <div class="flex items-center justify-between text-[11px] font-semibold text-warning bg-warning/10 px-2 py-1 rounded">
                <span>ລາຍການເງິນບາດ (THB)</span>
                <span class="tabular-nums">{{ formatTHB(subtotalTHB) }}</span>
              </div>
              <div class="divide-y divide-default">
                <div v-for="item in thbCartItems" :key="item.part.id" class="py-1.5 space-y-1">
                  <div class="flex items-center justify-between gap-1.5">
                    <p class="text-xs font-medium text-highlighted truncate">
                      {{ item.part.name }}
                    </p>
                    <UButton size="xs" color="error" variant="ghost" icon="i-lucide-x" @click="removeCartByPartId(item.part.id)" />
                  </div>
                  <div class="flex items-center justify-between gap-1.5">
                    <div class="flex items-center gap-1.5">
                      <UInput v-model.number="item.qty" type="number" min="1" :max="item.part.stock_qty" class="w-14" size="xs" />
                      <span class="text-xs text-muted">× {{ formatTHB(item.unit_price) }}</span>
                    </div>
                    <span class="text-xs font-semibold text-warning tabular-nums">
                      {{ formatTHB(item.qty * item.unit_price) }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>

        <!-- Fixed Bottom Summary & Trigger Payment Modal -->
        <div class="px-3.5 py-3 border-t border-default bg-elevated/40 space-y-2 shrink-0 text-xs">
          <!-- Promotion Picker -->
          <div v-if="activePromotions.length" class="flex items-center justify-between gap-2">
            <span class="text-muted shrink-0">ໂປຣໂມຊັ່ນ</span>
            <select
              v-model="selectedPromotionId"
              class="select select-bordered select-xs flex-1 max-w-44"
            >
              <option :value="null">
                ບໍ່ໃຊ້ໂປຣໂມຊັ່ນ
              </option>
              <option
                v-for="promo in activePromotions"
                :key="promo.id"
                :value="promo.id"
              >
                {{ promo.code }} ({{ promo.type === 'percent' ? `${promo.value}%` : formatLAK(promo.value) }})
              </option>
            </select>
          </div>

          <div v-if="promotionDiscount > 0" class="flex items-center justify-between text-emerald-600 font-medium">
            <span>ສ່ວນຫຼຸດໂປຣໂມຊັ່ນ</span>
            <span class="tabular-nums">-{{ formatLAK(promotionDiscount) }}</span>
          </div>

          <div v-if="shopSettings.discount_enabled" class="flex items-center justify-between gap-2">
            <span class="text-muted">ສ່ວນຫຼຸດທ້າຍບິນ (₭)</span>
            <UInput v-model.number="billDiscount" type="number" min="0" size="xs" class="w-28" />
          </div>

          <div v-if="shopSettings.vat_enabled" class="flex items-center justify-between text-blue-600 font-medium">
            <span>VAT ({{ shopSettings.vat_rate }}%)</span>
            <span class="tabular-nums">+{{ formatLAK(vatAmountLAK) }}</span>
          </div>

          <div class="space-y-1 pt-1 border-t border-default">
            <div v-if="lakCartItems.length || !thbCartItems.length" class="flex items-baseline justify-between">
              <span class="font-bold text-sm text-highlighted">ຍອດເງິນກີບ (₭)</span>
              <span class="text-base font-bold text-primary tabular-nums">{{ formatLAK(totalLAK) }}</span>
            </div>
            <div v-if="thbCartItems.length" class="flex items-baseline justify-between">
              <span class="font-bold text-sm text-highlighted">ຍອດເງິນບາດ (฿)</span>
              <span class="text-base font-bold text-warning tabular-nums">{{ formatTHB(totalTHB) }}</span>
            </div>
          </div>

          <button
            type="button"
            class="btn btn-primary w-full h-10 min-h-0"
            :disabled="!cart.length"
            @click="openPaymentModal"
          >
            <UIcon name="i-lucide-check-circle" class="size-4" />
            ຢືນຢັນການຂາຍ & ຊຳລະເງິນ
          </button>
        </div>
      </div>
    </div>

    <!-- Payment Selection Modal -->
    <UModal v-model:open="showPaymentModal" title="ເລືອກວິທີຊຳລະເງິນ">
      <template #body>
        <div class="space-y-4 text-sm">
          <!-- Total Summary Box -->
          <div class="p-3.5 rounded-lg bg-elevated border border-default space-y-1.5">
            <div v-if="lakCartItems.length || !thbCartItems.length" class="flex items-baseline justify-between">
              <span class="text-xs text-muted">ຍອດເງິນກີບ (LAK)</span>
              <span class="text-xl font-bold text-primary tabular-nums">{{ formatLAK(totalLAK) }}</span>
            </div>
            <div v-if="thbCartItems.length" class="flex items-baseline justify-between">
              <span class="text-xs text-muted">ຍອດເງິນບາດ (THB)</span>
              <span class="text-xl font-bold text-warning tabular-nums">{{ formatTHB(totalTHB) }}</span>
            </div>
            <p v-if="!thbCartItems.length && currency === 'THB' && totalAmount > 0" class="text-right text-sm font-bold text-warning tabular-nums">
              = {{ formatTHB(totalAmountTHB) }} (ເຣດ {{ exchangeRate }} ₭/฿)
            </p>
          </div>

          <!-- Payment Method -->
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-highlighted block">ຊ່ອງທາງການຊຳລະ</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                type="button"
                class="btn btn-sm"
                :class="paymentMethod === 'cash' ? 'btn-primary' : 'btn-outline'"
                @click="paymentMethod = 'cash'"
              >
                <UIcon name="i-lucide-banknote" class="size-4" />
                ເງິນສົດ
              </button>
              <button
                type="button"
                class="btn btn-sm"
                :class="paymentMethod === 'transfer' ? 'btn-primary' : 'btn-outline'"
                @click="paymentMethod = 'transfer'"
              >
                <UIcon name="i-lucide-qr-code" class="size-4" />
                ໂອນ QR
              </button>
              <button
                type="button"
                class="btn btn-sm"
                :class="paymentMethod === 'credit' ? 'btn-warning' : 'btn-outline'"
                @click="paymentMethod = 'credit'"
              >
                <UIcon name="i-lucide-clock" class="size-4" />
                ຕິດໜີ້
              </button>
            </div>
          </div>

          <!-- Currency Selection -->
          <div v-if="paymentMethod !== 'credit'" class="space-y-1.5">
            <label class="text-xs font-semibold text-highlighted block">ສະກຸນເງິນທີ່ຮັບຊຳລະ</label>
            <div class="flex items-center gap-2">
              <div class="join flex-1">
                <button
                  type="button"
                  class="btn btn-sm join-item flex-1"
                  :class="currency === 'LAK' ? 'btn-primary' : 'btn-outline'"
                  @click="currency = 'LAK'"
                >
                  ເງິນກີບ (₭)
                </button>
                <button
                  type="button"
                  class="btn btn-sm join-item flex-1"
                  :class="currency === 'THB' ? 'btn-warning' : 'btn-outline'"
                  @click="currency = 'THB'"
                >
                  ເງິນບາດ (฿)
                </button>
              </div>
              <div v-if="currency === 'THB'" class="flex items-center gap-1">
                <span class="text-xs text-muted">ເຣດ:</span>
                <input
                  v-model.number="exchangeRate"
                  type="number"
                  min="1"
                  class="input input-bordered input-sm w-20 text-right tabular-nums"
                >
              </div>
            </div>
          </div>

          <!-- Cash Received & Change -->
          <div v-if="paymentMethod === 'cash' && currency === 'LAK'" class="space-y-2">
            <label class="text-xs font-semibold text-highlighted block">ຮັບເງິນມາ (ໄວ້ຄິດໄລ່ເງິນທອນ)</label>
            <div class="flex items-center gap-2">
              <input
                v-model.number="paidAmount"
                type="number"
                min="0"
                placeholder="ປ້ອນຈຳນວນເງິນທີ່ລູກຄ້າຈ່າຍ..."
                class="input input-bordered input-sm h-10 flex-1 tabular-nums"
              >
              <button
                type="button"
                class="btn btn-sm btn-success h-10 shrink-0"
                @click="paidAmount = totalLAK"
              >
                ຮັບຈຳນວນເຕັມ
              </button>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" class="btn btn-xs btn-outline tabular-nums" @click="paidAmount += 50000">
                +50,000
              </button>
              <button type="button" class="btn btn-xs btn-outline tabular-nums" @click="paidAmount += 100000">
                +100,000
              </button>
              <button type="button" class="btn btn-xs btn-outline tabular-nums" @click="paidAmount += 500000">
                +500,000
              </button>
              <button type="button" class="btn btn-xs btn-outline tabular-nums" @click="paidAmount += 1000000">
                +1,000,000
              </button>
              <button v-if="paidAmount > 0" type="button" class="btn btn-xs btn-ghost text-error" @click="paidAmount = 0">
                ລ້າງ
              </button>
            </div>
            <div v-if="paidAmount >= totalLAK && totalLAK > 0" class="flex justify-between items-center p-2.5 rounded-md bg-success/10 text-success text-sm font-bold">
              <span>ເງິນທອນ</span>
              <span class="tabular-nums">{{ formatLAK(changeAmount) }}</span>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex justify-end gap-2 pt-3 border-t border-default">
            <button type="button" class="btn btn-sm btn-ghost" @click="showPaymentModal = false">
              ຍົກເລີກ
            </button>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              :disabled="submitting"
              @click="checkout"
            >
              <span v-if="submitting" class="loading loading-spinner loading-xs" />
              <UIcon v-else name="i-lucide-check-circle" class="size-4" />
              ຢືນຢັນຊຳລະເງິນ & ອອກບິນ
            </button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Printable Receipt Modal -->
    <UModal v-model:open="showReceiptModal" title="ໃບບິນຮັບເງິນ (Receipt)">
      <template #body>
        <div v-if="lastSale" class="space-y-3 text-sm">
          <div class="text-center border-b border-default pb-3">
            <AppLogo class="h-10 mx-auto mb-1.5" />
            <p class="font-bold text-base">
              ຮ້ານຂາຍອາໄຫຼ່ລົດ (Auto Parts Shop)
            </p>
            <p class="text-xs text-muted">
              ເລກບິນ: {{ lastSale.invoice_no }} • {{ formatDateTime(lastSale.created_at) }}
            </p>
            <p class="text-xs text-muted">
              ລູກຄ້າ: {{ lastSale.customer?.name || 'ລູກຄ້າທົ່ວໄປ' }}
            </p>
          </div>
          <!-- Receipt Items Grouped by Currency -->
          <div v-if="(lastSale.items || []).some(i => (i.currency || 'LAK') !== 'THB')" class="space-y-1">
            <p class="text-xs font-semibold text-primary bg-primary/5 px-2 py-1 rounded">
              ລາຍການເງິນກີບ (LAK)
            </p>
            <div class="divide-y divide-default">
              <div
                v-for="item in (lastSale.items || []).filter(i => (i.currency || 'LAK') !== 'THB')"
                :key="item.id"
                class="py-1.5 flex justify-between"
              >
                <div>
                  <p class="font-medium">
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

          <div v-if="(lastSale.items || []).some(i => i.currency === 'THB')" class="space-y-1">
            <p class="text-xs font-semibold text-warning bg-warning/10 px-2 py-1 rounded">
              ລາຍການເງິນບາດ (THB)
            </p>
            <div class="divide-y divide-default">
              <div
                v-for="item in (lastSale.items || []).filter(i => i.currency === 'THB')"
                :key="item.id"
                class="py-1.5 flex justify-between"
              >
                <div>
                  <p class="font-medium">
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

          <div class="border-t border-default pt-2 space-y-1">
            <div v-if="lastSale.discount > 0" class="flex justify-between text-xs text-muted">
              <span>ສ່ວນຫຼຸດ</span>
              <span class="tabular-nums">{{ formatLAK(lastSale.discount) }}</span>
            </div>
            <div v-if="(lastSale.total_lak || 0) > 0 || !(lastSale.total_thb || 0)" class="flex justify-between font-bold text-base text-primary">
              <span>ລວມເງິນກີບ (LAK)</span>
              <span class="tabular-nums">{{ formatLAK(lastSale.total_lak || lastSale.total_amount) }}</span>
            </div>
            <div v-if="(lastSale.total_thb || 0) > 0" class="flex justify-between font-bold text-base text-warning">
              <span>ລວມເງິນບາດ (THB)</span>
              <span class="tabular-nums">{{ formatTHB(lastSale.total_thb) }}</span>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <UButton color="neutral" variant="ghost" label="ປິດ" @click="showReceiptModal = false" />
            <UButton icon="i-lucide-printer" label="ພິມໃບບິນ" @click="printReceipt" />
          </div>
        </div>
      </template>
    </UModal>

    <!-- Quick Add Customer Modal (Name & Phone only) -->
    <UModal v-model:open="showQuickCustomer" title="ເພີ່ມລູກຄ້າໃໝ່">
      <template #body>
        <form class="space-y-3" @submit.prevent="saveQuickCustomer">
          <UFormField label="ຊື່ລູກຄ້າ" required>
            <UInput v-model="quickCustForm.name" icon="i-lucide-user" placeholder="ປ້ອນຊື່ລູກຄ້າ" class="w-full" required />
          </UFormField>
          <UFormField label="ເບີໂທ" required>
            <UInput v-model="quickCustForm.phone" icon="i-lucide-phone" placeholder="020 xxxx xxxx" class="w-full" required />
          </UFormField>
          <div class="flex justify-end gap-2 pt-1">
            <UButton color="neutral" variant="ghost" label="ຍົກເລີກ" @click="showQuickCustomer = false" />
            <UButton type="submit" :loading="savingQuickCust" label="ບັນທຶກ" />
          </div>
        </form>
      </template>
    </UModal>
  </div>
</template>
