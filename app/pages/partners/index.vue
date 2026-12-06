<script setup lang="ts">
import type { Customer, Supplier, Vehicle } from '~/types'

const { request } = useApi()
const { formatLAK } = useCurrency()
const toast = useToast()

const activeTab = ref<'customers' | 'suppliers' | 'vehicles'>('customers')
const customers = ref<Customer[]>([])
const suppliers = ref<Supplier[]>([])
const vehicles = ref<Vehicle[]>([])

const custForm = reactive({ name: '', phone: '', address: '', type: 'retail', credit_limit: 0 })
const supForm = reactive({ name: '', contact_name: '', phone: '', address: '' })
const vehForm = reactive({ make: '', model: '', year_from: 2015, year_to: 2024, engine: '' })

const loadAll = async () => {
  const [cRes, sRes, vRes] = await Promise.all([
    request<{ data: Customer[] }>('/customers'),
    request<{ data: Supplier[] }>('/suppliers'),
    request<{ data: Vehicle[] }>('/vehicles')
  ])
  customers.value = cRes.data || []
  suppliers.value = sRes.data || []
  vehicles.value = vRes.data || []
}

const addCustomer = async () => {
  await request('/customers', { method: 'POST', body: custForm })
  toast.add({ title: 'ເພີ່ມລູກຄ້າສຳເລັດ', color: 'success' })
  Object.assign(custForm, { name: '', phone: '', address: '', type: 'retail', credit_limit: 0 })
  await loadAll()
}

const addSupplier = async () => {
  await request('/suppliers', { method: 'POST', body: supForm })
  toast.add({ title: 'ເພີ່ມຜູ້ສະໜອງສຳເລັດ', color: 'success' })
  Object.assign(supForm, { name: '', contact_name: '', phone: '', address: '' })
  await loadAll()
}

const addVehicle = async () => {
  await request('/vehicles', { method: 'POST', body: vehForm })
  toast.add({ title: 'ເພີ່ມລຸ້ນລົດສຳເລັດ', color: 'success' })
  Object.assign(vehForm, { make: '', model: '', year_from: 2015, year_to: 2024, engine: '' })
  await loadAll()
}

