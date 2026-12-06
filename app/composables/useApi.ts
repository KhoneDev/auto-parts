export function useApi() {
  const config = useRuntimeConfig()
  const { token, logout } = useAuth()

  const request = async <T>(path: string, options: Record<string, unknown> = {}): Promise<T> => {
    const headers: Record<string, string> = {
      ...((options.headers as Record<string, string>) || {})
    }
    if (token.value) {
      headers.Authorization = `Bearer ${token.value}`
    }

    try {
      return await $fetch<T>(`${config.public.apiBase}${path}`, {
        ...options,
        headers
      })
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      if (status === 401) {
        await logout()
      }
      throw err
    }
  }

  return { request }
}
