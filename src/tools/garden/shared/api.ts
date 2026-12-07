import type { Action, Garden } from './game'
import type { Forecast } from './weather'

export interface GardenApi {
  state: {
    get(): Promise<Garden>
    act(action: Action): Promise<Garden>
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
