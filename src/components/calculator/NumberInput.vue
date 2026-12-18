<script setup lang="ts">
/** 0以上の数値の入力欄。空欄は null */
defineProps<{ label: string; unit?: string; placeholder?: string }>()
const model = defineModel<number | null>({ required: true })

function onInput(e: Event): void {
  const raw = (e.target as HTMLInputElement).value.replace(/,/g, '').trim()
  const value = Number(raw)
  model.value = raw !== '' && Number.isFinite(value) && value >= 0 ? value : null
}
</script>

<template>
  <label class="flex items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
    <span>{{ label }}</span>
    <span class="flex items-center gap-1">
      <input
        type="text"
        inputmode="decimal"
        :value="model ?? ''"
        :placeholder="placeholder ?? '未入力'"
        class="w-32 rounded-md border border-gray-300 px-2 py-1.5 text-right text-base dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
        @input="onInput"
      />
      <span v-if="unit" class="w-5">{{ unit }}</span>
    </span>
  </label>
</template>
