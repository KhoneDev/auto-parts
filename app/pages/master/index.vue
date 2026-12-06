<script setup lang="ts">
import type { Brand, Category, Unit } from '~/types'

const { request } = useApi()
const toast = useToast()

const activeTab = ref<'categories' | 'units' | 'brands'>('categories')
const categories = ref<Category[]>([])
const units = ref<Unit[]>([])
const brands = ref<Brand[]>([])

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

const addCategory = async () => {
  try {
    await request('/categories', { method: 'POST', body: catForm })
    toast.add({ title: 'ເພີ່ມໝວດໝູ່ສຳເລັດ', color: 'success' })
    Object.assign(catForm, { name: '', description: '' })
    await loadAll()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດເພີ່ມໄດ້'
    toast.add({ title: msg, color: 'error' })
  }
}

const deleteCategory = (c: Category) => {
  askDelete(`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບໝວດໝູ່ "${c.name}"?`, async () => {
    await request(`/categories/${c.id}`, { method: 'DELETE' })
    toast.add({ title: 'ລຶບໝວດໝູ່ແລ້ວ', color: 'success' })
    await loadAll()
  })
}

const addUnit = async () => {
  try {
    await request('/units', { method: 'POST', body: unitForm })
    toast.add({ title: 'ເພີ່ມຫົວໜ່ວຍສຳເລັດ', color: 'success' })
    unitForm.name = ''
    await loadAll()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດເພີ່ມໄດ້'
    toast.add({ title: msg, color: 'error' })
  }
}

const deleteUnit = (u: Unit) => {
  askDelete(`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບຫົວໜ່ວຍ "${u.name}"?`, async () => {
    await request(`/units/${u.id}`, { method: 'DELETE' })
    toast.add({ title: 'ລຶບຫົວໜ່ວຍແລ້ວ', color: 'success' })
    await loadAll()
  })
}

const addBrand = async () => {
  try {
    await request('/brands', { method: 'POST', body: brandForm })
    toast.add({ title: 'ເພີ່ມຍີ່ຫໍ້ອາໄຫຼ່ສຳເລັດ', color: 'success' })
    Object.assign(brandForm, { name: '', country: '' })
    await loadAll()
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: string } })?.data?.error || 'ບໍ່ສາມາດເພີ່ມໄດ້'
    toast.add({ title: msg, color: 'error' })
  }
}

const deleteBrand = (b: Brand) => {
  askDelete(`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບຍີ່ຫໍ້ "${b.name}"?`, async () => {
    await request(`/brands/${b.id}`, { method: 'DELETE' })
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
          <h3 class="font-semibold">
            ເພີ່ມໝວດໝູ່ໃໝ່
          </h3>
        </template>
        <form class="space-y-3" @submit.prevent="addCategory">
          <UFormField label="ຊື່ໝວດໝູ່" required>
            <UInput v-model="catForm.name" placeholder="ເຊັ່ນ: ລະບົບແອ, ຕົວຖັງ & ໄຟໜ້າ" class="w-full" required />
          </UFormField>
          <UFormField label="ຄຳອະທິບາຍ">
            <UInput v-model="catForm.description" placeholder="ລາຍລະອຽດເພີ່ມເຕີມ..." class="w-full" />
          </UFormField>
          <UButton type="submit" block icon="i-lucide-plus" label="ບັນທຶກໝວດໝູ່" />
        </form>
      </UCard>

      <UCard class="lg:col-span-2">
        <div class="divide-y divide-default text-sm">
          <div v-for="c in categories" :key="c.id" class="py-3 flex items-center justify-between gap-3">
            <div>
              <p class="font-semibold text-highlighted">
                {{ c.name }}
              </p>
              <p class="text-xs text-muted">
                {{ c.description || '-' }}
              </p>
            </div>
            <UButton size="xs" color="error" variant="ghost" icon="i-lucide-trash-2" @click="deleteCategory(c)" />
          </div>
        </div>
      </UCard>
    </div>

    <!-- Units -->
    <div v-if="activeTab === 'units'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <UCard>
        <template #header>
          <h3 class="font-semibold">
            ເພີ່ມຫົວໜ່ວຍໃໝ່
          </h3>
        </template>
        <form class="space-y-3" @submit.prevent="addUnit">
          <UFormField label="ຊື່ຫົວໜ່ວຍ" required>
            <UInput v-model="unitForm.name" placeholder="ເຊັ່ນ: ອັນ, ຊຸດ, ຄູ່, ແກລອນ, ກ່ອງ, ລິດ" class="w-full" required />
          </UFormField>
          <UButton type="submit" block icon="i-lucide-plus" label="ບັນທຶກຫົວໜ່ວຍ" />
        </form>
      </UCard>

      <UCard class="lg:col-span-2">
        <div class="flex flex-wrap gap-2">
          <div
            v-for="u in units"
            :key="u.id"
            class="flex items-center gap-2 px-3 py-2 rounded-lg border border-default bg-elevated text-sm"
          >
            <span class="font-medium text-highlighted">{{ u.name }}</span>
            <UButton size="xs" color="error" variant="ghost" icon="i-lucide-x" @click="deleteUnit(u)" />
          </div>
        </div>
      </UCard>
    </div>

    <!-- Brands -->
    <div v-if="activeTab === 'brands'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <UCard>
        <template #header>
          <h3 class="font-semibold">
            ເພີ່ມຍີ່ຫໍ້ອາໄຫຼ່ໃໝ່
          </h3>
        </template>
        <form class="space-y-3" @submit.prevent="addBrand">
          <UFormField label="ຊື່ຍີ່ຫໍ້" required>
            <UInput v-model="brandForm.name" placeholder="ເຊັ່ນ: Bosch, NGK, Aisin" class="w-full" required />
          </UFormField>
          <UFormField label="ປະເທດ">
            <UInput v-model="brandForm.country" placeholder="Japan / Germany / Thailand" class="w-full" />
          </UFormField>
          <UButton type="submit" block icon="i-lucide-plus" label="ບັນທຶກຍີ່ຫໍ້" />
        </form>
      </UCard>

      <UCard class="lg:col-span-2">
        <div class="divide-y divide-default text-sm">
          <div v-for="b in brands" :key="b.id" class="py-3 flex items-center justify-between gap-3">
            <div>
              <p class="font-semibold text-highlighted">
                {{ b.name }}
              </p>
              <p class="text-xs text-muted">
                {{ b.country || '-' }}
              </p>
            </div>
            <UButton size="xs" color="error" variant="ghost" icon="i-lucide-trash-2" @click="deleteBrand(b)" />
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
