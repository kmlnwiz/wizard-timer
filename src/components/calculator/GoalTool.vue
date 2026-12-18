<script setup lang="ts">
import { computed } from 'vue'
import LapTimeInput from './LapTimeInput.vue'
import NumberInput from './NumberInput.vue'
import UnitToggle from './UnitToggle.vue'
import ResultTable, { type ResultRow } from './ResultTable.vue'
import { useCalculator } from '@/composables/useCalculator'
import { useStopwatch } from '@/composables/useStopwatch'
import { lapsPerTicket, targetToLaps } from '@/utils/calculator'
import { formatHoursMinutesSeconds } from '@/utils/time'
import { STATS_COLORS, SPEED_UNIT_SUFFIX, formatLapCount, formatNumber, formatPoints } from '@/utils/statsDisplay'

/** 目標の逆算: 目標まであと何周・何時間・何枚かを出す */
const props = defineProps<{ pointsPerLap: number }>()
const { goalTarget, goalCurrent, goalUnit, goalLapMs } = useCalculator()
const { remainingTickets } = useStopwatch()

const unitLabel = computed(() => SPEED_UNIT_SUFFIX[goalUnit.value])

const rows = computed<ResultRow[]>(() => {
  const target = goalTarget.value
  if (target === null) return []
  const remaining = target - (goalCurrent.value ?? 0)
  if (remaining <= 0) return [{ label: '目標まで', value: '達成済み', colorClass: STATS_COLORS.fastest }]

  const ppl = props.pointsPerLap
  const laps = targetToLaps(remaining, goalUnit.value, ppl)
  const result: ResultRow[] = [
    { label: '目標まで', value: `${formatNumber(remaining)}${unitLabel.value}` },
    {
      label: '必要な周回数',
      value: formatLapCount(laps),
      sub: ppl > 0 ? `（${formatPoints(laps * ppl)}）` : '',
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
      value: formatHoursMinutesSeconds(laps * lap),
      colorClass: STATS_COLORS.theoretical,
    },
    {
      label: '必要なチケット',
      value: `${formatNumber(tickets)}枚`,
      sub:
        ticketShort > 0
          ? `（残り${remainingTickets.value}枚では${formatNumber(ticketShort)}枚不足）`
          : `（残り${remainingTickets.value}枚で足りる）`,
      colorClass: ticketShort > 0 ? STATS_COLORS.slowest : STATS_COLORS.fastest,
    },
  )
  return result
})
</script>

<template>
  <div class="space-y-3">
    <UnitToggle v-model="goalUnit" :points-per-lap="pointsPerLap" />
    <NumberInput v-model="goalTarget" label="目標" :unit="unitLabel" />
    <NumberInput v-model="goalCurrent" label="いまの値" :unit="unitLabel" placeholder="0" />
    <LapTimeInput v-model="goalLapMs" label="ラップタイム" />
    <ResultTable v-if="rows.length" :rows="rows" />
    <p class="text-xs leading-relaxed text-gray-500 dark:text-gray-400">
      必要な時間は休まず回り続けた場合の時間です。チケットは1枚で1時間を超える周回まで回る前提で数えます。
    </p>
  </div>
</template>
