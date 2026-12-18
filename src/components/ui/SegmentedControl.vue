<script setup lang="ts" generic="T extends string | number">
/**
 * iOS のセグメントコントロール風の切り替えボタン(選択肢から1つを選ぶ)。
 * 見出し横の区切り切り替え・設定の表示単位・計算ツールの単位などで共通に使う。
 */
export interface SegmentOption<V> {
  value: V
  label: string
  disabled?: boolean
}

withDefaults(
  defineProps<{
    options: readonly SegmentOption<T>[]
    ariaLabel: string
    /** 親の幅いっぱいに広げ、ボタンを等幅にする */
    block?: boolean
    /** 外枠の背景。モーダル内(背景が gray-800)では暗くしすぎないよう差し替える */
    trackClass?: string
  }>(),
  { block: false, trackClass: 'bg-gray-100 dark:bg-gray-800' },
)
const model = defineModel<T>({ required: true })
</script>

<template>
  <div class="flex gap-0.5 rounded-lg p-0.5" :class="[trackClass, block ? 'w-full' : 'shrink-0']" role="group" :aria-label="ariaLabel">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      :disabled="o.disabled"
      :aria-pressed="model === o.value"
      class="h-7 min-w-[3rem] whitespace-nowrap rounded-md px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40"
      :class="[
        model === o.value
          ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300'
          : 'text-gray-500 dark:text-gray-400',
        { 'flex-1': block },
      ]"
      @click="model = o.value"
    >
      {{ o.label }}
    </button>
  </div>
</template>
