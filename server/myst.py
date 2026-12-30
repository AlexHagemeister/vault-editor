"""MyST, the markdown of technical docs: figures, tables, notes, tabs, cards, and references to them (mystmd.org/guide).

Only for a page that has a sign of MyST in it (`is_myst`), so other pages are drawn as if this file weren't here.
Blocks become tokens for mistune, `number` then walks them in page order to count figures and find what has a label,
and the words in between are read last, so a reference may come before what it names.

What a page says is only ever put in as text, or goes through the page's own `link` and `image`.
An option that ends up in the HTML is a number, or one of a few words known here.
"""
import csv, html, re
from urllib.parse import unquote

from formula import to_mathml
from mistune.util import striptags
from render import CALLOUTS, IMAGES, Page, data_to, slug

ROLES = 'ref numref eq doc download button term abbr abbreviation math sub subscript sup superscript kbd keyboard u underline del delete sc smallcaps'
ROLE = r'\{(?P<role_name>' + ROLES.replace(' ', '|') + r')\}(?P<ticks>`{1,3})(?!`)(?P<role_text>[^`]{1,2000})(?P=ticks)(?!`)'
# What may come before a block on its line: the marks of quotes and lists.
START = r'[ \t>]*(?:(?:[-*+]|\d+[.)])[ \t]+)*'
TARGET = r'^ {0,3}\((?P<label_name>[^\s()]{1,200})\)=[ \t]*(?:\n|$)'
# A comment, and where a page is cut into parts.
COMMENT = r'^ {0,3}%(?!%)[^\n]*(?:\n|$)'
CUT = r'^ {0,3}\+\+\+(?:[ \t][^\n]*)?(?:\n|$)'
# A formula with a label after it. As a paragraph of its own, or the $$ at its end would start another formula.
LABELED_FORMULA = r'^ {0,3}\$\$[^$]{1,5000}?\$\$[ \t]*\([^\s()]{1,200}\)[ \t]*(?:\n|$)'
# For `is_myst`: a quick look, signs of MyST within a line, code there with the role before it, and the start of a list's item or a footnote.
MAYBE = re.compile(r'(?::::|```|~~~)[ \t]*\{|\)=|\}`|\[\]\(#')
IN_LINE = re.compile(r'\{(?:' + ROLES.replace(' ', '|') + r')\}`+[^`]|\[\]\(#')
CODE_IN_LINE = re.compile(r'(\{[\w:-]+\})?(?<!`)(`+)(?!`)[^\n]*?(?<!`)\2(?!`)')
ITEM = r'^ {0,3}(?:(?:[-*+]|\d+[.)])[ \t]|\[\^)'
# Blocks of code, of which the first line stays since it may be MyST, and hidden text.
UNREAD = re.compile(rf'^(?:({START}(`{{3,}}(?=[^`\n]*$)|~{{3,}})[^\n]*)(?:.*?\n[ \t>]*\2[`~]*[ \t]*$|.*)|{START}(?:<!--(?:.*?-->|.*)|%%(?:[^%]|%(?!%)){{0,50000}}?%%[ \t]*$))', re.M | re.S)
# The start of a block, up to its }, for `survey` to write in where on the page it is, as this option.
HEAD = re.compile(rf'^{START}(?::{{3,}}|`{{3,}}|~{{3,}})[ \t]*\{{[^}}\n]+(?=\}})', re.M)
AT = 'at-in-page'
# For `names_in`: a label on a line of its own, as an option, or in the head of a block; one of a formula; a heading, in both ways to write
# one, and what makes it more than words; and what a link or a footnote by name leads to.
NAMED = re.compile(rf'^{START}(?:#\|[ \t]*)?(?:\(([^\s()]{{1,200}})\)=|:?(?:label|name):[ \t]+(\S[^\n]{{0,300}})|(?::{{3,}}|`{{3,}}|~{{3,}})[ \t]*\{{([^}}\n]{{1,500}})\}})', re.M)
EQUATION = re.compile(r'\$\$[ \t]*\(([^\s()]{1,200})\)[ \t]*$|\\label\{([^{}\n]{1,200})\}', re.M)
ODD = re.compile(r'[*_<>\[\]{}$&\\^~=%]|https?:')
DEFINED = re.compile(r'^ {0,3}\[[^\]\n]+\]:[^\n]*', re.M)
CELL = re.compile(r'(?:#\|[^\n]*\n){0,30}?#\|[ \t]*label:[ \t]*(\S[^\n]*)')
HEADED = re.compile(rf'^{START}#{{1,6}}[ \t]+(\S[^\n]{{0,500}})|^ {{0,3}}(\S[^\n]{{0,500}})\n {{0,3}}(?:=+|-+)[ \t]*$', re.M)

NOTES = 'note tip hint important attention caution warning danger error seealso'.split()
TABLES = 'table list-table csv-table'.split()
CODE = 'code code-block code-cell sourcecode'.split()
SMALL = {'sub': 'sub', 'subscript': 'sub', 'sup': 'sup', 'superscript': 'sup', 'kbd': 'kbd class="key"', 'keyboard': 'kbd class="key"', 'u': 'u', 'underline': 'u',
         'del': 'del', 'delete': 'del', 'sc': 'span class="caps"', 'smallcaps': 'span class="caps"'}
