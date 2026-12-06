<script setup lang="ts">
definePageMeta({
  layout: 'auth'
})

const { login } = useAuth()
const config = useRuntimeConfig()
const toast = useToast()

const form = reactive({
  username: 'admin',
  password: ''
})
const showPassword = ref(false)
const loading = ref(false)
const apiOnline = ref<boolean | null>(null)

const demoAccounts = [
  { label: 'ເຈົ້າຂອງຮ້ານ', username: 'admin', password: 'admin123' },
  { label: 'ພະນັກງານຂາຍ', username: 'cashier', password: 'cashier123' },
  { label: 'ພະນັກງານຄັງ', username: 'stock', password: 'stock123' }
]

const fillDemo = (acc: { username: string, password: string }) => {
  form.username = acc.username
  form.password = acc.password
}

const checkApiHealth = async () => {
  try {
    const base = String(config.public.apiBase).replace(/\/api\/v1\/?$/, '')
    await $fetch(`${base}/health`, { timeout: 2500 })
    apiOnline.value = true
  } catch {
    apiOnline.value = false
  }
}

const onSubmit = async () => {
  loading.value = true
  try {
    await login(form.username, form.password)
    toast.add({ title: 'ເຂົ້າສູ່ລະບົບສຳເລັດ', color: 'success' })
    await navigateTo('/')
  } catch (err: unknown) {
    const e = err as { data?: { error?: string }, statusCode?: number }
    const msg = e?.data?.error
      || (e?.statusCode ? 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ' : 'ບໍ່ສາມາດເຊື່ອມຕໍ່ Backend API (:4000) ໄດ້')
    toast.add({ title: msg, color: 'error' })
  } finally {
    loading.value = false
  }
}

onMounted(checkApiHealth)
</script>

<template>
  <div class="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-default">
    <!-- Left Editorial Visual Panel -->
    <div class="hidden lg:flex lg:col-span-6 xl:col-span-7 bg-[#0f172a] text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
      <!-- Top Brand -->
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <AppLogo class="h-10 w-auto rounded-md object-contain" />
          <span class="font-bold text-base tracking-wide">AUTO PARTS CENTER</span>
        </div>
        <span class="text-xs text-slate-400">Vientiane, Laos</span>
      </div>

      <!-- Center Visual Showcase with Real Product Photos -->
      <div class="my-auto py-8 max-w-lg space-y-8">
        <div class="space-y-3">
          <p class="text-xs font-semibold uppercase tracking-widest text-blue-400">
            Inventory & Point of Sale
          </p>
          <h2 class="text-3xl xl:text-4xl font-bold leading-snug text-white">
            ຈັດການຄັງອາໄຫຼ່, ຊື້ເຂົ້າຮ້ານ ແລະ ຂາຍໜ້າຮ້ານໃນບ່ອນດຽວ
          </h2>
          <p class="text-sm text-slate-400 leading-relaxed">
            ຄົ້ນຫາອາໄຫຼ່ຕາມລະຫັດ OEM, ລຸ້ນລົດ ແລະ ຕຳແໜ່ງຊັ້ນວາງ — ຕັດສະຕັອກອັດຕະໂນມັດພ້ອມສະຫຼຸບຍອດຂາຍລາຍວັນ, ເດືອນ ແລະ ປີ.
          </p>
        </div>

        <!-- Clean 3-Photo Strip -->
        <div class="grid grid-cols-3 gap-3">
          <div class="rounded-lg overflow-hidden border border-white/10 bg-white/5">
            <img src="/images/parts/brake-pads.jpg" alt="Brake Pads" class="w-full h-28 object-cover">
            <div class="px-2.5 py-2">
              <p class="text-xs font-medium text-white truncate">
                ລະບົບເບຣກ
              </p>
              <p class="text-[11px] text-slate-400">
                OEM / Bendix / TRW
              </p>
            </div>
          </div>

          <div class="rounded-lg overflow-hidden border border-white/10 bg-white/5">
            <img src="/images/parts/oil-filter.jpg" alt="Oil Filter" class="w-full h-28 object-cover">
            <div class="px-2.5 py-2">
              <p class="text-xs font-medium text-white truncate">
                ໄສ້ກອງ & ເຄື່ອງຈັກ
              </p>
              <p class="text-[11px] text-slate-400">
                Denso / Genuine
              </p>
            </div>
          </div>

          <div class="rounded-lg overflow-hidden border border-white/10 bg-white/5">
            <img src="/images/parts/shock-absorber.jpg" alt="Shock Absorber" class="w-full h-28 object-cover">
            <div class="px-2.5 py-2">
              <p class="text-xs font-medium text-white truncate">
                ຊ່ວງລ່າງ & ໂຊ໊ກ
              </p>
              <p class="text-[11px] text-slate-400">
                KYB / Tokico / 555
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Meta -->
      <div class="flex items-center justify-between text-xs text-slate-500 border-t border-white/10 pt-5">
        <span>ລະບົບບໍລິຫານຮ້ານຂາຍອາໄຫຼ່ລົດ</span>
        <span>© {{ new Date().getFullYear() }}</span>
      </div>
    </div>

    <!-- Right Clean Login Form -->
    <div class="lg:col-span-6 xl:col-span-5 flex flex-col justify-between bg-default p-6 sm:p-12">
      <!-- Top Status Row -->
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2 lg:hidden">
          <AppLogo class="h-8 w-auto rounded-md object-contain" />
          <span class="font-bold text-sm text-highlighted">AUTO PARTS CENTER</span>
        </div>

        <div class="ml-auto flex items-center gap-2 text-xs text-muted">
          <span
            class="size-2 rounded-full"
            :class="apiOnline === true ? 'bg-emerald-500' : apiOnline === false ? 'bg-rose-500' : 'bg-amber-400'"
          />
          <span>{{ apiOnline === true ? 'ເຊື່ອມຕໍ່ເຊີເວີແລ້ວ' : apiOnline === false ? 'ເຊີເວີປິດຢູ່ (:4000)' : 'ກຳລັງກວດສອບ...' }}</span>
        </div>
      </div>

      <!-- Form Container -->
      <div class="w-full max-w-sm mx-auto my-auto py-10 space-y-7">
        <div class="space-y-1.5">
          <h1 class="text-2xl font-bold text-highlighted tracking-tight">
            ເຂົ້າສູ່ລະບົບ
          </h1>
          <p class="text-sm text-muted">
            ປ້ອນຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານພະນັກງານເພື່ອເລີ່ມໃຊ້ງານ
          </p>
        </div>

        <form class="space-y-4" @submit.prevent="onSubmit">
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-highlighted block">ຊື່ຜູ້ໃຊ້ (Username)</label>
            <input
              v-model="form.username"
              type="text"
              autocomplete="username"
              placeholder="admin"
              class="input input-bordered w-full h-11 text-sm"
              required
            >
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-highlighted block">ລະຫັດຜ່ານ (Password)</label>
            <div class="relative">
              <input
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="ປ້ອນລະຫັດຜ່ານ"
                class="input input-bordered w-full h-11 text-sm pr-11"
                required
              >
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-highlighted cursor-pointer"
                @click="showPassword = !showPassword"
              >
                <UIcon :name="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            class="btn btn-primary w-full h-11 text-sm font-semibold mt-2"
            :disabled="loading"
          >
            <span v-if="loading" class="loading loading-spinner loading-xs" />
            ເຂົ້າສູ່ລະບົບ
          </button>
        </form>

        <!-- Quick Role Select -->
        <div class="pt-5 border-t border-default space-y-2.5">
          <p class="text-xs text-muted">
            ເລືອກບັນຊີທົດສອບດ່ວນ:
          </p>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="acc in demoAccounts"
              :key="acc.username"
              type="button"
              class="btn btn-xs btn-outline h-8 font-normal"
              @click="fillDemo(acc)"
            >
              {{ acc.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <p class="text-xs text-muted text-center lg:text-left">
        ມີບັນຫາການເຂົ້າລະບົບ? ຕິດຕໍ່ຜູ້ດູແລຮ້ານ
      </p>
    </div>
  </div>
</template>
