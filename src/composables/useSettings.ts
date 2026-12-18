import { ref, readonly, watch } from 'vue'
import type { AppSettings } from '@/types/settings'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { DEFAULT_POINTS_PER_LAP, DEFAULT_SETTINGS, SETTINGS_VERSION } from '@/constants/defaultSettings'
import { loadJson, saveJson } from './useLocalStorage'

const saved = loadJson<Partial<AppSettings> | null>(STORAGE_KEYS.SETTINGS, null)
const settings = ref<AppSettings>({ ...DEFAULT_SETTINGS, ...saved })

// 旧バージョン(version無し)は設定を丸ごと保存していたため、ポイント未設定(0)も保存されている。
// 既定値を 13500 にした変更が既存の利用者にも効くよう、一度だけ未設定を既定値に置き換える。
// 以降(version 2)は空欄にすれば未設定のまま保存される
if (saved && (saved.version ?? 1) < 2 && !saved.pointsPerLap) {
  settings.value.pointsPerLap = DEFAULT_POINTS_PER_LAP
}
settings.value.version = SETTINGS_VERSION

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