# A paragraph with nothing but pictures in it.
PICTURES = re.compile(r'(?:\s|!\[[^\]\n]*\]\([^)\n]*\)|!\[\[[^\]\n]*\]\]|<img\b[^>]*>)+$')
PICTURE = re.compile(r'!\[|<img\b')
NO = ('false', 'no', 'off', '0')
# An address that starts with what kind it is.
OUT = re.compile('[a-z][a-z0-9+.-]+:', re.I)


def is_myst(text):
    """What a page has of MyST: 'blocks', or only 'words' (roles, and references without words), or '' for nothing.
    What is in code or hidden doesn't count. Only with blocks do lines like `% this` hide, which mean something else elsewhere."""
    if not MAYBE.search(text):
        return ''
    found, is_list = '', False
    for line in UNREAD.sub(r'\1', text).split('\n'):
        if re.match(ITEM, line):
            is_list = True
        elif re.match(r'\S', line):
            is_list = False
        elif not is_list and re.match(r' {4}| {0,3}\t', line):
            continue  # code, by its indent
        rest = re.sub('^' + START, '', line)
        if re.match(DIRECTIVE, rest) or re.match(TARGET, rest):
            return 'blocks'
        # The role before some code stays, and the code itself goes.
        if IN_LINE.search(CODE_IN_LINE.sub(r'\1`x', line)):
            found = 'words'
    return found


def names_in(low, draw):
    """The labels and the headings that a page may have, from its text in small letters. Quick, for every page of a folder at once:
    some may only be in code, which `survey` tells. Only a heading with more than words in it is drawn, with `draw`."""
    labels, headings, odd = set(), set(), []
    for label, option, head in NAMED.findall(low) if ')=' in low or 'label' in low or 'name' in low or '{' in low else ():
        options = read_head(head)[1] if head else {}
        labels |= {one_name(label or option or options.get('label') or options.get('name') or ''), one_name(uncommented(option))}
    if '$$' in low or '\\label' in low:
        labels |= {one_name(a or b) for a, b in EQUATION.findall(low)}
    for heading, underlined in HEADED.findall(low):
        heading = heading or underlined
        if ODD.search(CODE_IN_LINE.sub(r'\1', heading)):
            odd.append(heading)
        else:
            headings |= heading_names(heading.replace('`', ''))
    if odd:
        try:
            # With the addresses and footnotes that they may name.
            headings |= set(survey(draw, '\n\n'.join([f'# {h}' for h in odd] + DEFINED.findall(low)), 'words')['headings'])
        except Exception:  # then a link to one of these isn't found
            pass
    return labels - {''}, headings


def one_name(label):
    """A label as MyST compares it: capitals, quotes, and how much space is in it don't matter. Everything else does."""
    return ' '.join(re.sub('[\'\u2018\u2019"\u201c\u201d]', '', label).lower().split())


def uncommented(value):
    """A value in YAML without the quotes around it or the comment after it."""
    quoted = re.match(r'''(["'])(.*?)\1\s*(?:#.*)?$''', value)
    return quoted[2] if quoted else re.sub(r'(?:^|\s+)#.*', '', value)


def heading_names(says):
    """What a link may call a heading by: the id it has here, and MyST's, with a dash for each sign, with or without its quotes."""
    names = {slug(html.escape(says)) or 'section'}
    for text in (says, re.sub('[\'\u2018\u2019"\u201c\u201d]', '', says)):
        if re.search('[a-zA-Z0-9]', text):
            names.add(re.sub('-+', '-', re.sub('^(?=[0-9-])', 'id-', re.sub('[^a-z0-9-]', '-', text.strip().lower()))).strip('-'))
    return names


# ---- Reading a block ----
class Block:
    """One ::: or ``` block with a {name}: its `arg`, the words after the name; its `options`; and its `body`, the lines in it."""

    def __init__(self, parser, state, head, arg, body, is_code):
        self.parser, self.state, self.arg, self.is_code = parser, state, arg.strip(), is_code
        self.name, self.options = read_head(head)
        more, self.body = read_options(body)
        for key, value in more.items():
            self.options[key] = f'{self.options[key]} {value}' if key == 'class' and key in self.options else self.options.get(key, value)
        self.classes = self.options.get('class', '').split()

    def option(self, *names):
        return next((self.options[n] for n in names if n in self.options), '')

    def is_on(self, name):
        return name in self.options and self.options[name].lower() not in NO

    def parse(self, text=None):
        """The body, or some other lines, as tokens."""
        child = self.state.child_state((self.body if text is None else text).rstrip('\n') + '\n')
        self.parser.parse(child)
        return [t for t in child.tokens if t['type'] != 'blank_line']


def read_head(head):
    """{name .class #label key="value"}, as a name and options."""
    name, options = '', {}
    for key, quoted, bare, word in re.findall(r'([\w-]+)=(?:"([^"]*)"|(\S+))|(\S+)', head):
        if key:
            options[key] = quoted or bare
        elif word[0] == '.':
            options['class'] = f'{options.get("class", "")} {word[1:]}'.strip()
        elif word[0] == '#':
            options['label'] = word[1:]
        else:
            name = name or word
    return name, options


