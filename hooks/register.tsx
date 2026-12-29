// vault-editor: links to markdown pages in Claude's messages open in a local
// page reader (../server/reader.py). What it does and what it needs: ../README.md.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { buildIndex, chatLinks } from './links.ts'
import type { Folder, Index } from './links.ts'

const CHECK_MS = 60_000
const FRESH_MS = 5_000
const folder = atom({ plugin: 'vault-editor', key: 'folder' } as const, null)
const isUp = atom({ plugin: 'vault-editor', key: 'isUp' } as const, false)

// A cache only: after a reload the pages are listed again.
let cached: { at: number; index: Index } | null = null

/** The project or vault a folder is in: the nearest one above it with .obsidian or .git, or the folder itself. */
async function findRoot($: EngineInterface, from: string): Promise<string> {
  for (let dir = from; dir.length > 1; dir = dir.slice(0, dir.lastIndexOf('/'))) {
    if ((await $.fs.exists(`${dir}/.obsidian`)) || (await $.fs.exists(`${dir}/.git`))) return dir
  }
  return from
}

async function pages($: EngineInterface, url: string, maxAge: number): Promise<Index> {
  const now = await $.clock.now()
  if (cached && now - cached.at < maxAge) return cached.index
  const r = await $.http.fetch(`${url}_files`, { timeoutMs: 5_000 })
  if (!r.ok) throw new Error(`the reader answered ${r.status}`)
  cached = { at: now, index: buildIndex((JSON.parse(r.text) as [string, string][]).map(([path]) => path)) }
  return cached.index
}

async function answers($: EngineInterface, url: string): Promise<boolean> {
  try {
    return (await $.http.fetch(`${url}_health`, { timeoutMs: 3_000 })).ok
  } catch {
    return false
  }
}

/** Ask the reader whether it is up, and open the folder in it (which starts it) when it isn't. */
async function check($: EngineInterface, root: string, cwd: string): Promise<void> {
  const known = await read($, folder)
  let up = known !== null && (await answers($, known.url))
  if (!up) {
    try {
      const r = await $.process.run(['python3', `${$.plugin.root}/server/reader.py`, 'open', root], { timeoutMs: 15_000 })
      if (r.exitCode !== 0) throw new Error(r.stderr.trim())
      const { url } = JSON.parse(r.stdout) as { url: string }
      await update($, folder, () => ({ root, cwd, url }))
      up = await answers($, url)
    } catch (err) {
      $.ui.log(`could not start the reader: ${err instanceof Error ? err.message : String(err)}`, { to: 'debug' })
    }
  }
  if (up !== (await read($, isUp))) await update($, isUp, () => up)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    const root = await findRoot($, e.cwd)
    void check($, root, e.cwd)
    $.clock.every(CHECK_MS, () => void check($, root, e.cwd))
    return started
  })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    // A phone can't reach this computer's reader.
    if (e.surface === 'mobile' || !/\.(md|markdown)\b|\[\[/i.test(e.props.text)) return next(e)
    const at = await read($, folder)
    if (at === null || !(await read($, isUp))) return next(e)
    try {
      // A page may be newer than the list, so look again before giving up.
      const text = chatLinks(e.props.text, await pages($, at.url, CHECK_MS), at)
        ?? chatLinks(e.props.text, await pages($, at.url, FRESH_MS), at)
      return text === null ? next(e) : next({ ...e, props: { ...e.props, text } })
    } catch {
      return next(e) // the reader just went away: the links open the file viewer
    }
  })
}
