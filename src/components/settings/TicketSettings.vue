<script setup lang="ts">
import { useMeasureMode } from '@/composables/useMeasureMode'
import { useStopwatch } from '@/composables/useStopwatch'
import { MAX_TICKETS } from '@/constants/defaultSettings'

const { isTicketMode } = useMeasureMode()
const { usedTickets, remainingTickets, setRemainingTickets } = useStopwatch()

/** 入力途中の値で残り枚数が変わらないよう、確定時(change)に範囲内へ丸めて保存する */
function onChange(e: Event): void {
  const input = e.target as HTMLInputElement
  if (input.value !== '') setRemainingTickets(Number(input.value))
  input.value = String(remainingTickets.value)
}

const stepButtonClass =
  'flex h-8 w-8 items-center justify-center rounded-md bg-gray-100 text-lg font-bold text-gray-700 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600'
</script>

<template>
  <div>
    <h3 class="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-200">チケット設定</h3>

    <template v-if="isTicketMode">
      <div class="flex items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
        <label for="remaining-tickets">残りのチケット枚数</label>
        <div class="flex items-center gap-1">
          <button
            type="button"
            :class="stepButtonClass"
            :disabled="remainingTickets <= 0"
            aria-label="残り枚数を1枚減らす"
            @click="setRemainingTickets(remainingTickets - 1)"
          >
            −
          </button>
          <input
            id="remaining-tickets"
            type="number"
            inputmode="numeric"
            min="0"
            :max="MAX_TICKETS"
            step="1"
            :value="remainingTickets"
            class="w-16 rounded-md border border-gray-300 px-2 py-1 text-right dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
            @change="onChange"
          />
          <button
            type="button"
            :class="stepButtonClass"
            :disabled="remainingTickets >= MAX_TICKETS"
            aria-label="残り枚数を1枚増やす"
            @click="setRemainingTickets(remainingTickets + 1)"
          >
            ＋
          </button>
          <span class="ml-1">枚</span>
        </div>
      </div>
      <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
        記録上の使用済み: {{ usedTickets }}枚。ラップを計測しなかったチケットがあるなどで実際の残り枚数とずれたら、ここで合わせてください（記録は変わりません）。
      </p>
    </template>
    <p v-else class="text-xs text-gray-500 dark:text-gray-400">
      チケットモードに切り替えると、残りのチケット枚数を調整できます。
    </p>
  </div>
</template>
