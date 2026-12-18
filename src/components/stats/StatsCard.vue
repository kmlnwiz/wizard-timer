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
  formatHourlySpeed,
  formatAvgHourlySub,
  formatMaxHourlySub,
  formatTicketSub,
} from '@/utils/statsDisplay'

const props = defineProps<{ stats: StatsResult; pace?: PaceProjection | null }>()

const { mode, isTicketMode } = useMeasureMode()
const labels = computed(() => getStatsLabels(mode.value))

// 通常モードは時速(ポイント優先)、チケットモードは1枚あたりの周回数を主表示にする
const avgDisplay = computed(() => {
  const { avgPointsPerHour: points, avgPointsPerHourLapCount: count, showMaxHourly } = props.stats
  return isTicketMode.value
    ? { main: formatHourlySpeed(null, count, showMaxHourly ? 1 : 0), sub: formatTicketSub(points) }
    : { main: formatHourlySpeed(points, count, 1), sub: formatAvgHourlySub(points, count) }
})
const maxDisplay = computed(() => {
  const { maxPointsPerHour: points, maxPointsPerHourLapCount: count } = props.stats
  return isTicketMode.value
    ? { main: formatHourlySpeed(null, count), sub: formatTicketSub(points) }
    : { main: formatHourlySpeed(points, count), sub: formatMaxHourlySub(points, count) }
})

// ペースメーカー: 「このまま行くと何周(pt)か」と「もう1周増やすのに必要な平均ラップ」
const { settings } = useSettings()
const nf = new Intl.NumberFormat('ja-JP')
const paceDisplay = computed(() => {
  if (!props.pace) return null
  const { projectedLaps, plusOneMaxAvgMs, carryOverMs } = props.pace
  const ppl = settings.value.pointsPerLap
  // 通常モードはポイント設定時にpt、チケットモードは本体の表示に合わせて周回数で出す
  const projected = !isTicketMode.value && ppl > 0 ? `${nf.format(projectedLaps * ppl)}pt` : `${nf.format(projectedLaps)}周`
  return {
    projected: `このまま ${projected}`,
    carryOver: carryOverMs !== null ? `余り${(carryOverMs / 1000).toFixed(1)}秒` : null,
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
        <p
          v-if="paceDisplay?.carryOver"
          class="text-[10px] text-gray-500 dark:text-gray-400"
          title="この1時間で最後に回りきった周の後に残る時間。次の1時間に持ち越される"
        >
          <TabularDigits :text="paceDisplay.carryOver" />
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
