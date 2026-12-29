import { expect, mock, test } from 'claude-code/testing'
import { cut, pointed } from '../hooks/links.ts'

const asks = (s: string) => cut(s).flatMap(p => (typeof p === 'string' ? [] : [p.ask]))
const go = (s: string) => pointed(cut(s), ask => (ask.includes('gone') ? null : `<${ask}>`))

test('links that may name a page are found', () => {
  expect(asks('[t](a/b.md) [t](/v/a.md:12) [c](a%20b.md#Top) [m](x.markdown)')).toEqual(['pa/b.md', 'p/v/a.md:12', 'pa%20b.md#Top', 'px.markdown'])
  expect(asks('[`README.md`](README.md) [a](b.md "Title") [p](docs/pic_(1).md) [s](<a b.md>) [s](a b.md)'))
    .toEqual(['pREADME.md', 'pb.md', 'pdocs/pic_(1).md', 'pa b.md', 'pa b.md'])
  expect(asks('[[a]] [[b|words]] [[c#Part]] ![[d]] [[e|]] | [[f\\|x]] |')).toEqual(['wa', 'wb', 'wc#Part', 'wd', 'we', 'wf'])
})
test('they keep their words', () => {
  expect(go('See [`a`](a.md), [[b|these]], ![[c]] and [[d|]].')).toBe('See [`a`](<pa.md>), [these](<wb>), [c](<wc>) and [d](<wd>).')
  expect(go('[x](gone.md) and [[a]]')).toBe('[x](gone.md) and [a](<wa>)')
})
test('everything else is left alone', () => {
  for (const s of ['[w](https://x.y/index.md)', '[c](src/a.ts)', '![i](a.md)', '`[[a]]`', '``[[a]] ` [[b]]``', '```\n[[a]]\n```', '~~~\n[[a]]\n~~~',
    '````\n```\n[[a]]\n```\n````', '- one\n\n  ```md\n  [[a]]\n  ```', '1. ```\n   [[a]]\n   ```', '```\nstill open [[a]]', '[[gone]]']) expect(go(s)).toBe(null)
  expect(go('```x``` is code\n[[b]]')).toBe('```x``` is code\n[b](<wb>)')
  expect(go('```\n[[a]]\n```\n[[b]]')).toBe('```\n[[a]]\n```\n[b](<wb>)')
})

const AT = 'http://localhost:8795/v/'
type Ran = { ran: string[]; toasts: string[] }
function world(on: any, { exitCode = 0, isUp = true } = {}): Ran {
  const seen: Ran = { ran: [], toasts: [] }
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('http.fetch', (_: any, e: any) => {
    if (!isUp) throw new Error('refused')
    const text = e.url.includes('_find') ? JSON.stringify(new URL(e.url).searchParams.getAll('t').map(t => (t === 'pt.md' ? '/v/garden/t.md' : null))) : '{}'
    return { value: { status: 200, ok: true, headers: {}, text } }
  })
  on('process.run', (_: any, e: any) => (seen.ran.push(e.argv.slice(2).join(' ')),
    { value: { exitCode, stdout: JSON.stringify({ at: 'garden', url: AT }), stderr: 'no', isStdoutTruncated: false, isStderrTruncated: false } }))
  on('ui.toast', (_: any, e: any) => (seen.toasts.push(e.text), { value: undefined }))
  on('ui.render', { component: 'AssistantMessage' }, ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>{e.props.text}</Text>
  })
  return seen
}

for (const isUp of [true, false]) {
  test(`a message is drawn with reader links only when the reader is up: ${isUp}`, async ($, on) => {
    mock.clock(on)
    const { ran } = world(on, { isUp, exitCode: isUp ? 0 : 1 })
    await $.session.start({ cwd: '/v/garden', surface: 'desktop', isInteractive: true })
    const raw = 'See [them](t.md) and [this](new.md).'
    for (const surface of ['desktop', 'mobile'] as const) {
      const ui = await $.ui.mount({ plugin: 'vault-editor', component: 'AssistantMessage', requestId: 'm', surface, props: { text: raw, isFirstOfReply: true } } as never)
      let text: string | undefined
      // The first check runs on after the session starts, and a redraw is batched: give them a little real time.
      const end = Date.now() + 300
      while (Date.now() < end && (text === undefined || text === raw)) text = (await ui.find({ type: 'Text' }))?.text
      expect(text).toBe(isUp && surface === 'desktop' ? `See [them](${AT}garden/t.md) and [this](new.md).` : raw)
      await ui.unmount()
    }
    expect(ran).toEqual(['open /v/garden'])
  })
}

for (const [exitCode, runs, notices] of [[1, 3, 1], [3, 1, 0]] as const) {
  test(`it stops trying when the reader won't start: ${exitCode}`, async ($, on) => {
    const clock = mock.clock(on)
    const seen = world(on, { isUp: false, exitCode })
    await $.session.start({ cwd: '/v', surface: 'desktop', isInteractive: true })
    for (let i = 0; i < 6; i++) {
      await clock.advance(60_000)
    }
    expect(seen.ran.length).toBe(runs)
    expect(seen.toasts.length).toBe(notices)
  })
}
