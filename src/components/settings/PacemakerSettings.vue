<script setup lang="ts">
import { computed } from 'vue'
import { useSettings } from '@/composables/useSettings'
import SegmentedControl, { type SegmentOption } from '@/components/ui/SegmentedControl.vue'

const { settings, setShowPacemaker } = useSettings()

// 切り替えボタンは文字列か数値の値を扱うので、真偽値を 'on' / 'off' に置き換えて渡す
const OPTIONS: readonly SegmentOption<'on' | 'off'>[] = [
  { value: 'on', label: '表示' },
  { value: 'off', label: '非表示' },
]

const visibility = computed({
  get: () => (settings.value.showPacemaker ? 'on' : 'off'),
  set: (value: 'on' | 'off') => setShowPacemaker(value === 'on'),
})
</script>

<template>
  <div>
    <h3 class="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-200">ペースメーカー</h3>
    <div class="flex items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
      <span>見込み・+1周の表示</span>
      <SegmentedControl
        v-model="visibility"
        :options="OPTIONS"
        aria-label="ペースメーカーの表示"
        track-class="bg-gray-100 dark:bg-gray-900"
      />
    </div>
  </div>
</template>
