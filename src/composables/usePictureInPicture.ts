import { createApp, shallowRef, watch, type App } from 'vue'
import { useDarkMode } from './useDarkMode'

/**
 * 最前面ミニタイマー(Document Picture-in-Picture)。
 *
 * Chrome / Edge(PC)の Document Picture-in-Picture API は、ほかのどのウィンドウよりも
 * 常に手前に表示される小窓を開き、その中に普通の HTML を置ける。
 * ここにタイマーとラップボタンだけの小さな Vue アプリ(MiniTimer)を載せる。
 *
 * 小窓は同じページ(同じ JavaScript の世界)から開くので、useStopwatch などの状態は
 * モジュール単位で共有され、メイン画面と小窓のどちらで操作しても両方に反映される。
 */

interface DocumentPictureInPicture {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>
}
declare global {
  interface Window {
    documentPictureInPicture?: DocumentPictureInPicture
  }
}

const MINI_WIDTH = 320
const MINI_HEIGHT = 200

/** 開いている小窓。閉じているときは null */
const pipWindow = shallowRef<Window | null>(null)
const isSupported = typeof window !== 'undefined' && 'documentPictureInPicture' in window

/** 開く途中(許可待ち)か。連打で二重に開こうとしないための目印 */
let opening = false
let miniApp: App | null = null
let stopDarkSync: (() => void) | null = null

/**
 * メイン画面のスタイル(Tailwind・アイコンフォント・Webフォント)を小窓にも読み込ませる。
 * 小窓は空のページとして開くため、何もしないと装飾なしの表示になる。
 * 開発時は <style>、本番ビルドでは <link> で読み込んでいるので、両方を写す。
 */
function copyStyles(target: Document): void {
  document.querySelectorAll('style').forEach((style) => {
    target.head.appendChild(style.cloneNode(true))
  })
  document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]').forEach((link) => {
    const copy = target.createElement('link')
    copy.rel = 'stylesheet'
    // 相対パスのままだと小窓側で解決できないことがあるため、絶対URL(link.href)で指定する
    copy.href = link.href
    target.head.appendChild(copy)
  })
}

function cleanup(): void {
  miniApp?.unmount()
  miniApp = null
  stopDarkSync?.()
  stopDarkSync = null
  pipWindow.value = null
}

async function open(): Promise<void> {
  if (!isSupported || pipWindow.value || opening) return
  opening = true
  let win: Window
  try {
    // requestWindow はボタンのクリックなど、ユーザー操作の中からしか呼べない
    win = await window.documentPictureInPicture!.requestWindow({ width: MINI_WIDTH, height: MINI_HEIGHT })
  } catch {
    return
  } finally {
    opening = false
  }
  // 先に記録して、下の読み込み中にもう一度押されても二重に開かないようにする
  pipWindow.value = win
  // 小窓の×で閉じたとき(メイン画面を閉じたときも)は pagehide が来る
  win.addEventListener('pagehide', cleanup, { once: true })
  const doc = win.document
  doc.title = 'WIZARD TIMER'
  copyStyles(doc)

  // ダークモードはメイン画面の <html class="dark"> で切り替えているので、小窓にも同じクラスを付けて追従させる
  const { mode } = useDarkMode()
  stopDarkSync = watch(mode, (m) => doc.documentElement.classList.toggle('dark', m === 'dark'), { immediate: true })

  const container = doc.createElement('div')
  doc.body.style.margin = '0'
  doc.body.appendChild(container)
  // MiniTimer は useWindowFocus → このファイル、と読み込みが循環するため、開くときに読み込む
  const { default: MiniTimer } = await import('@/components/stopwatch/MiniTimer.vue')
  // 読み込み中に閉じられていたら載せない
  if (pipWindow.value !== win) return
  miniApp = createApp(MiniTimer)
  miniApp.mount(container)
}

function close(): void {
  pipWindow.value?.close()
}

function toggle(): void {
  if (pipWindow.value) close()
  else void open()
}

export function usePictureInPicture() {
  return { isSupported, pipWindow, open, close, toggle }
}
