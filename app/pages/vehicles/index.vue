<script setup lang="ts">
import type { Vehicle } from '~/types'

const { request } = useApi()
const toast = useToast()

const vehicles = ref<Vehicle[]>([])
const search = ref('')
const loading = ref(false)
const saving = ref(false)

const showModal = ref(false)
const formError = ref('')
const form = reactive({
  make: '',
  model: '',
  year_from: 2015,
  year_to: 2026,
  engine: ''
})

const filteredVehicles = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return vehicles.value
  return vehicles.value.filter(v =>
    v.make.toLowerCase().includes(q)
    || v.model.toLowerCase().includes(q)
    || (v.engine || '').toLowerCase().includes(q)
  )
})

const loadVehicles = async () => {
  loading.value = true
  try {
    const res = await request<{ data: Vehicle[] }>('/vehicles')
    vehicles.value = res.data || []
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  formError.value = ''
  Object.assign(form, { make: '', model: '', year_from: 2015, year_to: 2026, engine: '' })
  showModal.value = true
}

const addVehicle = async () => {
  formError.value = ''
  if (!form.make.trim()) {
    formError.value = 'ກະລຸນາປ້ອນຍີ່ຫໍ້ລົດ'
    return
  }
  if (!form.model.trim()) {
    formError.value = 'ກະລຸນາປ້ອນລຸ້ນລົດ'
    return
  }

  saving.value = true
  try {
    await request('/vehicles', {
      method: 'POST',
      body: {
        make: form.make.trim(),
        model: form.model.trim(),
        year_from: Number(form.year_from) || 2015,
        year_to: Number(form.year_to) || 2026,
        engine: form.engine.trim()
      }
    })
    toast.add({ title: 'ເພີ່ມລຸ້ນລົດສຳເລັດ', color: 'success' })
    showModal.value = false
    await loadVehicles()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    saving.value = false
  }
}

onMounted(loadVehicles)
</script>

<template>
  <div class="space-y-4">
    <!-- Top Header with Search & Top-Right Add Button -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <h2 class="text-lg font-bold text-highlighted">
          ຖານຂໍ້ມູນລຸ້ນລົດ
        </h2>
        <span class="badge badge-neutral badge-soft badge-sm">
          {{ vehicles.length }} ລຸ້ນ
        </span>
      </div>

      <div class="flex items-center gap-2">
        <input
          v-model="search"
          type="text"
          placeholder="ຄົ້ນຫາຍີ່ຫໍ້ ຫຼື ລຸ້ນລົດ..."
          class="input input-bordered input-sm w-56"
        >
        <button type="button" class="btn btn-sm btn-primary" @click="openCreate">
          <UIcon name="i-lucide-plus" class="size-4" />
          ເພີ່ມລຸ້ນລົດໃໝ່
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
              <th>ຍີ່ຫໍ້ລົດ</th>
              <th>ລຸ້ນລົດ</th>
              <th>ເຄື່ອງຈັກ</th>
              <th class="text-right">
                ປີຜະລິດ
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="5" class="py-8 text-center text-muted">
                ກຳລັງໂຫຼດ...
              </td>
            </tr>
            <tr v-else-if="!filteredVehicles.length">
              <td colspan="5" class="py-8 text-center text-muted">
                ບໍ່ພົບລຸ້ນລົດທີ່ຄົ້ນຫາ
              </td>
            </tr>
            <tr v-for="(v, idx) in filteredVehicles" :key="v.id">
              <td class="text-muted tabular-nums">
                {{ idx + 1 }}
              </td>
              <td class="font-semibold text-highlighted">
                {{ v.make }}
              </td>
              <td>
                {{ v.model }}
              </td>
              <td class="text-xs text-muted">
                {{ v.engine || '-' }}
              </td>
              <td class="text-right">
                <span class="badge badge-neutral badge-soft badge-xs tabular-nums">
                  {{ v.year_from }} - {{ v.year_to }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add Vehicle Modal -->
    <UModal v-model:open="showModal" title="ເພີ່ມລຸ້ນລົດໃໝ່">
      <template #body>
        <form class="space-y-3.5" novalidate @submit.prevent="addVehicle">
          <div v-if="formError" role="alert" class="alert alert-error alert-soft text-xs py-2">
            <UIcon name="i-lucide-alert-circle" class="size-4 shrink-0" />
            <span>{{ formError }}</span>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ຍີ່ຫໍ້ລົດ (Make) *</label>
            <input v-model="form.make" type="text" placeholder="Toyota / Isuzu / Ford" class="input input-bordered input-sm h-10 w-full">
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ລຸ້ນລົດ (Model) *</label>
            <input v-model="form.model" type="text" placeholder="Hilux Revo / D-Max" class="input input-bordered input-sm h-10 w-full">
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div class="space-y-1">
              <label class="text-xs font-semibold text-highlighted block">ປີເລີ່ມ</label>
              <input v-model.number="form.year_from" type="number" class="input input-bordered input-sm h-10 w-full tabular-nums">
            </div>
            <div class="space-y-1">
              <label class="text-xs font-semibold text-highlighted block">ປີສິ້ນສຸດ</label>
              <input v-model.number="form.year_to" type="number" class="input input-bordered input-sm h-10 w-full tabular-nums">
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ຂະໜາດເຄື່ອງຈັກ</label>
            <input v-model="form.engine" type="text" placeholder="2.4L / 2.8L Diesel" class="input input-bordered input-sm h-10 w-full">
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-default">
            <button type="button" class="btn btn-sm btn-ghost" @click="showModal = false">
              ຍົກເລີກ
            </button>
            <button type="submit" class="btn btn-sm btn-primary" :disabled="saving">
              <span v-if="saving" class="loading loading-spinner loading-xs" />
              ບັນທຶກລຸ້ນລົດ
            </button>
          </div>
        </form>
      </template>
    </UModal>
  </div>
</template>
