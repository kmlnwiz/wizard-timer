<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import TabularDigits from '@/components/ui/TabularDigits.vue'
import { useLapHistory } from '@/composables/useLapHistory'
import { useSettings } from '@/composables/useSettings'
import { useStopwatch } from '@/composables/useStopwatch'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'
import { formatDurationDHMS, formatStopwatch } from '@/utils/time'

/** 最終ラップの連打で次のチケットを誤って使わないよう、終了直後にボタンを無効にする時間 */
const FINISH_LOCK_MS = 1000

const { settings } = useSettings()
const { currentLap } = useLapHistory()
const { isRunning, ticketFinished, remainingTickets, elapsedMs, canLap, recordLap, startTicket, endTicket } =
  useStopwatch()

const lapKeyLabel = computed(() => (settings.value.lapKey === ' ' ? 'スペース' : settings.value.lapKey))
const lapCount = computed(() => currentLap.value.lapNo - 1)
const isOvertime = computed(() => elapsedMs.value >= TICKET_DURATION_MS)
const progressStyle = computed(() => ({
  width: `${Math.min(100, (elapsedMs.value / TICKET_DURATION_MS) * 100)}%`,
}))
/** 使用中のチケットの残り時間(1/100秒まで) */
const remainingText = computed(() => formatStopwatch(Math.max(0, TICKET_DURATION_MS - elapsedMs.value)))

const choiceLocked = ref(false)
let lockTimer: ReturnType<typeof setTimeout> | undefined
watch(ticketFinished, (finished) => {
  clearTimeout(lockTimer)
  choiceLocked.value = finished
  if (finished) lockTimer = setTimeout(() => (choiceLocked.value = false), FINISH_LOCK_MS)
})
onUnmounted(() => clearTimeout(lockTimer))

const confirmOpen = ref(false)
watch(isRunning, (running) => {
  if (!running) confirmOpen.value = false
})
</script>

<template>
  <!--
    通常モード(StopwatchControls)と同じ「メインボタン行(h-16 / md:h-20) + 補助行(h-8)」の2段構成。
    どの状態(待機中・計測中・終了後)でも行の高さを固定しているので、
    モードや状態が変わってもボタンエリアの高さが変わらず、下のラップ一覧がずれない。
  -->
  <div class="space-y-2">
    <!-- 1段目: メインボタン -->
    <button
      v-if="isRunning"
      type="button"
      :disabled="!canLap"
      class="relative h-16 w-full overflow-hidden rounded-2xl bg-indigo-600 text-2xl font-bold text-white transition-colors hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-indigo-300 disabled:active:scale-100 dark:disabled:bg-indigo-900 md:h-20"
      @click="recordLap"
    >
      {{ isOvertime ? 'ラップして終了' : 'ラップ'
      }}<span class="ml-2 hidden text-sm font-normal opacity-80 md:inline">({{ lapKeyLabel }})</span>
      <!-- チケットの経過バー。高さを増やさないようボタンの下端に重ねて表示する -->
      <span class="absolute inset-x-0 bottom-0 h-1.5 bg-black/15" aria-hidden="true">
        <span
          class="block h-full"
          :class="isOvertime ? 'bg-orange-400' : 'bg-white/70'"
          :style="progressStyle"
        ></span>
      </span>
    </button>

    <div v-else-if="ticketFinished" class="grid grid-cols-[2fr_3fr] gap-3">
      <button
        type="button"
        :disabled="choiceLocked"
        class="h-16 rounded-2xl bg-gray-100 text-base font-bold text-gray-700 transition-colors hover:bg-gray-200 active:scale-[0.98] disabled:opacity-50 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 md:h-20"
        @click="endTicket"
      >
        計測を終わる
      </button>
      <button
        type="button"
        :disabled="choiceLocked || remainingTickets === 0"
        class="flex h-16 flex-col items-center justify-center rounded-2xl bg-emerald-600 font-bold text-white transition-colors hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 md:h-20"
        @click="startTicket"
      >
        <span class="text-lg leading-tight">次のチケットを使う</span>
        <span class="text-xs font-normal opacity-90">残り {{ remainingTickets }} / {{ settings.ticketTotal }}枚</span>
      </button>
    </div>

    <button
      v-else
      type="button"
      :disabled="remainingTickets === 0"
      class="flex h-16 w-full flex-col items-center justify-center rounded-2xl bg-emerald-600 font-bold text-white transition-colors hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 md:h-20"
      @click="startTicket"
    >
      <span class="text-2xl leading-tight">チケットを使う</span>
      <span class="text-xs font-normal opacity-90">残り {{ remainingTickets }} / {{ settings.ticketTotal }}枚</span>
    </button>

    <!-- 2段目: 補助行(h-8 固定。説明文が長くても2行(text-xs)までに収まる) -->
    <div class="flex h-8 items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
      <template v-if="isRunning">
        <span class="whitespace-nowrap">{{ currentLap.ticketNo }}枚目・{{ lapCount }}周</span>
        <span v-if="isOvertime" class="whitespace-nowrap text-xs font-semibold text-orange-600 dark:text-orange-400">
          1時間経過・この周で終了
        </span>
        <span v-else class="whitespace-nowrap">
          残り
          <TabularDigits class="font-bold text-gray-900 dark:text-gray-100" :text="remainingText" />
        </span>
        <button
          type="button"
          class="h-8 shrink-0 rounded-full px-3 text-xs font-medium text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          @click="confirmOpen = true"
        >
          途中で終了
        </button>
      </template>

      <p v-else-if="ticketFinished" class="w-full text-center">
        {{ currentLap.ticketNo }}枚目の結果:
        <span class="text-lg font-bold text-indigo-600 dark:text-indigo-300">{{ lapCount }}周</span>
        （<TabularDigits :text="formatDurationDHMS(elapsedMs)" />）
      </p>

      <p v-else-if="remainingTickets === 0" class="w-full text-center text-xs leading-4 text-gray-500 dark:text-gray-400">
        チケットをすべて使いました。設定で残り枚数を変更するか、「全履歴リセット」で最初から計測できます。
      </p>
      <p v-else class="w-full text-center text-xs leading-4 text-gray-500 dark:text-gray-400">
        押すと同時に1周目の計測を開始します（1枚 = 1時間）
      </p>
    </div>

    <BaseModal :open="confirmOpen" title="チケットを途中で終了しますか？" @close="confirmOpen = false">
      <p class="mb-4 text-sm text-gray-600 dark:text-gray-300">
        <template v-if="lapCount > 0">
          計測中の周は記録されません。記録済みのラップは残りますが、途中で終了したチケットは1枚あたりの平均・最高周回数に含まれません。
        </template>
        <template v-else>まだ1周も記録していないため、このチケットは使わなかったことになります。</template>
      </p>
      <div class="flex justify-end gap-2">
        <BaseButton variant="ghost" @click="confirmOpen = false">キャンセル</BaseButton>
        <BaseButton variant="danger" @click="endTicket">終了する</BaseButton>
      </div>
    </BaseModal>
  </div>
</template>
