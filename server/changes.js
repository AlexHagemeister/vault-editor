// Marks what changed on a page since the person last saw it, whether it was open then or not. A change is lit until
// they have really looked at it, then a quiet bar stays beside it until they leave. Pressing the bar shows the old words.
// The reader keeps what was seen (seen.py). live.js calls `mark` when it has drawn the page's new text.
// The lights and bars lie over the page, in a layer of their own, so nothing in the page's text is different for them.
// Uses here, base, pathUrl, el, remark, finder, hiddenBy, buttonOf and reveal from reader.js, article from comments.js, and ask, editing and TOP from editor.js.

// ---- A page as a row of pieces: each paragraph, item, row of a table and so on, with only the words that are its own ----
const PIECE = 'p, h1, h2, h3, h4, h5, h6, li, tr, pre, dt, dd, summary, caption, figcaption, hr, div.formula, .names, .head, .foot'
const isKept = e => e.matches('.path, .back, .was')
/** Puts text that sits straight in the page in an element, so that every piece of the page is one. */
function wrapLoose(root) {
  for (const n of [...root.childNodes]) {
    if (n.nodeType !== 3 || /^\s*\n\s*$/.test(n.data)) continue
    const box = n.ownerDocument.createElement('span')
    n.replaceWith(box)
    box.append(n)
  }
}
/** A short name for a text, the same for the same text. */
function nameOf(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (b >>> 0).toString(36) + (a >>> 0).toString(36)
}
const SHOWS = ['align', 'colspan', 'rowspan', 'start', 'value', 'type', 'width', 'height', 'color', 'dir', 'data-kind', 'data-align', 'data-columns']
// A link's title is made by the reader. A column's place is said once, by its heading.
const ALSO = { a: [], th: ['title', 'style'], code: ['title', 'class'] }
const tagOf = e => e.localName + [...SHOWS, ...(ALSO[e.localName] ?? ['title'])].map(a => (e.hasAttribute(a) ? ` ${a}=${e.getAttribute(a)}` : '')).join('')
/** The pieces of a page: { el, look, text, tag, links }. `look` stands for how it is drawn, `links` has what its links and pictures lead to.
 * `raw` is the text before its white space is made plain, and `parts` has the text nodes it is from. */
function piecesOf(root) {
  wrapLoose(root)
  const all = []
  const visit = (node, piece, path, isWhole) => {
    if (node.nodeType === 3) {
      const shown = piece.isCode ? node.data : node.data.replace(/\s+/g, ' ').trim()
      if (shown && !piece.isMade) piece.look.push(shown)
      return void piece.parts.push([piece.isCode ? node.data : node.data.replace(/\s/g, ' '), node, piece.isMade])
    }
    if (node.nodeType !== 1 || node.matches('.was, .footnote-back')) return
    if (node.matches('.footnote-ref')) return void piece.look.push(`<^${node.getAttribute('data-to')}>`)  // its number depends on the ones before it
    const tag = tagOf(node), name = node.localName, say = text => piece.parts.push([text])
    // An item is the same with an empty line around it.
    const isItem = name === 'p' && node.parentElement.localName === 'li' && !node.previousElementSibling
    if (!piece || (!isWhole && !isItem && node.matches(PIECE))) {
      piece = { el: node, look: [path + tag], parts: [], links: [], tag: name, isCode: name === 'pre' }
      all.push(piece)
      isWhole = node.matches('tr, pre')
    } else if (!isItem) piece.look.push(`<${tag}>`)
    if (node.matches('td, th') && node.previousElementSibling) say(' | ')
    if (name === 'br') say('\n')
    if (name === 'input') say(node.hasAttribute('checked') ? '[x] ' : '[ ] ')
    // As it is written, so that a page that comes, goes or moves is no change to the ones that link to it.
    if (name === 'a') piece.links.push(node.getAttribute('data-to') ?? node.getAttribute('href') ?? node.title)
    if (name === 'img') {
      piece.links.push((node.getAttribute('src') ?? '').replace(base + '/', ''))
      say(`[picture${node.alt && ': ' + node.alt}]`)
    }
    // A link may say what a figure or a page is called. That can change without a change here.
    const isMade = node.hasAttribute('data-made')
    if (isMade) { piece.look.push(node.getAttribute('data-made')); piece.isMade = true }
    for (const x of node.childNodes) visit(x, piece, path + tag + '>', isWhole)
    if (isMade) piece.isMade = false
    if (node !== piece.el && !isItem) piece.look.push('</>')
  }
  for (const e of root.children) if (!isKept(e)) visit(e, null, '', false)
  // One with nothing of its own is only around others.
  return all.map(({ el, look, parts, links, tag, isCode }) => {
    const plain = s => (isCode ? s : s.replace(/ +/g, ' ').replace(/ ?\n ?/g, '\n').trim())
    const raw = parts.map(([s]) => s).join('').trimEnd(), text = plain(raw), own = plain(parts.filter(x => !x[2]).map(([s]) => s).join('').trimEnd())
    return { el, look: nameOf([...look, own].join('\0')), text, tag, links: links.join('\n'), raw, parts }
  }).filter(p => p.text || p.links || p.tag === 'hr')
}
const keyOfPiece = p => p.look + '\n' + p.links
const add = (lists, key, x) => (lists.has(key) ? lists.get(key).push(x) : lists.set(key, [x]))

