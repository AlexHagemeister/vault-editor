// The card that asks for a star or a coffee. It is only in the page when it is time to ask (favor.py).
// Uses ask from editor.js.
{
  const card = document.getElementById('favor'), note = card.querySelector('.note')
  const send = what => ask('/_favor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: what }) })
  // It waits until the page has been read for a bit. Once it was seen it counts as snoozed, so it doesn't follow anyone around.
  let read = 0
  const wait = setInterval(() => {
    if (document.hidden || editing || writer || ++read < 60) return
    clearInterval(wait)
    card.hidden = false
    send('snooze').catch(() => {})
  }, 1000)
  card.onclick = async e => {
    const what = e.target.dataset.do
    if (!what) return
    try {
      await send(what)
      if (what === 'star' || what === 'coffee') {
        note.textContent = 'Thank you! It\u2019s open in your browser. This won\u2019t ask again.'
        setTimeout(() => card.remove(), 8000)
      } else card.remove()
    } catch (err) {
      note.textContent = err.message
    }
  }
}
