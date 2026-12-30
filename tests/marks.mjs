// Where the mark of a comment goes when its page changes. Run: node --test tests/marks.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// The part of comments.js that finds the spot, with a page made of plain blocks: '# ' starts a heading, and | parts cells.
const all = readFileSync(new URL('../server/comments.js', import.meta.url), 'utf8')
class Range {
  setStart(node, at) { this.from = node.start + at }
  setEnd(node, at) { this.to = node.start + at }
}
const article = {}
const { aroundOf, spotOf } = new Function('article', 'Range', 'headingBefore',
  all.slice(all.indexOf('const EDGE'), all.indexOf('function headingBefore')) + 'return { aroundOf, spotOf }')(article, Range, node => node.under)
function page(blocks, isPart) {
  let text = '', under = ''
  const nodes = [], heads = []
  for (const cell of blocks.split(/[/|]/)) {
    const data = cell.replace(/^# /, '') + '\n', node = { data, start: text.length, under, parentElement: { closest: () => node } }
    nodes.push([text.length, node])
    text += data
    if (cell.startsWith('# ')) heads.push({ textContent: under = data.trim() })
  }
  const root = isPart ? {} : article
  root.querySelectorAll = () => heads
  return { text, nodes, root }
}
/** Comments on the words in [ ], and shows the later page with the mark in [ ], a ~ when the list says they changed, or why there is none. */
function after(was, now, { isOld, isPart, isPartNow } = {}) {
  const at = was.indexOf('['), raw = was.slice(at + 1, was.indexOf(']')), map = page(was.replace(/[[\]]/g, ''), isPart)
  const from = map.text.indexOf(raw, page(was.slice(0, at) || ' ').text.trimEnd().length - (at ? 1 : 0))
  const isTwice = map.text.indexOf(raw) !== map.text.lastIndexOf(raw)
  const c = { raw, at: from, near: isTwice ? map.text.slice(Math.max(0, from - 40), from + raw.length + 40) : '', section: map.nodes.findLast(([start]) => start <= from)[1].under,
    ...(isOld ? {} : aroundOf(map, from, raw)) }
  const then = page(now.replace(/[[\]]/g, ''), isPartNow), got = spotOf(c, then)
  if (!got.range) return got.isUnsure ? 'unsure' : 'gone'
  const { from: a, to: b } = got.range
  return (got.isChanged ? '~' : '') + `${then.text.slice(0, a)}[${then.text.slice(a, b)}]${then.text.slice(b)}`.trimEnd()
}
/** The same as `after` writes it: one block to a line, without the signs. */
const as = s => s.replace(/# /g, '').replace(/[/|]/g, '\n')

const TRIP = 'The trip costs [400 euros] for each of us. We pay it in May, after the vote.'
const ROWS = '# Garden/Buy seeds|done/Dig the bed|[done]/Paint the shed|open/# Notes/The gate is stuck again.'
const RAIN = '# Week/Monday: rain/Tuesday: [rain]/Wednesday: rain/Thursday: sun'
const PEOPLE = '# People/[Robert] leads the walk. He knows the coast path well./# Food/Anna brings the stove.'
// What it is about, the page with the commented words, the page later, and what should be marked: a page, 'unsure' or 'gone'.
const CASES = [
  ['nothing changed', TRIP, TRIP, TRIP],
  ['text above', ROWS, 'New first lines./More of them, and more./' + ROWS, 'New first lines./More of them, and more./' + ROWS],
  ['other words now', TRIP, TRIP.replace('400', '450'), '~' + TRIP.replace('400', '450')],
  ['a letter more', 'It was [10] last year, or so they say.', 'It was 100 last year, or so they say.', '~It was [100] last year, or so they say.'],
  ['the old words mentioned later', TRIP, 'The trip costs 450 euros for each of us. We pay it in May, after the vote. The first quote was 400 euros.',
    '~The trip costs [450 euros] for each of us. We pay it in May, after the vote. The first quote was 400 euros.'],
  ['the old words mentioned right there', TRIP, 'The trip costs 450 euros, up from 400 euros for each of us. We pay it in May, after the vote.',
    '~The trip costs [450 euros, up from 400 euros] for each of us. We pay it in May, after the vote.'],
  ['a name explained', PEOPLE, PEOPLE.replace('[Robert]', 'Rob').replace('well.', 'well. (Robert is his full name.)'),
    '~' + PEOPLE.replace('Robert', 'Rob').replace('well.', 'well. (Robert is his full name.)')],
  ['taken out, and used later', '# A/Anna brings the [stove] and all of the pans./Bob brings the maps.', '# A/Anna brings the and all of the pans./Bob brings the stove.', 'unsure'],
  ['the word before it changed to one that begins alike', 'Half compost, a [third] loam, and the rest sand.', 'Half compost, about third loam, and the rest sand.',
    'Half compost, about [third] loam, and the rest sand.'],
  ['a new row beside it', ROWS.replace('|done/', '|open/'), ROWS.replace('|done/', '|open/').replace('/Paint', '/Water the bed|open/Paint'),
    ROWS.replace('|done/', '|open/').replace('/Paint', '/Water the bed|open/Paint')],
  ['its sentence rewritten', 'The gate is stuck. [Oil the hinge] before winter. Then look at the latch.', 'It sticks when it rains. Oil the hinge on a dry day. See to the latch as well.',
    'It sticks when it rains. [Oil the hinge] on a dry day. See to the latch as well.'],
  ['its heading renamed', PEOPLE, PEOPLE.replace('# People', '# Who comes'), PEOPLE.replace('# People', '# Who comes')],
  ['all of it gone, and the words under another heading', PEOPLE, '# People/Nobody yet./# Food/Anna and Robert bring the stove.', 'unsure'],
  ['gone', PEOPLE, '# People/Nobody yet./# Food/Anna brings the stove.', 'gone'],
  // Words that are there more than once
  ['a new row right below, and others like it', ROWS, ROWS.replace('/Paint', '/Water it|open/Paint'), ROWS.replace('/Paint', '/Water it|open/Paint')],
  ['one of two rows filled in', ROWS, ROWS.replace('[done]', 'later'), '~' + ROWS.replace('done]', 'later]')],
  ['its row taken out', ROWS, ROWS.replace('Dig the bed|[done]/', ''), 'unsure'],
  ['its item taken out', RAIN, RAIN.replace('Tuesday: [rain]/', ''), 'unsure'],
  ['the other one taken out', 'done/Dig the bed|[done]/Paint the shed|open', 'Dig the bed|done/Paint the shed|open', 'Dig the bed|[done]/Paint the shed|open'],
  ['the other one changed', RAIN, RAIN.replace('Monday: rain', 'Monday: snow'), RAIN.replace('Monday: rain', 'Monday: snow')],
  // Kept by version 0.6.1, which knew less
  ['old: nothing changed', ROWS, ROWS, ROWS, { isOld: true }],
  ['old: its row taken out', ROWS, ROWS.replace('Dig the bed|[done]/', ''), 'unsure', { isOld: true }],
  ['old: its heading renamed', PEOPLE, PEOPLE.replace('# People', '# Who comes'), PEOPLE.replace('# People', '# Who comes'), { isOld: true }],
  ['old: under another heading', PEOPLE, '# People/Nobody yet./# Food/Anna and Robert bring the stove.', 'unsure', { isOld: true }],
  // A page embedded in another one
  ['from a part to its page', '[Short and sweet].', '# Tiny/Short and sweet./More below it.', '# Tiny/[Short and sweet]./More below it.', { isPart: true }],
  ['from a page to a part', '# Tiny/[Short and sweet]./More below it.', 'Short and sweet.', '[Short and sweet].', { isPartNow: true }],
  // Ends of the page, and no page at all
  ['the only word', '[x]', '[x]', '[x]'],
  ['the last words, and more after them', 'One two three, and [four]', 'One two three, and four/Five', 'One two three, and [four]/Five'],
  ['more words at the very end', 'One two three, and [four]', 'One two three, and four or five', '~One two three, and [four or five]'],
  ['the last word is another one', 'It costs us [400]', 'It costs us 450', '~It costs us [450]'],
  ['the first word is another one', '[Robert] leads the walk.', 'Rob leads the walk.', '~[Rob] leads the walk.'],
  ['an empty page', TRIP, '', 'gone'],
]
for (const [what, was, now, marked, how] of CASES) {
  test(what, () => assert.equal(after(was, now, how), as(marked)))
}
