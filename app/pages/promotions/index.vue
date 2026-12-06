<script setup lang="ts">
import type { Promotion, ShopSettings } from '~/types'

const { request } = useApi()
const { formatLAK } = useCurrency()
const toast = useToast()

const loading = ref(true)
const savingSettings = ref(false)
const savingPromo = ref(false)

const settings = reactive<ShopSettings>({
  vat_enabled: false,
  vat_rate: 10,
  discount_enabled: true,
  max_discount_pct: 20
})

const promotions = ref<Promotion[]>([])
const showPromoModal = ref(false)
const editingPromoId = ref<number | null>(null)

const promoForm = reactive({
  code: '',
  name: '',
  type: 'percent' as 'percent' | 'fixed',
  value: 10,
  min_order_amount: 0,
  start_date: new Date().toISOString().slice(0, 10),
  end_date: `${new Date().getFullYear() + 1}-12-31`,
  is_active: true
})

const deleteTarget = ref<Promotion | null>(null)
const showDeleteConfirm = ref(false)
const deleting = ref(false)

const loadAll = async () => {
  loading.value = true
  try {
    const [sRes, pRes] = await Promise.all([
      request<{ data: ShopSettings }>('/settings'),
      request<{ data: Promotion[] }>('/promotions')
    ])
    if (sRes.data) {
      Object.assign(settings, sRes.data)
    }
    promotions.value = pRes.data || []
  } finally {
    loading.value = false
  }
}

const saveSettings = async () => {
  savingSettings.value = true
  try {
    const res = await request<{ data: ShopSettings }>('/settings', {
      method: 'PUT',
      body: {
        vat_enabled: settings.vat_enabled,
        vat_rate: Number(settings.vat_rate || 0),
        discount_enabled: settings.discount_enabled,
        max_discount_pct: Number(settings.max_discount_pct || 0)
      }
    })
    Object.assign(settings, res.data)
    toast.add({ title: 'ບັນທຶກການຕັ້ງຄ່າ VAT & ສ່ວນຫຼຸດສຳເລັດ', color: 'success' })
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    savingSettings.value = false
  }
}

const openAddPromo = () => {
  editingPromoId.value = null
  Object.assign(promoForm, {
    code: '',
    name: '',
    type: 'percent',
    value: 10,
    min_order_amount: 0,
    start_date: new Date().toISOString().slice(0, 10),
    end_date: `${new Date().getFullYear() + 1}-12-31`,
    is_active: true
  })
  showPromoModal.value = true
}

const openEditPromo = (p: Promotion) => {
  editingPromoId.value = p.id
  Object.assign(promoForm, {
    code: p.code,
    name: p.name,
    type: p.type,
    value: p.value,
    min_order_amount: p.min_order_amount,
    start_date: p.start_date,
    end_date: p.end_date,
    is_active: p.is_active
  })
  showPromoModal.value = true
}

const savePromo = async () => {
  savingPromo.value = true
  try {
    if (editingPromoId.value) {
      await request(`/promotions/${editingPromoId.value}`, { method: 'PUT', body: promoForm })
      toast.add({ title: 'ແກ້ໄຂໂປຣໂມຊັ່ນສຳເລັດ', color: 'success' })
    } else {
      await request('/promotions', { method: 'POST', body: promoForm })
      toast.add({ title: 'ສ້າງໂປຣໂມຊັ່ນໃໝ່ສຳເລັດ', color: 'success' })
    }
    showPromoModal.value = false
    await loadAll()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໂປຣໂມຊັ່ນໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    savingPromo.value = false
  }
}

const togglePromoActive = async (p: Promotion) => {
  try {
    await request(`/promotions/${p.id}`, {
      method: 'PUT',
      body: { is_active: !p.is_active }
    })
    p.is_active = !p.is_active
    toast.add({
      title: p.is_active ? `ເປີດໃຊ້ງານ ${p.code} ແລ້ວ` : `ປິດໃຊ້ງານ ${p.code} ແລ້ວ`,
      color: 'success'
    })
  } catch {
    toast.add({ title: 'ບໍ່ສາມາດປ່ຽນສະຖານະໄດ້', color: 'error' })
  }
}

const askDeletePromo = (p: Promotion) => {
  deleteTarget.value = p
  showDeleteConfirm.value = true
}

