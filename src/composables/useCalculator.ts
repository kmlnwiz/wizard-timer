import { ref } from 'vue'
import type { SpeedUnit } from '@/types/settings'

/**
 * 計算ツールの入力値。モーダルを閉じると中身のコンポーネントは破棄されるため、
 * モジュールのトップレベルに置いて開き直しても入力が残るようにする(保存はしない)。
 */
export type CalculatorTab = 'speed' | 'compare' | 'goal' | 'requiredLap'

const activeTab = ref<CalculatorTab>('speed')
/** 計算に使う1周あたりのポイント。開くたびに設定値を入れ直す。null(空欄)はポイント無しで計算する */
const pointsPerLapOverride = ref<number | null>(null)

const speedLapMs = ref<number | null>(null)
const compareLapAMs = ref<number | null>(null)
const compareLapBMs = ref<number | null>(null)

const goalTarget = ref<number | null>(null)
const goalCurrent = ref<number | null>(null)
const goalUnit = ref<SpeedUnit>('pt')
const goalLapMs = ref<number | null>(null)

const requiredTarget = ref<number | null>(null)
const requiredUnit = ref<SpeedUnit>('pt')

export function useCalculator() {
  return {
    activeTab,
    pointsPerLapOverride,
    speedLapMs,
    compareLapAMs,
    compareLapBMs,
    goalTarget,
    goalCurrent,
    goalUnit,
    goalLapMs,
    requiredTarget,
    requiredUnit,
  }
}
