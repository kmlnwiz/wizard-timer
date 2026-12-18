<script setup lang="ts">
import { computed } from 'vue'
import LapTimeInput from './LapTimeInput.vue'
import { useCalculator } from '@/composables/useCalculator'
import { exactLapsPerHour, hourlyCarryOverMs, lapsPerHour, lapsPerTicket } from '@/utils/calculator'
import { formatLapDuration } from '@/utils/time'
import { formatNumber } from '@/utils/statsDisplay'

/** 速度比較: 2つのラップタイムで時速・1枚あたりの差を出す(B - A) */
const props = defineProps<{ pointsPerLap: number }>()
const { compareLapAMs, compareLapBMs } = useCalculator()

/** 符号付きの差(+3周 / −5.00秒 / ±0周) */
const signed = (n: number, suffix: string, digits = 0) =>
  `${n > 0 ? '+' : n < 0 ? '−' : '±'}${formatNumber(Math.abs(n), digits)}${suffix}`

interface CompareRow {
  label: string
  a: string
  b: string
  diff: string
  /** B が A より有利なら正(緑)、不利なら負(赤) */
  sign: number
}

const rows = computed<CompareRow[]>(() => {
  const a = compareLapAMs.value
  const b = compareLapBMs.value
  if (a === null || b === null) return []
  const ppl = props.pointsPerLap

  const countRows = (label: string, fn: (lap: number) => number): CompareRow[] => {
    const ca = fn(a)
    const cb = fn(b)
    const list: CompareRow[] = [
      { label: `${label}(周)`, a: formatNumber(ca), b: formatNumber(cb), diff: signed(cb - ca, '周'), sign: cb - ca },
    ]
    if (ppl > 0) {
      list.push({
        label: `${label}(pt)`,
        a: formatNumber(ca * ppl),
        b: formatNumber(cb * ppl),
        diff: signed((cb - ca) * ppl, 'pt'),
        sign: cb - ca,
      })
    }
    return list
  }

  const paceA = exactLapsPerHour(a)
  const paceB = exactLapsPerHour(b)
  return [
    { label: 'ラップ', a: formatLapDuration(a), b: formatLapDuration(b), diff: signed((b - a) / 1000, '秒', 2), sign: a - b },
    ...countRows('時速', lapsPerHour),
    {
      // 余りは多い少ないで優劣が決まらない(次の1時間に持ち越す)ので色を付けない
      label: '1時間の余り',
      a: `${formatNumber(hourlyCarryOverMs(a) / 1000, 2)}秒`,
      b: `${formatNumber(hourlyCarryOverMs(b) / 1000, 2)}秒`,
      diff: signed((hourlyCarryOverMs(b) - hourlyCarryOverMs(a)) / 1000, '秒', 2),
      sign: 0,
    },
    ...countRows('1枚', lapsPerTicket),
    {
      label: 'ペース',
      a: formatNumber(paceA, 1),
      b: formatNumber(paceB, 1),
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
    <LapTimeInput v-model="compareLapAMs" label="A（いまのラップ）" />
    <LapTimeInput v-model="compareLapBMs" label="B（比べるラップ）" />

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
          <td class="py-2 text-right text-gray-900 dark:text-gray-100">{{ row.a }}</td>
          <td class="py-2 text-right text-gray-900 dark:text-gray-100">{{ row.b }}</td>
          <td class="py-2 text-right font-bold" :class="diffClass(row.sign)">{{ row.diff }}</td>
        </tr>
      </tbody>
    </table>
    <p class="text-xs leading-relaxed text-gray-500 dark:text-gray-400">
      ペースは1時間あたりの周回数（小数）で、差は何%速くなるかです。時速・1枚は周回数の切り捨て・切り上げがあるため、数秒の差では変わらないこともあります。
    </p>
  </div>
</template>
