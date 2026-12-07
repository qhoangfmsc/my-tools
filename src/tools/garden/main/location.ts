import { z } from 'zod'
import type { Spot } from '../shared/weather'

/**
 * Dò vị trí theo địa chỉ mạng (chỉ đúng tới cấp thành phố). Chỉ gọi khi người dùng chọn "Vị trí hiện tại".
 * Electron trên máy tính không có sẵn định vị của hệ điều hành.
 */
const URL = 'https://ipwho.is/?fields=success,city,latitude,longitude'

const response = z.object({ success: z.literal(true), city: z.string(), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })

export async function locate(request: typeof fetch = fetch): Promise<Spot> {
  try {
    const reply = await request(URL, { signal: AbortSignal.timeout(10_000) })
    if (!reply.ok) throw new Error(`HTTP ${reply.status}`)
    const { city, latitude, longitude } = response.parse(await reply.json())
    // Làm tròn: dự báo thời tiết không cần chính xác hơn khoảng 1 km.
    const round = (n: number) => Math.round(n * 100) / 100
    return { name: city.slice(0, 60) || 'Vị trí hiện tại', lat: round(latitude), lon: round(longitude) }
  } catch (error) {
    console.error('Không dò được vị trí', error)
    throw new Error('Không dò được vị trí, hãy chọn thành phố trong danh sách')
  }
}