def read_options(body):
    """The options a body begins with, and the rest: lines like `:key: value`, or `key: value` between two lines of ---."""
    lines, options = body.split('\n'), {}
    n = 0
    if lines[0].rstrip() == '---':
        end = next((i for i, line in enumerate(lines) if i and line.rstrip() == '---'), None)
        if end and not all(re.match(r'\s|[\w-]+:(?:\s|$)|- |$', line) for line in lines[1:end]):
            end = None  # words between two lines
        last = None
        for line in lines[1:end] if end else []:
            m = re.match(r'([\w-]+):(?:\s+(.*))?$', line)
            if m:
                last = m[1]
                options[last] = uncommented((m[2] or '').strip()) if last in ('label', 'name') else re.sub(r'''^(["'])(.*)\1$''', r'\2', (m[2] or '').strip())
            elif last:
                options[last] = f'{options[last]} {line.strip()}'.strip()
            elif line.strip():
                return {}, body
        n = end + 1 if end else 0
    else:
        while n < len(lines):
            m = re.match(r':([^:\s]+):(?:\s+(.*))?\s*$', lines[n])
            if not m:
                break
            options.setdefault(m[1], (m[2] or '').strip())
            n += 1
    return options, '\n'.join(lines[n:])


def token(type, children=(), text=None, **attrs):
    return {'type': type, 'attrs': attrs, **({'children': list(children)} if text is None else {'text': text})}


def parse_directive(parser, m, state):
    fence, arg = m['fence'], m['fence_arg']
    start = min(m.end() + 1, len(state.src))
    # As in MyST, it ends at the first line of as many or more. So a block around others needs more than they have.
    end = re.compile(rf'^ {{0,3}}{fence[0]}{{{len(fence)},}}[ \t]*(?:\n|$)', re.M).search(state.src, start)
    body = state.src[start:end.start() if end else len(state.src)]
    after = end.end() if end else len(state.src)
    if m['fence_in']:
        body = re.sub(rf'^ {{1,{len(m["fence_in"])}}}', '', body, flags=re.M)
    if state.depth() >= parser.max_nested_level - 1:
        state.append_token({'type': 'block_code', 'raw': state.src[m.start():after]})
        return after
    block = Block(parser, state, m['fence_head'], arg, body, fence[0] != ':')
    made = MAKE.get(block.name, make_other)(block)
    label = block.option('label', 'name')
    if not label and block.name == 'code-cell' and CELL.match(block.body):
        label = uncommented(CELL.match(block.body)[1])
    if label:
        made = made if made['type'] in OURS else token('box', [made], look='group')
        made['attrs']['label'] = label
    state.append_token(made)
    return after


def parse_fence(parser, m, state):
    directive = re.compile(DIRECTIVE, re.M).match(state.src, m.start())
    return parse_directive(parser, directive, state) if directive else parser.parse_fenced_code(m, state)


def parse_target(parser, m, state):
    state.append_token({'type': 'target', 'raw': m['label_name']})
    return m.end()


def parse_labeled_formula(parser, m, state):
    state.append_token({'type': 'paragraph', 'text': m[0].strip()})
    return m.end()


def parse_comment(parser, m, state):
    state.append_token({'type': 'blank_line'})  # which ends the paragraph before it
    return m.end()


def parse_cut(parser, m, state):
    state.append_token({'type': 'cut'})
    return m.end()


# ---- What each block becomes ----
def is_path(words):
    """Whether what comes after {figure} or {table} names a file, and isn't the caption."""
    return bool(re.match(r'(?:#|https?:)\S+$', words) or words.lower().endswith(IMAGES) or re.match(r'\S*[/.]\w+(?:[?#]\S*)?$', words))


def size(value):
    """A width as the HTML attribute takes it: 300, or 50%."""
    m = re.match(r'(\d{1,4})(?:\.\d+)?\s*(px|%|r?em)?$', value.strip())
    n = int(m[1]) if m else 0
    return '' if not n else f'{min(n, 100)}%' if m[2] == '%' else str(n * 17 if m[2] in ('em', 'rem') else n)


def make_figure(b):
    """A figure or a table: its caption, and what it shows, which may be named after its name or written in it."""
    is_table = b.name in TABLES
    words, shown = [], []
    if b.arg and is_path(b.arg):
        shown.append({'type': 'shot', 'raw': b.arg, 'attrs': {'alt': b.option('alt'), 'width': size(b.option('width', 'w'))}})
    elif b.arg:
        words.append(token('paragraph', text=b.arg))
    has_caption = is_table and words
    for t in {'list-table': make_rows, 'csv-table': make_csv}.get(b.name, Block.parse)(b):
        is_words = t['type'] == 'paragraph' and not PICTURES.match(t['text']) or t['type'] == 'list' and not is_table
        (words if is_words and not has_caption else shown).append(t)
    caption = token('caption', words)
    kind = re.sub(r'[^\w -]', '', b.option('kind')).lower() or ('table' if is_table else 'figure')
    align = b.option('align')
    return token('figure', [caption] + shown if is_table else shown + [caption], kind=kind, at=b.option(AT), align=align if align in ('left', 'right') else 'left' if is_table and align != 'center' else '',
                 number='' if b.name == 'image' or b.option('enumerated', 'numbered').lower() in NO else b.option('enumerator') or None)


