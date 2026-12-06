import type { MaybeRefOrGetter } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import type {
  Brand,
  Category,
  Customer,
  DashboardSummary,
  Part,
  PurchaseOrder,
  ReportOverview,
  Sale,
  Supplier,
  Unit,
  Vehicle
} from '~/types'

export const QUERY_KEYS = {
  dashboard: (period: MaybeRefOrGetter<string>) => ['dashboard', period] as const,
  parts: (params?: MaybeRefOrGetter<Record<string, unknown>>) => ['parts', params] as const,
  categories: ['categories'] as const,
  units: ['units'] as const,
  brands: ['brands'] as const,
  vehicles: ['vehicles'] as const,
  suppliers: ['suppliers'] as const,
  customers: ['customers'] as const,
  purchases: ['purchases'] as const,
  sales: (params?: MaybeRefOrGetter<Record<string, unknown>>) => ['sales', params] as const,
  reports: (from: MaybeRefOrGetter<string>, to: MaybeRefOrGetter<string>) => ['reports', from, to] as const
}

export function useDashboardQuery(period: MaybeRefOrGetter<'day' | 'month' | 'year'>) {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.dashboard(period),
    queryFn: async () => {
      const { data } = await api.get<DashboardSummary>('/dashboard/summary', {
        params: { period: toValue(period) }
      })
      return data
    }
  })
}

export function usePartsQuery(params?: MaybeRefOrGetter<Record<string, unknown>>) {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.parts(params),
    queryFn: async () => {
      const { data } = await api.get<{ data: Part[] }>('/parts', {
        params: params ? toValue(params) : undefined
      })
      return data.data
    }
  })
}

export function useCategoriesQuery() {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: async () => (await api.get<{ data: Category[] }>('/categories')).data.data
  })
}

export function useUnitsQuery() {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.units,
    queryFn: async () => (await api.get<{ data: Unit[] }>('/units')).data.data
  })
}

export function useBrandsQuery() {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.brands,
    queryFn: async () => (await api.get<{ data: Brand[] }>('/brands')).data.data
  })
}

export function useVehiclesQuery() {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.vehicles,
    queryFn: async () => (await api.get<{ data: Vehicle[] }>('/vehicles')).data.data
  })
}

export function useSuppliersQuery() {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.suppliers,
    queryFn: async () => (await api.get<{ data: Supplier[] }>('/suppliers')).data.data
  })
}

export function useCustomersQuery() {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.customers,
    queryFn: async () => (await api.get<{ data: Customer[] }>('/customers')).data.data
  })
}

export function usePurchasesQuery() {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.purchases,
    queryFn: async () => (await api.get<{ data: PurchaseOrder[] }>('/purchases')).data.data
  })
}

export function useSalesQuery(params?: MaybeRefOrGetter<Record<string, unknown>>) {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.sales(params),
    queryFn: async () => {
      const { data } = await api.get<{ data: Sale[] }>('/sales', {
        params: params ? toValue(params) : undefined
      })
      return data.data
    }
  })
}

export function useReportsQuery(from: MaybeRefOrGetter<string>, to: MaybeRefOrGetter<string>) {
  const { api } = useApi()
  return useQuery({
    queryKey: QUERY_KEYS.reports(from, to),
    queryFn: async () => {
      const { data } = await api.get<ReportOverview>('/reports/overview', {
        params: { from: toValue(from), to: toValue(to) }
      })
      return data
    }
  })
}

export function useInvalidateQueries() {
  const queryClient = useQueryClient()
  return (keys?: readonly unknown[]) => {
    if (keys) return queryClient.invalidateQueries({ queryKey: keys })
    return queryClient.invalidateQueries()
  }
}
