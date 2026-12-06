<script setup lang="ts">
definePageMeta({
  layout: 'auth'
})

const { login } = useAuth()
const toast = useToast()

const form = reactive({
  username: 'admin',
  password: ''
})
const showPassword = ref(false)
const loading = ref(false)
const apiOnline = ref<boolean | null>(null)
const dbName = ref<string>('')

const demoAccounts = [
  { label: 'ເຈົ້າຂອງຮ້ານ', role: 'Admin', icon: 'i-lucide-shield-check', username: 'admin', password: 'admin123' },
  { label: 'ພະນັກງານຂາຍ', role: 'POS', icon: 'i-lucide-shopping-cart', username: 'cashier', password: 'cashier123' },
  { label: 'ພະນັກງານຄັງ', role: 'Stock', icon: 'i-lucide-package', username: 'stock', password: 'stock123' }
]

const fillDemo = (acc: { username: string, password: string }) => {
  form.username = acc.username
  form.password = acc.password
}

const checkApiHealth = async () => {
  try {
    const res = await $fetch<{ status: string, database?: string }>('/api/health', { timeout: 3000 })
    apiOnline.value = true
    dbName.value = res?.database || ''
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
      || (e?.statusCode ? 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ' : 'ບໍ່ສາມາດເຊື່ອມຕໍ່ເຊີເວີໄດ້')
    toast.add({ title: msg, color: 'error' })
  } finally {
    loading.value = false
  }
}

onMounted(checkApiHealth)
</script>

<template>
  <div class="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
    <!-- Subtle Architectural Grid Background -->
    <div
      class="pointer-events-none absolute inset-0 opacity-[0.45]"
      style="background-image: radial-gradient(#cbd5e1 1px, transparent 1px); background-size: 24px 24px;"
    />

    <!-- Centered Floating Split Card -->
    <div class="relative w-full max-w-4xl bg-white rounded-2xl shadow-xl shadow-slate-900/10 border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      <!-- Left Showcase Panel -->
      <div class="hidden lg:flex lg:col-span-5 bg-slate-900 text-white p-8 flex-col justify-between relative overflow-hidden">
        <!-- Soft Ambient Accent -->
        <div class="pointer-events-none absolute -top-24 -left-24 size-64 rounded-full bg-blue-600/20 blur-3xl" />
        <div class="pointer-events-none absolute -bottom-24 -right-24 size-64 rounded-full bg-sky-500/15 blur-3xl" />

        <!-- Top Brand -->
        <div class="relative flex items-center gap-3">
          <AppLogo class="h-10 w-10 rounded-lg object-contain bg-white/10 p-1" />
          <div>
            <p class="font-bold text-sm tracking-wide text-white">
              AUTO PARTS PRO
            </p>
            <p class="text-[11px] text-slate-400">
              Vientiane, Laos
            </p>
          </div>
        </div>

        <!-- Center Content -->
        <div class="relative space-y-5 my-6">
          <div class="space-y-2">
            <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-300 bg-blue-500/15 border border-blue-400/20 px-2.5 py-1 rounded-full">
              <UIcon name="i-lucide-wrench" class="size-3" />
              Inventory & POS
            </span>
            <h2 class="text-2xl font-bold leading-snug text-white">
              ລະບົບຄຸ້ມຄອງຮ້ານຂາຍອາໄຫຼ່ລົດຄົບວົງຈອນ
            </h2>
            <p class="text-xs text-slate-300/90 leading-relaxed">
              ຂາຍໜ້າຮ້ານໄວ, ແຍກບິນກີບ-ບາດ, ຕັດສະຕັອກອັດຕະໂນມັດ ແລະ ສະຫຼຸບກຳໄລແບບ Real-time.
            </p>
          </div>

          <!-- Compact Visual Strip -->
          <div class="grid grid-cols-3 gap-2">
            <div class="rounded-lg overflow-hidden border border-white/10 bg-white/5 aspect-square">
              <img src="/images/parts/brake-pads.jpg" alt="Brake Pads" class="w-full h-full object-cover">
            </div>
            <div class="rounded-lg overflow-hidden border border-white/10 bg-white/5 aspect-square">
              <img src="/images/parts/oil-filter.jpg" alt="Oil Filter" class="w-full h-full object-cover">
            </div>
            <div class="rounded-lg overflow-hidden border border-white/10 bg-white/5 aspect-square">
              <img src="/images/parts/shock-absorber.jpg" alt="Shock Absorber" class="w-full h-full object-cover">
            </div>
          </div>

          <!-- Feature Chips -->
          <div class="flex flex-wrap gap-1.5 pt-1">
            <span class="text-[11px] text-slate-300 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">
              POS ກີບ / ບາດ
            </span>
            <span class="text-[11px] text-slate-300 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">
              ຄົ້ນຫາຕາມລຸ້ນລົດ
            </span>
            <span class="text-[11px] text-slate-300 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">
              ລາຍງານກຳໄລ
            </span>
          </div>
        </div>

        <!-- Bottom Copyright -->
        <p class="relative text-[11px] text-slate-500 border-t border-white/10 pt-4">
          © {{ new Date().getFullYear() }} Auto Parts Center · All-in-One POS
        </p>
      </div>

      <!-- Right Login Form Panel -->
      <div class="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between bg-white">
        <!-- Top Bar: Mobile Brand + Live Status Pill -->
        <div class="flex items-center justify-between gap-2 mb-6">
          <div class="flex items-center gap-2 lg:hidden">
            <AppLogo class="h-8 w-8 rounded-md object-contain" />
            <span class="font-bold text-sm text-slate-900">AUTO PARTS PRO</span>
          </div>

          <div
            class="ml-auto inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-medium border"
            :class="apiOnline === true
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : apiOnline === false
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-slate-50 text-slate-500 border-slate-200'"
          >
            <span
              class="size-1.5 rounded-full"
              :class="apiOnline === true ? 'bg-emerald-500' : apiOnline === false ? 'bg-rose-500' : 'bg-amber-400 animate-pulse'"
            />
            <span>
              {{ apiOnline === true ? (dbName === 'supabase' ? 'ເຊື່ອມຕໍ່ Cloud ແລ້ວ' : 'ລະບົບພ້ອມໃຊ້ງານ') : apiOnline === false ? 'ເຊີເວີຂັດຂ້ອງ' : 'ກຳລັງກວດສອບ...' }}
            </span>
          </div>
        </div>

        <!-- Main Form -->
        <div class="w-full max-w-sm mx-auto space-y-6 my-auto">
          <div class="space-y-1">
            <h1 class="text-2xl font-bold text-slate-900 tracking-tight">
              ຍິນດີຕ້ອນຮັບກັບຄືນ
            </h1>
            <p class="text-sm text-slate-500">
              ເຂົ້າສູ່ລະບົບດ້ວຍບັນຊີພະນັກງານເພື່ອເລີ່ມວຽກ
            </p>
          </div>

          <form class="space-y-4" @submit.prevent="onSubmit">
            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-slate-700 block">
                ຊື່ຜູ້ໃຊ້ (Username)
              </label>
              <div class="relative">
                <UIcon name="i-lucide-user" class="size-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  v-model="form.username"
                  type="text"
                  autocomplete="username"
                  placeholder="ປ້ອນຊື່ຜູ້ໃຊ້"
                  class="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none transition"
                  required
                >
              </div>
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-slate-700 block">
                ລະຫັດຜ່ານ (Password)
              </label>
              <div class="relative">
                <UIcon name="i-lucide-lock" class="size-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="ປ້ອນລະຫັດຜ່ານ"
                  class="w-full h-11 pl-10 pr-11 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none transition"
                  required
                >
                <button
                  type="button"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                  @click="showPassword = !showPassword"
                >
                  <UIcon :name="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
                </button>
              </div>
            </div>

            <button
              type="submit"
              class="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-sm font-semibold shadow-sm shadow-blue-600/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60 mt-2"
              :disabled="loading"
            >
              <span v-if="loading" class="loading loading-spinner loading-xs" />
              <span>{{ loading ? 'ກຳລັງເຂົ້າສູ່ລະບົບ...' : 'ເຂົ້າສູ່ລະບົບ' }}</span>
              <UIcon v-if="!loading" name="i-lucide-arrow-right" class="size-4" />
            </button>
          </form>

          <!-- Quick Demo Account Selector -->
          <div class="pt-5 border-t border-slate-100 space-y-2.5">
            <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              ເລືອກບັນຊີທົດສອບດ່ວນ
            </p>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="acc in demoAccounts"
                :key="acc.username"
                type="button"
                class="flex flex-col items-center gap-1 py-2 px-2 rounded-xl border text-center transition cursor-pointer"
                :class="form.username === acc.username
                  ? 'border-blue-600 bg-blue-50/70 text-blue-700'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'"
                @click="fillDemo(acc)"
              >
                <UIcon :name="acc.icon" class="size-4" />
                <span class="text-[11px] font-semibold leading-tight">{{ acc.label }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Bottom Hint -->
        <p class="text-[11px] text-slate-400 text-center mt-6">
          ມີບັນຫາການເຂົ້າລະບົບ? ຕິດຕໍ່ຜູ້ດູແລຮ້ານ
        </p>
      </div>
    </div>
  </div>
</template>
