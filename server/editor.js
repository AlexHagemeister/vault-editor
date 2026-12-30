// Editing a page: the Edit button or Cmd+E, Save or Cmd+S, then Close. The box the text is in is typing.js, which
// loads when someone edits. Here is what goes around it: the file, its version, drafts, and staying at the same place.
// The reader refuses a save when the file changed after it was opened. Changes in other places are then joined
// with what you typed (join.py), and otherwise you are asked. What you typed is kept in this browser until it is saved or thrown away.
// Uses el, remark, reveal, base, drafts, isCmd, keys, saved, pathUrl, urlOf, here, finder and hideCard from reader.js, and copy, isWriting,
// closeWriter, article, textMap and closeHint from comments.js.
const nonce = document.currentScript.nonce  // which lets the page load typing.js too
const editButton = document.getElementById('edit')
const forgetDraft = id => { try { localStorage.removeItem(`${base} draft ${id}`) } catch {} }
/** Keeps a draft for this tab for as long as the tab is open. False when another tab has it. */
const hold = id => new Promise(answer => navigator.locks.request(`${base} draft ${id}`, { ifAvailable: true }, lock => {
  answer(lock !== null)
  return lock && new Promise(() => {})
}))
const LONGEST = 600_000  // letters. A longer page opens as plain text, which stays quick.
let editing = false

async function ask(url, options) {
  let r
  try {
    r = await fetch(base + url, options)
  } catch {
    throw Object.assign(new Error('The reader isn\u2019t answering. Is a Claude Code session open in this folder?'), { status: 0 })
  }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(data.error ?? `The reader answered ${r.status}.`), { status: r.status })
  return data
}

const loading = {}
/** Loads one of the reader's own scripts, once. */
const load = name => (loading[name] ??= new Promise((done, fail) => {
  document.head.append(el('script', { src: '/' + name, nonce, onload: done, onerror: () => {
    delete loading[name]
    fail(new Error('The editor couldn\u2019t load. Is a Claude Code session open in this folder?'))
  } }))
}))

// ---- The same words in two places: the page, and the text it is drawn from ----
/** Where the letter under a point is, or null. */
function caretAt(x, y) {
  const p = document.caretPositionFromPoint?.(x, y), r = p ? null : document.caretRangeFromPoint?.(x, y)
  const node = p?.offsetNode ?? r?.startContainer
  return node ? { node, offset: p?.offset ?? r.startOffset } : null
}
/** Only the letters and digits of a text, which markdown leaves alone, and where each one is. */
function lettersOf(text) {
  const at = []
  for (const m of text.matchAll(/[\p{L}\p{N}]/gu)) for (let i = 0; i < m[0].length; i++) at.push(m.index + i)
  return { at, text: at.map(i => text[i]).join('') }
}
/** What the page doesn't show as it is written: comments, properties, the marks of lists, addresses, and MyST's names, options and labels. */
const UNSEEN = /<!--[^]*?(?:-->|$(?![^]))|(?<![^])---\n[^]*?\n---$|^[ \t>]*(?:[-*+]|\d+[.)])[ \t]+(?:\[[ xX]\])?|\]\([^()\n]*\)|\{[\w-]+\}|^[ \t]*(?::[\w-]+:.*|\([^\s()]+\)=[ \t]*|%(?!%).*)$/gm
/** A page's text with spaces there, so that words are found across them. Everything else stays where it is. */
const seenOf = text => text.replace(UNSEEN, s => s.replace(/\S/g, ' '))
/** Where the words around `at` in `shown` are in `source`: of several places, the one nearest `part` of the way through. Null when they aren't there. */
function spot(shown, at, source, part) {
  const a = lettersOf(shown), b = lettersOf(source), after = a.at.findIndex(i => i >= at), k = after < 0 ? a.at.length : after
  // The words that follow say it best. An address in between hides them, so then the ones before.
  const sizes = [200, 64, 32, 16, 8], tries = [...sizes.map(n => [k, n]), ...sizes.flatMap(n => [[k - (n >> 1), n], [k - n, n]]), [k, 4], [k - 4, 4]]
  for (const [start, size] of tries) {
    if (start < 0 || start + size > a.at.length) continue
    const words = a.text.slice(start, start + size), guess = part * b.at.length
    let best = -1
    for (let i = b.text.indexOf(words); i >= 0; i = b.text.indexOf(words, i + 1)) if (best < 0 || Math.abs(i - guess) < Math.abs(best - guess)) best = i
    if (best < 0) continue
    if (k - start < size) return b.at[best + k - start]
    const next = k < a.at.length ? b.text.slice(best + size, best + size + 400).indexOf(a.text.slice(k, k + 4)) : -1
    return next < 0 ? b.at[best + size - 1] + 1 : b.at[best + size + next]
  }
  return null
}
/** The letter at `at` in what `textMap` gives of a part of the page: its text node, and how far down the window it is. */
function letterAt(map, at) {
  const i = at === null ? -1 : map.nodes.findLastIndex(([start]) => start <= at)
  if (i < 0) return null
  const [start, node] = map.nodes[i], r = new Range()
  r.setStart(node, at - start)
  r.setEnd(node, Math.min(node.length, at - start + 1))  // with nothing in it, it would be on the line before a wrap
  return { node, get y() { return r.getBoundingClientRect().top } }
}
const TOP = 48  // the bar covers what is above
/** The first words on screen in `root`: { text, at } says which, `part` how far through they are, `y` how far down the window, and
 * `node` and `offset` where they are on the page. */
