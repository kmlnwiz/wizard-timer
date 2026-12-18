<script setup lang="ts">
import { computed } from 'vue'
import LapTimeInput from './LapTimeInput.vue'
import ResultTable, { type ResultRow } from './ResultTable.vue'
import { useCalculator } from '@/composables/useCalculator'
import { useStopwatch } from '@/composables/useStopwatch'
import { useSettings } from '@/composables/useSettings'
import { exactLapsPerHour, hourlyCarryOverMs, lapsPerHour, lapsPerTicket } from '@/utils/calculator'
import { STATS_COLORS, formatLapCount, formatNumber, formatSpeedDisplay } from '@/utils/statsDisplay'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'

/** 時速・チケット単価: ラップタイムから1時間あたり・チケット1枚あたりの周回数(ポイント)を出す */
const props = defineProps<{ pointsPerLap: number }>()
const { speedLapMs } = useCalculator()
const { remainingTickets } = useStopwatch()
const { settings } = useSettings()

/**
 * 周回数の行。設定の「時速・チケットの表示」に合わせてポイントか周回数を主表示にし、もう片方を併記する。
 * この画面のポイントは設定と別に変えられるので、設定の speedUnit ではなく生の単位とこの画面のポイントで判定する
 */
function lapsRow(label: string, laps: number, colorClass: string, note: string | null = null): ResultRow {
  const points = props.pointsPerLap > 0 ? laps * props.pointsPerLap : null
  const { main, sub } = formatSpeedDisplay(points, laps, settings.value.speedUnit, { note })
  return { label, value: main, sub, colorClass }
}

const rows = computed<ResultRow[]>(() => {
  const lap = speedLapMs.value
  if (lap === null) return []
  const perTicket = lapsPerTicket(lap)
  // チケット1枚の内訳: 1時間の中で回りきる (周回数 − 1) 周と、最後の周に入ったときに残っている秒数
  const fullLaps = perTicket - 1
  const lastLapSec = (TICKET_DURATION_MS - fullLaps * lap) / 1000

  const result: ResultRow[] = [
    lapsRow('時速', lapsPerHour(lap), STATS_COLORS.hourly, `ペース${formatNumber(exactLapsPerHour(lap), 1)}周`),
    {
      label: '1時間の余り',
      value: `${formatNumber(hourlyCarryOverMs(lap) / 1000, 2)}秒`,
    },
    lapsRow('チケット1枚', perTicket, STATS_COLORS.theoretical),
    {
      label: '1枚の詳細',
      value: formatLapCount(perTicket),
      sub: `（${formatLapCount(fullLaps)}と+${formatNumber(lastLapSec, 2)}秒）`,
    },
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
