"""Markdown to HTML, the way Obsidian reads it: [[links]], ![[embeds]], footnotes
(both kinds), callouts, formulas, embedded pages, tables, task lists. Extends the
copy of mistune beside this file."""
import html, os, re, sys
from collections import Counter
from html.parser import HTMLParser
from urllib.parse import unquote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mistune  # noqa: E402
from formula import to_mathml  # noqa: E402
from mistune.plugins import table  # noqa: E402
from mistune.util import striptags, unikey  # noqa: E402

IMAGES = ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg')
# HTML a page may use. Any other tag is dropped, or shown as text when HTML has no such tag.
TAGS = set('a abbr b bdi bdo blockquote br caption center cite code col colgroup dd del details dfn div dl dt em figcaption '
           'figure font h1 h2 h3 h4 h5 h6 hr i ins kbd li mark ol p pre q rp rt ruby s samp small span strike strong sub '
           'summary sup table tbody td tfoot th thead time tr tt u ul var wbr'.split())
DROPPED = set('html head body title meta link base script style noscript template iframe frame frameset object embed param '
              'applet form input button textarea select option label fieldset svg g path rect circle line polygon defs use '
              'math canvas video audio source track picture section article header footer main nav aside dialog'.split())
ATTRS = set('align valign colspan rowspan open start reversed value width height title lang dir color'.split())


class Cleaner(HTMLParser):
    """Rebuilds a page's own HTML from the parts that are safe. What isn't known to be safe can't get through."""

    def __init__(self, page):
        super().__init__(convert_charrefs=False)
        self.page, self.out, self.hidden = page, [], ''

    def clean(self, text):
        # Past the last > no tag can end, and html.parser is slow to see that.
        end = text.rfind('>') + 1
        text = text[:end] + re.sub('<(?=[a-zA-Z/])', '&lt;', text[end:])
        try:
            self.feed(text)
            self.close()
        except (AssertionError, NotImplementedError):  # how html.parser gives up on a broken <![
            return html.escape(text)
        return ''.join(self.out)

    def add(self, text):
        if not self.hidden:
            self.out.append(text)

    def handle_starttag(self, tag, attrs):
        given = {k: v or '' for k, v in reversed(attrs)}
        if tag == 'img':
            self.add(self.page.image(html.escape(given.get('alt', '')), given.get('src', '')))
        elif tag == 'a' and 'href' in given:
            self.add(self.page.link('', given['href'])[:-len('</a>')])
        elif tag in TAGS:
            kept = ''.join(f' {k}="{html.escape(v)}"' for k, v in given.items() if k in ATTRS)
            self.add(f'<{tag}{kept}>')
        elif tag not in DROPPED:
            self.add(html.escape(self.get_starttag_text()))
        elif tag in ('script', 'style'):
            self.hidden = tag

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.hidden = ''

    def handle_endtag(self, tag):
        if tag == self.hidden:
            self.hidden = ''
        elif tag in TAGS:
            self.add(f'</{tag}>')
        elif tag not in DROPPED:
            self.add(html.escape(f'</{tag}>'))

    def handle_data(self, data):
        self.add(html.escape(data, quote=False))

    def handle_entityref(self, name):
        self.add(f'&{name};')

    def handle_charref(self, name):
        self.add(f'&#{name};')


def slug(text):
    return re.sub(r'[^\w\- ]', '', html.unescape(striptags(text))).strip().lower().replace(' ', '-')


def anchor(url):
    """The part of a link after #, as an id on the page: h- for a heading, b- for a block (#^name)."""
    part = unquote(url).rpartition('#')[2] if '#' in url else ''
    # The letter keeps it from being an id the reader's own page uses.
    return ('#b-' if part.startswith('^') else '#h-') + slug(part) if part else ''


