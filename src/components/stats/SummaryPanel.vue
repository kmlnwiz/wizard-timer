<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import TabularDigits from '@/components/ui/TabularDigits.vue'
import SlotBoundaryToggle from './SlotBoundaryToggle.vue'
import SummaryChart from './SummaryChart.vue'
import { useMeasureMode } from '@/composables/useMeasureMode'
import { useSummary } from '@/composables/useSummary'
import { formatHoursMinutes, formatFileTimestamp } from '@/utils/time'
import {
  getStatsLabels,
  STATS_COLORS,
  formatLapTime,
  formatLapCount,
  formatHourlySpeed,
  formatAvgHourlySub,
  formatMaxHourlySub,
  formatTheoreticalHourlySub,
  formatTicketSub,
} from '@/utils/statsDisplay'

const { summary, hourlyLapCounts } = useSummary()
const { mode, isTicketMode } = useMeasureMode()
const labels = computed(() => getStatsLabels(mode.value))

// 通常モードは時速(ポイント優先)、チケットモードは1枚あたりの周回数を主表示にする
const avgDisplay = computed(() => {
  const { avgPointsPerHour: points, avgPointsPerHourLapCount: count } = summary.value
  return isTicketMode.value
    ? { main: formatHourlySpeed(null, count, 1), sub: formatTicketSub(points) }
    : { main: formatHourlySpeed(points, count, 1), sub: formatAvgHourlySub(points, count) }
})
const maxDisplay = computed(() => {
  const {
    maxPointsPerHour: points,
    maxPointsPerHourLapCount: count,
    maxPointsPerHourRecordCount: recordCount,
  } = summary.value
  return isTicketMode.value
    ? { main: formatHourlySpeed(null, count), sub: formatTicketSub(points, recordCount) }
    : { main: formatHourlySpeed(points, count), sub: formatMaxHourlySub(points, count, recordCount) }
})
const theoreticalDisplay = computed(() => {
  const { theoreticalPointsPerHour: points, theoreticalLapCount: count, fastestLapMs } = summary.value
  return isTicketMode.value
    ? { main: formatHourlySpeed(null, count), sub: formatTicketSub(points) }
    : { main: formatHourlySpeed(points, count), sub: formatTheoreticalHourlySub(count, fastestLapMs) }
})

const captureEl = ref<HTMLElement | null>(null)
const isRendering = ref(false)
const previewUrl = ref<string | null>(null)
const previewFileName = ref('')

async function openPreview(): Promise<void> {
  if (!captureEl.value || isRendering.value) return
  isRendering.value = true
  try {
    const { default: html2canvas } = await import('html2canvas')
    const canvas = await html2canvas(captureEl.value, {
      backgroundColor: document.documentElement.classList.contains('dark') ? '#111827' : '#ffffff',
      scale: 2,
      // 壁紙用の文字のふち(text-shadow)が保存画像に写らないよう、複製したDOMから外す
      onclone: (doc) => {
        doc.querySelectorAll('.has-wallpaper').forEach((el) => el.classList.remove('has-wallpaper'))
      },
    })
    previewUrl.value = canvas.toDataURL('image/png')
    previewFileName.value = `wizard-timer_summary_${formatFileTimestamp(new Date())}.png`
  } finally {
    isRendering.value = false
  }
}

function closePreview(): void {
  previewUrl.value = null
}

function downloadPreview(): void {
  if (!previewUrl.value) return
  const a = document.createElement('a')
  a.href = previewUrl.value
  a.download = previewFileName.value
  a.click()
}
</script>