const confirmDeletePromo = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await request(`/promotions/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.add({ title: 'ລຶບໂປຣໂມຊັ່ນສຳເລັດ', color: 'success' })
    showDeleteConfirm.value = false
    await loadAll()
  } finally {
    deleting.value = false
  }
}

const activePromoCount = computed(() => promotions.value.filter(p => p.is_active).length)

onMounted(loadAll)
</script>

<template>
  <div class="space-y-5">
    <!-- Page Header -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold text-highlighted">
          ສ່ວນຫຼຸດ, VAT & ໂປຣໂມຊັ່ນ
        </h2>
        <p class="text-xs text-muted">
          ເປີດ/ປິດ ອາກອນມູນຄ່າເພີ່ມ (VAT), ສ່ວນຫຼຸດໜ້າຮ້ານ POS ແລະ ຈັດການໂປຣໂມຊັ່ນ
        </p>
      </div>
      <UButton icon="i-lucide-plus" label="ສ້າງໂປຣໂມຊັ່ນໃໝ່" @click="openAddPromo" />
    </div>

    <!-- VAT & Discount Control Cards -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <!-- VAT Card -->
      <UCard>
        <div class="flex items-start justify-between gap-4">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-receipt-text" class="size-5 text-blue-600" />
              <h3 class="font-bold text-highlighted">
                ອາກອນມູນຄ່າເພີ່ມ (VAT)
              </h3>
            </div>
            <p class="text-xs text-muted">
              ເມື່ອເປີດໃຊ້ງານ, ລະບົບ POS ຈະຄິດໄລ່ VAT ເຂົ້າໃນໃບບິນອັດຕະໂນມັດ
            </p>
          </div>
          <input
            v-model="settings.vat_enabled"
            type="checkbox"
            class="toggle toggle-primary"
          >
        </div>

        <div class="mt-4 pt-4 border-t border-default flex flex-wrap items-end justify-between gap-3">
          <div class="space-y-1 w-44">
            <label class="text-xs font-semibold text-highlighted block">ອັດຕາ VAT (%)</label>
            <input
              v-model.number="settings.vat_rate"
              type="number"
              min="0"
              max="50"
              step="0.5"
              :disabled="!settings.vat_enabled"
              class="input input-bordered input-sm w-full"
            >
          </div>
          <span
            class="badge badge-sm"
            :class="settings.vat_enabled ? 'badge-success text-white' : 'badge-ghost'"
          >
            {{ settings.vat_enabled ? `ກຳລັງເປີດ VAT ${settings.vat_rate}%` : 'ປິດ VAT ຢູ່' }}
          </span>
        </div>
      </UCard>

      <!-- POS Discount Card -->
      <UCard>
        <div class="flex items-start justify-between gap-4">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-badge-percent" class="size-5 text-emerald-600" />
              <h3 class="font-bold text-highlighted">
                ສ່ວນຫຼຸດໜ້າຮ້ານ (POS Discount)
              </h3>
            </div>
            <p class="text-xs text-muted">
              ອະນຸຍາດໃຫ້ພະນັກງານຂາຍປ້ອນສ່ວນຫຼຸດທ້າຍບິນຢູ່ໜ້າ POS ໄດ້ຫຼືບໍ່
            </p>
          </div>
          <input
            v-model="settings.discount_enabled"
            type="checkbox"
            class="toggle toggle-success"
          >
        </div>

        <div class="mt-4 pt-4 border-t border-default flex flex-wrap items-end justify-between gap-3">
          <div class="space-y-1 w-44">
            <label class="text-xs font-semibold text-highlighted block">ສ່ວນຫຼຸດສູງສຸດ (%)</label>
            <input
              v-model.number="settings.max_discount_pct"
              type="number"
              min="0"
              max="100"
              :disabled="!settings.discount_enabled"
              class="input input-bordered input-sm w-full"
            >
          </div>
          <UButton
            icon="i-lucide-save"
            label="ບັນທຶກການຕັ້ງຄ່າ"
            :loading="savingSettings"
            @click="saveSettings"
          />
        </div>
      </UCard>
    </div>

    <!-- Promotions List -->
    <UCard>
      <template #header>
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <UIcon name="i-lucide-sparkles" class="size-4 text-amber-500" />
            <h3 class="font-bold text-highlighted">
              ລາຍການໂປຣໂມຊັ່ນ ({{ promotions.length }})
            </h3>
          </div>
          <span class="badge badge-sm badge-primary badge-outline">
            ກຳລັງເປີດໃຊ້: {{ activePromoCount }}
          </span>
        </div>
      </template>

      <div v-if="loading" class="py-10 text-center text-sm text-muted">
        ກຳລັງໂຫຼດຂໍ້ມູນ...
      </div>

      <div v-else-if="promotions.length === 0" class="py-10 text-center text-sm text-muted">
        ຍັງບໍ່ມີໂປຣໂມຊັ່ນ — ກົດ "ສ້າງໂປຣໂມຊັ່ນໃໝ່" ເພື່ອເລີ່ມຕົ້ນ
      </div>

      <div v-else class="overflow-x-auto">
        <table class="table table-sm w-full">
          <thead>
            <tr class="text-xs text-muted">
              <th>ລະຫັດ</th>
              <th>ຊື່ໂປຣໂມຊັ່ນ</th>
              <th>ສ່ວນຫຼຸດ</th>
              <th>ຍອດຂັ້ນຕ່ຳ</th>
              <th>ໄລຍະເວລາ</th>
              <th>ສະຖານະ</th>
              <th class="text-right">
                ຈັດການ
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in promotions" :key="p.id" class="hover:bg-elevated/50">
              <td>
                <span class="font-mono font-bold text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {{ p.code }}
                </span>
              </td>
              <td class="font-medium text-highlighted">
                {{ p.name }}
              </td>
              <td class="font-bold text-emerald-600">
                {{ p.type === 'percent' ? `${p.value}%` : formatLAK(p.value) }}
              </td>
              <td class="text-xs text-muted">
                {{ p.min_order_amount > 0 ? formatLAK(p.min_order_amount) : 'ບໍ່ຈຳກັດ' }}
              </td>
              <td class="text-xs text-muted">
                {{ p.start_date || '-' }} → {{ p.end_date || 'ບໍ່ມີກຳນົດ' }}
              </td>
              <td>
                <input
                  type="checkbox"
                  class="toggle toggle-xs toggle-success"
                  :checked="p.is_active"
                  @change="togglePromoActive(p)"
                >
              </td>
              <td class="text-right">
                <div class="inline-flex items-center gap-1">
                  <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-pencil" @click="openEditPromo(p)" />
                  <UButton size="xs" color="error" variant="ghost" icon="i-lucide-trash-2" @click="askDeletePromo(p)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UCard>

    <!-- Add/Edit Promotion Modal -->
    <UModal v-model:open="showPromoModal" :title="editingPromoId ? 'ແກ້ໄຂໂປຣໂມຊັ່ນ' : 'ສ້າງໂປຣໂມຊັ່ນໃໝ່'">
      <template #body>
        <form class="space-y-3" @submit.prevent="savePromo">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <UFormField label="ລະຫັດໂປຣໂມຊັ່ນ (Code)" required>
              <UInput v-model="promoForm.code" placeholder="ເຊັ່ນ: PROMO10" class="w-full uppercase" required />
            </UFormField>
            <UFormField label="ປະເພດສ່ວນຫຼຸດ" required>
              <select v-model="promoForm.type" class="select select-bordered select-sm w-full h-9">
                <option value="percent">
                  ເປີເຊັນ (%)
                </option>
                <option value="fixed">
                  ຈຳນວນເງິນຄົງທີ່ (₭)
                </option>
              </select>
            </UFormField>
          </div>

          <UFormField label="ຊື່ໂປຣໂມຊັ່ນ" required>
            <UInput v-model="promoForm.name" placeholder="ເຊັ່ນ: ໂປຣໂມຊັ່ນປີໃໝ່ ຫຼຸດ 10%" class="w-full" required />
          </UFormField>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <UFormField :label="promoForm.type === 'percent' ? 'ສ່ວນຫຼຸດ (%)' : 'ສ່ວນຫຼຸດ (₭)'" required>
              <UInput v-model.number="promoForm.value" type="number" min="1" class="w-full" required />
            </UFormField>
            <UFormField label="ຍອດຊື້ຂັ້ນຕ່ຳ (₭)">
              <UInput v-model.number="promoForm.min_order_amount" type="number" min="0" class="w-full" />
            </UFormField>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <UFormField label="ວັນທີເລີ່ມ">
              <UInput v-model="promoForm.start_date" type="date" class="w-full" />
            </UFormField>
            <UFormField label="ວັນທີສິ້ນສຸດ">
              <UInput v-model="promoForm.end_date" type="date" class="w-full" />
            </UFormField>
          </div>

          <label class="flex items-center gap-2 text-sm cursor-pointer pt-1">
            <input v-model="promoForm.is_active" type="checkbox" class="toggle toggle-xs toggle-success">
            <span>ເປີດໃຊ້ງານໂປຣໂມຊັ່ນນີ້ທັນທີ</span>
          </label>

          <div class="flex justify-end gap-2 pt-3 border-t border-default">
            <UButton color="neutral" variant="ghost" label="ຍົກເລີກ" @click="showPromoModal = false" />
            <UButton type="submit" :loading="savingPromo" :label="editingPromoId ? 'ບັນທຶກການແກ້ໄຂ' : 'ສ້າງໂປຣໂມຊັ່ນ'" />
          </div>
        </form>
      </template>
    </UModal>

    <ConfirmDialog
      v-model:open="showDeleteConfirm"
      :message="`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບໂປຣໂມຊັ່ນ '${deleteTarget?.code}'?`"
      :loading="deleting"
      @confirm="confirmDeletePromo"
    />
  </div>
</template>
