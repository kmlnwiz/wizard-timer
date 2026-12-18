import { computed } from 'vue'
import type { LapRecord } from '@/types/lap'
import type { SlotBoundaryMinute } from '@/types/settings'
import type { StatsResult } from '@/types/stats'
import { DAY_MS, getCurrentDayStart, getCurrentSlotStart } from '@/utils/date'
import { aggregateLaps, type LapAggregate } from '@/utils/lapAggregate'
import { computeLapSlotCounts, computePointsPerHourStats, type LapSlotCount } from '@/utils/lapSlots'
import { computeTicketCounts, type TicketCount } from '@/utils/tickets'
import { useClock } from './useClock'
import { useLapHistory } from './useLapHistory'
import { useMeasureMode } from './useMeasureMode'
import { useSettings } from './useSettings'
import { useStopwatch } from './useStopwatch'
import { projectHourly, projectTicket, type PaceProjection } from '@/utils/pacemaker'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'

const HOUR_MS = 60 * 60 * 1000
/** 枠・チケットにまだラップが無いとき、ペースの代わりに使う直近ラップの件数 */
const RECENT_LAP_COUNT = 10

/** 集計区分の仕様。offsetHours は現在枠から何枠さかのぼった位置を終端にするか */
interface RangeSpec {
  label: string
  hours: number | 'all'
  offsetHours: number
  showMaxHourly: boolean
}

const RANGE_SPECS: readonly RangeSpec[] = [
  { label: '直近1時間', hours: 1, offsetHours: 0, showMaxHourly: false },
  { label: '前の1時間', hours: 1, offsetHours: 1, showMaxHourly: false },
  { label: '全体統計', hours: 'all', offsetHours: 0, showMaxHourly: true },
]

/**
 * 毎時 boundaryMinute 分で区切った実測枠を基準に、指定枠数分を切り出す。
 * offsetHours で終端を過去方向にずらせる(前の1時間 = offsetHours:1)。
 * 「今から何時間前」の連続的な巻き戻しではなく、実際の枠境界に揃えた実測値を対象にする。
 */
function getPeriodBounds(
  hours: number,
  offsetHours: number,
  now: number,
  boundaryMinute: SlotBoundaryMinute,
): { startMs: number; endMs: number } {
  const currentSlotStart = getCurrentSlotStart(now, boundaryMinute)
  const endMs = currentSlotStart + HOUR_MS - offsetHours * HOUR_MS
  const startMs = endMs - hours * HOUR_MS
  return { startMs, endMs }
}

/** チケット1枚分の統計。ticket が無ければ空の統計を返す */
function computeTicketStats(
  laps: readonly LapRecord[],
  ticket: TicketCount | undefined,
  label: string,
  pointsPerLap: number,
): StatsResult {
  const points = computePointsPerHourStats(ticket ? [ticket] : [], null, null, pointsPerLap)
  return {
    rangeLabel: ticket ? `${label} ${ticket.label}` : label,
    showMaxHourly: false,
    ...aggregateLaps(ticket ? laps.filter((l) => l.sessionId === ticket.sessionId) : []),
    periodStartMs: ticket?.startMs ?? null,
    periodEndMs: ticket?.endMs ?? null,
    maxPointsPerHour: points.maxPoints,
    maxPointsPerHourLapCount: points.maxLapCount,
    avgPointsPerHour: points.avgPoints,
    avgPointsPerHourLapCount: points.avgLapCount,
  }
}

/** チケットモードの全体統計。ラップの集計値は両モードの合算(overall)、1枚あたりの平均・最高は、1時間を計測し終えたチケットだけを対象にする */
function computeAllTicketsStats(
  overall: LapAggregate,
  tickets: readonly TicketCount[],
  pointsPerLap: number,
): StatsResult {
  const points = computePointsPerHourStats(tickets.filter((t) => t.isComplete), null, null, pointsPerLap)
  return {
    rangeLabel: '全体統計',
    showMaxHourly: true,
    ...overall,
    periodStartMs: null,
    periodEndMs: null,
    maxPointsPerHour: points.maxPoints,
    maxPointsPerHourLapCount: points.maxLapCount,
    avgPointsPerHour: points.avgPoints,
    avgPointsPerHourLapCount: points.avgLapCount,
  }
}

