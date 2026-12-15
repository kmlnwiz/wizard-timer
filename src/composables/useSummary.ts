import { computed } from 'vue'
import { useLapHistory } from './useLapHistory'
import { useMeasureMode } from './useMeasureMode'
import { useSettings } from './useSettings'
import { computeLapSlotCounts, computePointsPerHourStats } from '@/utils/lapSlots'
import { computeTicketCounts } from '@/utils/tickets'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'

const HOUR_MS = 60 * 60 * 1000

export interface SummaryResult {
  totalElapsedMs: number
  /** 記録した総ラップ数 */
  totalLapCount: number
  /** 1時間を計測し終えたチケットの枚数。通常モードではnull */
  completedTicketCount: number | null
  averageLapMs: number | null
  fastestLapMs: number | null
  slowestLapMs: number | null
  /** 各時間枠の実測周回数(切り捨て) × ポイント の最大値。ポイント未設定ならnull */
  maxPointsPerHour: number | null
  maxPointsPerHourLapCount: number | null
  /** 最高時速を記録した枠の数(記録回数)。ラップが無ければnull */
  maxPointsPerHourRecordCount: number | null
  /** 各時間枠の実測周回数(切り捨て) × ポイント の平均値。ポイント未設定ならnull */
  avgPointsPerHour: number | null
  avgPointsPerHourLapCount: number | null
  /**
   * 最速ラップのペースで1時間回り続けた場合の周回数。ラップが無ければnull。
   * 通常モードは小数、チケットモードは1時間を超える周回まで数えるため切り上げた整数。
   */
  theoreticalLapCount: number | null
  /** 理論周回数(切り捨て) × ポイント。ポイント未設定ならnull */
  theoreticalPointsPerHour: number | null
}

export interface HourlyLapCount {
  hourLabel: string
  count: number
  /** 枠内の平均ラップタイム(ms)。0件はnull */
  avgLapMs: number | null
}

export function useSummary() {
  const { laps } = useLapHistory()
  const { settings } = useSettings()

  const { isTicketMode } = useMeasureMode()

  const tickets = computed(() => (isTicketMode.value ? computeTicketCounts(laps.value) : []))
  const completedTickets = computed(() => tickets.value.filter((t) => t.isComplete))
  // グラフの横軸。通常モードは1時間ごとの実測枠、チケットモードはチケット1枚ごと
  const lapSlots = computed(() => (isTicketMode.value ? tickets.value : computeLapSlotCounts(laps.value)))

  const hourlyLapCounts = computed<HourlyLapCount[]>(() =>
    lapSlots.value.map((slot) => ({ hourLabel: slot.label, count: slot.count, avgLapMs: slot.avgLapMs })),
  )

  const summary = computed<SummaryResult>(() => {
    const completedTicketCount = isTicketMode.value ? completedTickets.value.length : null
    const totalElapsedMs = laps.value.reduce((sum, l) => sum + l.lapDurationMs, 0)

    if (laps.value.length === 0) {
      return {
        totalElapsedMs,
        totalLapCount: 0,
        completedTicketCount,
        averageLapMs: null,
        fastestLapMs: null,
        slowestLapMs: null,
        maxPointsPerHour: null,
        maxPointsPerHourLapCount: null,
        maxPointsPerHourRecordCount: null,
        avgPointsPerHour: null,
        avgPointsPerHourLapCount: null,
        theoreticalLapCount: null,
        theoreticalPointsPerHour: null,
      }
    }

    // 大配列でのスプレッド(Math.min(...))を避け、1回の走査で平均・最速・最遅を求める
    let sum = 0
    let fastestLapMs = Infinity
    let slowestLapMs = -Infinity
    for (const l of laps.value) {
      sum += l.lapDurationMs
      if (l.lapDurationMs < fastestLapMs) fastestLapMs = l.lapDurationMs
      if (l.lapDurationMs > slowestLapMs) slowestLapMs = l.lapDurationMs
    }
    const averageLapMs = sum / laps.value.length

    const pointsStats = computePointsPerHourStats(
      isTicketMode.value ? completedTickets.value : lapSlots.value,
      null,
      null,
      settings.value.pointsPerLap,
    )

    const pointsPerLap = settings.value.pointsPerLap
    let theoreticalLapCount: number | null = null
    if (fastestLapMs > 0) {
      theoreticalLapCount = isTicketMode.value
        ? Math.ceil(TICKET_DURATION_MS / fastestLapMs)
        : HOUR_MS / fastestLapMs
    }
    const theoreticalPointsPerHour =
      theoreticalLapCount !== null && pointsPerLap > 0 ? Math.floor(theoreticalLapCount) * pointsPerLap : null

    return {
      totalElapsedMs,
      totalLapCount: laps.value.length,
      completedTicketCount,
      averageLapMs,
      fastestLapMs,
      slowestLapMs,
      maxPointsPerHour: pointsStats.maxPoints,
      maxPointsPerHourLapCount: pointsStats.maxLapCount,
      maxPointsPerHourRecordCount: pointsStats.maxRecordCount,
      avgPointsPerHour: pointsStats.avgPoints,
      avgPointsPerHourLapCount: pointsStats.avgLapCount,
      theoreticalLapCount,
      theoreticalPointsPerHour,
    }
  })

  return { summary, hourlyLapCounts }
}
