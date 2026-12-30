// The box a page is edited in: CodeMirror, holding the file's own text, made to look like the page.
// The text is never turned into anything else and back. What looks finished is only drawn over it, and
// the piece the cursor is in shows as it is written. Callouts, tables, formulas, pictures, embedded pages
// and HTML come from the reader (/_draw), so they look the way they read and pass the same checks.
// No address in the text is used here: every link and picture comes from what the reader sent back.
// Loaded by editor.js when someone edits, after codemirror/codemirror.js (`CM`). Uses el, isMac, isCmd,
// keys, files, byName, restoreTabs and hideCard from reader.js, and caretAt and spot from editor.js.

// ---- The markdown the reader knows beyond the usual, by the rules in render.py ----
const between = (name, code, pattern, isFine = () => true) => ({
  name, before: 'Link',
  parse(cx, next, pos) {
    if (!code.includes(next)) return -1
    // One letter more on the left, since some rules look at what comes before.
    const from = Math.max(cx.offset, pos - 1)
    pattern.lastIndex = pos - from
    const m = pattern.exec(cx.slice(from, Math.min(cx.end, pos + 5100)))
    return m && isFine(m) ? cx.addElement(cx.elt(name, pos, pos + m[0].length)) : -1
  },
})
const [BANG, PERCENT, DOLLAR, BRACKET, CARET, EQUALS] = [...'!%$[^='].map(c => c.charCodeAt(0))
const WIKI = /(!?)\[\[([^\[\]|\\\n]{1,300})(?:(\\?\|)([^\]\n]{0,500}))?\]\]/y
const FORMULA = /(?<!\$)\$\$[^$]{1,5000}?\$\$(?!\$)|(?:(?<![\p{L}\p{N}_$])|(?<=[\p{L}\p{N}_])(?=\$[\\^_{]))\$(?![\s$])((?:[^$\n\\]|\\.){0,1000}?(?:[^\s$\\]|\\[^\s]))\$(?![\d$])/uy
const NOT_LATEX = /^(?:~?\d[\d,.]*(?:\s+\(|\s+[a-z]{2,}|\/(?:mo|yr|hr|day|week|month|year|hour|user|seat)\b|\s*[-\u2013]$)|.*[\/:"]$)/
const NOTE_REF = /\[\^((?:[^\\\[\]\s]|\\.){1,500})\]/y
const HIDDEN = /%%(?:[^%]|%(?!%)){0,5000}?%%/y
const DEFINITION = /^\s{0,3}\[([^\]\n]{1,300})\]:(?=\s)[ \t]*/
// MyST, by the rules in myst.py. They count only on a page with a sign of it.
const ROLE = /\{(ref|numref|eq|doc|download|button|term|abbr|abbreviation|math|sub|subscript|sup|superscript|kbd|keyboard|u|underline|del|delete|sc|smallcaps)\}(`{1,3})(?!`)([^`]{1,2000})\2(?!`)/y
const DIRECTIVE = /^( {0,3})(:{3,}(?=[ \t]*\{[a-zA-Z](?![\w:-]*=))|(?:`{3,}(?=[^`\n]*$)|~{3,})(?=[ \t]*\{(?:figure|image|table|list-table|csv-table|note|tip|hint|important|attention|caution|warning|danger|error|seealso|admonition|dropdown|aside|margin|sidebar|topic|code|code-block|code-cell|sourcecode|tab-set|tabSet|tab-item|tabItem|tab|card|grid-item-card|div|grid-item|grid|math|include|literalinclude|raw|glossary|toctree|bibliography|iframe|pr(?:oo)?f:[\w-]+)(?![\w:=-])))[ \t]*\{([^}\n]{1,500})\}([^\n]*)$/
const TARGET = /^ {0,3}\([^\s()]{1,200}\)=[ \t]*$/
const COMMENT = /^ {0,3}%(?!%)[^\n]*$/
const CUT = /^ {0,3}\+\+\+(?:[ \t][^\n]*)?$/
const START = /^[ \t>]*(?:(?:[-*+]|\d+[.)])[ \t]+)*/
const MAYBE = /(?::::|```|~~~)[ \t]*\{|\)=|\}`|\[\]\(#/
const IN_LINE = /\{(?:ref|numref|eq|doc|download|button|term|abbr|abbreviation|math|sub|subscript|sup|superscript|kbd|keyboard|u|underline|del|delete|sc|smallcaps)\}`+[^`]|\[\]\(#/
const CODE_IN_LINE = /(\{[\w:-]+\})?(?<!`)(`+)(?!`)[^\n]*?(?<!`)\2(?!`)/g
const ITEM = /^ {0,3}(?:(?:[-*+]|\d+[.)])[ \t]|\[\^)/
const UNREAD = /^(?:([ \t>]*(?:(?:[-*+]|\d+[.)])[ \t]+)*(`{3,}(?=[^`\n]*$)|~{3,})[^\n]*)(?:[^]*?\n[ \t>]*\2[`~]*[ \t]*$|[^]*)|[ \t>]*(?:(?:[-*+]|\d+[.)])[ \t]+)*(?:<!--(?:[^]*?-->|[^]*)|%%(?:[^%]|%(?!%)){0,50000}?%%[ \t]*$))/gm
const LABELED_FORMULA = /^ {0,3}\$\$[^$]{1,5000}?\$\$[ \t]*\([^\s()]{1,200}\)[ \t]*$/gm
/** What a page has of MyST, by the same steps as is_myst in myst.py: 'blocks', only 'words', or ''. */
function isMyst(text) {
  if (!MAYBE.test(text)) return ''
  let found = '', isList = false
  for (const line of text.replace(UNREAD, '$1').split('\n')) {
    if (ITEM.test(line)) isList = true
    else if (/^\S/.test(line)) isList = false
    else if (!isList && /^(?: {4}| {0,3}\t)/.test(line)) continue
    const rest = line.replace(START, '')
    if (DIRECTIVE.test(rest) || TARGET.test(rest)) return 'blocks'
    if (IN_LINE.test(line.replace(CODE_IN_LINE, '$1`x'))) found = 'words'
  }
  return found
}
const HIGHLIGHT = { resolve: 'Highlight', mark: 'HighlightMark' }
const OBSIDIAN = {
  defineNodes: ['Wiki', 'Formula', 'NoteRef', 'Note', 'Hidden', 'Highlight', 'HighlightMark'],
  remove: ['LinkReference'],  // it would take footnotes for links
  parseInline: [
    between('Wiki', [BANG, BRACKET], WIKI),
    between('Formula', [DOLLAR], FORMULA, m => !(m[1] && NOT_LATEX.test(m[1]))),
    between('NoteRef', [BRACKET], NOTE_REF),
    between('Hidden', [PERCENT], HIDDEN),
    {
      name: 'Note', before: 'Link',
      parse(cx, next, pos) {
        if (next !== CARET || cx.char(pos + 1) !== BRACKET) return -1
        let depth = 0
        for (const m of cx.slice(pos, Math.min(cx.end, pos + 5000)).matchAll(/(`+)(?!`)[^]*?(?<!`)\1(?!`)|\\.|[\[\]]/g)) {
          depth += (m[0] === '[') - (m[0] === ']')
          if (!depth && m[0] === ']') return cx.addElement(cx.elt('Note', pos, pos + m.index + 1))
        }
        return -1
      },
    },
    {
      name: 'Highlight', after: 'Emphasis',
      parse(cx, next, pos) {
        if (next !== EQUALS || cx.char(pos + 1) !== EQUALS || cx.char(pos + 2) === EQUALS) return -1
        const isSpace = s => !s || /\s/.test(s)
        return cx.addDelimiter(HIGHLIGHT, pos, pos + 2, !isSpace(cx.slice(pos + 2, pos + 3)), pos > cx.offset && !isSpace(cx.slice(pos - 1, pos)))
      },
    },
  ],
  // A footnote's text, a named link's address and a formula of its own each start anew, also without an empty line before.
  parseBlock: [{ name: 'Starts', endLeaf: (cx, line) => /^(\$\$|%%|\[[^\]\n]{1,300}\]:\s)/.test(line.text.slice(line.pos)) }],
}
const WORDS = { defineNodes: ['Role'], parseInline: [between('Role', ['{'.charCodeAt(0)], ROLE)] }
const BLOCKS = {
  defineNodes: [{ name: 'Directive', block: true }, { name: 'Quiet', block: true }],
  parseBlock: [
    {
      // ::: and what is in it, up to a line of as many or more. With ``` it is a FencedCode, which is as long.
      name: 'Directive', before: 'FencedCode',
      parse(cx, line) {
        const m = DIRECTIVE.exec(line.text.slice(line.pos)), from = cx.lineStart + line.pos
        if (m?.[2][0] !== ':' || line.indent >= line.baseIndent + 4) return false
        const end = new RegExp(`^ {0,3}:{${m[2].length},}[ \\t]*$`)
        while (cx.nextLine() && line.depth >= cx.depth) {
          if (end.test(line.text.slice(line.basePos))) { cx.nextLine(); break }
        }
        cx.addElement(cx.elt('Directive', from, Math.max(from, cx.prevLineEnd())))
        return true
      },
    },
    {
      // Lines that don't show on the page: a label, a comment, and where the page is cut into parts.
      name: 'Quiet', before: 'FencedCode',
      parse(cx, line) {
        const text = line.text.slice(line.pos)
        if (line.indent >= line.baseIndent + 4 || !(TARGET.test(text) || COMMENT.test(text) || CUT.test(text))) return false
        const from = cx.lineStart + line.pos, to = cx.lineStart + line.text.length
        cx.nextLine()
        cx.addElement(cx.elt('Quiet', from, to))
        return true
      },
    },
    { name: 'MystStarts', endLeaf: (cx, line) => { const text = line.text.slice(line.pos); return [DIRECTIVE, TARGET, COMMENT, CUT].some(p => p.test(text)) } },
  ],
}
// CodeMirror's own rule for tables takes no spaces after the last | of the line under the heads.
const [lezerTable] = CM.Table.parseBlock, trimmed = line => Object.create(line, { text: { value: line.text.trimEnd() } })
const Table = { ...CM.Table, parseBlock: [{
  ...lezerTable,
  leaf(cx, leaf) {
    const parser = lezerTable.leaf(cx, leaf), next = parser?.nextLine
    return parser && Object.assign(parser, { nextLine: (cx, line, leaf) => next.call(parser, cx, trimmed(line), leaf) })
  },
  endLeaf: (cx, line, leaf) => lezerTable.endLeaf(Object.create(cx, { peekLine: { value: () => cx.peekLine().trimEnd() } }), line, leaf),
}] }
const [language, wordLanguage, mystLanguage] = [[], [WORDS], [WORDS, BLOCKS]].map(more => {
  const data = CM.defineLanguageFacet()
  const { TaskList, Strikethrough, Autolink } = CM
  return new CM.Language(data, CM.parser.configure([Table, TaskList, Strikethrough, Autolink, OBSIDIAN, ...more,
    { props: [CM.languageDataProp.add({ Document: data })] }]), [], 'markdown')
})

// ---- What is drawn over the text ----
class Shown extends CM.WidgetType {
  /** `key` tells one from another, and `make` gives the element. */
  constructor(key, make, height = -1) { super(); Object.assign(this, { key, make, height }) }
  eq(other) { return other.key === this.key }
  toDOM() { return this.make() }
  get estimatedHeight() { return this.height }
}
const { Decoration } = CM
/** Over nothing at all there is nothing to draw, and CodeMirror won't have it. `settle` leaves the nulls out. */
const orNothing = decoration => ({ range: (from, to) => (to > from ? decoration.range(from, to) : null) })
const hide = orNothing(Decoration.replace({}))
const faint = orNothing(Decoration.mark({ class: 'mk' }))
const instead = (key, make) => Decoration.replace({ widget: new Shown(key, make) })
const space = instead('space', () => el('span', { textContent: ' ' }))
const arrow = instead('arrow', () => el('span', { textContent: ' > ' }))
const TAGS = Object.fromEntries(Object.entries({ StrongEmphasis: 'strong', Emphasis: 'em', Strikethrough: 'del', Highlight: 'mark', InlineCode: 'code' })
  .map(([node, tagName]) => [node, Decoration.mark({ tagName })]))
const MARKS = new Set(['EmphasisMark', 'StrikethroughMark', 'HighlightMark', 'CodeMark'])
const isPicture = target => /\.(png|jpe?g|gif|webp|svg)$/i.test(target.trim())

const pen = el('canvas').getContext('2d')
/** How wide some text is on the page. */
function widthOf(text) {
  const { fontSize, fontFamily } = getComputedStyle(document.body)
  pen.font = `${fontSize} ${fontFamily}`
  return pen.measureText(text.replaceAll('\t', '    ')).width
}
/** The space above and below each kind of block, as the page's style has it. */
function measureGaps() {
  const kinds = { p: 'p', ul: 'ul', blockquote: 'blockquote', pre: 'pre', hr: 'hr', table: 'table', callout: 'div', embed: 'div', tabs: 'div', 'box aside': 'div', formula: 'div', details: 'details' }
  for (let n = 1; n < 7; n++) kinds['h' + n] = 'h' + n
  const box = el('main', { ariaHidden: true }), found = {}
  box.style.cssText = 'position: absolute; visibility: hidden'
  for (const [kind, tag] of Object.entries(kinds)) box.append(found[kind] = el(tag, { className: tag === 'div' ? kind : '' }))
  document.body.append(box)
  const px = s => parseFloat(s) || 0
  for (const kind in found) {
    const s = getComputedStyle(found[kind])
    found[kind] = [px(s.marginTop), px(s.marginBottom)]
  }
  box.remove()
  return found
}

/**
 * Reads the text and says what to draw. Gives `items`, in order: { from, to } is where the cursor makes one show as it is
 * written, `off` is what to draw while it is elsewhere, `on` while it is there, and `within` an item that has to be on for
 * this one to count. Also `always`, what is drawn either way, and `wanted`, the pieces the reader still has to draw, by the
 * key each is kept under. `held` has the drawings that were under what the cursor is in, by where that begins now.
 */
function readPage(state, { gaps, drawn, above, kinds, signs, latest, refused, isMystIn }, held) {
  const doc = state.doc, text = doc.toString(), tree = CM.ensureSyntaxTree(state, doc.length, 400) ?? CM.syntaxTree(state)
  const items = [], always = []
  const line = pos => doc.lineAt(pos)
  const lineOf = {}  // line decorations by their look
  const styled = (look, style = '', kind = '') => (lineOf[`${look} ${style} ${kind}`] ??= Decoration.line({ class: look, attributes: { ...(style && { style }), ...(kind && { 'data-kind': kind }) } }))
  const add = item => { items.push({ off: [], on: [], ...item }); return items.at(-1) }

  // Footnotes and named links first, since they may be used before they are written.
  const notes = [], refs = new Map(), names = new Set(), named = new Map()
  const unikey = s => s.split(/\s+/).filter(Boolean).join(' ').toLowerCase().toUpperCase()
  let links = ''
  const front = text.match(/^---\n[^]*?\n---[ \t]*(?:\n|$)/)?.[0].replace(/\n$/, '') ?? ''
  const isMyst = isMystIn(state)
  const isDirective = n => n.name === 'Directive' || (isMyst && n.name === 'FencedCode' && DIRECTIVE.test(text.slice(n.from, n.to).split('\n', 1)[0]))
  /** Goes through the page, and into MyST's blocks, which are one piece each in the tree. `at` is where `tree` begins in the text. */
  function each(tree, at, enter) {
    tree.iterate({ enter({ name, from, to }) {
      const n = { name, from: from + at, to: to + at }
      if (n.from >= front.length && isDirective(n)) {
        const start = text.indexOf('\n', n.from) + 1, inside = text.slice(start, Math.max(start, n.to))
        if (start && /\[\^|\^\[|\]:/.test(inside)) each(mystLanguage.parser.parse(inside), start, enter)
        return false
      }
      return enter(n)
    } })
  }
  each(tree, 0, n => {
    if (n.name !== 'Paragraph' || n.from < front.length) return
    const d = text.slice(n.from, n.from + 310).match(DEFINITION)
    if (d?.[1][0] === '^') names.add(unikey(d[1].slice(1)))
    else if (d) {
      const link = text.slice(n.from, n.to) + '\n', name = unikey(d[1])
      links += link
      if (!named.has(name)) named.set(name, link)
    }
  })
  each(tree, 0, n => {
    if (n.from < front.length && n.to <= front.length) return false
    if (n.name === 'Note') refs.set(n.from, notes.push(null))
    if (n.name !== 'NoteRef') return
    const name = unikey(text.slice(n.from + 2, n.to - 1))
    if (!names.has(name)) return
    if (!notes.includes(name)) notes.push(name)
    refs.set(n.from, notes.indexOf(name) + 1)
  })
  const wanted = { pieces: new Map(), properties: null, notes, links }
  // MyST counts figures through the page, and a reference says what it leads to. The reader works that out from the whole
  // text. Here it is enough to know when it may come out differently: `sign` changes with what is counted or has a label.
  const start = front ? front.length + 1 : 0, counted = []
  let sign = ''
  if (isMyst) {
    wanted.page = text.slice(start)
    const some = [...wanted.page.matchAll(/^[ \t>]*(?:[-*+] +|\d+[.)] +)*(?::{3,}|`{3,}|~{3,}|:[\w-]+:|(?:label|name|kind|enumerat\w+):|#|\([^\s()]+\)=[ \t]*\n).*$/gm)]
    for (const m of some) if (/\{(?:figure|table|list-table|csv-table)/.test(m[0])) counted.push(m.index + start)
    const all = some.map(m => m[0]).join('\n')
    if (!signs.has(all)) signs.set(all, signs.size)
    sign = signs.get(all)
  }

  /** The reader's drawing of some markdown, or undefined when it hasn't come yet. */
  function ask(markdown, from) {
    let key = markdown, before = 0
    // With the named links it uses, so that a change to one of them only asks for the pieces it is in.
    if (links) for (const m of markdown.matchAll(/(?=\[((?:[^\[\]\\]|\\.)+)\])/g)) key += '\0' + (named.get(unikey(m[1])) ?? '')
    if (/\[\^|\^\[/.test(markdown)) {
      for (const [at, n] of refs) if (at < from) before = Math.max(before, n)
      key += '\0' + before + notes.slice(0, before + 50).join('\0')
    }
    if (isMyst && /\{(?:figure|table|list-table|csv-table|ref|numref|eq|button|card)|\]\(#|^[ \t>]*[%(+]/m.test(markdown)) key += `\0${sign} ${counted.filter(at => at < from).length}`
    const got = drawn.get(key)
    if (!got) wanted.pieces.set(key, { text: markdown, before, at: Math.max(0, line(from).from - start) })
    // While a figure's number may have changed, the one from before stays up.
    return got ?? (isMyst ? latest.get(markdown) : undefined)
  }

  /** Shows a drawing under an item, while the cursor is in it. When there is none for the new text yet, the one from before
   * stays up. Otherwise it would be gone for as long as someone types, and what is below would jump. */
  function showUnder(item, got, markdown, tag, what, at) {
    item.below = got ?? (refused.has(markdown) ? undefined : held.get(item.from))
    if (item.below) item.on.push(Decoration.widget({ side: 1, widget: new Shown('under ' + item.below.key, () => el(tag, { className: 'piece under', innerHTML: item.below[what] })) }).range(at))
  }

  // ---- Lines, and the space between blocks ----
  let last = { line: 0, below: above }
  const quiet = new Set()  // lines that take no space
  /** Puts the space above a block that the page has there. An empty line is most of it already. */
  function place(from, to, [up, down]) {
    const first = line(from).number
    if (first > last.line) {
      const blank = []
      for (let n = last.line + 1; n < first; n++) if (!quiet.has(n)) blank.push(doc.line(n))
      const have = last.line ? 0 : above  // what comes before the box brings its own
      const page = Math.max(last.below, up) - have, px = page - gaps.p[0] * blank.length
      if (px < -0.5) {
        // More empty lines than the page has space for share it, until the cursor is in one.
        const as = style => blank.map(l => styled('gap', style).range(l.from))
        add({ from: blank[0].from, to: blank.at(-1).to, isBlock: true, off: as(`line-height: ${page / blank.length}px`), on: as('') })
      } else always.push(...blank.map(l => styled('gap').range(l.from)))
      if (px > 0.5) {
        always.push(Decoration.widget({ block: true, side: -1, widget: new Shown('gap' + px, () => {
          const e = el('div', { className: 'space' })
          e.style.height = px + 'px'
          return e
        }, px) }).range(line(from).from))
      }
    }
    last = { line: Math.max(last.line, line(Math.max(from, to)).number), below: down }
  }
  const eachLine = (from, to, f) => { for (let n = line(from).number; n <= line(to).number; n++) f(doc.line(n)) }
  /** Some lines without the indent that puts them in a list. */
  const inner = (from, to) => {
    const at = line(from), indent = /^\s*/.exec(at.text)[0].length
    return doc.sliceString(at.from, to).split('\n').map(s => s.replace(new RegExp(`^[ \\t]{0,${indent}}`), '')).join('\n')
  }
  /** A block that is drawn whole. In it, the text shows as written, with `look` on its lines, or what `look` gives for each. */
  function whole(from, to, depth, kind, got, { look = 'src', isBelow = false, isMade = false } = {}) {
    place(from, to, gaps[kind] ?? [0, 0])
    const start = line(from).from, end = line(to).to
    const item = add({ from: start, to: end, piece: true, isBlock: true })
    eachLine(from, to, l => {
      const lined = (typeof look === 'string' ? styled(look, depth ? `--d: ${depth}` : '') : look(l)).range(l.from)
      item.on.push(lined)
      if (!got) item.off.push(lined)
    })
    // In the line, not a block after it: with one there, CodeMirror can lose the end of the line when someone types in it.
    if (isBelow) showUnder(item, got, inner(from, to), 'div', 'html', end)
    if (!got) return item
    const widget = new Shown(`${depth} ${kind} ${got.key}`, () => {
      const e = el('div', { className: 'piece' + (depth ? ' in' : '') })
      if (depth) e.style.setProperty('--d', depth)
      if (isMade) e.append(got.make())
      else e.innerHTML = got.html
      return e
    })
    item.off.push(Decoration.replace({ block: true, widget }).range(start, end))
    return item
  }

  // ---- Within a line ----
  /** What is drawn over the text of one paragraph, heading or the like. `more` is what its later lines begin with, or null to
   * leave the lines as they are. */
  function inline(node, from, to, within, more = /^\s*/) {
    let hasHtml = false, own = within
    node.cursor().iterate(n => { hasHtml ||= n.from >= from && /^(HTMLTag|Entity|Comment|ProcessingInstruction)$/.test(n.name) })
    const first = line(from), end = line(to)
    if (hasHtml) {
      const got = ask(text.slice(from, to).split('\n').map((s, i) => (i && more ? s.replace(more, '') : s)).join('\n'), from)
      own = add({ from, to, within, piece: true })
      if (got) own.off.push(instead('run ' + got.key, () => el('span', { className: 'piece', innerHTML: got.inside })).range(from, to))
    }
    const ends = new Set()  // lines that end in a break that shows
    const walk = (n, parent, stop = to) => {
      for (let c = n.firstChild; c; c = c.nextSibling) {
        if (c.from < from || c.to > stop) continue
        one(c, parent)
      }
    }
    const link = (c, got, off, isWiki) => {
      const item = add({ from: c.from, to: c.to, within: own })
      if (!got?.link) { items.pop(); return null }  // it hasn't come yet, or the reader says it is only text
      const mark = Decoration.mark({ tagName: 'a', class: got.link.className, attributes: { ...got.link.attributes, draggable: 'false' } })
      item.off.push(mark.range(c.from, c.to), ...off)
      item.on.push(mark.range(c.from, c.to))
      return item
    }
    function one(c, parent) {
      const { name } = c
      if (TAGS[name]) {
        const item = add({ from: c.from, to: c.to, within: own })
        const look = TAGS[name].range(c.from, c.to)
        item.on.push(look)
        item.off.push(look)
        for (const m of [...c.node.getChildren('EmphasisMark'), ...c.node.getChildren('StrikethroughMark'), ...c.node.getChildren('HighlightMark'), ...c.node.getChildren('CodeMark')]) {
          item.off.push(hide.range(m.from, m.to))
          item.on.push(faint.range(m.from, m.to))
        }
        return walk(c, item)
      }
      if (name === 'Escape') return add({ from: c.from, to: c.to, within: own, off: [hide.range(c.from, c.from + 1)], on: [faint.range(c.from, c.from + 1)] })
      if (name === 'HardBreak') {
        const l = line(c.from)
        ends.add(l.number)
        if (l.to > c.from) add({ from: c.from, to: l.to, within: own, off: [hide.range(c.from, l.to)], on: [faint.range(c.from, l.to)] })
        return
      }
      if (name === 'Hidden') return add({ from: c.from, to: c.to, within: own, off: [faint.range(c.from, c.to)], on: [faint.range(c.from, c.to)] })
      if (name === 'Note' || (name === 'NoteRef' && refs.has(c.from))) {
        const n = refs.get(c.from), words = name === 'Note' ? text.slice(c.from + 2, c.to - 1) : ''
        const shown = instead(`note ${n} ${words}`, () => el('a', { className: 'footnote-ref', title: words }, el('sup', { textContent: n })))
        return add({ from: c.from, to: c.to, within: own, off: [shown.range(c.from, c.to)], on: [faint.range(c.from, c.to)] })
      }
      const marks = name === 'Link' ? c.node.getChildren('LinkMark') : []
      // [](#label) reads as what it leads to, and [see %s](#label) as its number, which the reader knows.
      const isFilled = isMyst && marks.length > 2 && /^\[(?:\s*\]|[^\]]*(?:%s|\{(?:number|name)\}))/.test(text.slice(c.from, c.to))
      if (name === 'Wiki' || name === 'Formula' || name === 'Image' || name === 'Role' || isFilled) {
        const raw = text.slice(c.from, c.to)
        WIKI.lastIndex = 0
        const m = name === 'Wiki' && WIKI.exec(raw)
        if (m && !(m[1] && isPicture(m[2]))) {
          // A page can only be embedded on lines of its own. Within text it is a link.
          const got = ask(raw.slice(m[1].length), c.from), start = c.from + m[1].length + 2, stop = c.to - 2, off = []
          const words = m[4]?.trim() ? start + m[2].length + m[3].length : start
          off.push(hide.range(c.from, words))
          if (words === start) {
            const over = start + m[2].length
            for (const h of m[2].matchAll(/#/g)) off.push((h.index ? arrow : hide).range(start + h.index, start + h.index + 1))
            off.push(hide.range(over, c.to))
          } else off.push(hide.range(stop, c.to))
          return link(c, got, off)
        }
        const got = ask(raw, c.from), item = add({ from: c.from, to: c.to, within: own, piece: true })
        // A picture stays, under its markdown.
        if (name === 'Wiki' || name === 'Image') showUnder(item, got, raw, 'span', 'inside', c.to)
        if (!got) return
        if (name === 'Formula' && !/<math|<code title/.test(got.html)) return items.pop()
        const widget = new Shown('in ' + got.key, () => el('span', { className: 'piece', innerHTML: got.inside }))
        item.off.push(Decoration.replace({ widget }).range(c.from, c.to))
        item.on.push(faint.range(c.from, c.to))
        return
      }
      if (name === 'Link' || name === 'Autolink' || name === 'URL') {
        const raw = text.slice(c.from, c.to)
        if (name === 'URL' && !/^https?:/.test(raw)) return
        const marks = c.node.getChildren('LinkMark'), off = []
        // [words](address) or [words][name]: everything but the words goes.
        const close = name === 'Link' ? marks.find(m => text[m.from] === ']') : name === 'Autolink' && marks.at(-1)
        if (close) off.push(hide.range(c.from, c.from + 1), hide.range(close.from, c.to))
        const item = link(c, ask(raw, c.from), off)
        if (close && item) item.on.push(faint.range(c.from, c.from + 1), faint.range(close.from, c.to))
        if (name === 'Link') walk(c, item, close.from)
        return
      }
      if (name !== 'QuoteMark') walk(c, parent)
    }
    walk(node, own)

    // The name of a block, ^like-this, at its end.
    const name = /(^|\s+)\^[A-Za-z0-9-]{1,100}\s*$/.exec(end.text.slice(Math.max(0, from - end.from), to - end.from))
    if (name && name[1]) add({ from: to - name[0].length, to, within: own, off: [hide.range(to - name[0].length, to)], on: [faint.range(to - name[0].length, to)] })
    else if (name && to - name[0].length === from) always.push(faint.range(from, to))

    // The page runs the lines of a paragraph together, and its spaces. While the cursor is in it, they are as they are written.
    if (!more) return
    const spaces = [...text.slice(from, to).matchAll(/(?<=\S[ \t])[ \t]+(?=\S)/g)]
    if (first.number === end.number && !spaces.length) return
    const lines = add({ from, to, within: own })
    for (const m of spaces) lines.off.push(hide.range(from + m.index, from + m.index + m[0].length))
    for (let n = first.number; n < end.number; n++) {
      const l = doc.line(n), next = doc.line(n + 1), begins = Math.min(more.exec(next.text)[0].length, next.length)
      if (begins) add({ from: next.from, to: next.from + begins - 1, within: own, off: [hide.range(next.from, next.from + begins)], on: [faint.range(next.from, next.from + begins)] })
      if (ends.has(n)) continue
      const spaces = /\s*$/.exec(l.text)[0].length
      lines.off.push(space.range(l.to - spaces, next.from + begins))
    }
  }

  // ---- Blocks ----
  // What the usual markdown rules don't know: properties, and formulas and hidden comments on lines of their own.
  const extra = []
  const isIn = (pos, what) => { for (let n = tree.resolveInner(pos, 1); n; n = n.parent) if (what.test(n.name)) return true }
  if (front) extra.push({ from: 0, to: front.length, kind: 'details' })
  // One with a label after it is part of a paragraph, and the $$ at its end doesn't start another.
  const plain = isMyst ? text.replace(LABELED_FORMULA, m => ' '.repeat(m.length)) : text
  for (const [kind, pattern] of [['formula', /^[ \t]*\$\$[^$]{1,5000}?\$\$[ \t]*$/gm], ['hidden', /^[ \t]*%%(?:[^%]|%(?!%)){0,50000}?%%[ \t]*$/gm]]) {
    if (!text.includes(kind === 'formula' ? '$$' : '%%')) continue
    for (const m of plain.matchAll(pattern)) {
      const from = m.index + /^\s*/.exec(m[0])[0].length
      if (from >= front.length && !isIn(from, /Code|HTMLBlock|Blockquote|Table/)) extra.push({ from, to: m.index + m[0].length, kind })
    }
  }
  extra.sort((a, b) => a.from - b.from)
  let nextExtra = 0
  function drawExtra(before, depth) {
    for (; extra[nextExtra]?.from < before; nextExtra++) {
      const { from, to, kind } = extra[nextExtra]
      if (from < done) continue
      done = to
      if (kind === 'hidden') {
        place(from, to, gaps.p)
        eachLine(from, to, l => { if (l.length) always.push(faint.range(l.from, l.to)) })
      } else if (kind === 'formula') whole(from, to, depth, kind, ask(inner(from, to), from))
      else {
        const props = front.slice(4).replace(/\n---[ \t]*$/, ''), key = 'properties\0' + props, got = drawn.get(key)
        if (!got) wanted.properties = [key, props]
        whole(from, to, 0, kind, got)
      }
    }
  }
  let done = 0  // everything up to here has been drawn
  const isLoose = list => {
    let end = 0
    for (let item = list.firstChild; item; item = item.nextSibling) {
      for (let c = item.firstChild; c; c = c.nextSibling) {
        if (end && line(c.from).number > end + 1) return true
        end = line(c.to).number
      }
    }
    return false
  }
  const TOP = [0, 0]
  /** The look of a callout's lines while they are written. */
  const inBox = (from, to, depth, kind) => l => styled(['callout', depth && 'in', l.number === line(from).number && 'first', l.number === line(to).number && 'last', /^[\s>]*$/.test(l.text) && 'gap'].filter(Boolean).join(' '), depth ? `--d: ${depth}` : '', kind)
  /** Lines that reading leaves out take no space here either, until the cursor is in them. */
  function vanish(from, to) {
    const first = line(from), last = line(to)
    for (let n = first.number; n <= last.number; n++) quiet.add(n)
    // Between two empty lines, one of them goes with it, or there would be a space for each.
    let above = first.number - 1, end = last.to
    while (quiet.has(above)) above--
    if ((!above || !doc.line(above).length) && last.number < doc.lines && !doc.line(last.number + 1).length) {
      quiet.add(last.number + 1)
      end = doc.line(last.number + 1).to
    }
    const nothing = new Shown('nothing', () => el('div', { className: 'piece' }), 0), item = add({ from: first.from, to: end, piece: true, isBlock: true, isUnseen: true })
    item.off.push(Decoration.replace({ block: true, widget: nothing }).range(first.from, end))
    eachLine(from, to, l => item.on.push(faint.range(l.from, l.to)))
  }
  function block(node, depth, margins) {
    const { name } = node
    drawExtra(node.from + 1, depth)
    if (node.to <= done) return
    // The rest of a paragraph whose start was a formula.
    const from = Math.max(node.from, done && line(done).to + 1), { to } = node
    if (from > to) return
    const style = depth ? `--d: ${depth}` : ''
    const isFirst = line(from).number > last.line  // or it begins beside the marker of its list

    if (name === 'BulletList' || name === 'OrderedList') {
      const loose = isLoose(node), start = parseInt(text.slice(from, from + 9)) || 0
      let n = start, isTop = true
      for (let item = node.firstChild; item; item = item.nextSibling) {
        if (item.name !== 'ListItem') continue
        if (item.from >= done) listItem(item, depth + 1, name === 'OrderedList' ? n : null, Math.max(isTop && !depth ? gaps.ul[0] : 0, loose ? gaps.p[0] : 0))
        for (let c = item.firstChild; c; c = c.nextSibling) if (c.name !== 'ListMark') block(c, depth + 1, loose ? gaps.p : TOP)
        n++
        isTop = false
      }
      drawExtra(to, depth + 1)
      if (!depth) last.below = Math.max(last.below, gaps.ul[1])
      return
    }
    const heading = /^(ATX|Setext)Heading(\d)$/.exec(name)
    if (heading && from === node.from && !/^\s*#+$/.test(text.slice(from, to))) {
      if (isFirst) place(from, to, gaps['h' + heading[2]])
      const item = add({ from: line(from).from, to: line(to).to })
      eachLine(from, to, l => always.push(styled('h' + heading[2], style).range(l.from)))
      const marks = node.getChildren('HeaderMark')
      if (heading[1] === 'Setext') {
        const over = line(marks[0].from).from - 1
        item.off.push(hide.range(over, line(to).to))
        item.on.push(faint.range(marks[0].from, marks[0].to))
        return inline(node, from, over)
      }
      const begins = marks[0].to + /^[ \t]*/.exec(text.slice(marks[0].to, to))[0].length
      item.off.push(hide.range(from, begins))
      item.on.push(faint.range(from, begins))
      let ends = to
      if (marks[1]) {
        ends = marks[1].from - /[ \t]*$/.exec(text.slice(begins, marks[1].from))[0].length
        item.off.push(hide.range(ends, to))
        item.on.push(faint.range(ends, to))
      }
      return inline(node, begins, ends)
    }
    if (name === 'Paragraph' || name === 'Task' || heading) {
      const raw = text.slice(from, to)
      WIKI.lastIndex = 0
      const m = WIKI.exec(raw)
      if (isFirst && m?.[1] && !isPicture(m[2]) && /^\s*(\^[A-Za-z0-9-]{1,100}\s*)?$/.test(raw.slice(m[0].length))) {
        const got = ask(inner(from, to), from)
        if (got && /class="embed"/.test(got.html)) return whole(from, to, depth, 'embed', got, { look: 'text', isBelow: true })
      }
      if (isFirst && /^<[^]*>\s*$/.test(raw) && ask(inner(from, to), from)?.isEmpty) return vanish(from, to)  // <a name="here"></a>
      const definition = name === 'Paragraph' && DEFINITION.exec(text.slice(from, Math.min(to, from + 310)))
      if (!depth || isFirst) place(from, to, margins ?? gaps.p)
      else last = { line: Math.max(last.line, line(to).number), below: margins[1] }
      if (definition && definition[1][0] !== '^') return always.push(faint.range(from, to))
      let begins = from
      if (definition) {
        // A footnote's text: its number stands where a list's would.
        begins = from + definition[0].length
        const number = notes.indexOf(unikey(definition[1].slice(1))) + 1
        const item = add({ from, to: begins - 1 })
        item.off.push(hide.range(from, begins), styled('li', `--d: ${depth + 1}; list-style-type: ${number ? `'${number}. '` : 'disc'}`).range(line(from).from))
        item.on.push(faint.range(from, begins))
      } else if (depth) eachLine(from, to, l => { if (l.number > line(from).number || isFirst) always.push(styled('in', style).range(l.from)) })
      if (depth && isFirst) {
        const indent = from - line(from).from
        if (indent) always.push(hide.range(from - indent, from))
      }
      if (name === 'Task') begins = Math.min(to, from + 4)
      return inline(node, begins, to)
    }
    if (name === 'Blockquote') {
      const isCallout = /^>\s*\[!/.test(text.slice(from, from + 20)), kids = node.node.getChildren('Paragraph')
      let isPlain = !isCallout && !depth
      for (let c = node.firstChild; c; c = c.nextSibling) isPlain &&= c.name === 'QuoteMark' || (c.name === 'Paragraph' && !/\$\$|%%/.test(text.slice(c.from, c.to)))
      const look = styled('quote', style), marks = [], more = /^\s*>?\s*/
      node.cursor().iterate(n => { if (n.name === 'QuoteMark') marks.push([n.from, Math.min(line(n.from).to, n.to + (text[n.to] === ' ' ? 1 : 0))]) })
      if (!isPlain) {
        const got = isFirst ? ask(inner(from, to), from) : undefined
        // A callout keeps its look. Which color a name has is for the reader to say, and kept for while it draws the next one.
        const name = /^>[ \t]*\[!([\w-]{1,40})/.exec(text.slice(from, from + 60))?.[1].toLowerCase(), kind = /^<\w+ class="callout" data-kind="(\w+)"/.exec(got?.html)?.[1]
        if (kind) kinds.set(name, kind)
        // A box that begins a quote has more space around it, and that shows outside the quote.
        const item = whole(from, to, depth, isCallout || /^<blockquote>\s*<(?:div|details|figure) /.test(got?.html) ? 'callout' : 'blockquote', got, { look: isCallout && (kind || !got) ? inBox(from, to, depth, kinds.get(name)) : 'quote' })
        for (const [a, b] of marks) item.on.push(faint.range(a, b))
        for (const p of kids) inline(p, p.from, p.to, item, null)
        return
      }
      place(from, to, gaps.blockquote)
      eachLine(from, to, l => {
        always.push(look.range(l.from))
        if (/^\s*>?\s*$/.test(l.text)) always.push(styled('gap').range(l.from))
      })
      const starts = new Set([line(from).number, ...kids.map(p => line(p.from).number)])
      for (const [a, b] of marks) {
        // Later lines of a paragraph are run together with the mark in between, below.
        if (starts.has(line(a).number) || /^\s*>\s*$/.test(line(a).text)) add({ from: line(a).from, to: b - 1, off: [hide.range(a, b)], on: [faint.range(a, b)] })
      }
      for (const p of kids) inline(p, p.from, p.to, null, more)
      return
    }
    if (name === 'Quiet') {
      const l = line(from)
      return l.text.slice(0, from - l.from).trim() || (depth && !isFirst) ? always.push(faint.range(from, to)) : vanish(from, to)
    }
    if (isDirective(node)) {
      const got = isFirst || !depth ? ask(inner(from, to), from) : undefined
      const kind = /^<\w+[^>]*? class="callout" data-kind="(\w+)"/.exec(got?.html)?.[1], first = line(from), end = line(to)
      const item = whole(from, to, depth, /^<(?:div class=")?(pre|formula|box aside)\b/.exec(got?.html)?.[1] ?? 'tabs', got, { look: kind ? inBox(from, to, depth, kind) : 'src', isBelow: got ? /^<figure[^>]*>\s*<p><img/.test(got.html) : isFirst || !depth })
      if (kind) item.on.push(faint.range(from, first.to), ...(end.number > first.number && /^[\s>]*[:`~]{3,}\s*$/.test(end.text) ? [faint.range(end.from, end.to)] : []))
      return
    }
    if (name === 'FencedCode' || name === 'CodeBlock') {
      const lines = inner(from, to).split('\n')
      let code = lines
      if (name === 'FencedCode') code = lines.slice(1, node.getChildren('CodeMark').length > 1 ? -1 : undefined)
      else code = doc.sliceString(line(from).from, to).split('\n').map(s => s.replace(/^( {4}|\t)/, ''))
      const shown = code.length ? code.join('\n') + '\n' : ''
      return whole(from, to, depth, 'pre', isFirst || !depth ? { key: 'code ' + shown, make: () => el('pre', {}, el('code', { textContent: shown })) } : undefined,
        { look: 'src code', isMade: true }).code = name === 'FencedCode' ? 1 : 0
    }
    if (name === 'HorizontalRule') return whole(from, to, depth, 'hr', { key: 'hr', make: () => el('hr') }, { look: 'text', isMade: true })
    if (name === 'Table') {
      // Its lines stay whole and scroll sideways, for which they are made as long as the longest.
      let most = 0
      eachLine(from, to, l => { most = Math.max(most, l.length) })
      const item = whole(from, to, depth, 'table', isFirst || !depth ? ask(inner(from, to), from) : undefined, { look: l => styled('src sheet', `${style}; --rest: ${most - l.length}`) })
      node.cursor().iterate(n => { if (n.name === 'TableDelimiter') item.on.push(faint.range(n.from, n.to)) })
      return
    }
    // HTML, up to where everything it opens is closed.
    let end = to, open = 0
    for (let n = node; n; n = n.nextSibling) {
      if (/^(HTMLBlock|CommentBlock)$/.test(n.name)) for (const m of text.slice(n.from, n.to).replace(/<!--[^]*?(?:-->|$)/g, '').matchAll(/<(\/?)(details|div|table|center|blockquote|p|ul|ol|li|dl|figure|tbody|thead|tr|td|th|h[1-6])\b[^>]*?(\/?)>/gi)) open += m[1] ? -1 : m[3] ? 0 : 1
      if (open <= 0) { end = n.to; break }
    }
    done = Math.max(done, end)
    const got = ask(inner(from, end), from)
    if (got?.isEmpty) {  // nothing of it shows on the page
      const written = text.slice(from, end)
      // A comment that isn't closed yet takes in the rest of the text, and that must stay in sight.
      if (isFirst && written.lastIndexOf('<!--') <= written.lastIndexOf('-->')) return vanish(from, end)
      place(from, end, gaps.p)
      return eachLine(from, end, l => always.push(faint.range(l.from, l.to)))
    }
    whole(from, end, depth, /^\s*<(\w+)/.exec(got?.html)?.[1], got)
  }
  function listItem(item, depth, number, up) {
    const l = line(item.from), mark = item.firstChild
    if (l.number <= last.line) return  // a list that begins beside the marker of another
    place(item.from, mark.to, [up, 0])
    const rest = text.slice(mark.to, l.to), after = /^[ \t]+/.exec(rest)?.[0].length ?? 0
    const style = `--d: ${depth}`
    if (!after) return always.push(styled('in', style).range(l.from))
    // Only the first of several spaces belongs to the marker when what follows is code.
    let begins = mark.to + (after > 4 ? 1 : after)
    const box = /^\[([ xX])\][ \t]/.exec(text.slice(begins, begins + 4))
    const it = add({ from: l.from })
    if (box) {
      const at = begins + 1
      begins += 3 + /^[ \t](?:[ \t]+(?=\S))?/.exec(text.slice(begins + 3, l.to))[0].length
      it.off.push(instead('box ' + /x/i.test(box[1]), () => {
        const e = el('input', { type: 'checkbox', checked: /x/i.test(box[1]), className: 'tick' })
        e.setAttribute('aria-label', 'Done')
        return e
      }).range(l.from, begins), styled('li task', style).range(l.from))
      it.box = at
    } else {
      const kind = number === null ? ['disc', 'circle'][depth - 1] ?? 'square' : 'decimal'
      it.off.push(hide.range(l.from, begins), styled('li', `${style}; list-style-type: ${kind}${number === null ? '' : `; counter-set: list-item ${number}`}`).range(l.from))
    }
    it.to = begins - 1
    // As written, the marker hangs where the bullet was, so the words stay where they are.
    it.on.push(faint.range(l.from, begins), styled('in', `${style}; text-indent: -${widthOf(text.slice(l.from, begins)).toFixed(1)}px`).range(l.from))
  }
  for (let n = tree.topNode.firstChild; n; n = n.nextSibling) block(n, 0)
  drawExtra(doc.length + 1, 0)
  for (let n = last.line + 1; n <= doc.lines; n++) if (!doc.line(n).length) always.push(styled('gap').range(doc.line(n).from))
  return { items, always, wanted, tree: CM.syntaxTree(state) }
}

// ---- Keys. While a save is under way the box is locked, and none of these may change it ----
const MARKER = /^((?:[ \t]*>[ \t]?)*[ \t]*)(?:([-*+])|(\d{1,9})([.)]))([ \t]+)(\[[ xX]\][ \t]+)?/
const isCode = (state, pos) => { for (let n = CM.syntaxTree(state).resolveInner(pos, -1); n; n = n.parent) if (/Code/.test(n.name)) return true }
/** Enter goes on with a list or a quote, and ends it on an empty item. */
function onEnter({ state, dispatch }) {
  if (state.readOnly) return true
  const { from, to } = state.selection.main, line = state.doc.lineAt(from), m = MARKER.exec(line.text) ?? /^([ \t]*(?:>[ \t]?)+)/.exec(line.text)
  const inCode = isCode(state, from), isIn = m && from >= line.from + m[0].length && !inCode
  const done = spec => { dispatch(state.update({ ...spec, scrollIntoView: true, userEvent: 'input' })); return true }
  if (!isIn) {
    // Only what was typed: the usual Enter also takes away spaces after the cursor, and two of them mean a break.
    const insert = '\n' + (inCode ? /^[ \t]*/.exec(line.text)[0].slice(0, from - line.from) : '')
    return done({ changes: { from, to, insert }, selection: { anchor: from + insert.length } })
  }
  const isEmpty = from === to && !line.text.slice(m[0].length).trim()
  if (isEmpty && m[5] && /^[ \t]+$/.test(m[1])) return CM.indentLess({ state, dispatch })
  if (isEmpty) return done({ changes: { from: line.from, to: line.to }, selection: { anchor: line.from } })
  const next = m[1] + (m[2] ?? (m[3] ? +m[3] + 1 + m[4] : '')) + (m[5] ?? '') + (m[6] ? '[ ] ' : '')
  return done({ changes: { from, to, insert: '\n' + next }, selection: { anchor: from + 1 + next.length } })
}
/** Backspace right after a list's marker takes the whole marker. Anywhere else it takes one letter. */
function onBackspace(view) {
  if (view.state.readOnly) return true
  const { main } = view.state.selection, line = view.state.doc.lineAt(main.head), m = MARKER.exec(line.text)
  if (!main.empty || !m || main.head !== line.from + m[0].length || isCode(view.state, main.head)) return CM.deleteCharBackwardStrict(view)
  view.dispatch({ changes: { from: line.from + m[1].length, to: main.head }, userEvent: 'delete.backward' })
  return true
}
/** Changes the start of each selected line, after the quote marks that the first of them has too. `change` says how. */
function eachStart({ state, dispatch }, change) {
  const { main } = state.selection, marks = quoteOf(state.doc.lineAt(main.from).text).split('>').length - 1, changes = []
  const quote = new RegExp(`^(?:[ \\t]*>[ \\t]?){0,${marks}}`)
  for (let at = main.from; at <= main.to;) {
    const line = state.doc.lineAt(at), start = line.from + quote.exec(line.text)[0].length
    if (main.empty || main.to > line.from) changes.push(change(start, state.sliceDoc(start, line.to)))
    at = line.to + 1
  }
  const set = state.changes(changes)
  dispatch(state.update({ changes: set, selection: { anchor: set.mapPos(main.anchor, 1), head: set.mapPos(main.head, 1) }, scrollIntoView: true, userEvent: 'input.indent' }))
  return true
}
const quoteOf = text => /^(?:[ \t]*>[ \t]?)*/.exec(text)[0]
/** Tab moves an item of a list in, and is a tab anywhere else. */
function onTab(view) {
  const { state } = view, { from } = state.selection.main, { text } = state.doc.lineAt(from)
  if (state.readOnly) return true
  const isQuoted = quoteOf(text) && !isCode(state, from)
  if (!MARKER.test(text) && !(isQuoted && !state.selection.main.empty) || isCode(state, from)) return CM.insertTab(view)
  return isQuoted ? eachStart(view, at => ({ from: at, insert: state.facet(CM.indentUnit) })) : CM.indentMore(view)
}
function onShiftTab(view) {
  const { state } = view, { text } = state.doc.lineAt(state.selection.main.from), quote = quoteOf(text)
  if (state.readOnly) return true
  const indent = new RegExp(`^(?:\\t| {1,${state.facet(CM.indentUnit).replace('\t', '    ').length}})`)
  if (quote && indent.test(text.slice(quote.length))) return eachStart(view, (from, rest) => ({ from, to: from + (indent.exec(rest)?.[0].length ?? 0) }))
  return /^\s+/.test(text) && CM.indentLess(view)
}
/** Puts `mark`, * or **, around what is selected, or takes it away. */
const around = mark => ({ state, dispatch }) => {
  if (state.readOnly) return true
  const { from, to } = state.selection.main, n = mark.length
  // One star on each side is italic, two are bold, and three are both.
  const stars = Math.min(/\**$/.exec(state.sliceDoc(Math.max(0, from - 9), from))[0].length, /^\**/.exec(state.sliceDoc(to, to + 9))[0].length)
  const has = n === 1 ? stars % 2 === 1 : stars >= 2
  dispatch(state.update({
    changes: has ? [{ from: from - n, to: from }, { from: to, to: to + n }] : [{ from, insert: mark }, { from: to, insert: mark }],
    selection: { anchor: from + (has ? -n : n), head: to + (has ? -n : n) }, userEvent: 'input',
  }))
  return true
}
/** Page names, after [[. */
async function offerPages(cx) {
  const typed = cx.matchBefore(/\[\[[^\[\]\n|#]*$/)
  if (!typed || isCode(cx.state, cx.pos)) return null
  let all
  try { all = await files() } catch { return null }
  const nameOf = path => path.split('/').pop().replace(/\.(md|markdown)$/i, '')
  const count = {}
  for (const [path] of all) count[nameOf(path).toLowerCase()] = (count[nameOf(path).toLowerCase()] ?? 0) + 1
  const options = byName(all, typed.text.slice(2).toLowerCase().split(/\s+/).filter(Boolean)).map(({ path, title }) => {
    // Of pages with the same name, the path tells which.
    const name = count[nameOf(path).toLowerCase()] > 1 ? path.replace(/\.(md|markdown)$/i, '') : nameOf(path)
    return {
      label: title, detail: path,
      apply(view, _, from, to) {
        if (view.state.readOnly) return
        // The rest of a link that was there before: ]], or a heading or other words and then ]].
        const rest = /^(?:(?:\\?\||#)(?:(?!\[\[|\]\]).)*)?\]\]/.exec(view.state.sliceDoc(to, view.state.doc.lineAt(to).to))?.[0]
        view.dispatch({ changes: { from, to, insert: name + (rest ? '' : ']]') }, selection: { anchor: from + name.length + (rest ?? ']]').length }, userEvent: 'input.complete' })
      },
    }
  })
  return { from: typed.from + 2, options, filter: false }
}

/** How much two texts share at their start and at their end. An emoji is two halves here, and is never cut between them. */
function sharedEnds(a, b) {
  const most = Math.min(a.length, b.length)
  let same = 0, end = 0
  while (same < most && a[same] === b[same]) same++
  if (/[\uD800-\uDBFF]/.test(a[same - 1] ?? '')) same--
  while (end < most - same && a.at(-1 - end) === b.at(-1 - end)) end++
  if (end && /[\uDC00-\uDFFF]/.test(a.at(-end))) end--
  return [same, end]
}

/**
 * The box. `draw` asks the reader for pieces, `changed` hears when the text does, and `panel` is where the search goes.
 * `above` is the space under what comes before the box. Has the few things editor.js needs of it.
 */
async function openTyping({ text, isPlain, above, panel, draw, changed }) {
  const { EditorState, EditorView, StateEffect, StateField, Transaction } = CM
  const shared = { gaps: measureGaps(), drawn: new Map(), above, kinds: new Map(), signs: new Map(), latest: new Map(), refused: new Set() }
  const { drawn, latest, refused } = shared
  /** Gets the pieces the reader hasn't drawn yet. */
  async function fetchPieces({ pieces, properties, notes, links, page }) {
    const got = await draw({ pieces: [...pieces.values()], notes, links, page, properties: properties?.[1] })
    let n = 0
    for (const [key, { text }] of pieces) {
      const html = got.pieces[n++]
      keep(key, html)
      if (html === null) refused.add(text)
      if (page && drawn.has(key)) latest.set(text, drawn.get(key))
    }
    if (properties) keep(properties[0], got.properties)
  }
  const isWanting = state => { const { pieces, properties } = state.field(looks).wanted; return pieces.size > 0 || !!properties }
  function keep(key, html) {
    if (html === null) return  // the reader couldn't, so it stays as it is written
    const t = el('template')
    t.innerHTML = html
    const only = t.content.children.length === 1 && t.content.firstElementChild
    // Brackets around words with a link in them are no link.
    const a = only && only.childNodes.length === 1 && only.querySelector(':scope > a')
    drawn.set(key, {
      key, html, isEmpty: !t.content.textContent.trim() && !t.content.querySelector(':not(a, b, i, em, strong, span, p, div, center)'), inside: only?.tagName === 'P' ? only.innerHTML : html,
      link: a && { className: a.className, attributes: Object.fromEntries(['href', 'title', 'rel'].filter(n => a.hasAttribute(n)).map(n => [n, a.getAttribute(n)])) },
    })
  }

  const redraw = StateEffect.define(), hold = StateEffect.define(), wake = StateEffect.define()
  // What takes no space also shows when it is anywhere in what is selected, or it could be deleted unseen.
  const touches = (item, state) => state.selection.ranges.some(r => [r.head, r.anchor].some(p => p >= item.from && p <= item.to) || (item.isUnseen && r.from < item.to && r.to > item.from))
  let hasTouched = false  // until the person does something, the page looks as it did
  /** Which items show as written: none until the page is awake, and the same ones while the mouse is down. */
  function settle(was, state) {
    const on = new Set()
    if (was.isAwake) for (const item of was.items) if (touches(item, state)) on.add(item)
    if (was.set && on.size === was.on.size && [...on].every(i => was.on.has(i))) return was
    const ranges = [...was.always]
    for (const item of was.items) {
      let w = item.within
      while (w && on.has(w)) w = w.within
      if (!w) ranges.push(...(on.has(item) ? item.on : item.off))
    }
    return { ...was, on, set: Decoration.set(ranges.filter(Boolean), true) }
  }
  /** A slip in how something is drawn must not keep anyone from typing. Then the text shows as written. */
  function read(state, held = new Map()) {
    try { return readPage(state, shared, held) } catch (err) {
      console.error(err)
      return { items: [], always: [], wanted: { pieces: new Map(), properties: null, notes: [], links: '' }, tree: CM.syntaxTree(state) }
    }
  }
  const looks = StateField.define({
    create: state => settle({ ...read(state), isAwake: hasTouched, isHeld: false, on: new Set() }, state),
    update(was, tr) {
      let now = was
      const isNew = tr.docChanged || tr.effects.some(e => e.is(redraw)) || CM.syntaxTree(tr.state) !== was.tree
      for (const e of tr.effects) if (e.is(hold)) now = { ...now, isHeld: e.value }
      if (!now.isAwake && (tr.isUserEvent('select') || tr.isUserEvent('input') || tr.effects.some(e => e.is(wake)))) now = { ...now, isAwake: true }
      if (isNew) {
        const held = new Map([...was.on].filter(i => i.below).map(i => [tr.changes.mapPos(i.from, -1), i.below]))
        now = { ...now, ...read(tr.state, held), on: new Set(), set: null }
      }
      return (now === was && !tr.selection) || (now.isHeld && !isNew) ? now : settle(now, tr.state)
    },
    provide: f => [EditorView.decorations.from(f, v => v.set)],
  })
  let asking
  const askSoon = view => {
    clearTimeout(asking)
    asking = setTimeout(async () => {
      if (plain || !isWanting(view.state)) return
      // Without an answer the text just stays as it is written, until the next change.
      try { await fetchPieces(view.state.field(looks).wanted) } catch { return }
      if (!plain) view.dispatch({ effects: redraw.of(null) })
    }, 120)
  }
  /** The line of a table the cursor is in, when it shows as written. */
  const sheetAt = view => {
    const { node } = view.domAtPos(view.state.selection.main.head)
    return (node.nodeType === 1 ? node : node.parentElement).closest('.sheet')
  }
  /** To the end or the start of a table's line, where the usual keys stop at what is on screen. */
  const toEdge = isEnd => {
    const go = isPicking => view => {
      if (!sheetAt(view)) return false
      const { main } = view.state.selection, line = view.state.doc.lineAt(main.head), head = isEnd ? line.to : line.from
      view.dispatch({ selection: { anchor: isPicking ? main.anchor : head, head }, scrollIntoView: true, userEvent: 'select' })
      return true
    }
    const some = { run: go(false), shift: go(true) }
    return [{ key: isEnd ? 'End' : 'Home', ...some }, { mac: isEnd ? 'Cmd-ArrowRight' : 'Cmd-ArrowLeft', ...some }]
  }
  // The lines of a table scroll sideways together, and with the cursor. An element around them all would do that by itself,
  // but then CodeMirror mixes up letters made of several keys, and dictation.
  let aside = 0, hasMoved = false
  const setAside = view => { for (const l of view.contentDOM.getElementsByClassName('sheet')) l.scrollLeft = aside }
  const across = EditorView.updateListener.of(u => {
    hasMoved ||= u.selectionSet || u.docChanged
    u.view.requestMeasure({
      key: 'across',
      read(view) {
        const line = sheetAt(view), at = line && hasMoved && view.coordsAtPos(view.state.selection.main.head)
        hasMoved = false
        if (!line) aside = 0
        if (!at) return
        const { left, right } = line.getBoundingClientRect()
        aside = Math.max(0, line.scrollLeft + Math.min(0, at.left - left - 24) + Math.max(0, at.left - right + 24))
      },
      write: (_, view) => setAside(view),
    })
  })
  const rich = [looks, across, EditorView.updateListener.of(u => { if (u.docChanged && isWanting(u.state)) askSoon(u.view) })]
  /** Up and Down go into a drawn piece, by its last line or its first, where the usual ones step over it. */
  const into = isDown => view => {
    const { main } = view.state.selection, { items } = view.state.field(looks, false) ?? {}
    if (!items || !main.empty) return false
    const to = view.moveVertically(main, isDown).head
    const met = items.filter(i => i.isBlock && (isDown ? i.from > main.head && i.from <= to : i.to < main.head && i.to >= to)).sort((a, b) => a.from - b.from).at(isDown ? 0 : -1)
    if (!met) return false
    const line = view.state.doc.lineAt(isDown ? met.from : met.to), here = view.state.doc.lineAt(main.head)
    view.dispatch({ selection: { anchor: Math.min(line.to, line.from + main.head - here.from) }, scrollIntoView: true, userEvent: 'select' })
    return true
  }
  const mode = new CM.Compartment(), lock = new CM.Compartment(), syntax = new CM.Compartment()
  const syntaxOf = text => ({ blocks: mystLanguage, words: wordLanguage }[isMyst(text)] ?? language)
  shared.isMystIn = state => syntax.get(state) !== language
  // The first ::: in a page makes it a MyST page, and taking the last one out makes it another again.
  const switchSyntax = EditorState.transactionExtender.of(tr => {
    const next = tr.docChanged && syntaxOf(tr.newDoc.toString())
    return next && next !== syntax.get(tr.startState) ? { effects: syntax.reconfigure(next) } : null
  })
  let plain = isPlain
  const unit = /^\t+(?:[-*+]|\d+[.)]) /m.test(text) ? '\t' : /^ {2}[-*+] /m.test(text) ? '  ' : '    '
  const look = isIt => EditorView.editorAttributes.of({ class: isIt ? 'plain' : 'rich' })
  const start = EditorState.create({
    doc: text,
    extensions: [
      syntax.of(syntaxOf(text)), switchSyntax, CM.history(), CM.indentUnit.of(unit), EditorState.tabSize.of(4), EditorView.lineWrapping, lock.of([]),
      CM.search({ top: true, scrollToMatch: range => EditorView.scrollIntoView(range, { y: 'center' }) }),
      EditorView.scrollMargins.of(() => ({ top: 52, bottom: 24 })),  // the bar covers the top
      CM.panels({ topContainer: panel }),
      CM.autocompletion({ override: [offerPages], icons: false }),
      EditorView.contentAttributes.of({ spellcheck: 'true', autocorrect: 'on', autocapitalize: 'on', 'aria-label': 'The page\u2019s text' }),
      CM.keymap.of([
        { key: 'Enter', run: onEnter, shift: onEnter }, { key: 'Backspace', run: onBackspace }, { key: 'Tab', run: onTab }, { key: 'Shift-Tab', run: onShiftTab },
        { key: 'ArrowDown', run: into(true) }, { key: 'ArrowUp', run: into(false) }, ...toEdge(true), ...toEdge(false),
        { key: 'Mod-b', run: around('**') }, { key: 'Mod-i', run: around('*') },
        ...CM.searchKeymap.filter(k => /^(Mod-f|Mod-g|F3|Escape)$/.test(k.key)), ...CM.historyKeymap, ...CM.defaultKeymap.filter(k => k.key !== 'Mod-Alt-\\'),  // which would change the indent of what is selected
      ]),
      EditorView.updateListener.of(u => { if (u.docChanged) { hideCard(); changed() } }),
      mode.of(look(true)),
    ],
  })
  // Everything is drawn before the page changes over, so that nothing jumps.
  const first = start.update({ effects: mode.reconfigure([look(false), rich]) }).state
  if (!plain && isWanting(first)) await fetchPieces(first.field(looks).wanted).catch(() => {})
  const view = new EditorView({ state: plain ? start : first.update({ effects: redraw.of(null) }).state })

  // ---- The mouse ----
  /** Puts the cursor in the text of a drawn piece, at the words that were clicked. */
  function enter(piece, e) {
    const at = view.posAtDOM(piece), { items } = view.state.field(looks)
    const some = items.filter(i => i.piece && i.from <= at && at <= i.to), item = some.find(i => i.from === at) ?? some[0]
    if (!item) return
    const source = view.state.sliceDoc(item.from, item.to), hit = caretAt(e.clientX, e.clientY)
    let to = item.from
    if (hit && piece.contains(hit.node)) {
      const r = new Range()
      r.setStart(piece, 0)
      r.setEnd(hit.node, hit.offset)
      const before = r.toString()
      if (item.code !== undefined) {
        const rows = before.split('\n'), l = view.state.doc.line(Math.min(view.state.doc.lines, view.state.doc.lineAt(item.from).number + item.code + rows.length - 1))
        const indent = /^\s*/.exec(source)[0].length + (item.code ? 0 : 4)
        to = Math.min(l.from + indent + rows.at(-1).length, l.to, item.to)
      } else to = item.from + (spot(piece.textContent, before.length, source, before.length / Math.max(1, piece.textContent.length)) ?? 0)
    }
    view.dispatch({ selection: { anchor: to }, userEvent: 'select.pointer' })
    view.focus()
  }
  // Before the key does anything, or it would be typed into something that is only drawn.
  for (const kind of ['keydown', 'beforeinput', 'paste', 'compositionstart']) view.contentDOM.addEventListener(kind, e => {
    if (hasTouched || e.metaKey && e.key !== 'v' || /^(Meta|Control|Shift|Alt|CapsLock)$/.test(e.key)) return
    hasTouched = true
    view.dispatch({ effects: wake.of(null) })
  }, true)
  // Typing over a selection is done in the text. Left to the browser, it changes what is drawn, and from that the text
  // can't always be told: the selection may begin or end in something that shows otherwise.
  view.contentDOM.addEventListener('beforeinput', e => {
    const { state } = view
    if (e.inputType !== 'insertText' || !e.data || e.isComposing || state.selection.main.empty || state.readOnly) return
    e.preventDefault()
    e.stopImmediatePropagation()
    view.dispatch(state.replaceSelection(e.data), { scrollIntoView: true, userEvent: 'input.type' })
  }, true)
  // The same for letters made of several keys, and for dictation, which can't be stopped: what is selected goes first.
  view.contentDOM.addEventListener('compositionstart', () => {
    const { state } = view
    if (!state.selection.main.empty && !state.readOnly) view.dispatch(state.replaceSelection(''), { userEvent: 'input.type' })
  }, true)
  const isPiece = e => e.target.closest('.piece'), isWithin = (at, item) => item.from <= at && at <= item.to
  view.dom.addEventListener('mousedown', e => {
    if (e.button || plain || !view.contentDOM.contains(e.target)) return
    if (e.target.matches('.tick') || (isCmd(e) && e.target.closest('a'))) return e.preventDefault(), e.stopPropagation()
    if (isPiece(e)) return
    view.dispatch({ effects: hold.of(true) })
    addEventListener('mouseup', () => setTimeout(() => view.dispatch({ effects: hold.of(false) })), { once: true })
  }, true)
  view.dom.addEventListener('click', e => {
    if (plain || !view.contentDOM.contains(e.target)) return
    const a = e.target.closest('a')
    if (a) e.preventDefault()  // a click is for typing. Cmd+click follows.
    if (a && isCmd(e)) return a.href && window.open(a.href, '_blank', 'noopener')
    if (e.target.matches('.tick')) {
      e.preventDefault()
      const at = view.posAtDOM(e.target), item = view.state.field(looks).items.find(i => i.box && i.from <= at && at <= i.to)
      if (item && !view.state.readOnly) view.dispatch({ changes: { from: item.box, to: item.box + 1, insert: e.target.checked ? 'x' : ' ' }, userEvent: 'input' })
      return
    }
    const piece = isPiece(e)
    if (!piece || !getSelection().isCollapsed) return
    if (e.target.closest('summary, .names > button')) {  // it folds or shows another tab, and typing goes on
      setTimeout(() => view.requestMeasure())
      return view.focus()
    }
    enter(piece, e)
  }, true)
  // What opens, closes or loads in a piece changes its height. A box stays the way the person left it.
  const boxes = new Map([...document.querySelectorAll('main > details, main > :not(.embed) details')].map(d => [d.querySelector('summary')?.textContent, d.open]))
  const restore = () => {
    view.contentDOM.querySelectorAll('.piece details:not([data-seen])').forEach(d => {
      d.dataset.seen = ''
      d.open = boxes.get(d.querySelector('summary')?.textContent) ?? d.open
    })
    restoreTabs(view.contentDOM)
  }
  view.dom.addEventListener('toggle', e => { boxes.set(e.target.querySelector('summary')?.textContent, e.target.open); view.requestMeasure() }, true)
  view.dom.addEventListener('scroll', ({ target: l }) => {
    // A line that is already as far as it goes says nothing about the others.
    if (!l.matches('.sheet') || Math.abs(l.scrollLeft - Math.min(aside, l.scrollWidth - l.clientWidth)) < 1) return
    aside = l.scrollLeft
    setAside(view)
  }, true)
  for (const kind of ['load', 'beforematch']) view.dom.addEventListener(kind, () => setTimeout(() => view.requestMeasure()), true)
  new MutationObserver(restore).observe(view.contentDOM, { childList: true, subtree: true })
  restore()

  return {
    dom: view.dom,
    get value() { return view.state.doc.toString() },
    /** New text for the box, when the file changed. The cursor and the undo steps stay with the words around them. */
    set value(text) {
      // Undo must not bring back what someone else replaced.
      this.replace(text, { annotations: Transaction.addToHistory.of(false) })
    },
    /** New text for the box, which undo takes back in one step. */
    replace(text, spec = { userEvent: 'input' }) {
      const was = this.value
      const [from, end] = sharedEnds(was, text)
      view.dispatch({ changes: { from, to: was.length - end, insert: text.slice(from, text.length - end) }, ...spec })
    },
    /** What changed in the file, put in around what was typed: [first line, line after the last, new lines], in order. `text` is what
     * comes out. The cursor and what is on screen stay where they are. Undo takes back only what was typed, as with `value`.
     * `take` is asked right before, and when it says no, nothing changes. True when it was done. */
    async join(changes, text, take = () => true) {
      const { doc } = view.state, start = n => (n < doc.lines ? doc.line(n + 1).from : doc.length + 1)
      const set = view.state.changes(changes.map(([a, b, lines]) => {
        let from = start(a), to = start(b), insert = lines.map(l => l + '\n').join('')
        // The last line has nothing after it, so there the line break before goes along.
        if (to > doc.length) [from, to, insert] = [Math.max(0, from - 1), doc.length, (from ? '\n' + insert : insert).slice(0, -1)]
        // Only the letters that differ, so that the cursor and the undo steps keep their place within a line too.
        const [same, end] = sharedEnds(doc.sliceString(from, to), insert)
        return { from: from + same, to: to - end, insert: insert.slice(same, insert.length - end) }
      }))
      const next = set.apply(doc)
      if (next.toString() !== text) {  // the box must have what is in the file
        if (!take()) return false
        this.value = text
        return true
      }
      const moved = at => {  // with its line, also when new lines come right before that
        const { from, number } = doc.lineAt(at), isNew = changes.some(([a, b]) => a < number && number <= b)
        return isNew ? set.mapPos(at, -1) : set.mapPos(from, 1) + at - from
      }
      const spec = ({ anchor, head } = view.state.selection.main) => ({
        changes: set, selection: { anchor: moved(anchor), head: moved(head) }, annotations: Transaction.addToHistory.of(false),
      })
      if (!plain) {  // drawn first, or the page would jump when it is
        const after = view.state.update(spec()).state
        if (isWanting(after)) await fetchPieces(after.field(looks).wanted).catch(() => {})
      }
      if (!take()) return false
      const at = this.heightOf(this.cursor) === null ? this.top : this.cursor, y = this.heightOf(at)
      view.dispatch(spec())  // the cursor may have moved since
      if (y !== null) this.pin(moved(at), y)
      return true
    },
    get readOnly() { return view.state.readOnly },
    set readOnly(is) { view.dispatch({ effects: lock.reconfigure(is ? EditorState.readOnly.of(true) : []) }) },
    get isPlain() { return plain },
    get cursor() { return view.state.selection.main.head },
    set cursor(at) { view.dispatch({ selection: { anchor: at } }) },
    focus: () => view.contentDOM.focus({ preventScroll: true }),
    /** Scrolls so that the text at `at` is `y` pixels down the window. When it is in a drawn piece, `inPiece` says where in that. */
    pin(at, y, inPiece = () => null) {
      const drawn = view.state.field(looks, false)?.items.find(i => i.piece && isWithin(at, i))
      for (let n = 0; n < 6; n++) {
        const piece = drawn && [...view.contentDOM.querySelectorAll('.piece')].find(e => isWithin(view.posAtDOM(e), drawn))
        const box = view.coordsAtPos(at, 1)
        const off = ((piece && inPiece(piece)) ?? box?.top ?? view.documentTop + view.lineBlockAt(at).top) - y
        if (Math.abs(off) < 1) break
        scrollBy(0, off)
        view.requestMeasure()
      }
    },
    /** Where the text at `at` is in the window, or null when it isn't on screen. */
    heightOf(at) {
      const top = view.coordsAtPos(at, 1)?.top
      return top > 40 && top < innerHeight ? top : null
    },
    /** The first text on screen. */
    get top() { return view.posAtCoords({ x: view.contentDOM.getBoundingClientRect().left + 2, y: 60 }, false) },
    /** To the plain text, or back. The text, the cursor and the undo steps are the same ones. */
    async toggle() {
      hasTouched = true
      const at = this.heightOf(this.cursor) === null ? this.top : this.cursor, y = this.heightOf(at) ?? 60
      if (plain) {
        const next = view.state.update({ effects: mode.reconfigure([look(false), rich]) }).state
        if (isWanting(next)) await fetchPieces(next.field(looks).wanted).catch(() => {})
      }
      plain = !plain
      view.dispatch({ effects: mode.reconfigure(plain ? look(true) : [look(false), rich]) })
      this.pin(at, y)
      this.focus()
    },
  }
}
