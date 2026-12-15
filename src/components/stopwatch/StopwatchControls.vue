<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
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

/**
 * 「0秒からスタート」は新しい計測セッションを始めてしまうため、誤タップ対策として2度押しで確定する。
 * 1回目のタップで確認状態(armed)にし、ARM_TIMEOUT_MS 以内にもう一度押されたときだけ実行する。
 */
const ARM_TIMEOUT_MS = 3000;
const zeroArmed = ref(false);
let armTimer: ReturnType<typeof setTimeout> | undefined;

function disarmZero(): void {
  clearTimeout(armTimer);
  zeroArmed.value = false;
}

function onStartFromZeroClick(): void {
  if (zeroArmed.value) {
    disarmZero();
    emit("startFromZero");
    return;
  }
  zeroArmed.value = true;
  armTimer = setTimeout(disarmZero, ARM_TIMEOUT_MS);
}

// 開始/停止を操作したら確認状態は取り消す(確認待ちのまま残らないように)
watch(() => props.isRunning, disarmZero);
onUnmounted(disarmZero);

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

    <!--
      補助操作は小さめに。高さは h-8 固定(チケットモードの補助行と同じ高さにして、
      モードを切り替えてもボタンエリア全体の高さが変わらないようにする)
    -->
    <div class="flex h-8 justify-center gap-2">
      <button
        v-if="!isRunning"
        type="button"
        class="h-8 rounded-full px-4 text-xs font-medium transition-colors"
        :class="
          zeroArmed
            ? 'bg-amber-500 text-white hover:bg-amber-400'
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
        "
        @click="onStartFromZeroClick"
      >
        {{ zeroArmed ? "もう一度押して0秒から開始" : "0秒からスタート" }}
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
