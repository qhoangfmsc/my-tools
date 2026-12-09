import type { Action, Garden } from './game'
import type { Options } from './options'
import type { GardenShareInfo } from './help'
import type { Forecast } from './weather'

/** Máy đã sẵn sàng cho widget macOS tới đâu. */
export interface WidgetSetup {
  /** Bản app đang chạy đã kèm widget. */
  installed: boolean
  xcode: boolean
  /** `untrusted`: có chứng chỉ nhưng thiếu chứng chỉ trung gian của Apple. */
  certificate: 'ok' | 'untrusted' | 'missing'
}

export interface GardenApi {
  /** Vườn vừa đổi từ widget. */
  onChange(listener: (state: Garden) => void): () => void
  options: {
    get(): Promise<Options>
    set(patch: Partial<Options>): Promise<Options>
  }
  widget: {
    /** null: không phải macOS. */
    setup(): Promise<WidgetSetup | null>
  }
  state: {
    get(): Promise<Garden>
    act(action: Action): Promise<Garden>
  }
  share: {
    info(): Promise<GardenShareInfo>
    /** Chia sẻ vườn vào một phòng đang kết nối (đăng thẻ mời vào chat). */
    to(roomId: string): Promise<void>
    stop(shareId: string): Promise<void>
  }
  location: {
    /** Dò vị trí hiện tại theo mạng rồi chuyển dự báo sang đó. */
    use(): Promise<Garden>
  }
  weather: {
    /** Dự báo của nơi đang chọn; `fresh` để bỏ bản nhớ tạm. */
    get(fresh: boolean): Promise<Forecast>
  }
}
