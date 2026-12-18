<script setup lang="ts">
import { computed } from 'vue'
import NumberInput from './NumberInput.vue'
import UnitToggle from './UnitToggle.vue'
import ResultTable, { type ResultRow } from './ResultTable.vue'
import { useCalculator } from '@/composables/useCalculator'
import { hourlyCarryOverMs, maxLapForHourly, maxLapForTicket, targetToLaps } from '@/utils/calculator'
import { formatLapDuration } from '@/utils/time'
import { STATS_COLORS, SPEED_UNIT_SUFFIX, formatLapCount, formatNumber, formatPoints } from '@/utils/statsDisplay'

/** 必要ラップの逆算: 1時間・チケット1枚で目標を出すには1周何秒以内で回ればよいかを出す */
const props = defineProps<{ pointsPerLap: number }>()
const { requiredTarget, requiredUnit } = useCalculator()

const unitLabel = computed(() => SPEED_UNIT_SUFFIX[requiredUnit.value])

const rows = computed<ResultRow[]>(() => {
  const target = requiredTarget.value
  if (target === null || target <= 0) return []
  const ppl = props.pointsPerLap
  const laps = targetToLaps(target, requiredUnit.value, ppl)

  const hourlyLap = maxLapForHourly(laps)
  const ticketLap = maxLapForTicket(laps)
  return [
    { label: '必要な周回数', value: formatLapCount(laps), sub: ppl > 0 ? `（${formatPoints(laps * ppl)}）` : '' },
    {
      label: '時速で出すには',
      value: hourlyLap !== null ? `${formatLapDuration(hourlyLap)} 以内` : '--',
      // このラップちょうどで回ったときに次の1時間へ持ち越す時間
      sub: hourlyLap !== null ? `（余り${formatNumber(hourlyCarryOverMs(hourlyLap) / 1000, 2)}秒）` : '',
      colorClass: STATS_COLORS.hourly,
    },
    {
      label: 'チケット1枚で出すには',
      value: ticketLap !== null ? `${formatLapDuration(ticketLap)} 以内` : 'どのラップでも達成',
      colorClass: STATS_COLORS.theoretical,
    },
  ]
})
</script>

<template>
  <div class="space-y-3">
    <UnitToggle v-model="requiredUnit" :points-per-lap="pointsPerLap" />
    <NumberInput v-model="requiredTarget" label="1時間（1枚）で出したい値" :unit="unitLabel" />
    <ResultTable v-if="rows.length" :rows="rows" />
    <p class="text-xs leading-relaxed text-gray-500 dark:text-gray-400">
      チケット1枚は1時間を超える最後の周回も数えるため、時速より1周分ゆるいラップで同じ周回数になります。ラップは1/100秒単位で、表示のタイム以内なら目標に届きます。
    </p>
  </div>
</template>
