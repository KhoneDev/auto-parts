import axios, { type AxiosError, type AxiosInstance, type AxiosRequestConfig } from 'axios'

export interface ApiRequestOptions {
  method?: string
  body?: unknown
  params?: Record<string, unknown>
  headers?: Record<string, string>
  timeout?: number
}

export function useApi() {
  const config = useRuntimeConfig()
  const { token, logout } = useAuth()

  const api: AxiosInstance = axios.create({
    baseURL: String(config.public.apiBase || '/api/v1'),
    timeout: 20_000
  })

  api.interceptors.request.use((req) => {
    if (token.value) {
      req.headers.Authorization = `Bearer ${token.value}`
    }
    return req
  })

  api.interceptors.response.use(
    res => res,
    async (err: AxiosError<{ error?: string, message?: string }>) => {
      const status = err.response?.status
      if (status === 401) {
        await logout()
      }
      const normalized = Object.assign(err, {
        statusCode: status,
        data: err.response?.data || { error: err.message }
      })
      return Promise.reject(normalized)
    }
  )

  const request = async <T>(path: string, options: ApiRequestOptions = {}): Promise<T> => {
    const axiosConfig: AxiosRequestConfig = {
      url: path,
      method: (options.method || 'GET') as AxiosRequestConfig['method'],
      data: options.body,
      params: options.params,
      headers: options.headers,
      timeout: options.timeout
    }
    const res = await api.request<T>(axiosConfig)
    return res.data
  }

  return { api, request }
}
