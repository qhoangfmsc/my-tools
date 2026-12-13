/**
 * Reads job-alert emails from the user's Gmail. The sign-in only grants reading (see `gmail.ts`), only messages from the job
 * sites are asked for, and what is needed to stay signed in is stored encrypted by the system keychain.
 */
import { safeStorage, shell } from 'electron'
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { jobSearch } from '../info'
import { SITES } from '../shared/posts'
import type { MailState } from '../shared/types'
import type { Found } from './found'
import { accessToken, CANCELLED, EXPIRED, findMessages, gmailAddress, rawMessage, revoke, signIn, type GoogleClient } from './gmail'
import { jobsInEmail, sentBySite, siteOfSender } from './mail-jobs'

interface Saved {
  address: string
  clientId: string
  /** `Secrets`, encrypted, base64. */
  secret: string
  checkedAt: string
  rejected: boolean
  sites: MailState['sites']
}

interface Secrets {
  clientSecret: string
  refreshToken?: string
}

const EMPTY: Saved = { address: '', clientId: '', secret: '', checkedAt: '', rejected: false, sites: {} }

const store = new SettingsStore<Saved>(`${jobSearch.id}-mail`, z.object({
  address: z.string(), clientId: z.string(), secret: z.string(), checkedAt: z.string(), rejected: z.boolean(),
  sites: z.record(z.string(), z.object({ emails: z.number(), jobs: z.number() }))
}), EMPTY)

/**
 * How far back every check looks, and the most messages read in one go. Read jobs are recognised, so reading the same
 * month again only matters when the reading itself has improved.
 */
const DAYS = 30
const MAX_MESSAGES = 200
const DAY = 86_400_000
/** Messages downloaded side by side. */
const AT_ONCE = 5

/** The stored sign-in. `secret` holds the client secret and the token, encrypted together by the system keychain. */
async function load(): Promise<Saved> {
  const saved = await store.load()
  // An app password saved by an earlier version could do anything with the mailbox: it is dropped, not kept around.
  if (saved.secret && !saved.clientId) return store.update(EMPTY)
  return saved
}

const seal = (secrets: Secrets) => safeStorage.encryptString(JSON.stringify(secrets)).toString('base64')
const unseal = (secret: string) => JSON.parse(safeStorage.decryptString(Buffer.from(secret, 'base64'))) as Secrets

/** What the screen may know: never the secrets. */
export async function mailState(): Promise<MailState> {
  const { address, clientId, checkedAt, rejected, sites } = await load()
  return { address, hasClient: !!clientId, checkedAt, rejected, sites }
}

let signingIn: AbortController | null = null

export function cancelConnect() {
  signingIn?.abort()
}

/** Signs in with Google in the user's browser. Without `client`, uses the one saved before. */
export async function connectMail(client: GoogleClient | null): Promise<MailState> {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Máy chưa cho mã hoá khoá đăng nhập, hãy mở khoá Keychain rồi thử lại')
  const saved = await load()
  if (!client) {
    if (!saved.clientId) throw new Error('Chưa có Client ID, hãy làm bước tạo trên Google Cloud trước')
    client = { id: saved.clientId, secret: unseal(saved.secret).clientSecret }
  } else {
    // Kept before signing in, so trying again takes one click.
    await store.update({ ...EMPTY, clientId: client.id, secret: seal({ clientSecret: client.secret }) })
  }
  cancelConnect()
  const attempt = (signingIn = new AbortController())
  try {
    const { accessToken: access, refreshToken } = await signIn(client, (url) => shell.openExternal(url), attempt.signal)
    const address = await gmailAddress(access)
    await store.update({ address, clientId: client.id, secret: seal({ clientSecret: client.secret, refreshToken }), rejected: false })
  } catch (error) {
    if ((error as Error).message !== CANCELLED) throw error
  } finally {
    if (signingIn === attempt) signingIn = null
  }
  return mailState()
}

export async function disconnectMail(): Promise<MailState> {
  const { secret } = await load()
  const token = secret ? unseal(secret).refreshToken : undefined
  if (token) await revoke(token)
  await store.update(EMPTY)
  return mailState()
}

export async function readMailJobs(now: Date): Promise<Found[]> {
  const { address, clientId, secret } = await load()
  if (!address) return []
  try {
    const { clientSecret, refreshToken } = unseal(secret)
    if (!refreshToken) throw new Error(EXPIRED)
    const access = await accessToken({ id: clientId, secret: clientSecret }, refreshToken)
    const after = Math.floor((now.getTime() - DAYS * DAY) / 1000)
    const ids = await findMessages(access, `from:(${SITES.map((s) => s.host).join(' OR ')}) after:${after}`, MAX_MESSAGES)
    // Oldest first, so what an earlier alert said about a job stands.
    ids.reverse()
    const jobs: Found[] = []
    const sites = Object.fromEntries(SITES.map((s) => [s.id, { emails: 0, keys: new Set<string>() }]))
    const { default: PostalMime } = await import('postal-mime')
    for (let at = 0; at < ids.length; at += AT_ONCE) {
      const sources = await Promise.all(ids.slice(at, at + AT_ONCE).map((id) => rawMessage(access, id)))
      for (const source of sources) {
        const mail = await PostalMime.parse(source)
        const sender = mail.from?.address ?? ''
        const site = siteOfSender(sender)
        if (!site) continue
        sites[site.id]!.emails++
        // A forged sender could plant a card that leads to a fake page: nothing is read from such a message.
        if (!sentBySite(site, mail.headers)) continue
        const read = jobsInEmail(sender, mail.html ?? '')
        for (const job of read) sites[site.id]!.keys.add(job.key)
        jobs.push(...read)
      }
    }
    const counts = Object.fromEntries(Object.entries(sites).map(([id, { emails, keys }]) => [id, { emails, jobs: keys.size }]))
    await store.update({ checkedAt: now.toISOString(), rejected: false, sites: counts })
    return jobs
  } catch (error) {
    if ((error as Error).message === EXPIRED) await store.update({ rejected: true })
    throw error
  }
}
