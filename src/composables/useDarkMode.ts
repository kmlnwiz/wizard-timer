import { ref, watch } from 'vue'
import type { ColorMode } from '@/types/settings'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { loadJson, saveJson } from './useLocalStorage'

/**
 * ライト / ダークの切り替え。端末の設定には連動せず、選んだ方を保存して使う。
 * 旧バージョンの「system(端末に合わせる)」は、表示が急に変わらないよう
 * 読み込んだ時点の端末の見た目に一度だけ置き換えて保存する。
 */
function loadMode(): ColorMode {
  const saved = loadJson<string | null>(STORAGE_KEYS.DARK_MODE, null)
  if (saved === 'dark' || saved === 'light') return saved
  if (saved === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'
  return 'light'
}

const mode = ref<ColorMode>(loadMode())

function apply(): void {
  document.documentElement.classList.toggle('dark', mode.value === 'dark')
}

watch(
  mode,
  () => {
    saveJson(STORAGE_KEYS.DARK_MODE, mode.value)
    apply()
  },
  { immediate: true },
)

export function useDarkMode() {
  function toggle(): void {
    mode.value = mode.value === 'dark' ? 'light' : 'dark'
  }

  return { mode, toggle }
}
