import { createApp } from 'vue'
import { registerSW } from 'virtual:pwa-register'
import App from './App.vue'
import './style.css'

// iOS Safari は touchstart リスナーが無いとタップ時に :active が付かない(長押し時のみ付く)。
// 空のリスナーを登録して、短いタップでもボタンの押下エフェクトが出るようにする。
document.addEventListener('touchstart', () => {}, { passive: true })

createApp(App).mount('#app')

// 新しいバージョンが配信されたら、その場でページを再読み込みして差し替える。
// 計測中の状態・計測モードはすべて localStorage に保存しているので、再読み込みしても続きから再開できる。
registerSW({ immediate: true })
