<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import type { LapRecord } from '@/types/lap'
import { formatLapDuration } from '@/utils/time'
import TabularDigits from '@/components/ui/TabularDigits.vue'
import { MIN_SPLIT_LAP_MS } from '@/constants/defaultSettings'

const props = defineProps<{ lap: LapRecord | null }>()
const emit = defineEmits<{ close: []; confirm: [n: number] }>()

const splitCount = ref(2)

/** 分割数として有効な値か(2以上の整数) */
const isValidCount = computed(() => Number.isInteger(splitCount.value) && splitCount.value >= 2)

/** 分割後の1件あたりの時間(無効な分割数のときは null) */
const previewDurationMs = computed(() =>
  props.lap && isValidCount.value ? props.lap.lapDurationMs / splitCount.value : null,
)

/** 分割後のラップタイムが短すぎる(30秒以下)か。分割数の入れ間違いを知らせる */
const isTooShort = computed(() => previewDurationMs.value !== null && previewDurationMs.value <= MIN_SPLIT_LAP_MS)

watch(
  () => props.lap,
  () => {
    splitCount.value = 2
  },
)
</script>

<template>
  <BaseModal :open="lap !== null" title="ラップを分割" @close="emit('close')">
    <p class="mb-3 text-sm text-gray-600 dark:text-gray-300">
      複数周分をまとめて記録してしまったラップを、均等な時間でN件に分割します。
    </p>
    <label class="mb-4 block text-sm text-gray-700 dark:text-gray-200">
      分割数
      <input
        v-model.number="splitCount"
        type="number"
        min="2"
        step="1"
        class="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
      />
    </label>
    <div
      v-if="lap"
      class="mb-4 rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:bg-gray-900/60 dark:text-gray-200"
    >
      <div class="flex items-baseline justify-between gap-2">
        <span class="text-gray-500 dark:text-gray-400">元のラップ</span>
        <TabularDigits :text="formatLapDuration(lap.lapDurationMs)" />
      </div>
      <div class="mt-1 flex items-baseline justify-between gap-2">
        <span class="text-gray-500 dark:text-gray-400">分割後</span>
        <span v-if="previewDurationMs !== null" class="font-semibold text-indigo-600 dark:text-indigo-300">
          <TabularDigits :text="formatLapDuration(previewDurationMs)" />
          <span class="ml-1 text-xs font-normal text-gray-500 dark:text-gray-400">× {{ splitCount }}件</span>
        </span>
        <span v-else class="text-xs text-red-600 dark:text-red-400">2以上の整数を入力してください</span>
      </div>
      <p v-if="isTooShort" class="mt-2 text-xs font-semibold text-red-600 dark:text-red-400">
        <i class="bi bi-exclamation-triangle-fill"></i>
        分割後のラップタイムが{{ MIN_SPLIT_LAP_MS / 1000 }}秒以下になります。分割数が正しいか確認してください。
      </p>
    </div>
    <div class="flex justify-end gap-2">
      <BaseButton variant="ghost" @click="emit('close')">キャンセル</BaseButton>
      <BaseButton variant="primary" :disabled="!isValidCount" @click="emit('confirm', splitCount)">
        {{ isTooShort ? 'それでも分割する' : '分割する' }}
      </BaseButton>
    </div>
  </BaseModal>
</template>
