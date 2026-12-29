// Comments: select text on a page, say what's off, and copy every comment as
// one message to paste to Claude. They are kept in this browser until cleared.
// Uses el, saved, urlOf and here from reader.js.
const KEY = 'comments'
let memory = [], undo = null
const comments = () => saved(KEY) ?? memory
/** Stores the comments. `removed` is what this took off the list, for Undo. */
function keep(list, removed = null) {
  undo = removed
  memory = list
  saved(KEY, list)
  drawTray()
  drawMarks()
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
  if (!CSS.highlights) return
  const ranges = [article, ...article.querySelectorAll('.embed')].flatMap(root => {
    const mine = comments().filter(c => c.path === (root.dataset.path ?? here) && c.raw)
    const map = mine.length ? textMap(root) : null
    return mine.map(c => rangeOf(c, map)).filter(Boolean)
  })
  CSS.highlights.set('comment', new Highlight(...ranges))
}

// ---- Writing one ----
let hint, writer
const place = (box, at) => {
  box.style.left = Math.max(8, Math.min(at.left, innerWidth - box.offsetWidth - 16)) + scrollX + 'px'
  const below = at.bottom + 8 + box.offsetHeight < innerHeight
  box.style.top = Math.max(8, below ? at.bottom + 8 : at.top - box.offsetHeight - 8) + scrollY + 'px'
}
const closeHint = () => { hint?.remove(); hint = null }
const closeWriter = () => { writer?.remove(); writer = null }
/** Whether a comment is being written that would be lost. If so, puts the cursor back in it. */
function isWriting() {
  const area = writer?.querySelector('textarea')
  if (!area || area.value === area.defaultValue) return false
  area.focus()
  return true
}
addEventListener('beforeunload', e => { if (isWriting()) e.preventDefault() })
/** Opens the box for a new comment, or for changing `old`. */
function write(pick, old) {
  if (isWriting()) return
  closeHint()
  closeWriter()
  hideCard()
  const area = el('textarea', { placeholder: 'What\u2019s off? What should it say?', rows: 3, defaultValue: old?.note ?? '' })
  const save = () => {
    const note = area.value.trim()
    if (!note) return area.focus()
    if (old) keep(comments().map(c => (c.id === old.id ? { ...c, note } : c)))
    else keep([...comments(), { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), path: pick?.path ?? here, raw: pick?.raw ?? '', at: pick?.at ?? 0, near: pick?.near ?? '', section: pick?.section ?? '', note }])
    closeWriter()
    getSelection().removeAllRanges()
  }
  writer = el('div', { id: 'write' }, area, el('div', {},
    el('button', { textContent: 'Save', title: 'Cmd+Enter', onclick: save }),
    el('button', { textContent: 'Cancel', onclick: closeWriter })))
  document.body.append(writer)
  place(writer, pick?.box ?? { left: innerWidth, top: innerHeight, bottom: innerHeight })
  area.onkeydown = e => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save() }
    if (e.key === 'Escape') { e.stopPropagation(); if (!isWriting()) closeWriter() }
  }
  area.focus({ preventScroll: true })
}
document.addEventListener('mouseup', e => {
  if (e.target.closest?.('#write, #tray, #hint, #bar, #side, #find')) return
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

// ---- The list, and the message ----
const oneLine = s => s.replace(/\s+/g, ' ').trim()
const short = (s, n) => (s.length > n ? s.slice(0, n).trimEnd() + '\u2026' : s)
function message(list) {
  const pages = Map.groupBy(list, c => c.path)
  const parts = [...pages].map(([path, some]) => `${path}\n\n` + some.map((c, i) => {
    const where = [c.near && `in "${oneLine(c.near)}"`, c.section && `under "${oneLine(c.section)}"`].filter(Boolean).join(', ')
    const on = c.raw ? `On "${oneLine(c.raw)}"${where && ` (${where})`}:` : 'On the whole page:'
    return `${i + 1}. ${on}\n   ${c.note.replace(/\n/g, '\n   ')}`
  }).join('\n\n'))
  return `My comments from the page reader. Please go through them and fix what needs fixing.\n\n${parts.join('\n\n')}\n`
}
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
function drawTray() {
  const list = comments(), text = message(list), copied = saved('copied') === text
  const count = `${list.length} comment${list.length === 1 ? '' : 's'}`
  const buttons = []
  if (list.length) {
    buttons.push(el('button', { textContent: count, title: 'Show or hide the list', onclick: () => { isOpen = !isOpen; drawTray() } }))
    buttons.push(el('button', {
      className: 'main', textContent: copied ? 'Copied. Paste it to Claude' : 'Copy for Claude',
      onclick: async () => {
        if (!(await copy(text))) return tray.append(el('textarea', { className: 'all', value: text, rows: 8 }))
        saved('copied', text)
        drawTray()
      },
    }))
    if (copied) buttons.push(el('button', { textContent: 'Clear', title: 'Remove these comments', onclick: () => { isOpen = false; keep([], list) } }))
  }
  if (undo) buttons.push(el('button', { textContent: 'Undo', title: 'Bring back what was removed', onclick: () => keep([...undo, ...comments()].sort((a, b) => (a.id < b.id ? -1 : 1))) }))
  if (here) buttons.push(el('button', { textContent: list.length ? '+' : 'Comment on this page', title: 'Comment on the whole page', onclick: () => write(null) }))
  const map = here ? textMap() : null
  const rows = !isOpen ? [] : list.map(c => {
    const gone = c.raw && c.path === here && !rangeOf(c, map)
    return el('li', {},
      el('a', {
        className: 'path', href: urlOf(c.path), textContent: c.path,
        onclick: e => {
          if (c.path !== here || !c.raw) return
          e.preventDefault()
          rangeOf(c, map)?.startContainer.parentElement.scrollIntoView({ block: 'center' })
        },
      }),
      ...(c.raw ? [el('q', { textContent: short(oneLine(c.raw), 140) })] : []),
      ...(gone ? [el('span', { className: 'path', textContent: 'These words are no longer on the page.' })] : []),
      el('div', { className: 'note', textContent: c.note }),
      el('button', { textContent: 'Edit', onclick: () => write(null, c) }),
      el('button', { textContent: 'Delete', onclick: () => keep(comments().filter(x => x.id !== c.id), [c]) }))
  })
  tray.replaceChildren(...(rows.length ? [el('ul', {}, ...rows)] : []), el('div', {}, ...buttons))
}
document.body.append(tray)
// Comments made in another tab show up here too.
addEventListener('storage', e => { if (e.key === base + ' ' + KEY) { drawTray(); drawMarks() } })
drawTray()
drawMarks()
