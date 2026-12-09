<script setup lang="ts">
import { computed } from 'vue'
import type { LapRecord } from '@/types/lap'
import { formatLapDuration, formatJstClock } from '@/utils/time'
import TabularDigits from '@/components/ui/TabularDigits.vue'

const props = defineProps<{
  lap: LapRecord
  index: number
  isFastest: boolean
  isSlowest: boolean
  isAnchor: boolean
}>()

const emit = defineEmits<{ split: [LapRecord]; delete: [LapRecord]; anchor: [LapRecord] }>()

const durationClass = computed(() => {
  if (props.isFastest) return 'text-emerald-600 dark:text-emerald-400'
  if (props.isSlowest) return 'text-red-600 dark:text-red-400'
  return 'text-gray-900 dark:text-gray-100'
})
</script>

<template>
  <div
    class="flex items-stretch gap-1.5 border-b border-gray-200 dark:border-gray-800 sm:gap-2"
    :class="isAnchor ? 'bg-amber-100 dark:bg-indigo-950/60' : ''"
  >
    <!-- 分割・削除ボタン以外の行全体をタップ判定にして、起点の設定をしやすくする -->
    <button
      type="button"
      class="press-flat flex min-w-0 flex-1 select-none items-center justify-between gap-1.5 rounded py-1 pl-1 pr-2 text-left [touch-action:manipulation] hover:bg-amber-100/60 active:bg-amber-200/70 dark:hover:bg-indigo-900/50 dark:active:bg-indigo-900 sm:gap-2"
      :title="isAnchor ? 'タップで起点を解除' : 'タップでこのラップを経過時間の起点に設定'"
      @click="emit('anchor', lap)"
    >
      <span
        class="truncate text-xs sm:text-sm"
        :class="isAnchor ? 'font-semibold text-orange-700 dark:text-indigo-300' : 'text-gray-700 dark:text-gray-400'"
      >
        <i v-if="isAnchor" class="bi bi-flag-fill"></i>
        ラップ{{ index + 1 }}
      </span>
      <span class="flex shrink-0 flex-col items-end sm:flex-row sm:items-center sm:gap-2">
        <span class="order-2 text-[10px] text-gray-400 dark:text-gray-500 sm:order-1 sm:text-xs">
          <TabularDigits :text="formatJstClock(new Date(lap.timestamp)).replace(/\.\d{2}$/, '')" />
        </span>
        <span class="order-1 text-base font-semibold sm:order-2 sm:text-lg" :class="durationClass">
          <TabularDigits :text="formatLapDuration(lap.lapDurationMs)" />
        </span>
      </span>
    </button>
    <div class="flex shrink-0 items-center gap-1.5 py-1 pr-1 sm:gap-2">
      <button
        type="button"
        class="inline-flex h-7 w-10 shrink-0 items-center justify-center rounded bg-indigo-50 text-[11px] font-medium text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 dark:hover:bg-indigo-900 sm:w-12 sm:text-xs"
        @click="emit('split', lap)"
      >
        分割
      </button>
      <button
        type="button"
        class="inline-flex h-7 w-10 shrink-0 items-center justify-center rounded bg-red-50 text-[11px] font-medium text-red-600 hover:bg-red-100 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900 sm:w-12 sm:text-xs"
        @click="emit('delete', lap)"
      >
        削除
      </button>
    </div>
  </div>
</template>
