/** What the user can do to fix a Claude CLI failure; the app shows a button for it and retries the interrupted work afterwards. */
export type ClaudeNeed = 'locate' | 'login'

export const CLAUDE_MISSING = 'Không tìm thấy Claude Code CLI. Bấm "Chọn vị trí" để chỉ cho app nơi cài claude.'
export const CLAUDE_LOGGED_OUT = 'Claude chưa đăng nhập hoặc đã hết hạn đăng nhập. Bấm "Đăng nhập" để đăng nhập lại.'

/** What the CLI prints when the account is not signed in (or the sign-in expired). */
const LOGGED_OUT = /not logged in|please run \/login|run \/login|claude auth login|authentication[_ ]error|invalid authentication|invalid api key|oauth token .*(expired|revoked)|failed to authenticate|\b401\b/i

export const isLoggedOut = (text: string) => LOGGED_OUT.test(text)

/** Which fix an error calls for, or null when it is not something the user can fix with a button. */
export function claudeNeed(error: unknown): ClaudeNeed | null {
  const text = String((error as Error | undefined)?.message ?? error)
  if (text.includes(CLAUDE_MISSING)) return 'locate'
  if (text.includes(CLAUDE_LOGGED_OUT) || isLoggedOut(text)) return 'login'
  return null
}
