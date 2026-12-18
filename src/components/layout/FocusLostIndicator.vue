<script setup lang="ts">
import { useWindowFocus } from '@/composables/useWindowFocus'

const { isFocused } = useWindowFocus()
</script>

<template>
  <!--
    ウィンドウからフォーカスが外れている(=キーバインドが効かない)ときだけ表示する。
    pointer-events-none なので、表示中も下の画面をそのままクリックでき、
    どこかをクリックすればフォーカスが戻って表示が消える。
    サマリの画像保存には写らないよう data-html2canvas-ignore を付ける。
  -->
  <Transition
    enter-active-class="transition-opacity duration-150"
    leave-active-class="transition-opacity duration-150"
    enter-from-class="opacity-0"
    leave-to-class="opacity-0"
  >
    <div
      v-if="!isFocused"
      class="pointer-events-none fixed inset-0 z-[100]"
      data-html2canvas-ignore
      role="status"
      aria-live="polite"
    >
      <!-- 画面のふちを囲む太い枠 -->
      <div class="absolute inset-0 border-[6px] border-amber-400 dark:border-amber-500"></div>
      <!--
        下部中央の帯。上に置くとヘッダー中央の「通常 / チケット」切り替えに重なるため、下に置く。
        iPhone などのホームバーに隠れないよう、safe-area の分だけ持ち上げる。
      -->
      <div class="absolute inset-x-0 bottom-0 flex justify-center pb-[env(safe-area-inset-bottom)]">
        <p
          class="rounded-t-lg bg-amber-400 px-4 py-1.5 text-sm font-bold text-gray-900 shadow dark:bg-amber-500"
        >
          <i class="bi bi-keyboard" aria-hidden="true"></i>
          キー操作は無効です（画面をクリックで有効）
        </p>
      </div>
    </div>
  </Transition>
</template>
