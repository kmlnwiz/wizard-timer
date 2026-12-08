<script setup lang="ts">
export type MobileTab = 'laps' | 'stats' | 'summary'

defineProps<{
  tabs: { id: MobileTab; label: string; badge?: number }[]
}>()

const model = defineModel<MobileTab>({ required: true })
</script>

<template>
  <nav class="px-4 py-2" role="tablist">
    <!-- iOS のセグメントコントロール風の切り替えボタン -->
    <div class="grid grid-flow-col auto-cols-fr gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="model === tab.id"
        class="flex h-9 items-center justify-center gap-1 rounded-md text-sm font-bold transition-colors"
        :class="
          model === tab.id
            ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300'
            : 'text-gray-500 dark:text-gray-400'
        "
        @click="model = tab.id"
      >
        {{ tab.label }}
        <span
          v-if="tab.badge"
          class="rounded-full bg-indigo-100 px-1.5 text-[10px] leading-4 text-indigo-600 dark:bg-indigo-900 dark:text-indigo-300"
          >{{ tab.badge }}</span
        >
      </button>
    </div>
  </nav>
</template>
