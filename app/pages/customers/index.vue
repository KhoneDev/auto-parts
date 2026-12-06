<script setup lang="ts">
import type { Customer } from '~/types'

const { request } = useApi()
const { formatLAK } = useCurrency()
const { isAdmin } = useAuth()
const toast = useToast()

const customers = ref<Customer[]>([])
const search = ref('')
const loading = ref(false)
const saving = ref(false)

const showModal = ref(false)
const editingId = ref<number | null>(null)
const form = reactive({ code: '', name: '', phone: '' })
const formError = ref('')

const deleteTarget = ref<Customer | null>(null)
const showDeleteConfirm = ref(false)
const deleting = ref(false)

const filteredCustomers = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return customers.value
  return customers.value.filter(c =>
    (c.code || '').toLowerCase().includes(q)
    || c.name.toLowerCase().includes(q)
    || (c.phone || '').toLowerCase().includes(q)
  )
})

const loadCustomers = async () => {
  loading.value = true
  try {
    const res = await request<{ data: Customer[] }>('/customers')
    customers.value = res.data || []
  } finally {
    loading.value = false
  }
}

const getNextCustomerCode = () => {
  const used = new Set(customers.value.map(c => c.code).filter(Boolean))
  for (let n = 1001; n <= 9999; n++) {
    const code = String(n).padStart(4, '0')
    if (!used.has(code)) return code
  }
  return '9999'
}

const openCreate = () => {
  editingId.value = null
  form.code = getNextCustomerCode()
  form.name = ''
  form.phone = ''
  formError.value = ''
  showModal.value = true
}

const openEdit = (c: Customer) => {
  editingId.value = c.id
  form.code = c.code || ''
  form.name = c.name
  form.phone = c.phone || ''
  formError.value = ''
  showModal.value = true
}

const saveCustomer = async () => {
  formError.value = ''
  const code = form.code.trim()
  if (code && !/^\d{4}$/.test(code)) {
    formError.value = 'ລະຫັດລູກຄ້າຕ້ອງເປັນຕົວເລກ 4 ໂຕ (ເຊັ່ນ 1001)'
    return
  }
  if (!form.name.trim()) {
    formError.value = 'ກະລຸນາປ້ອນຊື່ລູກຄ້າ'
    return
  }
  if (!form.phone.trim()) {
    formError.value = 'ກະລຸນາປ້ອນເບີໂທ'
    return
  }

  saving.value = true
  try {
    if (editingId.value) {
      await request(`/customers/${editingId.value}`, {
        method: 'PUT',
        body: { code, name: form.name.trim(), phone: form.phone.trim() }
      })
      toast.add({ title: 'ແກ້ໄຂຂໍ້ມູນລູກຄ້າສຳເລັດ', color: 'success' })
    } else {
      await request('/customers', {
        method: 'POST',
        body: { code, name: form.name.trim(), phone: form.phone.trim(), type: 'retail' }
      })
      toast.add({ title: 'ເພີ່ມລູກຄ້າໃໝ່ສຳເລັດ', color: 'success' })
    }
    showModal.value = false
    await loadCustomers()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໄດ້'
    formError.value = msg
    toast.add({ title: msg, color: 'error' })
  } finally {
    saving.value = false
  }
}

const askDelete = (c: Customer) => {
  deleteTarget.value = c
  showDeleteConfirm.value = true
}

const confirmDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await request(`/customers/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.add({ title: `ລຶບລູກຄ້າ "${deleteTarget.value.name}" ແລ້ວ`, color: 'success' })
    showDeleteConfirm.value = false
    deleteTarget.value = null
    await loadCustomers()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດລຶບໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    deleting.value = false
  }
}

onMounted(loadCustomers)
</script>

<template>
  <div class="space-y-4">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <h2 class="text-lg font-bold text-highlighted">
          ລາຍຊື່ລູກຄ້າ
        </h2>
        <span class="badge badge-neutral badge-soft badge-sm">
          {{ customers.length }} ຄົນ
        </span>
      </div>

      <div class="flex items-center gap-2">
        <input
          v-model="search"
          type="text"
          placeholder="ຄົ້ນຫາ ລະຫັດ 4 ໂຕ / ຊື່ / ເບີໂທ..."
          class="input input-bordered input-sm w-60"
        >
        <button type="button" class="btn btn-sm btn-primary" @click="openCreate">
          <UIcon name="i-lucide-user-plus" class="size-4" />
          ເພີ່ມລູກຄ້າ
        </button>
      </div>
    </div>

    <!-- Clean Full-Width Table -->
    <div class="card bg-default border border-default shadow-xs">
      <div class="overflow-x-auto">
        <table class="table table-sm table-zebra">
          <thead>
            <tr>
              <th class="w-24">
                ລະຫັດ
              </th>
              <th>ຊື່ລູກຄ້າ</th>
              <th>ເບີໂທ</th>
              <th class="text-center">
                ມາຊື້ແລ້ວ
              </th>
              <th class="text-right">
                ຍອດຊື້ສະສົມ
              </th>
              <th class="text-right">
                ສ່ວນຫຼຸດສະສົມ (1%)
              </th>
              <th class="text-right">
                ຄ້າງຊຳລະ
              </th>
              <th class="text-right w-56">
                ຈັດການ
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="py-8 text-center text-muted">
                ກຳລັງໂຫຼດ...
              </td>
            </tr>
            <tr v-else-if="!filteredCustomers.length">
              <td colspan="8" class="py-8 text-center text-muted">
                ບໍ່ພົບຂໍ້ມູນລູກຄ້າ
              </td>
            </tr>
            <tr v-for="c in filteredCustomers" :key="c.id">
              <td>
                <span class="badge badge-primary badge-soft badge-sm font-mono font-bold tabular-nums">
                  {{ c.code || '----' }}
                </span>
              </td>
              <td class="font-semibold text-highlighted">
                {{ c.name }}
              </td>
              <td class="tabular-nums text-muted">
                {{ c.phone || '-' }}
              </td>
              <td class="text-center tabular-nums">
                <span class="badge badge-xs badge-ghost font-semibold">
                  {{ c.total_visits || 0 }} ເທື່ອ
                </span>
              </td>
              <td class="text-right font-semibold text-primary tabular-nums">
                {{ formatLAK(c.total_spent) }}
              </td>
              <td class="text-right tabular-nums">
                <span
                  class="badge badge-xs badge-soft font-semibold"
                  :class="(c.loyalty_points || 0) > 0 ? 'badge-success' : 'badge-ghost'"
                >
                  {{ formatLAK(c.loyalty_points) }}
                </span>
              </td>
              <td class="text-right tabular-nums">
                <span :class="c.credit_balance > 0 ? 'font-semibold text-error' : 'text-muted'">
                  {{ formatLAK(c.credit_balance) }}
                </span>
              </td>
              <td class="text-right">
                <div class="flex items-center justify-end gap-1">
                  <NuxtLink
                    :to="`/customers/${c.id}`"
                    class="btn btn-xs btn-ghost text-primary"
                  >
                    <UIcon name="i-lucide-history" class="size-3.5" />
                    ປະຫວັດຊື້
                  </NuxtLink>
                  <button
                    type="button"
                    class="btn btn-xs btn-ghost"
                    @click="openEdit(c)"
                  >
                    <UIcon name="i-lucide-pencil" class="size-3.5" />
                    ແກ້ໄຂ
                  </button>
                  <button
                    v-if="isAdmin"
                    type="button"
                    class="btn btn-xs btn-ghost text-error"
                    @click="askDelete(c)"
                  >
                    <UIcon name="i-lucide-trash-2" class="size-3.5" />
                    ລຶບ
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add / Edit Customer Modal (Name & Phone only, Lao validation) -->
    <UModal v-model:open="showModal" :title="editingId ? 'ແກ້ໄຂຂໍ້ມູນລູກຄ້າ' : 'ເພີ່ມລູກຄ້າໃໝ່'">
      <template #body>
        <form class="space-y-4" novalidate @submit.prevent="saveCustomer">
          <div v-if="formError" role="alert" class="alert alert-error alert-soft text-xs py-2">
            <UIcon name="i-lucide-alert-circle" class="size-4 shrink-0" />
            <span>{{ formError }}</span>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">
              ລະຫັດລູກຄ້າ (4 ໂຕເລກ ຫ້າມຊ້ຳ — ປ່ອຍວ່າງໃຫ້ສ້າງອັດຕະໂນມັດ)
            </label>
            <input
              v-model="form.code"
              type="text"
              maxlength="4"
              inputmode="numeric"
              placeholder="ເຊັ່ນ 1004 (ຫຼື ປ່ອຍວ່າງ)"
              class="input input-bordered input-sm h-10 w-full font-mono tabular-nums"
            >
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ຊື່ລູກຄ້າ *</label>
            <input
              v-model="form.name"
              type="text"
              placeholder="ປ້ອນຊື່ລູກຄ້າ"
              class="input input-bordered input-sm h-10 w-full"
            >
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ເບີໂທ *</label>
            <input
              v-model="form.phone"
              type="text"
              placeholder="020 xxxx xxxx"
              class="input input-bordered input-sm h-10 w-full"
            >
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-default">
            <button type="button" class="btn btn-sm btn-ghost" @click="showModal = false">
              ຍົກເລີກ
            </button>
            <button type="submit" class="btn btn-sm btn-primary" :disabled="saving">
              <span v-if="saving" class="loading loading-spinner loading-xs" />
              {{ editingId ? 'ບັນທຶກການແກ້ໄຂ' : 'ບັນທຶກລູກຄ້າ' }}
            </button>
          </div>
        </form>
      </template>
    </UModal>

    <ConfirmDialog
      v-model:open="showDeleteConfirm"
      title="ຢືນຢັນການລຶບລູກຄ້າ"
      :message="`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບລູກຄ້າ &quot;${deleteTarget?.name || ''}&quot;?`"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>
