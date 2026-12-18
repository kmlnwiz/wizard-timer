import { ref, watch } from 'vue'
import { usePictureInPicture } from './usePictureInPicture'

/**
 * このアプリ(メイン画面 または 最前面ミニタイマー)にキーボードのフォーカスがあるかを追跡する。
 *
 * ブラウザは、フォーカスのあるウィンドウにしか keydown を届けない。
 * 別のアプリやウィンドウを触ると window の blur が、戻ってくると focus が発火するので、
 * それを拾って「キー操作が届く状態か」を isFocused に持つ。
 * ミニタイマーの小窓にフォーカスがある間もキー操作は効く(useKeyBindings が小窓でも聞いている)ので、
 * メイン画面か小窓のどちらかにフォーカスがあれば「有効」とみなす。
 *
 * 状態はアプリ全体で1つだけ持ち(メイン画面と小窓の両方で同じ値を見る)、
 * フォーカスが外れている間はタブ・タスクバーのタイトルの先頭に印を付ける。
 */
const isFocused = ref(true)
const baseTitle = document.title
const { pipWindow } = usePictureInPicture()

function sync(): void {
  isFocused.value = document.hasFocus() || (pipWindow.value?.document.hasFocus() ?? false)
}

/**
 * メイン画面から小窓へ(またはその逆へ)フォーカスが移るときは、
 * 先に移動元の blur が来て、その時点ではまだ移動先にフォーカスが無い。
 * すぐに判定すると一瞬「無効」が出てちらつくため、少し待ってから判定する。
 */
function syncLater(): void {
  setTimeout(sync, 50)
}

window.addEventListener('focus', sync)
window.addEventListener('blur', syncLater)
document.addEventListener('visibilitychange', sync)

// 小窓を開いたら小窓のフォーカスも聞く(小窓を閉じると、その中のリスナーも一緒に消える)
watch(pipWindow, (win) => {
  if (win) {
    win.addEventListener('focus', sync)
    win.addEventListener('blur', syncLater)
  }
  syncLater()
})

watch(isFocused, (focused) => {
  document.title = focused ? baseTitle : `⏸ キー無効 | ${baseTitle}`
})

sync()

export function useWindowFocus() {
  return { isFocused }
}