# ---- What only Obsidian has, as rules for mistune ----
WIKI = r'!?\[\[(?P<wiki_to>[^\[\]|\\\n]{1,300})(?:\\?\|(?P<wiki_as>[^\]\n]{0,500}))?\]\]'
# What to step over, or count, to find where an inline note ends.
IN_NOTE = re.compile(r'(`+)(?!`).*?(?<!`)\1(?!`)|\\.|[\[\]]', re.S)
LONGEST_NOTE = 5000
# Each kind of callout, and the one whose color it takes.
CALLOUTS = {name: kind for kind, names in {
    'note': 'note info todo', 'tip': 'tip hint important abstract summary tldr', 'done': 'success check done',
    'question': 'question help faq', 'warning': 'warning caution attention', 'danger': 'danger error bug failure fail missing',
    'example': 'example', 'quote': 'quote cite'}.items() for name in names.split()}
FORMULA = r'(?<!\$)\$\$(?P<block_latex>[^$]{1,5000}?)\$\$(?!\$)|(?:(?<![\w$])|(?<=\w)(?=\$[\\^_{]))\$(?![\s$])(?P<latex>(?:[^$\n\\]|\\.){0,1000}?(?:[^\s$\\]|\\[^\s]))\$(?![\d$])'
FORMULA_BLOCK = r'^ {0,3}\$\$(?P<alone_latex>[^$]{1,5000}?)\$\$[ \t]*(?:\n|$)'
# "$5 (or $6", "$5-$6" and "$5/mo or 6$" are prices, and "$HOME/$USER" are names in a shell.
NOT_LATEX = re.compile(r'~?\d[\d,.]*(?:\s+\(|\s+[a-z]{2,}|/(?:mo|yr|hr|day|week|month|year|hour|user|seat)\b|\s*[-\u2013]$)|.*[/:"]$')
HIDDEN = r'%%(?:[^%]|%(?!%)){0,5000}?%%'
HIDDEN_BLOCK = r'^ {0,3}%%(?:[^%]|%(?!%)){0,50000}?%%[ \t]*(?:\n|$)'


def parse_wiki(inline, m, state):
    """[[page]], [[page|words]], and ![[picture]] with ![[picture|300]]."""
    to, words = m['wiki_to'].strip(), (m['wiki_as'] or '').strip()
    if m[0][0] == '!' and to.lower().endswith(IMAGES):
        size = re.match(r'(\d+)(?:x\d+)?$', words)
        state.append_token({'type': 'picture', 'raw': '' if size else words, 'attrs': {'url': to, 'width': size[1] if size else ''}})
        return m.end()
    is_embed = m[0][0] == '!'
    inside = state.copy()
    inside.src, inside.in_link = words or ' > '.join(filter(None, to.split('#'))), True
    state.append_token({'type': 'link', 'children': inline.render(inside), 'attrs': {'url': to, 'is_wiki': True, 'is_embed': is_embed}})
    return m.end()


def parse_note(inline, m, state):
    """^[an inline note], which joins the numbered footnotes."""
    depth = 1
    for b in IN_NOTE.finditer(state.src, m.end(), m.end() + LONGEST_NOTE):
        depth += (b[0] == '[') - (b[0] == ']')
        if not depth:
            break
    else:
        state.append_token({'type': 'text', 'raw': m[0]})
        return m.end()
    env = state.env
    notes = env['footnotes'] = env.get('footnotes') or []
    key = f'\0{len(notes)}'  # no written footnote can have this name
    env.setdefault('ref_footnotes', {})[key] = re.sub(r'\s+', ' ', state.src[m.end():b.start()])
    notes.append(key)
    env.setdefault('footnote_indexes', {})[key] = len(notes) - 1
    state.append_token({'type': 'footnote_ref', 'raw': key, 'attrs': {'index': len(notes)}})
    return b.end()


def parse_formula(inline, m, state):
    """$inline$ and $$block$$ formulas."""
    latex = m['block_latex'] or m['latex']
    if m['latex'] and NOT_LATEX.match(latex):
        state.append_token({'type': 'text', 'raw': '$'})
        return m.start() + 1
    state.append_token({'type': 'formula', 'raw': latex, 'attrs': {'box': 'span' if m['block_latex'] else ''}})
    return m.end()


