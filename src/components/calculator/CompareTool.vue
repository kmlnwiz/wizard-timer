<script setup lang="ts">
import { computed } from 'vue'
import LapTimeInput from './LapTimeInput.vue'
import { useCalculator } from '@/composables/useCalculator'
import { useSettings } from '@/composables/useSettings'
import { exactLapsPerHour, hourlyCarryOverMs, lapsPerHour, lapsPerTicket } from '@/utils/calculator'
import { formatLapDuration } from '@/utils/time'
import { formatNumber, formatSpeedDisplay, type SpeedDisplayOptions } from '@/utils/statsDisplay'

/** 速度比較: 2つのラップタイムで時速・1枚あたりの差を出す(B - A) */
const props = defineProps<{ pointsPerLap: number }>()
const { compareLapAMs, compareLapBMs } = useCalculator()
const { settings } = useSettings()

/** 符号付きの差(+3周 / −5.00秒 / ±0周) */
const signed = (n: number, suffix: string, digits = 0) =>
  `${n > 0 ? '+' : n < 0 ? '−' : '±'}${formatNumber(Math.abs(n), digits)}${suffix}`

/** 表の1マス。main が主表示、sub はその下に小さく出す併記 */
interface Cell {
  main: string
  sub?: string
}

interface CompareRow {
  label: string
  a: Cell
  b: Cell
  diff: string
  /** B が A より有利なら正(緑)、不利なら負(赤) */
  sign: number
}

const rows = computed<CompareRow[]>(() => {
  const a = compareLapAMs.value
  const b = compareLapBMs.value
  if (a === null || b === null) return []
  const ppl = props.pointsPerLap
  // 時速・チケットの表示の設定に合わせ、ポイントか周回数の片方を主表示にして、もう片方を下に添える
  const usePt = settings.value.speedUnit === 'pt' && ppl > 0

  const countRow = (label: string, count: (lap: number) => number, options?: (lap: number) => SpeedDisplayOptions): CompareRow => {
    const cell = (lap: number): Cell => {
      const n = count(lap)
      const { main, subPlain } = formatSpeedDisplay(ppl > 0 ? n * ppl : null, n, settings.value.speedUnit, options?.(lap))
      return { main, sub: subPlain }
    }
    const d = count(b) - count(a)
    return { label, a: cell(a), b: cell(b), diff: usePt ? signed(d * ppl, 'pt') : signed(d, '周'), sign: d }
  }

  const paceA = exactLapsPerHour(a)
  const paceB = exactLapsPerHour(b)
  return [
    {
      label: 'ラップ',
      a: { main: formatLapDuration(a) },
      b: { main: formatLapDuration(b) },
      diff: signed((b - a) / 1000, '秒', 2),
      sign: a - b,
    },
    // 時速は「40周+30.00秒」の形で1時間の余り(次の1時間に持ち越す時間)を添える
    countRow('時速', lapsPerHour, (lap) => ({ remainderSec: hourlyCarryOverMs(lap) / 1000, remainderFractionDigits: 2 })),
    countRow('1枚', lapsPerTicket),
    {
      label: 'ペース',
      a: { main: formatNumber(paceA, 1) },
      b: { main: formatNumber(paceB, 1) },
      diff: signed((paceB / paceA - 1) * 100, '%', 1),
      sign: paceB - paceA,
    },
  ]
})

function diffClass(sign: number): string {
  if (sign > 0) return 'text-emerald-600 dark:text-emerald-400'
  if (sign < 0) return 'text-red-600 dark:text-red-400'
  return 'text-gray-500 dark:text-gray-400'
}
</script>

<template>
  <div class="space-y-3">
    <LapTimeInput v-model="compareLapAMs" label="ラップA" />
    <LapTimeInput v-model="compareLapBMs" label="ラップB" />

    <table v-if="rows.length" class="selectable w-full text-sm">
      <thead>
        <tr class="border-b border-gray-200 text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
          <th class="py-1 text-left font-normal"></th>
          <th class="py-1 text-right font-normal">A</th>
          <th class="py-1 text-right font-normal">B</th>
          <th class="py-1 text-right font-normal">差（B−A）</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
        <tr v-for="row in rows" :key="row.label">
          <th class="py-2 text-left font-normal text-gray-600 dark:text-gray-300">{{ row.label }}</th>
          <td class="py-2 text-right text-gray-900 dark:text-gray-100">
            {{ row.a.main }}
            <span v-if="row.a.sub" class="block text-[10px] text-gray-500 dark:text-gray-400">{{ row.a.sub }}</span>
          </td>
          <td class="py-2 text-right text-gray-900 dark:text-gray-100">
            {{ row.b.main }}
            <span v-if="row.b.sub" class="block text-[10px] text-gray-500 dark:text-gray-400">{{ row.b.sub }}</span>
          </td>
          <td class="py-2 text-right font-bold" :class="diffClass(row.sign)">{{ row.diff }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
