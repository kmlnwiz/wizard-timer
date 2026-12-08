<script setup lang="ts">
import { computed } from "vue";
import { useSettings } from "@/composables/useSettings";

const props = defineProps<{
  isRunning: boolean;
  canLap: boolean;
  currentLapElapsedMs: number;
}>();
const emit = defineEmits<{
  toggle: [];
  lap: [];
  resetElapsed: [];
  startFromZero: [];
}>();

const { settings } = useSettings();
const lapKeyLabel = computed(() =>
  settings.value.lapKey === " " ? "スペース" : settings.value.lapKey,
);

// 停止中でも経過秒数が残っている場合は「開始」ではなく「再開」と表示する
const toggleLabel = computed(() =>
  props.isRunning ? "停止" : props.currentLapElapsedMs > 0 ? "再開" : "開始",
);
</script>

<template>
  <div class="space-y-2">
    <!--
      標準のストップウォッチアプリと同じく、大きな2ボタンを横並びにする。
      左: 開始/停止  右: ラップ(親指で一番押しやすい位置・一番大きく)
    -->
    <div class="grid grid-cols-[2fr_3fr] gap-3">
      <button
        type="button"
        class="h-16 rounded-2xl text-xl font-bold transition-colors active:scale-[0.98] md:h-20"
        :class="
          isRunning
            ? 'bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900'
            : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-900'
        "
        @click="emit('toggle')"
      >
        {{ toggleLabel }}
      </button>
      <button
        type="button"
        :disabled="!canLap"
        class="h-16 rounded-2xl bg-indigo-600 text-2xl font-bold text-white transition-colors hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-indigo-300 disabled:active:scale-100 dark:disabled:bg-indigo-900 md:h-20"
        @click="emit('lap')"
      >
        ラップ<span class="ml-2 hidden text-sm font-normal opacity-80 md:inline"
          >({{ lapKeyLabel }})</span
        >
      </button>
    </div>

    <!-- 補助操作は小さめに -->
    <div class="flex justify-center gap-2">
      <button
        v-if="!isRunning"
        type="button"
        class="h-8 rounded-full bg-gray-100 px-4 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
        @click="emit('startFromZero')"
      >
        0秒からスタート
      </button>
      <button
        type="button"
        class="h-8 rounded-full px-4 text-xs font-medium text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
        @click="emit('resetElapsed')"
      >
        秒数リセット
      </button>
    </div>
  </div>
</template>
