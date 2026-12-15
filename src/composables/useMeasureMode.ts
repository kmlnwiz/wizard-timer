import { computed } from 'vue'
import type { MeasureMode } from '@/types/settings'
import { useSettings } from './useSettings'

const { settings } = useSettings()

const mode = computed<MeasureMode>(() => settings.value.measureMode)
const isTicketMode = computed(() => mode.value === 'ticket')

/**
 * 履歴・ストップウォッチなど、計測モードごとに分けて保存するデータのキー。
 * 通常モードは従来のキーをそのまま使い、既存データを引き継ぐ。
 */
export function modeStorageKey(baseKey: string, target: MeasureMode = mode.value): string {
  return target === 'ticket' ? `${baseKey}:ticket` : baseKey
}

/** モードの切り替えは計測中の状態を壊さないよう useStopwatch の switchMode から行う */
export function useMeasureMode() {
  return { mode, isTicketMode }
}
