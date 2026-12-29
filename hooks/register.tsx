// vault-editor: links to markdown pages in Claude's messages open in a local
// page reader (../server/reader.py). What it does and what it needs: ../README.md.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { cut, pointed } from './links.ts'

const CHECK_MS = 60_000
const FRESH_MS = 5_000
const TRIES = 3
/** How `reader.py open` ends for a folder it will never open, such as the home folder. */
const NOT_A_PROJECT = 3
const folder = atom({ plugin: 'vault-editor', key: 'folder' } as const, null)
const isUp = atom({ plugin: 'vault-editor', key: 'isUp' } as const, false)

/** What the reader said each link names. A cache only: after a reload the links are asked for again. */
const known = new Map<string, { at: number; to: string | null }>()

/** The addresses of the pages that links name, asking the reader about those it hasn't been asked lately. */
async function look($: EngineInterface, at: { at: string; url: string }, asks: string[]): Promise<(ask: string) => string | null> {
  const now = await $.clock.now()
  const key = (ask: string): string => `${at.url} ${at.at} ${ask}`
  const isOld = (ask: string): boolean => {
    const k = known.get(key(ask))
    // A page that isn't there may be written any moment.
    return !k || now - k.at > (k.to === null ? FRESH_MS : CHECK_MS)
  }
  const wanted = [...new Set(asks)].filter(isOld)
  for (let i = 0; i < wanted.length; i += 50) {
    const some = wanted.slice(i, i + 50)
    const r = await $.http.fetch(`${at.url}_find?at=${encodeURIComponent(at.at)}${some.map(a => `&t=${encodeURIComponent(a)}`).join('')}`, { timeoutMs: 5_000 })
    if (!r.ok) throw new Error(`the reader answered ${r.status}`)
    const found = JSON.parse(r.text) as (string | null)[]
    some.forEach((ask, n) => known.set(key(ask), { at: now, to: found[n] ? new URL(found[n]!, at.url).href : null }))
  }
  return ask => known.get(key(ask))?.to ?? null
}

async function answers($: EngineInterface, url: string): Promise<boolean> {
  try {
    return (await $.http.fetch(`${url}_health`, { timeoutMs: 3_000 })).ok
  } catch {
    return false
  }
}

/** Ask the reader whether it is up, and open the session's folder in it (which starts it) when it isn't. */
async function check($: EngineInterface, cwd: string, tries: { left: number }): Promise<void> {
  const at = await read($, folder)
  let up = at !== null && (await answers($, at.url))
  if (!up && tries.left > 0) {
    tries.left--
    try {
      const r = await $.process.run(['python3', `${$.plugin.root}/server/reader.py`, 'open', cwd], { timeoutMs: 20_000 })
      if (r.exitCode === NOT_A_PROJECT) tries.left = 0
      if (r.exitCode !== 0) throw new Error(r.stderr.trim())
      const opened = JSON.parse(r.stdout) as { at: string; url: string }
      await update($, folder, () => ({ at: opened.at, url: opened.url }))
      up = await answers($, opened.url)
    } catch (err) {
      const why = err instanceof Error ? err.message : String(err)
      $.ui.log(`could not start the reader: ${why}`, { to: 'debug' })
      if (tries.left === 0 && !why.includes('can\u2019t be opened')) $.ui.toast('Vault Editor could not start, so links open as before. Its README says how to see why.')
    }
  }
  if (up) tries.left = TRIES
  if (up !== (await read($, isUp))) await update($, isUp, () => up)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    const tries = { left: TRIES }
    void check($, e.cwd, tries)
    $.clock.every(CHECK_MS, () => void check($, e.cwd, tries))
    return started
  })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    // A phone can't reach this computer's reader.
    if (e.surface === 'mobile' || !/\.(md|markdown)\b|\[\[/i.test(e.props.text)) return next(e)
    const at = await read($, folder)
    if (at === null || !(await read($, isUp))) return next(e)
    const parts = cut(e.props.text)
    const asks = parts.flatMap(p => (typeof p === 'string' ? [] : [p.ask]))
    if (!asks.length) return next(e)
    try {
      const text = pointed(parts, await look($, at, asks))
      return text === null ? next(e) : next({ ...e, props: { ...e.props, text } })
    } catch {
      return next(e) // the reader just went away: the links open the file viewer
    }
  })
}
