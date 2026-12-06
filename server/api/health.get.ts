export default defineEventHandler((event) => {
  const cfEnv = (event.context as { cloudflare?: { env?: Record<string, unknown> } })?.cloudflare?.env
  const config = useRuntimeConfig(event)
  const hasSupabase = Boolean(
    (cfEnv?.NUXT_SUPABASE_URL || cfEnv?.SUPABASE_URL || config.supabaseUrl)
    && (cfEnv?.NUXT_SUPABASE_KEY || cfEnv?.SUPABASE_KEY || config.supabaseKey)
  )
  const hasD1 = Boolean(cfEnv?.DB)

  return {
    status: 'ok',
    service: 'auto-parts-nuxt',
    database: hasSupabase ? 'supabase' : hasD1 ? 'cloudflare-d1' : 'local-storage',
    timestamp: new Date().toISOString()
  }
})
