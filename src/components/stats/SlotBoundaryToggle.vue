<script setup lang="ts">
import { computed } from 'vue'
import type { SlotBoundaryMinute } from '@/types/settings'
import { useSettings } from '@/composables/useSettings'
import SegmentedControl, { type SegmentOption } from '@/components/ui/SegmentedControl.vue'

const { settings, setSlotBoundaryMinute } = useSettings()

const OPTIONS: readonly SegmentOption<SlotBoundaryMinute>[] = [
  { value: 55, label: '55分' },
  { value: 0, label: '0分' },
]

const minute = computed({
  get: () => settings.value.slotBoundaryMinute,
  set: setSlotBoundaryMinute,
})
</script>

<template>
  <SegmentedControl
    v-model="minute"
    :options="OPTIONS"
    aria-label="1時間の区切り"
    title="統計の1時間を毎時何分で区切るか"
  />
</template>
