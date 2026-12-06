/** 52 bài VOA Let's Learn English – Level 1 (tư liệu công cộng, ghi công VOA). Dữ liệu sinh bởi scripts/aptis-data.py. */
import data from '../data/voa.json'
import type { Lesson, Voa } from './types'

export const VOA = data as unknown as Voa[]

export const COURSE: Lesson[] = VOA.map((voa) => ({
  id: `voa-${String(voa.n).padStart(2, '0')}`,
  stage: voa.n <= 26 ? 'a1' : 'a2',
  cat: 'course',
  title: `VOA ${voa.n} · ${voa.title}`,
  minutes: 25,
  voa
}))