def parse_formula_block(block, m, state):
    state.append_token({'type': 'formula', 'raw': m['alone_latex'], 'attrs': {'box': 'div'}})
    return m.end()


def parse_hidden(parser, m, state):
    """%%a comment%%, which only the person writing sees."""
    return m.end()


def parse_web(inline, m, state):
    """A bare web address, without the punctuation or ** that comes after it."""
    url = m[0]
    while url[-1] in '?!.,:;*_~\'"]' or (url[-1] == ')' and url.count(')') > url.count('(')):
        url = url[:-1]
    if state.in_link:
        inline.process_text(url, state)
    else:
        state.append_token({'type': 'link', 'children': [{'type': 'text', 'raw': url}], 'attrs': {'url': url}})
    return m.start() + len(url)


def obsidian(md):
    md.inline.register('wiki', WIKI, parse_wiki, before='link')
    md.inline.register('note', r'\^\[', parse_note, before='link')
    md.inline.register('formula', FORMULA, parse_formula, before='link')
    md.inline.register('hidden', HIDDEN, parse_hidden, before='link')
    md.block.register('formula_block', FORMULA_BLOCK, parse_formula_block, before='list')
    md.block.register('hidden_block', HIDDEN_BLOCK, parse_hidden, before='list')
    for rules in (md.block.block_quote_rules, md.block.list_rules):
        md.block.insert_rule(rules, 'formula_block', before='list')
        md.block.insert_rule(rules, 'hidden_block', before='list')
    md.inline.register('web', r'https?://[^\s<]+', parse_web)


def split_cells(text, split=table._split_table_cells):
    """The cells of a table's row. The | in [[page|words]] doesn't end one."""
    return split(re.sub(r'(\[\[[^\[\]|\\]+)\|(?=[^\[\]|]*\]\])', r'\1\\|', text))


table._split_table_cells = split_cells


def data_to(url):
    """What a link names as it is written, for changes.js: where that leads may change without a change to the page."""
    return f'data-to="{html.escape(unquote(url))}"'


