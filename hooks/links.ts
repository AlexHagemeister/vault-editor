// Pure text work: find the links in a chat message that may name a markdown page.
// Which page each one names is the reader's to say (Folder.from_chat in ../server/vault.py).

/** A link: how it is asked for (`w` for a [[wikilink]], `p` for a path, then the target), its words, and itself. */
export type Link = { ask: string; shown: string; whole: string }

// Code, in fences and in backticks. It comes first where it starts first, so links inside it are left alone.
const FENCE = String.raw`^[ \t>]*(?:(?:[-*+]|\d+[.)])[ \t]+)?(${'`'}{3,}(?![^\n]*${'`'})|~{3,})[^\n]*(?:\n[\s\S]*?(?:^[ \t>]*\1[${'`'}~]*[ \t]*$|$(?![\s\S]))|$(?![\s\S]))`
const CODE = String.raw`(${'`'}+)(?!${'`'})(?:(?!\n\s*\n)[\s\S])*?[^${'`'}]\2(?!${'`'})`
const WIKI = String.raw`!?\[\[([^[\]|\\\n]+)(?:\\?\|([^\]\n]*))?\]\]`
// The words may hold code. The address may be in <>, hold spaces or a pair of brackets, and have a "title" after it.
const WORDS = String.raw`(?:${'`'}[^${'`'}\n]*${'`'}|\\.|[^[\]${'`'}\\])*`
const PART = String.raw`(?:[^()\s"<>]|\([^()\s]*\))+`
const PATH = String.raw`(!?)\[(${WORDS})\]\((?:<([^<>\n]*)>|(${PART}(?: ${PART})*))(?:[ \t]+"[^"\n]*")?\)`
const ANY = new RegExp([FENCE, CODE, WIKI, PATH].join('|'), 'gm')

/** The message cut into its links and the text between them. */
export function cut(text: string): (string | Link)[] {
  const out: (string | Link)[] = []
  let end = 0
  for (const m of text.matchAll(ANY)) {
    const [whole, , , wiki, alias, bang, words, inAngles, plain] = m
    const path = inAngles ?? plain
    let link: Link | null = null
    if (wiki !== undefined) link = { ask: `w${wiki.trim()}`, shown: (alias?.trim() || wiki.trim()).replace(/([[\]])/g, '\\$1'), whole }
    else if (path !== undefined && !bang && /\.(md|markdown)(?=$|[#:])/i.test(path) && !/^[a-z][a-z0-9+.-]*:\/\//i.test(path)) link = { ask: `p${path}`, shown: words!, whole }
    if (!link) continue
    out.push(text.slice(end, m.index), link)
    end = m.index + whole.length
  }
  out.push(text.slice(end))
  return out
}

/** The message with each link that names a page pointed at the reader. Null when none does. */
export function pointed(parts: (string | Link)[], address: (ask: string) => string | null): string | null {
  let found = false
  const text = parts.map(p => {
    const to = typeof p === 'string' ? null : address(p.ask)
    if (typeof p === 'string') return p
    if (to === null) return p.whole
    found = true
    return `[${p.shown}](${to})`
  }).join('')
  return found ? text : null
}