def make_rows(b):
    """A table written as a list of rows, each a list of cells. Anything else in it shows as it is."""
    body = b.parse()
    rows = [item['children'] for item in body[0]['children']] if len(body) == 1 and body[0]['type'] == 'list' else []
    if not rows or not all(len(row) == 1 and row[0]['type'] == 'list' for row in rows):
        return body
    return [make_table([[cell['children'] for cell in row[0]['children']] for row in rows], b)]


def make_csv(b):
    cut = {'tab': '\t', 'space': ' '}.get(b.option('delim'), b.option('delim')[:1] or ',')
    try:
        def read(text):
            return [row for row in csv.reader(text.strip('\n').split('\n'), delimiter=cut, skipinitialspace=True) if row]
        head = read(b.option('header')) if b.option('header') else []
        rows = head + read(b.body)
    except (csv.Error, TypeError, ValueError):
        rows = []
    if not rows:
        return [{'type': 'block_code', 'raw': '\n'.join(filter(None, [b.option('header'), b.option('file', 'url'), b.body])) + '\n'}]
    return [make_table([[[token('words', text=cell)] for cell in row] for row in rows], b, len(head))]


def make_table(rows, b, head=0):
    n = re.match(r'\d{1,3}$', b.option('header-rows'))
    head += int(n[0]) if n else 0
    # A short row stays short: filled up to the widest, a small page could make a huge table.
    return token('rows', [token('row', [token('cell', cell, is_head=i < head) for cell in row]) for i, row in enumerate(rows)])


def make_note(b):
    """A note, warning and the like, which look like Obsidian's callouts, and a box that folds."""
    kind = next((c for c in b.classes if c in NOTES), 'note') if b.name == 'admonition' else 'plain' if b.name == 'dropdown' else b.name
    title, inside = b.arg, b.parse()
    if title and not inside and b.name != 'dropdown':
        title, inside = '', b.parse(title)
    if not title and len(inside) > 1:
        # A heading, or a first line that is all bold, is the title.
        bold = inside[0]['type'] == 'paragraph' and re.match(r'\*\*((?:[^*\n]|\*(?!\*))+)\*\*\s*$', inside[0]['text'])
        if bold or inside[0]['type'] == 'heading':
            title = bold[1] if bold else inside[0]['text']
            inside.pop(0)
    name = {'seealso': 'See also', 'dropdown': 'More'}.get(b.name, (kind if b.name == 'admonition' else b.name).capitalize())
    folds = b.name == 'dropdown' or 'dropdown' in b.classes or 'open' in b.options
    kind = 'tip' if kind == 'seealso' else CALLOUTS.get(kind, kind)
    return token('callout', [token('headline', text=title or name, folds=folds)] + inside, kind=kind, folds=folds,
                 is_open=b.is_on('open'), has_icon=b.option('icon').lower() not in NO, words=title or name)


def make_tab(b):
    tab = token('tab', b.parse(), title=b.arg or 'Tab', sync=b.option('sync'))
    return {**make_set([{**tab, 'is_first': b.is_on('selected')}]), 'is_lone': True}


def make_tabs(b):
    """Tabs, after anything else that was written between them."""
    inside = b.parse()
    tabs = [t['children'][-1] for t in inside if 'is_lone' in t]
    others = extra(b) + [t for t in inside if 'is_lone' not in t]
    return make_set(tabs, others) if tabs else token('box', others, look='group')


def make_set(tabs, others=()):
    first = next((i for i, tab in enumerate(tabs) if tab['is_first']), 0)
    for i, tab in enumerate(tabs):
        tab['attrs']['is_open'] = i == first
    return token('tabs', [*others, {'type': 'tab_names', 'raw': [(t['attrs']['title'], t['attrs']['sync'] or t['attrs']['title'], t['attrs']['is_open']) for t in tabs]}, *tabs])


def extra(b):
    """Words after the name of a block that has no use for them."""
    return [token('paragraph', text=b.arg)] if b.arg else []


def make_group(b):
    return token('box', extra(b) + b.parse(), look='group')


def make_grid(b):
    # One number for each width of screen, the widest last. A grid of twelve is for sizes that a pane has no room for.
    n = int((re.findall(r'\d{1,3}', b.arg) or ['2'])[-1])
    return token('box', ([] if re.match(r'[\d\s]*$', b.arg) else extra(b)) + b.parse(), look='grid', columns=2 if n > 4 else max(n, 1))


