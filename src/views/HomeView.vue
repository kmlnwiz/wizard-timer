<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import MobileTabBar, { type MobileTab } from '@/components/layout/MobileTabBar.vue'
import StopwatchDisplay from '@/components/stopwatch/StopwatchDisplay.vue'
import StopwatchControls from '@/components/stopwatch/StopwatchControls.vue'
import TicketControls from '@/components/stopwatch/TicketControls.vue'
import LapList from '@/components/laps/LapList.vue'
import StatsPanel from '@/components/stats/StatsPanel.vue'
import SummaryPanel from '@/components/stats/SummaryPanel.vue'
import ClockPanel from '@/components/clock/ClockPanel.vue'
import SettingsPanel from '@/components/settings/SettingsPanel.vue'
import CalculatorPanel from '@/components/calculator/CalculatorPanel.vue'
import FocusLostIndicator from '@/components/layout/FocusLostIndicator.vue'
import { useStopwatch } from '@/composables/useStopwatch'
import { useMeasureMode } from '@/composables/useMeasureMode'
import { useKeyBindings } from '@/composables/useKeyBindings'
import { useLapHistory } from '@/composables/useLapHistory'
import { useWallpaper } from '@/composables/useWallpaper'
import { useWakeLock } from '@/composables/useWakeLock'

const { isRunning, currentLapElapsedMs, canLap, toggle, resetElapsed, startFromZero, startTicket, recordLap } =
  useStopwatch()
const { isTicketMode } = useMeasureMode()
const { laps } = useLapHistory()

useKeyBindings({
  onLap: () => recordLap(),
  // チケットは途中で止められないため、どちらのキーも「チケットを使う」だけを行う
  onToggle: () => (isTicketMode.value ? startTicket() : toggle()),
  onStartFromZero: () => (isTicketMode.value ? startTicket() : startFromZero()),
})

// 計測中は画面が自動で消えないようにする
useWakeLock()

const settingsOpen = ref(false)
const calculatorOpen = ref(false)

const { imageUrl: wallpaperUrl } = useWallpaper()
const wallpaperStyle = computed(() => ({ backgroundImage: `url(${wallpaperUrl.value})` }))

// スマホ表示(md未満)でのみ使うタブ。PC表示では全パネルを同時に表示するので無関係。
const activeTab = ref<MobileTab>('laps')
const tabs = computed(() => [
  { id: 'laps' as const, label: 'ラップ', badge: laps.value.length || undefined },
  { id: 'stats' as const, label: '統計' },
  { id: 'summary' as const, label: 'サマリ' },
])

// タブを切り替えたらスクロール位置を先頭に戻す(全タブで1つのスクロール領域を共有しているため)
const scrollEl = ref<HTMLElement | null>(null)
watch(activeTab, async () => {
  await nextTick()
  scrollEl.value?.scrollTo({ top: 0 })
})

/** スマホ表示で、選択中のタブ以外のパネルを隠すクラス(md以上では常に表示) */
function tabPanelClass(tab: MobileTab): string {
  return activeTab.value === tab ? '' : 'max-md:hidden'
}
</script>

<template>
  <!--
    画面全体を 100dvh に固定し、ページ自体はスクロールさせない。
    スクロールするのは下部のコンテンツ領域だけなので、
    タイマー表示・計測ボタンは常に画面上部に残る。
  -->
  <div
    class="relative isolate flex h-[100dvh] flex-col overflow-hidden bg-white dark:bg-gray-900"
    :class="{ 'has-wallpaper': wallpaperUrl }"
  >
    <!--
      壁紙(透過率80%固定)。isolate した親の背景色の上・コンテンツの下(-z-10)に敷く。
      サマリの画像化は SummaryPanel 内の要素だけを描画するので壁紙は写らない(念のため ignore も付ける)。
    -->
    <div
      v-if="wallpaperUrl"
      class="pointer-events-none absolute inset-0 -z-10 bg-cover bg-center opacity-20"
      :style="wallpaperStyle"
      data-html2canvas-ignore
      aria-hidden="true"
    ></div>
    <AppHeader class="shrink-0" @open-settings="settingsOpen = true" @open-calculator="calculatorOpen = true" />

    <main
      class="mx-auto flex min-h-0 w-full max-w-[1194px] flex-1 flex-col md:grid md:grid-cols-2 md:grid-rows-[auto_minmax(0,1fr)] md:gap-x-6 md:px-4 md:pb-4 md:pt-4"
    >
      <!-- 固定エリア: 経過時間 / 計測ボタン / 時計 -->
      <section
        class="shrink-0 space-y-3 border-b border-gray-200 px-4 pb-3 pt-3 dark:border-gray-800 md:col-start-1 md:row-start-1 md:border-gray-100 md:px-0 md:pt-0 dark:md:border-gray-800"
      >
        <StopwatchDisplay :current-lap-elapsed-ms="currentLapElapsedMs" :is-running="isRunning" />
        <TicketControls v-if="isTicketMode" />
        <StopwatchControls
          v-else
          :is-running="isRunning"
          :can-lap="canLap"
          :current-lap-elapsed-ms="currentLapElapsedMs"
          @toggle="toggle"
          @lap="recordLap"
          @reset-elapsed="resetElapsed"
          @start-from-zero="startFromZero"
        />
        <ClockPanel />
      </section>

      <!-- スマホのみ: 表示項目を切り替えるタブ -->
      <MobileTabBar v-model="activeTab" :tabs="tabs" class="shrink-0 md:hidden" />

      <!--
        スクロール領域。
        スマホ: この div 自体がスクロールし、選択中タブのパネルだけを表示する。
        PC: display:contents で「箱」を消し、中のパネルを main のグリッドに直接配置する。
      -->
      <div
        ref="scrollEl"
        class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-2 md:contents"
      >
        <LapList
          class="md:col-start-1 md:row-start-2 md:min-h-0 md:pt-2"
          :class="tabPanelClass('laps')"
        />

        <div
          class="md:col-start-2 md:row-span-2 md:row-start-1 md:min-h-0 md:space-y-4 md:overflow-y-auto"
        >
          <StatsPanel :class="tabPanelClass('stats')" />
          <SummaryPanel :class="tabPanelClass('summary')" />
        </div>
      </div>
    </main>

    <SettingsPanel :open="settingsOpen" @close="settingsOpen = false" />
    <CalculatorPanel :open="calculatorOpen" @close="calculatorOpen = false" />
    <!-- 別のアプリ・ウィンドウにフォーカスが移り、キーが届かないときの表示 -->
    <FocusLostIndicator />
  </div>
</template>
