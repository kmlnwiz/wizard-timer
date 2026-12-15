import type { LapRecord } from '@/types/lap'

export interface LapAggregate {
  totalElapsedMs: number
  averageLapMs: number | null
  fastestLapMs: number | null
  slowestLapMs: number | null
}

/** ラップが数千件規模でも重くならないよう、合計・平均・最速・最遅を1回の走査で求める */
export function aggregateLaps(laps: readonly LapRecord[]): LapAggregate {
  if (laps.length === 0) return { totalElapsedMs: 0, averageLapMs: null, fastestLapMs: null, slowestLapMs: null }
  // Math.min(...array) のスプレッドは大配列で低速・スタック溢れの恐れがあるため使わない。
  let sum = 0
  let min = Infinity
  let max = -Infinity
  for (const l of laps) {
    sum += l.lapDurationMs
    if (l.lapDurationMs < min) min = l.lapDurationMs
    if (l.lapDurationMs > max) max = l.lapDurationMs
  }
  return { totalElapsedMs: sum, averageLapMs: sum / laps.length, fastestLapMs: min, slowestLapMs: max }
}
