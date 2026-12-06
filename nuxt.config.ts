// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui'
  ],

  components: [
    { path: '~/components', pathPrefix: false }
  ],

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    jwtSecret: '',
    supabaseUrl: process.env.NUXT_SUPABASE_URL || process.env.SUPABASE_URL || '',
    supabaseKey: process.env.NUXT_SUPABASE_KEY || process.env.SUPABASE_KEY || '',
    public: {
      apiBase: '/api/v1'
    }
  },

  ui: {
    eslint: {
      rules: {
        'no-unknown-classes': 'off',
        'no-conflicting-classes': 'warn',
        'no-palette-colors': 'off'
      }
    }
  },

  compatibilityDate: '2026-06-30',

  nitro: {
    preset: 'cloudflare_module',
    devStorage: {
      data: {
        driver: 'fs',
        base: './.data/db'
      }
    }
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  }
})
