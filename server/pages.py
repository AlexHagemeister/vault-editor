"""The HTML around a page: its frame, the folder's front page, and the preview on hover."""
import html, os, re, time

from render import IMAGES, anchor, elements, excerpt
from vault import is_page, stem


def peek(vault, rel, at=''):
    """The start of a page, or of the section with the id `at`, for the card shown on hover."""
    if rel.lower().endswith(IMAGES):
        return f'<img src="{vault.url(rel)}">'
    if not is_page(rel):
        return f'<p>{html.escape(rel)}</p>'
    title, _, body = vault.render(rel)
    has_part = at and f' id="{html.escape(at)}"' in body
    body = excerpt(body, at)
    out, size = '' if has_part or re.match(r'\s*<h1\b', body) else f'<h1>{html.escape(title)}</h1>', 0
    blocks = list(elements(body))
    for start, end in blocks:
        out += body[start:end]
        size += len(re.sub('<[^>]+>', '', body[start:end]))
        if size > 900 or len(out) > 50_000:
            break
    # A page's own HTML may never be closed. Then no part of it is whole, and the browser closes it.
    return out if blocks else out + body


def table_of(props, find=lambda target: None):
    """A page's properties as a table, or as they are written when they hold more than names, values and lists.
    `find` gives the address of the page a [[link]] names, or None."""
    rows = []
    for line in props.splitlines():
        name, item = re.match(r'([^\s:#-][^:]*):(?:\s+(.*))?$', line), re.match(r'\s*- (.*)$', line)
        if name:
            value = (name[2] or '').strip()
            some = re.match(r'\[([^\[\]"\']*)\]$', value)  # [a, b]
            rows.append([name[1], some[1].split(',') if some else [value] if value else []])
        elif item and rows:
            rows[-1][1].append(item[1])
        elif line.strip():
            return f'<pre class=props>{html.escape(props)}</pre>'
    def link(m):
        if not m[1]:
            return f'<a href="{m[0]}">{m[0]}</a>'
        to = find(html.unescape(m[1]))
        shown = m[2] or m[1]
        return f'<a class=pg data-to="{m[1]}" href="{html.escape(to)}">{shown}</a>' if to else f'<a class=dead data-to="{m[1]}" title="No page found">{shown}</a>'

    def clean(value):
        value = html.escape(re.sub(r"""^(["'])(.*)\1$""", r'\2', value.strip()))
        return re.sub(r'\[\[([^\[\]|]+)(?:\|([^\[\]]+))?\]\]|https?://[^\s&<>]+(?:&amp;[^\s&<>]+)*(?<![.,;:!?)\]])', link, value)
    return '<table class=props>' + ''.join(
        f'<tr><th>{html.escape(name)}</th><td>{"<br>".join(map(clean, values))}</td></tr>' for name, values in rows) + '</table>'


def properties_box(vault, rel, props):
    def find(target):
        to = vault.resolve(target, rel, True)
        return vault.url(to) + anchor(target) if to else None
    return f'<details><summary>Properties</summary>{table_of(props, find)}</details>' if props else ''


def drawn(vault, rel, asked):
    """What the editor asks for: parts of the page as HTML, and its properties box. See Folder.pieces."""
    pieces = vault.pieces(rel, asked)
    props = asked.get('properties')
    return {'pieces': pieces, 'properties': properties_box(vault, rel, props) if isinstance(props, str) else ''}


def whole(vault, rel, instead=None):
    """A page's title, and all that shows of the page, as HTML. `instead` is a text to draw in place of the file's."""
    title, props, body = vault.render(rel, instead=instead)
    # Many files open with their own title.
    first = re.match(r'\s*<h1\b[^>]*>', body)
    head = '' if first and not re.search(r'^title:', props, re.M) else f'<h1>{html.escape(title)}</h1>'
    return title, head + properties_box(vault, rel, props) + body


def page(vault, rel, nonce, ask=''):
    title, shown = whole(vault, rel)
    stamp = vault.stamp(rel, is_drawn=True)
    why = vault.locked(rel)
    edit = f'<span class=path title="{html.escape(why)}">Read-only</span>' if why else '<button id=edit>Edit</button>'
    actions = ''.join(f'<button id={name} class=icon title="{label}" aria-label="{label}"></button>' for name, label in (
        ('comment', 'Comment on this page'), ('open', f'Open in {"Obsidian" if vault.app(rel) else "its app"}')))
    return frame(vault, title, rel, f'<div class=path>{html.escape(rel)}</div>{shown}', nonce, stamp,
                 f'<div id=actions><div>{actions}{edit}</div><div class=note role=status></div></div>{ask}', bool(ask))


def home(vault, nonce):
    """The folder's front page: what changed lately."""
    docs = vault.docs()
    recent = sorted(((d.stamp, rel, d.title) for rel, d in docs.items() if stem(rel) != 'index'), reverse=True)[:30]
    rows = ''.join(f'<li><a class=pg href="{vault.url(rel)}">{html.escape(title)}</a><span class=path>{when(at)}'
                   f'{" &middot; " + html.escape(os.path.dirname(rel)) if "/" in rel else ""}</span></li>' for at, rel, title in recent)
    front = next((p for p in ('index.md', 'README.md', 'wiki/index.md') if p in docs), None)
    start = f'<p><a class=pg href="{vault.url(front)}">Front page</a></p>' if front else ''
    name = html.escape(os.path.basename(vault.root))
    body = f'<h2>Recently changed</h2><ul class=rows>{rows}</ul>' if rows else '<p>No markdown files here yet.</p>'
    return frame(vault, os.path.basename(vault.root), '', f'<h1>{name}</h1><p><button class=find>Find a page</button></p>{start}{body}', nonce)


def frame(vault, title, rel, main, nonce, stamp='', actions='', has_ask=False):
    """A whole page. reader.js adds the sidebar, the finder and the links back; comments.js, the comments; editor.js, editing;
    changes.js, the marks on what changed; live.js, keeping up with the file."""
    return document(title, f'data-folder="{html.escape(vault.name)}" data-path="{html.escape(rel)}" data-stamp="{stamp}"', main,
                    actions + ''.join(f'<script nonce={nonce} src=/_{n}.js></script>' for n in ('reader', 'comments', 'editor', 'changes', 'live') + ('favor',) * has_ask))


def document(title, attrs, main, end=''):
    return (f'<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width">'
            f'<title>{html.escape(title)}</title><link rel=stylesheet href=/_style.css><body {attrs}><main>{main}</main>{end}</body></html>')


def when(stamp):
    t = time.localtime(stamp)
    clock = time.strftime('%I:%M %p', t).lstrip('0').lower()
    days = (time.mktime(time.localtime()[:3] + (0,) * 5 + (-1,)) - time.mktime(t[:3] + (0,) * 5 + (-1,))) / 86400
    day = 'Today' if days < 0.5 else 'Yesterday' if days < 1.5 else time.strftime('%b ', t) + str(t.tm_mday)
    return f'{day}, {clock}'
