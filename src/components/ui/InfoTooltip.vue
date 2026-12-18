<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

/**
 * 「i」アイコンと吹き出しの説明。PCはマウスを乗せる、スマホはタップで開閉する
 * (title属性はスマホで表示できないため自前で出す)。外側をタップすると閉じる。
 * align は吹き出しをアイコンのどちら側に寄せるか(画面端からはみ出さない側を選ぶ)。
 */
withDefaults(defineProps<{ text: string; align?: 'left' | 'right' }>(), { align: 'left' })

const open = ref(false)
const root = ref<HTMLElement | null>(null)

/** マウスは乗せている間だけ開く。タッチ・ペンはタップで開閉する(乗せる操作が無いため) */
function onEnter(e: PointerEvent): void {
  if (e.pointerType === 'mouse') open.value = true
}
function onLeave(e: PointerEvent): void {
  if (e.pointerType === 'mouse') open.value = false
}
// マウスでは乗せた時点で開いているので、クリックで閉じないよう直前の操作の種類を覚えておく
let lastPointerType = ''
function onClick(): void {
  open.value = lastPointerType === 'mouse' ? true : !open.value
}

function onDocumentPointerDown(e: PointerEvent): void {
  if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('pointerdown', onDocumentPointerDown))
onUnmounted(() => document.removeEventListener('pointerdown', onDocumentPointerDown))
</script>

<template>
  <span ref="root" class="relative inline-block align-middle" @pointerenter="onEnter" @pointerleave="onLeave">
    <button
      type="button"
      class="press-flat flex h-4 w-4 items-center justify-center text-[11px] leading-none text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
      :aria-expanded="open"
      aria-label="説明"
      @pointerdown="lastPointerType = $event.pointerType"
      @click.stop="onClick"
    >
      <i class="bi bi-info-circle"></i>
    </button>
    <span
      v-if="open"
      role="tooltip"
      class="absolute top-full z-20 mt-1 w-56 whitespace-normal rounded-md bg-gray-800 px-2.5 py-2 text-left text-xs font-normal leading-relaxed text-white shadow-lg dark:bg-gray-700"
      :class="align === 'left' ? 'left-0' : 'right-0'"
      >{{ text }}</span
    >
  </span>
</template>
