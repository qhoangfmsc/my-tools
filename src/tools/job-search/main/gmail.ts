/**
 * Google sign-in and the few Gmail calls the job search needs. The only permission ever asked for is reading mail
 * (`gmail.readonly`): with it Google itself refuses to send, change or delete anything. The sign-in happens in the user's own
 * browser and comes back to a one-time address on this machine (OAuth for desktop apps, with PKCE).
 */
import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

export const READONLY_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const SIGN_IN_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke'
const API_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/'

const SIGN_IN_MS = 5 * 60_000
const RETRY_AFTER_MS = 1000

export const EXPIRED = 'Phiên đăng nhập Google đã hết, hãy bấm “Đăng nhập lại”'
export const CANCELLED = 'Đã huỷ đăng nhập, bấm “Đăng nhập Google” khi muốn thử lại'
const OFFLINE = 'Không kết nối được Google, hãy kiểm tra mạng rồi thử lại'

/** The "Desktop app" client the user created in their own Google Cloud project. */
export interface GoogleClient {
  id: string
  secret: string
}

async function call(get: typeof fetch, url: string, init?: RequestInit): Promise<Response> {
  const send = () => get(url, init).catch((error: unknown) => {
    throw new Error(OFFLINE, { cause: error })
  })
  const response = await send()
  if (response.status !== 429 && response.status < 500) return response
  await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER_MS))
  return send()
}

interface Tokens {
  access_token?: string
  refresh_token?: string
  scope?: string
  error?: string
}

async function token(get: typeof fetch, client: GoogleClient, fields: Record<string, string>): Promise<Tokens & { access_token: string }> {
  const body = new URLSearchParams({ client_id: client.id, client_secret: client.secret, ...fields })
  const response = await call(get, TOKEN_URL, { method: 'POST', body })
  const tokens = (await response.json().catch(() => ({}))) as Tokens
  if (response.ok && tokens.access_token) return { ...tokens, access_token: tokens.access_token }
  if (tokens.error === 'invalid_grant') throw new Error(EXPIRED)
  if (tokens.error === 'invalid_client' || tokens.error === 'unauthorized_client') throw new Error('Client ID hoặc Client secret chưa đúng, hãy copy lại từ Google Cloud')
  throw new Error('Google chưa cấp quyền đọc thư, hãy đăng nhập lại')
}

function refusal(error: string) {
  if (error === 'admin_policy_enforced') return 'Quản trị viên của tài khoản công ty đang chặn app này đọc Gmail, hãy nhờ họ cho phép Client ID rồi thử lại'
  return 'Bạn chưa đồng ý cho đọc thư, hãy đăng nhập lại và bấm cho phép'
}

/**
 * Opens Google's sign-in page and waits for the browser to come back with a one-time code. Only a request addressed to this
 * machine and carrying the random `state` of this attempt is listened to.
 */
export async function signIn(client: GoogleClient, open: (url: string) => unknown, signal: AbortSignal, get: typeof fetch = fetch): Promise<{ refreshToken: string; accessToken: string }> {
  const state = randomBytes(24).toString('base64url')
  const verifier = randomBytes(48).toString('base64url')
  const server = createServer()
  await new Promise<void>((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const host = `127.0.0.1:${(server.address() as AddressInfo).port}`
  const redirect = `http://${host}`
  const limit = AbortSignal.any([signal, AbortSignal.timeout(SIGN_IN_MS)])
  try {
    const code = await new Promise<string>((resolve, reject) => {
      const stop = () => reject(new Error(CANCELLED))
      if (limit.aborted) return stop()
      limit.addEventListener('abort', stop, { once: true })
      server.on('request', (request, response) => {
        const query = new URL(request.url ?? '/', redirect).searchParams
        if (request.headers.host !== host || query.get('state') !== state) {
          response.writeHead(403).end()
          return
        }
        const got = query.get('code')
        response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', connection: 'close' })
          .end(got ? 'Xong rồi. Đóng tab này và quay lại Our World.' : 'Chưa đăng nhập được. Quay lại Our World để xem cần làm gì.')
        if (got) resolve(got)
        else reject(new Error(refusal(query.get('error') ?? '')))
      })
      const url = new URL(SIGN_IN_URL)
      url.search = new URLSearchParams({
        client_id: client.id, redirect_uri: redirect, response_type: 'code', scope: READONLY_SCOPE, state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
        access_type: 'offline', prompt: 'consent'
      }).toString()
      void open(url.toString())
    })
    const tokens = await token(get, client, { code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: redirect })
    // Google lets the user untick a permission and still finish signing in.
    if (!tokens.scope?.split(' ').includes(READONLY_SCOPE) || !tokens.refresh_token) throw new Error('Chưa có quyền xem thư, hãy đăng nhập lại và tích ô cho phép xem email')
    return { refreshToken: tokens.refresh_token, accessToken: tokens.access_token }
  } finally {
    server.close()
    server.closeAllConnections()
  }
}

export async function accessToken(client: GoogleClient, refreshToken: string, get: typeof fetch = fetch): Promise<string> {
  return (await token(get, client, { refresh_token: refreshToken, grant_type: 'refresh_token' })).access_token
}

/** Best effort: the user can always remove the access from their Google account page. */
export async function revoke(refreshToken: string, get: typeof fetch = fetch): Promise<void> {
  await get(REVOKE_URL, { method: 'POST', body: new URLSearchParams({ token: refreshToken }) }).catch(() => {})
}

async function read<T>(get: typeof fetch, access: string, path: string): Promise<T> {
  const response = await call(get, `${API_URL}${path}`, { headers: { authorization: `Bearer ${access}` } })
  if (response.ok) return (await response.json()) as T
  if (response.status === 401) throw new Error(EXPIRED)
  const detail = await response.text().catch(() => '')
  if (/accessNotConfigured|SERVICE_DISABLED/.test(detail)) throw new Error('Project Google Cloud chưa bật Gmail API, hãy bấm Enable, đợi một phút rồi thử lại')
  throw new Error('Gmail chưa trả được thư, hãy thử lại sau')
}

export async function gmailAddress(access: string, get: typeof fetch = fetch): Promise<string> {
  return (await read<{ emailAddress: string }>(get, access, 'profile')).emailAddress
}

/** Ids of the messages matching a Gmail search, newest first; archived mail counts, spam and trash do not. */
export async function findMessages(access: string, search: string, limit: number, get: typeof fetch = fetch): Promise<string[]> {
  const query = new URLSearchParams({ q: search, maxResults: String(limit) })
  return ((await read<{ messages?: { id: string }[] }>(get, access, `messages?${query}`)).messages ?? []).map((m) => m.id)
}

/** A whole message as it arrived, headers included. */
export async function rawMessage(access: string, id: string, get: typeof fetch = fetch): Promise<Buffer> {
  const { raw } = await read<{ raw: string }>(get, access, `messages/${encodeURIComponent(id)}?format=raw`)
  return Buffer.from(raw, 'base64url')
}