def make_card(b):
    head, foot, body = b.option('header'), b.option('footer'), b.body
    # Or as Sphinx has it: the header before a line of ^^^, and the footer after a line of +++.
    cut = None if head or foot else re.search(r'^\^{3,}[ \t]*$', body, re.M)
    if cut and not re.search(r'^ {0,3}(?::{3}|`{3})', body[:cut.start()], re.M):
        head, body = b.parse(body[:cut.start()]), body[cut.end():]
    inside = b.parse(body)
    at = next((i for i, t in enumerate(inside) if t['type'] == 'cut'), None)
    if at is not None and not foot:
        inside, foot = inside[:at], inside[at + 1:]
    link = b.option('link', 'url')

    def part(what, look):
        return [token('box', [token('words', text=what)] if isinstance(what, str) else what, look=look)] if what else []
    title = [token('card_title', text=b.arg, to=link)] if b.arg or link else []
    return token('box', part(head, 'head') + title + inside + part(foot, 'foot'), look='card')


def make_aside(b):
    return token('box', ([token('headline', text=b.arg, folds=False)] if b.arg else []) + b.parse(), look='aside')


def make_math(b):
    return {'type': 'formula', 'raw': f'{b.arg}\n{b.body}'.strip(), 'attrs': {'box': 'div'}}


def make_code(b):
    code = {'type': 'block_code', 'raw': b.body.rstrip('\n') + '\n', 'attrs': {'info': b.arg or 'text'}}
    caption = b.option('caption')
    return token('figure', [token('caption', [token('paragraph', text=caption)]), code], kind='code', align='left', number='') if caption else code


def make_other(b):
    """A block that isn't known here: its name, and all that is in it."""
    options = ' \u00b7 '.join(f'{k}: {v}' if v else k for k, v in b.options.items())
    inside = [{'type': 'block_code', 'raw': b.body.rstrip('\n') + '\n'}] if b.is_code and b.body.strip() else b.parse()
    return token('box', [{'type': 'called', 'raw': b.name, 'attrs': {'options': options, 'title': b.arg}}] + extra(b) + inside, look='other')


MAKE = {**dict.fromkeys(['figure', 'image'] + TABLES, make_figure), **dict.fromkeys(NOTES + ['admonition', 'dropdown'], make_note),
        **dict.fromkeys(['aside', 'margin', 'sidebar', 'topic'], make_aside), **dict.fromkeys(CODE, make_code),
        **dict.fromkeys(['tab-set', 'tabSet'], make_tabs), **dict.fromkeys(['tab-item', 'tabItem', 'tab'], make_tab),
        **dict.fromkeys(['card', 'grid-item-card'], make_card), **dict.fromkeys(['div', 'grid-item'], make_group),
        'grid': make_grid, 'math': make_math}
OURS = {'figure', 'callout', 'tabs', 'box'}  # the tokens that take a label

# ::: and ``` that start a block. After ::: any name does, but not {.class} or {key=value}, which pandoc and Quarto write.
# After ``` only one from here: {r}, {python} and {mermaid} are code in R Markdown and Quarto.
COLONS = r':{3,}(?=[ \t]*\{[a-zA-Z](?![\w:-]*=))'
TICKS = r'(?:`{3,}(?=[^`\n]*$)|~{3,})(?=[ \t]*\{(?:' + '|'.join([*MAKE, *'include literalinclude raw glossary toctree bibliography iframe'.split()]) + r'|pr(?:oo)?f:[\w-]+)(?![\w:=-]))'
DIRECTIVE = rf'^(?P<fence_in> {{0,3}})(?P<fence>{COLONS}|{TICKS})[ \t]*\{{(?P<fence_head>[^}}\n]{{1,500}})\}}(?P<fence_arg>[^\n]*)$'


