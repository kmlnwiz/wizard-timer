import { maxCsBelow } from './calculator'

/**
 * ペースメーカー: 計測中の1時間枠(またはチケット)を、平均ラップのペースで回り続けた場合の見込み。
 *
 * 計測中のラップは「平均ラップ」か「すでに経過した時間」の長い方で終わるとみなし、
 * 以降は平均ラップごとに1周ずつ増えると仮定する。
 */
export interface PaceProjection {
  /** このままのペースで終わったときの周回数 */
  projectedLaps: number
  /**
   * もう1周増やす(projectedLaps + 1 周にする)には、計測中のラップを含む残りの周回を
   * 平均何ms以内で回ればよいか(1/100秒単位)。記録済みの周回と経過時間を差し引いた残り時間から求める。
   * もう届かないとき・最速ラップより速く回る必要があるときは null
   */
  plusOneMaxAvgMs: number | null
}

/**
 * 必要な平均ラップの上限。次のときは現実的に届かないので null にする。
 * - 計測中のラップがもうそれを超えている
 * - 最速ラップ(これまでの自己ベスト)より速く回る必要がある
 */
function plusOneLimit(
  windowMs: number,
  laps: number,
  currentLapMs: number,
  fastestLapMs: number | null,
): number | null {
  if (laps <= 0) return null
  const maxAvg = maxCsBelow(windowMs / laps)
  if (maxAvg <= 0 || maxAvg < currentLapMs) return null
  if (fastestLapMs !== null && maxAvg < fastestLapMs) return null
  return maxAvg
}

/**
 * 通常モード: 1時間枠の終わり(slotEndMs、この時刻ちょうどは次の枠)までに何周になるか。
 * @param count 枠内で記録済みの周回数
 * @param currentLapMs 計測中のラップの経過時間
 * @param remainingMs 現在時刻から枠の終わりまでの時間
 * @param fastestLapMs 最速ラップ。+1周にこれより速いペースが必要なら出さない
 */
export function projectHourly(
  count: number,
  avgLapMs: number,
  currentLapMs: number,
  remainingMs: number,
  fastestLapMs: number | null = null,
): PaceProjection {
  // 計測中のラップの開始から枠の終わりまでの時間。この中に収まった周だけが枠の周回数になる
  const windowMs = remainingMs + currentLapMs
  const firstLapMs = Math.max(avgLapMs, currentLapMs)
  // 周の終わり firstLapMs + k × avg が windowMs 未満になる k の個数
  const more = firstLapMs < windowMs ? Math.ceil((windowMs - firstLapMs) / avgLapMs) : 0
  const projectedLaps = count + more
  return {
    projectedLaps,
    // あと (projectedLaps + 1 - count) 周を、すべて枠内(windowMs 未満)で終える
    plusOneMaxAvgMs: plusOneLimit(windowMs, projectedLaps + 1 - count, currentLapMs, fastestLapMs),
  }
}

/**
 * チケットモード: 1時間を超える周回まで回ったときに何周になるか。
 * @param count このチケットで記録済みの周回数
 * @param lastLapElapsedMs 最後に記録したラップ時点のチケットの経過時間(記録前なら0)
 * @param currentLapMs 計測中のラップの経過時間
 * @param fastestLapMs 最速ラップ。+1周にこれより速いペースが必要なら出さない
 */
export function projectTicket(
  count: number,
  avgLapMs: number,
  lastLapElapsedMs: number,
  currentLapMs: number,
  ticketDurationMs: number,
  fastestLapMs: number | null = null,
): PaceProjection {
  const restMs = ticketDurationMs - lastLapElapsedMs
  const firstLapMs = Math.max(avgLapMs, currentLapMs)
  // 1時間に達する(以上になる)周で終わるので、計測中の周 + 残りを平均ラップで割って切り上げた周
  const more = firstLapMs >= restMs ? 1 : 1 + Math.ceil((restMs - firstLapMs) / avgLapMs)
  const projectedLaps = count + more
  // 最後の1周は1時間を超えてよいので、それより前の (周数 − 1) 周が1時間未満に収まればよい
  return {
    projectedLaps,
    plusOneMaxAvgMs: plusOneLimit(restMs, projectedLaps + 1 - count - 1, currentLapMs, fastestLapMs),
  }
}
