<script setup lang="ts">
/** 計算結果の一覧。1行 = 項目名・値・補足 */
export interface ResultRow {
  label: string
  value: string
  sub?: string
  /** 値の色(STATS_COLORS の値) */
  colorClass?: string
}

defineProps<{ rows: ResultRow[] }>()
</script>

<template>
  <dl class="divide-y divide-gray-100 rounded-md border border-gray-200 dark:divide-gray-700 dark:border-gray-700">
    <div v-for="row in rows" :key="row.label" class="flex items-center justify-between gap-2 px-3 py-2">
      <dt class="shrink-0 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">{{ row.label }}</dt>
      <dd class="selectable text-right">
        <span class="text-base font-bold" :class="row.colorClass ?? 'text-gray-900 dark:text-gray-100'">{{
          row.value
        }}</span>
        <span v-if="row.sub" class="block text-xs text-gray-500 dark:text-gray-400">{{ row.sub }}</span>
      </dd>
    </div>
  </dl>
</template>
