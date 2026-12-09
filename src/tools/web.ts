/** Giao diện web (cho thiết bị khác trong mạng) của các mini app có chia sẻ. Thêm mini app mới: thêm một dòng ở đây. */
import type { ComponentType } from 'react'
import type { ShareViewProps } from '../core/renderer/web/shareTypes'
import { DreamShare } from './dream/web/ShareView'
import { GardenShare } from './garden/web/ShareView'

interface ShareEntry {
  View: ComponentType<ShareViewProps>
  /** Chiếm cả màn hình, không có khung và thanh tiêu đề chung (trình chiếu truyện). */
  immersive?: boolean
}

/** Khoá là `kind` mà mini app dùng khi đăng ký bộ xử lý chia sẻ. */
export const shareViews: Record<string, ShareEntry> = { garden: { View: GardenShare, immersive: true }, dream: { View: DreamShare, immersive: true } }
