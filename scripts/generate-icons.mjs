// アプリアイコン（SVG / PNG）を生成するスクリプト
// 使い方: node scripts/generate-icons.mjs
//   （Playwright が未導入なら NODE_PATH=$(npm root -g) を付けるか npm i -D playwright）
// デザイン: 藍色のグラデーション背景に、金の細線で描いた「時計の魔法陣」
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const GOLD = '#e8c67e'
const BG_IN = '#3b3aa8' // グラデーション中心（明るい藍）
const BG_OUT = '#14123f' // グラデーション外側（深い藍）
const C = 256 // 512x512 座標系の中心

const f = (n) => n.toFixed(1)
// 極座標 → 直交座標（角度0が真上、時計回り）
const pt = (r, a) => `${f(C + r * Math.sin(a))} ${f(C - r * Math.cos(a))}`

// 五芒星（中心の星）
const star5 = (R, r) =>
  Array.from({ length: 10 }, (_, i) => `${i ? 'L' : 'M'}${pt(i % 2 ? r : R, (i * Math.PI) / 5)}`).join('') + 'Z'
// 正三角形（2つ重ねて六芒星にする）
const tri = (r, rot) =>
  Array.from({ length: 3 }, (_, i) => `${i ? 'L' : 'M'}${pt(r, rot + (i * 2 * Math.PI) / 3)}`).join('') + 'Z'
// 文字盤の目盛り（r1〜r2 の線を n 本）
const ticks = (r1, r2, n, w) =>
  `<path d="${Array.from({ length: n }, (_, i) => `M${pt(r1, (i * 2 * Math.PI) / n)}L${pt(r2, (i * 2 * Math.PI) / n)}`).join('')}" stroke="${GOLD}" stroke-width="${w}" stroke-linecap="round"/>`
const ring = (r, w, extra = '') => `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${GOLD}" stroke-width="${w}"${extra}/>`

const defs = `<defs>
<radialGradient id="bg" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="${BG_IN}"/><stop offset="1" stop-color="${BG_OUT}"/></radialGradient>
<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${GOLD}" stop-opacity=".35"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient>
</defs>`

// 時計の針と、中心で光る星
const hands = (w) => `<path d="M${C} ${C}V138M${C} ${C}L330 300" stroke="${GOLD}" stroke-width="${w}" stroke-linecap="round"/>`
const center = `<circle cx="${C}" cy="${C}" r="60" fill="url(#glow)"/><path d="${star5(30, 13)}" fill="${GOLD}"/>`

// 通常版：二重の外周 + 60目盛り + 12目盛り + 内周 + 六芒星
const motifFull = [
  ring(200, 5),
  ring(182, 3),
  ticks(184, 198, 60, 2.5),
  ticks(150, 176, 12, 6),
  ring(146, 3),
  `<path d="${tri(146, 0)}${tri(146, Math.PI)}" fill="none" stroke="${GOLD}" stroke-width="3" opacity=".55"/>`,
  hands(12),
  center,
].join('')

// 小サイズ（favicon）用：細かい線は潰れるので太く・少なくする
const motifSmall = [ring(196, 16), ticks(140, 172, 12, 14), hands(26), `<path d="${star5(46, 20)}" fill="${GOLD}"/>`].join('')

// scale: 図柄の縮小率（マスカブル／iOS 用に余白を確保） / rounded: 背景を角丸にするか
const svg = ({ motif = motifFull, scale = 1, rounded = false } = {}) => {
  const t = scale === 1 ? '' : ` transform="translate(${C} ${C}) scale(${scale}) translate(-${C} -${C})"`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}<rect width="512" height="512"${rounded ? ' rx="112"' : ''} fill="url(#bg)"/><g${t}>${motif}</g></svg>\n`
}

const pub = (p) => fileURLToPath(new URL(`../public/${p}`, import.meta.url))

writeFileSync(pub('favicon.svg'), svg({ motif: motifSmall, rounded: true }))

const pngs = [
  ['pwa-192x192.png', svg({ rounded: true }), 192],
  ['pwa-512x512.png', svg({ rounded: true }), 512],
  ['maskable-icon-512x512.png', svg({ scale: 0.8 }), 512], // 安全領域（中心80%の円）に収める
  ['apple-touch-icon-180x180.png', svg({ scale: 0.94 }), 180], // 角丸は iOS が付ける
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
await browser.close()
console.log('icons generated')
