import { describe, expect, it } from 'vitest'
import { accessToken, EXPIRED, findMessages, rawMessage, READONLY_SCOPE, signIn } from '../src/tools/job-search/main/gmail'

const client = { id: 'id', secret: 'secret' }
const answer = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }))

/** Plays the user's browser: reads the sign-in address and comes back to the app with a code. */
function browser(seen: { url?: URL; refused?: number }) {
  return async (address: string) => {
    seen.url = new URL(address)
    const back = seen.url.searchParams.get('redirect_uri')!
    seen.refused = (await fetch(`${back}/?code=stolen&state=guess`)).status
    await fetch(`${back}/?code=one-time&state=${seen.url.searchParams.get('state')}`)
  }
}

describe('google sign-in', () => {
  it('asks to read mail and nothing else, and ignores a reply without the right state', async () => {
    const seen: { url?: URL; refused?: number } = {}
    let sent = new URLSearchParams()
    const get = ((_: string, init: RequestInit) => {
      sent = init.body as URLSearchParams
      return answer({ access_token: 'a', refresh_token: 'r', scope: READONLY_SCOPE })
    }) as typeof fetch
    expect(await signIn(client, browser(seen), new AbortController().signal, get)).toEqual({ accessToken: 'a', refreshToken: 'r' })
    expect(seen.url!.searchParams.get('scope')).toBe(READONLY_SCOPE)
    expect(seen.url!.searchParams.get('code_challenge_method')).toBe('S256')
    expect(seen.url!.searchParams.get('redirect_uri')).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
    expect(seen.refused).toBe(403)
    expect(sent.get('code')).toBe('one-time')
    expect(sent.get('code_verifier')).toBeTruthy()
  })

  it('refuses a sign-in where the permission was unticked, and can be cancelled', async () => {
    const get = (() => answer({ access_token: 'a', refresh_token: 'r', scope: 'openid' })) as typeof fetch
    await expect(signIn(client, browser({}), new AbortController().signal, get)).rejects.toThrow('quyền xem thư')
    const cancel = new AbortController()
    await expect(signIn(client, () => cancel.abort(), cancel.signal, get)).rejects.toThrow('huỷ')
  })

  it('tells an expired sign-in apart, and reads messages with the token only', async () => {
    await expect(accessToken(client, 'old', (() => answer({ error: 'invalid_grant' }, 400)))).rejects.toThrow(EXPIRED)
    const asked: string[] = []
    const get = ((url: string) => {
      asked.push(url)
      return url.includes('format=raw') ? answer({ raw: Buffer.from('Subject: hi').toString('base64url') }) : answer({ messages: [{ id: 'm1' }] })
    }) as typeof fetch
    expect(await findMessages('a', 'from:(itviec.com)', 5, get)).toEqual(['m1'])
    expect((await rawMessage('a', 'm1', get)).toString()).toBe('Subject: hi')
    expect(asked.every((url) => url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/'))).toBe(true)
  })
})
