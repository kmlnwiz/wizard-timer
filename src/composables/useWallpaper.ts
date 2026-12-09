import { shallowRef, readonly } from 'vue'
import { STORAGE_KEYS } from '@/constants/storageKeys'

/** 保存前に長辺をこのサイズまで縮小する(localStorage の容量上限 ~5MB に収めるため) */
const MAX_EDGE_PX = 1920
const QUALITY = 0.85

function loadImage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.WALLPAPER)
  } catch {
    return null
  }
}

const imageUrl = shallowRef<string | null>(loadImage())

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function decode(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('画像を読み込めませんでした'))
    img.src = src
  })
}

/** 画像を縮小・再圧縮して data URL にする。透過を保てる WebP を優先し、非対応ブラウザでは JPEG にする */
async function compress(file: File): Promise<string> {
  const img = await decode(await readAsDataUrl(file))
  const scale = Math.min(1, MAX_EDGE_PX / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * scale)
  canvas.height = Math.round(img.naturalHeight * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('画像を処理できませんでした')
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const webp = canvas.toDataURL('image/webp', QUALITY)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', QUALITY)
}

export function useWallpaper() {
  /** 画像を壁紙に設定する。保存できなかった場合は例外を投げる(表示も変更しない) */
  async function setWallpaper(file: File): Promise<void> {
    if (!file.type.startsWith('image/')) throw new Error('画像ファイルを選んでください')
    const dataUrl = await compress(file)
    try {
      localStorage.setItem(STORAGE_KEYS.WALLPAPER, dataUrl)
    } catch {
      throw new Error('画像が大きすぎて保存できませんでした')
    }
    imageUrl.value = dataUrl
  }

  function clearWallpaper(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.WALLPAPER)
    } catch {
      // 削除に失敗しても表示上は外す
    }
    imageUrl.value = null
  }

  return { imageUrl: readonly(imageUrl), setWallpaper, clearWallpaper }
}