# ---- Numbers and labels ----
def number(md, state):
    """Counts the figures and tables, and notes what each label is on: its id, what a reference to it says, its number and its title."""
    env, page = state.env, md.renderer
    counts = env.setdefault('counts', {})
    page.labels, page.headings = env.setdefault('labels', {}), env.setdefault('headings', {})
    headings = []
    taken = {label[0] for label in page.labels.values()}

    def plain(text):
        return html.unescape(striptags(page(md.inline(text, {'ref_links': {}}), state))).strip()

    def walk(tokens, around=None):
        waiting = []
        for i, t in enumerate(tokens):
            kind = t['type']
            if kind == 'blank_line':
                continue
            if kind == 'target':
                waiting.append(t['raw'])
                continue
            attrs = t['attrs'] = t.get('attrs') or {}  # its own, since an id may go in
            names = [name for name in waiting + ([attrs.pop('label')] if kind != 'heading' and 'label' in attrs else []) if slug(name)]
            waiting, id, says, n, title = [], '', '', '', ''
            if kind == 'heading':
                says = title = plain(t['text'])
                headings.append((t, says))
            elif kind == 'figure':
                at = attrs.pop('at', '')
                if 'starts' in env and at.isdecimal():
                    env['starts'][int(at)] = dict(counts)
                says, n = count(attrs, around, names)
                caption = next(c for c in t['children'] if c['type'] == 'caption')
                title = plain(caption['children'][0].get('text', '')) if caption['children'] else ''
                caption['attrs']['number'] = says if caption['children'] or names else ''
                says = says or title
                if names:
                    id = page_id(names)
                    # Each of several pictures has a letter.
                    several = [p for c in t['children'] if c['type'] == 'paragraph' for p in PICTURE.findall(c['text'])]
                    for j in range(len(several) if 1 < len(several) < 27 else 0):
                        page.labels.setdefault(one_name(f'{names[-1]}-{chr(97 + j)}'), (id, says + chr(97 + j), n + chr(97 + j), title))
            elif 'formula' in (kind, *(c['type'] for c in t.get('children', ())[:1])) or kind == 'paragraph' and re.match(r'\s*(?:\$\$|\\begin\{)', t.get('text', '')):
                says = 'the formula'
                names += [a or b for a, b in EQUATION.findall(t.get('raw') or t.get('text', ''))]
            elif kind == 'callout' and names:
                says = title = plain(attrs['words'])
            elif kind in ('block_code', 'box'):
                what, title, options = called(t)
                if kind == 'block_code':  # a block that is shown as code
                    label = options.get('label') or options.get('name')
                    names += [label] if label else []
                title = plain(title) if names and title else ''
                says = title
                if what == 'exercise' and not {'nonumber', 'unnumbered'} & options.keys() and options.get('enumerated', '').lower() not in NO:
                    says, n = count({'kind': what, 'number': None}, None, names)
            names = [name for name in names if slug(name)]
            if names:
                id = id or page_id(names)
                for name in names:
                    page.labels.setdefault(one_name(name), (id, says or name, n, title or name))
                if kind == 'heading':
                    t['attrs']['label'] = id
                elif kind in OURS:
                    attrs['id'] = id
                else:
                    tokens[i] = token('box', [t], id=id)
            walk(t.get('children', ()), n if kind == 'figure' else around)

    letters = {}

    def called(t):
        """The name, title and options of a block that isn't drawn as what it is."""
        if t['type'] == 'block_code':
            m = re.match(r'\{([^}\n]+)\}[ \t]*(.*)', (t.get('attrs') or {}).get('info') or '')
            name, options = read_head(m[1]) if m else ('', {})
            return (name, m[2].strip(), {**options, **read_options(t['raw'])[0]}) if name else ('', '', {})
        first = next(iter(t['children']), {})
        if first.get('type') != 'called':
            return '', '', {}
        return first['raw'], first['attrs']['title'], dict((part + ': ').split(': ', 1) for part in first['attrs']['options'].split(' \u00b7 '))

    def page_id(names):
        """The id of what has these labels. No other label's thing has it, also when only signs tell the two labels apart."""
        new = next((name for name in names if one_name(name) not in page.labels), None)
        if new is None:
            return page.labels[one_name(names[0])][0]
        id = base = slug(new)
        while id in taken:
            again[base] = again.get(base, 1) + 1
            id = f'{base}-{again[base]}'
        taken.add(id)
        return id
    again = {}

    def count(attrs, around, names):
        kind, n = attrs['kind'], attrs['number']
        if n is None and around:  # a figure in a figure
            letters[around] = letters.get(around, -1) + 1
            n = around + chr(97 + letters[around] % 26)
        elif n is None:
            counts[kind] = counts.get(kind, 0) + 1
            n = str(counts[kind])
        return (f'{kind.capitalize()} {n}' if n else ''), n

    page.is_counting = True
    try:
        walk(state.tokens)
    finally:
        page.is_counting = False
    # No heading takes the id of a label, unless the label is its own. Then what each may be called by: first of all its id.
    times, more = dict.fromkeys(taken, 0), []
    for t, says in headings:
        own = slug(html.escape(says)) or 'section'
        times[own] = times.get(own, -1) + (own != t['attrs'].get('label'))
        end = f'-{times[own]}' if times[own] and own != t['attrs'].get('label') else ''
        t['attrs']['own'] = own + end
        page.headings.setdefault(own + end, (own + end, says, '', says))
        more += [(name, own + end, says) for name in heading_names(says)] + [(name + end, own + end, says) for name in heading_names(says) if end]
    for name, id, says in more:
        page.headings.setdefault(name, (id, says, '', says))
    page.ids.update(times)
    if env.get('only_count'):
        state.tokens = []


def survey(draw, text, least=''):
    """What `draw` needs to know of a page to draw a part of it by itself, or None without MyST. With `least`, a page without it is
    gone through too, as one that has that."""
    kind = is_myst(text) or least
    if not kind:
        return None
    env = {'myst': kind, 'only_count': True, 'labels': {}, 'headings': {}, 'counts': {}, 'starts': {}}
    # Where a figure is can't be seen from inside a list or a quote, so each is told, as an option.
    draw(HEAD.sub(lambda m: f'{m[0]} {AT}={m.start()}', text), env)
    return env


def at_part(known, at):
    """The same for the part of a page that begins at `at`: how many figures and tables come before it.
    `starts` has that for each of them, in the order they are counted."""
    counts = next((counts for start, counts in known['starts'].items() if start >= at), {})
    return {'myst': known['myst'], 'labels': known['labels'], 'headings': known['headings'], 'counts': dict(counts)}


# ---- Within a line ----
def parse_role(inline, m, state):
    state.append_token({'type': 'role', 'raw': m['role_text'].strip(), 'attrs': {'name': m['role_name'], 'is_linked': state.in_link}})
    return m.end()


def brief(text):
    """What a reference says of what it leads to. A long title in full at each of many references would make a huge page."""
    return text if len(text) <= 300 else text[:300].rstrip() + '\u2026'


