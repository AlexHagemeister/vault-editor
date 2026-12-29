"""The HTML around a page: its frame, the folder's front page, and the preview on hover."""
import html, os, re, time

from render import IMAGES
from vault import is_page, stem


def peek(vault, rel, at=''):
    """The start of a page, or of the section with the id `at`, for the card shown on hover."""
    if rel.lower().endswith(IMAGES):
        return f'<img src="{vault.url(rel)}">'
    if not is_page(rel):
        return f'<p>{html.escape(rel)}</p>'
    title, _, body = vault.render(rel)
    body = body.split('<section id="footnotes"')[0]
    body = re.sub(r'<a[^>]*class="footnote-ref".*?</a>', '', body, flags=re.S)
    section = re.search(rf'<h[1-6] id="{re.escape(html.escape(at))}"', body) if at else None
    body = re.sub(r' id="[^"]*"', '', body[section.start():] if section else body)
    out, size = '' if section or re.match(r'\s*<h1\b', body) else f'<h1>{html.escape(title)}</h1>', 0
    for tag, rest in re.findall(r'<(p|ul|ol|h[1-4]|table|blockquote|pre)\b(.*?)</\1>', body, re.S):
        out += f'<{tag}{rest}</{tag}>'
        size += len(re.sub('<[^>]+>', '', rest))
        if size > 900:
            break
    return out


def page(vault, rel, nonce):
    title, props, body = vault.render(rel)
    shown = f'<details><summary>Properties</summary><pre>{html.escape(props)}</pre></details>' if props else ''
    # Many files open with their own title.
    first = re.match(r'\s*<h1\b[^>]*>', body)
    head = '' if first and not re.search(r'^title:', props, re.M) else f'<h1>{html.escape(title)}</h1>'
    why = vault.locked(rel)
    edit = (f' &middot; <span title="{html.escape(why)}">Read-only</span>' if why
            else ' <button id=edit>Edit</button>')
    return frame(vault, title, rel, f'<div class=path>{html.escape(rel)}{edit}</div>{head}{shown}{body}', nonce)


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


def frame(vault, title, rel, main, nonce):
    """A whole page. reader.js adds the sidebar, the finder and the links back; comments.js, the comments; editor.js, editing."""
    return document(title, f'data-folder="{html.escape(vault.name)}" data-path="{html.escape(rel)}"', main,
                    ''.join(f'<script nonce={nonce} src=/_{n}.js></script>' for n in ('reader', 'comments', 'editor')))


def document(title, attrs, main, end=''):
    return (f'<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width">'
            f'<title>{html.escape(title)}</title><link rel=stylesheet href=/_style.css><body {attrs}><main>{main}</main>{end}</body></html>')


def when(stamp):
    t = time.localtime(stamp)
    clock = time.strftime('%I:%M %p', t).lstrip('0').lower()
    days = (time.mktime(time.localtime()[:3] + (0,) * 5 + (-1,)) - time.mktime(t[:3] + (0,) * 5 + (-1,))) / 86400
    day = 'Today' if days < 0.5 else 'Yesterday' if days < 1.5 else time.strftime('%b ', t) + str(t.tm_mday)
    return f'{day}, {clock}'
