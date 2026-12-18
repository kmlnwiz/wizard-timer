export type ColorMode = 'light' | 'dark'

/** event: 通常(72時間イベント)の計測 / ticket: 1枚1時間のチケット単位の計測 */
export type MeasureMode = 'event' | 'ticket'

/** 統計の1時間枠を区切る分。55: NN:55〜次のNN:55 / 0: NN:00〜次のNN:00 */
export type SlotBoundaryMinute = 55 | 0

/** 時速・チケットの主表示。pt: ポイント(周回数を併記) / lap: 周回数(ポイントを併記) */
export type SpeedUnit = 'pt' | 'lap'

export interface AppSettings {
  /** 保存形式のバージョン。既定値の変更を既存の保存データに反映するために使う */
  version: number
  measureMode: MeasureMode
  lapKey: string
  /** 開始/停止トグルのキー。空文字は未設定 */
  toggleKey: string
  /** 0秒から開始のキー。空文字は未設定 */
  startFromZeroKey: string
  /** 1周あたりのポイント。0は未設定扱い */
  pointsPerLap: number
  /** 時速・チケットをポイントと周回数のどちらで主表示するか */
  speedUnit: SpeedUnit
  /** ラップ統計の一番上のカードにペースメーカー(見込み・+1周)を表示するか */
  showPacemaker: boolean
  /** 使えるチケットの合計枚数(使用済みを含む) */
  ticketTotal: number
  slotBoundaryMinute: SlotBoundaryMinute
}