def made(text):
    """For changes.js: that the words of a link are made from what it leads to, and what the page itself says there."""
    return '' if text and not re.search('%s|{number}|{name}', text) else f' data-made="{html.escape(text)}"'


class MystPage(Page):
    """Draws a page with MyST in it. `title` gives the title of the page at a path, `label` finds a label on other pages,
    `unshown` a file that isn't shown here, and `place` the id that a label or a heading has on a page."""
    labels, headings = {}, {}
    is_counting = False  # while `number` goes through the page, and it isn't known yet what labels it has

    def __init__(self, find, embed=None, title=None, label=None, unshown=None, place=None):
        super().__init__(find, embed)
        self.title, self.label, self.unshown, self.place = title, label, unshown, place

    def named_here(self, to):
        """What a label on this page is on, or a heading by its words. As in `number`, or None."""
        return self.labels.get(one_name(to)) or self.headings.get(slug(to))

    def named_there(self, to):
        """The same for a label on another page, as Folder.labeled gives it, or None."""
        return self.label(to) if self.label and not self.is_counting else None

    def link(self, text, url, title=None, is_wiki=False, is_embed=False):
        whole, hash, to = unquote(html.unescape(url)).rpartition('#')
        written = url
        if url.startswith('#') and to and (not text or to[0] != '^'):
            return self.reference(text, to, written=url)
        found = None
        if not OUT.match(url):
            found = self.find(url, is_wiki)
            # MyST takes a label without its # too.
            if not found and not is_wiki and not re.search('[/.#]', to) and (self.named_here(to) or self.named_there(to)):
                return self.reference(text, to, written=url)
            if found and hash and self.place and not self.is_counting:
                id = self.place(found[0], to)
                url = url if id is None else url.split('#')[0] + (id and '#' + id)
            other = None if found else self.other(text, url)
            if other:
                return other
        if not text and not OUT.match(url):
            shown = html.escape(found and self.title and brief(self.title(found[0])) or url)
            return super().link(shown, url, title, is_wiki, is_embed, written).replace('<a ', '<a data-made="" ', 1)
        return super().link(text or html.escape(url), url, title, is_wiki, is_embed, written)

    def other(self, text, url):
        """The name of a file that is there but isn't shown here, or None."""
        path, what = self.unshown and self.unshown(url) or ('', '')
        return f'<a class="other file" {data_to(url)}{"" if text else made("")} title="{what}, which can\u2019t be opened here: {html.escape(path)}">{text or html.escape(path.split("/")[-1])}</a>' if path else None

    def image(self, text, url, title=None, width='', is_wiki=False):
        alt = html.escape(html.unescape(striptags(text)))
        if OUT.match(url) and not re.match('https?:', url, re.I):
            return self.link(alt, url)
        return not self.find(url, is_wiki) and self.other(alt, url) or super().image(text, url, title, width, is_wiki)

    def reference(self, text, to, here=None, written=None):
        here, page, look = here or self.named_here(to), '', ''
        there = None if here else self.named_there(to)
        if there:
            page, path, here, also = there
            # MyST warns of a label that is on two pages, and which of them it takes depends on the order of the whole book.
            why = f'{path}. {also} has this label too, so it may not be the one that is meant.' if also else path
            look = f' class="pg{" unsure" if also else ""}" title="{html.escape(why)}"'
        if not here:
            return f'<a class="dead" {data_to(written or to)}{made(text)} title="No page here has this label: {html.escape(to)}">{text or html.escape(to)}</a>'
        id, says, n, title = here[0], *map(brief, here[1:])
        words = text
        for mark, value in (('%s', n or '?'), ('{number}', n or '?'), ('{name}', title)):
            text = text.replace(mark, html.escape(value))
        return f'<a {data_to(written or to)}{made(words)}{look} href="{page}{f"#h-{html.escape(id)}" if id else ""}">{text or html.escape(says)}</a>'

    def go(self, text, to):
        """A link to what a button or a card names: a label, or an address."""
        if self.named_here(to) or to.startswith('#') or not re.search(r'[/.]|^https?:|^mailto:', to):
            found = None if to.startswith('#') or self.named_here(to) else self.find(to, False)
            return super().link(text or html.escape(to), to) if found else self.reference(text, to.lstrip('#'))
        return self.link(text, to)

    def heading(self, text, level, label='', own='', **attrs):
        if not own:  # `number` doesn't go through footnotes
            return super().heading(text, level)
        return f'<h{level} id="h-{html.escape(own)}">{f"<span{named(label)}></span>" if label and label != own else ""}{text}</h{level}>\n'

    def role(self, raw, name, is_linked):
        text = html.escape(raw)
        if name == 'math':
            return to_mathml(raw, False)
        if name in ('abbr', 'abbreviation'):
            m = re.match(r'(.+?)\(([^()]+)\)$', raw, re.S)
            return f'<abbr title="{html.escape(m[2].strip())}">{html.escape(m[1].strip())}</abbr>' if m else f'<abbr>{text}</abbr>'
        if name in SMALL:
            return f'<{SMALL[name]}>{text}</{SMALL[name].split()[0]}>'
        m = re.match(r'([^<>]*)<([^<>]+)>$', raw)  # words <what they lead to>
        words, to = (html.escape(m[1].strip()), m[2].strip()) if m else ('', raw)
        if name == 'term':
            return f'<span class="term" title="In the glossary: {html.escape(to)}">{words or html.escape(to)}</span>'
        if is_linked:
            return words or html.escape(to)
        if name == 'button':
            return self.go(words, to).replace('<a ', '<a data-look="button" ', 1) if m else f'<span class="button">{text}</span>'
        return self.link(words, to) if name in ('doc', 'download') else self.reference(words, to.lstrip('#'))

    # ---- Blocks ----
    def shot(self, raw, alt, width):
        """What a figure names: a picture, another file, or something in a notebook, which isn't here."""
        if raw[0] == '#':
            what = self.reference('', raw[1:]) if self.named_here(raw) or self.named_there(raw[1:]) else f'<code>{html.escape(raw)}</code>, from a notebook or another page'
            return f'<p class="path">Shows {what}</p>\n'
        found = self.find(raw, False)
        if found and not found[0].lower().endswith(IMAGES):
            return f'<p>{self.link(html.escape(alt or found[0].split("/")[-1]), raw)}</p>\n'
        return f'<p>{self.image(html.escape(alt), raw, width=width)}</p>\n'

    def figure(self, text, kind, align, number, id='', label='', at=''):
        return f'<figure{named(id)} class="fig"{f" data-align={align}" if align else ""}>\n{text}</figure>\n'

    def caption(self, text, number=''):
        shown = f'<b>{html.escape(number)}</b>' if number else ''
        if text and shown:
            text = re.sub(r'^<p[^>]*>', lambda m: f'{m[0]}{shown} ', text) if text.startswith('<p') else f'<p>{shown}</p>\n{text}'
        return f'<figcaption>{text or f"<p>{shown}</p>"}</figcaption>\n' if text or shown else ''

    def rows(self, text):
        return f'<table>\n{text}</table>\n'

    def row(self, text):
        return f'<tr>\n{text}</tr>\n'

    def cell(self, text, is_head):
        tag = 'th' if is_head else 'td'
        return f'<{tag}>{text}</{tag}>\n'

    def words(self, text):
        return text

    def headline(self, text, folds):
        tag = 'summary' if folds else 'p'
        return f'<{tag} class="title">{text}</{tag}>\n'

    def callout(self, text, kind, folds, is_open, has_icon, words='', id='', label=''):
        tag = 'details' if folds else 'div'
        return (f'<{tag}{named(id)} class="callout" data-kind="{html.escape(kind)}"{"" if has_icon else " data-icon=no"}'
                f'{" open" if folds and is_open else ""}>\n{text}</{tag}>\n')

    def tabs(self, text, id='', label=''):
        return f'<div{named(id)} class="tabs">\n{text}</div>\n'

    def tab_names(self, tabs):
        return '<div class="names" role="tablist">' + ''.join(
            f'<button type="button" role="tab" aria-selected="{str(is_open).lower()}" data-sync="{html.escape(sync)}">{html.escape(title)}</button>'
            for title, sync, is_open in tabs) + '</div>\n'

    def tab(self, text, title, sync, is_open):
        # reader.js shows one at a time, and a search in the page opens the one it finds something in.
        return f'<div class="tab" role="tabpanel" aria-label="{html.escape(title)}"{"" if is_open else " hidden=until-found"}>\n{text}</div>\n'

    def box(self, text, look='', columns=0, id='', label=''):
        look = f' class="box {look}"' if look else ''
        return f'<div{named(id)}{look}{f" data-columns={columns}" if columns else ""}>\n{text}</div>\n'

    def card_title(self, text, to):
        if to:
            text = f'{text} {self.go("", to)}' if '<a' in text else self.go(text, to)
        return f'<p class="title">{text}</p>\n'

    def called(self, raw, options, title=''):
        return f'<p class="path">{html.escape(raw)}{f" <span>{html.escape(options)}</span>" if options else ""}</p>\n'

    def target(self, raw):
        return ''

    def cut(self):
        return ''


def named(id):
    return f' id="h-{html.escape(id)}"' if id else ''


def words(md):
    """For a page that only has roles and references."""
    md.inline.register('role', ROLE, parse_role, before='codespan')
    md.before_render_hooks.append(number)


def blocks(md):
    words(md)
    rules = [('fenced_directive', DIRECTIVE, parse_directive, 'fenced_code'), ('target', TARGET, parse_target, 'list'),
             ('comment', COMMENT, parse_comment, 'list'), ('cut', CUT, parse_cut, 'list'),
             ('labeled_formula', LABELED_FORMULA, parse_labeled_formula, 'formula_block')]
    for name, pattern, parse, before in rules:
        md.block.register(name, pattern, parse, before=before)
        for some in (md.block.block_quote_rules, md.block.list_rules):
            md.block.insert_rule(some, name, before=before)
    # A quote ends at a line of ``` too, and asks for the usual rule by its name.
    md.block.register('fenced_code', md.block.specification['fenced_code'] + '|' + re.sub(r'\?P<\w+>', '?:', DIRECTIVE), parse_fence)
