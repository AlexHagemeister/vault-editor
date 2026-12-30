// Keeps the page up with its file: when Claude or anything else changes it, the
// new text is drawn in place, and changes.js marks what changed. Waits while
// something is being written or selected, and tells the editor when its file changes. Also the button that opens the file in its app.
// Uses here, base, pathUrl, el and restoreTabs from reader.js, isWriting's writer, drawMarks and drawTray from comments.js,
// ask, editing and editButton from editor.js, and isKept, wrapLoose, mark, marks, piecesIn, isNews, nextOf, isKnown and seenBefore from changes.js.
const LOOK_MS = 1500
let stamp = document.body.dataset.stamp
const blocks = root => [...root.children].filter(e => !isKept(e))
// A block's HTML as it came: a box, a tab or old words the person opened make it no other.
const html = e => {
  const copy = e.cloneNode(true)
  copy.querySelectorAll('.was').forEach(x => x.remove())
  for (const x of [copy, ...copy.querySelectorAll('details, .tab, .names > button')]) {
    if (x.matches('details')) x.removeAttribute('open')
    if (x.matches('.tab')) ['hidden', 'id'].forEach(a => x.removeAttribute(a))
    if (x.matches('button')) ['aria-selected', 'aria-controls', 'tabindex'].forEach(a => x.removeAttribute(a))
  }
  return copy.outerHTML
}
// The same words may only have another footnote number.
const lookOf = e => html(e).replace(/ (id|href)="#?fn[^"]*"|<sup>\d+<\/sup>/g, '')
const ROWS = 'li, tr, .tab > *, .grid > *'

// ---- A button that leads to the changes that weren't seen yet and aren't on screen ----
const news = el('button', { id: 'news', hidden: true })
document.body.append(news)
function tell(text, onclick, kind = '') {
  news.textContent = text
  news.onclick = onclick
  news.className = kind
  news.hidden = false
}
function drawNews() {
  if (news.className) return  // something more important is up
  news.hidden = true
  const at = marks.filter(m => !m.button.hidden && piecesIn(m).some(p => isNews(m, p))).map(m => [nextOf(m), m])
  const below = at.filter(([r]) => r.top >= innerHeight), above = at.filter(([r]) => r.bottom <= TOP)
  const some = below.length ? below : above
  if (!some.length) return
  some.sort(([a], [b]) => (below.length ? a.top - b.top : b.top - a.top))
  tell(`${some.length} change${some.length === 1 ? '' : 's'} ${below.length ? 'below \u2193' : 'above \u2191'}`,
    () => scrollBy(0, nextOf(some[0][1], true).top - innerHeight / 2))
}
addEventListener('scroll', () => { if (marks.length) drawNews() }, { passive: true })

/** Draws the page's new text. Blocks that are the same stay the same elements, so what is open or on screen stays so.
 * `got` is what the reader knows was seen. */
