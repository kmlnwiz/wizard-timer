<script setup lang="ts">
import { computed } from 'vue'
import LapTimeInput from './LapTimeInput.vue'
import ResultTable, { type ResultRow } from './ResultTable.vue'
import { useCalculator } from '@/composables/useCalculator'
import { useStopwatch } from '@/composables/useStopwatch'
import { useSettings } from '@/composables/useSettings'
import { exactLapsPerHour, hourlyCarryOverMs, lapsPerHour, lapsPerTicket } from '@/utils/calculator'
import { STATS_COLORS } from '@/utils/statsDisplay'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'

/** 時速・チケット単価: ラップタイムから1時間あたり・チケット1枚あたりの周回数(ポイント)を出す */
const props = defineProps<{ pointsPerLap: number }>()
const { speedLapMs } = useCalculator()
const { remainingTickets } = useStopwatch()

const nf = new Intl.NumberFormat('ja-JP')
const nf1 = new Intl.NumberFormat('ja-JP', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('ja-JP', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const { settings } = useSettings()

/**
 * 周回数の行。設定の「時速・チケットの表示」に合わせてポイントか周回数を主表示にし、もう片方を併記する。
 * この画面のポイントは設定と別に変えられるので、ここが未入力なら周回数で表示する
 */
function lapsRow(label: string, laps: number, colorClass: string, extra: string | null = null): ResultRow {
  const ppl = props.pointsPerLap
  const ptText = ppl > 0 ? `${nf.format(laps * ppl)}pt` : null
  const lapText = `${nf.format(laps)}周`
  const usePt = settings.value.speedUnit === 'pt' && ptText !== null
  const parts = [usePt ? lapText : ptText, extra].filter((p): p is string => p !== null)
  return { label, value: usePt ? ptText : lapText, sub: parts.length ? `（${parts.join('・')}）` : '', colorClass }
}

const rows = computed<ResultRow[]>(() => {
  const lap = speedLapMs.value
  if (lap === null) return []
  const hourly = lapsPerHour(lap)
  const perTicket = lapsPerTicket(lap)
  // チケット1枚の内訳: 1時間の中で回りきる (周回数 − 1) 周と、最後の周に入ったときに残っている秒数
  const fullLaps = perTicket - 1
  const lastLapSec = (TICKET_DURATION_MS - fullLaps * lap) / 1000

  const result: ResultRow[] = [
    lapsRow('時速', hourly, STATS_COLORS.hourly, `ペース${nf1.format(exactLapsPerHour(lap))}周`),
    {
      label: '1時間の余り',
      value: `${nf2.format(hourlyCarryOverMs(lap) / 1000)}秒`,
      sub: '（次の1時間に持ち越し）',
    },
    lapsRow('チケット1枚', perTicket, STATS_COLORS.theoretical),
    {
      label: '1枚の詳細',
      value: `${nf.format(perTicket)}周`,
      sub: `（${nf.format(fullLaps)}周と+${nf2.format(lastLapSec)}秒）`,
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
    <p class="text-xs leading-relaxed text-gray-500 dark:text-gray-400">
      時速は1時間に収まった周回数（切り捨て）、チケット1枚は1時間を超える最後の周回まで数えた周回数（切り上げ）です。アプリの統計と同じ数え方です。<br />
      時速では、回りきれなかった余りの時間は次の1時間に持ち越されます（周回はクリアした時刻の1時間に数えるため）。
    </p>
  </div>
</template>
