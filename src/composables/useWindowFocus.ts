import { ref, watch, onMounted, onUnmounted } from 'vue'

/**
 * このページ(ウィンドウ)にキーボードのフォーカスがあるかを追跡する。
 *
 * ブラウザは、フォーカスのあるウィンドウにしか keydown を届けない。
 * 別のアプリやウィンドウを触ると window の blur が、戻ってくると focus が発火するので、
 * それを拾って「キー操作が届く状態か」を isFocused に持つ。
 * タブ切り替え・最小化は visibilitychange でも拾い、取りこぼしに備えて
 * document.hasFocus() で実際の状態を読み直す。
 *
 * あわせて、フォーカスが外れている間はタブ・タスクバーのタイトルの先頭に印を付ける。
 */
export function useWindowFocus() {
  const isFocused = ref(true)
  const baseTitle = document.title

  function sync(): void {
    isFocused.value = document.hasFocus()
  }

  watch(isFocused, (focused) => {
    document.title = focused ? baseTitle : `⏸ キー無効 | ${baseTitle}`
  })

  onMounted(() => {
    sync()
    window.addEventListener('focus', sync)
    window.addEventListener('blur', sync)
    document.addEventListener('visibilitychange', sync)
  })
  onUnmounted(() => {
    window.removeEventListener('focus', sync)
    window.removeEventListener('blur', sync)
    document.removeEventListener('visibilitychange', sync)
    document.title = baseTitle
  })

  return { isFocused }
}