// ---- What is different between two rows ----
/** The pairs that stay between a[i..i2) and b[j..j2): the longest such row for a small part, or else the ones that are there once. */
function staying(a, b, i, i2, j, j2) {
  const n = i2 - i, m = j2 - j, pairs = []
  if (n * m <= 40_000) {
    const best = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
    for (let x = n - 1; x >= 0; x--) for (let y = m - 1; y >= 0; y--) best[x][y] = a[i + x] === b[j + y] ? best[x + 1][y + 1] + 1 : Math.max(best[x + 1][y], best[x][y + 1])
    for (let x = 0, y = 0; x < n && y < m;) {
      if (a[i + x] === b[j + y]) pairs.push([i + x++, j + y++])
      else if (best[x + 1][y] >= best[x][y + 1]) x++
      else y++
    }
    return pairs
  }
  const once = (list, from, to) => {
    const at = new Map()
    for (let k = from; k < to; k++) at.set(list[k], at.has(list[k]) ? -1 : k)
    return at
  }
  const inA = once(a, i, i2), inB = once(b, j, j2), ends = []  // `ends` has the best pair for each length of row so far
  for (const [key, x] of inA) {
    const y = inB.get(key) ?? -1
    if (x < 0 || y < 0) continue
    let low = 0, high = ends.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (ends[mid].y < y) low = mid + 1
      else high = mid
    }
    ends[low] = { x, y, before: ends[low - 1] }
  }
  for (let e = ends.at(-1); e; e = e.before) pairs.push([e.x, e.y])
  return pairs.reverse()
}
/** Where two rows of texts differ: [from, to, from, to] in each. */
function differences(a, b) {
  const out = [], todo = [[0, a.length, 0, b.length]]
  while (todo.length) {
    let [i, i2, j, j2] = todo.pop()
    while (i < i2 && j < j2 && a[i] === b[j]) { i++; j++ }
    while (i < i2 && j < j2 && a[i2 - 1] === b[j2 - 1]) { i2--; j2-- }
    if (i === i2 && j === j2) continue
    const pairs = i === i2 || j === j2 ? [] : staying(a, b, i, i2, j, j2)
    if (!pairs.length) { out.push([i, i2, j, j2]); continue }
    const parts = []
    for (const [x, y] of [...pairs, [i2, j2]]) { parts.push([i, x, j, y]); i = x + 1; j = y + 1 }
    todo.push(...parts.reverse())
  }
  return out
}
const wordsIn = p => (p.words ??= new Set(p.text.toLowerCase().match(/[\p{L}\p{N}]+/gu)))
/** Says which old piece each new one was: the row of pairs, in order, that has the most words in common. */
function pairUp(old, fresh) {
  const n = old.length, m = fresh.length
  const pair = (o, f) => { f.was = o; o.to = f }
  if (n * m > 4000) return n === m && old.forEach((o, i) => pair(o, fresh[i]))
  const like = (o, f) => {
    const a = wordsIn(o), b = wordsIn(f)
    let both = 0
    for (const w of a) both += b.has(w)
    return (a.size + b.size ? 2 * both / (a.size + b.size) : 0) + (o.tag === f.tag ? 0.2 : -0.3)
  }
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), likes = old.map(o => fresh.map(f => like(o, f)))
  for (let x = n - 1; x >= 0; x--) for (let y = m - 1; y >= 0; y--) best[x][y] = Math.max(best[x + 1][y], best[x][y + 1], likes[x][y] > 0 ? likes[x][y] + best[x + 1][y + 1] : 0)
  for (let x = 0, y = 0; x < n && y < m;) {
    if (likes[x][y] > 0 && best[x][y] === likes[x][y] + best[x + 1][y + 1]) pair(old[x++], fresh[y++])
    else if (best[x][y] === best[x + 1][y]) x++
    else y++
  }
}
/** Two versions of a page as one row: the pieces of the new one, and among them the old ones (`isOld`) that aren't in it. A piece that
 * `stays` is in both. Others have the piece they `was`, or `from` when it only moved, and an old one has the piece it went `to`. */
