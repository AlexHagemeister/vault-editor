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
type Ran = { ran: string[]; toasts: string[]; posted: any[]; comments: any[]; isUp: boolean; root?: string }
function world(on: any, { exitCode = 0, isUp = true, opening = async (_: string) => {} } = {}): Ran {
  const seen: Ran = { ran: [], toasts: [], posted: [], comments: [], isUp }
  on('session.start', (_: any, e: any) => (seen.root ??= e.cwd, { cwd: e.cwd }))
  on('session.root', () => ({ value: seen.root }))
  on('http.fetch', (_: any, e: any) => {
    if (!seen.isUp) throw new Error('refused')
    if (e.url.endsWith('_comments')) {
      if ((e.init ?? e).body) seen.posted.push([(e.init ?? e).headers.Origin, JSON.parse((e.init ?? e).body)])
      return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify({ comments: seen.comments, text: 'the comments', missing: ['9'] }) } }
    }
    const text = e.url.includes('_find') ? JSON.stringify(new URL(e.url).searchParams.getAll('t').map(t => (t === 'pt.md' ? '/v/garden/t.md' : null))) : '{}'
    return { value: { status: 200, ok: true, headers: {}, text } }
  })
  on('process.run', async (_: any, e: any) => (seen.ran.push(e.argv.slice(2).join(' ')), await opening(e.argv.at(-1)),
    { value: { exitCode, stdout: JSON.stringify(e.argv.at(-1) === '/spare' ? { at: '', url: 'http://localhost:8795/spare/' } : { at: 'garden', url: AT }), stderr: 'no', isStdoutTruncated: false, isStderrTruncated: false } }))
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

test('Claude hears of comments once, reads them, and answers them', async ($, on) => {
  mock.clock(on)
  const seen = world(on)
  const notes: (readonly string[] | undefined)[] = []
  on('tool.register', (_: any, e: any) => ({ value: { tool: `mcp__vault-editor__${e.name}` } }))
  on('prompt.submit', (_: any, e: any) => (notes.push(e.context), { text: e.text }))
  await $.session.start({ cwd: '/v/garden', surface: 'desktop', isInteractive: true })
  await new Promise(done => setTimeout(done, 200))
  const say = async (text: string) => (await $.prompt.submit({ text } as never), notes.at(-1)?.join() ?? '')
  expect(await say('hi')).toBe('')
  seen.comments = [{ id: '1', path: 'a.md', note: 'x' }, { id: '2', path: 'b.md', note: 'y', answer: 'Done.' }]
  expect(await say('take a look')).toContain('1 open comment in Vault Editor, on "a.md".')
  expect(await say('and now?')).toBe('')
  const read = await $.tool.call({ tool: 'mcp__vault-editor__read_comments' } as never) as any
  expect(read.result).toContain('the comments')
  const answered = await $.tool.call({ tool: 'mcp__vault-editor__answer_comments', answers: [{ id: '1', answer: 'Fixed.' }] } as never) as any
  expect(answered.result).toContain('Answered 0. 1 still open. The user changed or removed these')
  expect(seen.posted).toEqual([['http://localhost:8795', { answers: [{ id: '1', answer: 'Fixed.' }] }]])
  // One fewer is not news, and a new one is.
  seen.comments = [{ id: '3', path: 'a.md', note: 'x' }, { id: '4', path: 'a.md', note: 'x' }]
  expect(await say('more')).toContain('2 open comments')
  seen.comments = [seen.comments[0]]
  expect(await say('yes, option B')).toBe('')
  // A reply is, though the comment was there before.
  seen.comments = [{ id: '5', path: 'a.md', note: 'Not yet', turns: [{ note: 'x', answer: 'Fixed.' }] }]
  expect(await say('look again')).toContain('1 open comment')
})

test('Claude is told why the comments cannot be read', async ($, on) => {
  mock.clock(on)
  world(on, { isUp: false, exitCode: 1 })
  on('tool.register', (_: any, e: any) => ({ value: { tool: `mcp__vault-editor__${e.name}` } }))
  await $.session.start({ cwd: '/v', surface: 'desktop', isInteractive: true })
  const read = await $.tool.call({ tool: 'mcp__vault-editor__read_comments' } as never) as any
  expect(JSON.stringify(read)).toContain('There may be some')
})

