import { shallowRef, computed, readonly, watch } from 'vue'
import type { LapRecord } from '@/types/lap'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { loadJson, saveJson } from './useLocalStorage'
import { useLapHistory } from './useLapHistory'
import { modeStorageKey, useMeasureMode } from './useMeasureMode'

/** 「このラップの開始から何時間経過したか」を表示するための起点 */
interface LapAnchor {
  lapId: string
  /** 起点指定時点でのラップ開始時刻(epoch ms)。対象ラップが分割・削除で消えた場合のフォールバック */
  startAt: number
}

/** 計測中(未記録)のラップを起点にしたときの lapId。ラップ記録時に実IDへ置き換える */
export const CURRENT_LAP_ANCHOR_ID = '__current__'

function loadAnchor(): LapAnchor | null {
  return loadJson<LapAnchor | null>(modeStorageKey(STORAGE_KEYS.LAP_ANCHOR), null)
}

const { mode } = useMeasureMode()
const anchor = shallowRef<LapAnchor | null>(loadAnchor())

watch(
  anchor,
  (value) => {
    saveJson(modeStorageKey(STORAGE_KEYS.LAP_ANCHOR), value)
  },
  { flush: 'sync' },
)

watch(
  mode,
  () => {
    anchor.value = loadAnchor()
  },
  { flush: 'sync' },
)

function lapStartAt(lap: LapRecord): number {
  return lap.timestamp - lap.lapDurationMs
}

const { laps, lapLabels, currentLapLabel } = useLapHistory()

// 全履歴消去などでラップが無くなったら起点も解除する
watch(
  [() => laps.value.length, mode] as const,
  ([length, newMode], [, oldMode]) => {
    // モード切り替えで件数が変わっただけのときは、切り替え先の起点を残す
    if (length === 0 && newMode === oldMode) anchor.value = null
  },
)

export function useLapAnchor() {
  const anchorIndex = computed(() => {
    const current = anchor.value
    if (!current) return -1
    return laps.value.findIndex((l) => l.id === current.lapId)
  })

  /**
   * 起点の開始時刻(実時間, epoch ms)。対象ラップが残っていればその最新の開始時刻を使い、
   * 分割などで消えていれば指定時点の開始時刻を使う。
   */
  const anchorStartAt = computed<number | null>(() => {
    const current = anchor.value
    if (!current) return null
    const lap = laps.value[anchorIndex.value]
    return lap ? lapStartAt(lap) : current.startAt
  })

  const isCurrentLapAnchor = computed(() => anchor.value?.lapId === CURRENT_LAP_ANCHOR_ID)

  /** 表示用ラベル。例: 「ラップ30」。対象ラップが消えている場合は null */
  const anchorLabel = computed(() => {
    if (isCurrentLapAnchor.value) return currentLapLabel.value
    return anchorIndex.value >= 0 ? lapLabels.value[anchorIndex.value] : null
  })

  function setAnchor(lap: LapRecord): void {
    anchor.value = { lapId: lap.id, startAt: lapStartAt(lap) }
  }

  function clearAnchor(): void {
    anchor.value = null
  }

  /** 同じラップをもう一度選んだら解除する */
  function toggleAnchor(lap: LapRecord): void {
    if (anchor.value?.lapId === lap.id) clearAnchor()
    else setAnchor(lap)
  }

  /**
   * 計測中のラップを起点にする(同じ操作をもう一度で解除)。
   * startAt は現在ラップの開始時刻(= 今 - 現在ラップの経過時間)。
   */
  function toggleCurrentLapAnchor(startAt: number): void {
    if (isCurrentLapAnchor.value) clearAnchor()
    else anchor.value = { lapId: CURRENT_LAP_ANCHOR_ID, startAt }
  }

  /** 計測中ラップを起点にしていた場合、記録されたラップに起点を引き継ぐ */
  function bindCurrentLapAnchor(lap: LapRecord): void {
    if (isCurrentLapAnchor.value) anchor.value = { lapId: lap.id, startAt: lapStartAt(lap) }
  }

  return {
    anchor: readonly(anchor),
    isCurrentLapAnchor,
    toggleCurrentLapAnchor,
    bindCurrentLapAnchor,
    anchorStartAt,
    anchorLabel,
    setAnchor,
    clearAnchor,
    toggleAnchor,
  }
}