function compare(old, fresh) {
  const a = old.map(({ look, text, tag, links }) => ({ look, text, tag, links, isOld: true }))
  const parts = differences(a.map(keyOfPiece), fresh.map(keyOfPiece)), gone = new Map()
  for (const [i, i2] of parts) for (const o of a.slice(i, i2)) add(gone, keyOfPiece(o), o)
  for (const [, , j, j2] of parts) for (const f of fresh.slice(j, j2)) {
    const o = gone.get(keyOfPiece(f))?.shift()
    if (o) { f.from = o; o.to = f }
  }
  const out = []
  let at = 0
  const stay = to => { for (; at < to; at++) out.push(Object.assign(fresh[at], { stays: true })) }
  for (const [i, i2, j, j2] of parts) {
    stay(j)
    const was = a.slice(i, i2), now = fresh.slice(j, j2)
    pairUp(was.filter(o => !o.to), now.filter(f => !f.from))
    // An old piece stands before the one it became, or where it was.
    let k = 0
    for (const f of now) {
      if (f.was) while (k < was.length && was[k] !== f.was) out.push(was[k++])
      out.push(f)
    }
    out.push(...was.slice(k))
    at = j2
  }
  stay(fresh.length)
  return out
}
/**
 * What was seen, from when pages were drawn another way (FORMAT). A piece with the same words and links as one that is here now
 * is taken for it, in order: boxes with the same title may be drawn differently. */
function asDrawnNow(old, pieces) {
  const looks = new Map(), key = p => `${p.tag}\n${p.text}\n${p.links}`
  for (const p of pieces) looks.set(key(p), [...looks.get(key(p)) ?? [], p.look])
  return old.map(p => {
    const some = looks.get(key(p)) ?? [p.look]
    return { ...p, look: some.length > 1 ? some.shift() : some[0] }
  })
}
const isSettled = p => p.stays || p.seen
/** The page as the person has seen it: the new pieces they saw, and the old ones where they didn't yet. */
const asSeen = row => row.filter(p => (p.isOld ? !isSettled(p.to ?? p) : isSettled(p)))
/** What was seen, with a save of the person's own put in: the page went from `before` to `after`. */
function withSave(old, before, after) {
  const gone = new Set(), come = new Set()
  for (const [i, i2, j, j2] of differences(before.map(keyOfPiece), after.map(keyOfPiece))) {
    before.slice(i, i2).forEach(p => gone.add(keyOfPiece(p)))
    after.slice(j, j2).forEach(p => come.add(keyOfPiece(p)))
  }
  const row = compare(old, after)
  // Only if all of it was theirs: a piece that Claude had changed before they did is still news.
  for (const p of row) {
    const o = p.was ?? p.from
    p.seen = p.isOld ? gone.has(keyOfPiece(p)) : come.has(keyOfPiece(p)) && (!o || gone.has(keyOfPiece(o)))
  }
  return asSeen(row)
}

/** What is different between the words of a piece and of the one it was: where the words that are `gone` are in the old text, and where
 * the changes are in the new one's `raw`, each as { from, to, isNew }. Where words are only gone, that is the word after them. */
