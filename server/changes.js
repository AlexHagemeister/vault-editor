// Marks what changed on a page since the person last saw it, whether it was open then or not. A change is lit until
// they have really looked at it, then a quiet bar stays beside it until they leave. Pressing the bar shows the old words.
// The reader keeps what was seen (seen.py). live.js calls `mark` when it has drawn the page's new text.
// The lights and bars lie over the page, in a layer of their own, so nothing in the page's text is different for them.
// Uses here, base, pathUrl, el, finder, hiddenBy, buttonOf and reveal from reader.js, article from comments.js, and ask, editing and TOP from editor.js.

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
const tagOf = e => e.localName + SHOWS.map(a => (e.hasAttribute(a) ? ` ${a}=${e.getAttribute(a)}` : '')).join('')
/** The pieces of a page: { el, look, text, tag, links }. `look` stands for how it is drawn, `links` has the addresses in it. */
function piecesOf(root) {
  wrapLoose(root)
  const all = []
  const visit = (node, piece, path, isWhole) => {
    if (node.nodeType === 3) {
      if (!piece.isCode && /^\s*\n\s*$/.test(node.data)) return  // only how the HTML is laid out
      piece.look.push(node.data)
      piece.text.push(piece.isCode ? node.data : node.data.replace(/\s+/g, ' '))
      return
    }
    if (node.nodeType !== 1 || node.matches('.was, .footnote-back')) return
    if (node.matches('.footnote-ref')) return void piece.look.push('<^>')  // its number depends on the ones before it
    const tag = tagOf(node)
    // An item is the same with an empty line around it.
    const isItem = node.localName === 'p' && node.parentElement.localName === 'li' && !node.previousElementSibling
    if (!piece || (!isWhole && !isItem && node.matches(PIECE))) {
      piece = { el: node, look: [path + tag], text: [], links: [], tag: node.localName, isCode: node.localName === 'pre' }
      all.push(piece)
      isWhole = node.matches('tr, pre')
    } else if (!isItem) piece.look.push(`<${tag}>`)
    if (node.matches('td, th') && node.previousElementSibling) piece.text.push(' | ')
    if (node.localName === 'br') piece.text.push('\n')
    if (node.localName === 'input') {
      const isTicked = node.hasAttribute('checked')
      piece.look.push(isTicked)
      piece.text.push(isTicked ? '[x] ' : '[ ] ')
    }
    if (node.localName === 'a') piece.links.push((node.getAttribute('href') ?? '').replace(base + '/', ''))
    if (node.localName === 'img') {
      const src = node.getAttribute('src') ?? ''
      piece.links.push(src.replace(base + '/', ''))
      piece.text.push(`[picture${node.alt && ': ' + node.alt}]`)
    }
    for (const x of node.childNodes) visit(x, piece, path + tag + '>', isWhole)
    if (node !== piece.el && !isItem) piece.look.push('</>')
  }
  for (const e of root.children) if (!isKept(e)) visit(e, null, '', false)
  // One with nothing of its own is only around others.
  const textOf = p => (p.isCode ? p.text.join('') : p.text.join('').replace(/ {2,}/g, ' ')).trim()
  return all.map(p => ({ el: p.el, look: nameOf(p.look.join('\0')), text: textOf(p), tag: p.tag, links: p.links.join('\n') }))
    .filter(p => p.text || p.links || p.tag === 'hr')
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
/** A link that led nowhere may lead somewhere now, or the other way around, without a change to this page. */
const isOnlyFound = (o, f) => {
  const a = o.links.split('\n'), b = f.links.split('\n')
  return o.look === f.look && a.length === b.length && a.every((x, i) => x === b[i] || !x || !b[i])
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
    for (const f of now) if (f.was && isOnlyFound(f.was, f)) f.stays = true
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

// ---- The marks: { kind, news, olds, button, open }, with the pieces that are new and the old ones that aren't there now ----
const MOST_MARKS = 20  // on a page that is more new than old. With more of them there, one line at the top says it.
let marks = [], row = [], old = null, savedAs = '', isKnown = false
const layer = el('div', { id: 'marks', role: 'region', ariaLabel: 'What changed' })
const said = el('div', { className: 'said', role: 'status' })
article.before(layer)
const piecesIn = m => (m.news.length ? m.news : m.olds)
const isLit = m => piecesIn(m).some(p => !p.seen)
const isTold = m => piecesIn(m).every(p => p.seen || p.told)

/** Draws the marks for the page as it is now. `got` is what the reader knows was seen. */
function mark(got) {
  hereUntil = 0  // what they did before these came up says nothing about whether they saw them
  const quiet = new Map(), taken = new Map(), told = new Set(), openOnes = new Set()
  const key = m => piecesIn(m).map(keyOfPiece).join()
  for (const m of marks) {  // what was seen on this visit keeps its bar
    if (m.open) openOnes.add(key(m))
    for (const p of piecesIn(m)) {
      if (p.told) told.add(keyOfPiece(p))
      if (!p.seen || m.kind === 'whole') continue
      if (!p.isOld) quiet.set(keyOfPiece(p), p)
      else add(taken, m.before ? keyOfPiece(m.before) : '', p)
    }
  }
  const active = marks.find(m => m.button === document.activeElement), wasOn = active && key(active)
  const now = piecesOf(article)
  if (got?.units) old = got.units.map(([look, text, tag, links]) => ({ look, text, tag, links }))
  else if (row.length) old = asSeen(row)
  const isFirst = !old
  old ??= now
  for (const save of got?.saves ?? []) old = withSave(old, ...save.map(html => piecesOf(new DOMParser().parseFromString(`<main>${html}</main>`, 'text/html').querySelector('main'))))
  row = compare(old, now).flatMap((p, i, all) => {
    const q = p.stays && quiet.get(keyOfPiece(p))
    if (q) { p.was ??= q.was; p.from = q.from; p.seen = true; p.stays = false }
    const first = !i && taken.get('') || []
    return [...first, p, ...(!p.isOld && taken.get(keyOfPiece(p)) || [])]
  })
  if (got) {
    savedAs = got.saved
    isKnown = true
    if (isFirst || !got.units || got.saves.length) keepSoon()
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
  const lit = marks.filter(isLit)
  if (lit.length > MOST_MARKS && row.filter(p => p.stays).length < now.length / 2) {
    marks = [{ kind: 'whole', news: row.filter(p => !p.isOld && !p.stays), olds: old }]
  }
  layer.replaceChildren(said, ...marks.map(draw))
  for (const m of marks) if (openOnes.has(key(m))) toggle(m, false)
  if (active) marks.find(m => key(m) === wasOn)?.button.focus({ preventScroll: true })
  putMarks()
}

const SAYS = { changed: 'Changed', new: 'New', moved: 'Moved here', gone: 'Taken out here' }
const DOES = { changed: 'Show what it said before', new: 'This is new', moved: 'This was somewhere else on the page', gone: 'Show what was taken out' }
function draw(m) {
  m.button = el('button', { className: m.kind, ariaExpanded: 'false', onclick: () => { see(piecesIn(m)); toggle(m) } })
  if (m.kind === 'whole') {
    m.button.textContent = 'Show what it said before'
    m.strip = el('div', { className: 'was whole' }, 'Most of this page changed since you last saw it. ', m.button)
    article.querySelector(':scope > .path').after(m.strip)
    return ''
  }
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
  const [o] = m.olds, [f] = m.news, links = o.links.split('\n').filter(x => x && !f.links.split('\n').includes(x)).map(x => { try { return decodeURIComponent(x) } catch { return x } })
  const lost = links.length ? [el('div', { className: 'path', textContent: `It led to or showed: ${links.join(', ')}` })] : []
  if (o.text === f.text) return ['The words are the same. ', links.length ? 'A link or a picture changed.' : 'How they look changed.', ...lost]
  // The words that are gone stand out.
  const a = o.text.split(/(?<=\s)|(?=\s)/), b = f.text.split(/(?<=\s)|(?=\s)/), out = []
  let at = 0
  for (const [i, i2] of differences(a, b)) {
    out.push(a.slice(at, i).join(''), ...(i2 > i ? [el('mark', { textContent: a.slice(i, i2).join('') })] : []))
    at = i2
  }
  return [el('div', { className: o.tag === 'pre' ? 'code' : '' }, ...out, a.slice(at).join('')), ...lost]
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
    if (m.kind === 'whole') m.strip.append(box)
    else if (!e) article.append(box)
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
    if (isAsked) said.textContent = [...box.childNodes].map(n => n.textContent).join(' ')
  }
  m.button.ariaExpanded = String(!!m.open)
  if (m.kind === 'whole') m.button.textContent = m.open ? 'Hide what it said before' : 'Show what it said before'
  putMarks()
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
  const { left: edge, right: end } = article.getBoundingClientRect(), pad = parseFloat(getComputedStyle(article).paddingLeft), left = edge + pad + x0, taken = new Set()
  // A box or a tab that was opened: now what is in it can be seen.
  for (const m of marks) for (const p of piecesIn(m)) if (p.told && !closedAround(p.el ?? (m.before ?? m.after).el)) p.told = false
  const spots = marks.filter(m => m.kind !== 'whole').map(m => {
    if (m.kind === 'gone') {
      const e = m.before ?? m.after, r = e && boxOf(e), next = m.before && m.after && boxOf(m.after)
      const y = !r ? article.getBoundingClientRect().top + 40 : !m.before ? r.top : next && next.top > r.bottom ? (r.bottom + next.top) / 2 : r.bottom
      return [m, y - 8, 16, []]
    }
    const inOpen = m.news.filter(p => !closedAround(p.el)), lights = new Map(), spots = m.news.map(p => {
      const r = boxOf(p), at = `${r.left} ${r.top}`
      if (!p.seen && !p.told && !lights.has(at)) lights.set(at, [p, r])
      return r
    })
    const all = inOpen.length ? inOpen.map(boxOf) : spots
    const top = Math.min(...all.map(r => r.top)), bottom = Math.max(...all.map(r => r.bottom))
    return [m, top, Math.max(14, bottom - top), [...lights.values()]]
  })
  for (const [m, top, height, lights] of spots) {
    // Of several in one closed box, one is enough.
    const at = `${m.kind === 'gone'} ${Math.round(top)}`
    m.button.hidden = taken.has(at)
    taken.add(at)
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
for (const what of ['click', 'keydown']) document.addEventListener(what, putMarksSoon)  // which may move the page aside, or open a tab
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

function see(pieces) {
  for (const p of pieces) p.seen = true
  keepSoon()
}
setInterval(() => {
  if (document.hidden || editing || finder || Date.now() > hereUntil) {
    // Several short looks don't add up to one.
    if (wasHere) for (const m of marks) for (const p of piecesIn(m)) p.looked = 0
    wasHere = false
    return
  }
  wasHere = true
  let isNew = false
  for (const m of marks) {
    if (!isLit(m)) continue
    const isOne = m.kind === 'gone' || m.kind === 'whole', at = (m.before ?? m.after)?.el
    for (const some of isOne ? [piecesIn(m)] : m.news.map(p => [p])) {
      const p = some[0], closed = m.kind === 'whole' ? null : isOne ? at && closedAround(at) : closedAround(p.el)
      if (some.every(p => p.seen) || (closed && p.told)) continue
      const r = isOne ? (m.strip ?? m.button).getBoundingClientRect() : boxOf(p)
      const shown = Math.min(r.bottom, innerHeight) - Math.max(r.top, TOP)
      if (shown <= 0 || shown < Math.min(r.bottom - r.top, innerHeight / 2) / 2) continue
      p.looked = (p.looked ?? 0) + TICK
      if (p.looked < LOOKED_MS) continue
      isNew = true
      // Behind a closed box or tab they saw that something changed, not what, so that comes back another time.
      // Only with the properties, which change all the time, it is enough.
      if (closed && !p.el?.closest('.props')) { some.forEach(p => { p.told = true }); p.looked = 0 }
      else see(some)
    }
  }
  if (isNew) putMarks()
}, TICK)

// ---- Telling the reader ----
let keepTimer, keeping = Promise.resolve()
const keepSoon = () => { clearTimeout(keepTimer); keepTimer = setTimeout(keep, 500) }
/** Has the reader keep what was seen. What it can't keep is marked again another time. */
function keep() {
  if (!keepTimer) return keeping
  clearTimeout(keepTimer)
  keepTimer = 0
  if (!isKnown) return keeping
  const units = asSeen(row).map(p => [p.look, p.text, p.tag, p.links]), body = JSON.stringify({ units, saved: savedAs })
  return (keeping = keeping.then(() => ask('/_seen' + pathUrl(here), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 20_000 })).catch(() => {}))
}
document.addEventListener('visibilitychange', () => { if (document.hidden) keep() })
addEventListener('pagehide', keep)
const seenBefore = () => keep().then(() => ask('/_seen' + pathUrl(here))).catch(() => null)