<template>
  <div>
    <div class="mb-1 flex items-center justify-between">
      <h2 class="text-base font-bold text-gray-900 dark:text-gray-100">サマリ</h2>
      <div class="flex items-center gap-2">
        <!-- チケットモードのサマリは1枚ごとの集計で、区切りの影響を受けない -->
        <SlotBoundaryToggle v-if="!isTicketMode" />
        <BaseButton variant="secondary" size="sm" :disabled="isRendering" @click="openPreview">
          {{ isRendering ? '作成中...' : '画像として保存' }}
        </BaseButton>
      </div>
    </div>

    <div ref="captureEl" class="space-y-4 py-2">
      <dl class="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
        <div>
          <dt class="text-xs text-gray-500 dark:text-gray-400">{{ labels.totalElapsed }}</dt>
          <dd class="text-base font-bold" :class="STATS_COLORS.neutral">
            <TabularDigits :text="formatHoursMinutes(summary.totalElapsedMs)" />
          </dd>
        </div>
        <div>
          <dt class="text-xs text-gray-500 dark:text-gray-400">{{ labels.totalLapCount }}</dt>
          <dd class="text-base font-bold" :class="STATS_COLORS.neutral">
            <TabularDigits :text="formatLapCount(summary.totalLapCount)" />
          </dd>
        </div>
        <div>
          <dt class="text-xs text-gray-500 dark:text-gray-400">{{ labels.averageLap }}</dt>
          <dd class="text-base font-bold" :class="STATS_COLORS.neutral">
            <TabularDigits :text="formatLapTime(summary.averageLapMs)" />
          </dd>
        </div>
        <div>
          <dt class="text-xs text-gray-500 dark:text-gray-400">{{ labels.fastestLap }}</dt>
          <dd class="text-base font-bold" :class="STATS_COLORS.fastest">
            <TabularDigits :text="formatLapTime(summary.fastestLapMs)" />
          </dd>
        </div>
        <div>
          <dt class="text-xs text-gray-500 dark:text-gray-400">{{ labels.avgHourly }}</dt>
          <dd class="whitespace-nowrap text-base font-bold" :class="STATS_COLORS.neutral">
            <TabularDigits :text="avgDisplay.main" />
            <span class="block text-xs font-normal text-gray-500 dark:text-gray-400">{{ avgDisplay.sub }}</span>
          </dd>
        </div>
        <div>
          <dt class="text-xs text-gray-500 dark:text-gray-400">{{ labels.maxHourly }}</dt>
          <dd class="whitespace-nowrap text-base font-bold" :class="STATS_COLORS.maxHourly">
            <TabularDigits :text="maxDisplay.main" />
            <span class="block text-xs font-normal text-gray-500 dark:text-gray-400">{{ maxDisplay.sub }}</span>
          </dd>
        </div>
        <div>
          <dt class="text-xs text-gray-500 dark:text-gray-400">{{ labels.theoreticalHourly }}</dt>
          <dd class="whitespace-nowrap text-base font-bold" :class="STATS_COLORS.theoretical">
            <TabularDigits :text="theoreticalDisplay.main" />
            <span class="block text-xs font-normal text-gray-500 dark:text-gray-400">{{ theoreticalDisplay.sub }}</span>
          </dd>
        </div>
        <div v-if="summary.completedTicketCount !== null">
          <dt class="text-xs text-gray-500 dark:text-gray-400">完了チケット</dt>
          <dd class="text-base font-bold" :class="STATS_COLORS.neutral">
            <TabularDigits :text="`${summary.completedTicketCount}枚`" />
          </dd>
        </div>
      </dl>

      <SummaryChart :series="hourlyLapCounts" />
    </div>

    <BaseModal :open="previewUrl !== null" title="画像プレビュー" max-width-class="max-w-2xl" @close="closePreview">
      <img v-if="previewUrl" :src="previewUrl" alt="サマリ画像プレビュー" class="w-full rounded-md" />
      <p class="mt-2 text-xs text-gray-500 dark:text-gray-400">
        スマートフォンでは画像を長押しでも保存できます。
      </p>
      <div class="mt-4 flex justify-end gap-2">
        <BaseButton variant="ghost" @click="closePreview">閉じる</BaseButton>
        <BaseButton variant="primary" @click="downloadPreview">保存</BaseButton>
      </div>
    </BaseModal>
  </div>
</template>
