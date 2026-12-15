import { shallowRef, computed, readonly, watch } from 'vue'
import type { LapRecord } from '@/types/lap'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { loadJson, saveJson } from './useLocalStorage'
import { modeStorageKey, useMeasureMode } from './useMeasureMode'
import { getMostRecentFriday16 } from '@/utils/date'
import { MAX_TICKETS, MIN_SPLIT_LAP_MS, TICKET_DURATION_MS } from '@/constants/defaultSettings'

const { mode, isTicketMode } = useMeasureMode()

function createSessionId(): string {
  return crypto.randomUUID()
}

// 配列は常に丸ごと差し替える(不変更新)運用のため shallowRef で十分。
// ref(deep)だと数千件規模でラップ1件ずつがreactiveプロキシ化され、フィルタ・集計のたびに
// プロキシ越しのプロパティアクセスが発生して著しく重くなるため避ける。
const laps = shallowRef<LapRecord[]>(loadLaps())
// セッションIDはリロードをまたいで保持する。作り直すとリロード後の初回ラップが
// 「別セッション」扱いになり、差分ではなく累積経過時間がラップタイムになってしまう。
// 保存値が無い(旧バージョンからの移行)場合は最新ラップのセッションを引き継ぐ。
const currentSessionId = shallowRef<string>(loadSessionId())

// 選択していない方のモードの履歴。計測・編集の対象にはならず、両モードの合算にだけ使う
const otherModeLaps = shallowRef<LapRecord[]>(loadOtherModeLaps())
/** 通常・チケット両モードのラップ。モード間の並び順は時系列とは限らない */
const allModeLaps = computed<readonly LapRecord[]>(() => [...otherModeLaps.value, ...laps.value])

function loadOtherModeLaps(): LapRecord[] {
  return loadJson<LapRecord[]>(modeStorageKey(STORAGE_KEYS.LAPS, isTicketMode.value ? 'event' : 'ticket'), [])
}

function loadLaps(): LapRecord[] {
  return loadJson<LapRecord[]>(modeStorageKey(STORAGE_KEYS.LAPS), [])
}

function loadSessionId(): string {
  return (
    loadJson<string | null>(modeStorageKey(STORAGE_KEYS.SESSION_ID), null) ??
    laps.value[laps.value.length - 1]?.sessionId ??
    createSessionId()
  )
}

// 保存先のキーが計測モードで変わるため、変更は必ずその時点のモードのキーへ即時(sync)に保存する
watch(
  laps,
  (value) => {
    saveJson(modeStorageKey(STORAGE_KEYS.LAPS), value)
  },
  { flush: 'sync' },
)

watch(
  currentSessionId,
  (value) => {
    saveJson(modeStorageKey(STORAGE_KEYS.SESSION_ID), value)
  },
  { immediate: true, flush: 'sync' },
)

// 計測モードを切り替えたら、そのモードの履歴に差し替える
watch(
  mode,
  () => {
    laps.value = loadLaps()
    otherModeLaps.value = loadOtherModeLaps()
    currentSessionId.value = loadSessionId()
  },
  { flush: 'sync' },
)

interface LapPosition {
  /** 何枚目のチケットか(1始まり)。通常モードでは使わない */
  ticketNo: number
  /** 通常モードでは通し番号、チケットモードではチケット内の周回番号(1始まり) */
  lapNo: number
}

function formatLapLabel({ ticketNo, lapNo }: LapPosition): string {
  return isTicketMode.value ? `${ticketNo}枚目-${lapNo}周` : `ラップ${lapNo}`
}

const lapPositions = computed<LapPosition[]>(() => {
  let ticketNo = 0
  let lapNo = 0
  return laps.value.map((lap, i) => {
    if (lap.sessionId !== laps.value[i - 1]?.sessionId) {
      ticketNo += 1
      if (isTicketMode.value) lapNo = 0
    }
    lapNo += 1
    return { ticketNo, lapNo }
  })
})

/** ラップを1周以上記録したチケットの枚数 */
const recordedTicketCount = computed(() => lapPositions.value[lapPositions.value.length - 1]?.ticketNo ?? 0)

/** 計測中(未記録)のラップの番号 */
const currentLap = computed<LapPosition>(() => {
  const last = lapPositions.value[lapPositions.value.length - 1] ?? { ticketNo: 0, lapNo: 0 }
  const sameSession = laps.value[laps.value.length - 1]?.sessionId === currentSessionId.value
  return {
    ticketNo: sameSession ? last.ticketNo : last.ticketNo + 1,
    lapNo: isTicketMode.value && !sameSession ? 1 : last.lapNo + 1,
  }
})

const lapLabels = computed(() => lapPositions.value.map(formatLapLabel))
const currentLapLabel = computed(() => formatLapLabel(currentLap.value))

