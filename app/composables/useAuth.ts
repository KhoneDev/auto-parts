import type { User } from '~/types'

export function useAuth() {
  const token = useCookie<string | null>('autoparts_token', {
    maxAge: 60 * 60 * 24,
    sameSite: 'lax'
  })
  const user = useState<User | null>('autoparts_user', () => null)

  const config = useRuntimeConfig()
  const apiBase = config.public.apiBase

  const login = async (username: string, password: string) => {
    const res = await $fetch<{ token: string, user: User }>(`${apiBase}/auth/login`, {
      method: 'POST',
      body: { username, password }
    })
    token.value = res.token
    user.value = res.user
    return res.user
  }

  const fetchMe = async () => {
    if (!token.value) {
      user.value = null
      return null
    }
    try {
      const res = await $fetch<{ user: User }>(`${apiBase}/auth/me`, {
        headers: { Authorization: `Bearer ${token.value}` }
      })
      user.value = res.user
      return res.user
    } catch {
      token.value = null
      user.value = null
      return null
    }
  }

  const logout = async () => {
    token.value = null
    user.value = null
    await navigateTo('/login')
  }

  const isAdmin = computed(() => user.value?.role === 'admin')
  const canManageStock = computed(() => user.value?.role === 'admin' || user.value?.role === 'stock')
  const canSell = computed(() => user.value?.role === 'admin' || user.value?.role === 'cashier')

  return {
    token,
    user,
    login,
    fetchMe,
    logout,
    isAdmin,
    canManageStock,
    canSell
  }
}
