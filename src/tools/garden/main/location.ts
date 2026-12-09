import { z } from 'zod'
import type { Spot } from '../shared/weather'

/**
 * Locates by network address (only accurate to city level). Only called when the user chooses "Current location".
 * Electron on desktop has no built-in OS location service.
 */
const URL = 'https://ipwho.is/?fields=success,city,latitude,longitude'

const response = z.object({ success: z.literal(true), city: z.string(), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })

export async function locate(request: typeof fetch = fetch): Promise<Spot> {
  try {
    const reply = await request(URL, { signal: AbortSignal.timeout(10_000) })
    if (!reply.ok) throw new Error(`HTTP ${reply.status}`)
    const { city, latitude, longitude } = response.parse(await reply.json())
    // Rounded: a weather forecast needs no more accuracy than about 1 km.
    const round = (n: number) => Math.round(n * 100) / 100
    return { name: city.slice(0, 60) || 'Vị trí hiện tại', lat: round(latitude), lon: round(longitude) }
  } catch (error) {
    console.error('Could not detect the location', error)
    throw new Error('Không dò được vị trí, hãy chọn thành phố trong danh sách', { cause: error })
  }
}
