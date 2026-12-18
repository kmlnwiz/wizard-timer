<script setup lang="ts">
import { computed } from 'vue'
import TabularDigits from '@/components/ui/TabularDigits.vue'
import { useStopwatch } from '@/composables/useStopwatch'
import { useMeasureMode } from '@/composables/useMeasureMode'
import { useLapHistory } from '@/composables/useLapHistory'
import { useSettings } from '@/composables/useSettings'
import { useWindowFocus } from '@/composables/useWindowFocus'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'
import { formatStopwatch } from '@/utils/time'

/**
 * 最前面ミニタイマー(小窓)の中身。usePictureInPicture が小窓の中に別の Vue アプリとして載せる。
 * 状態はメイン画面と共有しているので、ここでの操作はそのままメイン画面にも反映される。
 */
const { isRunning, ticketFinished, remainingTickets, elapsedMs, currentLapElapsedMs, canLap, recordLap, toggle, startTicket } =
  useStopwatch()
const { isTicketMode } = useMeasureMode()
const { currentLap } = useLapHistory()
const { settings } = useSettings()
const { isFocused } = useWindowFocus()

const lapKeyLabel = computed(() => (settings.value.lapKey === ' ' ? 'スペース' : settings.value.lapKey))

/** タイムの下に出す1行。チケットモードは使用中のチケットの残り時間を出す */
const subText = computed(() => {
  if (isTicketMode.value) {
    if (isRunning.value) {
      const remaining = Math.max(0, TICKET_DURATION_MS - elapsedMs.value)
      return `${currentLap.value.ticketNo}枚目 ${currentLap.value.lapNo}周目・残り ${formatStopwatch(remaining)}`
    }
    return ticketFinished.value ? 'チケット終了' : `待機中・残り${remainingTickets.value}枚`
  }
  return isRunning.value ? `${currentLap.value.lapNo}周目` : '停止中'
})

/**
 * 左の小さいボタン。通常モードは開始/停止、チケットモードはチケットを使う(止められないので計測中は出さない)。
 * キーバインドの「開始・停止」と同じ動きにそろえている。
 */
const sideAction = computed<{ label: string; run: () => void } | null>(() => {
  if (isTicketMode.value) {
    if (isRunning.value || remainingTickets.value === 0) return null
    return { label: ticketFinished.value ? '次のチケット' : 'チケットを使う', run: startTicket }
  }
  return { label: isRunning.value ? '停止' : '開始', run: toggle }
})
</script>

<template>
  <!--
    小窓の大きさいっぱいに広げる(小窓はユーザーが大きさを変えられる)。
    フォーカスが外れている(キーが効かない)ときは黄色い枠で知らせる。
    小窓のボタンはフォーカスが無くてもワンクリックで押せる。
  -->
  <div
    class="flex h-screen select-none flex-col gap-2 bg-white p-2 font-sans text-gray-900 dark:bg-gray-900 dark:text-gray-50"
    :class="isFocused ? 'border-4 border-transparent' : 'border-4 border-amber-400 dark:border-amber-500'"
  >
    <div class="text-center">
      <p class="text-4xl font-bold leading-tight">
        <TabularDigits :text="formatStopwatch(currentLapElapsedMs)" />
      </p>
      <p class="truncate text-xs text-gray-500 dark:text-gray-400">
        {{ subText }}
        <span v-if="!isFocused" class="font-bold text-amber-600 dark:text-amber-400">・キー無効（クリックは可）</span>
      </p>
    </div>
    <div class="flex min-h-0 flex-1 gap-2">
      <button
        v-if="sideAction"
        type="button"
        class="w-2/5 rounded-xl bg-gray-100 text-sm font-bold text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
        @click="sideAction.run"
      >
        {{ sideAction.label }}
      </button>
      <button
        type="button"
        :disabled="!canLap"
        class="flex-1 rounded-xl bg-indigo-600 text-xl font-bold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300 dark:disabled:bg-indigo-900"
        @click="recordLap"
      >
        ラップ<span class="ml-1 text-xs font-normal opacity-80">({{ lapKeyLabel }})</span>
      </button>
    </div>
  </div>
</template>
