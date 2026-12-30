// Run: node --test tests/changes.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// The part of changes.js that compares, which needs no page.
const all = readFileSync(new URL('../server/changes.js', import.meta.url), 'utf8')
const from = (a, b) => all.slice(all.indexOf(a), all.indexOf(b))
const { compare, asSeen, withSave, differences } = new Function(
  from('const keyOfPiece', '// ---- The marks') + 'return { compare, asSeen, withSave, differences }')()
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
