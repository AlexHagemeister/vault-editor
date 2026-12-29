// Editing a page as plain text: the Edit button or Cmd+E, then Save or Cmd+S.
// The reader refuses a save when the file changed after it was opened, and what
// you typed is kept in this browser until it is saved or thrown away.
// Uses el, base, saved, pathUrl, urlOf, here and hideCard from reader.js, and copy from comments.js.
const editButton = document.getElementById('edit')
const DRAFT = 'draft ' + here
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
  if (editing || !editButton) return
  editing = true
  editButton.disabled = true
  let opened
  try {
    opened = await ask('/_source' + pathUrl(here))
  } catch (err) {
    editing = false
    editButton.disabled = false
    editButton.after(el('span', { className: 'note', role: 'alert', textContent: ' ' + err.message }))
    return
  }
  hideCard()
  const page = document.querySelector('main')
  const was = { y: scrollY, part: scrollY / Math.max(1, document.body.scrollHeight - innerHeight) }
  // `file` is the text in the file as we know it, and `version` says which one that is.
  let file = opened.text, version = opened.version, busy = false
  const draft = saved(DRAFT)
  const area = el('textarea', { spellcheck: true, value: opened.text, ariaLabel: 'The page\u2019s text' })
  const note = el('div', { className: 'note', role: 'status' })
  const save = el('button', { className: 'main', textContent: 'Save', title: 'Cmd+S', onclick: () => put() })
  const box = el('div', { id: 'editor' },
    el('div', { className: 'top' }, el('span', { className: 'path', textContent: here }), save,
      el('button', { textContent: 'Close', onclick: () => leave() })),
    note, area)
  const isChanged = () => area.value !== file
  const say = (text, ...buttons) => note.replaceChildren(text, ...buttons)
  const button = (textContent, onclick) => el('button', { textContent, onclick })
  const forget = () => { try { localStorage.removeItem(base + ' ' + DRAFT) } catch {} }
  const keepDraft = () => { if (isChanged()) saved(DRAFT, { text: area.value, version }); else forget() }
  const done = () => {
    removeEventListener('beforeunload', warn)
    saved('scroll', { here, y: was.y })
    location.reload()
  }
  const throwAway = () => { forget(); done() }
  function leave() {
    if (busy) return
    if (!isChanged()) return throwAway()
    say('You have unsaved changes. ', button('Save them', () => put()), button('Throw them away', throwAway), button('Keep editing', () => { say(''); area.focus() }))
  }
  function warn(e) {
    if (isChanged()) e.preventDefault()
  }
  async function put() {
    if (busy) return
    if (!isChanged()) return done()
    busy = save.disabled = area.readOnly = true
    say('Saving\u2026')
    try {
      await ask('/_save' + pathUrl(here), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: area.value, was: version }),
      })
      forget()
      return done()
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
  function clash() {
    say('Not saved: this file changed after you opened it. Your text is still here. ',
      el('a', { href: urlOf(here), target: '_blank', textContent: 'See the page as it is now' }), ' ', copyMine(),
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
  area.oninput = () => { keepDraft(); if (note.textContent) say('') }
  area.onkeydown = e => {
    if (e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault()
      document.execCommand('insertText', false, '\t')
    }
  }
  editing = { put, leave }
  if (draft && draft.text !== opened.text) {
    area.value = draft.text
    // Saving checks against the version the draft began from, so a file that changed since is noticed.
    version = draft.version
    say('These are your unsaved changes from before. ', button('Throw them away', throwAway))
  } else if (draft) forget()
  scrollTo(0, 0)
  area.focus({ preventScroll: true })
  area.setSelectionRange(0, 0)
  area.scrollTop = was.part * (area.scrollHeight - area.clientHeight)
}

if (editButton) {
  editButton.onclick = startEditing
  if (saved(DRAFT)) editButton.textContent = 'Edit (unsaved changes)'
}
document.addEventListener('keydown', e => {
  if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || !editButton) return
  if (e.key === 'e') { e.preventDefault(); editing ? editing.leave?.() : startEditing() }
  else if (e.key === 's' && editing) { e.preventDefault(); editing.put?.() }
})
// After an edit, come back to where the page was.
const before = saved('scroll')
if (before) {
  try { localStorage.removeItem(base + ' scroll') } catch {}
  if (before.here === here) scrollTo(0, before.y)
}
