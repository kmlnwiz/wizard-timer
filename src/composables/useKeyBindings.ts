import { onMounted, onUnmounted, watch } from 'vue'
import { useSettings } from './useSettings'
import { usePictureInPicture } from './usePictureInPicture'

export interface KeyBindingHandlers {
  onLap: () => void
  onToggle: () => void
  onStartFromZero: () => void
}

export function useKeyBindings(handlers: KeyBindingHandlers) {
  const { settings } = useSettings()
  const { pipWindow } = usePictureInPicture()

  function handleKeydown(e: KeyboardEvent): void {
    const target = e.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

    if (settings.value.lapKey && e.key === settings.value.lapKey) {
      e.preventDefault()
      handlers.onLap()
    } else if (settings.value.toggleKey && e.key === settings.value.toggleKey) {
      e.preventDefault()
      handlers.onToggle()
    } else if (settings.value.startFromZeroKey && e.key === settings.value.startFromZeroKey) {
      e.preventDefault()
      handlers.onStartFromZero()
    }
  }

  onMounted(() => window.addEventListener('keydown', handleKeydown))
  onUnmounted(() => window.removeEventListener('keydown', handleKeydown))

  // 最前面ミニタイマーの小窓は別ウィンドウなので、そちらのキー入力も同じように受け取る。
  // 小窓を閉じるとリスナーは小窓ごと消えるため、外す処理は開いている途中で解除するときだけでよい
  const stop = watch(pipWindow, (win, prev) => {
    prev?.removeEventListener('keydown', handleKeydown)
    win?.addEventListener('keydown', handleKeydown)
  })
  onUnmounted(() => {
    stop()
    pipWindow.value?.removeEventListener('keydown', handleKeydown)
  })
}
