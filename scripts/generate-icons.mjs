// アプリアイコン（SVG / PNG）を生成するスクリプト
// 使い方: node scripts/generate-icons.mjs
//   （Playwright が未導入なら NODE_PATH=$(npm root -g) を付けるか npm i -D playwright） （PNG の書き出しに Playwright の Chromium を使用）
import { writeFileSync, unlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const BG = '#4338ca' // indigo-700（アプリのテーマ色）
const FG = '#ffffff'
const STAR = '#fcd34d' // amber-300

// 4方向にとがった「きらめき」の星（中心 cx,cy / 半径 r）
const sparkle = (cx, cy, r) => {
  const k = r * 0.22 // くびれの強さ
  return `M${cx} ${cy - r}Q${cx + k} ${cy - k} ${cx + r} ${cy}Q${cx + k} ${cy + k} ${cx} ${cy + r}Q${cx - k} ${cy + k} ${cx - r} ${cy}Q${cx - k} ${cy - k} ${cx} ${cy - r}Z`
}

// 512x512 座標系のモチーフ本体（時計 + 魔法のきらめき）
const motif = `
  <circle cx="240" cy="276" r="150" fill="none" stroke="${FG}" stroke-width="30"/>
  <path d="M240 276V178M240 276l64 40" stroke="${FG}" stroke-width="28" stroke-linecap="round" fill="none"/>
  <circle cx="240" cy="276" r="18" fill="${FG}"/>
  <path d="${sparkle(372, 148, 78)}" fill="${STAR}" stroke="${BG}" stroke-width="22" stroke-linejoin="round" paint-order="stroke"/>
  <path d="${sparkle(440, 244, 24)}" fill="${STAR}"/>`

// scale: モチーフの縮小率（マスカブル／iOS 用に余白を確保する）
// rounded: 背景を角丸にするか（ブラウザ表示・favicon 用）
const svg = ({ scale = 1, rounded = false } = {}) => {
  const t = scale === 1 ? '' : ` transform="translate(256 256) scale(${scale}) translate(-256 -256)"`
  const bg = rounded
    ? `<rect width="512" height="512" rx="112" fill="${BG}"/>`
    : `<rect width="512" height="512" fill="${BG}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}<g${t}>${motif}</g></svg>\n`
}

const pub = (p) => fileURLToPath(new URL(`../public/${p}`, import.meta.url))

const variants = {
  'favicon.svg': svg({ rounded: true }),
  'pwa-icon.svg': svg({ rounded: true, scale: 0.9 }),
  'maskable-icon.svg': svg({ scale: 0.72 }), // 安全領域（中心80%の円）に収める
  'apple-touch-icon.svg': svg({ scale: 0.82 }),
}
for (const [name, content] of Object.entries(variants)) writeFileSync(pub(name), content)

const pngs = [
  ['pwa-192x192.png', 'pwa-icon.svg', 192],
  ['pwa-512x512.png', 'pwa-icon.svg', 512],
  ['maskable-icon-512x512.png', 'maskable-icon.svg', 512],
  ['apple-touch-icon-180x180.png', 'apple-touch-icon.svg', 180],
]

// ESM は NODE_PATH を見ないため require 経由で読み込む（グローバル導入の Playwright にも対応）
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch()
const page = await browser.newPage()
for (const [out, src, size] of pngs) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}img{display:block;width:${size}px;height:${size}px}</style>` +
      `<img src="data:image/svg+xml;base64,${Buffer.from(variants[src]).toString('base64')}">`,
  )
  await page.screenshot({ path: pub(out), omitBackground: true })
}
await browser.close()

// 中間 SVG のうち PNG 専用のものは残さない
for (const n of ['pwa-icon.svg', 'maskable-icon.svg', 'apple-touch-icon.svg']) unlinkSync(pub(n))
console.log('icons generated')
