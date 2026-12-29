// Pure text work: find the links to markdown pages in a chat message.
export type Index = { paths: Set<string>; names: Map<string, string[]> }
/** The session's folder: its root, where the session started in it, and its address in the reader. */
export type Folder = { root: string; cwd: string; url: string }

const bare = (s: string): string => s.replace(/\.(md|markdown)$/i, '')

export const buildIndex = (files: readonly string[]): Index => {
  const names = new Map<string, string[]>()
  for (const f of files) {
    const key = bare(f.split('/').pop()!).toLowerCase()
    names.set(key, [...(names.get(key) ?? []), f])
  }
  return { paths: new Set(files), names }
}

const decode = (s: string): string => {
  try { return decodeURIComponent(s) } catch { return s }
}
const enc = (s: string): string =>
  encodeURIComponent(s).replace(/[()]/g, c => (c === '(' ? '%28' : '%29'))
const address = (folder: Folder, rel: string): string => folder.url + rel.split('/').map(enc).join('/')

const WIKI = /\[\[((?:[^\]|\\]|\\(?!\|))+)(?:\\?\|([^\]]*))?\]\]/g
const MD = /(!?)\[((?:[^\[\]]|\\[[\]])*)\]\(<?([^)>\s]+(?: [^)>"]+)*)>?\)/g
const CODE = /(^```[\s\S]*?(?:^```[^\n]*$|$(?![\s\S]))|`[^`\n]+`)/gm

/** Work out the . and .. in a path from the root. Null when it leaves the root. */
const settle = (path: string): string | null => {
  const out: string[] = []
  for (const part of path.split('/')) {
    if (part === '..') { if (!out.length) return null; out.pop() } else if (part && part !== '.') out.push(part)
  }
  return out.join('/')
}

/** The page a markdown link names: absolute, or from where the session started, or from the root. A line number is allowed. */
const byPath = (index: Index, href: string, { root, cwd }: Folder): string | null => {
  const p = decode(href).replace(/#.*$/, '').replace(/:\d+(-\d+)?$/, '')
  const sub = cwd.startsWith(`${root}/`) ? cwd.slice(root.length + 1) : ''
  const tries = p.startsWith('/') ? [p.startsWith(`${root}/`) ? p.slice(root.length + 1) : null] : [settle(`${sub}/${p}`), settle(p)]
  return tries.find(t => t !== null && index.paths.has(t)) ?? null
}
/** The page a [[link]] names: a path from the root, or a file name, the shallowest first. */
const byName = (index: Index, target: string): string | null => {
  const t = bare(target.split('#')[0]!.trim())
  if (t.includes('/')) return index.paths.has(`${t}.md`) ? `${t}.md` : null
  const depth = (f: string): number => f.split('/').length
  return [...(index.names.get(t.toLowerCase()) ?? [])].sort((a, b) => depth(a) - depth(b) || (a < b ? -1 : 1))[0] ?? null
}

/** The message with its page links pointed at the reader. Null when it has none. Code is left alone. */
export const chatLinks = (text: string, index: Index, folder: Folder): string | null => {
  let found = false
  const to = (shown: string, rel: string): string => {
    found = true
    return `[${shown}](${address(folder, rel)})`
  }
  const swap = (s: string): string =>
    s
      .replace(MD, (whole, bang: string, shown: string, href: string) => {
        if (bang || /^[a-z][a-z0-9+.-]*:\/\//i.test(href)) return whole
        const rel = byPath(index, href, folder)
        return rel ? to(shown, rel) : whole
      })
      .replace(WIKI, (whole, target: string, alias?: string) => {
        const rel = byName(index, target)
        return rel ? to((alias ?? target).trim().replace(/([[\]])/g, '\\$1'), rel) : whole
      })
  const out = text.split(CODE).map((p = '') => (p.startsWith('`') ? p : swap(p))).join('')
  return found ? out : null
}
