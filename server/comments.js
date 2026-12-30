// Comments: select text on a page and say what's off. The reader keeps them, so that
// Claude can read them when the person says so in chat, and answer each one here.
// Uses el, get, saved, base, urlOf, hiddenBy, reveal, here, finder, outline and card from reader.js, and ask and editing from editor.js.
let list = [], listAt = '', undo = null, trouble = '', notMoved = ''
const comments = () => list
const isOpenOne = c => c.answer === undefined
function show(got) {
  trouble = notMoved
  list = got.comments
  listAt = got.version
  drawTray()
  drawMarks()
}
/** False when they couldn't be read. */
async function loadComments() {
  try {
    show(await ask('/_comments'))
    return true
  } catch (err) {
    trouble = `Your comments can\u2019t be shown. ${err.message}`
    drawTray()
  }
}
/** Sends a change (`put`, `remove`) to the reader. `removed` is what it took away, for Undo, which is a function. */
async function change(what, removed = null) {
  const got = await ask('/_comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(what) })
  undo = removed && (() => putBack(removed))
  show(got)
}
const mayKeep = (got, some) => {
  if (!got.turns && some.some(c => c.turns?.length)) throw new Error('An older Vault Editor is running, which can\u2019t keep replies. Start a new Claude Code session, then try again.')
}
async function putBack(some) {
  mayKeep(await ask('/_comments'), some)
  await change({ put: some })
}

// ---- The page's text, without footnote numbers, and where each piece sits ----
const article = document.querySelector('main')
const skip = '.footnote-ref, .footnote-back, .back, .path, .was, .embed, button, details:not(.callout)'
/** The text of the page, or of a page embedded in it, without the ones embedded in that. */
function textMap(root = article) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, n => {
    const out = n.parentElement.closest(skip)
    return out && out !== root && root.contains(out) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  })
  const nodes = []
  let text = ''
  while (walk.nextNode()) {
    nodes.push([text.length, walk.currentNode])
    text += walk.currentNode.data
  }
  return { nodes, text, root }
}
// Spots are compared without the spaces and line ends, which differ between a page as it opened and one drawn again.
const EDGE = '\0'  // the start and the end of the page, as something to go by. Where an embedded part ends says nothing.
const bare = s => s.replace(/\s+/g, '')
/** The page's text like that, and where in the text each letter was. */
function bareMap(map) {
  if (map.bare) return map.bare
  const edge = map.root === article ? EDGE : '', from = edge ? [-1] : []
  for (const m of map.text.matchAll(/\S+/g)) for (let i = 0; i < m[0].length; i++) from.push(m.index + i)
  return map.bare = { text: edge + bare(map.text) + edge, from }
}
const count = (text, s) => { let n = 0; for (let i = text.indexOf(s); i >= 0 && n < 2; i = text.indexOf(s, i + 1)) n++; return n }  // 2 is many
/** The text on each side of some words, and how many of its letters it takes to tell them from the same words elsewhere: none when there are no others. */
function aroundOf(map, at, raw) {
  const { text, from: places } = bareMap(map), from = places.findIndex(p => p >= at), to = from + bare(raw).length
  const isAlone = count(text, text.slice(from, to)) < 2
  const least = part => {
    let few = 0, many = 2000
    while (few < many) { const n = (few + many) >> 1; count(text, part(n)) > 1 ? few = n + 1 : many = n }
    return few
  }
  const back = n => text.slice(Math.max(0, from - n), to), on = n => text.slice(from, to + n)
  // An embedded part isn't all of its page, so there all that is known counts.
  const need = isAlone ? [0, 0] : map.root === article ? [least(back), least(on)] : [40, 40]
  return { around: [text.slice(Math.max(0, from - Math.max(40, need[0])), from), text.slice(to, to + Math.max(40, need[1]))], need }
}
/** The same for a comment from before that was kept. It has `near`, 40 characters each way, if its words were on the page twice. */
function sidesOf(c) {
  const n = Math.min(40, c.at)
  if (c.around || !c.near.startsWith(c.raw, n)) return c.around ?? ['', '']
  const after = c.near.slice(n + c.raw.length)
  return [(c.at < 40 ? EDGE : '') + bare(c.near.slice(0, n)), bare(after) + (after.length < 40 ? EDGE : '')]
}
/**
 * Where a comment's words are now, or what stands in their place (`isChanged`). Without a `range` they are gone, or it
 * isn't sure where they are (`isUnsure`). A mark on other words is worse than none, so what is around them has to agree.
 * It can still be wrong when they went together with what was around them, and the same words are new elsewhere.
 * tests/marks.mjs has the cases. Add one before changing this.
 */