function wordChanges(o, f) {
  const wordsOf = s => [...s.matchAll(f.tag === 'pre' ? /\n|[^\S\n]+|\S+/g : /\S+/g)], a = wordsOf(o.text), b = wordsOf(f.raw), end = m => m.index + m[0].length
  const gone = [], places = []
  for (const [i, i2, j, j2] of differences(a.map(String), b.map(String))) {
    if (i2 > i) gone.push([a[i].index, end(a[i2 - 1])])
    const near = b[Math.min(j, b.length - 1)], last = j2 > j ? b[j2 - 1] : near
    if (near) places.push({ from: near.index, to: end(last), isNew: j2 > j })
  }
  return { gone, places }
}

// The number of the way pages are drawn and taken apart. CLAUDE.md says when to raise it.
const FORMAT = 1

// ---- The marks: { kind, news, olds, button, open }, with the pieces that are new and the old ones that aren't there now ----
let marks = [], row = [], savedAs = '', isKnown = false
let begin = null  // the page as the person knew it when this visit began. What they saw since keeps a bar, with what it said then
const layer = el('div', { id: 'marks', role: 'region', ariaLabel: 'What changed' })
const said = el('div', { className: 'said', role: 'status' })
article.before(layer)
const piecesIn = m => (m.news.length ? m.news : m.olds)
const isLit = m => piecesIn(m).some(p => !p.seen)
const isTold = m => piecesIn(m).every(p => p.seen || p.told)

/** The changes that weren't seen yet, in a row from `compare`, and with them the ones that were since the visit began. */
function withVisit(row, visit) {
  const known = new Map(), out = []
  for (const p of row) if (p.isOld) add(known, keyOfPiece(p), p)
  let at = 0
  const upTo = isEnd => {  // the old pieces that stand here
    for (; at < row.length && row[at].isOld; at++) out.push(row[at])
    return isEnd || row[at++]
  }
  for (const p of visit) {
    if (p.isOld) { if (!p.to && !known.get(keyOfPiece(p))?.shift()) out.push(Object.assign(p, { seen: true })); continue }
    const f = upTo()
    if (f.stays && !p.stays) Object.assign(f, { stays: false, seen: true, was: p.was, from: p.from })
    out.push(f)
  }
  upTo(true)
  return out
}
/** Draws the marks for the page as it is now. `got` is what the reader knows was seen. */
function mark(got) {
  hereUntil = 0  // what they did before these came up says nothing about whether they saw them
  const told = new Set(), openOnes = new Set(), key = m => piecesIn(m).map(keyOfPiece).join()
  for (const m of marks) {
    if (m.open) openOnes.add(key(m))
    for (const p of piecesIn(m)) if (p.told) told.add(keyOfPiece(p))
  }
  const active = marks.find(m => m.button === document.activeElement), wasOn = active && key(active)
  const now = piecesOf(article), isFirst = !row.length && !got?.units
  let old = got?.units?.map(([look, text, tag, links]) => ({ look, text, tag, links })) ?? (isFirst ? now : asSeen(row))
  const saves = (got?.saves ?? []).map(save => save.map(html => piecesOf(new DOMParser().parseFromString(`<main>${html}</main>`, 'text/html').querySelector('main'))))
  const isOtherFormat = !!got?.units && got.format !== FORMAT
  if (isOtherFormat) old = asDrawnNow(old, [now, ...saves.flat()].flat())
  if (!begin || !isKnown) begin = old
  for (const [before, after] of saves) {
    old = withSave(old, before, after)
    begin = withSave(begin, before, after)
  }
  const visit = compare(begin, now.map(p => ({ ...p })))  // copies, since `compare` writes on them
  row = withVisit(compare(old, now), visit)
  if (got) {
    savedAs = got.saved
    isKnown = true
    if (isFirst || !got.units || got.saves.length || isOtherFormat) keepSoon()
  }

  marks = []
  let last = null, before = null
  for (const p of row) {
    if (p.isOld) {
      if (p.to) continue
      if (last?.kind === 'gone') last.olds.push(p)
      else marks.push(last = { kind: 'gone', news: [], olds: [p], before })
      continue
    }
    if (last?.kind === 'gone') last.after = p
    before = p
    if (p.stays) { last = null; continue }
    if (told.has(keyOfPiece(p))) p.told = true
    const kind = p.was ? 'changed' : p.from ? 'moved' : 'new'
    if (kind !== 'changed' && last?.kind === kind) last.news.push(p)
    else marks.push(last = { kind, news: [p], olds: p.was ? [p.was] : [] })
  }
  layer.replaceChildren(said, ...marks.map(draw))
  for (const m of marks) if (openOnes.has(key(m))) toggle(m, false)
  nameProperties()
  drawAdded()
  if (active) marks.find(m => key(m) === wasOn)?.button.focus({ preventScroll: true })
  putMarks()
}