test('a reader that came back is used at once', async ($, on) => {
  mock.clock(on)
  const seen = world(on, { isUp: false })
  on('tool.register', (_: any, e: any) => ({ value: { tool: `mcp__vault-editor__${e.name}` } }))
  await $.session.start({ cwd: '/v/garden', surface: 'desktop', isInteractive: true })
  await new Promise(done => setTimeout(done, 200))
  seen.isUp = true
  seen.comments = [{ id: '1', path: 'a.md', note: 'x' }]
  const read = await $.tool.call({ tool: 'mcp__vault-editor__read_comments' } as never) as any
  expect(read.result).toContain('the comments')
})

test('links follow a session that the app moves to another folder', async ($, on) => {
  mock.clock(on)
  const seen = world(on)
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }))
  await $.session.start({ cwd: '/spare', surface: null, isInteractive: false })
  await new Promise(done => setTimeout(done, 100))
  seen.root = '/v/garden'
  await $.prompt.submit({ text: 'hi' } as never)
  const ui = await $.ui.mount({ plugin: 'vault-editor', component: 'AssistantMessage', requestId: 'm', surface: 'desktop', props: { text: '[t](t.md)', isFirstOfReply: true } } as never)
  expect((await ui.find({ type: 'Text' }))?.text).toBe(`[t](${AT}garden/t.md)`)
  await ui.unmount()
  expect(seen.ran).toEqual(['open /spare', 'open /v/garden'])
})

const linked = (requestId: string) => ({ plugin: 'vault-editor', component: 'AssistantMessage', requestId, surface: 'desktop', props: { text: '[t](t.md)', isFirstOfReply: true } }) as never
const wait = (ms: number) => new Promise(done => setTimeout(done, ms))

for (const exitCode of [0, 3]) {
  test(`a message drawn after a move is drawn again, with nothing sent: ${exitCode}`, async ($, on) => {
    const clock = mock.clock(on)
    const seen = world(on, { exitCode })
    await $.session.start({ cwd: '/spare', surface: null, isInteractive: false })
    await wait(100)
    seen.root = '/v/garden'
    const all = [await $.ui.mount(linked('a')), await $.ui.mount(linked('b')), await $.ui.mount(linked('c'))]
    await clock.advance(1)
    await wait(200)
    for (const ui of all) {
      expect((await ui.find({ type: 'Text' }))?.text).toBe(exitCode ? '[t](t.md)' : `[t](${AT}garden/t.md)`)
      await ui.unmount()
    }
    expect(seen.ran).toEqual(['open /spare', 'open /v/garden'])
  })
}

test('a folder that fails late does not turn off the one after it', async ($, on) => {
  const clock = mock.clock(on)
  const seen = world(on, { opening: async f => { if (f === '/spare') { await wait(200); throw new Error('late') } } })
  await $.session.start({ cwd: '/spare', surface: null, isInteractive: false })
  seen.root = '/v/garden'
  const ui = await $.ui.mount(linked('a'))
  await clock.advance(1)
  await wait(400)
  expect((await ui.find({ type: 'Text' }))?.text).toBe(`[t](${AT}garden/t.md)`)
  await ui.unmount()
})

test('a slow reader does not hold up a message', async ($, on) => {
  const clock = mock.clock(on)
  const seen = world(on, { opening: f => (f === '/spare' ? Promise.resolve() : new Promise(() => {})) })
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }))
  await $.session.start({ cwd: '/spare', surface: null, isInteractive: false })
  await wait(100)
  seen.root = '/v/garden'
  let isSent = false
  const sent = $.prompt.submit({ text: 'hi' } as never).then(() => (isSent = true))
  await wait(100)
  expect(isSent).toBe(false)
  await clock.advance(1_000)
  await sent
  expect(isSent).toBe(true)
})
