<script setup lang="ts">
import type { User } from '~/types'

const { request } = useApi()
const { user: currentUser } = useAuth()
const toast = useToast()

const users = ref<User[]>([])
const loading = ref(false)
const saving = ref(false)

const showModal = ref(false)
const editingId = ref<number | null>(null)
const formError = ref('')
const form = reactive({
  name: '',
  username: '',
  password: '',
  role: 'cashier' as 'admin' | 'cashier' | 'stock',
  is_active: true
})

const deleteTarget = ref<User | null>(null)
const showDeleteConfirm = ref(false)
const deleting = ref(false)

const roleInfo: Record<string, { label: string, badge: string, desc: string }> = {
  admin: {
    label: 'ເຈົ້າຂອງຮ້ານ (Admin)',
    badge: 'badge-primary',
    desc: 'ເຂົ້າເຖິງທຸກໜ້າ, ເຫັນຕົ້ນທຶນ-ກຳໄລ, ຈັດການພະນັກງານ'
  },
  cashier: {
    label: 'ພະນັກງານຂາຍ (Cashier)',
    badge: 'badge-success',
    desc: 'ຂາຍໜ້າຮ້ານ POS, ປະຫວັດຂາຍ, ລູກຄ້າ (ຊ່ອນລາຄາທຶນ & ກຳໄລ)'
  },
  stock: {
    label: 'ພະນັກງານຄັງ (Stock)',
    badge: 'badge-warning',
    desc: 'ຄັງອາໄຫຼ່, ຊື້ເຂົ້າຮ້ານ, ສະຕັອກ, ໝວດໝູ່, ຜູ້ສະໜອງ, ລຸ້ນລົດ'
  }
}

const loadUsers = async () => {
  loading.value = true
  try {
    const res = await request<{ data: User[] }>('/users')
    users.value = res.data || []
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  editingId.value = null
  formError.value = ''
  Object.assign(form, {
    name: '',
    username: '',
    password: '',
    role: 'cashier',
    is_active: true
  })
  showModal.value = true
}

const openEdit = (u: User) => {
  editingId.value = u.id
  formError.value = ''
  Object.assign(form, {
    name: u.name,
    username: u.username,
    password: '',
    role: u.role,
    is_active: u.is_active
  })
  showModal.value = true
}

const saveUser = async () => {
  formError.value = ''
  if (!form.name.trim()) {
    formError.value = 'ກະລຸນາປ້ອນຊື່ພະນັກງານ'
    return
  }
  if (!editingId.value && !form.username.trim()) {
    formError.value = 'ກະລຸນາປ້ອນຊື່ຜູ້ໃຊ້ (Username)'
    return
  }
  if (!editingId.value && form.password.length < 4) {
    formError.value = 'ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 4 ຕົວອັກສອນ'
    return
  }

  saving.value = true
  try {
    if (editingId.value) {
      await request(`/users/${editingId.value}`, {
        method: 'PUT',
        body: {
          name: form.name.trim(),
          role: form.role,
          is_active: form.is_active,
          password: form.password || undefined
        }
      })
      toast.add({ title: 'ອັບເດດຂໍ້ມູນພະນັກງານສຳເລັດ', color: 'success' })
    } else {
      await request('/users', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          username: form.username.trim(),
          password: form.password,
          role: form.role
        }
      })
      toast.add({ title: 'ສ້າງບັນຊີພະນັກງານໃໝ່ສຳເລັດ', color: 'success' })
    }
    showModal.value = false
    await loadUsers()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    saving.value = false
  }
}

const askDelete = (u: User) => {
  deleteTarget.value = u
  showDeleteConfirm.value = true
}

const confirmDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await request(`/users/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.add({ title: `ລຶບບັນຊີ "${deleteTarget.value.name}" ແລ້ວ`, color: 'success' })
    showDeleteConfirm.value = false
    deleteTarget.value = null
    await loadUsers()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດລຶບໄດ້'
    toast.add({ title: msg, color: 'error' })
  } finally {
    deleting.value = false
  }
}

onMounted(loadUsers)
</script>

<template>
  <div class="space-y-4">
    <!-- Top Header -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <h2 class="text-lg font-bold text-highlighted">
          ພະນັກງານ & ສິດທິການໃຊ້ງານ
        </h2>
        <span class="badge badge-neutral badge-soft badge-sm">
          {{ users.length }} ຄົນ
        </span>
      </div>

      <button type="button" class="btn btn-sm btn-primary" @click="openCreate">
        <UIcon name="i-lucide-user-plus" class="size-4" />
        ເພີ່ມພະນັກງານໃໝ່
      </button>
    </div>

    <!-- Role Guide Strip -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div
        v-for="(info, key) in roleInfo"
        :key="key"
        class="card bg-default border border-default shadow-xs"
      >
        <div class="card-body p-3.5 space-y-1">
          <span class="badge badge-xs badge-soft w-fit" :class="info.badge">
            {{ info.label }}
          </span>
          <p class="text-xs text-muted leading-relaxed">
            {{ info.desc }}
          </p>
        </div>
      </div>
    </div>

    <!-- Users Table -->
    <div class="card bg-default border border-default shadow-xs">
      <div class="overflow-x-auto">
        <table class="table table-sm table-zebra">
          <thead>
            <tr>
              <th class="w-12">
                #
              </th>
              <th>ຊື່ພະນັກງານ</th>
              <th>ຊື່ຜູ້ໃຊ້ (Username)</th>
              <th>ສິດທິ (Role)</th>
              <th class="text-center">
                ສະຖານະ
              </th>
              <th class="text-right w-40">
                ຈັດການ
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="6" class="py-8 text-center text-muted">
                ກຳລັງໂຫຼດ...
              </td>
            </tr>
            <tr v-for="(u, idx) in users" :key="u.id">
              <td class="text-muted tabular-nums">
                {{ idx + 1 }}
              </td>
              <td class="font-semibold text-highlighted">
                {{ u.name }}
                <span v-if="u.id === currentUser?.id" class="badge badge-xs badge-ghost ml-1">ທ່ານ</span>
              </td>
              <td class="font-mono text-xs text-muted">
                {{ u.username }}
              </td>
              <td>
                <span class="badge badge-xs badge-soft" :class="roleInfo[u.role]?.badge || 'badge-neutral'">
                  {{ roleInfo[u.role]?.label || u.role }}
                </span>
              </td>
              <td class="text-center">
                <span class="badge badge-xs badge-soft" :class="u.is_active ? 'badge-success' : 'badge-error'">
                  {{ u.is_active ? 'ເປີດໃຊ້ງານ' : 'ປິດໃຊ້ງານ' }}
                </span>
              </td>
              <td class="text-right">
                <div class="flex items-center justify-end gap-1">
                  <button type="button" class="btn btn-xs btn-ghost" @click="openEdit(u)">
                    <UIcon name="i-lucide-pencil" class="size-3.5" />
                    ແກ້ໄຂ
                  </button>
                  <button
                    v-if="u.username !== 'admin' && u.id !== currentUser?.id"
                    type="button"
                    class="btn btn-xs btn-ghost text-error"
                    @click="askDelete(u)"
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

    <!-- Create / Edit User Modal -->
    <UModal v-model:open="showModal" :title="editingId ? 'ແກ້ໄຂພະນັກງານ & ສິດທິ' : 'ສ້າງບັນຊີພະນັກງານໃໝ່'">
      <template #body>
        <form class="space-y-3.5" novalidate @submit.prevent="saveUser">
          <div v-if="formError" role="alert" class="alert alert-error alert-soft text-xs py-2">
            <UIcon name="i-lucide-alert-circle" class="size-4 shrink-0" />
            <span>{{ formError }}</span>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ຊື່ພະນັກງານ *</label>
            <input v-model="form.name" type="text" placeholder="ເຊັ່ນ: ນາງ ມະນີ (ພະນັກງານຂາຍ)" class="input input-bordered input-sm h-10 w-full">
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ຊື່ຜູ້ໃຊ້ເຂົ້າລະບົບ (Username) *</label>
            <input
              v-model="form.username"
              type="text"
              placeholder="ເຊັ່ນ: manee"
              class="input input-bordered input-sm h-10 w-full"
              :disabled="editingId !== null"
            >
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">
              {{ editingId ? 'ລະຫັດຜ່ານໃໝ່ (ປ່ອຍວ່າງຖ້າບໍ່ປ່ຽນ)' : 'ລະຫັດຜ່ານ (Password) *' }}
            </label>
            <input v-model="form.password" type="password" placeholder="••••••" class="input input-bordered input-sm h-10 w-full">
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-highlighted block">ກຳນົດສິດທິ (Role) *</label>
            <select v-model="form.role" class="select select-bordered select-sm h-10 w-full">
              <option value="cashier">
                ພະນັກງານຂາຍ (Cashier) — ຂາຍ POS / ລູກຄ້າ / ປະຫວັດຂາຍ
              </option>
              <option value="stock">
                ພະນັກງານຄັງ (Stock) — ຄັງອາໄຫຼ່ / ຊື້ເຂົ້າ / ສະຕັອກ
              </option>
              <option value="admin">
                ເຈົ້າຂອງຮ້ານ (Admin) — ທຸກສິດທິ + ກຳໄລ + ພະນັກງານ
              </option>
            </select>
          </div>

          <label v-if="editingId" class="flex items-center gap-2 cursor-pointer text-xs text-highlighted pt-1">
            <input v-model="form.is_active" type="checkbox" class="checkbox checkbox-primary checkbox-xs">
            <span>ເປີດໃຊ້ງານບັນຊີນີ້</span>
          </label>

          <div class="flex justify-end gap-2 pt-2 border-t border-default">
            <button type="button" class="btn btn-sm btn-ghost" @click="showModal = false">
              ຍົກເລີກ
            </button>
            <button type="submit" class="btn btn-sm btn-primary" :disabled="saving">
              <span v-if="saving" class="loading loading-spinner loading-xs" />
              {{ editingId ? 'ບັນທຶກການແກ້ໄຂ' : 'ສ້າງບັນຊີພະນັກງານ' }}
            </button>
          </div>
        </form>
      </template>
    </UModal>

    <ConfirmDialog
      v-model:open="showDeleteConfirm"
      title="ຢືນຢັນການລຶບພະນັກງານ"
      :message="`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບບັນຊີພະນັກງານ &quot;${deleteTarget?.name || ''}&quot; (${deleteTarget?.username || ''})?`"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>
