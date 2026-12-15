import { computed } from 'vue'
import { useLapHistory } from './useLapHistory'
import { useMeasureMode } from './useMeasureMode'
import { useSettings } from './useSettings'
import { aggregateLaps } from '@/utils/lapAggregate'
import { computeLapSlotCounts, computePointsPerHourStats } from '@/utils/lapSlots'
import { computeTicketCounts } from '@/utils/tickets'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'

const HOUR_MS = 60 * 60 * 1000

/** 合計・平均・最速・最遅は両モードの合算、時速(1枚あたりの周回数)と完了枚数は選択中のモードの値 */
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
  const { laps, allModeLaps } = useLapHistory()
  const { settings } = useSettings()

  const { isTicketMode } = useMeasureMode()

  const tickets = computed(() => (isTicketMode.value ? computeTicketCounts(laps.value) : []))
  const completedTickets = computed(() => tickets.value.filter((t) => t.isComplete))
  // グラフの横軸。通常モードは1時間ごとの実測枠、チケットモードはチケット1枚ごと
  const lapSlots = computed(() => 
    isTicketMode.value ? tickets.value : computeLapSlotCounts(laps.value, settings.value.slotBoundaryMinute),
  )

  const hourlyLapCounts = computed<HourlyLapCount[]>(() =>
    lapSlots.value.map((slot) => ({ hourLabel: slot.label, count: slot.count, avgLapMs: slot.avgLapMs })),
  )

  const summary = computed<SummaryResult>(() => {
    const completedTicketCount = isTicketMode.value ? completedTickets.value.length : null
    const { totalElapsedMs, averageLapMs, fastestLapMs, slowestLapMs } = aggregateLaps(allModeLaps.value)

    const pointsStats = computePointsPerHourStats(
      isTicketMode.value ? completedTickets.value : lapSlots.value,
      null,
      null,
      settings.value.pointsPerLap,
    )

    const pointsPerLap = settings.value.pointsPerLap
    let theoreticalLapCount: number | null = null
    if (fastestLapMs !== null && fastestLapMs > 0) {
      theoreticalLapCount = isTicketMode.value
        ? Math.ceil(TICKET_DURATION_MS / fastestLapMs)
        : HOUR_MS / fastestLapMs
    }
    const theoreticalPointsPerHour =
      theoreticalLapCount !== null && pointsPerLap > 0 ? Math.floor(theoreticalLapCount) * pointsPerLap : null

    return {
      totalElapsedMs,
      totalLapCount: allModeLaps.value.length,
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