function redraw(fresh, got) {
  article.querySelectorAll('.which').forEach(e => e.remove())  // or the box has another name than in the new text
  wrapLoose(article)
  wrapLoose(fresh)
  const was = blocks(article), now = blocks(fresh)
  const pool = Map.groupBy(was, html)
  const next = now.map(e => pool.get(html(e))?.shift() ?? e)
  const stays = new Set(next.filter(e => e.ownerDocument === document))
  // A box the person opened or closed stays that way when its text changes.
  const boxes = root => {
    const count = {}
    return [...root.querySelectorAll('details')].map(d => {
      const name = d.querySelector('summary')?.textContent
      return [`${name} ${count[name] = (count[name] ?? 0) + 1}`, d]
    })
  }
  const isOpenNow = new Map(boxes(article).map(([name, d]) => [name, d.open]))
  for (const [name, d] of boxes(fresh)) d.open = isOpenNow.get(name) ?? d.open
  restoreTabs(fresh)
  // Hold the page still by the first thing on screen that stays: a block, or a row of a list or table that changed.
  const isBelowTop = e => e.getBoundingClientRect().bottom > 0
  const newRows = Map.groupBy(next.filter(e => !stays.has(e)).flatMap(e => [...e.querySelectorAll(ROWS)]), lookOf)
  let anchor, stand
  for (const e of was.filter(isBelowTop)) {
    if (stays.has(e)) anchor = stand = e
    else {
      anchor = [...e.querySelectorAll(ROWS)].find(x => isBelowTop(x) && newRows.get(lookOf(x))?.length === 1)
      stand = anchor && newRows.get(lookOf(anchor))[0]
    }
    if (anchor) break
  }
  const top = anchor?.getBoundingClientRect().top
  const root = document.documentElement
  root.style.overflowAnchor = 'none'  // or the browser does it too
  article.querySelectorAll('.was').forEach(e => e.remove())
  was.filter(e => !stays.has(e)).forEach(e => e.remove())
  let at = blocks(article)[0] ?? article.querySelector('.back')
  for (const e of next) {
    if (e === at) at = at.nextElementSibling
    else article.insertBefore(e, at ?? null)
  }
  mark(got)
  if (anchor) scrollBy(0, stand.getBoundingClientRect().top - top)
  requestAnimationFrame(() => requestAnimationFrame(() => { root.style.overflowAnchor = '' }))
  document.getElementById('contents').hidden = headings().length < 3
  drawMarks()
  drawTray()
}

const isSelecting = () => !getSelection().isCollapsed && article.contains(getSelection().anchorNode)
let told = ''  // the stamp of a change that waits for a selection to go
async function keepUp() {
  if (document.hidden || writer) return
  const { stamp: now, comments: theirs } = await ask('/_stamp' + pathUrl(here))
  if (theirs !== listAt) {
    // When the file is broken there is nothing to try again until it changes.
    if (!(await loadComments()) && theirs === null) listAt = null
  }
  if (now === null) return tell('This file was moved or deleted. This is how it was.', null, 'gone')
  if (news.className === 'gone') { news.className = ''; drawNews() }
  if (now === stamp) return
  if (editing) {
    if (!editing.look) return  // it is still opening, and looks at this change the next time
    await editing.look()
    stamp = now
    return
  }
  if (isSelecting() && told === now) return
  const got = await seenBefore(), r = await fetch(urlOf(here))
  const text = await r.text()
  // The person may have started something while the page was on its way. Then it waits for the next look.
  if (!r.ok || editing || writer) return
  const fresh = new DOMParser().parseFromString(text, 'text/html')
  if (isSelecting()) {
    wrapLoose(article)
    wrapLoose(fresh.querySelector('main'))
    told = now
    if (blocks(article).map(html).join() !== blocks(fresh.querySelector('main')).map(html).join()) {
      tell('This page changed. Show the new text', () => { told = ''; getSelection().removeAllRanges(); keepUp().catch(() => {}) }, 'waiting')
    }
    return
  }
  stamp = fresh.body.dataset.stamp
  document.title = fresh.title
  news.className = ''
  hideCard()
  for (const url in seen) delete seen[url]  // the previews may be old too
  redraw(fresh.querySelector('main'), got)
}

// The folder's front page only has the comments to keep up with.
if (!here) setInterval(() => { if (!document.hidden && !writer && (list.length || trouble)) loadComments() }, 3000)
if (here && stamp) {
  wrapLoose(article)  // now, before anything remembers a place in the text
  // What changed since the last time, once someone can see the page.
  const start = async () => {
    if (document.hidden) return document.addEventListener('visibilitychange', start, { once: true })
    const got = await seenBefore()
    if (editing || isKnown) return
    mark(got)
    if (!got) setTimeout(() => { isKnown || start() }, 3000)
  }
  start()
  const again = () => keepUp().catch(() => {}).finally(() => setTimeout(again, LOOK_MS))
  setTimeout(again, LOOK_MS)
  const button = document.getElementById('open')
  button.onclick = async () => {
    button.disabled = true
    remark('Opening\u2026', 1500)
    try {
      await ask('/_open' + pathUrl(here), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    } catch (err) {
      remark(err.message, 6000)
    }
    button.disabled = false
  }
}
