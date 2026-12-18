import { watch } from 'vue'
import { useStopwatch } from './useStopwatch'

/**
 * 計測中は画面が暗くなったり消えたりしないようにする(Screen Wake Lock API)。
 *
 * - navigator.wakeLock.request('screen') で「画面を点けておいて」と頼むと、
 *   OS の自動スリープ(画面オフ)が止まる。止めた状態は WakeLockSentinel として返ってきて、
 *   release() を呼ぶと元に戻る。
 * - ブラウザは、タブを裏に回す・アプリを切り替えるなどで画面が見えなくなると、
 *   自動でこの状態を解除する。そこで、画面が見える状態に戻ったときに頼み直す。
 * - 対応していないブラウザ(古い iOS など)では何もしない。
 */
let sentinel: WakeLockSentinel | null = null

async function acquire(): Promise<void> {
  if (!('wakeLock' in navigator) || sentinel || document.visibilityState !== 'visible') return
  try {
    sentinel = await navigator.wakeLock.request('screen')
    // ブラウザ側で解除されたら、次に頼み直せるよう手元の参照も消す
    sentinel.addEventListener('release', () => {
      sentinel = null
    })
  } catch {
    // 省電力モードなどで断られることがある。計測には影響しないので無視する
  }
}

async function release(): Promise<void> {
  const s = sentinel
  sentinel = null
  await s?.release().catch(() => {})
}

export function useWakeLock(): void {
  const { isRunning } = useStopwatch()

  watch(isRunning, (running) => void (running ? acquire() : release()), { immediate: true })

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isRunning.value) void acquire()
  })
}
