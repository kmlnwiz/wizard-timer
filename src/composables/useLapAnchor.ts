import { shallowRef, computed, readonly, watch } from 'vue'
import type { LapRecord } from '@/types/lap'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { loadJson, saveJson } from './useLocalStorage'
import { useLapHistory } from './useLapHistory'

/** 「このラップの開始から何時間経過したか」を表示するための起点 */
interface LapAnchor {
  lapId: string
  /** 起点指定時点でのラップ開始時刻(epoch ms)。対象ラップが分割・削除で消えた場合のフォールバック */
  startAt: number
}

const anchor = shallowRef<LapAnchor | null>(loadJson<LapAnchor | null>(STORAGE_KEYS.LAP_ANCHOR, null))

watch(anchor, (value) => {
  saveJson(STORAGE_KEYS.LAP_ANCHOR, value)
})

function lapStartAt(lap: LapRecord): number {
  return lap.timestamp - lap.lapDurationMs
}

const { laps } = useLapHistory()

// 全履歴消去などでラップが無くなったら起点も解除する
watch(
  () => laps.value.length,
  (length) => {
    if (length === 0) anchor.value = null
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

  /** 表示用ラベル。例: 「ラップ30」。対象ラップが消えている場合は null */
  const anchorLabel = computed(() => (anchorIndex.value >= 0 ? `ラップ${anchorIndex.value + 1}` : null))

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

  return {
    anchor: readonly(anchor),
    anchorStartAt,
    anchorLabel,
    setAnchor,
    clearAnchor,
    toggleAnchor,
  }
}
