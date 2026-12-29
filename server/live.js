// Keeps the page up with its file: when Claude or anything else changes it, the
// new text is drawn in place and what changed is lit once it is on screen. Waits while
// something is being written or selected, and tells the editor when its file changes. Also the button that opens the file in its app.
// Uses here, base, pathUrl and el from reader.js, isWriting's writer, drawMarks and
// drawTray from comments.js, and ask, editing and editButton from editor.js.
const LOOK_MS = 1500
let stamp = document.body.dataset.stamp
const isKept = e => e.matches('.path, .back')
const blocks = root => [...root.children].filter(e => !isKept(e))
/** Puts text that sits straight in the page in an element, so that every piece of the page is one. */
function wrapLoose(root) {
  for (const n of [...root.childNodes]) {
    if (n.nodeType !== 3 || /^\s*\n\s*$/.test(n.data)) continue
    const box = n.ownerDocument.createElement('span')
    n.replaceWith(box)
    box.append(n)
  }
}
// A block's HTML as it came: a box the person opened, or one lit before, is still the same.
const html = e => {
  const copy = e.cloneNode(true)
  for (const x of [copy, ...copy.querySelectorAll('.fresh, details')]) {
    x.classList.remove('fresh')
    if (!x.classList.length) x.removeAttribute('class')
    if (x.matches('details')) x.removeAttribute('open')
  }
  return copy.outerHTML
}
// The same words may only have another footnote number.
const lookOf = e => html(e).replace(/ (id|href)="#?fn[^"]*"|<sup>\d+<\/sup>/g, '')
const ROWS = 'li, tr'
/** Lights a new block, or in a list or table that was there before only its new rows. */
function light(e, known) {
  if (known.has(lookOf(e))) return
  const rows = [...e.querySelectorAll(ROWS)], fresh = rows.filter(x => !known.has(lookOf(x)))
  const some = fresh.length && fresh.length < rows.length ? fresh.filter(x => !fresh.some(y => y !== x && x.contains(y))) : [e]
  for (const x of some) {
    // Inside a closed box nothing can be seen, so the box is lit instead.
    let shown = x
    for (let d = x.parentElement?.closest('details'); d; d = d.parentElement?.closest('details')) if (!d.open) shown = d
    unseen.add(shown)
    watch.observe(shown)
  }
}

// ---- Changes not seen yet: each is lit when it comes on screen, and a button leads to the ones that aren't ----
const unseen = new Set()
const news = el('button', { id: 'news', hidden: true })
document.body.append(news)
const watch = new IntersectionObserver(all => {
  for (const { target, isIntersecting } of all) {
    if (!isIntersecting) continue
    target.classList.add('fresh')
    watch.unobserve(target)
    unseen.delete(target)
  }
  drawNews()
})
function tell(text, onclick, kind = '') {
  news.textContent = text
  news.onclick = onclick
  news.className = kind
  news.hidden = false
}
function drawNews() {
  for (const e of unseen) if (!e.isConnected) { watch.unobserve(e); unseen.delete(e) }
  if (news.className) return  // something more important is up
  news.hidden = true
  const at = [...unseen].map(e => [e.getBoundingClientRect(), e])
  const below = at.filter(([r]) => r.top >= innerHeight), above = at.filter(([r]) => r.bottom <= 0)
  const some = below.length ? below : above
  if (!some.length) return
  some.sort(([a], [b]) => (below.length ? a.top - b.top : b.top - a.top))
  tell(`${some.length} change${some.length === 1 ? '' : 's'} ${below.length ? 'below \u2193' : 'above \u2191'}`,
    () => some[0][1].scrollIntoView({ block: 'center' }))
}
addEventListener('scroll', () => { if (unseen.size) drawNews() }, { passive: true })

/** Draws the page's new text. Blocks that are the same stay the same elements, so what is open or on screen stays so. */
function redraw(fresh) {
  wrapLoose(article)
  wrapLoose(fresh)
  const was = blocks(article), now = blocks(fresh)
  const known = new Set(was.flatMap(e => [e, ...e.querySelectorAll(ROWS)]).map(lookOf))
  const pool = Map.groupBy(was, html)
  const next = now.map(e => pool.get(html(e))?.shift() ?? e)
  const stays = new Set(next.filter(e => e.ownerDocument === document))
  // A box the person opened or closed stays that way when its text changes.
  const boxes = root => [...root.querySelectorAll('details')].map(d => [d.querySelector('summary')?.textContent, d])
  const isOpenNow = new Map(boxes(article).map(([name, d]) => [name, d.open]))
  for (const [name, d] of boxes(fresh)) d.open = isOpenNow.get(name) ?? d.open
  // Hold the page still by the first block on screen that stays.
  const anchor = was.find(e => stays.has(e) && e.getBoundingClientRect().bottom > 0), top = anchor?.getBoundingClientRect().top
  const root = document.documentElement
  root.style.overflowAnchor = 'none'  // or the browser does it too
  was.filter(e => !stays.has(e)).forEach(e => e.remove())
  let at = blocks(article)[0] ?? article.querySelector('.back')
  for (const e of next) {
    if (e === at) at = at.nextElementSibling
    else article.insertBefore(e, at ?? null)
  }
  if (anchor) scrollBy(0, anchor.getBoundingClientRect().top - top)
  requestAnimationFrame(() => requestAnimationFrame(() => { root.style.overflowAnchor = '' }))
  for (const e of next.filter(e => !stays.has(e))) light(e, known)
  drawNews()
  drawMarks()
  drawTray()
}

const isSelecting = () => !getSelection().isCollapsed && article.contains(getSelection().anchorNode)
async function keepUp() {
  if (document.hidden || writer) return
  const now = (await ask('/_stamp' + pathUrl(here))).stamp
  if (now === null) return tell('This file was moved or deleted. This is how it was.', null, 'gone')
  if (news.className === 'gone') { news.className = ''; drawNews() }
  if (now === stamp) return
  if (editing) {
    await editing.look?.()
    stamp = now
    return
  }
  if (isSelecting()) return tell('This page changed. Show the new text', () => { getSelection().removeAllRanges(); keepUp().catch(() => {}) }, 'waiting')
  const r = await fetch(urlOf(here))
  const text = await r.text()
  // The person may have started something while the page was on its way. Then it waits for the next look.
  if (!r.ok || editing || writer || isSelecting()) return
  const fresh = new DOMParser().parseFromString(text, 'text/html')
  stamp = fresh.body.dataset.stamp
  document.title = fresh.title
  news.className = ''
  hideCard()
  for (const url in seen) delete seen[url]  // the previews may be old too
  redraw(fresh.querySelector('main'))
}

if (here && stamp) {
  const again = () => keepUp().catch(() => {}).finally(() => setTimeout(again, LOOK_MS))
  setTimeout(again, LOOK_MS)
  document.getElementById('open').onclick = async e => {
    const button = e.target, label = button.textContent
    try {
      button.textContent = 'Opening\u2026'
      setTimeout(() => { button.textContent = label }, 1500)
      await ask('/_open' + pathUrl(here), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    } catch (err) {
      button.textContent = err.message
      setTimeout(() => { button.textContent = label }, 4000)
    }
  }
}
