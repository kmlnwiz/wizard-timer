<script setup lang="ts">
import { computed } from 'vue'
import { useSettings } from '@/composables/useSettings'
import { DEFAULT_POINTS_PER_LAP } from '@/constants/defaultSettings'
import type { SpeedUnit } from '@/types/settings'
import SegmentedControl, { type SegmentOption } from '@/components/ui/SegmentedControl.vue'
import { formatPoints } from '@/utils/statsDisplay'

const { settings, setPointsPerLap, setSpeedUnit } = useSettings()

const UNIT_OPTIONS: readonly SegmentOption<SpeedUnit>[] = [
  { value: 'pt', label: 'ポイント' },
  { value: 'lap', label: '周回数' },
]

const speedUnit = computed({
  get: () => settings.value.speedUnit,
  set: setSpeedUnit,
})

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
      既定は{{ formatPoints(DEFAULT_POINTS_PER_LAP) }}。空欄にすると周回数だけで表示します。
    </p>

    <div class="mt-3 flex items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
      <span>時速・チケットの表示</span>
      <SegmentedControl
        v-model="speedUnit"
        :options="UNIT_OPTIONS"
        aria-label="時速・チケットの表示"
        track-class="bg-gray-100 dark:bg-gray-900"
      />
    </div>
    <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
      選んだ方を大きく表示し、もう片方をかっこ内に併記します（統計・サマリ・グラフ・計算ツール）。
    </p>
  </div>
</template>
