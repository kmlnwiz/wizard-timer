import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

// iOS Safari は touchstart リスナーが無いとタップ時に :active が付かない(長押し時のみ付く)。
// 空のリスナーを登録して、短いタップでもボタンの押下エフェクトが出るようにする。
document.addEventListener('touchstart', () => {}, { passive: true })

createApp(App).mount('#app')
