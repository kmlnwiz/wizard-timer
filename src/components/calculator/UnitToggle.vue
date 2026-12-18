<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import type { SpeedUnit } from '@/types/settings'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'

/**
 * 目標の単位(ポイント / 周回数)の切り替え。
 * ポイント未設定(pointsPerLap が0)ではポイント指定ができないので、周回数に切り替えて固定する
 */
const props = defineProps<{ pointsPerLap: number }>()
const model = defineModel<SpeedUnit>({ required: true })

watchEffect(() => {
  if (props.pointsPerLap <= 0) model.value = 'lap'
})

const options = computed(() => [
  { value: 'pt' as const, label: 'ポイント', disabled: props.pointsPerLap <= 0 },
  { value: 'lap' as const, label: '周回数' },
])
</script>

<template>
  <SegmentedControl v-model="model" :options="options" aria-label="目標の単位" block track-class="bg-gray-100 dark:bg-gray-900" />
</template>
