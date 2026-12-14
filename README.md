# WIZARD TIMER

周回タイム計測に特化したストップウォッチ／ラップ計測アプリです。金曜16:00〜月曜16:00の72時間イベントを想定し、ラップの記録・統計・時速（周回数／ポイント）の可視化を行います。

## 主な機能

- **ストップウォッチ / ラップ計測**
  - 開始・停止・再開（経過秒数が残っている場合は「再開」表示）
  - 「0秒から」スタート（履歴は残したまま新しい計測セッションを開始）
  - 現在ラップの秒数リセット
  - ラップ記録（3秒クールダウンで連打を防止）
  - 起点ラップ表示（ラップの行をタップで起点に設定し、タイムの下に「ラップNから」の実経過時間を表示。もう一度タップまたは×で解除。解除するまで保持）
  - ラップ一覧の先頭に計測中のラップ（現在ラップのタイム）を表示。計測中のラップも起点に設定でき、ラップを記録するとそのラップに起点を引き継ぐ
  - **リロードしても計測中なら継続**（`localStorage` に状態を保存し、経過時間を再計算して復元）
- **時計パネル** — 現在時刻・金曜16:00からの経過・月曜16:00までのカウントダウンを秒まで並列表示
- **ラップ統計** — 直近1時間 / 前の1時間（平均ラップ・最速ラップ・時速）と、全体統計（平均ラップ・最速ラップ・平均時速・最高時速）
- **サマリ** — 合計時間・合計ラップ数・平均ラップ・最速ラップ・平均時速・最高時速・理論時速、時間枠ごとの周回数／平均ラップの複合グラフ、画像（PNG）保存
- **時速表示** — 1周あたりのポイントを設定すると `pt/h`、未設定時は `周/h`
- **ラップ編集** — ラップの分割・削除（後続への時間合算あり／完全削除）
- **データ管理** — CSV ダウンロード、全履歴リセット（リセット前の CSV 保存を案内）
- **キーバインド** — ラップ / 開始・停止 / 0秒から開始 に任意キーを割り当て
- **ダークモード** — システム / ライト / ダーク
- **PWA 対応** — ホーム画面に追加してアプリとして起動可能。一度開けばオフラインでも動作（新バージョンは自動更新）
- **壁紙** — 好きな画像を背景に設定（透過率80%固定、文字にふちを付けて視認性を確保。サマリの画像保存には含まれない）

## 技術スタック

- [Vue 3](https://vuejs.org/)（`<script setup>` + Composition API）
- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Chart.js](https://www.chartjs.org/)（サマリグラフ）
- [html2canvas](https://html2canvas.hertzen.com/)（サマリの画像保存）
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)（PWA / Service Worker）
- フォント: M PLUS Rounded 1c（Google Fonts）

## セットアップ

```bash
npm install
```

## 開発

```bash
npm run dev        # 開発サーバー起動
npm run typecheck  # 型チェック
npm run build      # 型チェック + 本番ビルド
npm run preview    # ビルド結果のプレビュー
```

## アプリアイコン

藍色のグラデーションに金の細線で描いた「時計の魔法陣」のアイコンです（Wiz Ranker とテイストを揃えています）。`scripts/generate-icons.mjs` で SVG / PNG を生成します。

```bash
NODE_PATH=$(npm root -g) node scripts/generate-icons.mjs  # Playwright（Chromium）で PNG を書き出し
```

## ディレクトリ構成（抜粋）

```
src/
├─ components/
│  ├─ stopwatch/   ストップウォッチ表示・操作・ラップボタン
│  ├─ laps/        ラップ一覧・分割/削除ダイアログ
│  ├─ clock/       現在時刻・カウントダウン
│  ├─ stats/       ラップ統計・サマリ・グラフ
│  ├─ settings/    ポイント/キーバインド/データ管理設定
│  ├─ layout/      ヘッダー・スマホ用タブバー
│  └─ ui/          汎用ボタン・モーダル・等幅数字
├─ composables/    useStopwatch / useLapHistory / useStats / useSummary など
├─ utils/          時間・日付・ラップ集計・統計表示・CSV
├─ constants/      既定設定・ストレージキー
└─ types/          型定義
```

## データの保存

すべてのデータはブラウザの `localStorage` に保存されます（サーバー送信なし）。

| キー | 内容 |
|---|---|
| `wizard-timer:laps` | ラップ履歴 |
| `wizard-timer:session-id` | 現在の計測セッションID（リロード後もラップ差分を継続するため） |
| `wizard-timer:settings` | ポイント・キーバインド設定 |
| `wizard-timer:dark-mode` | ダークモード設定 |
| `wizard-timer:stopwatch` | ストップウォッチの状態（リロード継続用） |
| `wizard-timer:lap-anchor` | 経過時間表示の起点ラップ |
| `wizard-timer:wallpaper` | 壁紙画像（長辺1920pxに縮小して保存） |

## 集計の考え方

- イベントは直近の金曜16:00を起点とした72時間。
- 実測枠は `NN:55` 〜 次の `NN:55` の1時間単位。
- 各枠の周回数がその時間の「時速」に相当し、1周あたりのポイントを設定するとポイント時速（`pt/h`）に換算されます。
- 理論時速は、最速ラップのペースで1時間回り続けた場合の周回数から算出します。
