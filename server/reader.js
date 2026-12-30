// What the reader's pages can do: hover previews, the folder sidebar, the
// finder (Cmd+O), and the list of pages that link here. Text from the vault is
// always put in as text, except the previews, which the reader renders itself.
const here = document.body.dataset.path
// Every address starts with the folder's name.
const base = '/' + encodeURIComponent(document.body.dataset.folder)
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props)
  e.append(...kids)
  return e
}
const pathUrl = path => '/' + path.split('/').map(encodeURIComponent).join('/')
const urlOf = path => base + pathUrl(path)
const get = async url => {
  const r = await fetch(base + url)
  if (!r.ok) throw new Error(r.status)
  return r.json()
}
const folderOf = path => path.split('/').slice(0, -1).join('/')
// Remembered choices are a nicety: a browser that refuses to store them still works.
const saved = (key, value) => {
  key = base + ' ' + key
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key))
    localStorage.setItem(key, JSON.stringify(value))
  } catch { return null }
}
/** Text typed in the editor and not saved yet, in every tab of this folder: { id, path, text, version }. */
const drafts = () => {
  const start = base + ' draft '
  try {
    return Object.keys(localStorage).filter(k => k.startsWith(start)).map(k => ({ id: k.slice(start.length), ...JSON.parse(localStorage.getItem(k)) }))
  } catch { return [] }
}
// Cmd on a Mac, where Ctrl+E and the like move the cursor, and Ctrl elsewhere.
const isMac = /Mac/.test(navigator.platform)
const isCmd = e => !e.altKey && (isMac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey)
const keys = key => (isMac ? 'Cmd+' : 'Ctrl+') + key

// ---- Hover previews: the start of a page, or a footnote's source ----
let card, showTimer, hideTimer, over = null, turn = 0
const seen = {}
function hideCard() {
  turn++
  clearTimeout(showTimer)
  card?.remove()
  card = null
}
function hideSoon() {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  hideTimer = setTimeout(hideCard, 250)
}
async function showCard(a) {
  const mine = ++turn
  let inside
  if (a.classList.contains('footnote-ref')) {
    const note = document.getElementById(decodeURIComponent(a.hash.slice(1)))?.cloneNode(true)
    if (!note) return
    note.querySelectorAll('.footnote-back').forEach(x => x.remove())
    inside = note.innerHTML
  } else if (a.matches('.file')) inside = ''
  else {
    const url = base + '/_peek' + a.pathname.slice(base.length) + (a.hash && '?at=' + a.hash.slice(1))
    if (!(url in seen)) {
      const r = await fetch(url)
      if (!r.ok) return
      seen[url] = await r.text()
    }
    inside = seen[url]
  }
  if (mine !== turn) return
  card?.remove()
  card = el('div', { id: 'peek', innerHTML: inside })
  // Why it is dotted or dashed.
  if (a.matches('.file, .unsure')) card.prepend(el('p', { className: 'path', textContent: a.title }))
  document.body.append(card)
  const r = a.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight
  const above = r.bottom + h + 10 > innerHeight && r.top > h + 10
  card.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 16)) + scrollX + 'px'
  card.style.top = (above ? r.top - h - 6 : r.bottom + 6) + scrollY + 'px'
  card.onmouseenter = () => clearTimeout(hideTimer)
  card.onmouseleave = hideSoon
}
document.addEventListener('mouseover', e => {
  over = e.target.closest('main a.pg, main a.file, main a.footnote-ref')
  if (!over || (isEdited(over) && !isCmd(e))) return
  clearTimeout(hideTimer)
  clearTimeout(showTimer)
  const a = over
  showTimer = setTimeout(() => showCard(a), 300)
})
document.addEventListener('mouseout', e => {
  if (e.target.closest('main a')) hideSoon()
})
// A click is for something else than reading the card, unless it is in the card.
document.addEventListener('mousedown', e => { if (!e.target.closest('#peek')) hideCard() }, true)
// Where someone is typing, a card would be in the way, so it shows only while Cmd (or Ctrl) is held.
const isEdited = a => !!a.closest('#editor')
document.addEventListener('keydown', e => {
  const a = over
  if (!a?.isConnected || !isEdited(a)) return
  clearTimeout(showTimer)  // Cmd and another key is a shortcut
  if (!/^(Meta|Control)$/.test(e.key) || !isCmd(e)) return
  clearTimeout(hideTimer)
  showTimer = setTimeout(() => showCard(a), 300)
})
document.addEventListener('keyup', e => { if (/^(Meta|Control)$/.test(e.key) && document.getElementById('editor')) hideCard() })

