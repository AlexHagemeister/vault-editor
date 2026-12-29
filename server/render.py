"""Markdown to HTML, the way Obsidian reads it: [[links]], ![[embeds]], footnotes
(both kinds), tables, task lists. Uses the copy of mistune beside this file."""
import html, os, re, sys
from urllib.parse import unquote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mistune  # noqa: E402
from mistune.util import striptags  # noqa: E402

IMAGES = ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg')
CODE = re.compile(r'^[ \t>]*(`{3,}|~{3,})[^\n]*\n.*?(?:^[ \t>]*\1[`~]*[ \t]*$|\Z)|(?<!`)(`+)(?!`)(?:(?!\n\s*\n).)+?(?<!`)\2(?!`)', re.S | re.M)
WIKI = re.compile(r'(!?)\[\[([^\]|\\\n]+)(?:\\?\|([^\]\n]*))?\]\]')
# Tags a page has no need of. Scripts can't run anyway: the content policy blocks them.
UNSAFE = re.compile(r'</?(?:script|style|iframe|object|embed|form|input|button|textarea|select|meta|link|base|svg|math|template)\b[^>]*>', re.I)


def slug(text):
    return re.sub(r'[^\w\- ]', '', html.unescape(striptags(text))).strip().lower().replace(' ', '-')


def notes(text):
    """Turn each inline note, ^[like this], into a numbered one."""
    out, found, at = [], [], 0
    while True:
        start = text.find('^[', at)
        if start < 0:
            break
        depth, end = 0, start + 1
        for end in range(start + 1, len(text)):
            c = text[end]
            depth += (c == '[') - (c == ']')
            if depth == 0 or text.startswith('\n\n', end):
                break
        if depth or text[start - 1:start] in ('\\', '['):
            out.append(text[at:start + 2])
            at = start + 2
            continue
        found.append(re.sub(r'\s+', ' ', text[start + 2:end]).strip())
        out.append(f'{text[at:start]}[^inline-note-{len(found)}]')
        at = end + 1
    out.append(text[at:])
    return ''.join(out) + ''.join(f'\n\n[^inline-note-{n}]: {t}' for n, t in enumerate(found, 1))


def prepare(text):
    """Turn the syntax only Obsidian has into plain markdown. Code stays as written."""
    code = []

    def hide(m):
        code.append(m[0])
        return f'\0{len(code) - 1}\0'

    def wiki(m):
        name = m[2].strip()
        if m[1] and name.lower().endswith(IMAGES):
            return f'![](<{name}>)'
        return f'[{(m[3] or name).strip()}](<{name}>)'
    text = CODE.sub(hide, text.replace('\0', ''))
    text = notes(WIKI.sub(wiki, text))
    return re.sub('\0(\\d+)\0', lambda m: code[int(m[1])], text)


class Page(mistune.HTMLRenderer):
    """Draws one page. `find` gives the address of the file a link names, or None."""

    def __init__(self, find):
        super().__init__(escape=False)
        self.find, self.ids = find, {}

    def link(self, text, url, title=None):
        # `text` is already HTML.
        if url.startswith('#'):
            return f'<a href="{html.escape(url)}">{text}</a>'
        if re.match(r'(https?|mailto):', url, re.I):
            return f'<a class="web" href="{html.escape(html.unescape(url))}" rel="noreferrer">{text}</a>'
        if re.match(r'[a-z][a-z0-9+.-]+:', url, re.I):
            return f'<a class="other" title="{html.escape(url)}">{text}</a>'
        found = self.find(url)
        if not found:
            return f'<a class="dead" title="No page found: {html.escape(unquote(url))}">{text}</a>'
        rel, to = found
        frag = '#' + slug(unquote(url.split('#', 1)[1])) if '#' in url else ''
        return f'<a class="pg" title="{html.escape(rel)}" href="{to}{frag}">{text}</a>'

    def image(self, text, url, title=None):
        alt = html.escape(striptags(text))
        if re.match(r'https?:', url, re.I):
            # Loading it would tell its host that the page was opened.
            return f'<a class="web" href="{html.escape(url)}" rel="noreferrer">{alt or "picture on the web"}</a>'
        found = self.find(url)
        return f'<img src="{found[1]}" alt="{alt}">' if found else f'<a class="dead" title="No picture found: {html.escape(unquote(url))}">{alt or html.escape(url)}</a>'

    def heading(self, text, level, **attrs):
        name = slug(text) or 'section'
        n = self.ids[name] = self.ids.get(name, -1) + 1
        return f'<h{level} id="{html.escape(name + (f"-{n}" if n else ""))}">{text}</h{level}>\n'

    def raw(self, text):
        text = UNSAFE.sub('', text)
        text = re.sub(r'\s(?:id|class|style|on\w+)\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)', '', text, flags=re.I)

        def swap(m):
            alt = re.search(r'\balt=["\']([^"\']*)', m[0])
            return self.image(html.unescape(alt[1]) if alt else '', html.unescape(m[1]))
        text = re.sub(r'<img\b[^>]*?\ssrc=["\']([^"\']*)["\'][^>]*>', swap, text, flags=re.I)
        return re.sub(r'<a\b[^>]*?\shref=["\']([^"\']*)["\'][^>]*>', lambda m: self.link('', html.unescape(m[1]))[:-4], text, flags=re.I)

    def inline_html(self, text):
        return self.raw(text)

    def block_html(self, text):
        return self.raw(text) + '\n'


def _ref(r, key, index):
    return f'<a href="#fn{index}" class="footnote-ref" id="fnref{index}"><sup>{index}</sup></a>'


def _item(r, text, key, index):
    text = text.rstrip()
    back = f'<a href="#fnref{index}" class="footnote-back">&#8617;</a>'
    return f'<li id="fn{index}">{text[:-4] + back + "</p>" if text.endswith("</p>") else text + back}</li>\n'


def to_html(text, find):
    page = Page(find)
    md = mistune.create_markdown(renderer=page, plugins=['table', 'footnotes', 'strikethrough', 'task_lists', 'url', 'mark'])
    page.register('footnote_ref', _ref)
    page.register('footnote_item', _item)
    page.register('footnotes', lambda r, text: f'<section id="footnotes"><hr>\n<ol>\n{text}</ol>\n</section>\n')
    return md(prepare(text))