function wordsOnScreen(root) {
  const { nodes, text } = textMap(root), starts = new Map(nodes.map(([start, node]) => [node, start]))
  const picked = getSelection(), found = (node, offset) => {
    if (!starts.has(node) || offset >= node.length) return null
    const r = new Range()
    r.setStart(node, offset)
    r.setEnd(node, offset + 1)
    const y = r.getBoundingClientRect().top, at = starts.get(node) + offset
    return y >= TOP && y < innerHeight - 40 ? { text, at, part: at / text.length, y, node, offset } : null
  }
  if (!picked.isCollapsed) {  // someone who selected a word wants to change that one
    const r = picked.getRangeAt(0), got = found(r.startContainer, r.startOffset)
    if (got) return got
  }
  const x = root.getBoundingClientRect().left + parseFloat(getComputedStyle(root).paddingLeft) + 1
  // Plain text first: what is drawn as a piece only lines up as a whole.
  for (const skip of ['pre, table, .callout, .formula, math, details, .fig, .tabs, .box', 'math']) {
    for (let y = TOP; y < innerHeight - 40; y += 6) {
      for (const dx of [0, 45, 90]) {
        const c = caretAt(x + dx, y)
        if (c?.node.nodeType !== 3 || c.node.parentElement.closest(skip + ', main > h1:not([id])')) continue
        const got = found(c.node, c.offset)
        if (got) return got
      }
    }
  }
  return null
}

