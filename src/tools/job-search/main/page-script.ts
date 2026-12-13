/**
 * Runs inside the page the user is looking at (in an isolated world) and only reads it. It is text rather than a function so no
 * build step can rewrite it into something the page cannot run. Takes the pattern of a job address; `found.ts` cleans the result.
 */
export const PAGE_SCRIPT = String.raw`(pattern) => {
  const job = new RegExp(pattern)
  const text = (el) => (el && el.textContent || '').replace(/\s+/g, ' ').trim()
  const idOf = (href) => {
    try {
      const match = job.exec(new URL(href, location.href).href)
      return match ? match[1] : null
    } catch { return null }
  }
  const links = []
  for (const el of document.querySelectorAll('a[href], [data-url], [data-search--job-selection-job-slug-value]')) {
    const slug = el.getAttribute('data-search--job-selection-job-slug-value')
    const href = slug ? 'https://itviec.com/it-jobs/' + slug : el.getAttribute('data-url') || el.getAttribute('href')
    const id = href && idOf(href)
    if (id) links.push({ el, id, url: new URL(href, location.href).href })
  }
  // Which jobs each element holds: a card is the largest box around a link that holds that one job only.
  const inside = new Map()
  for (const { el, id } of links) {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      if (!inside.has(node)) inside.set(node, new Set())
      inside.get(node).add(id)
    }
  }
  const cardOf = (el) => {
    let card = el
    for (let level = 0; level < 8; level++) {
      const up = card.parentElement
      if (!up || up === document.body || inside.get(up).size > 1 || text(up).length > 1500) break
      card = up
    }
    return card
  }
  const first = (root, selectors) => {
    for (const selector of selectors) {
      for (const el of root.querySelectorAll(selector)) if (text(el)) return text(el)
    }
    return ''
  }
  const COMPANY = ['a[href*="/companies/"]', 'a[href*="/cong-ty/"]', 'a.company', '.company-name', '[class*="company-name"]', '.artdeco-entity-lockup__subtitle', '[class*="subtitle"]', '[class*="company"]']
  const PLACE = ['[class*="address"]', '[class*="location"]', '[class*="city"]', '.artdeco-entity-lockup__caption']
  const MONEY = /(\d[\d.,]*\s*(-\s*\d[\d.,]*\s*)?(triệu|tr\b|usd|vnd|vnđ)|\$\s?\d|thoả thuận|thỏa thuận)/i
  const salaryOf = (root) => first(root, ['[class*="salary"]']) ||
    [...root.querySelectorAll('span, label, div, p, li')].filter((el) => !el.children.length).map(text).find((t) => t.length < 60 && MONEY.test(t)) || ''

  const cards = new Map()
  for (const link of links) {
    if (cards.has(link.id)) continue
    const own = links.filter((other) => other.id === link.id)
    const card = cardOf(link.el)
    const title = own.map((o) => o.el.getAttribute('aria-label') || (o.el.matches('a, h1, h2, h3, h4') ? text(o.el) : '')).find((t) => t.length > 3) || first(card, ['h1', 'h2', 'h3', 'h4'])
    cards.set(link.id, { id: link.id, url: link.url, title, company: first(card, COMPANY), salary: salaryOf(card), location: first(card, PLACE) })
  }

  // The posting the page itself is about, when the address is one.
  let detail = null
  const here = idOf(location.href)
  if (here) {
    let data = null
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const json = JSON.parse(script.textContent)
        data = [].concat(json['@graph'] || json).find((item) => item && item['@type'] === 'JobPosting') || data
      } catch {}
    }
    const bodies = [...document.querySelectorAll('#job-details, [class*="jobs-description"], [class*="job-description"], [class*="job-detail"], .job-content')]
    detail = {
      id: here, url: location.href, data,
      title: first(document, ['h1']), company: first(document, COMPANY), salary: salaryOf(document), location: '',
      body: bodies.map((el) => el.innerText || '').sort((a, b) => b.length - a.length)[0] || ''
    }
  }
  return { cards: [...cards.values()], detail }
}`
