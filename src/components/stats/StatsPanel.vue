<script setup lang="ts">
import SlotBoundaryToggle from "./SlotBoundaryToggle.vue";
import StatsCard from "./StatsCard.vue";
import { useStats } from "@/composables/useStats";

const { statsList, pace } = useStats();
</script>

<template>
  <div>
    <div class="mb-1 flex items-center justify-between gap-2">
      <h2 class="text-base font-bold text-gray-900 dark:text-gray-100">
        ラップ統計
      </h2>
      <SlotBoundaryToggle />
    </div>
    <div>
      <!-- ペースメーカーの見込みは計測中の枠・チケット(一番上のカード)にだけ併記する -->
      <StatsCard v-for="(s, i) in statsList" :key="s.rangeLabel" :stats="s" :pace="i === 0 ? pace : null" />
    </div>
  </div>
</template>