const isProperty = p => !!p?.el.closest('.props')
/** Whether what a mark is about, or one piece of it, is in the box with the page's properties. */
const isInProperties = (m, p) => (p.isOld ? m.olds.every(o => o.tag === 'tr') && (isProperty(m.before) || isProperty(m.after)) : isProperty(p))
/** Whether the button for changes elsewhere on the page leads to a piece. The properties change all the time, and are at the top. */
const isNews = (m, p) => !p.seen && !p.told && !isInProperties(m, p)
/** Names the properties that changed on the line of their box, so that nobody has to open it to know. */
function nameProperties() {
  article.querySelectorAll('.which').forEach(e => e.remove())
  const names = new Set()
  for (const m of marks) for (const p of piecesIn(m).filter(p => isInProperties(m, p))) {
    if (p.tag === 'tr') names.add(p.text.split(' | ')[0])
    else names.add('changed')  // one long text, as it is written
  }
  if (names.size) article.querySelector('.props').closest('details').querySelector('summary').append(el('span', { className: 'was which', textContent: ` \u00b7 ${[...names].join(', ')}` }))
}

const SAYS = { changed: 'Changed', new: 'New', moved: 'Moved here', gone: 'Taken out here' }
const DOES = { changed: 'Show what it said before', new: 'This is new', moved: 'This was somewhere else on the page', gone: 'Show what was taken out' }
function draw(m) {
  m.button = el('button', { className: m.kind, ariaExpanded: 'false', onclick: () => toggle(m) })
  const words = piecesIn(m)[0].text
  m.button.title = DOES[m.kind]
  m.button.ariaLabel = `${SAYS[m.kind]}: \u201c${words.length > 60 ? words.slice(0, 60) + '\u2026' : words}\u201d. ${DOES[m.kind]}`
  return m.button
}
/** The old words of a mark, always as text. */
function oldWords(m) {
  if (m.kind === 'new') return ['This is new.']
  if (m.kind === 'moved') return ['This was somewhere else on the page.']
  if (m.kind !== 'changed') return m.olds.map(o => el('div', { className: o.tag === 'pre' ? 'code' : '', textContent: o.text || (o.tag === 'hr' ? 'A line across the page' : '') }))
  const [o] = m.olds, [f] = m.news, links = o.links.split('\n').filter(x => x && !f.links.split('\n').includes(x))
  const lost = links.length ? [el('div', { className: 'path', textContent: `It led to or showed: ${links.join(', ')}` })] : []
  if (o.text === f.text) return ['The words are the same. ', links.length ? 'A link or a picture changed.' : 'How they look changed.', ...lost]
  // The words that are gone stand out here, and the ones that came, in the page.
  const out = []
  let at = 0
  for (const [from, to] of changesIn(f).gone) {
    out.push(o.text.slice(at, from), el('mark', { textContent: o.text.slice(from, to) }))
    at = to
  }
  return [el('div', { className: o.tag === 'pre' ? 'code' : '' }, ...out, o.text.slice(at)), ...lost]
}
const changesIn = f => (f.changes ??= wordChanges(f.was, f))
/** Where a part of a piece's `raw` is on the page, or null. */
function rangeOfPart(p, from, to) {
  let at = 0, range = null
  for (const [s, node] of p.parts) {
    const a = Math.max(from - at, 0), b = Math.min(to - at, s.length)
    if (node && a < b) {
      if (!range) { range = new Range(); range.setStart(node, a) }
      range.setEnd(node, b)
    }
    at += s.length
  }
  return range
}
const rangesOf = f => (f.ranges ??= changesIn(f).places.map(({ from, to, isNew }) => ({ isNew, range: rangeOfPart(f, from, to) })).filter(x => x.range))
function drawAdded() {
  const some = marks.filter(m => m.open && m.kind === 'changed').flatMap(m => rangesOf(m.news[0])).filter(x => x.isNew)
  CSS.highlights?.set('added', new Highlight(...some.map(x => x.range)))
}
/** Shows a mark's old words in place, or hides them. */
function toggle(m, isAsked = true) {
  if (m.open) {
    m.open.remove()
    m.open = null
  } else {
    const p = m.news.at(-1) ?? m.before ?? m.after
    let e = p?.el
    if (isAsked && e && closedAround(e)) reveal(e)
    const box = el('div', { className: 'was', tabIndex: -1 }, el('span', { className: 'path', textContent: m.kind === 'gone' ? 'Taken out' : m.olds.length ? 'Before' : 'What changed' }), ...oldWords(m))
    m.open = box
    if (!e) article.append(box)
    else {
      // What was taken out goes next to its own kind: a row beside a row, not after the table.
      const isBefore = m.kind === 'gone' && (!m.before || (m.after && m.before.tag !== m.olds[0].tag && m.after.tag === m.olds[0].tag))
      if (isBefore) e = m.after.el
      const inside = [...e.children].find(x => x.matches('ul, ol, table, pre, blockquote, div, details, figure') || x.querySelector(PIECE))
      if (e.localName === 'summary') e = e.parentElement
      if (e.localName === 'tr') {
        m.open = el('tr', { className: 'was' }, el('td', { colSpan: 99 }, box))
        box.className = ''
      }
      if (/^(li|dd|dt|figcaption|caption)$/.test(e.localName)) {
        if (isBefore) e.prepend(m.open)
        else if (inside && m.kind !== 'gone') inside.before(m.open)
        else e.append(m.open)
      } else if (isBefore || e.localName === 'details' || (inside && e.localName !== 'tr')) e.before(m.open)
      else e.after(m.open)
    }
    const added = isAsked && m.kind === 'changed' ? changesIn(p).places.filter(x => x.isNew).map(x => p.raw.slice(x.from, x.to)) : []
    if (isAsked) said.textContent = [...[...box.childNodes].map(n => n.textContent), ...(added.length ? ['Now there:', ...added] : [])].join(' ')
  }
  m.button.ariaExpanded = String(!!m.open)
  drawAdded()
  putMarks()
  if (isAsked) m.open?.scrollIntoView({ block: 'nearest' })  // below something long it would be out of sight
}

