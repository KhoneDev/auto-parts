import axios, { type AxiosError } from 'axios'
import type { User } from '~/types'

export function useAuth() {
  const token = useCookie<string | null>('autoparts_token', {
    maxAge: 60 * 60 * 24,
    sameSite: 'lax'
  })
  const user = useState<User | null>('autoparts_user', () => null)

  const config = useRuntimeConfig()
  const apiBase = String(config.public.apiBase || '/api/v1')

  const login = async (username: string, password: string) => {
    try {
      const { data } = await axios.post<{ token: string, user: User }>(`${apiBase}/auth/login`, {
        username,
        password
      })
      token.value = data.token
      user.value = data.user
      return data.user
    } catch (err) {
      const e = err as AxiosError<{ error?: string }>
      throw Object.assign(e, {
        statusCode: e.response?.status,
        data: e.response?.data || { error: e.message }
      })
    }
  }

  const fetchMe = async () => {
    if (!token.value) {
      user.value = null
      return null
    }
    try {
      const { data } = await axios.get<{ user: User }>(`${apiBase}/auth/me`, {
        headers: { Authorization: `Bearer ${token.value}` }
      })
      user.value = data.user
      return data.user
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