onMounted(loadAll)
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap gap-2">
      <UButton
        :color="activeTab === 'customers' ? 'primary' : 'neutral'"
        :variant="activeTab === 'customers' ? 'solid' : 'soft'"
        label="ລູກຄ້າ & ອູ່ສ້ອມ"
        @click="activeTab = 'customers'"
      />
      <UButton
        :color="activeTab === 'suppliers' ? 'primary' : 'neutral'"
        :variant="activeTab === 'suppliers' ? 'solid' : 'soft'"
        label="ຜູ້ສະໜອງ / ຮ້ານຂາຍສົ່ງ"
        @click="activeTab = 'suppliers'"
      />
      <UButton
        :color="activeTab === 'vehicles' ? 'primary' : 'neutral'"
        :variant="activeTab === 'vehicles' ? 'solid' : 'soft'"
        label="ຖານຂໍ້ມູນລຸ້ນລົດ"
        @click="activeTab = 'vehicles'"
      />
    </div>

    <!-- Customers -->
    <div v-if="activeTab === 'customers'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <UCard>
        <template #header>
          <h3 class="font-semibold">
            ເພີ່ມລູກຄ້າ / ອູ່ສ້ອມ
          </h3>
        </template>
        <form class="space-y-3" @submit.prevent="addCustomer">
          <UFormField label="ຊື່ລູກຄ້າ / ຊື່ອູ່" required>
            <UInput v-model="custForm.name" class="w-full" required />
          </UFormField>
          <UFormField label="ປະເພດ">
            <select v-model="custForm.type" class="w-full h-9 rounded-md border border-default bg-default px-3 text-sm">
              <option value="retail">
                ລູກຄ້າທົ່ວໄປ (ລາຄາປີກ)
              </option>
              <option value="garage">
                ອູ່ສ້ອມແປງ (ລາຄາສົ່ງ/ອູ່)
              </option>
            </select>
          </UFormField>
          <UFormField label="ເບີໂທ">
            <UInput v-model="custForm.phone" class="w-full" />
          </UFormField>
          <UFormField label="ວົງເງິນຕິດໜີ້ (LAK)">
            <UInput v-model.number="custForm.credit_limit" type="number" min="0" class="w-full" />
          </UFormField>
          <UButton type="submit" block label="ບັນທຶກລູກຄ້າ" />
        </form>
      </UCard>

      <UCard class="lg:col-span-2">
        <div class="divide-y divide-default text-sm">
          <div v-for="c in customers" :key="c.id" class="py-3 flex items-center justify-between">
            <div>
              <p class="font-semibold text-highlighted">
                {{ c.name }}
                <UBadge size="xs" :color="c.type === 'garage' ? 'warning' : 'neutral'" variant="subtle" class="ml-1">
                  {{ c.type === 'garage' ? 'ອູ່ສ້ອມ' : 'ທົ່ວໄປ' }}
                </UBadge>
              </p>
              <p class="text-xs text-muted">
                {{ c.phone || '-' }} • {{ c.address || '-' }}
              </p>
            </div>
            <div class="text-right">
              <p class="text-xs text-muted">
                ຍອດຄ້າງຊຳລະ
              </p>
              <p class="font-semibold" :class="c.credit_balance > 0 ? 'text-error' : 'text-muted'">
                {{ formatLAK(c.credit_balance) }}
              </p>
            </div>
          </div>
        </div>
      </UCard>
    </div>

    <!-- Suppliers -->
    <div v-if="activeTab === 'suppliers'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <UCard>
        <template #header>
          <h3 class="font-semibold">
            ເພີ່ມຜູ້ສະໜອງ
          </h3>
        </template>
        <form class="space-y-3" @submit.prevent="addSupplier">
          <UFormField label="ຊື່ຮ້ານ / ບໍລິສັດ" required>
            <UInput v-model="supForm.name" class="w-full" required />
          </UFormField>
          <UFormField label="ຜູ້ຕິດຕໍ່">
            <UInput v-model="supForm.contact_name" class="w-full" />
          </UFormField>
          <UFormField label="ເບີໂທ">
            <UInput v-model="supForm.phone" class="w-full" />
          </UFormField>
          <UFormField label="ທີ່ຢູ່">
            <UInput v-model="supForm.address" class="w-full" />
          </UFormField>
          <UButton type="submit" block label="ບັນທຶກຜູ້ສະໜອງ" />
        </form>
      </UCard>

      <UCard class="lg:col-span-2">
        <div class="divide-y divide-default text-sm">
          <div v-for="s in suppliers" :key="s.id" class="py-3">
            <p class="font-semibold text-highlighted">
              {{ s.name }}
            </p>
            <p class="text-xs text-muted">
              ຜູ້ຕິດຕໍ່: {{ s.contact_name || '-' }} • {{ s.phone || '-' }} • {{ s.address || '-' }}
            </p>
          </div>
        </div>
      </UCard>
    </div>

    <!-- Vehicles -->
    <div v-if="activeTab === 'vehicles'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <UCard>
        <template #header>
          <h3 class="font-semibold">
            ເພີ່ມລຸ້ນລົດ
          </h3>
        </template>
        <form class="space-y-3" @submit.prevent="addVehicle">
          <UFormField label="ຍີ່ຫໍ້ລົດ (Make)" required>
            <UInput v-model="vehForm.make" placeholder="Toyota" class="w-full" required />
          </UFormField>
          <UFormField label="ລຸ້ນລົດ (Model)" required>
            <UInput v-model="vehForm.model" placeholder="Hilux Revo" class="w-full" required />
          </UFormField>
          <div class="grid grid-cols-2 gap-2">
            <UFormField label="ປີເລີ່ມ">
              <UInput v-model.number="vehForm.year_from" type="number" class="w-full" />
            </UFormField>
            <UFormField label="ປີສິ້ນສຸດ">
              <UInput v-model.number="vehForm.year_to" type="number" class="w-full" />
            </UFormField>
          </div>
          <UFormField label="ຂະໜາດເຄື່ອງຈັກ">
            <UInput v-model="vehForm.engine" placeholder="2.4L Diesel" class="w-full" />
          </UFormField>
          <UButton type="submit" block label="ບັນທຶກລຸ້ນລົດ" />
        </form>
      </UCard>

      <UCard class="lg:col-span-2">
        <div class="divide-y divide-default text-sm">
          <div v-for="v in vehicles" :key="v.id" class="py-3 flex justify-between">
            <div>
              <p class="font-semibold text-highlighted">
                {{ v.make }} {{ v.model }}
              </p>
              <p class="text-xs text-muted">
                ເຄື່ອງຈັກ: {{ v.engine || '-' }}
              </p>
            </div>
            <UBadge color="neutral" variant="subtle">
              {{ v.year_from }} - {{ v.year_to }}
            </UBadge>
          </div>
        </div>
      </UCard>
    </div>
  </div>
</template>
