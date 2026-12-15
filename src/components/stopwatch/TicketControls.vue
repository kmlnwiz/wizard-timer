<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import TabularDigits from '@/components/ui/TabularDigits.vue'
import { useLapHistory } from '@/composables/useLapHistory'
import { useSettings } from '@/composables/useSettings'
import { useStopwatch } from '@/composables/useStopwatch'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'
import { formatDurationDHMS } from '@/utils/time'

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
/** 残り0秒の表示と「1時間経過」の切り替わりを揃えるため、秒は切り上げる */
const remainingText = computed(() =>
  formatDurationDHMS(Math.ceil(Math.max(0, TICKET_DURATION_MS - elapsedMs.value) / 1000) * 1000),
)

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
  <div class="space-y-2">
    <div class="flex items-baseline justify-between text-sm text-gray-600 dark:text-gray-300">
      <span>
        残りチケット
        <span class="text-base font-bold text-gray-900 dark:text-gray-100">{{ remainingTickets }}</span>
        / {{ settings.ticketTotal }}枚
      </span>
      <template v-if="isRunning">
        <span v-if="isOvertime" class="font-semibold text-orange-600 dark:text-orange-400">
          1時間経過・この周で終了
        </span>
        <span v-else>
          残り時間
          <TabularDigits class="text-base font-bold text-gray-900 dark:text-gray-100" :text="remainingText" />
        </span>
      </template>
    </div>

    <template v-if="isRunning">
      <div class="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div
          class="h-full rounded-full"
          :class="isOvertime ? 'bg-orange-500' : 'bg-indigo-500'"
          :style="progressStyle"
        ></div>
      </div>
      <button
        type="button"
        :disabled="!canLap"
        class="h-16 w-full rounded-2xl bg-indigo-600 text-2xl font-bold text-white transition-colors hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-indigo-300 disabled:active:scale-100 dark:disabled:bg-indigo-900 md:h-20"
        @click="recordLap"
      >
        {{ isOvertime ? 'ラップして終了' : 'ラップ'
        }}<span class="ml-2 hidden text-sm font-normal opacity-80 md:inline">({{ lapKeyLabel }})</span>
      </button>
      <div class="flex items-center justify-between">
        <span class="text-sm text-gray-600 dark:text-gray-300">{{ currentLap.ticketNo }}枚目・{{ lapCount }}周</span>
        <button
          type="button"
          class="h-8 rounded-full px-4 text-xs font-medium text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          @click="confirmOpen = true"
        >
          途中で終了
        </button>
      </div>
    </template>

    <template v-else-if="ticketFinished">
      <p class="text-center text-sm text-gray-600 dark:text-gray-300">
        {{ currentLap.ticketNo }}枚目の結果:
        <span class="text-lg font-bold text-indigo-600 dark:text-indigo-300">{{ lapCount }}周</span>
        （<TabularDigits :text="formatDurationDHMS(elapsedMs)" />）
      </p>
      <div class="grid grid-cols-[2fr_3fr] gap-3">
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
          class="h-16 rounded-2xl bg-emerald-600 text-lg font-bold text-white transition-colors hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 md:h-20"
          @click="startTicket"
        >
          次のチケットを使う
        </button>
      </div>
    </template>

    <button
      v-else
      type="button"
      :disabled="remainingTickets === 0"
      class="h-16 w-full rounded-2xl bg-emerald-600 text-2xl font-bold text-white transition-colors hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 md:h-20"
      @click="startTicket"
    >
      チケットを使う
    </button>

    <p v-if="!isRunning && remainingTickets === 0" class="text-center text-xs text-gray-500 dark:text-gray-400">
      チケットをすべて使いました。設定で合計枚数を増やすか、「全履歴リセット」で最初から計測できます。
    </p>
    <p v-else-if="!isRunning && !ticketFinished" class="text-center text-xs text-gray-500 dark:text-gray-400">
      押すと同時に1周目の計測を開始します（1枚 = 1時間）
    </p>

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
