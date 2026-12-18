<script setup lang="ts">
import { computed } from 'vue'
import type { StatsResult } from '@/types/stats'
import type { PaceProjection } from '@/utils/pacemaker'
import { useSettings } from '@/composables/useSettings'
import { useMeasureMode } from '@/composables/useMeasureMode'
import { formatJstHm } from '@/utils/time'
import TabularDigits from '@/components/ui/TabularDigits.vue'
import {
  getStatsLabels,
  STATS_COLORS,
  formatLapTime,
  formatSpeedDisplay,
} from '@/utils/statsDisplay'

const props = defineProps<{ stats: StatsResult; pace?: PaceProjection | null }>()

const { mode, isTicketMode } = useMeasureMode()
const { settings, speedUnit } = useSettings()
const labels = computed(() => getStatsLabels(mode.value, speedUnit.value))

// 時速(チケットは1枚あたり)は設定の単位で主表示し、もう片方をかっこ内に併記する
const avgDisplay = computed(() => {
  const { avgPointsPerHour: points, avgPointsPerHourLapCount: count } = props.stats
  // ラップ統計の周回数は整数で表示する(平均の小数はサマリで確認できる)
  return formatSpeedDisplay(points, count, speedUnit.value)
})
const maxDisplay = computed(() => {
  const { maxPointsPerHour: points, maxPointsPerHourLapCount: count } = props.stats
  return formatSpeedDisplay(points, count, speedUnit.value)
})

// ペースメーカー: 「このまま行くと何周(pt)ペースか」と「もう1周増やすのに必要な平均ラップ」
const nf = new Intl.NumberFormat('ja-JP')
const paceDisplay = computed(() => {
  if (!props.pace) return null
  const { projectedLaps, plusOneMaxAvgMs } = props.pace
  // 設定の「時速・チケットの表示」に合わせてポイントか周回数で出す
  const projected =
    speedUnit.value === 'pt'
      ? `${nf.format(projectedLaps * settings.value.pointsPerLap)}pt`
      : `${nf.format(projectedLaps)}周`
  return {
    projected: `${projected}ペース`,
    plusOne: plusOneMaxAvgMs !== null ? `+1周: ${formatLapTime(plusOneMaxAvgMs)}以内` : null,
  }
})

const periodLabel = computed(() => {
  if (props.stats.periodStartMs === null || props.stats.periodEndMs === null) return null
  return `${formatJstHm(new Date(props.stats.periodStartMs))}〜${formatJstHm(new Date(props.stats.periodEndMs))}`
})
</script>

<template>
  <div class="border-b border-gray-100 py-1 text-sm dark:border-gray-800">
    <div class="mb-1 text-gray-500 dark:text-gray-400">
      {{ stats.rangeLabel }}
      <span v-if="periodLabel" class="text-[11px] text-gray-500 dark:text-gray-400">{{ periodLabel }}</span>
    </div>
    <div class="flex items-start justify-between gap-1 text-center">
      <div class="flex-1">
        <p class="text-[11px] text-gray-500 dark:text-gray-400">{{ labels.averageLap }}</p>
        <p class="font-semibold" :class="STATS_COLORS.neutral">
          <TabularDigits :text="formatLapTime(stats.averageLapMs)" />
        </p>
        <p
          v-if="paceDisplay?.plusOne"
          class="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"
          title="もう1周増やすには、計測中の周を含む残りの周をこの平均ラップ以内で回る"
        >
          <TabularDigits :text="paceDisplay.plusOne" />
        </p>
      </div>
      <div class="flex-1">
        <p class="text-[11px] text-gray-500 dark:text-gray-400">{{ labels.fastestLap }}</p>
        <p class="font-semibold" :class="STATS_COLORS.fastest">
          <TabularDigits :text="formatLapTime(stats.fastestLapMs)" />
        </p>
      </div>
      <div class="flex-1">
        <p class="text-[11px] text-gray-500 dark:text-gray-400">
          {{ stats.showMaxHourly ? labels.avgHourly : labels.hourly }}
        </p>
        <p class="font-semibold" :class="STATS_COLORS.neutral">
          <TabularDigits :text="avgDisplay.main" />
          <span class="text-[10px] font-normal text-gray-500 dark:text-gray-400">{{ avgDisplay.sub }}</span>
        </p>
        <p
          v-if="paceDisplay"
          class="text-[10px] font-semibold"
          :class="STATS_COLORS.theoretical"
          :title="isTicketMode ? 'いまの平均ラップのまま回ったときのこのチケットの周回数' : 'いまの平均ラップのまま回ったときのこの1時間の時速'"
        >
          <TabularDigits :text="paceDisplay.projected" />
        </p>

      </div>
      <div v-if="stats.showMaxHourly" class="flex-1">
        <p class="text-[11px] text-gray-500 dark:text-gray-400">{{ labels.maxHourly }}</p>
        <p class="font-semibold" :class="STATS_COLORS.maxHourly">
          <TabularDigits :text="maxDisplay.main" />
          <span class="text-[10px] font-normal text-gray-500 dark:text-gray-400">{{ maxDisplay.sub }}</span>
        </p>
      </div>
    </div>
  </div>
</template>
