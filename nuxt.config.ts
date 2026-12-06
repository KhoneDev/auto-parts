// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  ssr: false,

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
    supabaseUrl: '',
    supabaseKey: '',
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
