<script setup lang="ts">
const { user, logout, isAdmin, canManageStock, canSell } = useAuth()
const route = useRoute()
const mobileOpen = ref(false)
const collapsed = ref(false)
const showLogoutConfirm = ref(false)

const confirmLogout = async () => {
  showLogoutConfirm.value = false
  await logout()
}

const navGroups = computed(() => {
  const groups = [
    {
      label: 'ໜ້າຫຼັກ & ການຂາຍ',
      items: [
        { label: 'ພາບລວມ', to: '/', icon: 'i-lucide-layout-dashboard', show: true },
        { label: 'ຂາຍໜ້າຮ້ານ', to: '/pos', icon: 'i-lucide-shopping-cart', show: canSell.value },
        { label: 'ປະຫວັດການຂາຍ', to: '/sales', icon: 'i-lucide-receipt', show: canSell.value },
        { label: 'ປະຫວັດການຍົກເລີກ', to: '/sales/cancelled', icon: 'i-lucide-ban', show: canSell.value }
      ]
    },
    {
      label: 'ຄັງສິນຄ້າ',
      items: [
        { label: 'ລາຍການອາໄຫຼ່', to: '/parts', icon: 'i-lucide-wrench', show: true },
        { label: 'ຊື້ເຂົ້າຮ້ານ', to: '/purchases', icon: 'i-lucide-package-plus', show: canManageStock.value },
        { label: 'ເຄື່ອນໄຫວສະຕັອກ', to: '/stock', icon: 'i-lucide-arrow-left-right', show: canManageStock.value },
        { label: 'ໝວດໝູ່ & ຫົວໜ່ວຍ', to: '/master', icon: 'i-lucide-tags', show: canManageStock.value }
      ]
    },
    {
      label: 'ຂໍ້ມູນພື້ນຖານ',
      items: [
        { label: 'ລູກຄ້າ', to: '/customers', icon: 'i-lucide-users', show: true },
        { label: 'ຜູ້ສະໜອງ', to: '/suppliers', icon: 'i-lucide-truck', show: canManageStock.value },
        { label: 'ລຸ້ນລົດ', to: '/vehicles', icon: 'i-lucide-car', show: canManageStock.value }
      ]
    },
    {
      label: 'ບັນຊີ & ລະບົບ',
      items: [
        { label: 'ລາຍງານກຳໄລ-ສະຕັອກ', to: '/reports', icon: 'i-lucide-bar-chart-3', show: isAdmin.value },
        { label: 'ພະນັກງານ & ສິດທິ', to: '/users', icon: 'i-lucide-shield-check', show: isAdmin.value }
      ]
    }
  ]

  return groups
    .map(g => ({ ...g, items: g.items.filter(i => i.show) }))
    .filter(g => g.items.length > 0)
})

const flatNavItems = computed(() => navGroups.value.flatMap(g => g.items))

const roleLabel = computed(() => {
  if (user.value?.role === 'admin') return 'ເຈົ້າຂອງຮ້ານ'
  if (user.value?.role === 'cashier') return 'ພະນັກງານຂາຍ'
  if (user.value?.role === 'stock') return 'ພະນັກງານຄັງ'
  return ''
})
</script>

