import { createApp } from 'vue'
import { registerSW } from 'virtual:pwa-register'
import App from './App.vue'
import './style.css'

// iOS Safari は touchstart リスナーが無いとタップ時に :active が付かない(長押し時のみ付く)。
// 空のリスナーを登録して、短いタップでもボタンの押下エフェクトが出るようにする。
document.addEventListener('touchstart', () => {}, { passive: true })

createApp(App).mount('#app')

/** 更新の確認を続けて行わない間隔。画面の切り替えを繰り返しても問い合わせが増えすぎないようにする */
const UPDATE_CHECK_MIN_INTERVAL_MS = 60 * 1000
/** アプリを開いたままにしているときの定期確認の間隔 */
const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000

// 新しいバージョンが配信されたら、その場でページを再読み込みして差し替える。
// 計測中の状態・計測モードはすべて localStorage に保存しているので、再読み込みしても続きから再開できる。
//
// ブラウザが新しいバージョンの有無を確かめるのは、基本的にページを開き直したときだけ。
// ホーム画面に追加したアプリ(特に iPhone)は閉じても裏で残り、次に開いても「開き直し」にならないため、
// いつまでも古いバージョンのままになる。そこで、アプリが前面に戻ったときと一定時間ごとに自分で確認する。
registerSW({
  immediate: true,
  onRegisteredSW(swUrl, registration) {
    if (!registration) return
    let lastCheckedAt = Date.now()

    async function checkForUpdate(): Promise<void> {
      if (registration!.installing || !navigator.onLine) return
      if (Date.now() - lastCheckedAt < UPDATE_CHECK_MIN_INTERVAL_MS) return
      lastCheckedAt = Date.now()
      try {
        // 電波が弱いなどで届かないときに update() がエラーを出さないよう、先に sw.js が取れるか確かめる
        const response = await fetch(swUrl, { cache: 'no-store', headers: { 'cache-control': 'no-cache' } })
        if (response.status === 200) await registration!.update()
      } catch {
        // オフラインなどで確認できなければ、次の機会に回す
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void checkForUpdate()
    })
    setInterval(() => void checkForUpdate(), UPDATE_CHECK_INTERVAL_MS)
  },
})
