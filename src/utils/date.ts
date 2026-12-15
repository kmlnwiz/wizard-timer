import type { SlotBoundaryMinute } from '@/types/settings'
import { getJstParts } from './time'

const JST_OFFSET_MS = 9 * 60 * 60 * 1000

/** JSTの年月日時分秒を絶対時刻(epoch ms)に変換する */
function jstToEpochMs(year: number, month: number, day: number, hour: number, minute: number, second: number): number {
  return Date.UTC(year, month - 1, day, hour, minute, second) - JST_OFFSET_MS
}

/**
 * 指定時刻から見た「次の月曜16:00(JST)」の epoch ms を返す。
 * 現在が月曜16:00以降(月曜16:00〜翌週月曜16:00未満)の場合は来週月曜16:00を返す。
 */
export function getNextMonday16(now: Date): number {
  const { year, month, day, hour, minute, second, weekday } = getJstParts(now)

  const todayTarget = jstToEpochMs(year, month, day, 16, 0, 0)
  const isPastMondayCutoffToday = weekday === 1 && jstToEpochMs(year, month, day, hour, minute, second) >= todayTarget

  let daysUntilMonday = (1 - weekday + 7) % 7
  if (daysUntilMonday === 0 && isPastMondayCutoffToday) {
    daysUntilMonday = 7
  }

  const targetDate = new Date(todayTarget + daysUntilMonday * 24 * 60 * 60 * 1000)
  return targetDate.getTime()
}

const HOUR_MS = 60 * 60 * 1000
export const DAY_MS = 24 * HOUR_MS

export interface EventHourSlot {
  startMs: number
  endMs: number
  label: string
}

/**
 * 指定時刻から見て直近(過去方向)の「金曜16:00(JST)」の epoch ms を返す。
 * 金曜16:00より前の金曜(まだ当日16:00に達していない)場合は前週の金曜16:00を返す。
 */
export function getMostRecentFriday16(now: Date): number {
  const { year, month, day, hour, minute, second, weekday } = getJstParts(now)

  const todayTarget = jstToEpochMs(year, month, day, 16, 0, 0)
  const isBeforeFridayCutoffToday = weekday === 5 && jstToEpochMs(year, month, day, hour, minute, second) < todayTarget

  let daysSinceFriday = (weekday - 5 + 7) % 7
  if (daysSinceFriday === 0 && isBeforeFridayCutoffToday) {
    daysSinceFriday = 7
  }

  const targetDate = new Date(todayTarget - daysSinceFriday * 24 * 60 * 60 * 1000)
  return targetDate.getTime()
}

/**
 * 指定時刻が属するイベント(金曜16:00〜月曜16:00)の開始時刻(epoch ms)を返す。
 * 「今から見て次の月曜」ではなく直近(過去方向)の金曜16:00を直接算出するため、
 * イベント期間外(平日など)に呼んでも正しく直近の開始時刻を指す。
 */
export function getCurrentEventStart(now: Date): number {
  return getMostRecentFriday16(now)
}

/** epoch ms を JST の「HH:MM」表記にする */
function formatJstHourMinute(ms: number): string {
  const { hour, minute } = getJstParts(new Date(ms))
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

/**
 * イベント開始(金曜16:00)を起点に、毎時 boundaryMinute 分で区切った枠を72区分生成する。
 * - 55分区切り: 最初の区分のみ「金曜16:00〜16:55」の55分、最終区分は「月曜14:55〜15:55」
 * - 0分区切り: 「金曜16:00〜17:00」から「月曜15:00〜16:00」まで、すべて60分
 * ラベルは枠の終了時刻(集計が締まる時刻)を表す。例: 20:55〜21:55 → 「21:55」。
 */
export function getEventHourSlots(eventStartMs: number, boundaryMinute: SlotBoundaryMinute): EventHourSlot[] {
  const firstBoundary = eventStartMs + (boundaryMinute || 60) * 60 * 1000
  const slots: EventHourSlot[] = [
    { startMs: eventStartMs, endMs: firstBoundary, label: formatJstHourMinute(firstBoundary) },
  ]

  for (let i = 0; i < 71; i++) {
    const startMs = firstBoundary + i * HOUR_MS
    const endMs = startMs + HOUR_MS
    slots.push({ startMs, endMs, label: formatJstHourMinute(endMs) })
  }

  return slots
}

const MINUTE_MS = 60 * 1000
const BOUNDARY_OFFSET_MS = 55 * MINUTE_MS

/**
 * 現在時刻を含む枠の開始時刻(直近の「毎時 boundaryMinute 分」)の epoch ms を返す。
 * JSTは常にUTC+9時間(端数なし)のため、時内の分・秒の位置はUTC epoch演算だけで判定できる。
 */
export function getCurrentSlotStart(nowMs: number, boundaryMinute: SlotBoundaryMinute): number {
  const offsetMs = boundaryMinute * MINUTE_MS
  return Math.floor((nowMs - offsetMs) / HOUR_MS) * HOUR_MS + offsetMs
}

/**
 * 現在の実測枠が属する「今日」の開始時刻の epoch ms を返す。終了は24時間後。
 * 日付の変わり目で枠が分断されないよう枠の境界に揃える(グラフの日付線と同じ位置)。
 * 55分区切りなら前日23:55、0分区切りなら当日0:00(JST)。
 */
export function getCurrentDayStart(nowMs: number, boundaryMinute: SlotBoundaryMinute): number {
  const shiftMs = JST_OFFSET_MS + ((60 - boundaryMinute) % 60) * MINUTE_MS
  return Math.floor((nowMs + shiftMs) / DAY_MS) * DAY_MS - shiftMs
}

/** 次の「H:55」境界までの残りms */
export function getMsUntilNextClock55(nowMs: number): number {
  const minuteOfHourMs = nowMs % HOUR_MS
  if (minuteOfHourMs < BOUNDARY_OFFSET_MS) {
    return BOUNDARY_OFFSET_MS - minuteOfHourMs
  }
  return HOUR_MS - minuteOfHourMs + BOUNDARY_OFFSET_MS
}
