<script setup lang="ts">
import { ref } from 'vue'
import { useWallpaper } from '@/composables/useWallpaper'

const { imageUrl, setWallpaper, clearWallpaper } = useWallpaper()

const fileInput = ref<HTMLInputElement | null>(null)
const isLoading = ref(false)
const errorMessage = ref('')

async function onFileChange(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  errorMessage.value = ''
  isLoading.value = true
  try {
    await setWallpaper(file)
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '画像を設定できませんでした'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div>
    <h3 class="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-200">壁紙</h3>
    <div class="flex items-center gap-3">
      <div
        class="h-14 w-24 shrink-0 rounded-md border border-gray-200 bg-gray-100 bg-cover bg-center dark:border-gray-600 dark:bg-gray-700"
        :style="imageUrl ? { backgroundImage: `url(${imageUrl})` } : undefined"
      >
        <span v-if="!imageUrl" class="flex h-full items-center justify-center text-xs text-gray-400">なし</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="h-8 rounded-md bg-gray-100 px-3 text-sm text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600"
          :disabled="isLoading"
          @click="fileInput?.click()"
        >
          {{ isLoading ? '読み込み中…' : imageUrl ? '画像を変更' : '画像を選択' }}
        </button>
        <button
          v-if="imageUrl"
          type="button"
          class="h-8 rounded-md px-3 text-sm text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950"
          @click="clearWallpaper"
        >
          削除
        </button>
      </div>
      <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFileChange" />
    </div>
    <p v-if="errorMessage" class="mt-1 text-xs text-red-600 dark:text-red-400">{{ errorMessage }}</p>

    <p class="mt-1 text-xs text-gray-400 dark:text-gray-500">透過率80%で表示します。サマリの画像保存には含まれません。</p>
  </div>
</template>
