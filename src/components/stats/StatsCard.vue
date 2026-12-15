<script setup lang="ts">
import { computed } from 'vue'
import type { StatsResult } from '@/types/stats'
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

const props = defineProps<{ stats: StatsResult }>()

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