function spotOf(c, map) {
  const { text, from: places } = bareMap(map), raw = bare(c.raw), [before, after] = sidesOf(c), need = c.need ?? (c.near ? [12, 12] : [0, 0])
  if (!raw) return {}
  const point = (at, end) => {
    const i = map.nodes.findLastIndex(([start]) => (end ? start < at : start <= at))
    return [map.nodes[i][1], at - map.nodes[i][0]]
  }
  const range = (from, to) => {
    const r = new Range()
    r.setStart(...point(places[from], false))
    r.setEnd(...point(places[to - 1] + 1, true))
    return r
  }
  const all = []
  for (let i = text.indexOf(raw); i >= 0; i = text.indexOf(raw, i + 1)) all.push(i)
  const isAll = before.startsWith(EDGE) && after.endsWith(EDGE)
  /** On how many sides what is around the words at `i` is what was around them. */
  const sidesThatFit = i => {
    let l = 0, r = 0
    while (l < before.length && before.at(-1 - l) === text[i - 1 - l]) l++
    while (r < after.length && after[r] === text[i + raw.length + r]) r++
    // What is beyond the end of an embedded part isn't known, here or then.
    const isL = l === before.length || i - 1 - l < 0, isR = r === after.length || i + raw.length + r >= text.length
    if (l + r < 8 && !isAll) return 0
    return (isL || l >= Math.max(8, need[0])) && (isR || r >= Math.max(8, need[1])) ? 2 : (isL && l > 7) || (isR && r > 7) ? 1 : 0
  }
  const isUnder = i => headingBefore(point(places[i], false)[0], map.root) === c.section
  let found = all.filter(i => sidesThatFit(i) === 2)
  if (!found.length) {
    // What stands between the two sides now. This comes before other copies of the words, which may only mention the old ones.
    const side = part => [part(12), part(2000)].find(s => s === EDGE || ((s.length > 7 || s.includes(EDGE)) && count(text, s) === 1))
    const left = side(n => before.slice(-Math.max(n, need[0]))), right = side(n => after.slice(0, Math.max(n, need[1])))
    const from = left && right ? text.indexOf(left) + left.length : 0, to = from && text.lastIndexOf(right)
    if (from && to === from) return { isUnsure: all.length > 0 }  // they were taken out
    // A row that is taken out leaves one side as it was, so one is enough only for words that had no others like them.
    if (!need[0]) found = all.filter(sidesThatFit)
    // Words that are as they were may have a new paragraph or row beside them, which isn't theirs.
    const blockOf = i => point(places[i], false)[0].parentElement.closest('p, li, td, th, dt, dd, h1, h2, h3, h4, h5, h6, pre, blockquote, div')
    // And when the word next to them became another one that begins or ends alike, the rest of that isn't theirs either.
    const isCut = i => places[i] > 0 && /^[\p{L}\p{N}]{2}/u.test(map.text.slice(places[i] - 1))
    const isNextTo = to > from && text.slice(from, to).includes(raw) && (isCut(from) || isCut(to))
    // A row or list item that was added right below isn't theirs either.
    if (!found.length && to - from > raw.length && text.startsWith(raw, from) && blockOf(from) === blockOf(from + raw.length - 1) && blockOf(from) !== blockOf(to - 1)) return { range: range(from, from + raw.length) }
    if (to > from && !isNextTo && to - from < raw.length + 400 && (!found.length || blockOf(from) === blockOf(to - 1))) return { range: range(from, to), isChanged: true }
  }
  if (found.length > 1 && c.section) found = found.filter(isUnder)
  if (!found.length && !need[0]) {
    // There were no others like them, so they are the ones, unless they are under another heading now that was there before.
    const hasHeading = c.section && [...map.root.querySelectorAll('h1, h2, h3, h4')].some(h => h.textContent === c.section)
    const left = hasHeading ? all.filter(isUnder) : all
    if (left.length === 1) found = left
  }
  if (found.length) {
    const i = found.reduce((a, b) => (Math.abs(places[b] - c.at) < Math.abs(places[a] - c.at) ? b : a))
    return { range: range(i, i + raw.length) }
  }
  return { isUnsure: all.length > 0 }
}
function headingBefore(node, root) {
  let found = ''
  for (const h of root.querySelectorAll('h1, h2, h3, h4')) {
    if (h.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING && !h.contains(node)) found = h.textContent
  }
  return found
}
/** What is selected on the page, or null when it is nothing that can be commented on. */
function picked() {
  if (editing) return null
  const s = getSelection()
  if (!here || !s.rangeCount || s.isCollapsed) return null
  const r = s.getRangeAt(0)
  if (!article.contains(r.commonAncestorContainer)) return null
  // Words in an embedded page are that page's, so the comment is too.
  const around = r.commonAncestorContainer
  const root = (around.closest ? around : around.parentElement).closest('.embed') ?? article
  const map = textMap(root)
  let raw = '', at = -1
  for (const [start, node] of map.nodes) {
    if (!r.intersectsNode(node)) continue
    // Text in a closed box or tab isn't something the person saw.
    if (hiddenBy(node.parentElement)) {
      if (raw) break  // the words stay one piece, so they can be found again
      continue
    }
    const from = node === r.startContainer ? r.startOffset : 0
    const to = node === r.endContainer ? r.endOffset : node.length
    if (to <= from) continue
    if (at < 0) at = start + from
    raw += node.data.slice(from, to)
  }
  if (!raw.trim()) return null
  // Words that are on the page more than once need the ones around them too.
  const isRepeated = map.text.indexOf(raw) !== map.text.lastIndexOf(raw)
  const near = isRepeated ? map.text.slice(Math.max(0, at - 40), at + raw.length + 40) : ''
  return { path: root.dataset.path ?? here, raw, at, near, ...aroundOf(map, at, raw), section: headingBefore(r.startContainer, root), box: r.getBoundingClientRect() }
}

