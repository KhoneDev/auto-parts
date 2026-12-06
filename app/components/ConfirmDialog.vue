<script setup lang="ts">
const props = withDefaults(defineProps<{
  open: boolean
  title?: string
  message: string
  confirmLabel?: string
  loading?: boolean
}>(), {
  title: 'ຢືນຢັນການລຶບຂໍ້ມູນ',
  confirmLabel: 'ຢືນຢັນລຶບ',
  loading: false
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  'confirm': []
}>()

const close = () => {
  if (!props.loading) {
    emit('update:open', false)
  }
}
</script>

<template>
  <UModal :open="open" :title="title" @update:open="emit('update:open', $event)">
    <template #body>
      <div class="space-y-4">
        <div role="alert" class="alert alert-warning alert-soft text-sm">
          <UIcon name="i-lucide-alert-triangle" class="size-5 shrink-0" />
          <span>{{ message }}</span>
        </div>

        <div class="flex justify-end gap-2 pt-1">
          <button
            type="button"
            class="btn btn-sm btn-ghost"
            :disabled="loading"
            @click="close"
          >
            ຍົກເລີກ
          </button>
          <button
            type="button"
            class="btn btn-sm btn-error"
            :disabled="loading"
            @click="emit('confirm')"
          >
            <span v-if="loading" class="loading loading-spinner loading-xs" />
            <UIcon v-else name="i-lucide-trash-2" class="size-3.5" />
            {{ confirmLabel }}
          </button>
        </div>
      </div>
    </template>
  </UModal>
</template>