class Page(mistune.HTMLRenderer):
    """Draws one page. `find` gives the path and address of the file a link names, or None.
    `embed` gives a page's title and HTML to show inside this one, or None to leave it a link."""

    def __init__(self, find, embed=None):
        super().__init__(escape=False)
        self.find, self.embed, self.ids, self.embeds = find, embed, {}, {}

    def link(self, text, url, title=None, is_wiki=False, is_embed=False, written=None):
        # `text` is already HTML. `written` is the address as the page has it, when that isn't `url`.
        if url.startswith('#'):
            return f'<a href="{html.escape(anchor(url)) or "#"}">{text}</a>'
        if re.match(r'(https?|mailto):', url, re.I):
            return f'<a class="web" href="{html.escape(url)}" rel="noreferrer">{text}</a>'
        if re.match(r'[a-z][a-z0-9+.-]+:', url, re.I):
            return f'<a class="other" title="{html.escape(url)}">{text}</a>'
        found = self.find(url, is_wiki)
        written = data_to(written or url)
        if not found:
            return f'<a class="dead" {written} title="No page found: {html.escape(unquote(url))}">{text}</a>'
        rel, to = found
        shown = f'<a class="pg" {written} title="{html.escape(rel)}" href="{to}{html.escape(anchor(url))}">{text}</a>'
        if is_embed:
            self.embeds[shown] = rel, anchor(url)[1:]
        return shown

    def image(self, text, url, title=None, width='', is_wiki=False):
        alt = html.escape(html.unescape(striptags(text)))
        if re.match(r'https?:', url, re.I):
            # Loading it would tell its host that the page was opened.
            return f'<a class="web" href="{html.escape(url)}" rel="noreferrer">{alt or "picture on the web"}</a>'
        found = self.find(url, is_wiki)
        return f'<img src="{found[1]}" alt="{alt}"{f" width={width}" if width else ""}>' if found else f'<a class="dead" {data_to(url)} title="No picture found: {html.escape(unquote(url))}">{alt or html.escape(url)}</a>'

    def paragraph(self, text):
        text, name = self.named(text)
        # A page is embedded when it has a paragraph to itself, since a page doesn't fit in a line.
        inside = self.embed(*self.embeds[text]) if self.embed and text in self.embeds else None
        if inside is not None:
            return f'<div class="embed" data-path="{html.escape(self.embeds[text][0])}"{name}>\n<p class="path">{text}</p>\n{inside}</div>\n'
        return f'<p{name}>{text}</p>\n'

    def block_text(self, text):
        text, name = self.named(text)
        return f'<span{name}>{text}</span>' if name else text

    def named(self, text):
        """The text without the ^name at its end, and that name as an id."""
        m = re.search(r'(?:^|\s)\^([A-Za-z0-9-]{1,100})\s*$', text)
        return (text[:m.start()], f' id="b-{slug(m[1])}"') if m else (text, '')

    def block_quote(self, text):
        """A quote, or a callout: one that starts with [!kind], then maybe + or - to fold it, and a title."""
        m = re.match(r'\s*<p( id="[^"]*")?>\[!([\w-]{1,40})(?:\|[^\]\n]{0,100})?\]([+-]?)[ \t]*([^\n]*?)(?:\n(.*?))?</p>\n?', text, re.S)
        if not m or len(re.findall('<(?!/|img|br)', m[4])) != m[4].count('</'):
            return super().block_quote(text)
        kind, title = m[2].lower(), m[4].strip() or m[2].replace('-', ' ').capitalize()
        inside = (f'<p>{m[5]}</p>\n' if m[5] else '') + text[m.end():]
        box, head = ('details', 'summary') if m[3] else ('div', 'p')
        return (f'<{box}{m[1] or ""} class="callout" data-kind="{html.escape(CALLOUTS.get(kind, "note"))}"{" open" if m[3] == "+" else ""}>\n'
                f'<{head} class="title">{title}</{head}>\n{inside}</{box}>\n')

    def heading(self, text, level, **attrs):
        name = slug(text) or 'section'
        n = self.ids[name] = self.ids.get(name, -1) + 1
        return f'<h{level} id="h-{html.escape(name + (f"-{n}" if n else ""))}">{text}</h{level}>\n'

    def inline_html(self, text):
        return Cleaner(self).clean(text)

    def block_html(self, text):
        return Cleaner(self).clean(text) + '\n'


def _ref(r, key, index):
    name = '' if key[0] == '\0' else f' data-to="{html.escape(key)}"'
    return f'<a href="#fn{index}"{name} class="footnote-ref" id="fnref{index}"><sup>{index}</sup></a>'


def _item(r, text, key, index):
    text = text.rstrip()
    back = f'<a href="#fnref{index}" class="footnote-back">&#8617;</a>'
    return f'<li id="fn{index}">{text[:-4] + back + "</p>" if text.endswith("</p>") else text + back}</li>\n'


def _formula(r, text, box):
    # In a paragraph the box is a span, since a paragraph ends where a div begins.
    shown = to_mathml(text, bool(box))
    return f'<{box} class="formula">{shown}</{box}>' + ('\n' if box == 'div' else '') if box else shown


def elements(body, start=0):
    """Where each whole element of some HTML starts and ends, without the ones inside others."""
    inside, count = [], Counter()  # the elements that are open here
    for tag in re.compile(r'<(/?)([a-z][a-z0-9]*)\b[^>]*>').finditer(body, start):
        if tag[2] in ('br', 'hr', 'img', 'input', 'col', 'wbr'):
            continue
        if not tag[1]:
            if not inside:
                start = tag.start()
            inside.append(tag[2])
            count[tag[2]] += 1
        elif count[tag[2]]:  # or it closes nothing
            while inside[-1] != tag[2]:
                count[inside.pop()] -= 1
            count[inside.pop()] -= 1
            if not inside:
                yield start, tag.end()


