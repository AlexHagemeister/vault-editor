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
/** Sends a change (`put`, `remove`) to the reader. `removed` is what it took away, for Undo. */
async function change(what, removed = null) {
  const got = await ask('/_comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(what) })
  undo = removed
  show(got)
}

// ---- The page's text, without footnote numbers, and where each piece sits ----
const article = document.querySelector('main')
const skip = '.footnote-ref, .footnote-back, .back, .path, .embed, button, details:not(.callout)'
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
const EDGE = '\0'  // the start and the end of the page, as something to go by
const bare = s => s.replace(/\s+/g, '')
/** The page's text like that, and where in the text each letter was. */
function bareMap(map) {
  if (map.bare) return map.bare
  const from = [-1]
  for (const m of map.text.matchAll(/\S+/g)) for (let i = 0; i < m[0].length; i++) from.push(m.index + i)
  return map.bare = { text: EDGE + bare(map.text) + EDGE, from }
}
const count = (text, s) => { let n = 0; for (let i = text.indexOf(s); i >= 0 && n < 2; i = text.indexOf(s, i + 1)) n++; return n }  // 2 is many
/** The text before and after some words: on each side as much as it takes for nothing else on the page to look the same. */
function aroundOf(map, at, raw) {
  const { text } = bareMap(map), from = bare(map.text.slice(0, at)).length + 1, to = from + bare(raw).length
  let a = 40, b = 40
  while (a < 2000 && count(text, text.slice(Math.max(0, from - a), to)) > 1) a *= 2
  while (b < 2000 && count(text, text.slice(from, to + b)) > 1) b *= 2
  return [text.slice(Math.max(0, from - a), from), text.slice(to, to + b)]
}
/** The same for a comment from before that was kept. It has `near`, 40 characters each way, if its words were on the page twice. */
function sidesOf(c) {
  const n = Math.min(40, c.at)
  if (c.around || !c.near.startsWith(c.raw, n)) return c.around
  const after = c.near.slice(n + c.raw.length)
  return [(c.at < 40 ? EDGE : '') + bare(c.near.slice(0, n)), bare(after) + (after.length < 40 ? EDGE : '')]
}
/** Where a comment's words are now, or what stands in their place (`isChanged`). Null when that isn't sure: a mark never goes to other words. */
function spotOf(c, map) {
  const { text, from: places } = bareMap(map), raw = bare(c.raw), sides = sidesOf(c), [before, after] = sides ?? []
  if (!raw) return null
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
  let found = []
  for (let i = text.indexOf(raw); i >= 0; i = text.indexOf(raw, i + 1)) {
    if (!sides || (i >= before.length && text.startsWith(before, i - before.length)) || text.startsWith(after, i + raw.length)) found.push(i)
  }
  // Words that were on the page once may be somewhere else now, and then only the heading above them tells.
  if (c.section && (found.length > 1 || !sides)) {
    const under = found.filter(i => headingBefore(point(places[i], false)[0], map.root) === c.section)
    if (under.length || !sides) found = under
  }
  if (found.length) {
    const i = found.reduce((a, b) => (Math.abs(places[b] - c.at) < Math.abs(places[a] - c.at) ? b : a))
    return { range: range(i, i + raw.length) }
  }
  if (!sides || count(text, before) !== 1 || count(text, after) !== 1) return null
  const from = text.indexOf(before) + before.length, to = text.indexOf(after)
  return to > from && to - from < raw.length + 400 ? { range: range(from, to), isChanged: true } : null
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
  return { path: root.dataset.path ?? here, raw, at, near, around: aroundOf(map, at, raw), section: headingBefore(r.startContainer, root), box: r.getBoundingClientRect() }
}

// ---- Marks on commented words ----
let onPage = []  // each comment that has a mark, and where it is
function drawMarks() {
  if (!CSS.highlights || editing) return
  onPage = [article, ...article.querySelectorAll('.embed')].flatMap(root => {
    const mine = comments().filter(c => c.path === (root.dataset.path ?? here) && c.raw)
    const map = mine.length ? textMap(root) : null
    return mine.map(c => [c, spotOf(c, map)?.range]).filter(([, range]) => range)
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
  row.focus({ preventScroll: true })
})

// ---- Writing one ----
let hint, writer
const place = (box, at) => {
  box.style.left = Math.max(8, Math.min(at.left, innerWidth - box.offsetWidth - 16)) + scrollX + 'px'
  const below = at.bottom + 8 + box.offsetHeight < innerHeight
  box.style.top = Math.max(8, below ? at.bottom + 8 : at.top - box.offsetHeight - 8) + scrollY + 'px'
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
/** Closes the box, for good unless its words were put aside. */
const endWriting = isAside => {
  if (writer && !isAside) dropAside(half().id)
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
    endWriting(true)
  } else endWriting()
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
/** Opens the box for a new comment, for changing `old`, or for a reply when Claude answered it. Words put aside there before come back. */
function write(pick, old, typed, id = newId()) {
  const from = document.activeElement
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
      if (past.length && !now.turns) throw new Error('An older Vault Editor is running, which can\u2019t keep replies. Start a new Claude Code session, then try again.')
      await change({ put: [{ ...rest, ...(past.length && { turns: past }), id: as, note }], remove: old ? [old.id] : [] })
    } catch (err) {
      area.readOnly = false
      problem.textContent = `Not saved. ${err.message}`
      return
    }
    endWriting()
    getSelection().removeAllRanges()
    comeBack(from)
  }
  writer = el('div', { id: 'write' }, area, el('div', {},
    el('button', { textContent: 'Save', title: 'Cmd+Enter', onclick: save }),
    el('button', { textContent: 'Cancel', onclick: () => { endWriting(); comeBack(from) } })), problem)
  document.body.append(writer)
  // A reply goes beside what it answers, not over it.
  place(writer, box ?? (isReply ? tray.querySelector(`[data-k="${old.id}"]`) : old ? null : pageButton)?.getBoundingClientRect() ?? { left: innerWidth, top: innerHeight, bottom: innerHeight })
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
  else if (isOpen && !document.querySelector('.cm-search')) {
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
  const act = (what, removed) => change(what, removed).catch(err => tray.append(el('p', { className: 'path', role: 'alert', textContent: err.message })))
  if (list.length || waiting.length) {
    const said = [open.length && `${many(open.length)} for Claude`, answered.length && `${answered.length} answered`, waiting.length && `${waiting.length} unfinished`].filter(Boolean).join(', ')
    buttons.push(el('button', { className: 'main', textContent: said, title: 'Show or hide them',
      onmousedown: () => { if (!isOpen) cameBy = document.activeElement === document.body ? null : document.activeElement },
      onclick: () => { isOpen = !isOpen; drawTray() } }))
  }
  if (trouble) buttons.push(el('p', { className: 'path', role: 'alert', textContent: trouble }))
  if (undo) buttons.push(el('button', { textContent: 'Undo', title: 'Bring back what was removed', onclick: () => act({ put: undo }) }))
  const map = here ? textMap() : null
  const button = (textContent, id, onclick, title = '') => {
    const b = el('button', { textContent, title, onclick })
    b.dataset.k = `${textContent} ${id}`
    return b
  }
  const row = (c, said, ...buttons) => {
    const spot = c.raw && c.path === here && !editing ? spotOf(c, map) : undefined
    const li = el('li', { tabIndex: -1 },
      el('a', {
        className: 'path', href: urlOf(c.path), textContent: c.path,
        onclick: e => {
          if (c.path !== here || !c.raw) return
          e.preventDefault()
          const at = spotOf(c, textMap())?.range.startContainer.parentElement ?? [...article.querySelectorAll('h1, h2, h3, h4')].find(h => h.textContent === c.section)
          if (!at) return
          reveal(at)
          at.scrollIntoView({ block: 'center' })
        },
      }),
      ...(c.raw ? [el('q', { textContent: short(oneLine(c.raw), 140) })] : []),
      ...(spot === null || spot?.isChanged ? [el('span', { className: 'path', textContent: spot ? 'These words have changed since.' : 'These words are no longer there.' })] : []),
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
      button('Throw away', a.id, () => { dropAside(a.id); drawTray() }))),
    ...[...open, ...answered].map(c => {
      const isLeft = waiting.some(a => a.old?.id === c.id)
      return row(c, [...(c.turns ?? []).flatMap(t => [note(t.note), answer(t.answer)]), note(c.note), ...(isOpenOne(c) ? [] : [answer(c.answer)])],
        isOpenOne(c) ? button(isLeft ? 'Continue editing' : 'Edit', c.id, () => write(null, c)) : button(isLeft ? 'Continue your reply' : 'Reply', c.id, () => write(null, c)),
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
