// アプリアイコン（SVG / PNG）と、リンク埋め込み用のプレビュー画像（OGP）を生成するスクリプト
// 使い方: node scripts/generate-icons.mjs
//   （Playwright が未導入なら NODE_PATH=$(npm root -g) を付けるか npm i -D playwright）
// デザイン: 単色の藍の背景に、白い太線のストップウォッチ。経過時間を水色の扇形で表す。
//   グラデーション・金色・星・魔法陣は使わない（フラットでシンプルな見た目にする）
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const BG = '#4338ca' // 背景（アプリのテーマ色と同じ藍）
const FG = '#ffffff' // ストップウォッチ本体
const ACCENT = '#67e8f9' // 経過時間の扇形（水色）
const C = 256 // 512x512 座標系の中心
const CY = 284 // 文字盤の中心（上に竜頭があるので少し下げる）
const R = 158 // 文字盤の半径

const f = (n) => n.toFixed(1)
// 極座標 → 直交座標（角度0が真上、時計回り）
const pt = (r, a) => `${f(C + r * Math.sin(a))} ${f(CY - r * Math.cos(a))}`
const deg = (d) => (d * Math.PI) / 180

// 0°（真上）から a° までの扇形
const sector = (r, a) => `M${C} ${CY}L${pt(r, 0)}A${r} ${r} 0 ${a > 180 ? 1 : 0} 1 ${pt(r, deg(a))}Z`

// ストップウォッチの図柄。detail=false は小サイズ（favicon）用で、細かい目盛りを省く
const motif = ({ detail = true } = {}) => {
  const ringW = detail ? 34 : 44
  const parts = [
    // 竜頭（上のボタン）と、その付け根
    `<rect x="${C - 34}" y="${CY - R - 92}" width="68" height="40" rx="14" fill="${FG}"/>`,
    `<rect x="${C - 15}" y="${CY - R - 60}" width="30" height="44" fill="${FG}"/>`,
    // 右上のラップボタン（45°方向に傾けて配置）
    `<rect x="${C - 20}" y="${CY - R - 46}" width="40" height="34" rx="10" fill="${FG}" transform="rotate(45 ${C} ${CY})"/>`,
    // 経過時間の扇形と、外枠のリング
    `<path d="${sector(R - ringW / 2 - 14, 130)}" fill="${ACCENT}"/>`,
    `<circle cx="${C}" cy="${CY}" r="${R}" fill="none" stroke="${FG}" stroke-width="${ringW}"/>`,
  ]
  if (detail) {
    // 15秒ごとの4つの目盛り
    const ticks = [0, 90, 180, 270].map((a) => `M${pt(R - 38, deg(a))}L${pt(R - 60, deg(a))}`).join('')
    parts.push(`<path d="${ticks}" stroke="${FG}" stroke-width="14" stroke-linecap="round"/>`)
  }
  // 針と中心の軸
  parts.push(
    `<path d="M${C} ${CY}L${pt(R - (detail ? 56 : 46), deg(130))}" stroke="${FG}" stroke-width="${detail ? 18 : 28}" stroke-linecap="round"/>`,
    `<circle cx="${C}" cy="${CY}" r="${detail ? 20 : 26}" fill="${FG}"/>`,
  )
  return parts.join('')
}

// scale: 図柄の縮小率（マスカブル／iOS 用に余白を確保） / rounded: 背景を角丸にするか
const svg = ({ detail = true, scale = 1, rounded = false } = {}) => {
  const t = scale === 1 ? '' : ` transform="translate(${C} ${C}) scale(${scale}) translate(-${C} -${C})"`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512"${rounded ? ' rx="112"' : ''} fill="${BG}"/><g${t}>${motif({ detail })}</g></svg>\n`
}

// リンク埋め込み（X・Discord・LINE など）用のプレビュー画像 1200x630
// 構成: 明るい背景に、左上の小さなロゴ行・大きな計測タイム表示・ラップ風の説明。
//   右下にストップウォッチの図柄を大きく、はみ出させて配置する（「アイコン左＋見出し右」の定番構成は避ける）
const ogHtml = () => {
  // 白い部分を藍に塗り替えて、明るい背景の上でも見えるようにする
  const watch = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${motif().replaceAll(FG, BG)}</svg>`
  const logo = svg({ detail: false, rounded: true })
  const b64 = (x) => Buffer.from(x).toString('base64')
  return `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;700;900&display=block" rel="stylesheet">
<style>
html,body{margin:0}
body{width:1200px;height:630px;position:relative;overflow:hidden;background:#eef2ff;box-sizing:border-box;padding:64px 80px;
  font-family:'M PLUS Rounded 1c',sans-serif;color:#1e1b4b}
.watch{position:absolute;right:-110px;bottom:-150px;width:640px;height:640px;opacity:.95}
.logo{display:flex;align-items:center;gap:18px;font-size:40px;font-weight:900;letter-spacing:.06em;color:${BG}}
.logo img{width:64px;height:64px}
.time{margin-top:54px;font-size:150px;font-weight:700;line-height:1;letter-spacing:.02em;font-variant-numeric:tabular-nums;color:${BG}}
.time small{font-size:96px}
.laps{margin-top:44px;display:flex;flex-direction:column;gap:12px;font-size:32px;font-weight:500}
.laps span{display:inline-block;padding:6px 18px;border-radius:999px;background:#fff;border:3px solid #c7d2fe;width:fit-content}
</style></head><body>
<img class="watch" src="data:image/svg+xml;base64,${b64(watch)}">
<div class="logo"><img src="data:image/svg+xml;base64,${b64(logo)}">WIZARD TIMER</div>
<div class="time">05:32<small>.18</small></div>
<div class="laps"><span>周回タイム計測に特化した</span><span>ストップウォッチ／ラップ計測アプリ</span></div>
</body></html>`
}

const pub = (p) => fileURLToPath(new URL(`../public/${p}`, import.meta.url))

writeFileSync(pub('favicon.svg'), svg({ detail: false, rounded: true }))

const pngs = [
  ['pwa-192x192.png', svg({ rounded: true }), 192],
  ['pwa-512x512.png', svg({ rounded: true }), 512],
  ['maskable-icon-512x512.png', svg({ scale: 0.78 }), 512], // 安全領域（中心80%の円）に収める
  ['apple-touch-icon-180x180.png', svg({ scale: 0.92 }), 180], // 角丸は iOS が付ける
]

// ESM は NODE_PATH を見ないため require 経由で読み込む（グローバル導入の Playwright にも対応）
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch()
const page = await browser.newPage()
for (const [out, content, size] of pngs) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}img{display:block;width:${size}px;height:${size}px}</style>` +
      `<img src="data:image/svg+xml;base64,${Buffer.from(content).toString('base64')}">`,
  )
  await page.screenshot({ path: pub(out), omitBackground: true })
}

// OGP 画像は Web フォントの読み込みを待ってから撮る
await page.setViewportSize({ width: 1200, height: 630 })
await page.setContent(ogHtml(), { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: pub('og-image.png') })

await browser.close()
console.log('icons generated')
