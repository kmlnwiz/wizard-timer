import type { LapRecord } from '@/types/lap'
import type { LapSlotCount } from './lapSlots'
import { TICKET_DURATION_MS } from '@/constants/defaultSettings'

/** チケット1枚分の集計。1枚 = 1セッション */
export interface TicketCount extends LapSlotCount {
  sessionId: string
  /** 1時間を超える周回まで計測し終えたか。計測中・途中終了のチケットは false */
  isComplete: boolean
}

/** ラップ履歴をチケット(セッション)ごとに1回の走査で集計する */
export function computeTicketCounts(laps: readonly LapRecord[]): TicketCount[] {
  const tickets: TicketCount[] = []
  let sum = 0

  for (const lap of laps) {
    let ticket = tickets[tickets.length - 1]
    if (ticket?.sessionId !== lap.sessionId) {
      sum = 0
      ticket = {
        sessionId: lap.sessionId,
        startMs: lap.timestamp - lap.lapDurationMs,
        endMs: lap.timestamp,
        label: '',
        count: 0,
        avgLapMs: null,
        isComplete: false,
      }
      tickets.push(ticket)
    }
    sum += lap.lapDurationMs
    ticket.count += 1
    ticket.avgLapMs = sum / ticket.count
    ticket.endMs = lap.timestamp
    ticket.isComplete = lap.elapsedMs >= TICKET_DURATION_MS
  }

  tickets.forEach((t, i) => {
    t.label = `${i + 1}枚目${t.isComplete ? '' : '(途中)'}`
  })
  return tickets
}
