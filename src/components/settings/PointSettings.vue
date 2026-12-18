<script setup lang="ts">
import { useSettings } from '@/composables/useSettings'
import { DEFAULT_POINTS_PER_LAP } from '@/constants/defaultSettings'
import type { SpeedUnit } from '@/types/settings'

const { settings, setPointsPerLap, setSpeedUnit } = useSettings()

const UNIT_OPTIONS: readonly { id: SpeedUnit; label: string }[] = [
  { id: 'pt', label: 'ポイント' },
  { id: 'lap', label: '周回数' },
]

function onInput(e: Event): void {
  const value = Number((e.target as HTMLInputElement).value)
  setPointsPerLap(Number.isFinite(value) && value >= 0 ? value : 0)
}
</script>

<template>
  <div>
    <h3 class="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-200">ポイント設定</h3>
    <label class="flex items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
      1周あたりのポイント
      <input
        type="number"
        min="0"
        step="1"
        :value="settings.pointsPerLap || ''"
        placeholder="未設定"
        class="w-24 rounded-md border border-gray-300 px-2 py-1 text-right dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
        @input="onInput"
      />
    </label>
    <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
      既定は{{ DEFAULT_POINTS_PER_LAP.toLocaleString('ja-JP') }}pt。空欄にすると周回数だけで表示します。
    </p>

    <div class="mt-3 flex items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
      <span>時速・チケットの表示</span>
      <div class="flex gap-0.5 rounded-lg bg-gray-100 p-0.5 dark:bg-gray-900" role="group" aria-label="時速・チケットの表示">
        <button
          v-for="o in UNIT_OPTIONS"
          :key="o.id"
          type="button"
          :aria-pressed="settings.speedUnit === o.id"
          class="h-7 whitespace-nowrap rounded-md px-2.5 text-xs font-bold transition-colors"
          :class="
            settings.speedUnit === o.id
              ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300'
              : 'text-gray-500 dark:text-gray-400'
          "
          @click="setSpeedUnit(o.id)"
        >
          {{ o.label }}
        </button>
      </div>
    </div>
    <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
      選んだ方を大きく表示し、もう片方をかっこ内に併記します（統計・サマリ・グラフ・計算ツール）。
    </p>
  </div>
</template>
