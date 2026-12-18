<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import LapTimeInput from './LapTimeInput.vue'
import NumberInput from './NumberInput.vue'
import UnitToggle from './UnitToggle.vue'
import ResultTable, { type ResultRow } from './ResultTable.vue'
import { useCalculator } from '@/composables/useCalculator'
import { useStopwatch } from '@/composables/useStopwatch'
import { lapsPerTicket } from '@/utils/calculator'
import { STATS_COLORS } from '@/utils/statsDisplay'

/** 目標の逆算: 目標まであと何周・何時間・何枚かを出す */
const props = defineProps<{ pointsPerLap: number }>()
const { goalTarget, goalCurrent, goalUnit, goalLapMs } = useCalculator()
const { remainingTickets } = useStopwatch()

const pointsEnabled = computed(() => props.pointsPerLap > 0)
// ポイント未設定ではポイント指定ができないので周回数に切り替える
watchEffect(() => {
  if (!pointsEnabled.value) goalUnit.value = 'lap'
})

const unitLabel = computed(() => (goalUnit.value === 'pt' ? 'pt' : '周'))
const nf = new Intl.NumberFormat('ja-JP')

/** ms を「N時間M分S秒」に整形する */
function formatDuration(ms: number): string {
  const totalSec = Math.ceil(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return h > 0 ? `${h}時間${m}分${s}秒` : `${m}分${s}秒`
}

const rows = computed<ResultRow[]>(() => {
  const target = goalTarget.value
  if (target === null) return []
  const remaining = target - (goalCurrent.value ?? 0)
  if (remaining <= 0) return [{ label: '目標まで', value: '達成済み', colorClass: STATS_COLORS.fastest }]

  const ppl = props.pointsPerLap
  // ポイント指定なら1周のポイントで割って周回数にする(端数は1周分として切り上げ)
  const laps = goalUnit.value === 'pt' ? Math.ceil(remaining / ppl) : Math.ceil(remaining)
  const result: ResultRow[] = [
    { label: '目標まで', value: `${nf.format(remaining)}${unitLabel.value}` },
    {
      label: '必要な周回数',
      value: `${nf.format(laps)}周`,
      sub: ppl > 0 ? `（${nf.format(laps * ppl)}pt）` : '',
      colorClass: STATS_COLORS.hourly,
    },
  ]

  const lap = goalLapMs.value
  if (lap === null) return result

  const perTicket = lapsPerTicket(lap)
  const tickets = Math.ceil(laps / perTicket)
  const ticketShort = tickets - remainingTickets.value

  result.push(
    {
      label: '必要な時間',
      value: formatDuration(laps * lap),
      colorClass: STATS_COLORS.theoretical,
    },
    {
      label: '必要なチケット',
      value: `${nf.format(tickets)}枚`,
      sub:
        ticketShort > 0
          ? `（残り${remainingTickets.value}枚では${nf.format(ticketShort)}枚不足）`
          : `（残り${remainingTickets.value}枚で足りる）`,
      colorClass: ticketShort > 0 ? STATS_COLORS.slowest : STATS_COLORS.fastest,
    },
  )
  return result
})
</script>

<template>
  <div class="space-y-3">
    <UnitToggle v-model="goalUnit" :points-enabled="pointsEnabled" />
    <NumberInput v-model="goalTarget" label="目標" :unit="unitLabel" />
    <NumberInput v-model="goalCurrent" label="いまの値" :unit="unitLabel" placeholder="0" />
    <LapTimeInput v-model="goalLapMs" label="ラップタイム" />
    <ResultTable v-if="rows.length" :rows="rows" />
    <p class="text-xs leading-relaxed text-gray-500 dark:text-gray-400">
      必要な時間は休まず回り続けた場合の時間です。チケットは1枚で1時間を超える周回まで回る前提で数えます。
    </p>
  </div>
</template>
