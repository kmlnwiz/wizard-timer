<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { LapRecord } from '@/types/lap'
import LapListItem from './LapListItem.vue'
import LapSplitDialog from './LapSplitDialog.vue'
import LapDeleteDialog from './LapDeleteDialog.vue'
import { useLapHistory } from '@/composables/useLapHistory'
import { useStats } from '@/composables/useStats'
import { useStopwatch } from '@/composables/useStopwatch'
import { useMeasureMode } from '@/composables/useMeasureMode'
import { useLapAnchor } from '@/composables/useLapAnchor'
import { formatLapDuration } from '@/utils/time'
import TabularDigits from '@/components/ui/TabularDigits.vue'

const PAGE_SIZE = 200

const { laps, lapLabels, currentLapLabel, currentSessionId, splitLap, deleteLap, deleteLapCompletely } =
  useLapHistory()
const { fastestSlowestLapIds } = useStats()
const { absorbIntoCurrentLap, isRunning, ticketFinished, currentLapElapsedMs } = useStopwatch()
const { isTicketMode } = useMeasureMode()
const { anchor, toggleAnchor, isCurrentLapAnchor, toggleCurrentLapAnchor } = useLapAnchor()

// 計測中、または停止中でも進行中ラップに時間が残っていれば先頭に「計測中のラップ」を出す
const showCurrentLap = computed(() => isRunning.value || currentLapElapsedMs.value > 0)

const reversedLaps = computed(() => laps.value.map((lap, index) => ({ lap, index })).reverse())

// ラップが数千件規模になってもDOM生成コストが膨れないよう、表示件数を段階的に増やす。
// データ自体(集計・CSV等)は全件保持したまま、画面に描画する行数だけを制限する。
const visibleCount = ref(PAGE_SIZE)

watch(
  () => laps.value.length,
  () => {
    visibleCount.value = PAGE_SIZE
  },
)

const displayedLaps = computed(() => reversedLaps.value.slice(0, visibleCount.value))
const hasMore = computed(() => reversedLaps.value.length > visibleCount.value)

function onCurrentLapAnchor(): void {
  toggleCurrentLapAnchor(Date.now() - Math.max(0, currentLapElapsedMs.value))
}

function showMore(): void {
  visibleCount.value += PAGE_SIZE
}

const splitTarget = ref<LapRecord | null>(null)
const deleteTarget = ref<LapRecord | null>(null)

/** チケットモードでは、同じチケット内に次のラップ(計測中を含む)があるときだけ合算できる */
const canMergeDelete = computed(() => {
  const target = deleteTarget.value
  if (!target || !isTicketMode.value) return true
  const next = laps.value[laps.value.findIndex((l) => l.id === target.id) + 1]
  if (next) return next.sessionId === target.sessionId
  return target.sessionId === currentSessionId.value && (isRunning.value || ticketFinished.value)
})

function onSplitConfirm(n: number): void {
  if (splitTarget.value) splitLap(splitTarget.value.id, n)
  splitTarget.value = null
}

function onMergeDelete(): void {
  const target = deleteTarget.value
  if (target) {
    // 末尾(最新)ラップの場合、「次」は現在進行中のラップなのでその時間に加算する
    const isLastLap = laps.value[laps.value.length - 1]?.id === target.id
    if (isLastLap) absorbIntoCurrentLap(target.lapDurationMs)
    deleteLap(target.id)
  }
  deleteTarget.value = null
}

function onTrueDelete(): void {
  if (deleteTarget.value) deleteLapCompletely(deleteTarget.value.id)
  deleteTarget.value = null
}
</script>

<template>
  <div class="flex flex-col">
    <p v-if="laps.length === 0 && !showCurrentLap" class="py-6 text-center text-sm text-gray-400 dark:text-gray-500">
      まだラップがありません
    </p>
    <p v-else-if="laps.length > 0" class="pb-1 text-[11px] text-gray-400 dark:text-gray-500">
      ラップの行をタップで経過時間の起点に設定（もう一度タップで解除）
    </p>
    <div v-if="laps.length > 0 || showCurrentLap" class="md:min-h-0 md:flex-1 md:overflow-y-auto">
      <button
        v-if="showCurrentLap"
        type="button"
        class="press-flat flex w-full select-none items-center justify-between gap-1.5 border-b border-gray-200 py-1 pl-1 pr-2 text-left [touch-action:manipulation] hover:bg-amber-100/60 active:bg-amber-200/70 dark:border-gray-800 dark:hover:bg-indigo-900/50 dark:active:bg-indigo-900 sm:gap-2"
        :class="isCurrentLapAnchor ? 'bg-amber-100 dark:bg-indigo-950/60' : 'bg-indigo-50/60 dark:bg-indigo-950/30'"
        :title="isCurrentLapAnchor ? 'タップで起点を解除' : 'タップで計測中のラップを経過時間の起点に設定'"
        @click="onCurrentLapAnchor"
      >
        <span
          class="truncate text-xs sm:text-sm"
          :class="isCurrentLapAnchor ? 'font-semibold text-orange-700 dark:text-indigo-300' : 'text-indigo-600 dark:text-indigo-300'"
        >
          <i v-if="isCurrentLapAnchor" class="bi bi-flag-fill"></i>
          {{ currentLapLabel }}
          <span class="text-[10px] sm:text-xs">({{ isRunning ? '計測中' : '停止中' }})</span>
        </span>
        <span class="shrink-0 text-base font-semibold text-indigo-700 dark:text-indigo-200 sm:text-lg">
          <TabularDigits :text="formatLapDuration(Math.max(0, currentLapElapsedMs))" />
        </span>
      </button>
      <LapListItem
        v-for="entry in displayedLaps"
        :key="entry.lap.id"
        :lap="entry.lap"
        :label="lapLabels[entry.index]"
        :is-fastest="entry.lap.id === fastestSlowestLapIds.fastestId"
        :is-slowest="entry.lap.id === fastestSlowestLapIds.slowestId"
        :is-anchor="entry.lap.id === anchor?.lapId"
        @split="splitTarget = $event"
        @delete="deleteTarget = $event"
        @anchor="toggleAnchor"
      />
      <button
        v-if="hasMore"
        type="button"
        class="w-full py-2 text-center text-sm text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950"
        @click="showMore"
      >
        もっと見る(残り{{ reversedLaps.length - visibleCount }}件)
      </button>
    </div>

    <LapSplitDialog :lap="splitTarget" @close="splitTarget = null" @confirm="onSplitConfirm" />
    <LapDeleteDialog
      :lap="deleteTarget"
      :can-merge="canMergeDelete"
      @close="deleteTarget = null"
      @merge-delete="onMergeDelete"
      @true-delete="onTrueDelete"
    />
  </div>
</template>
