// Keeps the page up with its file: when Claude or anything else changes it, the
// new text is drawn in place and what changed is lit for a moment. Waits while
// something is being written or selected. Also the button that opens the file in its app.
// Uses here, base, pathUrl and el from reader.js, isWriting's writer, drawMarks and
// drawTray from comments.js, and ask, editing and editButton from editor.js.
const LOOK_MS = 1500
let stamp = document.body.dataset.stamp
const isKept = e => e.matches('.path, .back')
const blocks = root => [...root.children].filter(e => !isKept(e))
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
  some.forEach(x => x.classList.add('fresh'))
}

function redraw(fresh) {
  const was = blocks(article), now = blocks(fresh)
  const known = new Set(was.flatMap(e => [e, ...e.querySelectorAll(ROWS)]).map(lookOf))
  let start = 0, end = 0
  while (start < Math.min(was.length, now.length) && html(was[start]) === html(now[start])) start++
  while (end < Math.min(was.length, now.length) - start && html(was.at(-1 - end)) === html(now.at(-1 - end))) end++
  // What didn't change stays as it is, so the page doesn't jump.
  const added = now.slice(start, now.length - end)
  const next = was[was.length - end] ?? article.querySelector('.back')
  was.slice(start, was.length - end).forEach(e => e.remove())
  for (const e of added) {
    light(e, known)
    article.insertBefore(e, next ?? null)
  }
  drawMarks()
  drawTray()
}

async function keepUp() {
  if (document.hidden || editing || writer || !getSelection().isCollapsed) return
  const now = (await ask('/_stamp' + pathUrl(here))).stamp
  if (now === stamp) return
  if (now === null) {
    if (!document.getElementById('gone')) article.prepend(el('p', { id: 'gone', className: 'path', textContent: 'This file was moved or deleted. This is how it was.' }))
    return
  }
  const r = await fetch(urlOf(here))
  if (!r.ok || editing || writer) return
  const fresh = new DOMParser().parseFromString(await r.text(), 'text/html')
  stamp = fresh.body.dataset.stamp
  document.title = fresh.title
  document.getElementById('gone')?.remove()
  hideCard()
  redraw(fresh.querySelector('main'))
}

if (here && stamp) {
  const again = () => keepUp().catch(() => {}).finally(() => setTimeout(again, LOOK_MS))
  setTimeout(again, LOOK_MS)
  document.getElementById('open').onclick = async e => {
    const button = e.target, label = button.textContent
    try {
      await ask('/_open' + pathUrl(here), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    } catch (err) {
      button.textContent = err.message
      setTimeout(() => { button.textContent = label }, 4000)
    }
  }
}
