import type { UserRole } from '~/types'

export interface NavItemConfig {
  label: string
  to: string
  icon: string
  roles?: UserRole[]
}

export interface NavGroupConfig {
  label: string
  items: NavItemConfig[]
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'ເຈົ້າຂອງຮ້ານ',
  cashier: 'ພະນັກງານຂາຍ',
  stock: 'ພະນັກງານຄັງ'
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    label: 'ໜ້າຫຼັກ & ການຂາຍ',
    items: [
      { label: 'ພາບລວມ', to: '/', icon: 'i-lucide-layout-dashboard' },
      { label: 'ຂາຍໜ້າຮ້ານ', to: '/pos', icon: 'i-lucide-shopping-cart', roles: ['admin', 'cashier'] },
      { label: 'ປະຫວັດການຂາຍ', to: '/sales', icon: 'i-lucide-receipt', roles: ['admin', 'cashier'] },
      { label: 'ປະຫວັດການຍົກເລີກ', to: '/sales/cancelled', icon: 'i-lucide-ban', roles: ['admin', 'cashier'] }
    ]
  },
  {
    label: 'ຄັງສິນຄ້າ',
    items: [
      { label: 'ລາຍການອາໄຫຼ່', to: '/parts', icon: 'i-lucide-wrench' },
      { label: 'ຊື້ເຂົ້າຮ້ານ', to: '/purchases', icon: 'i-lucide-package-plus', roles: ['admin', 'stock'] },
      { label: 'ເຄື່ອນໄຫວສະຕັອກ', to: '/stock', icon: 'i-lucide-arrow-left-right', roles: ['admin', 'stock'] },
      { label: 'ໝວດໝູ່ & ຫົວໜ່ວຍ', to: '/master', icon: 'i-lucide-tags', roles: ['admin', 'stock'] }
    ]
  },
  {
    label: 'ຂໍ້ມູນພື້ນຖານ',
    items: [
      { label: 'ລູກຄ້າ', to: '/customers', icon: 'i-lucide-users' },
      { label: 'ຜູ້ສະໜອງ', to: '/suppliers', icon: 'i-lucide-truck', roles: ['admin', 'stock'] },
      { label: 'ລຸ້ນລົດ', to: '/vehicles', icon: 'i-lucide-car', roles: ['admin', 'stock'] }
    ]
  },
  {
    label: 'ບັນຊີ & ລະບົບ',
    items: [
      { label: 'ສ່ວນຫຼຸດ, VAT & ໂປຣໂມຊັ່ນ', to: '/promotions', icon: 'i-lucide-percent', roles: ['admin'] },
      { label: 'ລາຍງານກຳໄລ-ສະຕັອກ', to: '/reports', icon: 'i-lucide-bar-chart-3', roles: ['admin'] },
      { label: 'ພະນັກງານ & ສິດທິ', to: '/users', icon: 'i-lucide-shield-check', roles: ['admin'] }
    ]
  }
]
