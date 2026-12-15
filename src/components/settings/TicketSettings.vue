<script setup lang="ts">
import { useSettings } from '@/composables/useSettings'
import { useMeasureMode } from '@/composables/useMeasureMode'
import { useStopwatch } from '@/composables/useStopwatch'
import { MAX_TICKETS } from '@/constants/defaultSettings'

const { settings, setTicketTotal } = useSettings()
const { isTicketMode } = useMeasureMode()
const { remainingTickets } = useStopwatch()

/** 入力途中の値で残り枚数が変わらないよう、確定時(change)に範囲内へ丸めて保存する */
function onChange(e: Event): void {
  const input = e.target as HTMLInputElement
  if (input.value !== '') setTicketTotal(Number(input.value))
  input.value = String(settings.value.ticketTotal)
}
</script>

<template>
  <div>
    <h3 class="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-200">チケット設定</h3>
    <label class="flex items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
      チケットの合計枚数（1〜{{ MAX_TICKETS }}）
      <input
        type="number"
        inputmode="numeric"
        min="1"
        :max="MAX_TICKETS"
        step="1"
        :value="settings.ticketTotal"
        class="w-24 rounded-md border border-gray-300 px-2 py-1 text-right dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
        @change="onChange"
      />
    </label>
    <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
      使用済みの分も含めた枚数です。<template v-if="isTicketMode">現在の残りは{{ remainingTickets }}枚です。</template>
    </p>
  </div>
</template>
