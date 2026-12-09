<script setup lang="ts">
withDefaults(defineProps<{ open: boolean; title: string; maxWidthClass?: string }>(), {
  maxWidthClass: 'max-w-md',
})
defineEmits<{ close: [] }>()
</script>

<template>
  <Teleport to="body">
    <!-- 背景はフェード、パネルは少し縮んだ位置から拡大しつつフェードイン(閉じるときは逆) -->
    <Transition name="modal">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="$emit('close')"
    >
      <div
        :class="[
          'modal-panel max-h-full w-full overflow-y-auto rounded-md border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800',
          maxWidthClass,
        ]"
      >
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-lg font-semibold text-gray-900 dark:text-gray-100">{{ title }}</h2>
          <button
            class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            aria-label="閉じる"
            @click="$emit('close')"
          >
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <slot />
      </div>
    </div>
    </Transition>
  </Teleport>
</template>

<style>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 200ms ease;
}
.modal-enter-active .modal-panel,
.modal-leave-active .modal-panel {
  transition:
    transform 200ms cubic-bezier(0.2, 0.9, 0.3, 1.2),
    opacity 200ms ease;
}
.modal-leave-active,
.modal-leave-active .modal-panel {
  transition-duration: 150ms;
  transition-timing-function: ease-in;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-from .modal-panel,
.modal-leave-to .modal-panel {
  opacity: 0;
  transform: translateY(8px) scale(0.95);
}
@media (prefers-reduced-motion: reduce) {
  .modal-enter-active .modal-panel,
  .modal-leave-active .modal-panel {
    transform: none;
  }
}
</style>
