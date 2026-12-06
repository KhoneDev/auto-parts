<script setup lang="ts">
import type { Brand, Category, Part, PriceHistory, Unit, Vehicle } from '~/types'

const { request } = useApi()
const { formatLAK, formatMoney, formatDateTime, resolveImageUrl } = useCurrency()
const { isAdmin, canManageStock } = useAuth()
const toast = useToast()

const parts = ref<Part[]>([])
const categories = ref<Category[]>([])
const units = ref<Unit[]>([])
const brands = ref<Brand[]>([])
const vehicles = ref<Vehicle[]>([])
const loading = ref(false)

const search = ref('')
const selectedCategory = ref<string>('all')
const selectedVehicle = ref<string>('all')
const onlyLowStock = ref(false)

const showModal = ref(false)
const editingId = ref<number | null>(null)
const saving = ref(false)
const uploadingImage = ref(false)

const showHistoryModal = ref(false)
const priceHistory = ref<PriceHistory[]>([])
const historyPartName = ref('')
const deleteTarget = ref<Part | null>(null)
const showDeleteConfirm = ref(false)
const deletingPart = ref(false)

const askDeletePart = (part: Part) => {
  deleteTarget.value = part
  showDeleteConfirm.value = true
}

const confirmDeletePart = async () => {
  if (!deleteTarget.value) return
  deletingPart.value = true
  try {
    await request(`/parts/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.add({ title: `ລຶບອາໄຫຼ່ "${deleteTarget.value.name}" ສຳເລັດ`, color: 'success' })
    showDeleteConfirm.value = false
    deleteTarget.value = null
    await loadParts()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດລຶບອາໄຫຼ່ໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    deletingPart.value = false
  }
}

const form = reactive({
  sku: '',
  oem_number: '',
  barcode: '',
  name: '',
  category_id: undefined as number | undefined,
  brand_id: undefined as number | undefined,
  unit: 'ອັນ',
  rack_location: '',
  currency: 'LAK' as 'LAK' | 'THB',
  cost_price: 0,
  retail_price: 0,
  wholesale_price: 0,
  stock_qty: 0,
  min_stock: 5,
  image_url: '',
  vehicle_ids: [] as number[]
})

const compressImageToWebP = (file: File, maxSize = 800, quality = 0.78): Promise<File> => {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      resolve(file)
      return
    }
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      let { width, height } = img
      if (width > maxSize || height > maxSize) {
        if (width >= height) {
          height = Math.round((height * maxSize) / width)
          width = maxSize
        } else {
          width = Math.round((width * maxSize) / height)
          height = maxSize
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(file)
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(file)
          return
        }
        const webpName = file.name.replace(/\.[^.]+$/, '') + '.webp'
        resolve(new File([blob], webpName, { type: 'image/webp' }))
      }, 'image/webp', quality)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(file)
    }
    img.src = objectUrl
  })
}

const onImageSelected = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  uploadingImage.value = true
  try {
    const compressed = await compressImageToWebP(file)
    const fd = new FormData()
    fd.append('file', compressed)
    const res = await request<{ url: string }>('/upload', {
      method: 'POST',
      body: fd
    })
    form.image_url = res.url
    toast.add({ title: 'ອັບໂຫຼດຮູບອາໄຫຼ່ (WebP URL) ສຳເລັດ', color: 'success' })
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ອັບໂຫຼດຮູບບໍ່ສຳເລັດ'
    toast.add({ title: msg, color: 'error' })
  } finally {
    uploadingImage.value = false
    input.value = ''
  }
}

const retailMargin = computed(() => {
  if (!form.cost_price || form.cost_price <= 0) return 0
  return Math.round(((form.retail_price - form.cost_price) / form.cost_price) * 100)
})

const partRetailProfit = (part: Part) => Number(part.retail_price || 0) - Number(part.cost_price || 0)
const partWholesaleProfit = (part: Part) => Number(part.wholesale_price || 0) - Number(part.cost_price || 0)
const partProfitPct = (part: Part) => {
  const cost = Number(part.cost_price || 0)
  if (cost <= 0) return 0
  return Math.round((partRetailProfit(part) / cost) * 100)
}
const uniqueVehicles = (part: Part) => {
  const seen = new Set<string>()
  return (part.vehicles || []).filter((v) => {
    const key = `${v.make}-${v.model}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const loadMaster = async () => {
  const [catRes, unitRes, brandRes, vehRes] = await Promise.all([
    request<{ data: Category[] }>('/categories'),
    request<{ data: Unit[] }>('/units'),
    request<{ data: Brand[] }>('/brands'),
    request<{ data: Vehicle[] }>('/vehicles')
  ])
  categories.value = catRes.data || []
  units.value = unitRes.data || []
  brands.value = brandRes.data || []
  vehicles.value = vehRes.data || []
}

const loadParts = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams()
    if (search.value.trim()) params.set('q', search.value.trim())
    if (selectedCategory.value !== 'all') params.set('category_id', selectedCategory.value)
    if (selectedVehicle.value !== 'all') params.set('vehicle_id', selectedVehicle.value)
    if (onlyLowStock.value) params.set('low_stock', 'true')
    const res = await request<{ data: Part[] }>(`/parts?${params.toString()}`)
    parts.value = res.data || []
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  editingId.value = null
  Object.assign(form, {
    sku: '',
    oem_number: '',
    barcode: '',
    name: '',
    category_id: categories.value[0]?.id,
    brand_id: brands.value[0]?.id,
    unit: 'ອັນ',
    rack_location: '',
    currency: 'LAK',
    cost_price: 0,
    retail_price: 0,
    wholesale_price: 0,
    stock_qty: 0,
    min_stock: 5,
    image_url: '',
    vehicle_ids: []
  })
  showModal.value = true
}

const openEdit = (part: Part) => {
  editingId.value = part.id
  Object.assign(form, {
    sku: part.sku,
    oem_number: part.oem_number,
    barcode: part.barcode,
    name: part.name,
    category_id: part.category_id || undefined,
    brand_id: part.brand_id || undefined,
    unit: part.unit,
    rack_location: part.rack_location,
    currency: part.currency || 'LAK',
    cost_price: Number(part.cost_price),
    retail_price: Number(part.retail_price),
    wholesale_price: Number(part.wholesale_price),
    stock_qty: part.stock_qty,
    min_stock: part.min_stock,
    image_url: part.image_url || '',
    vehicle_ids: (part.vehicles || []).map(v => v.id)
  })
  showModal.value = true
}

const savePart = async () => {
  saving.value = true
  try {
    const payload = { ...form }
    if (editingId.value) {
      await request(`/parts/${editingId.value}`, { method: 'PUT', body: payload })
      toast.add({ title: 'ອັບເດດຂໍ້ມູນອາໄຫຼ່ສຳເລັດ', color: 'success' })
    } else {
      await request('/parts', { method: 'POST', body: payload })
      toast.add({ title: 'ເພີ່ມອາໄຫຼ່ໃໝ່ສຳເລັດ', color: 'success' })
    }
    showModal.value = false
    await loadParts()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ເກີດຂໍ້ຜິດພາດ'
    toast.add({ title: msg, color: 'error' })
  } finally {
    saving.value = false
  }
}

const openPriceHistory = async (part: Part) => {
  historyPartName.value = `${part.name} (${part.sku})`
  const res = await request<{ data: PriceHistory[] }>(`/parts/${part.id}/price-history`)
  priceHistory.value = res.data || []
  showHistoryModal.value = true
}

const toggleVehicle = (id: number) => {
  const idx = form.vehicle_ids.indexOf(id)
  if (idx >= 0) form.vehicle_ids.splice(idx, 1)
  else form.vehicle_ids.push(id)
}

onMounted(async () => {
  await loadMaster()
  await loadParts()
})
</script>

<template>
  <div class="space-y-4">
    <!-- Filter Bar -->
    <UCard>
      <div class="flex flex-wrap items-center gap-3">
        <UInput
          v-model="search"
          icon="i-lucide-search"
          placeholder="ຄົ້ນຫາ ຊື່ອາໄຫຼ່ / SKU / OEM / ບາໂຄ້ດ / ຊັ້ນວາງ..."
          class="flex-1 min-w-60"
          @keyup.enter="loadParts"
        />

        <select
          v-model="selectedCategory"
          class="select select-bordered select-sm"
          @change="loadParts"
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
          class="select select-bordered select-sm"
          @change="loadParts"
        >
          <option value="all">
            ທຸກລຸ້ນລົດ
          </option>
          <option v-for="v in vehicles" :key="v.id" :value="String(v.id)">
            {{ v.make }} {{ v.model }} ({{ v.year_from }}-{{ v.year_to }})
          </option>
        </select>

        <UCheckbox v-model="onlyLowStock" label="ສະເພາະໃກ້ໝົດ" @change="loadParts" />

        <UButton icon="i-lucide-search" variant="soft" label="ຄົ້ນຫາ" @click="loadParts" />

        <UButton
          v-if="canManageStock"
          icon="i-lucide-plus"
          label="ເພີ່ມອາໄຫຼ່ໃໝ່"
          @click="openCreate"
        />
      </div>
    </UCard>

    <!-- Parts Table -->
    <UCard>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-default text-left text-muted">
              <th class="py-3 px-2">
                ອາໄຫຼ່ / SKU / OEM
              </th>
              <th class="py-3 px-2">
                ລຸ້ນລົດທີ່ຮອງຮັບ
              </th>
              <th class="py-3 px-2">
                ຊັ້ນວາງ
              </th>
              <th v-if="isAdmin" class="py-3 px-2 text-right">
                ລາຄາທຶນ
              </th>
              <th class="py-3 px-2 text-right">
                ລາຄາຂາຍທົ່ວໄປ
              </th>
              <th class="py-3 px-2 text-right">
                ລາຄາຂາຍສົ່ງ
              </th>
              <th v-if="isAdmin" class="py-3 px-2 text-right">
                ກຳໄລ / ຊິ້ນ
              </th>
              <th class="py-3 px-2 text-center">
                ຄົງເຫຼືອ
              </th>
              <th class="py-3 px-2 text-right">
                ຈັດການ
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-default">
            <tr v-if="loading">
              <td colspan="9" class="py-8 text-center text-muted">
                ກຳລັງໂຫຼດຂໍ້ມູນ...
              </td>
            </tr>
            <tr v-else-if="!parts.length">
              <td colspan="9" class="py-8 text-center text-muted">
                ບໍ່ພົບອາໄຫຼ່ທີ່ຄົ້ນຫາ
              </td>
            </tr>
            <tr v-for="part in parts" :key="part.id" class="hover:bg-elevated/50">
              <td class="py-3 px-2">
                <div class="flex items-center gap-3">
                  <div class="size-11 rounded-lg border border-default bg-elevated overflow-hidden flex items-center justify-center shrink-0">
                    <img
                      v-if="part.image_url"
                      :src="resolveImageUrl(part.image_url)"
                      :alt="part.name"
                      class="w-full h-full object-cover"
                    >
                    <UIcon v-else name="i-lucide-wrench" class="size-5 text-muted" />
                  </div>
                  <div>
                    <p class="font-medium text-highlighted">
                      {{ part.name }}
                    </p>
                    <p class="text-xs text-muted">
                      SKU: {{ part.sku }} • OEM: {{ part.oem_number || '-' }} • {{ part.brand?.name || '-' }}
                    </p>
                  </div>
                </div>
              </td>
              <td class="py-3 px-2">
                <div class="flex flex-wrap gap-1">
                  <UBadge
                    v-for="v in uniqueVehicles(part)"
                    :key="v.id"
                    size="xs"
                    color="neutral"
                    variant="subtle"
                  >
                    {{ v.make }} {{ v.model }}
                  </UBadge>
                </div>
              </td>
              <td class="py-3 px-2 font-mono text-xs">
                {{ part.rack_location || '-' }}
              </td>
              <td v-if="isAdmin" class="py-3 px-2 text-right text-muted tabular-nums">
                {{ formatMoney(part.cost_price, part.currency) }}
              </td>
              <td class="py-3 px-2 text-right font-semibold text-primary tabular-nums">
                {{ formatMoney(part.retail_price, part.currency) }}
              </td>
              <td class="py-3 px-2 text-right font-medium text-highlighted tabular-nums">
                {{ formatMoney(part.wholesale_price, part.currency) }}
              </td>
              <td v-if="isAdmin" class="py-3 px-2 text-right tabular-nums">
                <p class="font-semibold text-xs" :class="partRetailProfit(part) >= 0 ? 'text-success' : 'text-error'">
                  +{{ formatMoney(partRetailProfit(part), part.currency) }}
                  <span class="text-[10px] opacity-80">({{ partProfitPct(part) }}%)</span>
                </p>
                <p v-if="part.wholesale_price > 0" class="text-[10px] text-muted">
                  ສົ່ງ: {{ formatMoney(partWholesaleProfit(part), part.currency) }}
                </p>
              </td>
              <td class="py-3 px-2 text-center">
                <UBadge :color="part.stock_qty <= part.min_stock ? 'error' : 'success'" variant="subtle">
                  {{ part.stock_qty }} {{ part.unit }}
                </UBadge>
              </td>
              <td class="py-3 px-2 text-right">
                <div class="flex items-center justify-end gap-1">
                  <UButton
                    v-if="isAdmin"
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    icon="i-lucide-history"
                    title="ປະຫວັດລາຄາ"
                    @click="openPriceHistory(part)"
                  />
                  <UButton
                    v-if="canManageStock"
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    icon="i-lucide-pencil"
                    title="ແກ້ໄຂ"
                    @click="openEdit(part)"
                  />
                  <UButton
                    v-if="isAdmin"
                    size="xs"
                    color="error"
                    variant="ghost"
                    icon="i-lucide-trash-2"
                    title="ລຶບອາໄຫຼ່"
                    @click="askDeletePart(part)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UCard>

    <!-- Create / Edit Part Modal -->
    <UModal v-model:open="showModal" :title="editingId ? 'ແກ້ໄຂຂໍ້ມູນອາໄຫຼ່ & ລາຄາຂາຍ' : 'ເພີ່ມອາໄຫຼ່ໃໝ່'">
      <template #body>
        <form class="space-y-4" @submit.prevent="savePart">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <UFormField label="ລະຫັດ SKU" required>
              <UInput v-model="form.sku" placeholder="BRK-REVO-001" class="w-full" required />
            </UFormField>
            <UFormField label="ລະຫັດ OEM / Part No.">
              <UInput v-model="form.oem_number" placeholder="04465-0K360" class="w-full" />
            </UFormField>
          </div>

          <UFormField label="ຊື່ອາໄຫຼ່" required>
            <UInput v-model="form.name" placeholder="ຜ້າເບຣກໜ້າ Toyota Hilux Revo" class="w-full" required />
          </UFormField>

          <UFormField label="ຮູບອາໄຫຼ່ (ອັບໂຫຼດ ຫຼື ວາງ URL)">
            <div class="flex items-center gap-3">
              <div class="size-16 rounded-lg border border-default bg-elevated overflow-hidden flex items-center justify-center shrink-0">
                <img
                  v-if="form.image_url"
                  :src="resolveImageUrl(form.image_url)"
                  alt="Preview"
                  class="w-full h-full object-cover"
                >
                <UIcon v-else name="i-lucide-image" class="size-6 text-muted" />
              </div>
              <div class="flex-1 space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  class="block w-full text-xs text-muted file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-primary file:text-inverted hover:file:opacity-90 cursor-pointer"
                  :disabled="uploadingImage"
                  @change="onImageSelected"
                >
                <UInput v-model="form.image_url" size="xs" placeholder="/images/parts/... ຫຼື https://..." class="w-full" />
              </div>
            </div>
          </UFormField>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <UFormField label="ບາໂຄ້ດ">
              <UInput v-model="form.barcode" class="w-full" />
            </UFormField>
            <UFormField label="ຫົວໜ່ວຍ">
              <select v-model="form.unit" class="w-full h-9 rounded-md border border-default bg-default px-3 text-sm">
                <option v-for="u in units" :key="u.id" :value="u.name">
                  {{ u.name }}
                </option>
              </select>
            </UFormField>
            <UFormField label="ຕຳແໜ່ງຊັ້ນວາງ">
              <UInput v-model="form.rack_location" placeholder="A-01-01" class="w-full" />
            </UFormField>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <UFormField label="ໝວດໝູ່">
              <select v-model="form.category_id" class="w-full h-9 rounded-md border border-default bg-default px-3 text-sm">
                <option v-for="c in categories" :key="c.id" :value="c.id">
                  {{ c.name }}
                </option>
              </select>
            </UFormField>
            <UFormField label="ຍີ່ຫໍ້ອາໄຫຼ່">
              <select v-model="form.brand_id" class="w-full h-9 rounded-md border border-default bg-default px-3 text-sm">
                <option v-for="b in brands" :key="b.id" :value="b.id">
                  {{ b.name }}
                </option>
              </select>
            </UFormField>
          </div>

          <!-- Pricing Section -->
          <div class="p-3 rounded-lg bg-elevated border border-default space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <p class="text-sm font-semibold text-highlighted">
                  ຕັ້ງລາຄາຊື້-ຂາຍ
                </p>
                <div class="join">
                  <button
                    type="button"
                    class="btn btn-xs join-item"
                    :class="form.currency === 'LAK' ? 'btn-primary' : 'btn-ghost border border-default'"
                    @click="form.currency = 'LAK'"
                  >
                    ກີບ (₭)
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs join-item"
                    :class="form.currency === 'THB' ? 'btn-warning' : 'btn-ghost border border-default'"
                    @click="form.currency = 'THB'"
                  >
                    ບາດ (฿)
                  </button>
                </div>
              </div>
              <UBadge v-if="form.cost_price > 0" :color="retailMargin < 0 ? 'error' : 'success'" variant="subtle">
                ກຳໄລຂາຍທົ່ວໄປ: {{ retailMargin }}%
              </UBadge>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <UFormField label="ລາຄາຊື້ / ທຶນ">
                <UInput v-model.number="form.cost_price" type="number" min="0" class="w-full" />
              </UFormField>
              <UFormField label="ລາຄາຂາຍທົ່ວໄປ">
                <UInput v-model.number="form.retail_price" type="number" min="0" class="w-full" />
              </UFormField>
              <UFormField label="ລາຄາຂາຍສົ່ງ">
                <UInput v-model.number="form.wholesale_price" type="number" min="0" class="w-full" />
              </UFormField>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <UFormField v-if="!editingId" label="ສະຕັອກເລີ່ມຕົ້ນ">
              <UInput v-model.number="form.stock_qty" type="number" min="0" class="w-full" />
            </UFormField>
            <UFormField label="ແຈ້ງເຕືອນຂັ້ນຕ່ຳ (Min Stock)">
              <UInput v-model.number="form.min_stock" type="number" min="0" class="w-full" />
            </UFormField>
          </div>

          <UFormField label="ລຸ້ນລົດທີ່ໃຊ້ຮ່ວມກັນໄດ້">
            <div class="flex flex-wrap gap-2 mt-1">
              <UButton
                v-for="v in vehicles"
                :key="v.id"
                type="button"
                size="xs"
                :color="form.vehicle_ids.includes(v.id) ? 'primary' : 'neutral'"
                :variant="form.vehicle_ids.includes(v.id) ? 'solid' : 'outline'"
                @click="toggleVehicle(v.id)"
              >
                {{ v.make }} {{ v.model }}
              </UButton>
            </div>
          </UFormField>

          <div class="flex justify-end gap-2 pt-2">
            <UButton color="neutral" variant="ghost" label="ຍົກເລີກ" @click="showModal = false" />
            <UButton type="submit" :loading="saving" label="ບັນທຶກຂໍ້ມູນ" />
          </div>
        </form>
      </template>
    </UModal>

    <!-- Price History Modal -->
    <UModal v-model:open="showHistoryModal" :title="`ປະຫວັດການປ່ຽນລາຄາ: ${historyPartName}`">
      <template #body>
        <div v-if="!priceHistory.length" class="text-sm text-muted py-6 text-center">
          ຍັງບໍ່ມີປະຫວັດການປ່ຽນລາຄາ
        </div>
        <div v-else class="divide-y divide-default text-sm">
          <div v-for="h in priceHistory" :key="h.id" class="py-3 space-y-1">
            <div class="flex justify-between text-xs text-muted">
              <span>{{ formatDateTime(h.created_at) }} • {{ h.user?.name }}</span>
              <UBadge size="xs" color="neutral" variant="subtle">
                {{ h.reason }}
              </UBadge>
            </div>
            <p>ທຶນ: {{ formatLAK(h.old_cost_price) }} → <strong>{{ formatLAK(h.new_cost_price) }}</strong></p>
            <p>ຂາຍທົ່ວໄປ: {{ formatLAK(h.old_retail_price) }} → <strong>{{ formatLAK(h.new_retail_price) }}</strong></p>
            <p>ຂາຍສົ່ງ: {{ formatLAK(h.old_wholesale_price) }} → <strong>{{ formatLAK(h.new_wholesale_price) }}</strong></p>
          </div>
        </div>
      </template>
    </UModal>

    <ConfirmDialog
      v-model:open="showDeleteConfirm"
      title="ຢືນຢັນການລຶບອາໄຫຼ່"
      :message="`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບອາໄຫຼ່ &quot;${deleteTarget?.name || ''}&quot; (${deleteTarget?.sku || ''})?`"
      :loading="deletingPart"
      @confirm="confirmDeletePart"
    />
  </div>
</template>
