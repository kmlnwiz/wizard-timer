import type { SpeedUnit } from '@/types/settings'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'

/**
 * 計算ツール用の純粋関数。
 * アプリ本体の集計と同じ数え方に揃えている。
 * - 時速: 1時間の枠に収まった周回数(切り捨て)
 * - チケット1枚: 1時間を超える周回まで数える(切り上げ)
 */

const HOUR_MS = 60 * 60 * 1000

/** 1時間あたりの周回数(枠に収まった分だけ数えるので切り捨て) */
export function lapsPerHour(lapMs: number): number {
  return Math.floor(HOUR_MS / lapMs)
}

/** 1時間あたりの周回数(小数。ペースの比較用) */
export function exactLapsPerHour(lapMs: number): number {
  return HOUR_MS / lapMs
}

/**
 * 1時間で回りきった周の後に残る時間。
 * 周回はクリアした時刻の1時間に数えるので、この余りは次の1時間に持ち越される。
 */
export function hourlyCarryOverMs(lapMs: number): number {
  return HOUR_MS - lapsPerHour(lapMs) * lapMs
}

/** チケット1枚あたりの周回数(1時間を超える最後の周回も含めるので切り上げ) */
export function lapsPerTicket(lapMs: number): number {
  return Math.ceil(TICKET_DURATION_MS / lapMs)
}

/** limitMs「未満」を満たす最大の 1/100秒単位の値(割り切れるときは 1/100秒引く) */
export function maxCsBelow(limitMs: number): number {
  const cs = limitMs / 10
  return (Number.isInteger(cs) ? cs - 1 : Math.floor(cs)) * 10
}

/**
 * ポイントまたは周回数で入力された目標を周回数に直す。
 * ポイントは1周のポイントで割り、端数は1周分として切り上げる
 */
export function targetToLaps(value: number, unit: SpeedUnit, pointsPerLap: number): number {
  return Math.ceil(unit === 'pt' ? value / pointsPerLap : value)
}

/**
 * 1時間でN周するのに必要なラップタイムの上限(1/100秒単位で切り捨て)。
 * floor(1時間 / lap) >= N ⇔ lap <= 1時間 / N
 */
export function maxLapForHourly(targetLaps: number): number | null {
  if (targetLaps < 1) return null
  return Math.floor(HOUR_MS / targetLaps / 10) * 10
}

/**
 * チケット1枚でN周するのに必要なラップタイムの上限(1/100秒単位)。
 * ceil(1時間 / lap) >= N ⇔ 1時間 / lap > N - 1 ⇔ lap < 1時間 / (N - 1) なので「未満」になる。
 * N = 1 はどんなラップでも達成できるので null。
 */
export function maxLapForTicket(targetLaps: number): number | null {
  if (targetLaps <= 1) return null
  return maxCsBelow(TICKET_DURATION_MS / (targetLaps - 1))
}

/** 分・秒(小数可)の入力値を ms に変換する。不正・0以下なら null */
export function minSecToMs(min: string, sec: string): number | null {
  if (min.trim() === '' && sec.trim() === '') return null
  const m = min.trim() === '' ? 0 : Number(min)
  const s = sec.trim() === '' ? 0 : Number(sec)
  if (!Number.isFinite(m) || !Number.isFinite(s) || m < 0 || s < 0) return null
  // 1/100秒単位に丸める(浮動小数の誤差で 83.45秒 が 83449.999… になるのを防ぐ)
  const ms = Math.round((m * 60 + s) * 100) * 10
  return ms > 0 ? ms : null
}

/** ms を分・秒の入力値に分解する(秒は 1/100秒まで、末尾の0は省く) */
export function msToMinSec(ms: number): { min: string; sec: string } {
  const totalCs = Math.round(ms / 10)
  const min = Math.floor(totalCs / 6000)
  const secCs = totalCs - min * 6000
  return { min: String(min), sec: String(secCs / 100) }
}
