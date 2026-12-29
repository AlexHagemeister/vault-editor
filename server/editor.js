// Editing a page as plain text: the Edit button or Cmd+E, Save or Cmd+S, then Close.
// The reader refuses a save when the file changed after it was opened, and what
// you typed is kept in this browser until it is saved or thrown away.
// Uses el, base, drafts, isCmd, keys, saved, pathUrl, urlOf, here, finder and hideCard from reader.js, and copy, isWriting and
// closeWriter from comments.js.
const editButton = document.getElementById('edit')
const forgetDraft = id => { try { localStorage.removeItem(`${base} draft ${id}`) } catch {} }
/** Keeps a draft for this tab for as long as the tab is open. False when another tab has it. */
const hold = id => new Promise(answer => navigator.locks.request(`${base} draft ${id}`, { ifAvailable: true }, lock => {
  answer(lock !== null)
  return lock && new Promise(() => {})
}))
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

async function startEditing() {
  if (editing || !editButton || isWriting()) return
  editing = true
  editButton.disabled = true
  let opened, draft, isElsewhere = false
  try {
    opened = await ask('/_source' + pathUrl(here))
  } catch (err) {
    editing = false
    editButton.disabled = false
    editButton.parentElement.querySelector('.note')?.remove()
    editButton.after(el('span', { className: 'note', role: 'alert', textContent: ' ' + err.message }))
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
  const page = document.querySelector('main')
  const was = { y: scrollY, part: scrollY / Math.max(1, document.body.scrollHeight - innerHeight) }
  // `file` is the text in the file as we know it, and `version` says which one that is.
  let file = opened.text, version = opened.version, busy = false
  const area = el('textarea', { spellcheck: true, value: opened.text, ariaLabel: 'The page\u2019s text. Shift+Tab leaves this box.' })
  const note = el('div', { className: 'note', role: 'status' })
  const save = el('button', { className: 'main', textContent: 'Save', title: keys('S'), onclick: () => put() })
  const box = el('div', { id: 'editor' },
    el('div', { className: 'top' }, el('span', { className: 'path', textContent: here }), save,
      el('button', { textContent: 'Close', onclick: () => leave() })),
    note, area)
  const isChanged = () => area.value !== file
  // A message that can be missed goes when the person types again. The others wait to be settled.
  let canGo = true
  const say = (text, ...buttons) => { canGo = false; note.replaceChildren(text, ...buttons) }
  const mention = (text, ...buttons) => { say(text, ...buttons); canGo = true }
  const button = (textContent, onclick) => el('button', { textContent, onclick })
  const forget = () => forgetDraft(id)
  const keepDraft = () => {
    if (!isChanged()) forget()
    else if (saved('draft ' + id, { path: here, text: area.value, version }) === null) mention('This browser can\u2019t keep a copy of what you type, so save before you leave this page.')
  }
  const done = () => {
    removeEventListener('beforeunload', warn)
    saved('scroll', { here, y: was.y })
    history.scrollRestoration = 'manual'  // or the browser puts the page back at its top
    location.reload()
  }
  const throwAway = () => { forget(); done() }
  function leave() {
    if (busy) return
    if (!isChanged()) return throwAway()
    mention('You have unsaved changes. ', button('Save and close', async () => { if (await put()) done() }), button('Throw them away', throwAway), button('Keep editing', () => { say(''); area.focus() }))
  }
  function warn(e) {
    if (isChanged()) e.preventDefault()
  }
  async function put() {
    if (busy) return
    if (!isChanged()) return mention('Nothing to save.')
    busy = save.disabled = area.readOnly = true
    say('Saving\u2026')
    try {
      const sent = area.value
      const now = await ask('/_save' + pathUrl(here), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sent, was: version }),
      })
      file = sent
      version = now.version
      busy = save.disabled = area.readOnly = false
      forget()
      theirs.remove()
      mention('Saved.')
      return true
    } catch (err) {
      busy = save.disabled = area.readOnly = false
      if (err.status === 409) clash()
      else say(`Not saved. ${err.message} Your text is still here. `, copyMine())
    }
  }
  const copyMine = () => {
    const b = button('Copy my text', async () => { b.textContent = (await copy(area.value)) ? 'Copied' : 'Could not copy' })
    return b
  }
  /** The file changed on disk, maybe by Claude. Nothing is lost until the person picks. */
  const theirs = el('textarea', { readOnly: true, className: 'theirs', ariaLabel: 'The file as it is now' })
  function clash(why = 'Not saved: this file changed after you opened it.') {
    say(why + ' Your text is still here. ',
      button('Show the file as it is now', async () => {
        try { theirs.value = (await ask('/_source' + pathUrl(here))).text } catch (err) { return say(`${err.message} `, copyMine()) }
        note.after(theirs)
      }), copyMine(),
      button('Replace it with mine', async () => {
        try {
          const now = await ask('/_source' + pathUrl(here))
          file = now.text
          version = now.version
        } catch (err) { return say(`Not saved. ${err.message} `, copyMine()) }
        put()
      }))
  }

  document.body.classList.add('editing')
  page.replaceChildren(box)
  addEventListener('beforeunload', warn)
  area.oninput = () => { if (canGo) mention(''); keepDraft() }
  area.onkeydown = e => {
    if (e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault()
      document.execCommand('insertText', false, '\t')
    }
  }
  // Called when the file may have changed under the editor. Speaks up once for each change.
  let told = opened.version
  async function look() {
    if (busy) return
    const known = version, now = await ask('/_source' + pathUrl(here))
    // A save may have finished in the meantime, and then this answer is the older one.
    if (busy || version !== known || now.version === version || now.version === told) return
    told = now.version
    if (isChanged()) return clash('This file changed while you were editing.')
    const at = [area.selectionStart, area.selectionEnd, area.scrollTop]
    area.value = file = now.text
    version = now.version
    area.setSelectionRange(at[0], at[1])
    area.scrollTop = at[2]
    mention('This file changed, so this is its new text.')
  }
  editing = { put, leave, look }
  if (draft && draft.text !== opened.text) {
    area.value = draft.text
    // Saving checks against the version the draft began from, so a file that changed since is noticed.
    version = draft.version
    if (version === opened.version) say('These are your unsaved changes from before. ', button('Throw them away', throwAway))
    else clash('This file changed after you began these edits.')
  } else {
    forget()
    if (isElsewhere) mention('This page has unsaved changes in another tab too.')
  }
  scrollTo(0, 0)
  area.focus({ preventScroll: true })
  // Start at the text that was on screen, so that what is typed goes where the person is looking.
  const top = opened.text.match(/^---\n[^]*?\n---[ \t]*\n+/)?.[0].length ?? 0
  const at = was.y < 50 ? top : area.value.indexOf('\n', was.part * area.value.length) + 1
  area.setSelectionRange(at, at)
  area.scrollTop = was.y < 50 ? 0 : was.part * (area.scrollHeight - area.clientHeight)
}

if (editButton) {
  editButton.onclick = startEditing
  editButton.title = `Edit this page (${keys('E')})`
  if (drafts().some(d => d.path === here)) editButton.textContent = 'Edit (unsaved changes)'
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
  if (before.here === here) scrollTo(0, before.y)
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
