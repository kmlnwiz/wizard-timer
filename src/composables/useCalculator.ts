import { ref } from 'vue'

/**
 * 計算ツールの入力値。モーダルを閉じると中身のコンポーネントは破棄されるため、
 * モジュールのトップレベルに置いて開き直しても入力が残るようにする(保存はしない)。
 */
export type CalculatorTab = 'speed' | 'compare' | 'goal' | 'requiredLap'
export type GoalUnit = 'pt' | 'lap'

const activeTab = ref<CalculatorTab>('speed')
/** 計算に使う1周あたりのポイント。null は設定値を使う */
const pointsPerLapOverride = ref<number | null>(null)

const speedLapMs = ref<number | null>(null)
const compareLapAMs = ref<number | null>(null)
const compareLapBMs = ref<number | null>(null)

const goalTarget = ref<number | null>(null)
const goalCurrent = ref<number | null>(null)
const goalUnit = ref<GoalUnit>('pt')
const goalLapMs = ref<number | null>(null)

const requiredTarget = ref<number | null>(null)
const requiredUnit = ref<GoalUnit>('pt')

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