// ---- Where they are ----
const closedAround = e => hiddenBy(e.matches('details, .tab') ? e.parentElement : e)
/** Where a piece is in the window, without the ones inside it. In a closed box or tab, that is where the box or the tab's name is. */
function boxOf(p) {
  const closed = closedAround(p.el)
  if (closed) return (closed.matches('.tab') && buttonOf(closed) || closed).getBoundingClientRect()
  const inner = p.el.localName === 'li' && [...p.el.children].find(x => x.matches('ul, ol, .was'))
  if (!inner) return p.el.getBoundingClientRect()
  const r = new Range()
  r.setStart(p.el, 0)
  r.setEndBefore(inner)
  const { left, right } = p.el.getBoundingClientRect(), { top, bottom } = r.getBoundingClientRect()
  return { left, right, top, bottom, width: right - left, height: bottom - top }
}
/** Puts the lights and the bars where their pieces are now. */
function putMarks() {
  layer.hidden = !marks.length
  if (editing || !marks.length) return drawNews()
  // Read once, before anything is written, or the browser works the whole page out again for each mark.
  const [x0, y0] = [scrollX, scrollY]
  const { left: edge, right: end } = article.getBoundingClientRect(), pad = parseFloat(getComputedStyle(article).paddingLeft), left = edge + pad + x0, taken = new Set(), litAt = new Set()
  // A box or a tab that was opened: now what is in it can be seen.
  for (const m of marks) for (const p of piecesIn(m)) if (p.told && !closedAround(p.el ?? (m.before ?? m.after).el)) Object.assign(p, { told: false, looks: [] })
  const spots = marks.map(m => {
    if (m.kind === 'gone') {
      const e = m.before ?? m.after, r = e && boxOf(e), next = m.before && m.after && boxOf(m.after)
      const y = !r ? article.getBoundingClientRect().top + 40 : !m.before ? r.top : next && next.top > r.bottom ? (r.bottom + next.top) / 2 : r.bottom
      return [m, y - 8, 16, []]
    }
    const inOpen = m.news.filter(p => !closedAround(p.el)), lights = [], spots = m.news.map(p => {
      const r = boxOf(p), at = `${r.left} ${r.top}`
      if (!p.seen && !p.told && !litAt.has(at)) { litAt.add(at); lights.push([p, r]) }  // one light for all in a closed box
      return r
    })
    const all = inOpen.length ? inOpen.map(boxOf) : spots
    const top = Math.min(...all.map(r => r.top)), bottom = Math.max(...all.map(r => r.bottom))
    return [m, top, Math.max(14, bottom - top), lights]
  })
  for (const [m, top, height, lights] of spots) {
    // Of several in one closed box, one is enough.
    const at = `${m.kind === 'gone'} ${Math.round(top)}`
    m.button.hidden = taken.has(at)
    taken.add(at)
    Object.assign(m, { top: top + y0, bottom: top + y0 + height })
    m.button.style.cssText = `left:${left - 20}px;top:${top + y0}px;height:${height}px`
    m.button.classList.toggle('lit', isLit(m) && !isTold(m))
    const isOn = new Set(lights.map(([p]) => p))
    for (const p of m.news) {
      if (!p.light || isOn.has(p)) continue
      const x = p.light  // one that was looked at fades where it is
      p.light = null
      x.classList.add('seen')
      setTimeout(() => x.remove(), 1500)
    }
    for (const [p, r] of lights) {
      const a = Math.max(r.left, edge + pad)  // a wide table goes on out of sight
      if (!p.light) layer.append(p.light = el('div', { className: 'light' }))
      p.light.style.cssText = `left:${a + x0 - 5}px;top:${r.top + y0 - 2}px;width:${Math.max(0, Math.min(r.right, end - pad) - a + 10)}px;height:${r.bottom - r.top + 4}px`
    }
  }
  drawNews()
}
let isPlacing = false
function putMarksSoon() {
  if (isPlacing || !marks.length) return
  isPlacing = true
  requestAnimationFrame(() => { isPlacing = false; putMarks() })
}
new ResizeObserver(putMarksSoon).observe(article)
addEventListener('resize', putMarksSoon)
document.addEventListener('toggle', putMarksSoon, true)
// These may move the page aside, or open a tab.
document.addEventListener('click', putMarksSoon)
document.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.target.closest?.('.names')) putMarksSoon() })
document.addEventListener('scroll', e => { if (e.target !== document) putMarksSoon() }, true)  // a wide table