def excerpt(body, at=''):
    """A page's HTML for showing inside another: from the heading or block with the id `at` if there is one,
    without footnotes or ids, which would clash with the other page's."""
    body = body.split('<section id="footnotes"')[0]
    # A MyST label sits in the heading it is for.
    body = re.sub(rf'(<h[1-6] id=")[^"]*">(?=<span id="{re.escape(html.escape(at))}">)', lambda m: f'{m[1]}{html.escape(at)}">', body) if at else body
    part = re.search(rf'<([a-z][a-z0-9]*)\b[^>]*? id="{re.escape(html.escape(at))}"[^>]*>', body) if at else None
    if part and re.match('h[1-6]$', part[1]):
        end = re.compile(rf'<h[1-{part[1][1]}] id="').search(body, part.end())
        body = body[part.start():end.start() if end else len(body)]
    elif part:
        start, end = next(elements(body, part.start()), (part.start(), len(body)))
        if re.fullmatch(r'<p[^>]*>\s*</p>', body[start:end]):
            # A name on a line of its own is for the block before it.
            start, end = ([(start, end)] + list(elements(body[:start])))[-1]
        body = body[start:end] + '\n'
    body = re.sub(r'<a[^>]*class="footnote-ref".*?</a>', '', body, flags=re.S)
    return re.sub(r'(<[a-z][a-z0-9]*\b[^>]*?) id="[^"]*"', r'\1', body)


def drawer(find, embed=None, title=None, label=None, unshown=None, place=None):
    """What turns markdown into HTML: a function of the text, and of the `env` mistune keeps notes and named links in.
    `title` gives the title of the page at a path. `label`, `unshown` and `place` are for pages with MyST (Folder.labeled, unshown and place)."""
    import myst  # which is made of the parts above

    def reader(page, *more):
        md = mistune.create_markdown(renderer=page, plugins=['table', 'footnotes', 'strikethrough', 'task_lists', 'mark', obsidian, *more])
        page.register('picture', lambda r, text, url, width: r.image(html.escape(text), url, width=width, is_wiki=True))
        page.register('formula', _formula)
        page.register('footnote_ref', _ref)
        page.register('footnote_item', _item)
        page.register('footnotes', lambda r, text: f'<section id="footnotes"><hr>\n<ol>\n{text}</ol>\n</section>\n')
        return md
    readers = {}

    def draw(text, env=None):
        is_myst = (env or {}).get('myst', None)
        if is_myst is None:
            is_myst = myst.is_myst(text)
        if is_myst not in readers:
            readers[is_myst] = reader(myst.MystPage(find, embed, title, label, unshown, place), {'words': myst.words, 'blocks': myst.blocks}[is_myst]) if is_myst else reader(Page(find, embed))
        md = readers[is_myst]
        state = md.block.state_cls()
        state.env.update(env or {})
        return md.parse(text, state)[0]
    return draw


def named_links(draw, text):
    """The named links in some markdown, [name]: address, as `piece` takes them."""
    env = {'ref_links': {}}
    draw(text, env)
    return env['ref_links']


def piece(draw, text, links=None, notes=(), before=0, more=None):
    """Part of a page as the whole page would show it, for the editor. `links` are the page's named links, from `named_links`.
    `notes` are the names of its footnotes in the order they are numbered, and `before` how many of them come before this part.
    `more` is what a part of a page with MyST needs to know of the page (`at_part` in myst.py)."""
    names = [f'\0{i}' if n is None else unikey(n) for i, n in enumerate(notes)]
    earlier = names[:before]
    env = {**(more or {'myst': ''}), 'ref_links': dict(links or {}), 'ref_footnotes': dict.fromkeys(names, ''), 'footnotes': earlier, 'footnote_indexes': {n: i for i, n in enumerate(earlier)}}
    return re.sub(r'(<[a-z][a-z0-9]*\b[^>]*?) id="[^"]*"', r'\1', draw(text, env).split('<section id="footnotes"')[0])
