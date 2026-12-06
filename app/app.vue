<script setup lang="ts">
useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' }
  ],
  link: [
    { rel: 'icon', type: 'image/png', href: '/images/logo-dark.png?v=2' },
    { rel: 'shortcut icon', type: 'image/png', href: '/images/logo-dark.png?v=2' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Lao:wght@400;500;600;700&display=swap'
    }
  ],
  htmlAttrs: {
    lang: 'lo'
  }
})

useSeoMeta({
  title: 'ລະບົບຈັດການຮ້ານຂາຍອາໄຫຼ່ລົດ | Auto Parts POS',
  description: 'ລະບົບຈັດການຄັງອາໄຫຼ່, ຊື້ເຂົ້າຮ້ານ, ລາຄາຂາຍ ແລະ ຂາຍໜ້າຮ້ານ POS'
})
</script>

<template>
  <UApp :toaster="{ position: 'top-center', duration: 2800, expand: false }">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