// ---- Marks on commented words ----
let onPage = []  // each comment that has a mark, and where it is
function drawMarks() {
  if (!CSS.highlights || editing) return
  onPage = [article, ...article.querySelectorAll('.embed')].flatMap(root => {
    const mine = comments().filter(c => c.path === (root.dataset.path ?? here) && c.raw)
    const map = mine.length ? textMap(root) : null
    return mine.map(c => [c, spotOf(c, map).range]).filter(([, range]) => range)
  })
  const marks = isWanted => new Highlight(...onPage.filter(([c]) => isWanted(c)).map(([, range]) => range))
  CSS.highlights.set('comment', marks(isOpenOne))
  CSS.highlights.set('answered', marks(c => !isOpenOne(c)))
}
// A click on a mark shows its comment in the list. The marks aren't elements, so this goes by where they are.
document.addEventListener('click', e => {
  if (editing || writer || !article.contains(e.target) || e.target.closest('a, button, summary, input, label') || !getSelection().isCollapsed) return
  const isAt = ([, range]) => [...range.getClientRects()].some(b => e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom)
  const hit = onPage.filter(isAt).map(([c]) => c)
  if (!hit.length) return
  isOpen = true
  cameBy = null
  drawTray()
  const row = tray.querySelector(`[data-k="${(hit.find(isOpenOne) ?? hit[0]).id}"]`)
  row.scrollIntoView({ block: 'nearest' })
  row.lastChild.scrollIntoView({ block: 'nearest' })  // of a long exchange, what was said last
  row.focus({ preventScroll: true })
})

