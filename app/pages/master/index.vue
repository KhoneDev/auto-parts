<script setup lang="ts">
import type { Brand, Category, Unit } from '~/types'

const { request } = useApi()
const toast = useToast()

const activeTab = ref<'categories' | 'units' | 'brands'>('categories')
const categories = ref<Category[]>([])
const units = ref<Unit[]>([])
const brands = ref<Brand[]>([])

const editingCatId = ref<number | null>(null)
const editingUnitId = ref<number | null>(null)
const editingBrandId = ref<number | null>(null)

const catForm = reactive({ name: '', description: '' })
const unitForm = reactive({ name: '' })
const brandForm = reactive({ name: '', country: '' })

const confirmState = reactive({
  open: false,
  message: '',
  loading: false,
  onConfirm: null as null | (() => Promise<void>)
})

const askDelete = (message: string, action: () => Promise<void>) => {
  confirmState.message = message
  confirmState.onConfirm = action
  confirmState.open = true
}

const runConfirmDelete = async () => {
  if (!confirmState.onConfirm) return
  confirmState.loading = true
  try {
    await confirmState.onConfirm()
    confirmState.open = false
  } finally {
    confirmState.loading = false
  }
}

const loadAll = async () => {
  const [cRes, uRes, bRes] = await Promise.all([
    request<{ data: Category[] }>('/categories'),
    request<{ data: Unit[] }>('/units'),
    request<{ data: Brand[] }>('/brands')
  ])
  categories.value = cRes.data || []
  units.value = uRes.data || []
  brands.value = bRes.data || []
}

// Categories
const startEditCategory = (c: Category) => {
  editingCatId.value = c.id
  catForm.name = c.name
  catForm.description = c.description || ''
}

const cancelEditCategory = () => {
  editingCatId.value = null
  Object.assign(catForm, { name: '', description: '' })
}

const saveCategory = async () => {
  try {
    if (editingCatId.value) {
      await request(`/categories/${editingCatId.value}`, { method: 'PUT', body: catForm })
      toast.add({ title: 'ແກ້ໄຂໝວດໝູ່ສຳເລັດ', color: 'success' })
    } else {
      await request('/categories', { method: 'POST', body: catForm })
      toast.add({ title: 'ເພີ່ມໝວດໝູ່ສຳເລັດ', color: 'success' })
    }
    cancelEditCategory()
    await loadAll()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໄດ້'
    toast.add({ title: msg, color: 'error' })
  }
}

const deleteCategory = (c: Category) => {
  askDelete(`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບໝວດໝູ່ "${c.name}"?`, async () => {
    await request(`/categories/${c.id}`, { method: 'DELETE' })
    if (editingCatId.value === c.id) cancelEditCategory()
    toast.add({ title: 'ລຶບໝວດໝູ່ແລ້ວ', color: 'success' })
    await loadAll()
  })
}

// Units
const startEditUnit = (u: Unit) => {
  editingUnitId.value = u.id
  unitForm.name = u.name
}

const cancelEditUnit = () => {
  editingUnitId.value = null
  unitForm.name = ''
}

const saveUnit = async () => {
  try {
    if (editingUnitId.value) {
      await request(`/units/${editingUnitId.value}`, { method: 'PUT', body: unitForm })
      toast.add({ title: 'ແກ້ໄຂຫົວໜ່ວຍສຳເລັດ', color: 'success' })
    } else {
      await request('/units', { method: 'POST', body: unitForm })
      toast.add({ title: 'ເພີ່ມຫົວໜ່ວຍສຳເລັດ', color: 'success' })
    }
    cancelEditUnit()
    await loadAll()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໄດ້'
    toast.add({ title: msg, color: 'error' })
  }
}

const deleteUnit = (u: Unit) => {
  askDelete(`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບຫົວໜ່ວຍ "${u.name}"?`, async () => {
    await request(`/units/${u.id}`, { method: 'DELETE' })
    if (editingUnitId.value === u.id) cancelEditUnit()
    toast.add({ title: 'ລຶບຫົວໜ່ວຍແລ້ວ', color: 'success' })
    await loadAll()
  })
}

// Brands
const startEditBrand = (b: Brand) => {
  editingBrandId.value = b.id
  brandForm.name = b.name
  brandForm.country = b.country || ''
}

const cancelEditBrand = () => {
  editingBrandId.value = null
  Object.assign(brandForm, { name: '', country: '' })
}