async function startEditing() {
  if (editing || !editButton || isWriting()) return
  editing = true
  editButton.disabled = true
  let opened, draft, isElsewhere = false
  try {
    [opened] = await Promise.all([ask('/_source' + pathUrl(here)), load('_codemirror.js').then(() => load('_typing.js'))])
  } catch (err) {
    editing = false
    editButton.disabled = false
    remark(err.message)
    return
  }
  for (const d of drafts().filter(d => d.path === here)) {
    if (await hold(d.id)) { draft = d; break }
    isElsewhere = true
  }
  const id = draft?.id ?? crypto.randomUUID()
  if (!draft) await hold(id)
  hideCard()
  closeWriter()
  // `file` is the text in the file as we know it, and `version` says which one that is.
  let file = opened.text, version = opened.version, busy = false
  const isDraft = draft && draft.text !== opened.text, text = isDraft ? draft.text : opened.text
  const note = el('div', { className: 'note', role: 'status' }), panel = el('div')
  const save = el('button', { textContent: 'Save', title: keys('S'), onclick: () => put() })
  const kind = el('button', { onclick: async () => { kind.disabled = true; await area.toggle(); kind.disabled = false; saved('plain', area.isPlain); drawKind() } })
  const drawKind = () => {
    kind.textContent = area.isPlain ? 'Show as a page' : 'Plain text'
    kind.title = area.isPlain ? 'Edit the page as it looks' : 'Edit the file\u2019s text as it is written'
    document.body.classList.toggle('plain', area.isPlain)
  }
  const changed = () => {
    if (!isChanged()) theirs.remove()  // there is nothing left to choose between
    if (canGo || !isChanged()) mention('')
    keepDraft()
    if (!isChanged()) look().catch(() => {})  // the file may have changed while there was something to save
  }
  // The page's name and the title above its text stay where they are, and so do the links under it.
  const title = article.querySelector(':scope > h1:not([id])'), box = el('div', { id: 'editor' })
  const area = await openTyping({
    text, panel, isPlain: !!saved('plain') || text.length > LONGEST, changed,
    above: parseFloat(getComputedStyle(title ?? article.querySelector('.path')).marginBottom) || 0,
    draw: asked => ask('/_draw' + pathUrl(here), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(asked) }),
  })
  box.append(area.dom)
  const tools = el('div', { id: 'tools' }, el('div', {}, kind, el('button', { textContent: 'Close', title: keys('E'), onclick: () => leave() }), save), note, panel)
  const isChanged = () => area.value !== file
  // A message that can be missed goes when the person types again. The others wait to be settled.
  let canGo = true, fading
  const say = (text, ...buttons) => {
    canGo = false
    clearTimeout(fading)
    note.classList.remove('gone')
    note.replaceChildren(text, ...buttons)
  }
  const mention = (text, ...buttons) => { say(text, ...buttons); canGo = true }
  const button = (textContent, onclick, className = '') => el('button', { textContent, onclick, className })
  const forget = () => forgetDraft(id)
  /** Save stands out only while there is something to save. */
  const drawSave = () => save.classList.toggle('main', isChanged())
  const keepDraft = () => {
    drawSave()
    if (!isChanged()) forget()
    // With the text it began from, to join it with what changes in the file. A browser with little room left keeps what was typed.
    else if (saved('draft ' + id, { path: here, text: area.value, version, file }) === null
      && saved('draft ' + id, { path: here, text: area.value, version }) === null) mention('This browser can\u2019t keep a copy of what you type, so save before you leave this page.')
  }
  const done = () => {
    removeEventListener('beforeunload', warn)
    const at = wordsOnScreen(area.dom)
    // Near the words, since a long page has more of them.
    if (at) saved('scroll', { here, y: at.y, text: at.text.slice(Math.max(0, at.at - 150), at.at + 150), at: Math.min(150, at.at), part: area.top / Math.max(1, area.value.length) })
    else saved('scroll', { here, scroll: scrollY })
    history.scrollRestoration = 'manual'  // or the browser puts the page back at its top
    location.reload()
  }
  const throwAway = () => { forget(); done() }
  function leave() {
    if (busy) return
    if (!isChanged()) return throwAway()
    mention('You have unsaved changes. ', button('Save and close', async () => { if (await put() && !isChanged()) done() }), button('Keep editing', () => { say(''); area.focus() }), button('Throw them away', throwAway, 'risky'))
  }
  function warn(e) {
    if (isChanged()) e.preventDefault()
  }
  const unlock = () => {
    busy = save.disabled = area.readOnly = false
    area.focus()  // the button that was pressed has lost it
  }
  const send = (to, data) => ask(to + pathUrl(here), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  /** What was typed, together with what changed in the file since. Fails when both changed the same place. */
  const join = () => send('/_join', { text: area.value, began: file, was: version })
  /** Saves. True when there is nothing more to say about it. */
  async function put() {
    if (busy) return
    if (!isChanged()) { area.focus(); return mention('Nothing to save.') }
    busy = save.disabled = area.readOnly = true
    say('Saving\u2026')
    try {
      const sent = area.value
      let joined, now
      for (let tries = 0; !now; tries++) {
        try {
          now = await send('/_save', { text: joined?.text ?? sent, was: joined?.version ?? version })
        } catch (err) {
          if (err.status !== 409 || tries > 2) throw err
          // Again from what was typed, if the file has changed once more. When it can't be joined, for whatever reason, the person is asked.
          joined = await join().catch(() => { throw err })
        }
      }
      file = joined?.text ?? sent
      version = now.version
      const isJoined = !!joined?.changes.length
      if (isJoined) await area.join(joined.changes, file)
      unlock()
      keepDraft()
      theirs.remove()
      if (isJoined) return mention('Saved, together with what changed in the file meanwhile.')
      mention('Saved.')
      fading = setTimeout(() => note.classList.add('gone'), 2000)
      return true
    } catch (err) {
      unlock()
      if (err.status === 409) clash()
      else say(`Not saved. ${err.message} Your text is still here. `, copyMine())
    }
  }
  const copyMine = () => {
    const b = button('Copy my text', async () => { b.textContent = (await copy(area.value)) ? 'Copied' : 'Could not copy' })
    return b
  }
  /** The file changed on disk, maybe by Claude. Nothing is lost until the person picks. */
  const theirs = el('pre', { className: 'theirs', tabIndex: 0, role: 'region', ariaLabel: 'The file as it is now' })
  /** Shows the file, with the lines that aren't in the box marked. */
  function compare(text) {
    const mine = new Set(area.value.split('\n'))
    theirs.replaceChildren(...text.split('\n').map(line => el(mine.has(line) ? 'span' : 'mark', { textContent: line + '\n' })))
    note.after(theirs)
    theirs.scrollTop = (theirs.querySelector('mark')?.offsetTop ?? 0) - 40
  }
  /** Asks right away when the file's changes touch what was typed, and otherwise says that Save keeps both. */
  async function meet(why, both) {
    const known = version, isApart = await join().then(() => true, () => false)
    if (busy || version !== known) return  // a save was quicker, and has said what it did
    if (!isApart) return clash(why)
    theirs.remove()
    both()
  }
  function clash(why = 'Not saved: this file changed after you opened it.') {
    theirs.remove()
    /** Takes the file as it is now for the one the box began from, and goes on. */
    const onto = next => async () => {
      let now
      try { now = await ask('/_source' + pathUrl(here)) } catch (err) { return say(`${err.message} Your text is still here. `, copyMine()) }
      file = now.text
      version = now.version
      theirs.remove()
      next()
    }
    const show = button('Show the file as it is now', async () => {
      if (theirs.isConnected) theirs.remove()
      else try { compare((await ask('/_source' + pathUrl(here))).text) } catch (err) { return say(`${err.message} `, copyMine()) }
      show.textContent = theirs.isConnected ? 'Hide the file' : 'Show the file as it is now'
    })
    say(why + ' Your text is still here. ', show, copyMine(),
      button('Use the file\u2019s version', onto(() => {
        area.replace(file)
        keepDraft()
        mention(`This is the file\u2019s version. ${keys('Z')} brings yours back, and saving then replaces the file\u2019s.`)
        area.focus()
      })),
      button('Save mine over it', onto(put)))
  }

  // Where the person is, right before the page changes over.
  const y = scrollY, words = wordsOnScreen(article)
  // In a table or a figure, which the editor draws whole, their place in it is what to go by.
  const block = words && [...article.children].find(e => e.contains(words.node)), own = block && textMap(block)
  const inBlock = own && own.nodes.find(([, node]) => node === words.node)[0] + words.offset
  const inPiece = piece => {
    if (!own) return null
    const map = textMap(piece)
    return letterAt(map, map.text === own.text ? inBlock : spot(own.text, inBlock, map.text, inBlock / own.text.length))?.y
  }
  closeHint()
  document.body.classList.add('editing')
  for (const e of [...article.childNodes]) if (e !== title && !(e.matches?.('.path, .back'))) e.remove()
  article.querySelector(':scope > .path').after(...(title ? [title] : []), box)
  document.body.append(tools)
  drawKind()
  drawSave()
  addEventListener('beforeunload', warn)
  // Called when the file may have changed under the editor. Speaks up once for each change.
  let told = opened.version
  async function look() {
    if (busy) return
    const known = version, now = await ask('/_source' + pathUrl(here))
    // A save may have finished in the meantime, and then this answer is the older one.
    if (busy || version !== known || now.version === version || (now.version === told && isChanged())) return
    if (isChanged()) {
      told = now.version
      return meet('This file changed while you were editing.', () => mention('This file changed too, in another place. Save keeps both.'))
    }
    const joined = await join().catch(() => null), next = joined ?? now  // a very long page can't be joined
    // Right before the box changes: someone may have typed or saved by then. What is in the file comes first, or it would be taken for typing.
    const take = () => {
      if (busy || version !== known || isChanged()) return false
      file = next.text
      version = next.version
      return true
    }
    if (joined) {
      if (!(await area.join(joined.changes, joined.text, take))) return look()
    } else if (take()) area.value = file
    else return look()
    mention('This file changed, so this is its new text.')
  }
  editing = { put, leave, look }
  if (isDraft) {
    // Saving checks against the version the draft began from, so a file that changed since is noticed.
    version = draft.version
    const from = 'These are your unsaved changes from before. ', away = button('Throw them away', throwAway, 'risky')
    if (version === opened.version) say(from, away)
    else {
      file = draft.file ?? file
      meet('This file changed after you began these edits.', () => say(from + 'The file changed since, in another place. Save keeps both. ', away))
    }
  } else {
    forget()
    if (isElsewhere) mention('This page has unsaved changes in another tab too.')
  }
  // Start at the words that were on screen, and keep them where they were, so that what is typed goes where the person is looking.
  const top = text.match(/^---\n[^]*?\n---[ \t]*\n+/)?.[0].length ?? 0
  const at = words && spot(words.text, words.at, seenOf(text), words.part)
  area.cursor = at ?? (y < 50 ? top : text.indexOf('\n', y / Math.max(1, document.body.scrollHeight) * text.length) + 1)
  if (at !== null && y > 0) area.pin(at, words.y, inPiece)
  area.focus()
}

