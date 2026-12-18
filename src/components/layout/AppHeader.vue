<script setup lang="ts">
import { computed } from 'vue'
import type { MeasureMode } from '@/types/settings'
import { useDarkMode } from '@/composables/useDarkMode'
import { useMeasureMode } from '@/composables/useMeasureMode'
import { useStopwatch } from '@/composables/useStopwatch'
import { usePictureInPicture } from '@/composables/usePictureInPicture'

const emit = defineEmits<{ openSettings: []; openCalculator: [] }>()
const { mode, toggle } = useDarkMode()
const { mode: measureMode } = useMeasureMode()
const { isRunning, switchMode } = useStopwatch()
// 最前面ミニタイマーは Chrome / Edge(PC)のみ対応。対応していないブラウザではボタンを出さない
const { isSupported: pipSupported, pipWindow, toggle: togglePip } = usePictureInPicture()

const MEASURE_MODES: readonly { id: MeasureMode; label: string }[] = [
  { id: 'event', label: '通常' },
  { id: 'ticket', label: 'チケット' },
]

const modeIconClass = computed(() => (mode.value === 'dark' ? 'bi-moon-stars-fill' : 'bi-sun-fill'))
</script>

<template>
  <header class="flex items-center justify-between border-b border-gray-200 px-4 pb-1.5 pt-[calc(env(safe-area-inset-top)+0.375rem)] dark:border-gray-800">
    <h1 class="text-base font-extrabold tracking-tight text-indigo-600 dark:text-indigo-400">WIZARD TIMER</h1>
    <div
      class="flex gap-0.5 rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800"
      role="group"
      aria-label="計測モード"
      :title="isRunning ? '計測中は計測モードを切り替えられません' : '計測モード'"
    >
      <button
        v-for="m in MEASURE_MODES"
        :key="m.id"
        type="button"
        :aria-pressed="measureMode === m.id"
        :disabled="isRunning"
        class="h-7 whitespace-nowrap rounded-md px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed"
        :class="[
          measureMode === m.id
            ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300'
            : 'text-gray-500 dark:text-gray-400',
          { 'opacity-40': isRunning && measureMode !== m.id },
        ]"
        @click="switchMode(m.id)"
      >
        {{ m.label }}
      </button>
    </div>
    <div class="flex items-center gap-1">
      <button
        v-if="pipSupported"
        type="button"
        class="rounded-md px-2 py-1 text-base hover:bg-gray-100 dark:hover:bg-gray-700"
        :class="pipWindow ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-600 dark:text-gray-300'"
        :title="pipWindow ? 'ミニタイマーを閉じる' : 'ミニタイマー(常に最前面)を開く'"
        @click="togglePip"
      >
        <i class="bi" :class="pipWindow ? 'bi-pip-fill' : 'bi-pip'"></i>
      </button>
      <button
        type="button"
        class="rounded-md px-2 py-1 text-base text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
        :title="mode === 'dark' ? 'ダークモード(タップでライト)' : 'ライトモード(タップでダーク)'"
        @click="toggle"
      >
        <i class="bi" :class="modeIconClass"></i>
      </button>
      <button
        type="button"
        class="rounded-md px-2 py-1 text-base text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
        title="計算ツール"
        @click="emit('openCalculator')"
      >
        <i class="bi bi-calculator-fill"></i>
      </button>
      <button
        type="button"
        class="rounded-md px-2 py-1 text-base text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
        title="設定"
        @click="emit('openSettings')"
      >
        <i class="bi bi-gear-fill"></i>
      </button>
    </div>
  </header>
</template>
