import type { MeasureMode, SpeedUnit } from '@/types/settings'
import { formatLapDuration } from '@/utils/time'

/** サマリ・ラップ統計で共通利用するラベル文言 */
export const STATS_LABELS = {
  totalElapsed: '合計時間',
  totalLapCount: '合計ラップ数',
  averageLap: '平均ラップ',
  fastestLap: '最速ラップ',
  slowestLap: '最遅ラップ',
  avgHourly: '平均時速',
  hourly: '時速',
  maxHourly: '最高時速',
  theoreticalHourly: '理論時速',
} as const

/** チケットモードのラベル。時速の代わりにチケット1枚あたりの周回数を表す */
const TICKET_STATS_LABELS = {
  ...STATS_LABELS,
  avgHourly: '平均周回/枚',
  hourly: '周回数',
  maxHourly: '最高周回/枚',
  theoreticalHourly: '理論周回/枚',
} as const

/** チケットモードでポイントを主表示にするときのラベル */
const TICKET_POINT_STATS_LABELS = {
  ...STATS_LABELS,
  avgHourly: '平均pt/枚',
  hourly: 'ポイント',
  maxHourly: '最高pt/枚',
  theoreticalHourly: '理論pt/枚',
} as const

export function getStatsLabels(mode: MeasureMode, unit: SpeedUnit = 'lap') {
  if (mode !== 'ticket') return STATS_LABELS
  return unit === 'pt' ? TICKET_POINT_STATS_LABELS : TICKET_STATS_LABELS
}

/** 概念ごとの文字色。両コンポーネントで同じ意味には同じ色を使う */
export const STATS_COLORS = {
  neutral: 'text-gray-900 dark:text-gray-100',
  fastest: 'text-emerald-600 dark:text-emerald-400',
  slowest: 'text-red-600 dark:text-red-400',
  hourly: 'text-indigo-600 dark:text-indigo-400',
  maxHourly: 'text-emerald-600 dark:text-emerald-400',
  theoretical: 'text-amber-600 dark:text-amber-400',
} as const

const nf = new Intl.NumberFormat('ja-JP')

/** 単位の表記。目標の入力欄など、値の後ろに付ける */
export const SPEED_UNIT_SUFFIX: Record<SpeedUnit, string> = { pt: 'pt', lap: '周' }

/** 3桁区切りの数値。digits で小数桁を固定する */
export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString('ja-JP', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

/** ポイント(単位「pt」、整数に丸める) */
export function formatPoints(points: number): string {
  return `${nf.format(Math.round(points))}pt`
}

/** ラップタイム。値が無ければプレースホルダ */
export function formatLapTime(ms: number | null): string {
  return ms !== null ? formatLapDuration(ms) : '--:--.--'
}

/** 周回数(単位「周」) */
export function formatLapCount(count: number | null): string {
  return count !== null ? `${nf.format(count)}周` : '--'
}

/** 周回数ベースの時速(単位「周/h」)。fractionDigits で小数桁を指定 */
export function formatLapSpeed(count: number, fractionDigits = 0): string {
  return `${formatNumber(fractionDigits === 0 ? Math.floor(count) : count, fractionDigits)}周`
}

/** 時速・チケットの表示。main が主表示、sub がかっこ書きの併記 */
export interface SpeedDisplay {
  main: string
  sub: string
  /** sub のかっこを付けない形(表のマスで下に添えるときに使う)。併記が無ければ空文字 */
  subPlain: string
}

export interface SpeedDisplayOptions {
  /** 周回数の小数桁(平均は 1) */
  lapFractionDigits?: number
  /** 記録回数(最高時速を何回出したか / 何枚か) */
  recordCount?: number | null
  /** 記録回数の単位。通常モードは「回」、チケットは「枚」 */
  recordUnit?: string
  /** 理論時速の端数。周回数に「+N秒」と添える */
  remainderSec?: number | null
  /** 端数の秒の小数桁(統計は整数、計算ツールは 1/100秒まで) */
  remainderFractionDigits?: number
}

/**
 * 時速・チケットの表示を組み立てる。
 * unit が pt ならポイントを主表示にして周回数を併記、lap なら周回数を主表示にしてポイントを併記する。
 * ポイントが無い(未設定)ときは unit に関係なく周回数だけを表示する。
 */
export function formatSpeedDisplay(
  points: number | null,
  lapCount: number | null,
  unit: SpeedUnit,
  options: SpeedDisplayOptions = {},
): SpeedDisplay {
  const {
    lapFractionDigits = 0,
    recordCount = null,
    recordUnit = '回',
    remainderSec = null,
    remainderFractionDigits = 0,
  } = options
  const ptText = points !== null ? formatPoints(points) : null
  const lapText = lapCount !== null ? formatLapSpeed(lapCount, lapFractionDigits) : null
  const remainderText =
    remainderSec !== null && remainderSec > 0 ? `+${formatNumber(remainderSec, remainderFractionDigits)}秒` : null
  const recordText = recordCount !== null ? `${nf.format(recordCount)}${recordUnit}` : null

  // 理論時速の端数は周回数にくっつけて「43周+12秒」とする
  const lapWithRemainder = lapText && remainderText ? `${lapText}${remainderText}` : lapText

  const usePt = unit === 'pt' && ptText !== null
  const main = (usePt ? ptText : lapWithRemainder) ?? '--'
  const parts = [usePt ? lapWithRemainder : ptText, recordText]
  const subPlain = parts.filter((p): p is string => p !== null).join('・')
  return { main, sub: subPlain ? `（${subPlain}）` : '', subPlain }
}

/** 理論時速の端数(最速ラップ換算の残り秒数)。チケットは周回数が整数なので 0 になる */
export function theoreticalRemainderSec(count: number | null, fastestLapMs: number | null): number | null {
  if (count === null || fastestLapMs === null) return null
  return Math.round(((count - Math.floor(count)) * fastestLapMs) / 1000)
}
