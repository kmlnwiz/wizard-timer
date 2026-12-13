import type { AppSettings } from '@/types/settings'

export const DEFAULT_SETTINGS: AppSettings = {
  lapKey: ' ',
  toggleKey: '',
  startFromZeroKey: '',
  darkMode: 'system',
  pointsPerLap: 0,
}

/** ラップ確定操作の連打防止クールダウン(ms) */
export const LAP_COOLDOWN_MS = 3000

/** 分割後の1件あたりのラップタイムがこの値以下になる分割は禁止する(現実的にあり得ない短さ) */
export const MIN_SPLIT_LAP_MS = 30000
