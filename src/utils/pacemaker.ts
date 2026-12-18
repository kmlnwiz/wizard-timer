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
   * 平均何ms以内で回ればよいか(1/100秒単位)。もう届かないときは null
   */
  plusOneMaxAvgMs: number | null
  /**
   * 通常モードのみ: 枠内で最後に回りきった周の後、枠の終わりまでに残る時間。
   * 周回はクリアした時刻の枠に数えるので、この時間は次の枠に持ち越される。チケットは null
   */
  carryOverMs: number | null
}

/** limitMs 「未満」を満たす最大の 1/100秒単位の値 */
function maxCsBelow(limitMs: number): number {
  const cs = limitMs / 10
  return (Number.isInteger(cs) ? cs - 1 : Math.floor(cs)) * 10
}

/** 必要な平均ラップの上限。計測中のラップがもうそれを超えていれば届かない */
function plusOneLimit(windowMs: number, laps: number, currentLapMs: number): number | null {
  if (laps <= 0) return null
  const maxAvg = maxCsBelow(windowMs / laps)
  return maxAvg > 0 && maxAvg >= currentLapMs ? maxAvg : null
}

/**
 * 通常モード: 1時間枠の終わり(slotEndMs、この時刻ちょうどは次の枠)までに何周になるか。
 * @param count 枠内で記録済みの周回数
 * @param currentLapMs 計測中のラップの経過時間
 * @param remainingMs 現在時刻から枠の終わりまでの時間
 */
export function projectHourly(
  count: number,
  avgLapMs: number,
  currentLapMs: number,
  remainingMs: number,
): PaceProjection {
  // 計測中のラップの開始から枠の終わりまでの時間。この中に収まった周だけが枠の周回数になる
  const windowMs = remainingMs + currentLapMs
  const firstLapMs = Math.max(avgLapMs, currentLapMs)
  // 周の終わり firstLapMs + k × avg が windowMs 未満になる k の個数
  const more = firstLapMs < windowMs ? Math.ceil((windowMs - firstLapMs) / avgLapMs) : 0
  const projectedLaps = count + more
  // 枠内で最後に周が終わる時刻(計測中の周の開始から)。1周も終わらなければ計測中の周ごと持ち越す
  const lastFinishMs = more > 0 ? firstLapMs + (more - 1) * avgLapMs : 0
  return {
    projectedLaps,
    carryOverMs: windowMs - lastFinishMs,
    // あと (projectedLaps + 1 - count) 周を、すべて枠内(windowMs 未満)で終える
    plusOneMaxAvgMs: plusOneLimit(windowMs, projectedLaps + 1 - count, currentLapMs),
  }
}

/**
 * チケットモード: 1時間を超える周回まで回ったときに何周になるか。
 * @param count このチケットで記録済みの周回数
 * @param lastLapElapsedMs 最後に記録したラップ時点のチケットの経過時間(記録前なら0)
 * @param currentLapMs 計測中のラップの経過時間
 */
export function projectTicket(
  count: number,
  avgLapMs: number,
  lastLapElapsedMs: number,
  currentLapMs: number,
  ticketDurationMs: number,
): PaceProjection {
  const restMs = ticketDurationMs - lastLapElapsedMs
  const firstLapMs = Math.max(avgLapMs, currentLapMs)
  // 1時間に達する(以上になる)周で終わるので、計測中の周 + 残りを平均ラップで割って切り上げた周
  const more = firstLapMs >= restMs ? 1 : 1 + Math.ceil((restMs - firstLapMs) / avgLapMs)
  const projectedLaps = count + more
  // 最後の1周は1時間を超えてよいので、それより前の (周数 − 1) 周が1時間未満に収まればよい
  return {
    projectedLaps,
    plusOneMaxAvgMs: plusOneLimit(restMs, projectedLaps + 1 - count - 1, currentLapMs),
    carryOverMs: null,
  }
}