// ---- Writing one ----
let hint, writer
/** Puts a box below what it is about, or above it, and not over the list, which may have what it is about. */
const place = (box, at) => {
  const h = box.offsetHeight, list = tray.querySelector('.list')?.getBoundingClientRect()
  const left = Math.max(8, Math.min(at.left, innerWidth - box.offsetWidth - 16))
  const isFree = top => top >= 8 && top + h < innerHeight && !(list && top < list.bottom && top + h > list.top && left + box.offsetWidth > list.left)
  const below = at.bottom + 8, above = at.top - h - 8
  const top = [below, above, ...(list ? [list.top - h - 8] : [])].find(isFree) ?? Math.max(8, below + h < innerHeight ? below : above)
  box.style.left = left + scrollX + 'px'
  box.style.top = top + scrollY + 'px'
}
const pageButton = document.getElementById('comment')
if (pageButton) pageButton.onclick = () => write(null)
const closeHint = () => { hint?.remove(); hint = null }
const WRITING = `${base} writing ${here}`  // the half-written comment of this page, until it is saved, cancelled or put aside
const ASIDE = `${base} aside `  // those that were closed with words in them, kept in the browser for every tab
const newId = () => Date.now() + '-' + Math.random().toString(36).slice(2, 7)
const asides = () => {
  try {
    return Object.keys(localStorage).filter(k => k.startsWith(ASIDE)).sort().map(k => JSON.parse(localStorage.getItem(k)))
      .filter(a => !list.some(c => c.id === a.id && c.note === a.typed.trim()))  // saved after all
  } catch { return [] }
}
const dropAside = id => { try { localStorage.removeItem(ASIDE + id) } catch {} }
let half  // gives what is in the box: { pick, old, typed, id }
const hasWords = () => {
  const area = writer?.querySelector('textarea')
  return !!area && area.value !== area.defaultValue
}
/** Closes the box. What was put aside before stays, until it is saved or thrown away. */
const endWriting = () => {
  writer?.remove()
  writer = null
  try { sessionStorage.removeItem(WRITING) } catch {}
  drawTray()
}
/** Closes the box and puts what was typed aside. False when that can't be done, and then it stays open and says so. */
function closeWriter() {
  if (!writer) return true
  if (writer.querySelector('textarea').readOnly) return false  // it is being saved, which takes a moment
  if (hasWords() && half().typed.trim()) {
    try { localStorage.setItem(ASIDE + half().id, JSON.stringify(half())) } catch {
      writer.querySelector('[role=alert]').textContent = 'This browser can\u2019t keep an unfinished comment. Save or cancel it first.'
      return false
    }
  }
  endWriting()
  return true
}
/** Whether a comment is being written that can't be put aside. If so, puts the cursor back in it. */
function isWriting() {
  if (closeWriter()) return false
  writer.querySelector('textarea').focus()
  return true
}
addEventListener('beforeunload', e => { if (hasWords()) { writer.querySelector('textarea').focus(); e.preventDefault() } })
/** Puts the cursor back where it was before the box or the list opened. The list may have been drawn again since. */
function comeBack(to) {
  const all = tray.querySelector('.main')
  if (!to?.isConnected) to = to?.dataset.k ? tray.querySelector(`[data-k="${to.dataset.k}"]`) ?? all : null
  to?.focus({ preventScroll: true })
}
const WHOLE = { path: here, raw: '', at: 0, near: '', section: '' }
const isSame = (a, b) => ['path', 'raw', 'around'].every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]))
/** Where the box for a comment goes: by its mark, which is brought into sight above the list, or else by its row. */
function beside(id, c, room) {
  if (!c.raw && !id) return pageButton?.getBoundingClientRect()
  const range = editing ? null : onPage.find(([x]) => x.id === id)?.[1] ?? (c.raw && c.path === here ? spotOf(c, textMap()).range : null)
  if (!range) return tray.querySelector(`[data-k="${id}"]`)?.getBoundingClientRect()
  reveal(range.startContainer.parentElement)
  const at = range.getBoundingClientRect(), end = tray.querySelector('.list')?.getBoundingClientRect().top ?? innerHeight
  if (at.top < 46 || room(at.bottom) + 16 > end) scrollBy(0, at.top - 46)  // right under the bar
  return range.getBoundingClientRect()
}
/** Opens the box for a new comment, for changing `old`, or for a reply when Claude answered it. Words put aside there before come back. */
function write(pick, old, typed, id = newId()) {
  const from = document.activeElement, about = old?.id
  if (isWriting()) return
  closeHint()
  hideCard()
  const { box, ...spot } = pick ?? WHOLE
  const kept = typed === undefined && asides().find(a => (old ? a.old?.id === old.id : !a.old && isSame(a.pick, spot)))
  if (kept) ({ old, typed, id } = kept)
  const isReply = old && !isOpenOne(old)
  const area = el('textarea', { placeholder: isReply ? 'Your reply' : 'What\u2019s off? What should it say?', rows: 3, defaultValue: isReply ? '' : old?.note ?? '' })
  if (typed) area.value = typed
  half = () => ({ pick: spot, old, typed: area.value, id })
  // What is typed survives a reload, or a look at another page.
  area.oninput = () => { try { sessionStorage.setItem(WRITING, JSON.stringify(half())) } catch {} }
  const problem = el('p', { className: 'path', role: 'alert' })
  const save = async () => {
    const note = area.value.trim()
    if (!note || area.readOnly) return area.focus()
    area.readOnly = true
    try {
      // Claude may have answered since the box opened, or another tab saved these words and then others.
      const now = await ask('/_comments'), was = old && (now.comments.find(c => c.id === old.id) ?? old)
      const as = now.comments.some(c => c.id === id && c.note !== note) ? newId() : id
      // A changed comment is a new one, so that Claude's answer to the old words doesn't close it.
      const { answer, note: said, turns = [], ...rest } = was ?? spot
      const past = answer === undefined ? turns : [...turns, { note: said, answer }]
      mayKeep(now, [{ turns: past }])
      // The reader looks once more what `follows` names, and what became of it, when nothing can come between.
      await change({ put: [{ ...rest, ...(past.length && { turns: past }), id: as, note, ...(old && { follows: old.id }) }], remove: old ? [old.id] : [] })
    } catch (err) {
      area.readOnly = false
      problem.textContent = `Not saved. ${err.message}`
      return
    }
    dropAside(id)
    endWriting()
    getSelection().removeAllRanges()
    comeBack(from)
  }
  writer = el('div', { id: 'write' }, area, el('div', {},
    el('button', { textContent: 'Save', title: 'Cmd+Enter', onclick: save }),
    el('button', { textContent: 'Cancel', onclick: () => { endWriting(); comeBack(from) } })), problem)
  writer.style.top = 0  // or it makes the page longer until it has its place
  document.body.append(writer)
  place(writer, box ?? beside(about, old ?? spot, h => h + writer.offsetHeight) ?? { left: innerWidth, top: innerHeight, bottom: innerHeight })
  area.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save() } }
  writer.back = () => { if (closeWriter()) comeBack(from) }
  area.focus({ preventScroll: true })
  area.setSelectionRange(area.value.length, area.value.length)
}
document.addEventListener('mouseup', e => {
  if (e.target.closest?.('#write, #tray, #hint, #bar, #actions, #side, #find')) return
  // The selection settles after the mouse comes up.
  setTimeout(() => {
    closeHint()
    const pick = writer ? null : picked()
    if (!pick) return
    hint = el('button', { id: 'hint', textContent: 'Comment', title: 'Or press C', onclick: () => write(pick) })
    document.body.append(hint)
    place(hint, pick.box)
  })
})
document.addEventListener('keydown', e => {
  if (e.key !== 'c' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return
  const pick = picked()
  if (pick) { e.preventDefault(); write(pick) }
})

// Escape closes one thing at a time, the topmost. This comes before the other scripts hear of it.
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.isComposing || finder || outline || (card && !writer)) return
  if (writer) { e.stopPropagation(); writer.back() }
  else if (hint) closeHint()
  else if (isOpen && !editing) {  // the list is hidden then
    e.stopPropagation()
    const isIn = tray.contains(document.activeElement)
    isOpen = false
    drawTray()
    if (isIn && cameBy?.isConnected) cameBy.focus({ preventScroll: true })
  }
}, true)

