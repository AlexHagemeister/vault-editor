import { expect, mock, test } from 'claude-code/testing'
import { buildIndex, chatLinks } from '../hooks/links.ts'

const PAGES = ['garden/tomatoes.md', 'garden/index.md', 'index.md', 'trips/Coast Walk (2024).md', 'README.md']
const index = buildIndex(PAGES)
const AT = 'http://localhost:8795/sample/'
const at = { root: '/v', cwd: '/v', url: AT }
const go = (s: string, cwd = '/v') => chatLinks(s, index, { ...at, cwd })

test('links to pages go to the reader', () => {
  expect(go('[t](garden/tomatoes.md)')).toBe(`[t](${AT}garden/tomatoes.md)`)
  expect(go('[t](garden/tomatoes.md:12)')).toBe(`[t](${AT}garden/tomatoes.md)`)
  expect(go('[t](/v/garden/tomatoes.md)')).toBe(`[t](${AT}garden/tomatoes.md)`)
  expect(go('[c](trips/Coast%20Walk%20%282024%29.md)')).toBe(`[c](${AT}trips/Coast%20Walk%20%282024%29.md)`)
  expect(go('[[tomatoes|them]] and [[index]] and [[garden/index]]'))
    .toBe(`[them](${AT}garden/tomatoes.md) and [index](${AT}index.md) and [garden/index](${AT}garden/index.md)`)
})
test('a session started in a subfolder links from there, then from the root', () => {
  expect(go('[t](tomatoes.md)', '/v/garden')).toBe(`[t](${AT}garden/tomatoes.md)`)
  expect(go('[r](../README.md)', '/v/garden')).toBe(`[r](${AT}README.md)`)
  expect(go('[t](garden/tomatoes.md)', '/v/garden')).toBe(`[t](${AT}garden/tomatoes.md)`)
  expect(go('[o](../../README.md)', '/v/garden')).toBe(null)
})
test('everything else is left alone', () => {
  for (const s of ['[w](https://x.y/index.md)', '[o](/other/index.md)', '[c](src/a.ts)', '[x](tomatoes.md)',
    '`[[tomatoes]]`', '```\n[[tomatoes]]\n```', '[[no such page]]']) expect(go(s)).toBe(null)
})

for (const up of [true, false]) {
  test(`a message is drawn with reader links only when the reader is up: ${up}`, async ($, on) => {
    mock.clock(on)
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('fs.exists', (_, e) => ({ value: e.path === '/v/.git' }))
    on('http.fetch', (_, e) => {
      if (!up) throw new Error('refused')
      return { value: { status: 200, ok: true, headers: {}, text: e.url.endsWith('_files') ? JSON.stringify(PAGES.map(p => [p, p])) : '{}' } } as never
    })
    const ran: string[] = []
    on('process.run', (_, e) => (ran.push(e.argv.slice(2).join(' ')), { value: { exitCode: up ? 0 : 1, stdout: JSON.stringify({ url: AT }), stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
    on('ui.render', { component: 'AssistantMessage' }, ($, e) => {
      const { Text } = $.ui.resolve(e)
      return <Text>{e.props.text}</Text>
    })
    await $.session.start({ cwd: '/v/garden', surface: 'desktop', isInteractive: true })
    const raw = 'See [them](tomatoes.md).'
    for (const surface of ['desktop', 'mobile'] as const) {
      const ui = await $.ui.mount({ plugin: 'vault-editor', component: 'AssistantMessage', requestId: 'm', surface, props: { text: raw, isFirstOfReply: true } } as never)
      let text: string | undefined
      // The first check runs on after the session starts, and a redraw is batched: give them a little real time.
      const end = Date.now() + 300
      while (Date.now() < end && (text === undefined || text === raw)) text = (await ui.find({ type: 'Text' }))?.text
      expect(text).toBe(up && surface === 'desktop' ? `See [them](${AT}garden/tomatoes.md).` : raw)
      await ui.unmount()
    }
    // The root is the project above the session's folder.
    expect(ran).toEqual(['open /v'])
  })
}
