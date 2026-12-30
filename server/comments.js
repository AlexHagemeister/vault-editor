// Comments: select text on a page and say what's off. The reader keeps them, so that
// Claude can read them when the person says so in chat, and answer each one here.
// Uses el, get, saved, base, urlOf, hiddenBy, reveal and here from reader.js, and ask and editing from editor.js.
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
  return { nodes, text }
}
/** Where a comment's words are now: of several matches, the one nearest where they were. */
function rangeOf(c, map) {
  let best = -1
  for (let i = map.text.indexOf(c.raw); i >= 0; i = map.text.indexOf(c.raw, i + 1)) {
    if (best < 0 || Math.abs(i - c.at) < Math.abs(best - c.at)) best = i
  }
  if (best < 0) return null
  const point = (at, end) => {
    const i = map.nodes.findLastIndex(([start]) => (end ? start < at : start <= at))
    return [map.nodes[i][1], at - map.nodes[i][0]]
  }
  const r = new Range()
  r.setStart(...point(best, false))
  r.setEnd(...point(best + c.raw.length, true))
  return r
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
  return { path: root.dataset.path ?? here, raw, at, near, section: headingBefore(r.startContainer, root), box: r.getBoundingClientRect() }
}

// ---- Marks on commented words ----
function drawMarks() {
  if (!CSS.highlights || editing) return
  const marks = isWanted => [article, ...article.querySelectorAll('.embed')].flatMap(root => {
    const mine = comments().filter(c => isWanted(c) && c.path === (root.dataset.path ?? here) && c.raw)
    const map = mine.length ? textMap(root) : null
    return mine.map(c => rangeOf(c, map)).filter(Boolean)
  })
  CSS.highlights.set('comment', new Highlight(...marks(isOpenOne)))
  CSS.highlights.set('answered', new Highlight(...marks(c => !isOpenOne(c))))
}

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
const WRITING = `${base} writing ${here}`  // the half-written comment of this page, until it is saved or cancelled
const closeWriter = () => { writer?.remove(); writer = null }
const endWriting = () => {
  closeWriter()
  try { sessionStorage.removeItem(WRITING) } catch {}
}
/** Whether a comment is being written that would be lost. If so, puts the cursor back in it. */
function isWriting() {
  const area = writer?.querySelector('textarea')
  if (!area || area.value === area.defaultValue) return false
  area.focus()
  return true
}
addEventListener('beforeunload', e => { if (isWriting()) e.preventDefault() })
/** Opens the box for a new comment, or for changing `old`. */
function write(pick, old, typed, id = Date.now() + '-' + Math.random().toString(36).slice(2, 7)) {
  if (isWriting()) return
  closeHint()
  closeWriter()
  hideCard()
  const area = el('textarea', { placeholder: 'What\u2019s off? What should it say?', rows: 3, defaultValue: old?.note ?? '' })
  if (typed) area.value = typed
  // What is typed survives a reload, or a look at another page.
  area.oninput = () => {
    const { box, ...spot } = pick ?? {}
    try { sessionStorage.setItem(WRITING, JSON.stringify({ pick: pick && spot, old, typed: area.value, id })) } catch {}
  }
  const problem = el('p', { className: 'path', role: 'alert' })
  const save = async () => {
    const note = area.value.trim()
    if (!note || area.readOnly) return area.focus()
    area.readOnly = true
    // A changed comment is a new one, so that Claude's answer to the old words doesn't close it.
    const { answer, ...kept } = old ?? { path: here, raw: '', at: 0, near: '', section: '', ...pick }
    const put = [{ ...kept, id, note }]
    try {
      await change({ put, remove: old ? [old.id] : [] })
    } catch (err) {
      area.readOnly = false
      problem.textContent = `Not saved. ${err.message}`
      return
    }
    endWriting()
    getSelection().removeAllRanges()
  }
  writer = el('div', { id: 'write' }, area, el('div', {},
    el('button', { textContent: 'Save', title: 'Cmd+Enter', onclick: save }),
    el('button', { textContent: 'Cancel', onclick: endWriting })), problem)
  document.body.append(writer)
  place(writer, pick?.box ?? (old ? null : pageButton?.getBoundingClientRect()) ?? { left: innerWidth, top: innerHeight, bottom: innerHeight })
  area.onkeydown = e => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save() }
    if (e.key === 'Escape') { e.stopPropagation(); if (!isWriting()) endWriting() }
  }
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
  if (e.key === 'Escape') return closeHint()
  if (e.key !== 'c' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return
  const pick = picked()
  if (pick) { e.preventDefault(); write(pick) }
})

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
const many = n => `${n} comment${n === 1 ? '' : 's'}`
function drawTray() {
  const open = list.filter(isOpenOne), answered = list.filter(c => !isOpenOne(c)), buttons = []
  const act = (what, removed) => change(what, removed).catch(err => tray.append(el('p', { className: 'path', role: 'alert', textContent: err.message })))
  if (list.length) {
    const said = [open.length && `${many(open.length)} for Claude`, answered.length && `${answered.length} answered`].filter(Boolean).join(', ')
    buttons.push(el('button', { className: 'main', textContent: said, title: 'Show or hide them', onclick: () => { isOpen = !isOpen; drawTray() } }))
  }
  if (trouble) buttons.push(el('p', { className: 'path', role: 'alert', textContent: trouble }))
  if (undo) buttons.push(el('button', { textContent: 'Undo', title: 'Bring back what was removed', onclick: () => act({ put: undo }) }))
  const map = here ? textMap() : null
  const rows = !isOpen ? [] : [...open, ...answered].map(c => {
    const gone = c.raw && c.path === here && !rangeOf(c, map)
    return el('li', {},
      el('a', {
        className: 'path', href: urlOf(c.path), textContent: c.path,
        onclick: e => {
          if (c.path !== here || !c.raw) return
          e.preventDefault()
          const at = rangeOf(c, map)?.startContainer.parentElement
          if (!at) return
          reveal(at)
          at.scrollIntoView({ block: 'center' })
        },
      }),
      ...(c.raw ? [el('q', { textContent: short(oneLine(c.raw), 140) })] : []),
      ...(gone ? [el('span', { className: 'path', textContent: 'These words are no longer on the page.' })] : []),
      el('div', { className: 'note', textContent: c.note }),
      ...(isOpenOne(c) ? [] : [el('div', { className: 'answer', textContent: c.answer })]),
      el('button', { textContent: 'Edit', title: isOpenOne(c) ? '' : 'Change your comment and leave it for Claude again', onclick: () => write(null, c) }),
      el('button', { textContent: isOpenOne(c) ? 'Delete' : 'Clear', onclick: () => act({ remove: [c.id] }, [c]) }))
  })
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
}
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
