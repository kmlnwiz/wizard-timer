<script setup lang="ts">
import type { SlotBoundaryMinute } from '@/types/settings'
import { useSettings } from '@/composables/useSettings'

const { settings, setSlotBoundaryMinute } = useSettings()

const OPTIONS: readonly { minute: SlotBoundaryMinute; label: string }[] = [
  { minute: 55, label: '55分' },
  { minute: 0, label: '0分' },
]
</script>

<template>
  <div
    class="flex shrink-0 gap-0.5 rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800"
    role="group"
    aria-label="1時間の区切り"
    title="統計の1時間を毎時何分で区切るか"
  >
    <button
      v-for="o in OPTIONS"
      :key="o.minute"
      type="button"
      class="h-7 min-w-[3rem] whitespace-nowrap rounded-md px-2.5 text-xs font-bold transition-colors"
      :class="
        settings.slotBoundaryMinute === o.minute
          ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300'
          : 'text-gray-500 dark:text-gray-400'
      "
      :aria-pressed="settings.slotBoundaryMinute === o.minute"
      @click="setSlotBoundaryMinute(o.minute)"
    >
      {{ o.label }}
    </button>
  </div>
</template>