function computeStats(
  laps: readonly LapRecord[],
  overall: LapAggregate,
  slots: readonly LapSlotCount[],
  spec: RangeSpec,
  now: number,
  boundaryMinute: SlotBoundaryMinute,
  pointsPerLap: number,
): StatsResult {
  const bounds = spec.hours === 'all' ? null : getPeriodBounds(spec.hours, spec.offsetHours, now, boundaryMinute)
  // 全体統計のラップ集計値は両モードの合算、期間別は選択中のモードのラップだけを対象にする
  const aggregate =
    bounds === null
      ? overall
      : aggregateLaps(laps.filter((l) => l.timestamp >= bounds.startMs && l.timestamp < bounds.endMs))

  // 終端は現在時刻ではなく実測枠の終点(例: 21:55開始なら22:55)で固定表示する
  const periodStartMs = bounds === null ? null : bounds.startMs
  const periodEndMs = bounds === null ? null : bounds.endMs

  const pointsStats = computePointsPerHourStats(slots, periodStartMs, periodEndMs, pointsPerLap)

  return {
    rangeLabel: spec.label,
    showMaxHourly: spec.showMaxHourly,
    ...aggregate,
    periodStartMs,
    periodEndMs,
    maxPointsPerHour: pointsStats.maxPoints,
    maxPointsPerHourLapCount: pointsStats.maxLapCount,
    avgPointsPerHour: pointsStats.avgPoints,
    avgPointsPerHourLapCount: pointsStats.avgLapCount,
  }
}

/**
 * 今日(dayStartMs から24時間)の統計。ラップの集計値は全体統計と同じく両モードの合算、
 * 時速(1枚あたりの周回数)は選択中のモードの枠(チケットは開始時刻が今日のもの)を対象にする。
 */
function computeTodayStats(
  allModeLaps: readonly LapRecord[],
  slots: readonly LapSlotCount[],
  dayStartMs: number,
  pointsPerLap: number,
): StatsResult {
  const dayEndMs = dayStartMs + DAY_MS
  const points = computePointsPerHourStats(slots, dayStartMs, dayEndMs, pointsPerLap)
  return {
    rangeLabel: '今日',
    showMaxHourly: true,
    ...aggregateLaps(allModeLaps.filter((l) => l.timestamp >= dayStartMs && l.timestamp < dayEndMs)),
    periodStartMs: dayStartMs,
    periodEndMs: dayEndMs,
    maxPointsPerHour: points.maxPoints,
    maxPointsPerHourLapCount: points.maxLapCount,
    avgPointsPerHour: points.avgPoints,
    avgPointsPerHourLapCount: points.avgLapCount,
  }
}

