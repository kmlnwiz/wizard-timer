<script setup lang="ts">
import { computed } from 'vue'
import { formatStopwatch, formatJstClock } from '@/utils/time'
import TabularDigits from '@/components/ui/TabularDigits.vue'
import { useLapAnchor } from '@/composables/useLapAnchor'
import { useMeasureMode } from '@/composables/useMeasureMode'
import { useStopwatch } from '@/composables/useStopwatch'
import { useClock } from '@/composables/useClock'

const props = defineProps<{ currentLapElapsedMs: number; isRunning: boolean }>()

const { anchorStartAt, anchorLabel, clearAnchor } = useLapAnchor()
const { nowMs } = useClock()

const { isTicketMode } = useMeasureMode()
const { ticketFinished } = useStopwatch()

const stateLabel = computed(() => {
  if (props.isRunning) return '計測中'
  if (!isTicketMode.value) return '停止中'
  return ticketFinished.value ? 'チケット終了' : '待機中'
})

/** 起点の名前。対象ラップが分割などで消えている場合は開始時刻で示す */
const anchorName = computed(() => {
  if (anchorLabel.value) return anchorLabel.value
  if (anchorStartAt.value === null) return ''
  return formatJstClock(new Date(anchorStartAt.value)).replace(/\.\d{2}$/, '')
})

/** 起点ラップの開始からの実経過時間(ストップウォッチの停止に関係なく進む)。1/100秒まで表示する */
const anchorElapsedText = computed(() => {
  if (anchorStartAt.value === null) return null
  return formatStopwatch(Math.max(0, nowMs.value - anchorStartAt.value))
})
</script>

<template>
  <div class="text-center">
    <p class="text-6xl font-bold leading-tight text-gray-900 dark:text-gray-50 sm:text-7xl">
      <TabularDigits :text="formatStopwatch(currentLapElapsedMs)" />
    </p>
    <!-- 状態ラベルと起点の経過時間をタイムの下の1行にまとめ、元のレイアウトから高さを増やさない -->
    <div class="flex h-4 items-center justify-center gap-2">
      <span class="text-xs text-gray-500 dark:text-gray-400">{{ stateLabel }}</span>
      <template v-if="anchorElapsedText !== null">
        <span class="text-sm leading-4 text-indigo-600 dark:text-indigo-300">
          <i class="bi bi-flag-fill"></i> {{ anchorName }}から
          <TabularDigits class="font-semibold" :text="anchorElapsedText" />
        </span>
        <!-- 見た目は行の高さに収めつつ、負マージンでタップ範囲を上下に広げる -->
        <button
          type="button"
          class="-my-2 -ml-1 inline-flex h-9 w-8 items-center justify-center rounded text-xs text-gray-400 [touch-action:manipulation] hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300"
          aria-label="起点を解除"
          @click="clearAnchor"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </template>
    </div>
  </div>
</template>