// ---- Whether the person has seen them ----
// They are here for a while after they do something on the page, and gone at once when the mouse leaves it. A page
// that is only in view beside the chat doesn't count, and neither does a mouse on its way to somewhere else.
const HERE_MS = 5000, LOOKED_MS = 1500, TICK = 250
let hereUntil = 0, wasHere = false, mouse = ''
const isHere = () => { hereUntil = Date.now() + HERE_MS }
document.addEventListener('pointermove', e => {
  const at = `${e.screenX} ${e.screenY}`
  // The browser also says so when the page moves under a mouse at rest.
  if (mouse && at !== mouse) isHere()
  mouse = at
})
for (const what of ['wheel', 'pointerdown', 'touchmove']) document.addEventListener(what, isHere, { passive: true })
document.addEventListener('keydown', e => { if (!/^(Meta|Control|Alt|Shift)$/.test(e.key)) isHere() }, true)
document.documentElement.addEventListener('mouseleave', () => { hereUntil = 0; mouse = '' })
addEventListener('blur', () => { hereUntil = 0 })

const isOn = r => Math.min(r.bottom, innerHeight) - Math.max(r.top, TOP) >= (r.bottom - r.top) / 2
/** What has to have been on screen for a piece to count as seen: the lines with the changed words in them, or else all of it. Of
 * something long, that is where it begins and where it ends. */
