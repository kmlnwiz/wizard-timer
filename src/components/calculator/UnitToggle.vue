<script setup lang="ts">
import type { GoalUnit } from '@/composables/useCalculator'

/** 目標の単位(ポイント / 周回数)の切り替え。ポイント未設定なら周回数に固定 */
defineProps<{ pointsEnabled: boolean }>()
const model = defineModel<GoalUnit>({ required: true })

const OPTIONS: readonly { id: GoalUnit; label: string }[] = [
  { id: 'pt', label: 'ポイント' },
  { id: 'lap', label: '周回数' },
]
</script>

<template>
  <div class="flex gap-0.5 rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800" role="group" aria-label="目標の単位">
    <button
      v-for="o in OPTIONS"
      :key="o.id"
      type="button"
      :disabled="o.id === 'pt' && !pointsEnabled"
      :aria-pressed="model === o.id"
      class="h-7 flex-1 whitespace-nowrap rounded-md px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40"
      :class="
        model === o.id
          ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300'
          : 'text-gray-500 dark:text-gray-400'
      "
      @click="model = o.id"
    >
      {{ o.label }}
    </button>
  </div>
</template>