<template>
  <div class="h-screen overflow-hidden flex erp-canvas text-default">
    <!-- Industrial Dark Sidebar (Fixed, Collapsible) -->
    <aside
      class="hidden lg:flex lg:flex-col h-screen erp-sidebar shrink-0 overflow-hidden transition-all duration-200"
      :class="collapsed ? 'w-16' : 'w-60'"
    >
      <div
        class="h-14 flex items-center border-b border-white/10 shrink-0"
        :class="collapsed ? 'justify-center px-2' : 'justify-between gap-2 px-3.5'"
      >
        <div v-if="!collapsed" class="flex items-center gap-2.5 min-w-0">
          <AppLogo class="h-8 w-8 rounded-md object-contain shrink-0" />
          <div class="min-w-0">
            <p class="font-bold text-sm text-white leading-tight truncate">
              ຮ້ານອາໄຫຼ່ລົດ
            </p>
            <p class="text-[11px] text-white/50 truncate">
              ລະບົບຄັງ & ຂາຍໜ້າຮ້ານ
            </p>
          </div>
        </div>
        <button
          type="button"
          class="p-1.5 rounded-md hover:bg-white/10 text-white/70 hover:text-white cursor-pointer shrink-0"
          :title="collapsed ? 'ຂະຫຍາຍເມນູ' : 'ພັບເມນູ'"
          @click="collapsed = !collapsed"
        >
          <UIcon :name="collapsed ? 'i-lucide-panel-left-open' : 'i-lucide-panel-left-close'" class="size-4" />
        </button>
      </div>

      <nav class="flex-1 py-2.5 space-y-2.5 overflow-hidden" :class="collapsed ? 'px-2' : 'px-2.5'">
        <div v-for="group in navGroups" :key="group.label" class="space-y-0.5">
          <p
            v-if="!collapsed"
            class="px-2.5 pb-1 text-[10px] font-semibold text-white/40 tracking-wider uppercase truncate"
          >
            {{ group.label }}
          </p>
          <div v-else class="border-t border-white/10 my-1.5 first:hidden" />
          <NuxtLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            :title="collapsed ? item.label : undefined"
            class="flex items-center rounded-md text-[13px] font-medium"
            :class="[
              route.path === item.to ? 'erp-sidebar-link-active' : 'erp-sidebar-link',
              collapsed ? 'justify-center p-2' : 'gap-2.5 px-2.5 py-1.5'
            ]"
          >
            <UIcon :name="item.icon" class="size-4 shrink-0 opacity-85" />
            <span v-if="!collapsed" class="truncate">{{ item.label }}</span>
          </NuxtLink>
        </div>
      </nav>

      <!-- Single-row User & Logout -->
      <div class="p-2 border-t border-white/10 shrink-0">
        <div
          class="rounded-md bg-white/5 flex items-center"
          :class="collapsed ? 'justify-center p-1.5' : 'justify-between gap-2 px-2.5 py-1.5'"
        >
          <div v-if="!collapsed" class="flex items-center gap-2 min-w-0">
            <div class="size-6 rounded-full bg-primary/30 text-white flex items-center justify-center shrink-0">
              <UIcon name="i-lucide-user" class="size-3.5" />
            </div>
            <p class="text-xs font-medium text-white truncate">
              {{ user?.name || roleLabel }}
            </p>
          </div>
          <button
            type="button"
            class="p-1 rounded hover:bg-white/10 text-white/70 hover:text-white cursor-pointer"
            title="ອອກຈາກລະບົບ"
            @click="showLogoutConfirm = true"
          >
            <UIcon name="i-lucide-log-out" class="size-4" />
          </button>
        </div>
      </div>
    </aside>

    <!-- Main Area -->
    <div class="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
      <!-- Mobile-only Header -->
      <header class="lg:hidden h-13 border-b border-default bg-default px-4 flex items-center justify-between gap-3 sticky top-0 z-20 shrink-0">
        <div class="flex items-center gap-2.5">
          <UButton
            icon="i-lucide-menu"
            color="neutral"
            variant="ghost"
            @click="mobileOpen = !mobileOpen"
          />
          <span class="font-semibold text-highlighted text-sm truncate">
            {{ flatNavItems.find(i => i.to === route.path)?.label || 'ຮ້ານອາໄຫຼ່ລົດ' }}
          </span>
        </div>
        <UColorModeButton />
      </header>

      <!-- Mobile Menu -->
      <div
        v-if="mobileOpen"
        class="lg:hidden border-b border-default erp-sidebar p-3 space-y-2"
      >
        <div v-for="group in navGroups" :key="group.label" class="space-y-0.5">
          <p class="px-2 text-[10px] font-semibold text-white/40 uppercase">
            {{ group.label }}
          </p>
          <NuxtLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-2.5 px-3 py-1.5 rounded-md text-sm font-medium"
            :class="route.path === item.to ? 'erp-sidebar-link-active' : 'erp-sidebar-link'"
            @click="mobileOpen = false"
          >
            <UIcon :name="item.icon" class="size-4" />
            <span>{{ item.label }}</span>
          </NuxtLink>
        </div>
        <button
          type="button"
          class="btn btn-sm btn-ghost text-white/80 w-full mt-2"
          @click="showLogoutConfirm = true"
        >
          ອອກຈາກລະບົບ
        </button>
      </div>

      <main class="flex-1 p-4 lg:p-5 overflow-x-hidden">
        <slot />
      </main>
    </div>

    <ConfirmDialog
      v-model:open="showLogoutConfirm"
      title="ຢືນຢັນການອອກຈາກລະບົບ"
      confirm-label="ອອກຈາກລະບົບ"
      message="ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການອອກຈາກລະບົບ?"
      @confirm="confirmLogout"
    />
  </div>
</template>
