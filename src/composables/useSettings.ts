import { ref, readonly, watch } from 'vue'
import type { AppSettings } from '@/types/settings'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { DEFAULT_SETTINGS } from '@/constants/defaultSettings'
import { loadJson, saveJson } from './useLocalStorage'

const settings = ref<AppSettings>({
  ...DEFAULT_SETTINGS,
  ...loadJson<Partial<AppSettings>>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS),
})

watch(
  settings,
  (value) => {
    saveJson(STORAGE_KEYS.SETTINGS, value)
  },
  // 変更した瞬間に保存する(直後に再読み込み・アプリ終了しても計測モードなどが失われないように)
  { deep: true, flush: 'sync' },
)

export function useSettings() {
  function setMeasureMode(mode: AppSettings['measureMode']): void {
    settings.value.measureMode = mode
  }

  function setLapKey(key: string): void {
    settings.value.lapKey = key
  }

  function setToggleKey(key: string): void {
    settings.value.toggleKey = key
  }

  function setStartFromZeroKey(key: string): void {
    settings.value.startFromZeroKey = key
  }

  function setDarkMode(mode: AppSettings['darkMode']): void {
    settings.value.darkMode = mode
  }

  function setPointsPerLap(points: number): void {
    settings.value.pointsPerLap = points
  }

  /**
   * 合計枚数(使用済み+残り)を0以上の整数に丸めて保存する。数値でなければ無視する。
   * 画面からは残り枚数で指定する(useStopwatch の setRemainingTickets)ため、上限はそちらで制限する
   */
  function setTicketTotal(total: number): void {
    if (!Number.isFinite(total)) return
    settings.value.ticketTotal = Math.max(0, Math.floor(total))
  }

  function setSlotBoundaryMinute(minute: AppSettings['slotBoundaryMinute']): void {
    settings.value.slotBoundaryMinute = minute
  }

  return {
    settings: readonly(settings),
    setMeasureMode,
    setLapKey,
    setToggleKey,
    setStartFromZeroKey,
    setDarkMode,
    setPointsPerLap,
    setTicketTotal,
    setSlotBoundaryMinute,
  }
}
