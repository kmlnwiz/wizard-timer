import { ref, computed, readonly, watch } from 'vue'
import type { MeasureMode } from '@/types/settings'
import { LAP_COOLDOWN_MS, MAX_TICKETS, TICKET_DURATION_MS } from '@/constants/defaultSettings'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { loadJson, saveJson } from './useLocalStorage'
import { useLapHistory } from './useLapHistory'
import { useLapAnchor } from './useLapAnchor'
import { useSettings } from './useSettings'
import { modeStorageKey, useMeasureMode } from './useMeasureMode'

const TICK_MS = 50

/** リロードをまたいで計測を継続するために保存する状態 */
interface StopwatchPersisted {
  isRunning: boolean
  /** 計測開始の絶対時刻(epoch ms)。計測中とチケット終了直後のみ意味を持つ */
  startedAt: number
  /** 停止中に保持している経過時間(ms) */
  elapsedMs: number
  lapBaselineMs: number
  /** チケットが終了し、次のチケットを使うかの選択待ちか(旧バージョンの保存値には無い) */
  ticketFinished?: boolean
  /** 最後にラップを記録した時刻(epoch ms)。リロード後も連打防止のクールダウンを続けるため */
  lastLapAt?: number | null
}

const isRunning = ref(false)
const elapsedMs = ref(0)
const lastLapAt = ref<number | null>(null)
/** 現在進行中のラップの起点となる elapsedMs 値。current-lap-elapsed = elapsedMs - lapBaselineMs */
const lapBaselineMs = ref(0)
/** チケットが終了し、次のチケットを使うかの選択待ちか */
const ticketFinished = ref(false)

const { mode, isTicketMode } = useMeasureMode()

let startedAt = 0
let intervalId: ReturnType<typeof setInterval> | null = null

function persist(): void {
  const state: StopwatchPersisted = {
    isRunning: isRunning.value,
    startedAt,
    elapsedMs: elapsedMs.value,
    lapBaselineMs: lapBaselineMs.value,
    ticketFinished: ticketFinished.value,
    lastLapAt: lastLapAt.value,
  }
  saveJson(modeStorageKey(STORAGE_KEYS.STOPWATCH), state)
}

function tick(): void {
  elapsedMs.value = Date.now() - startedAt
}

function startInterval(): void {
  if (intervalId !== null) return
  intervalId = setInterval(tick, TICK_MS)
}

function stopInterval(): void {
  if (intervalId === null) return
  clearInterval(intervalId)
  intervalId = null
}

// モジュール初期化時に保存済みの状態を復元する。
// 計測中だった場合は、保存した絶対開始時刻から現在までの経過を再計算して継続する。
function restore(): void {
  const saved = loadJson<StopwatchPersisted | null>(modeStorageKey(STORAGE_KEYS.STOPWATCH), null)
  stopInterval()
  lastLapAt.value = saved?.lastLapAt ?? null
  startedAt = saved?.startedAt ?? 0
  lapBaselineMs.value = saved?.lapBaselineMs ?? 0
  ticketFinished.value = saved?.ticketFinished ?? false
  isRunning.value = saved?.isRunning ?? false
  if (isRunning.value) {
    tick()
    startInterval()
  } else {
    elapsedMs.value = saved?.elapsedMs ?? 0
  }
}
restore()

// 計測モードを切り替えたら、そのモードの状態に差し替える
watch(mode, restore, { flush: 'sync' })

