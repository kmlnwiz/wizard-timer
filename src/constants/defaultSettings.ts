import type { AppSettings } from '@/types/settings'

/** 設定できるチケット枚数の上限 */
export const MAX_TICKETS = 52

/** 1周あたりのポイントの既定値 */
export const DEFAULT_POINTS_PER_LAP = 13500

/** 設定の保存形式のバージョン。2: 1周あたりのポイントの既定値を 13500 にした */
export const SETTINGS_VERSION = 2

export const DEFAULT_SETTINGS: AppSettings = {
  version: SETTINGS_VERSION,
  measureMode: 'event',
  lapKey: ' ',
  toggleKey: '',
  startFromZeroKey: '',
  pointsPerLap: DEFAULT_POINTS_PER_LAP,
  speedUnit: 'pt',
  showPacemaker: true,
  ticketTotal: MAX_TICKETS,
  slotBoundaryMinute: 55,
}

/** ラップ確定操作の連打防止クールダウン(ms) */
export const LAP_COOLDOWN_MS = 3000

/** チケット1枚の時間(ms)。これを超えた周回の記録でチケット終了になる */
export const TICKET_DURATION_MS = 60 * 60 * 1000

/** 分割後の1件あたりのラップタイムがこの値以下になる分割は禁止する(現実的にあり得ない短さ) */
export const MIN_SPLIT_LAP_MS = 30000