function placesOf(m, p) {
  if (m.kind === 'gone') return [m.button.getBoundingClientRect()]
  const words = p.was && !closedAround(p.el) ? rangesOf(p).map(x => x.range.getBoundingClientRect()).filter(r => r.height) : []
  return (words.length ? words : [boxOf(p)]).flatMap(({ top, bottom }) => (bottom - top < 60 ? [{ top, bottom }] : [{ top, bottom: top + 25 }, { top: bottom - 25, bottom }]))
}
/** Where to go for what wasn't seen yet of a mark. From far away the mark itself says well enough on which side it is. */
function nextOf(m, isExact) {
  const far = { top: m.top - scrollY, bottom: m.bottom - scrollY }
  if (!isExact && (far.top >= innerHeight || far.bottom <= TOP)) return far
  const p = piecesIn(m).find(p => isNews(m, p)), left = placesOf(m, p).filter((r, i) => !(p.looks?.[i] >= LOOKED_MS))
  return left.find(isOn) ?? left[0] ?? far
}
function see(pieces) {
  for (const p of pieces) p.seen = true
  keepSoon()
}
setInterval(() => {
  if (document.hidden || editing || finder || Date.now() > hereUntil) {
    // Several short looks don't add up to one.
    if (wasHere) for (const m of marks) for (const p of piecesIn(m)) p.looks = p.looks?.map(ms => (ms < LOOKED_MS ? 0 : ms))
    wasHere = false
    return
  }
  wasHere = true
  let isNew = false, isLooked = false
  for (const m of marks) {
    if (!isLit(m) || m.top - scrollY >= innerHeight || m.bottom - scrollY <= TOP) continue
    const at = (m.before ?? m.after)?.el
    for (const some of m.kind === 'gone' ? [m.olds] : m.news.map(p => [p])) {
      const p = some[0], e = p.el ?? at, closed = e && closedAround(e)
      if (some.every(p => p.seen) || (closed && p.told)) continue
      p.looks ??= []
      const isDone = placesOf(m, p).map((r, i) => {
        const was = p.looks[i] ?? 0
        p.looks[i] = was + (isOn(r) ? TICK : 0)
        if (was < LOOKED_MS && p.looks[i] >= LOOKED_MS) isLooked = true
        return p.looks[i] >= LOOKED_MS
      }).every(Boolean)
      if (!isDone) continue
      isNew = true
      // Behind a closed box or tab they saw that something changed, not what, so that comes back another time. The properties say what.
      if (closed && !isInProperties(m, p)) some.forEach(p => { p.told = true; p.looks = [] })
      else see(some)
    }
  }
  if (isNew) putMarks()
  else if (isLooked) drawNews()  // which may lead to the next place in the same piece
}, TICK)

// ---- Telling the reader ----
let keepTimer, keeping = Promise.resolve()
const keepSoon = () => { clearTimeout(keepTimer); keepTimer = setTimeout(keep, 500) }
let admitted = ''
/** Says, or no longer says, why the marks may not be all there is. */
function admit(text) {
  const note = document.querySelector('#actions .note')
  if (text ? note?.textContent !== text : note?.textContent === admitted) remark(text)
  admitted = text
}
/** Has the reader keep what was seen. What it can't keep is marked again another time. */
function keep() {
  if (!keepTimer) return keeping
  clearTimeout(keepTimer)
  keepTimer = 0
  if (!isKnown) return keeping
  const units = asSeen(row).map(p => [p.look, p.text, p.tag, p.links]), body = JSON.stringify({ units, saved: savedAs, format: FORMAT })
  return (keeping = keeping.then(() => ask('/_seen' + pathUrl(here), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 20_000 })).then(() => {
    if (admitted === NOT_KEPT) admit('')
  }, err => {
    admit(NOT_KEPT)
    if (!err.status || err.status >= 500) keepTimer ||= setTimeout(keep, 5000)
  }))
}
const NOT_KEPT = 'What you saw here can\u2019t be kept, so these changes will be marked again.'
document.addEventListener('visibilitychange', () => { if (document.hidden) keep() })
addEventListener('pagehide', keep)
/** What the reader knows was seen, or null when it doesn't answer. */
const seenBefore = () => keep().then(() => ask('/_seen' + pathUrl(here))).then(got => {
  if (got.isBroken) admit('The record of what you last saw here can\u2019t be read. Changes from before now aren\u2019t marked.')
  else if (admitted !== NOT_KEPT) admit('')
  return got
}, () => { admit('Can\u2019t tell what changed here since you last looked. Trying again.'); return null })