export function useStopwatch() {
  const { addLap, startNewSession, recordedTicketCount, currentLap } = useLapHistory()
  const { bindCurrentLapAnchor, isCurrentLapAnchor, clearAnchor } = useLapAnchor()
  const { settings, setMeasureMode, setTicketTotal } = useSettings()

  /** 使用済みのチケット枚数(記録から自動で数える)。使用中のチケットは1周目の計測中でも使用済みとして数える */
  const usedTickets = computed(() => (isRunning.value ? currentLap.value.ticketNo : recordedTicketCount.value))

  /** 残りのチケット枚数 */
  const remainingTickets = computed(() => Math.max(0, settings.value.ticketTotal - usedTickets.value))

  /**
   * 残り枚数を直接指定する(0〜上限枚数)。
   * ラップを記録し忘れたなどで使用済みの数がずれても、実際の残り枚数に合わせられるよう、
   * 合計枚数 = 使用済み + 指定した残り として保存する
   */
  function setRemainingTickets(remaining: number): void {
    if (!Number.isFinite(remaining)) return
    const clamped = Math.min(MAX_TICKETS, Math.max(0, Math.floor(remaining)))
    setTicketTotal(usedTickets.value + clamped)
  }

  /** 計測モードを切り替える。計測中の切り替えは記録の取り違えになるため受け付けない */
  function switchMode(next: MeasureMode): void {
    if (isRunning.value) return
    setMeasureMode(next)
  }

  function start(): void {
    if (isRunning.value) return
    startedAt = Date.now() - elapsedMs.value
    isRunning.value = true
    startInterval()
    persist()
  }

  /** iPhoneのストップウォッチの「停止」と同じ挙動。経過時間を保持したまま計測を止める */
  function pause(): void {
    if (!isRunning.value) return
    tick()
    stopInterval()
    isRunning.value = false
    persist()
  }

  function toggle(): void {
    if (isRunning.value) pause()
    else start()
  }

  /**
   * 現在進行中のラップの表示だけを0秒に戻す(絶対経過時間はそのまま継続させる)。
   * 絶対経過時間を巻き戻すと、既に記録済みのラップとの差分計算が壊れるため触らない。
   */
  function resetElapsed(): void {
    if (isRunning.value) tick()
    lapBaselineMs.value = elapsedMs.value
    persist()
  }

  /** 経過時間・現在ラップともに0にリセットしてから計測を開始する */
  function startFromZero(): void {
    elapsedMs.value = 0
    lapBaselineMs.value = 0
    lastLapAt.value = null
    ticketFinished.value = false
    startNewSession()
    startedAt = Date.now()
    isRunning.value = true
    startInterval()
    persist()
  }

  /** チケットを使う。同時に1周目の計測を開始する */
  function startTicket(): void {
    if (isRunning.value || remainingTickets.value === 0) return
    startFromZero()
  }

  /** チケットの計測を終えて待機状態に戻す(終了後の「計測を終わる」と途中終了の両方で使う) */
  function endTicket(): void {
    stopInterval()
    isRunning.value = false
    ticketFinished.value = false
    elapsedMs.value = 0
    lapBaselineMs.value = 0
    // 記録されないまま終わるラップを起点にしていた場合は解除する
    if (isCurrentLapAnchor.value) clearAnchor()
    persist()
  }

  /**
   * 末尾ラップを「次(=現在進行中のラップ)に合算」した際に呼ぶ。
   * 現在進行中のラップの起点を過去にずらすことで、削除した分の時間を加算する。
   * チケットの最終ラップだった場合は終了を取り消し、実時間のまま計測を再開する。
   */
  function absorbIntoCurrentLap(ms: number): void {
    if (ticketFinished.value) {
      ticketFinished.value = false
      isRunning.value = true
      tick()
      startInterval()
    }
    lapBaselineMs.value -= ms
    persist()
  }

  const canLap = computed(() => {
    if (!isRunning.value) return false
    if (lastLapAt.value === null) return true
    // elapsedMs.value を参照することで、50ms tick のたびにクールダウン経過を再評価する
    void elapsedMs.value
    return Date.now() - lastLapAt.value >= LAP_COOLDOWN_MS
  })

  /** ラップを記録する。3秒クールダウン中の連打は無視する */
  function recordLap(): void {
    if (!canLap.value) return
    tick()
    const record = addLap(elapsedMs.value, elapsedMs.value - lapBaselineMs.value)
    bindCurrentLapAnchor(record)
    lapBaselineMs.value = elapsedMs.value
    lastLapAt.value = Date.now()
    // チケットは1時間を超えた周回の記録をもって終了する
    if (isTicketMode.value && elapsedMs.value >= TICKET_DURATION_MS) {
      stopInterval()
      isRunning.value = false
      ticketFinished.value = true
    }
    persist()
  }

  const currentLapElapsedMs = computed(() => elapsedMs.value - lapBaselineMs.value)

  return {
    isRunning: readonly(isRunning),
    elapsedMs: readonly(elapsedMs),
    ticketFinished: readonly(ticketFinished),
    usedTickets,
    remainingTickets,
    setRemainingTickets,
    currentLapElapsedMs,
    canLap,
    switchMode,
    startTicket,
    endTicket,
    start,
    pause,
    toggle,
    resetElapsed,
    startFromZero,
    absorbIntoCurrentLap,
    recordLap,
  }
}