export function useStats() {
  const { nowMs } = useClock()
  const { laps, allModeLaps } = useLapHistory()
  const { settings } = useSettings()
  const { isTicketMode } = useMeasureMode()

  // 集計に必要な精度は秒単位で十分なため、50ms tickそのままだと無駄な再計算が増える。
  // 値が実際に変わったときだけ依存側が再評価されるVueのcomputedの性質を利用して間引く。
  const secondNow = computed(() => Math.floor(nowMs.value / 1000) * 1000)

  // ラップ件数が多くてもO(N)で済むよう、スロット集計はlapsか区切りの設定が変化したときだけ計算する
  const lapSlots = computed(() => computeLapSlotCounts(laps.value, settings.value.slotBoundaryMinute))

  const tickets = computed(() => computeTicketCounts(laps.value))

  const overall = computed(() => aggregateLaps(allModeLaps.value))

  const dayStartMs = computed(() => getCurrentDayStart(secondNow.value, settings.value.slotBoundaryMinute))
  const todayStats = computed(() =>
    computeTodayStats(
      allModeLaps.value,
      isTicketMode.value ? tickets.value.filter((t) => t.isComplete) : lapSlots.value,
      dayStartMs.value,
      settings.value.pointsPerLap,
    ),
  )

  const statsList = computed<StatsResult[]>(() => {
    const pointsPerLap = settings.value.pointsPerLap
    if (isTicketMode.value) {
      const list = tickets.value
      return [
        computeTicketStats(laps.value, list[list.length - 1], '直近のチケット', pointsPerLap),
        computeTicketStats(laps.value, list[list.length - 2], '前のチケット', pointsPerLap),
        todayStats.value,
        computeAllTicketsStats(overall.value, list, pointsPerLap),
      ]
    }
    const [current, previous, all] = RANGE_SPECS.map((spec) =>
      computeStats(
        laps.value,
        overall.value,
        lapSlots.value,
        spec,
        secondNow.value,
        settings.value.slotBoundaryMinute,
        pointsPerLap,
      ),
    )
    return [current, previous, todayStats.value, all]
  })

  // ── ペースメーカー(計測中の枠・チケットの見込み) ──
  const { isRunning, elapsedMs, currentLapElapsedMs } = useStopwatch()
  const { currentSessionId } = useLapHistory()
  // 1秒単位に丸めて、見込みの再計算を毎秒1回に抑える
  const currentLapSec = computed(() => Math.floor(currentLapElapsedMs.value / 1000) * 1000)
  // 最後にラップを記録した時点の経過時間(ラップを記録したときだけ変わる)
  const lastLapElapsedMs = computed(() => elapsedMs.value - currentLapElapsedMs.value)

  /** 直近ラップの平均。枠やチケットにまだラップが無いときのペースに使う */
  const recentAvgLapMs = computed(() => aggregateLaps(laps.value.slice(-RECENT_LAP_COUNT)).averageLapMs)

  /** 一番上のカード(直近1時間 / 直近のチケット)に併記する見込み。計測中でないか、設定で非表示なら null */
  const pace = computed<PaceProjection | null>(() => {
    if (!isRunning.value || !settings.value.showPacemaker) return null
    const current = statsList.value[0]
    // +1周の判定に使う最速ラップは、両モードを通した自己ベスト(全体統計の最速)
    const fastest = overall.value.fastestLapMs

    if (isTicketMode.value) {
      // 計測中のチケットにラップがまだ無いと、カードは前のチケットを表示しているので出さない
      const ticket = tickets.value[tickets.value.length - 1]
      if (ticket?.sessionId !== currentSessionId.value) return null
      const avg = current.averageLapMs
      if (avg === null || avg <= 0) return null
      return projectTicket(ticket.count, avg, lastLapElapsedMs.value, currentLapSec.value, TICKET_DURATION_MS, fastest)
    }

    const avg = current.averageLapMs ?? recentAvgLapMs.value
    if (avg === null || avg <= 0 || current.periodEndMs === null || current.periodStartMs === null) return null
    const { periodStartMs, periodEndMs } = current
    const count = laps.value.filter((l) => l.timestamp >= periodStartMs && l.timestamp < periodEndMs).length
    return projectHourly(count, avg, currentLapSec.value, periodEndMs - secondNow.value, fastest)
  })

  /** 最速・最遅の lapId を返す(強調表示用) */
  const fastestSlowestLapIds = computed<{ fastestId: string | null; slowestId: string | null }>(() => {
    if (laps.value.length < 2) return { fastestId: null, slowestId: null }

    let fastest = laps.value[0]
    let slowest = laps.value[0]
    for (const lap of laps.value) {
      if (lap.lapDurationMs < fastest.lapDurationMs) fastest = lap
      if (lap.lapDurationMs > slowest.lapDurationMs) slowest = lap
    }
    return { fastestId: fastest.id, slowestId: slowest.id }
  })

  return { statsList, fastestSlowestLapIds, pace }
}
