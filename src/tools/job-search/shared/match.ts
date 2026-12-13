/** How well a job answers what the user asked for: which cards stand out and which jobs are left out. */
import { keywordsIn, matchesKeyword, matchesLocation } from './posts'
import type { Post, SearchSettings } from './types'

const USD_IN_MILLIONS = 0.025

/** Top of the offered monthly salary in million VND; null when the text names no amount. */
export function salaryMillions(salary: string): number | null {
  const amounts = (salary.match(/\d[\d.,]*/g) ?? []).map((n) =>
    Number(/^\d{1,3}([.,]\d{3})+$/.test(n.replace(/[.,]$/, '')) ? n.replace(/[.,]/g, '') : n.replace(/[.,]$/, '').replace(',', '.')))
  const top = Math.max(0, ...amounts.filter(Number.isFinite))
  if (!top) return null
  if (/usd|\$/i.test(salary)) return top * USD_IN_MILLIONS
  if (top >= 1_000_000) return top / 1_000_000
  return /tr|triệu|\dm\b/i.test(salary) ? top : null
}

/** `great`: a wanted position with one of the skills; `partial`: one of the two. A salary known to be too low is neither. */
export type Fit = 'great' | 'partial' | ''

export function fitOf(post: Pick<Post, 'title' | 'jd' | 'salary'>, { keywords, skills, minSalary }: SearchSettings) {
  const position = keywords.some(keywordsIn(post.title))
  const matched = skills.filter(keywordsIn(`${post.title}\n${post.jd}`))
  const salary = salaryMillions(post.salary)
  const lowPay = minSalary > 0 && salary !== null && salary < minSalary
  let fit: Fit = ''
  if (!lowPay && position && (matched.length || !skills.length)) fit = 'great'
  else if (!lowPay && (position || matched.length)) fit = 'partial'
  return { fit, matched }
}

/** Outside the chosen places, or the title holds a word the user does not want. */
export const leftOut = (post: Pick<Post, 'title' | 'location'>, { places, excluded }: SearchSettings) =>
  !matchesLocation(post.location, places) || excluded.some((word) => matchesKeyword(post.title, word))