// ---- The list ----
const oneLine = s => s.replace(/\s+/g, ' ').trim()
const short = (s, n) => (s.length > n ? s.slice(0, n).trimEnd() + '\u2026' : s)
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Some browsers refuse the call above, so copy from a hidden box instead.
    const box = el('textarea', { value: text })
    document.body.append(box)
    box.select()
    const ok = document.execCommand('copy')
    box.remove()
    return ok
  }
}
const tray = el('aside', { id: 'tray' })
let isOpen = false
let cameBy = null  // what had the cursor when the list was opened with the mouse
const many = n => `${n} comment${n === 1 ? '' : 's'}`
function drawTray() {
  const focused = tray.contains(document.activeElement) && document.activeElement
  const waiting = asides()
  const open = list.filter(isOpenOne), answered = list.filter(c => !isOpenOne(c)), buttons = []
  const say = err => tray.append(el('p', { className: 'path', role: 'alert', textContent: err.message }))
  const act = (what, removed) => change(what, removed).catch(say)
  const throwAway = a => {
    dropAside(a.id)
    undo = async () => {
      localStorage.setItem(ASIDE + a.id, JSON.stringify(a))
      undo = null
      drawTray()
    }
    drawTray()
  }
  if (list.length || waiting.length) {
    const said = [open.length && `${many(open.length)} for Claude`, answered.length && `${answered.length} answered`, waiting.length && `${waiting.length} unfinished`].filter(Boolean).join(', ')
    buttons.push(el('button', { className: 'main', textContent: said, title: 'Show or hide them',
      onmousedown: () => { if (!isOpen) cameBy = document.activeElement === document.body ? null : document.activeElement },
      onclick: () => { isOpen = !isOpen; drawTray() } }))
  }
  if (trouble) buttons.push(el('p', { className: 'path', role: 'alert', textContent: trouble }))
  if (undo) buttons.push(el('button', { textContent: 'Undo', title: 'Bring back what was removed', onclick: () => undo().catch(say) }))
  const map = here ? textMap() : null
  const button = (textContent, id, onclick, title = '', k = textContent) => {
    const b = el('button', { textContent, title, onclick })
    b.dataset.k = `${k} ${id}`
    return b
  }
  const row = (c, said, ...buttons) => {
    const spot = c.raw && c.path === here && !editing ? spotOf(c, map) : null
    const moved = !spot ? '' : spot.isChanged ? 'These words have changed since.' : spot.isUnsure ? 'It isn\u2019t clear where these words are now.' : spot.range ? '' : 'These words are no longer there.'
    const li = el('li', { tabIndex: -1 },
      el('a', {
        className: 'path', href: urlOf(c.path), textContent: c.path,
        onclick: e => {
          if (c.path !== here || !c.raw) return
          e.preventDefault()
          const at = spotOf(c, textMap()).range?.startContainer.parentElement ?? [...article.querySelectorAll('h1, h2, h3, h4')].find(h => h.textContent === c.section)
          if (!at) return
          reveal(at)
          at.scrollIntoView({ block: 'center' })
        },
      }),
      ...(c.raw ? [el('q', { textContent: short(oneLine(c.raw), 140) })] : []),
      ...(moved ? [el('span', { className: 'path', textContent: moved })] : []),
      ...said, ...buttons)
    li.dataset.k = c.id
    return li
  }
  const note = textContent => el('div', { className: 'note', textContent }), answer = textContent => el('div', { className: 'answer', textContent })
  const rows = !isOpen ? [] : [
    // One for a comment that is in the list shows there.
    ...waiting.filter(a => !list.some(c => c.id === a.old?.id)).map(a => row({ ...(a.old ?? a.pick), id: a.id },
      [note(a.typed), el('span', { className: 'path', textContent: 'Not saved yet.' })],
      button('Continue', a.id, () => write(a.pick, a.old, a.typed, a.id)),
      button('Throw away', a.id, () => throwAway(a)))),
    ...[...open, ...answered].map(c => {
      const isLeft = waiting.find(a => a.old?.id === c.id)
      return row(c, [...(c.turns ?? []).flatMap(t => [note(t.note), answer(t.answer)]), note(c.note), ...(isOpenOne(c) ? [] : [answer(c.answer)])],
        button(isOpenOne(c) ? (isLeft ? 'Continue editing' : 'Edit') : isLeft ? 'Continue your reply' : 'Reply', c.id, () => write(null, c), '', 'write'),
        ...(isLeft ? [button(isOpenOne(c) ? 'Throw away the edit' : 'Throw away the reply', c.id, () => throwAway(isLeft))] : []),
        isOpenOne(c) ? button('Delete', c.id, () => act({ remove: [c.id] }, [c]), c.turns ? 'Delete all of it' : '') : button('Clear', c.id, () => act({ remove: [c.id] }, [c])))
    })]
  const foot = []
  if (isOpen && open.length) {
    const b = el('button', { textContent: 'Copy them', title: 'To paste somewhere else', onclick: async () => {
      const text = (await get('/_comments').catch(() => ({}))).text
      b.textContent = text && (await copy(text)) ? 'Copied' : 'Could not copy'
    } })
    foot.push(el('p', {}, 'When you\u2019re ready, ask Claude to look at your comments. ', b))
  }
  if (isOpen && answered.length) foot.push(el('p', {}, el('button', { textContent: 'Clear the answered ones', onclick: () => act({ remove: answered.map(c => c.id) }, answered) })))
  const top = tray.querySelector('.list')?.scrollTop ?? 0
  tray.replaceChildren(...(rows.length ? [el('div', { className: 'list' }, el('ul', {}, ...rows), ...foot)] : []), el('div', {}, ...buttons))
  if (rows.length) tray.querySelector('.list').scrollTop = top
  if (focused) (tray.querySelector(`[data-k="${focused.dataset.k}"]`) ?? tray.querySelector('.main'))?.focus({ preventScroll: true })
}
addEventListener('storage', e => { if (e.key?.startsWith(ASIDE)) drawTray() })
document.body.append(tray)
drawTray()
/** Comments used to be kept in the browser. Any left there move to the reader, and one that can't stays and is shown. */
async function moveOld() {
  const left = []
  for (const c of saved('comments') ?? []) {
    if (list.some(x => x.id === c.id)) continue
    try { await change({ put: [{ raw: '', near: '', section: '', ...c }] }) } catch (err) { left.push([c, err.message]) }
  }
  if (left.length) {
    saved('comments', left.map(([c]) => c))
    trouble = notMoved = `${many(left.length)} from before couldn\u2019t be kept: ${left.map(([c, why]) => `\u201c${short(oneLine(c.note), 80)}\u201d (${why})`).join(' ')}`
    drawTray()
  } else try { localStorage.removeItem(base + ' comments') } catch {}
}
// The other scripts load first.
addEventListener('DOMContentLoaded', async () => {
  await loadComments()
  if (!trouble) await moveOld()
  let was
  try { was = JSON.parse(sessionStorage.getItem(WRITING)) } catch {}
  if (was?.typed && was.typed !== was.old?.note && !writer && !list.some(c => c.id === was.id)) write(was.pick, was.old, was.typed, was.id)
})
