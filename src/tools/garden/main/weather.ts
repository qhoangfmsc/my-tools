import { z } from 'zod'
import { skyOf, type City, type Forecast } from '../shared/weather'

const numbers = z.array(z.number().nullable())
const response = z.object({
  current: z.object({ temperature_2m: z.number(), apparent_temperature: z.number(), relative_humidity_2m: z.number(), weather_code: z.number() }),
  hourly: z.object({ time: z.array(z.string()), temperature_2m: numbers, weather_code: numbers, precipitation_probability: numbers }),
  daily: z.object({ time: z.array(z.string()), temperature_2m_min: numbers, temperature_2m_max: numbers, weather_code: numbers, precipitation_probability_max: numbers })
})

export function forecastUrl({ lat, lon }: City): string {
  const query = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code',
    hourly: 'temperature_2m,weather_code,precipitation_probability',
    daily: 'temperature_2m_min,temperature_2m_max,weather_code,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '2',
    forecast_hours: '24'
  })
  return `https://api.open-meteo.com/v1/forecast?${query}`
}

export function parseForecast(data: unknown, city: string, at: number): Forecast {
  const { current, hourly, daily } = response.parse(data)
  return {
    city,
    at,
    now: { temp: current.temperature_2m, feels: current.apparent_temperature, humidity: current.relative_humidity_2m, sky: skyOf(current.weather_code) },
    hours: hourly.time.map((time, i) => ({
      time, temp: hourly.temperature_2m[i] ?? current.temperature_2m, sky: skyOf(hourly.weather_code[i] ?? 0), rain: hourly.precipitation_probability[i] ?? 0
    })),
    days: daily.time.map((date, i) => ({
      date, min: daily.temperature_2m_min[i] ?? 0, max: daily.temperature_2m_max[i] ?? 0, sky: skyOf(daily.weather_code[i] ?? 0), rain: daily.precipitation_probability_max[i] ?? 0
    }))
  }
}

const KEEP_MS = 30 * 60_000

/** Remembered for half an hour per place. */
export function createWeather(request: typeof fetch = fetch, now: () => number = Date.now) {
  const kept = new Map<string, Forecast>()
  return async (city: City, fresh: boolean): Promise<Forecast> => {
    const key = `${city.id}:${city.lat},${city.lon}`
    const known = kept.get(key)
    if (!fresh && known && now() - known.at < KEEP_MS) return known
    let forecast: Forecast
    try {
      const reply = await request(forecastUrl(city), { signal: AbortSignal.timeout(10_000) })
      if (!reply.ok) throw new Error(`HTTP ${reply.status}`)
      forecast = parseForecast(await reply.json(), city.id, now())
    } catch (error) {
      console.error('Could not fetch the weather', error)
      throw new Error('Không lấy được thời tiết, kiểm tra mạng rồi thử lại', { cause: error })
    }
    kept.set(key, forecast)
    return forecast
  }
}
