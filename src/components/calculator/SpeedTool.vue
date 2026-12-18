<script setup lang="ts">
import { computed } from 'vue'
import LapTimeInput from './LapTimeInput.vue'
import ResultTable, { type ResultRow } from './ResultTable.vue'
import { useCalculator } from '@/composables/useCalculator'
import { useStopwatch } from '@/composables/useStopwatch'
import { exactLapsPerHour, extraLapIntervalHours, hourlyCarryOverMs, lapsPerHour, lapsPerTicket } from '@/utils/calculator'
import { STATS_COLORS } from '@/utils/statsDisplay'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'

/** 時速・チケット単価: ラップタイムから1時間あたり・チケット1枚あたりの周回数(ポイント)を出す */
const props = defineProps<{ pointsPerLap: number }>()
const { speedLapMs } = useCalculator()
const { remainingTickets } = useStopwatch()

const nf = new Intl.NumberFormat('ja-JP')
const nf1 = new Intl.NumberFormat('ja-JP', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('ja-JP', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** 周回数を主表示にするか、ポイントを主表示にして周回数を補足にするか */
function lapsRow(label: string, laps: number, colorClass: string, extraSub = ''): ResultRow {
  if (props.pointsPerLap > 0) {
    return { label, value: `${nf.format(laps * props.pointsPerLap)}pt`, sub: `（${nf.format(laps)}周${extraSub}）`, colorClass }
  }
  return { label, value: `${nf.format(laps)}周`, sub: extraSub ? `（${extraSub.replace(/^・/, '')}）` : '', colorClass }
}

const rows = computed<ResultRow[]>(() => {
  const lap = speedLapMs.value
  if (lap === null) return []
  const hourly = lapsPerHour(lap)
  const perTicket = lapsPerTicket(lap)
  // チケットの最後の周が1時間をどれだけ超えるか(短いほど時間のロスが少ない)
  const overSec = (perTicket * lap - TICKET_DURATION_MS) / 1000

  const result: ResultRow[] = [
    lapsRow('時速', hourly, STATS_COLORS.hourly, `・ペース${nf1.format(exactLapsPerHour(lap))}周`),
    {
      label: '1時間の余り',
      value: `${nf2.format(hourlyCarryOverMs(lap) / 1000)}秒`,
      sub: '（次の1時間に持ち越し）',
    },
  ]
  const interval = extraLapIntervalHours(lap)
  if (interval !== null) {
    result.push(lapsRow(`持ち越しで${hourly + 1}周`, hourly + 1, STATS_COLORS.maxHourly, `・約${nf1.format(interval)}時間に1回`))
  }
  result.push(
    lapsRow('チケット1枚', perTicket, STATS_COLORS.theoretical),
    { label: '1枚の超過時間', value: `${nf1.format(overSec)}秒`, sub: '（最後の周が1時間を超えた分）' },
  )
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
      時速では、回りきれなかった余りの時間は次の1時間に持ち越されます（周回はクリアした時刻の1時間に数えるため）。余りが1周分たまった時間は1周多くなります。
    </p>
  </div>
</template>
