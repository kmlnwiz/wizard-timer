<script setup lang="ts">
import { computed } from 'vue'
import LapTimeInput from './LapTimeInput.vue'
import ResultTable, { type ResultRow } from './ResultTable.vue'
import { useCalculator } from '@/composables/useCalculator'
import { useStopwatch } from '@/composables/useStopwatch'
import { useSettings } from '@/composables/useSettings'
import { hourlyCarryOverMs, lapsPerHour, lapsPerTicket } from '@/utils/calculator'
import { STATS_COLORS, formatSpeedDisplay, type SpeedDisplayOptions } from '@/utils/statsDisplay'

/** 時速・チケット単価: ラップタイムから1時間あたり・チケット1枚あたりの周回数(ポイント)を出す */
const props = defineProps<{ pointsPerLap: number }>()
const { speedLapMs } = useCalculator()
const { remainingTickets } = useStopwatch()
const { settings } = useSettings()

/**
 * 周回数の行。設定の「時速・チケットの表示」に合わせてポイントか周回数を主表示にし、もう片方を併記する。
 * この画面のポイントは設定と別に変えられるので、設定の speedUnit ではなく生の単位とこの画面のポイントで判定する
 */
function lapsRow(label: string, laps: number, colorClass: string, options: SpeedDisplayOptions = {}): ResultRow {
  const points = props.pointsPerLap > 0 ? laps * props.pointsPerLap : null
  const { main, sub } = formatSpeedDisplay(points, laps, settings.value.speedUnit, options)
  return { label, value: main, sub, colorClass }
}

const rows = computed<ResultRow[]>(() => {
  const lap = speedLapMs.value
  if (lap === null) return []
  const perTicket = lapsPerTicket(lap)

  const result: ResultRow[] = [
    // 時速は「43周+11.65秒」の形で、1時間の余り(次の1時間に持ち越す時間)を周回数に添える。
    // チケットの最後の周に入るときの残り時間もこの余りと同じになる
    lapsRow('時速', lapsPerHour(lap), STATS_COLORS.hourly, {
      remainderSec: hourlyCarryOverMs(lap) / 1000,
      remainderFractionDigits: 2,
    }),
    lapsRow('チケット1枚', perTicket, STATS_COLORS.theoretical),
  ]
  if (remainingTickets.value > 0) {
    result.push(lapsRow(`残り${remainingTickets.value}枚で`, perTicket * remainingTickets.value, STATS_COLORS.neutral))
  }
  return result
})
</script>

<template>
  <div class="space-y-3">
    <LapTimeInput v-model="speedLapMs" label="ラップタイム" />
    <ResultTable v-if="rows.length" :rows="rows" />
  </div>
</template>
