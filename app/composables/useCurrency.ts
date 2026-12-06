export function useCurrency() {
  const config = useRuntimeConfig()

  const formatLAK = (value: number | null | undefined) => {
    const num = Number(value || 0)
    return `${new Intl.NumberFormat('lo-LA', { maximumFractionDigits: 0 }).format(num)} ₭`
  }

  const formatTHB = (value: number | null | undefined) => {
    const num = Number(value || 0)
    return `${new Intl.NumberFormat('th-TH', { maximumFractionDigits: 2 }).format(num)} ฿`
  }

  const formatMoney = (value: number | null | undefined, curr?: string | null) => {
    if (curr === 'THB') return formatTHB(value)
    return formatLAK(value)
  }

  const formatDateTime = (iso: string | null | undefined) => {
    if (!iso) return '-'
    return new Date(iso).toLocaleString('lo-LA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const resolveImageUrl = (url: string | null | undefined) => {
    if (!url) return ''
    if (url.startsWith('/uploads/')) {
      const origin = String(config.public.apiBase).replace(/\/api\/v1\/?$/, '')
      return `${origin}${url}`
    }
    return url
  }

  return { formatLAK, formatTHB, formatMoney, formatDateTime, resolveImageUrl }
}