const saveBrand = async () => {
  try {
    if (editingBrandId.value) {
      await request(`/brands/${editingBrandId.value}`, { method: 'PUT', body: brandForm })
      toast.add({ title: 'ແກ້ໄຂຍີ່ຫໍ້ອາໄຫຼ່ສຳເລັດ', color: 'success' })
    } else {
      await request('/brands', { method: 'POST', body: brandForm })
      toast.add({ title: 'ເພີ່ມຍີ່ຫໍ້ອາໄຫຼ່ສຳເລັດ', color: 'success' })
    }
    cancelEditBrand()
    await loadAll()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດບັນທຶກໄດ້'
    toast.add({ title: msg, color: 'error' })
  }
}

const deleteBrand = (b: Brand) => {
  askDelete(`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບຍີ່ຫໍ້ "${b.name}"?`, async () => {
    await request(`/brands/${b.id}`, { method: 'DELETE' })
    if (editingBrandId.value === b.id) cancelEditBrand()
    toast.add({ title: 'ລຶບຍີ່ຫໍ້ແລ້ວ', color: 'success' })
    await loadAll()
  })
}

onMounted(loadAll)
</script>

<template>
  <div class="space-y-4">
    <div>
      <h2 class="text-lg font-bold text-highlighted">
        ຈັດການໝວດໝູ່, ຫົວໜ່ວຍ & ຍີ່ຫໍ້ອາໄຫຼ່
      </h2>
      <p class="text-xs text-muted">
        ຂໍ້ມູນພື້ນຖານທີ່ໃຊ້ໃນໜ້າເພີ່ມອາໄຫຼ່ ແລະ ຄົ້ນຫາສິນຄ້າ
      </p>
    </div>

    <div class="flex flex-wrap gap-2">
      <UButton
        :color="activeTab === 'categories' ? 'primary' : 'neutral'"
        :variant="activeTab === 'categories' ? 'solid' : 'soft'"
        icon="i-lucide-tags"
        :label="`ໝວດໝູ່ (${categories.length})`"
        @click="activeTab = 'categories'"
      />
      <UButton
        :color="activeTab === 'units' ? 'primary' : 'neutral'"
        :variant="activeTab === 'units' ? 'solid' : 'soft'"
        icon="i-lucide-ruler"
        :label="`ຫົວໜ່ວຍ (${units.length})`"
        @click="activeTab = 'units'"
      />
      <UButton
        :color="activeTab === 'brands' ? 'primary' : 'neutral'"
        :variant="activeTab === 'brands' ? 'solid' : 'soft'"
        icon="i-lucide-award"
        :label="`ຍີ່ຫໍ້ອາໄຫຼ່ (${brands.length})`"
        @click="activeTab = 'brands'"
      />
    </div>

    <!-- Categories -->
    <div v-if="activeTab === 'categories'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <UCard>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="font-semibold">
              {{ editingCatId ? 'ແກ້ໄຂໝວດໝູ່' : 'ເພີ່ມໝວດໝູ່ໃໝ່' }}
            </h3>
            <UButton
              v-if="editingCatId"
              size="xs"
              color="neutral"
              variant="ghost"
              label="ຍົກເລີກ"
              @click="cancelEditCategory"
            />
          </div>
        </template>
        <form class="space-y-3" @submit.prevent="saveCategory">
          <UFormField label="ຊື່ໝວດໝູ່" required>
            <UInput v-model="catForm.name" placeholder="ເຊັ່ນ: ລະບົບແອ, ຕົວຖັງ & ໄຟໜ້າ" class="w-full" required />
          </UFormField>
          <UFormField label="ຄຳອະທິບາຍ">
            <UInput v-model="catForm.description" placeholder="ລາຍລະອຽດເພີ່ມເຕີມ..." class="w-full" />
          </UFormField>
          <UButton
            type="submit"
            block
            :icon="editingCatId ? 'i-lucide-check' : 'i-lucide-plus'"
            :label="editingCatId ? 'ບັນທຶກການແກ້ໄຂ' : 'ບັນທຶກໝວດໝູ່'"
          />
        </form>
      </UCard>

      <UCard class="lg:col-span-2">
        <div class="divide-y divide-default text-sm">
          <div
            v-for="c in categories"
            :key="c.id"
            class="py-3 flex items-center justify-between gap-3"
            :class="editingCatId === c.id ? 'bg-primary/5 -mx-3 px-3 rounded-lg' : ''"
          >
            <div>
              <p class="font-semibold text-highlighted">
                {{ c.name }}
              </p>
              <p class="text-xs text-muted">
                {{ c.description || '-' }}
              </p>
            </div>
            <div class="flex items-center gap-1">
              <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-pencil" @click="startEditCategory(c)" />
              <UButton size="xs" color="error" variant="ghost" icon="i-lucide-trash-2" @click="deleteCategory(c)" />
            </div>
          </div>
        </div>
      </UCard>
    </div>

    <!-- Units -->
    <div v-if="activeTab === 'units'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <UCard>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="font-semibold">
              {{ editingUnitId ? 'ແກ້ໄຂຫົວໜ່ວຍ' : 'ເພີ່ມຫົວໜ່ວຍໃໝ່' }}
            </h3>
            <UButton
              v-if="editingUnitId"
              size="xs"
              color="neutral"
              variant="ghost"
              label="ຍົກເລີກ"
              @click="cancelEditUnit"
            />
          </div>
        </template>
        <form class="space-y-3" @submit.prevent="saveUnit">
          <UFormField label="ຊື່ຫົວໜ່ວຍ" required>
            <UInput v-model="unitForm.name" placeholder="ເຊັ່ນ: ອັນ, ຊຸດ, ຄູ່, ແກລອນ, ກ່ອງ, ລິດ" class="w-full" required />
          </UFormField>
          <UButton
            type="submit"
            block
            :icon="editingUnitId ? 'i-lucide-check' : 'i-lucide-plus'"
            :label="editingUnitId ? 'ບັນທຶກການແກ້ໄຂ' : 'ບັນທຶກຫົວໜ່ວຍ'"
          />
        </form>
      </UCard>

      <UCard class="lg:col-span-2">
        <div class="flex flex-wrap gap-2">
          <div
            v-for="u in units"
            :key="u.id"
            class="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm"
            :class="editingUnitId === u.id ? 'border-primary bg-primary/10' : 'border-default bg-elevated'"
          >
            <span class="font-medium text-highlighted mr-1">{{ u.name }}</span>
            <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-pencil" @click="startEditUnit(u)" />
            <UButton size="xs" color="error" variant="ghost" icon="i-lucide-x" @click="deleteUnit(u)" />
          </div>
        </div>
      </UCard>
    </div>

    <!-- Brands -->
    <div v-if="activeTab === 'brands'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <UCard>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="font-semibold">
              {{ editingBrandId ? 'ແກ້ໄຂຍີ່ຫໍ້ອາໄຫຼ່' : 'ເພີ່ມຍີ່ຫໍ້ອາໄຫຼ່ໃໝ່' }}
            </h3>
            <UButton
              v-if="editingBrandId"
              size="xs"
              color="neutral"
              variant="ghost"
              label="ຍົກເລີກ"
              @click="cancelEditBrand"
            />
          </div>
        </template>
        <form class="space-y-3" @submit.prevent="saveBrand">
          <UFormField label="ຊື່ຍີ່ຫໍ້" required>
            <UInput v-model="brandForm.name" placeholder="ເຊັ່ນ: Bosch, NGK, Aisin" class="w-full" required />
          </UFormField>
          <UFormField label="ປະເທດ">
            <UInput v-model="brandForm.country" placeholder="Japan / Germany / Thailand" class="w-full" />
          </UFormField>
          <UButton
            type="submit"
            block
            :icon="editingBrandId ? 'i-lucide-check' : 'i-lucide-plus'"
            :label="editingBrandId ? 'ບັນທຶກການແກ້ໄຂ' : 'ບັນທຶກຍີ່ຫໍ້'"
          />
        </form>
      </UCard>

      <UCard class="lg:col-span-2">
        <div class="divide-y divide-default text-sm">
          <div
            v-for="b in brands"
            :key="b.id"
            class="py-3 flex items-center justify-between gap-3"
            :class="editingBrandId === b.id ? 'bg-primary/5 -mx-3 px-3 rounded-lg' : ''"
          >
            <div>
              <p class="font-semibold text-highlighted">
                {{ b.name }}
              </p>
              <p class="text-xs text-muted">
                {{ b.country || '-' }}
              </p>
            </div>
            <div class="flex items-center gap-1">
              <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-pencil" @click="startEditBrand(b)" />
              <UButton size="xs" color="error" variant="ghost" icon="i-lucide-trash-2" @click="deleteBrand(b)" />
            </div>
          </div>
        </div>
      </UCard>
    </div>

    <ConfirmDialog
      v-model:open="confirmState.open"
      :message="confirmState.message"
      :loading="confirmState.loading"
      @confirm="runConfirmDelete"
    />
  </div>
</template>