// ---- Tabs, and what is folded away ----
const namesOf = set => [...set.querySelectorAll(':scope > .names > button')]
const keyOf = set => namesOf(set).map(b => b.dataset.sync).join('\n')
const chosen = new Map()  // which tab was last opened, by the names of all in its set
/** Shows the tab at place `n` of a set. */
function showTab(set, n) {
  const names = namesOf(set)
  chosen.set(keyOf(set), n)
  names.forEach((b, i) => { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1 })
  // Not simply hidden: the browser's own search finds words in there, and says so before it goes to them (`beforematch`).
  set.querySelectorAll(':scope > .tab').forEach((tab, i) => (i === n ? tab.removeAttribute('hidden') : tab.setAttribute('hidden', 'until-found')))
}
/** Opens a tab, and those of the same name in other sets. What was clicked stays where it is. */
function openTab(button) {
  const y = button.getBoundingClientRect().top, isIt = b => b.dataset.sync === button.dataset.sync
  for (const set of document.querySelectorAll('.tabs')) {
    // A set around this one stays as it is, or it could close over it.
    const names = set.contains(button) ? [] : namesOf(set)
    if (names.some(isIt) && !names.some(b => isIt(b) && b.ariaSelected === 'true')) showTab(set, names.findIndex(isIt))
  }
  const own = button.closest('.tabs')
  showTab(own, namesOf(own).indexOf(button))  // by its place, since two tabs may have the same name
  scrollBy(0, button.getBoundingClientRect().top - y)
}
let tabCount = 0
/** Gets tabs that were just drawn ready: says which name is for which, lets the Tab key stop once in a set, and opens again what was open. */
function restoreTabs(root) {
  for (const set of root.querySelectorAll('.tabs')) {
    const names = namesOf(set), tabs = set.querySelectorAll(':scope > .tab')
    names.forEach((b, i) => {
      tabs[i].id ||= `tab-${++tabCount}`
      b.setAttribute('aria-controls', tabs[i].id)
      b.tabIndex = b.ariaSelected === 'true' ? 0 : -1
    })
    if (chosen.has(keyOf(set))) showTab(set, chosen.get(keyOf(set)))
  }
}
restoreTabs(document)
const buttonOf = tab => namesOf(tab.parentElement)[[...tab.parentElement.querySelectorAll(':scope > .tab')].indexOf(tab)]
/** The closed box or tab that hides something, the outermost one, or null. */
function hiddenBy(e) {
  let found = null
  for (let x = e; x; x = x.parentElement) {
    if (x.matches('.tab[hidden]') || (x.matches('details:not([open])') && !x.querySelector(':scope > summary')?.contains(e))) found = x
  }
  return found
}
function reveal(e) {
  // One that stays closed ends it.
  for (let box, last; (box = hiddenBy(e)) && box !== last; last = box) box.matches('.tab') && buttonOf(box) ? openTab(buttonOf(box)) : box.matches('details') ? box.open = true : box.removeAttribute('hidden')
}
document.addEventListener('click', e => { const b = e.target.closest('.names > button'); if (b) openTab(b) })
document.addEventListener('beforematch', e => { if (e.target.matches('.tab')) openTab(buttonOf(e.target)) })
document.addEventListener('keydown', e => {
  if (!e.target.matches('.names > button') || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
  const names = namesOf(e.target.closest('.tabs')), n = names.indexOf(e.target)
  const to = { ArrowLeft: n - 1, ArrowRight: (n + 1) % names.length, Home: 0, End: -1 }[e.key]
  if (to === undefined) return
  e.preventDefault()
  openTab(names.at(to))
  names.at(to).focus()
})
// A link to something in a closed tab or box opens it.
function goToHash() {
  let e
  try { e = document.getElementById(decodeURIComponent(location.hash.slice(1))) } catch { return }  // like #%zz, which can't be read
  if (e && hiddenBy(e)) { reveal(e); e.scrollIntoView() }
}
addEventListener('hashchange', goToHash)
goToHash()

// ---- A few words under the buttons at the top right ----
let quiet
/** Says it until something else is said, or for `ms`. */
function remark(text, ms) {
  clearTimeout(quiet)
  document.querySelector('#actions .note').textContent = text
  if (ms) quiet = setTimeout(() => remark(''), ms)
}

// ---- The files, asked for once, when something first needs them ----
let listing
const files = () => (listing ??= get('/_files').catch(err => { listing = undefined; throw err }))

// ---- Sidebar ----
const side = el('nav', { id: 'side' })
let filling
const fillSide = () => (filling ??= drawSide().catch(err => { filling = undefined; throw err }))
async function drawSide() {
  const root = { folders: new Map(), files: [] }
  for (const [path] of await files()) {
    const parts = path.split('/')
    let at = root
    for (const p of parts.slice(0, -1)) {
      if (!at.folders.has(p)) at.folders.set(p, { folders: new Map(), files: [] })
      at = at.folders.get(p)
    }
    at.files.push(path)
  }
  const open = new Set(saved('open') ?? []), unsavedPages = new Set(drafts().map(d => d.path))
  const order = (a, b) => a.localeCompare(b, undefined, { numeric: true })
  const fill = (into, folder, above) => {
    for (const name of [...folder.folders.keys()].sort(order)) {
      const path = above + name
      const box = el('div')
      const d = el('details', {}, el('summary', { textContent: name, title: path }), box)
      // A folder's files are drawn when it is first opened.
      const draw = () => { if (!box.childElementCount) fill(box, folder.folders.get(name), path + '/') }
      if (open.has(path) || here.startsWith(path + '/')) { d.open = true; draw() }
      d.addEventListener('toggle', () => {
        if (d.open) { draw(); open.add(path) } else open.delete(path)
        saved('open', [...open])
      })
      into.append(d)
    }
    for (const path of folder.files.sort(order)) {
      const unsaved = unsavedPages.has(path) ? ' \u2022' : ''
      into.append(el('a', { href: urlOf(path), textContent: path.split('/').pop().replace(/\.(md|markdown)$/i, '') + unsaved, title: path + (unsaved && ' (unsaved changes)'), className: path === here ? 'here' : '' }))
    }
  }
  side.replaceChildren()
  fill(side, root, '')
  side.querySelector('.here')?.scrollIntoView({ block: 'center' })
}
const wide = () => innerWidth >= 900
function setSide(on, keep = true) {
  document.body.classList.toggle('side', on)
  if (on) fillSide().catch(() => side.replaceChildren('Could not list the files.'))
  if (keep) saved('side', on)
}
// The page's headings, to jump to. Those of embedded pages have no id.
let outline
const headings = () => (here ? [...document.querySelectorAll('main > :is(h1, h2, h3, h4)[id]')] : [])
const closeOutline = () => { outline?.remove(); outline = null }
function openOutline() {
  const all = headings(), least = Math.min(...all.map(h => +h.tagName[1]))
  outline = el('nav', { id: 'outline' }, ...all.map(h => {
    const a = el('a', { href: '#' + h.id, textContent: h.textContent, onclick: closeOutline })
    a.style.paddingLeft = (h.tagName[1] - least) * 0.9 + 0.6 + 'em'
    return a
  }))
  document.body.append(outline)
}
document.addEventListener('mousedown', e => { if (!e.target.closest('#outline, #contents')) closeOutline() })
document.body.append(side, el('div', { id: 'bar' },
  el('button', { id: 'folders', className: 'icon', ariaLabel: 'Folders', title: `Folders (${keys('\\')})`, onclick: () => setSide(!document.body.classList.contains('side')) }),
  el('button', { textContent: 'Find', title: `Find a page (${keys('O')})`, onclick: () => openFinder() }),
  el('a', { textContent: 'Recent', title: 'Recently changed pages', href: base + '/' }),
  el('button', { id: 'contents', textContent: 'Contents', title: 'Headings on this page', hidden: headings().length < 3, onclick: () => (outline ? closeOutline() : openOutline()) })))
// In a narrow pane the sidebar covers the page, so it never opens by itself there.
if (wide() && (saved('side') ?? true)) setSide(true, false)
const tuck = () => { if (!wide()) setSide(false, false) }
addEventListener('resize', tuck)
document.addEventListener('mousedown', e => { if (!e.target.closest('#side, #bar')) tuck() })

// ---- Finder: page names first, then pages with the words in them ----
let finder, cameFrom
function closeFinder() {
  if (!finder) return
  finder.remove()
  finder = null
  cameFrom?.focus({ preventScroll: true })
}
function marked(text, words) {
  if (!words.length) return [text]
  const pattern = new RegExp(`(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return text.split(pattern).map((s, i) => (i % 2 ? el('mark', { textContent: s }) : s))
}
function byName(list, words) {
  const q = words.join(' ')
  return list
    .map(([path, title]) => {
      const file = path.split('/').pop().replace(/\.(md|markdown)$/i, '').toLowerCase(), t = title.toLowerCase()
      const all = `${t} ${path.toLowerCase()}`
      if (!words.every(w => all.includes(w))) return null
      let score = 0
      if (file === q || file === q.replaceAll(' ', '-') || t === q) score += 100
      if (t.startsWith(q)) score += 40
      else if (file.startsWith(q.replaceAll(' ', '-'))) score += 2
      score += 10 * words.filter(w => t.includes(w) || file.includes(w)).length
      if (/(^|\/)(logs?|archives?|retired)\//i.test(path)) score -= 20
      // Of two pages that match alike, the shorter title is closer to what was typed.
      return { path, title, score: score - title.length / 10 }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
}
function openFinder() {
  if (finder) return
  hideCard()
  const input = el('input', { placeholder: 'Find a page by name, or by words in it', spellcheck: false })
  const out = el('ul')
  finder = el('div', { id: 'find', onmousedown: e => { if (e.target === finder) closeFinder() } }, el('div', {}, input, out))
  document.body.append(finder)
  cameFrom = document.activeElement
  input.focus()
  let on = 0, asked = 0, timer
  const rows = () => [...out.querySelectorAll('a')]
  const light = n => {
    const all = rows()
    if (!all.length) return
    all[on]?.classList.remove('on')
    on = (n + all.length) % all.length
    all[on].classList.add('on')
    all[on].scrollIntoView({ block: 'nearest' })
  }
  const row = (x, words) => el('li', {}, el('a', { href: urlOf(x.path) },
    ...marked(x.title, words),
    el('span', { className: 'path' }, ...marked(x.path, words)),
    ...(x.text ? [el('span', { className: 'text' }, ...marked(x.text, words))] : [])))
  const head = text => el('li', { className: 'head', textContent: text })
  const draw = async () => {
    const mine = ++asked, words = input.value.toLowerCase().split(/\s+/).filter(Boolean)
    clearTimeout(timer)
    let names
    try {
      const all = await files()
      names = words.length ? byName(all, words)
        : all.filter(([path]) => path !== here).sort((a, b) => b[2] - a[2]).slice(0, 8).map(([path, title]) => ({ path, title }))
    } catch { return out.replaceChildren(head('The reader isn\u2019t answering. Is a Claude Code session open in this folder?')) }
    if (mine !== asked) return
    out.replaceChildren(...(names.length ? [head(words.length ? 'Names' : 'Recently changed'), ...names.map(x => row(x, words))] : []))
    on = 0
    light(0)
    if (words.join('').length < 3) return
    timer = setTimeout(async () => {
      const found = await get('/_search?q=' + encodeURIComponent(input.value)).catch(() => [])
      if (mine !== asked) return
      const had = new Set(names.map(x => x.path)), more = found.filter(x => !had.has(x.path))
      if (more.length) out.append(head('In pages'), ...more.map(x => row(x, words)))
      else if (!names.length) out.replaceChildren(head('Nothing found'))
      if (!names.length) light(0)
    }, 150)
  }
  input.oninput = draw
  draw()
  input.onkeydown = e => {
    if (e.key === 'ArrowDown') light(on + 1)
    else if (e.key === 'ArrowUp') light(on - 1)
    else if (e.key === 'Enter') rows()[on]?.click()
    else return
    e.preventDefault()
  }
}
document.querySelectorAll('button.find').forEach(b => { b.onclick = openFinder })
document.addEventListener('keydown', e => {
  const cmd = isCmd(e), typing = /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable
  if (e.key === 'Escape') { closeOutline(); if (!finder) tuck(); hideCard(); closeFinder() }
  else if ((cmd && (e.key === 'o' || e.key === 'k')) || (e.key === '/' && !typing)) { e.preventDefault(); openFinder() }
  else if (cmd && e.key === '\\') { e.preventDefault(); setSide(!document.body.classList.contains('side')) }
})

// ---- Pages that link here ----
if (here) {
  get('/_links' + pathUrl(here)).then(list => {
    if (!list.length) return
    const rows = list.map(x => el('li', {}, el('a', { className: 'pg', href: urlOf(x.path), textContent: x.title }),
      el('span', { className: 'path', textContent: folderOf(x.path) })))
    const more = rows.splice(15)
    const ul = el('ul', { className: 'rows' }, ...rows)
    const box = el('section', { className: 'back' }, el('h2', { textContent: `Pages that link here (${list.length})` }), ul)
    if (more.length) {
      const b = el('button', { textContent: `Show ${more.length} more`, onclick: () => { ul.append(...more); b.remove() } })
      box.append(b)
    }
    document.querySelector('main').append(box)
  }).catch(() => {})
}
