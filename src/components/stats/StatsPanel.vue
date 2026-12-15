<script setup lang="ts">
import SlotBoundaryToggle from "./SlotBoundaryToggle.vue";
import StatsCard from "./StatsCard.vue";
import { useStats } from "@/composables/useStats";

const { statsList } = useStats();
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
      <StatsCard v-for="s in statsList" :key="s.rangeLabel" :stats="s" />
    </div>
  </div>
</template>