if (editButton) {
  editButton.onclick = startEditing
  editButton.title = `Edit this page (${keys('E')})`
  if (drafts().some(d => d.path === here)) {
    editButton.append(el('span', { textContent: ' (unsaved changes)' }))
    editButton.title += '. It has unsaved changes.'
  }
}
document.addEventListener('keydown', e => {
  if (!isCmd(e) || e.shiftKey || !editButton || finder) return
  if (e.key === 'e') { e.preventDefault(); editing ? editing.leave?.() : startEditing() }
  else if (e.key === 's' && editing) { e.preventDefault(); editing.put?.() }
})
// After an edit, come back to where the page was.
const before = saved('scroll')
if (before) {
  try { localStorage.removeItem(base + ' scroll') } catch {}
  if (before.here === here) {
    const map = textMap(), letter = letterAt(map, before.text ? spot(before.text, before.at, map.text, before.part) : null)
    if (!letter) scrollTo(0, before.scroll ?? before.part * document.body.scrollHeight)
    else {
      reveal(letter.node.parentElement)
      scrollBy(0, letter.y - before.y)
    }
  }
  addEventListener('load', () => setTimeout(() => { history.scrollRestoration = 'auto' }))
}

// ---- Unsaved changes in this folder, on its front page, even when the file they were for is gone ----
if (!here) {
  const rows = drafts().map(({ id, path, text }) => {
    const b = el('button', { textContent: 'Copy', onclick: async () => { b.textContent = (await copy(text)) ? 'Copied' : 'Could not copy' } })
    const row = el('li', {}, el('a', { className: 'pg', href: urlOf(path), textContent: path }), ' ', b, ' ',
      el('button', { textContent: 'Throw away', onclick: () => { forgetDraft(id); row.remove() } }))
    return row
  })
  if (rows.length) document.querySelector('main h2')?.before(el('h2', { textContent: 'Unsaved changes' }), el('ul', { className: 'rows' }, ...rows))
}
