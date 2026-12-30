// Takes the README's pictures from the real reader, on a copy of sample/.
// Needs Google Chrome and Playwright: npm i --no-save playwright && node docs/pictures/make.mjs
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
const { chromium } = createRequire(path.join(process.cwd(), 'x.js'))('playwright')

const repo = path.resolve(import.meta.dirname, '../..'), tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'pictures-')))
const root = path.join(tmp, 'Notes')
fs.cpSync(path.join(repo, 'sample'), root, { recursive: true })
const env = { ...process.env, VAULT_EDITOR_PORT: '8831', VAULT_EDITOR_HOME: path.join(tmp, 'home') }
const { url } = JSON.parse(execFileSync('python3', [path.join(repo, 'server/reader.py'), 'open', root], { env }))
const b = await chromium.launch({ channel: 'chrome' })
const SIZE = { width: 560, height: 760 }
const wiki = 'wiki/Spaced repetition.md', plan = 'plans/Move the newsletter.md', guide = 'docs/Lantern guide.md'

const frame = (dark, width, height, body) => `<style>
  * { box-sizing: border-box } body { margin: 0; width: ${width}px; height: ${height}px; position: relative; overflow: hidden; font: 15px/1.6 -apple-system, sans-serif;
    background: ${dark ? 'radial-gradient(circle at 75% 20%, #4b3a86, #221c38 65%)' : 'radial-gradient(circle at 75% 20%, #cdbcff, #ece6fb 65%)'} }
  .card { position: absolute; border-radius: 14px; overflow: hidden; box-shadow: 0 24px 60px #0006, 0 0 0 1px ${dark ? '#ffffff1f' : '#0000001a'} } .card img { display: block; width: 100% }
  pre { margin: 0; padding: 26px 28px; font: 13.5px/1.62 ui-monospace, Menlo, monospace; white-space: pre-wrap; background: ${dark ? '#26262b' : '#fbfbfd'}; color: ${dark ? '#a9a9b3' : '#5c5c68'}; height: 100% }
</style>${body}`
const picture = f => `<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">`
const escape = s => s.replace(/[&<]/g, c => ({ '&': '&amp;', '<': '&lt;' })[c])

for (const scheme of ['light', 'dark']) {
  const dark = scheme === 'dark', c = await b.newContext({ viewport: SIZE, deviceScaleFactor: 2, colorScheme: scheme }), p = await c.newPage()
  const go = async f => { await p.goto(url + encodeURI(f)); await p.waitForTimeout(400) }
  const shot = async n => { const f = path.join(tmp, `${n}-${scheme}.png`); await p.screenshot({ path: f }); return f }
  const post = data => p.request.post(url + '_comments', { headers: { Origin: new URL(url).origin }, data })

  await go(wiki)
  const page = await shot('page')
  await p.hover('main a:text("Active recall")')
  await p.waitForTimeout(900)
  const hover = await shot('hover')

  await go(guide)
  await p.locator('main h2:text("How a copy is made")').evaluate(e => scrollTo(0, e.getBoundingClientRect().top + scrollY - 70))
  await p.waitForTimeout(300)
  const myst = await shot('myst')

  await go(wiki)
  await p.keyboard.press('Meta+e')
  await p.click('#editor :text("beat one long one")')
  await p.waitForTimeout(400)
  const edit = await shot('edit')

  await go(plan)
  const file = path.join(root, plan), was = fs.readFileSync(file, 'utf8')
  fs.writeFileSync(file, was.replace('- [ ] Send a test', '- [x] Send a test'))
  await p.waitForTimeout(2300)
  const live = await shot('live')
  fs.writeFileSync(file, was)

  const near = { near: '', section: '', at: 0 }
  await post({ put: [
    { id: 'a', path: plan, raw: 'by the end of March', note: 'Make it April. March is full.', ...near },
    { id: 'b', path: plan, raw: 'Either keep it up for a year', note: 'Let\u2019s do this one. Say who pays.', ...near }] })
  await post({ answers: [{ id: 'a', answer: 'Moved to the end of April, here and in the steps.' }] })
  await go(plan)
  await p.click('#tray button.main')
  await p.waitForTimeout(300)
  const comments = await shot('comments')
  await post({ remove: ['a', 'b'] })
  await c.close()

  const f = await (await b.newContext({ deviceScaleFactor: 2 })).newPage()
  const make = async (name, w, h, body) => {
    await f.setViewportSize({ width: w, height: h })
    await f.setContent(frame(dark, w, h, body))
    await f.screenshot({ path: path.join(tmp, `${name}-${scheme}.png`) })
    spawnSync('cwebp', ['-quiet', '-q', '88', path.join(tmp, `${name}-${scheme}.png`), '-o', path.join(repo, `docs/pictures/${name}-${scheme}.webp`)], { stdio: 'inherit' })
  }
  const raw = escape(fs.readFileSync(path.join(root, wiki), 'utf8'))
  await make('before-after', 1200, 720, `<div class="card" style="left:56px;top:88px;width:520px;height:700px"><pre>${raw}</pre></div>
    <div class="card" style="left:500px;top:44px;width:${SIZE.width + 84}px">${picture(page)}</div>`)
  for (const [name, from] of [['hover', hover], ['live', live], ['edit', edit], ['comments', comments], ['myst', myst]])
    await make(name, 640, 680, `<div class="card" style="left:40px;${name === 'comments' ? 'bottom' : 'top'}:36px;width:560px">${picture(from)}</div>`)
}
await b.close()
execFileSync('pkill', ['-f', path.join(repo, 'server/reader.py') + ' serve'])
fs.rmSync(tmp, { recursive: true })
