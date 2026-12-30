// Run: node --test tests/changes.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// The part of changes.js that takes a page apart and compares.
const all = readFileSync(new URL('../server/changes.js', import.meta.url), 'utf8')
const from = (a, b) => all.slice(all.indexOf(a), all.indexOf(b))
const { piecesOf, compare, asSeen, asDrawnNow, withSave, wordChanges, differences } = new Function('base',
  from('const PIECE', '// ---- The marks') + 'return { piecesOf, compare, asSeen, asDrawnNow, withSave, wordChanges, differences }')('/v')
const page = s => s.split('/').filter(Boolean).map(text => ({ look: text, text, tag: 'p', links: '' }))
const words = some => some.map(p => p.text).join('/')
/** What is marked: +new, -gone, >moved, and old=new for a change. */
const marked = (a, b) => compare(page(a), page(b)).filter(p => !p.stays && !p.to)
  .map(p => (p.isOld ? '-' : p.was ? p.was.text + '=' : p.from ? '>' : '+') + p.text).join('/')

test('what changed is told apart', () => {
  assert.equal(marked('a/b/c', 'a/b/c'), '')
  assert.equal(marked('a/b 1 x/c', 'a/b 2 x/c'), 'b 1 x=b 2 x')
  assert.equal(marked('a/b/c', 'a/c'), '-b')
  assert.equal(marked('a/c', 'a/b/c'), '+b')
  assert.equal(marked('a/b/c/d', 'b/c/a/d'), '>a')
  assert.equal(marked('a/the red door/c', 'a/quite new/more/the blue door/c'), '+quite new/+more/the red door=the blue door')
  assert.equal(marked('', 'a'), '+a')
  assert.equal(marked('a/b', ''), '-a/-b')
  assert.equal(marked('x/x/x', 'x/x'), '-x')
})
test('what was seen and what was not make up the page as the person knows it', () => {
  let n = 7
  const any = k => (n = (n * 48271) % 2147483647) % k
  const some = () => Array.from({ length: any(14) }, () => 'abcdefgh'[any(8)] + ' ' + any(3)).join('/')
  for (let i = 0; i < 3000; i++) {
    const a = some(), b = some(), row = compare(page(a), page(b))
    assert.equal([...asSeen(row).map(p => p.text)].sort().join('/'), a.split('/').sort().join('/').replace(/^\//, ''))
    for (const p of row) p.seen = true
    assert.equal(words(asSeen(row)), b)
    // Nothing is missed: with every difference it says, one row becomes the other.
    const x = a.split('/'), y = b.split('/'), out = []
    let at = 0
    for (const [i1, i2, j1, j2] of differences(x, y)) { out.push(...x.slice(at, i1), ...y.slice(j1, j2)); at = i2 }
    assert.equal([...out, ...x.slice(at)].join('/'), b)
  }
})
test('the person\u2019s own saves are no news, and what Claude did before them still is', () => {
  const after = (seen, was, now) => words(withSave(page(seen), page(was), page(now)))
  assert.equal(after('a/b/c', 'a/b/c', 'a/mine/c'), 'a/mine/c')
  assert.equal(after('a/b/c', 'claude/b/c', 'claude/b/mine'), 'a/b/mine')
  assert.equal(after('a/b/c', 'a/b claude/c', 'a/b claude and me/c'), 'a/b/c')
  assert.equal(after('a/b/c', 'a/b/c', 'a/c'), 'a/c')
  assert.equal(after('a/b/c', 'a/c', 'a/c/mine'), 'a/b/c/mine')
})

// ---- Real pages, as render.py draws them, in as much of a page as piecesOf needs ----
class Text { nodeType = 3; constructor(data) { this.data = data } }
class Element {
  nodeType = 1; childNodes = []
  constructor(name, attrs) { this.localName = name; this.attrs = attrs }
  get children() { return this.childNodes.filter(x => x.nodeType === 1) }
  get previousElementSibling() { const all = this.parentElement.children; return all[all.indexOf(this) - 1] ?? null }
  get title() { return this.attrs.title ?? '' }
  get alt() { return this.attrs.alt ?? '' }
  hasAttribute(a) { return a in this.attrs }
  getAttribute(a) { return this.attrs[a] ?? null }
  matches(some) {
    return some.split(', ').some(s => {
      const [name, ...classes] = s.split('.')
      return (!name || name === this.localName) && classes.every(c => (this.attrs.class ?? '').split(' ').includes(c))
    })
  }
}
const decode = s => s.replace(/&(?:#(\d+)|(\w+));/g, (all, n, name) => (n ? String.fromCodePoint(n) : { lt: '<', gt: '>', amp: '&', quot: '"', nbsp: '\u00a0' }[name] ?? all))
function parse(html) {
  const root = new Element('main', {})
  let at = root
  const put = x => { x.parentElement = at; at.childNodes.push(x) }
  for (const [, end, name, attrs, text] of html.matchAll(/<(\/?)([a-z]\w*)([^>]*)>|([^<]+)/g)) {
    if (text) put(new Text(decode(text)))
    else if (end) { assert.equal(at.localName, name); at = at.parentElement }
    else {
      const e = new Element(name, Object.fromEntries([...attrs.matchAll(/([\w-]+)(?:="([^"]*)"|=(\S+))?/g)].map(m => [m[1], decode(m[2] ?? m[3] ?? '')])))
      put(e)
      if (!/^(br|hr|img|input)$/.test(name)) at = e
    }
  }
  return root
}
/** Draws each text as a page in a folder with soil.md and p.png in it. */
const drawn = texts => JSON.parse(execFileSync('python3', ['-c', `
import json, sys
sys.dont_write_bytecode = True
sys.path.insert(0, sys.argv[1])
from render import drawer
there = {'soil': 'garden/soil.md', 'garden/soil.md': 'garden/soil.md', 'p.png': 'p.png'}
def find(to, is_wiki):
    return (there[to], '/v/' + there[to]) if to in there else None
print(json.dumps([drawer(find)(t) for t in json.load(sys.stdin)]))`, new URL('../server', import.meta.url).pathname], { input: JSON.stringify(texts), encoding: 'utf8' }))
const table = (line, cell = 'x') => `| a | b |\n|${line}|---|\n| ${cell} | y |\n| z | y |\n`

test('each change on a page is found, and only there', () => {
  // The page before, after, and how many pieces are marked.
  const pairs = [
    ['[[soil|clay]]', '[[nosuch|clay]]', 1], ['[[nosuch|clay]]', '[[soil|clay]]', 1], ['[[no1|clay]]', '[[no2|clay]]', 1], ['[x](a.zip)', '[x](b.zip)', 1],
    ['[x](app:a)', '[x](app:b)', 1], ['[x](https://a.b)', '[x](https://a.c)', 1], ['[[soil#A|x]]', '[[soil#B|x]]', 1], ['![a](p.png)', '![b](p.png)', 1],
    ['one two\nthree **four** *five*\nsix', 'one\ntwo three **four**\n*five* six', 0], ['- a\n- b', '- a\n\n- b', 0], ['> one\n> two', '> one two', 0], ['a  \nb', 'a\nb', 1],
    ['a **b** c', 'a b **c**', 1], ['a **b** c', 'a **b**c', 1], ['a b', 'a **b**', 1], ['# a', '## a', 1],
    ['a[^p] b[^q]\n\n[^p]: P.\n[^q]: Q.', 'a[^q] b[^p]\n\n[^p]: P.\n[^q]: Q.', 2], ['a^[P.]', 'a^[Q.]', 1], ['b[^q]\n\n[^q]: Q.', 'new[^p]\n\nb[^q]\n\n[^p]: P.\n[^q]: Q.', 2],
    ['```js\nx\n```', '```py\nx\n```', 1], ['```\na\n  b\n```', '```\na\n    b\n```', 1], ['```\n  a\n```', '```\na\n```', 1],
    ['<abbr title="A">x</abbr> y', '<abbr title="B">x</abbr> y', 1], [table('---'), table('--:'), 1], [table('---'), table('---', 'w'), 1],
    ['- [ ] a\n- [ ] b', '- [x] a\n- [ ] b', 1], ['> [!note] a\n> b', '> [!tip] a\n> b', 2], ['a\n\n---\n\nb', 'a\n\nb', 1],
  ]
  const html = drawn(pairs.flatMap(p => p.slice(0, 2).map(t => t + '\n')))
  pairs.forEach(([a, b, n], i) => {
    const row = compare(piecesOf(parse(html[2 * i])), piecesOf(parse(html[2 * i + 1])))
    assert.equal(row.filter(p => !p.stays && !p.to).length, n, `${a}\n=>\n${b}`)
    assert.ok(compare(piecesOf(parse(html[2 * i])), piecesOf(parse(html[2 * i]))).every(p => p.stays))
  })
})
test('what a link leads to may come, move or get another name', () => {
  // The words of the first two are made by myst.py.
  const same = [['<p>See <a data-to="fig" data-made="" class="dead">fig</a>.</p>', '<p>See <a data-to="fig" data-made="" class="pg" title="b.md" href="/v/b.md#h-fig">Figure 3</a>.</p>'],
    ['<p><a data-to="fig" data-made="Fig. %s" href="#h-fig">Fig. 1</a></p>', '<p><a data-to="fig" data-made="Fig. %s" href="#h-fig">Fig. 2</a></p>']]
  for (const [a, b] of same) assert.ok(compare(piecesOf(parse(a)), piecesOf(parse(b))).every(p => p.stays), b)
  const [a, b] = [same[1][0], same[1][1].replace('made="Fig.', 'made="Picture')].map(h => piecesOf(parse(h)))
  assert.equal(compare(a, b).filter(p => !p.stays && !p.isOld).length, 1)
})
test('the words that came and went are told apart', () => {
  const [was, now] = drawn(['It will delete **old** ones, [x] too.\n', 'It will **not** delete **older** ones,\n[x] too.\n']).map(h => piecesOf(parse(h))[0])
  const { gone, places } = wordChanges(was, now)
  assert.deepEqual(gone.map(([a, b]) => was.text.slice(a, b)), ['old'])
  assert.deepEqual(places.map(x => [now.raw.slice(x.from, x.to), x.isNew]), [['not', true], ['older', true]])
  assert.deepEqual(wordChanges(now, was).places.map(x => [was.raw.slice(x.from, x.to), x.isNew]), [['delete', false], ['old', true]])
})
test('when pages are drawn another way, only other words and links are news', () => {
  const now = drawn(['# One\n\nTwo **2** [a](b)\n\n- three\n- three\n\nfour\n'])[0], was = drawn(['# One\n\nTwo **2** [a](b)\n\n- three\n- three\n\n4\n'])[0]
  const old = piecesOf(parse(was)).map(p => ({ ...p, look: 'old ' + p.look })), fresh = () => piecesOf(parse(now))
  assert.equal(compare(old, fresh()).filter(p => p.stays).length, 0)
  assert.deepEqual(compare(asDrawnNow(old, fresh()), fresh()).filter(p => !p.stays && !p.to).map(p => [p.was.text, p.text]), [['4', 'four']])
})
test('pieces with the same words keep their own look when pages are drawn another way', () => {
  const piece = look => ({ look, text: 'Note', tag: 'div', links: '' }), now = [piece('blue'), piece('green')]
  assert.deepEqual(asDrawnNow([piece('a'), piece('b')], now).map(p => p.look), ['blue', 'green'])
})
/** changes.js without its parts for the page, to ask of a mark whether the button for changes elsewhere leads to it. */
test('the button for changes elsewhere leaves out the properties', () => {
  const isNews = new Function(from('const isProperty', '/** Names the properties') + 'return isNews')()
  const at = isIn => ({ el: { closest: () => (isIn ? {} : null) } }), gone = { isOld: true, tag: 'tr' }
  assert.equal(isNews({ olds: [] }, at(true)), false)
  assert.equal(isNews({ olds: [] }, at(false)), true)
  assert.equal(isNews({ olds: [] }, { ...at(false), seen: true }), false)
  assert.equal(isNews({ olds: [gone], before: at(true) }, gone), false)
  assert.equal(isNews({ olds: [gone], before: at(false), after: at(false) }, gone), true)
})
