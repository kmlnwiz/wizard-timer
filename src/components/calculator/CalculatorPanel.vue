<script setup lang="ts">
import { computed, watch } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import NumberInput from './NumberInput.vue'
import SpeedTool from './SpeedTool.vue'
import CompareTool from './CompareTool.vue'
import GoalTool from './GoalTool.vue'
import RequiredLapTool from './RequiredLapTool.vue'
import { useCalculator, type CalculatorTab } from '@/composables/useCalculator'
import { useSettings } from '@/composables/useSettings'

const props = defineProps<{ open: boolean }>()
defineEmits<{ close: [] }>()

const { activeTab, pointsPerLapOverride } = useCalculator()
const { settings } = useSettings()

// 開くたびに設定の「1周あたりのポイント」を初期値にする(ここで変えても設定は変わらない)
watch(
  () => props.open,
  (open) => {
    if (open) pointsPerLapOverride.value = settings.value.pointsPerLap || null
  },
  { immediate: true },
)
const pointsPerLap = computed(() => pointsPerLapOverride.value ?? 0)

const TABS: readonly { id: CalculatorTab; label: string }[] = [
  { id: 'speed', label: '時速・単価' },
  { id: 'compare', label: '速度比較' },
  { id: 'goal', label: '目標逆算' },
  { id: 'requiredLap', label: '必要ラップ' },
]
</script>

<template>
  <BaseModal :open="open" title="計算ツール" @close="$emit('close')">
    <div class="space-y-4">
      <div class="grid grid-cols-4 gap-0.5 rounded-lg bg-gray-100 p-0.5 dark:bg-gray-900" role="tablist">
        <button
          v-for="tab in TABS"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          class="h-8 whitespace-nowrap rounded-md px-1 text-xs font-bold transition-colors"
          :class="
            activeTab === tab.id
              ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300'
              : 'text-gray-500 dark:text-gray-400'
          "
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <NumberInput v-model="pointsPerLapOverride" label="1周あたりのポイント" unit="pt" placeholder="未設定" />

      <SpeedTool v-if="activeTab === 'speed'" :points-per-lap="pointsPerLap" />
      <CompareTool v-else-if="activeTab === 'compare'" :points-per-lap="pointsPerLap" />
      <GoalTool v-else-if="activeTab === 'goal'" :points-per-lap="pointsPerLap" />
      <RequiredLapTool v-else :points-per-lap="pointsPerLap" />
    </div>
  </BaseModal>
</template>
