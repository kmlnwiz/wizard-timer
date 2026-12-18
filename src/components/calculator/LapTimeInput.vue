<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useLapHistory } from '@/composables/useLapHistory'
import { aggregateLaps } from '@/utils/lapAggregate'
import { minSecToMs, msToMinSec } from '@/utils/calculator'
import { formatLapDuration } from '@/utils/time'

/**
 * ラップタイムの入力欄。スマホのテンキーには「:」が無いため、分と秒を別の欄にする。
 * 記録済みのラップがあれば、平均・最速ラップをワンタップで入れられる。
 */
defineProps<{ label: string }>()
const model = defineModel<number | null>({ required: true })

const min = ref('')
const sec = ref('')

// 外から値が入ったとき(平均/最速ボタン、開き直し)だけ欄を書き換える。
// 入力中の値(例「1.」)を整形し直すとカーソルが飛ぶため、同じ値なら触らない
watch(
  model,
  (ms) => {
    if (ms === minSecToMs(min.value, sec.value)) return
    if (ms === null) {
      min.value = ''
      sec.value = ''
    } else {
      ;({ min: min.value, sec: sec.value } = msToMinSec(ms))
    }
  },
  { immediate: true },
)

function onInput(): void {
  model.value = minSecToMs(min.value, sec.value)
}

const { allModeLaps } = useLapHistory()
const aggregate = computed(() => aggregateLaps(allModeLaps.value))
const presets = computed(() =>
  [
    { label: '平均', ms: aggregate.value.averageLapMs },
    { label: '最速', ms: aggregate.value.fastestLapMs },
  ].filter((p): p is { label: string; ms: number } => p.ms !== null),
)

const inputClass =
  'w-full rounded-md border border-gray-300 px-2 py-1.5 text-right text-base dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100'
</script>

<template>
  <div>
    <div class="mb-1 flex items-center justify-between gap-2">
      <span class="text-sm text-gray-600 dark:text-gray-300">{{ label }}</span>
      <div v-if="presets.length" class="flex gap-1">
        <button
          v-for="p in presets"
          :key="p.label"
          type="button"
          class="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
          :title="`記録した${p.label}ラップ(${formatLapDuration(p.ms)})を入れる`"
          @click="model = Math.round(p.ms / 10) * 10"
        >
          {{ p.label }}
        </button>
      </div>
    </div>
    <div class="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
      <input
        v-model="min"
        type="text"
        inputmode="numeric"
        placeholder="0"
        :aria-label="`${label}(分)`"
        :class="inputClass"
        class="max-w-[4.5rem]"
        @input="onInput"
      />
      <span>分</span>
      <input
        v-model="sec"
        type="text"
        inputmode="decimal"
        placeholder="00.00"
        :aria-label="`${label}(秒)`"
        :class="inputClass"
        class="max-w-[6.5rem]"
        @input="onInput"
      />
      <span>秒</span>
    </div>
  </div>
</template>