export function useLapHistory() {
  /**
   * 新規ラップを追加する。elapsedMs はストップウォッチ開始からの累積経過時間。
   * lapDurationMs は画面に表示している「計測中のラップ」の時間(= elapsedMs - ラップ起点)。
   * 直前ラップの elapsedMs との差分で計算すると、末尾ラップを「完全に削除」した直後に
   * 消したはずの時間が次のラップに加算されてしまうため、呼び出し側から明示的に受け取る。
   */
  function addLap(elapsedMs: number, lapDurationMs: number): LapRecord {
    const record: LapRecord = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      elapsedMs,
      lapDurationMs,
      sessionId: currentSessionId.value,
    }
    laps.value = [...laps.value, record]
    return record
  }

  /** 対象ラップの lapDurationMs を N 等分し、N件のラップに置き換える */
  function splitLap(lapId: string, n: number): void {
    if (n < 2 || !Number.isInteger(n)) return
    const index = laps.value.findIndex((l) => l.id === lapId)
    if (index === -1) return

    const target = laps.value[index]
    const splitDuration = target.lapDurationMs / n
    // 1件あたりが短すぎる分割は入力ミスとみなして受け付けない(ダイアログ側でも無効化済み)
    if (splitDuration <= MIN_SPLIT_LAP_MS) return
    const baseElapsed = target.elapsedMs - target.lapDurationMs
    const baseTimestamp = target.timestamp - target.lapDurationMs

    const newLaps: LapRecord[] = Array.from({ length: n }, (_, i) => ({
      id: crypto.randomUUID(),
      timestamp: Math.round(baseTimestamp + splitDuration * (i + 1)),
      elapsedMs: baseElapsed + splitDuration * (i + 1),
      lapDurationMs: splitDuration,
      sessionId: target.sessionId,
    }))

    laps.value = [...laps.value.slice(0, index), ...newLaps, ...laps.value.slice(index + 1)]
  }

  /**
   * 誤って記録したラップを削除する。後続ラップが存在する場合はその lapDurationMs に
   * 削除対象の時間を合算し、計測の連続性(経過時間・タイムスタンプ)を保つ。
   * 末尾ラップの場合は単純に削除する。
   */
  function deleteLap(lapId: string): void {
    const index = laps.value.findIndex((l) => l.id === lapId)
    if (index === -1) return

    const target = laps.value[index]
    const next = laps.value[index + 1]

    if (next) {
      const updatedNext: LapRecord = {
        ...next,
        lapDurationMs: next.lapDurationMs + target.lapDurationMs,
      }
      laps.value = [
        ...laps.value.slice(0, index),
        updatedNext,
        ...laps.value.slice(index + 2),
      ]
    } else {
      laps.value = laps.value.filter((l) => l.id !== lapId)
    }
  }

  /**
   * ラップを完全に削除する(次のラップへの時間合算を行わない)。
   * 休憩時間を誤ってラップとして記録してしまった場合など、その時間自体を
   * 記録から消し去りたいケースで使う。集計・CSVからも完全に除外される。
   */
  function deleteLapCompletely(lapId: string): void {
    laps.value = laps.value.filter((l) => l.id !== lapId)
  }

  /** 全履歴を消去し、新しい計測セッションを開始する */
  function reset(): void {
    laps.value = []
    currentSessionId.value = createSessionId()
  }

  /** 履歴は残したまま新しい計測セッションを開始する(0秒から開始したときなど) */
  function startNewSession(): void {
    currentSessionId.value = createSessionId()
  }

  /**
   * 開発確認用にダミーのラップ履歴を生成して読み込む(ローカル専用)。
   * 実際の「今」がイベント期間外(平日)でも72区分の実測グラフに正しく乗るよう、
   * 直近の金曜16:00を基準にした仮想イベント内の時刻でラップを生成する。
   * イベント開始(金曜16:00)から終了(月曜16:00)までの72時間分、全スロットを埋める。
   */
  function loadTestData(): void {
    let sessionId = createSessionId()
    let completedTickets = 0
    const eventStart = getMostRecentFriday16(new Date())
    const endTimestamp = eventStart + 72 * 60 * 60 * 1000

    // 72時間内に240分(=4時間)前後±30分の空白期間を3つ設ける(休憩・離席のシミュレーション)。
    // 開始直後・終了間際を避けたランダムな時刻から、その長さ分ラップ生成をスキップする。
    const marginMs = 6 * 60 * 60 * 1000
    const gaps = Array.from({ length: 3 }, () => {
      const durationMs = (240 + (Math.random() * 60 - 30)) * 60 * 1000
      const start = eventStart + marginMs + Math.random() * (72 * 60 * 60 * 1000 - durationMs - marginMs * 2)
      return { start, end: start + durationMs }
    })
    const isInGap = (t: number): boolean => gaps.some((g) => t >= g.start && t < g.end)

    const generated: LapRecord[] = []
    let timestamp = eventStart
    let elapsedMs = 0
    while (timestamp < endTimestamp) {
      // 2:02(122秒)前後±7秒のラップタイムを生成する
      let durationSec = 122 + (Math.random() * 14 - 7)
      // 8%の確率で+30〜75秒のロスを加える(トラブル・ミスのシミュレーション)
      if (Math.random() < 0.08) durationSec += 30 + Math.random() * 45
      const lapDurationMs = Math.round(durationSec * 1000)

      elapsedMs += lapDurationMs
      timestamp += lapDurationMs

      // 空白期間内のラップは記録しない(elapsedMs/timestampは進めて連続性を保つ)
      if (isInGap(timestamp)) continue

      generated.push({
        id: crypto.randomUUID(),
        timestamp,
        elapsedMs,
        lapDurationMs,
        sessionId,
      })

      if (isTicketMode.value && elapsedMs >= TICKET_DURATION_MS) {
        completedTickets += 1
        if (completedTickets >= MAX_TICKETS) break
        sessionId = createSessionId()
        elapsedMs = 0
      }
    }

    laps.value = generated
    currentSessionId.value = sessionId
  }

  return {
    laps: readonly(laps),
    allModeLaps,
    currentSessionId: readonly(currentSessionId),
    recordedTicketCount,
    lapLabels,
    currentLap,
    currentLapLabel,
    addLap,
    splitLap,
    deleteLap,
    deleteLapCompletely,
    reset,
    startNewSession,
    loadTestData,
  }
}
