import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

/** Claude Code's own state file, where it records the folders the user trusted. */
const claudeState = () => join(homedir(), '.claude.json')

type ClaudeState = { projects?: Record<string, { hasTrustDialogAccepted?: boolean }> }

const readState = (): ClaudeState => {
  try {
    return JSON.parse(readFileSync(claudeState(), 'utf8')) as ClaudeState
  } catch {
    return {}
  }
}

/** Whether Claude Code trusts the folder: it, or a folder above it, was accepted in Claude Code's trust prompt. */
export function isTrusted(folder: string): boolean {
  const projects = readState().projects ?? {}
  for (let dir = folder; ; dir = dirname(dir)) {
    if (projects[dir]?.hasTrustDialogAccepted) return true
    if (dirname(dir) === dir) return false
  }
}

/**
 * Accepts Claude Code's trust prompt for the folder, as running `claude` there and choosing "trust" would. Other Claude
 * processes rewrite this file too, so it is read right before writing and replaced in one step.
 */
export function trustFolder(folder: string): void {
  const file = claudeState()
  if (!existsSync(file)) throw new Error('Chưa thấy cấu hình Claude Code. Chạy "claude" trong Terminal một lần trước.')
  const state = JSON.parse(readFileSync(file, 'utf8')) as ClaudeState
  state.projects = { ...state.projects, [folder]: { ...state.projects?.[folder], hasTrustDialogAccepted: true } }
  const temp = `${file}.our-globe-${process.pid}`
  writeFileSync(temp, JSON.stringify(state, null, 2), { mode: statSync(file).mode })
  renameSync(temp, file)
}
