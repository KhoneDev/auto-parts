<script setup lang="ts">
import type { Supplier } from '~/types'

const { request } = useApi()
const toast = useToast()

const suppliers = ref<Supplier[]>([])
const search = ref('')
const loading = ref(false)
const saving = ref(false)

const showModal = ref(false)
const formError = ref('')
const form = reactive({
  name: '',
  contact_name: '',
  phone: '',
  address: ''
})

const filteredSuppliers = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return suppliers.value
  return suppliers.value.filter(s =>
    s.name.toLowerCase().includes(q)
    || (s.contact_name || '').toLowerCase().includes(q)
    || (s.phone || '').toLowerCase().includes(q)
  )
})

const loadSuppliers = async () => {
  loading.value = true
  try {
    const res = await request<{ data: Supplier[] }>('/suppliers')
    suppliers.value = res.data || []
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  formError.value = ''
  Object.assign(form, { name: '', contact_name: '', phone: '', address: '' })
  showModal.value = true
}

const addSupplier = async () => {
  formError.value = ''
  if (!form.name.trim()) {
    formError.value = 'ກະລຸນາປ້ອນຊື່ຮ້ານ / ບໍລິສັດຜູ້ສະໜອງ'
    return
  }

  saving.value = true
  try {
    await request('/suppliers', { method: 'POST', body: form })
    toast.add({ title: 'ເພີ່ມຜູ້ສະໜອງສຳເລັດ', color: 'success' })
    showModal.value = false
    await loadSuppliers()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    saving.value = false
  }
}

onMounted(loadSuppliers)
</script>

<template>
  <div class="space-y-4">
    <!-- Top Header with Search & Top-Right Add Button -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <h2 class="text-lg font-bold text-highlighted">
          ຜູ້ສະໜອງ / ຮ້ານຂາຍສົ່ງ
        </h2>
        <span class="badge badge-neutral badge-soft badge-sm">
          {{ suppliers.length }} ຮ້ານ
        </span>
      </div>

      <div class="flex items-center gap-2">
        <input
          v-model="search"
          type="text"
          placeholder="ຄົ້ນຫາຊື່ຮ້ານ, ຜູ້ຕິດຕໍ່, ເບີໂທ..."
          class="input input-bordered input-sm w-56"
        >
        <button type="button" class="btn btn-sm btn-primary" @click="openCreate">
          <UIcon name="i-lucide-plus" class="size-4" />
          ເພີ່ມຜູ້ສະໜອງ
        </button>
      </div>
    </div>

    <!-- Full-Width Clean Table -->
    <div class="card bg-default border border-default shadow-xs">
      <div class="overflow-x-auto">
        <table class="table table-sm table-zebra">
          <thead>
            <tr>
              <th class="w-12">
                #
              </th>
              <th>ຊື່ຮ້ານ / ບໍລິສັດ</th>
              <th>ຜູ້ຕິດຕໍ່</th>
              <th>ເບີໂທ</th>
              <th>ທີ່ຢູ່</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="5" class="py-8 text-center text-muted">
                ກຳລັງໂຫຼດ...
              </td>
            </tr>
            <tr v-else-if="!filteredSuppliers.length">
              <td colspan="5" class="py-8 text-center text-muted">
                ບໍ່ພົບຜູ້ສະໜອງ
              </td>
            </tr>
            <tr v-for="(s, idx) in filteredSuppliers" :key="s.id">
              <td class="text-muted tabular-nums">
                {{ idx + 1 }}
              </td>
              <td class="font-semibold text-highlighted">
                {{ s.name }}
              </td>
              <td>{{ s.contact_name || '-' }}</td>
              <td class="tabular-nums text-muted">
                {{ s.phone || '-' }}
              </td>
              <td class="text-xs text-muted">
                {{ s.address || '-' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add Supplier Modal -->
    <UModal v-model:open="showModal" title="ເພີ່ມຜູ້ສະໜອງໃໝ່">
      <template #body>
        <form class="space-y-3.5" novalidate @submit.prevent="addSupplier">
          <div v-if="formError" role="alert" class="alert alert-error alert-soft text-xs py-2">
            <UIcon name="i-lucide-alert-circle" class="size-4 shrink-0" />
            <span>{{ formError }}</span>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ຊື່ຮ້ານ / ບໍລິສັດ *</label>
            <input v-model="form.name" type="text" placeholder="ບໍລິສັດ ອາໄຫຼ່ລົດ..." class="input input-bordered input-sm h-10 w-full">
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ຊື່ຜູ້ຕິດຕໍ່</label>
            <input v-model="form.contact_name" type="text" placeholder="ຊື່ຜູ້ຂາຍ / ເຊວ" class="input input-bordered input-sm h-10 w-full">
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ເບີໂທ</label>
            <input v-model="form.phone" type="text" placeholder="020 xxxx xxxx" class="input input-bordered input-sm h-10 w-full">
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ທີ່ຢູ່</label>
            <input v-model="form.address" type="text" placeholder="ບ້ານ, ເມືອງ, ແຂວງ" class="input input-bordered input-sm h-10 w-full">
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-default">
            <button type="button" class="btn btn-sm btn-ghost" @click="showModal = false">
              ຍົກເລີກ
            </button>
            <button type="submit" class="btn btn-sm btn-primary" :disabled="saving">
              <span v-if="saving" class="loading loading-spinner loading-xs" />
              ບັນທຶກຜູ້ສະໜອງ
            </button>
          </div>
        </form>
      </template>
    </UModal>
  </div>
</template>
