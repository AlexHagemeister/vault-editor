// The card that asks for a star or a coffee. It is only in the page when it is time to ask (favor.py).
// Uses ask from editor.js.
{
  const card = document.getElementById('favor'), note = card.querySelector('.note')
  const send = what => ask('/_favor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: what }) })
  // It waits until the page has been read for a bit, and asks again whether it may come up.
  let read = 0
  const wait = setInterval(() => {
    if (document.hidden || editing || writer || ++read < 60) return
    clearInterval(wait)
    send('seen').then(({ may }) => { card.hidden = !may }, () => {})
  }, 1000)
  card.onclick = async e => {
    const what = e.target.dataset.do
    if (!what || card.inert) return
    card.inert = true
    try {
      await send(what)
      if (what === 'star' || what === 'coffee') {
        note.textContent = 'Thank you! It\u2019s open in your browser. This won\u2019t ask again.'
        card.inert = false
        setTimeout(() => card.remove(), 8000)
      } else card.remove()
    } catch (err) {
      note.textContent = err.message
      card.inert = false
    }
  }
}
