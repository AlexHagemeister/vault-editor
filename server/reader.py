#!/usr/bin/env python3
"""The page reader: shows the markdown in your folders as pages, and finds them.

Usage: reader.py open <folder>   Add the folder, start the reader if it is down,
                                 and print the folder's address. ../hooks does this.
       reader.py serve           Run the reader here, to see its errors.

It writes a file only when you save it in the editor (Folder.save). It listens on
this computer only and answers only requests addressed to localhost, so a web page
can't reach it under another name, and it saves only for its own pages. It serves
markdown, pictures and PDFs in the folders that were opened, and nothing in hidden
folders except .claude. Pages can't run scripts: the content policy allows only the
reader's own.

It quits after IDLE seconds with no request. Open sessions check on it every
minute, which keeps it up. When this file or render.py is edited it restarts.
"""
import fcntl, hashlib, html, http.client, http.server, json, mimetypes, os, re, secrets, subprocess, sys, threading, time
import unicodedata
import urllib.parse as U

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from render import IMAGES, to_html  # noqa: E402

PORT = int(os.environ.get('VAULT_EDITOR_PORT') or 8795)
IDLE = 600
HOME = os.environ.get('VAULT_EDITOR_HOME') or os.path.expanduser('~/.claude/vault-editor')
FORGET = 30 * 86400
KEEP = 50
PAGES = ('.md', '.markdown')
SHOWN = PAGES + IMAGES + ('.pdf',)
SKIP = {'node_modules', 'venv', 'site-packages', '__pycache__', 'worktrees'}
BIG = 4_000_000
CONFIG = '.vault-editor.json'
SELF = os.path.abspath(__file__)
# One save at a time, in every folder. Also held while the reader quits, so it never stops halfway through one.
SAVING = threading.Lock()
LINK = re.compile(r'\[\[([^\]|#\\\n]+)|\]\((?:<([^>#:\n]+)|([^)>#:\s]+))')


def allowed(rel):
    """Whether a path in a folder may be shown: the right kind of file, in no hidden or skipped folder."""
    parts = rel.split('/')
    return (rel.lower().endswith(SHOWN) and not parts[-1].startswith('.')
            and all(p == '.claude' or not (p.startswith('.') or p in SKIP) for p in parts[:-1]))


def is_page(rel):
    return rel.lower().endswith(PAGES)


def bare(path):
    return re.sub(r'\.(md|markdown)$', '', path, flags=re.I)


def stem(path):
    return bare(os.path.basename(path.strip())).lower()


def properties(text):
    """A file's frontmatter, and the rest."""
    m = re.match(r'---\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|$)', text, re.S)
    return (m[1], text[m.end():]) if m else ('', text)


def title_of(props, rel):
    m = re.search(r'''^title:\s*(["']?)(.*?)\1\s*$''', props, re.M)
    return m[2] if m and m[2] else bare(os.path.basename(rel))


def plain(text):
    """Markdown with its links cut down to their labels, for a line of a search result."""
    text = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', text)
    text = re.sub(r'\]\([^)]*\)', ']', text)
    return re.sub(r'\s+', ' ', re.sub(r'[\[\]*`^>#]', '', text)).strip()


def open_bytes(path):
    with open(path, 'rb') as f:
        return f.read()


def write(path, data, mode):
    with open(path, mode) as f:
        f.write(data)
        f.truncate()
        f.flush()
        os.fsync(f.fileno())


def read(path):
    with open(path, encoding='utf8', errors='replace') as f:
        return f.read()


def same(path):
    """A path as it is compared: links on disk followed, and accents and capitals made alike."""
    return unicodedata.normalize('NFC', os.path.realpath(path)).casefold()


def settings_lock(at, page):
    """Why the settings file in the folder `at` keeps `page` from being edited, or ''."""
    file = os.path.join(at, CONFIG)
    try:
        with open(file, encoding='utf8') as f:
            settings = json.load(f)
        paths = settings.pop('readOnly', [])
        if settings:
            raise ValueError(f'it doesn\u2019t know the setting \u201c{next(iter(settings))}\u201d')
        if not isinstance(paths, list) or not all(isinstance(p, str) and p.strip() for p in paths):
            raise ValueError('readOnly is a list of folders and pages')
        for p in paths:
            if not os.path.exists(os.path.join(at, p.strip().strip('/'))):
                raise ValueError(f'there is no \u201c{p}\u201d')
    except FileNotFoundError:
        return ''
    except (OSError, ValueError, AttributeError, TypeError) as err:
        return f'Nothing here can be edited until {file} is fixed: {err}.'
    if any((page + '/').startswith(same(os.path.join(at, p.strip().strip('/'))).rstrip('/') + '/') for p in paths):
        return f'{file} makes this page read-only.'
    return ''


def keep_before(name, rel, data):
    """Store the text a save replaces: the last KEEP versions of a page. Gives where it is."""
    into = os.path.join(HOME, 'before', name, rel)
    os.makedirs(into, mode=0o700, exist_ok=True)
    kept = os.path.join(into, f'{time.strftime("%Y-%m-%d %H.%M.%S")} {time.time_ns() % 10**9:09}{os.path.splitext(rel)[1]}')
    write(kept, data, 'wb')
    for old in sorted(os.listdir(into))[:-KEEP]:
        os.remove(os.path.join(into, old))
    return kept


def forget_old():
    """Delete stored versions that are over a month old."""
    for d, _, files in os.walk(os.path.join(HOME, 'before'), topdown=False):
        for n in files:
            if time.time() - os.path.getmtime(os.path.join(d, n)) > FORGET:
                os.remove(os.path.join(d, n))
        if not os.listdir(d):
            os.rmdir(d)


class Refused(Exception):
    """A save or an edit that can't go ahead. `status` is the answer's, and the message is shown."""

    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def version(data):
    return hashlib.sha256(data).hexdigest()


class Doc:
    """What finding needs to know about one page."""

    def __init__(self, full, rel, stamp):
        text = read(full)
        self.stamp = stamp
        self.title = title_of(properties(text)[0], rel)
        self.low = text.lower()
        # The file names its links point at, to find what links to a page.
        self.targets = {stem(U.unquote(t)) for some in LINK.findall(text) for t in some if t}


class Folder:
    def __init__(self, name, root):
        self.name, self.root = name, root
        self.names, self._docs, self.scanned = {}, {}, 0.0
        self.lock = threading.Lock()

    def full(self, rel):
        return os.path.join(self.root, rel)

    def scan(self, age=5):
        """List the files and read the pages that changed. At most every `age` seconds."""
        with self.lock:
            if time.time() - self.scanned < age:
                return
            names, docs = {}, {}
            for d, subs, files in os.walk(self.root):
                subs[:] = [s for s in subs if s == '.claude' or not (s.startswith('.') or s in SKIP)]
                for n in files:
                    full = os.path.join(d, n)
                    rel = os.path.relpath(full, self.root)
                    # A link on disk may lead out of the folder.
                    if not allowed(rel) or (os.path.islink(full) and not self.at_path(rel)):
                        continue
                    try:
                        s = os.stat(full)
                        if is_page(rel) and s.st_size < BIG:
                            old = self._docs.get(rel)
                            docs[rel] = old if old and old.stamp == s.st_mtime else Doc(full, rel, s.st_mtime)
                        names.setdefault(stem(rel), []).append(rel)
                    except OSError:
                        pass  # gone since it was listed
            self.names, self._docs, self.scanned = names, docs, time.time()

    def docs(self):
        self.scan()
        return self._docs

    def at_path(self, path):
        """The file at a path from the root, or None if it isn't there or may not be shown."""
        for end in ('', '.md'):
            full = os.path.realpath(self.full(path + end))
            rel = os.path.relpath(full, self.root)
            if os.path.isfile(full) and not rel.startswith('..') and allowed(rel):
                return rel
        return None

    def resolve(self, target, page=''):
        """The file a link on `page` names, or None."""
        t = U.unquote(target).split('#')[0].strip()
        if not t:
            return page or None
        tail = ''
        if '/' in t:
            # A path that isn't there may still name the end of one, never just a file of the same name.
            tail = '/' + re.sub(r'^(\.{0,2}/)+', '', bare(t)).lower()
            found = (self.at_path(os.path.normpath(os.path.join(os.path.dirname(page), t))) if t.startswith('.') else None
                     ) or self.at_path(t.lstrip('/')) or self.at_path(os.path.normpath(os.path.join(os.path.dirname(page), t)))
            if found:
                return found
        elif os.path.splitext(t)[1]:
            beside = self.at_path(os.path.join(os.path.dirname(page), t))
            if beside:
                return beside
        self.scan(30)
        same = [p for p in self.names.get(stem(t), []) if ('/' + bare(p).lower()).endswith(tail)]
        return min(same, key=lambda p: (not is_page(p), p.count('/'), p)) if same else None

    def locked(self, rel):
        """Why a page can't be edited here, or ''.

        A settings file in any folder above the page counts, also above the folder that
        was opened. One that can't be understood locks its folder, so a slip never unlocks a page.
        """
        if not is_page(rel):
            return 'Only markdown pages can be edited here.'
        page = same(self.full(rel))
        at = os.path.dirname(self.full(rel))
        while True:
            why = settings_lock(at, page)
            if why:
                return why
            if at == os.path.dirname(at):
                break
            at = os.path.dirname(at)
        return '' if os.access(self.full(rel), os.W_OK) else 'This file is read-only on this computer.'

    def source(self, rel):
        """A page's text for the editor, and the version it is."""
        why = self.locked(rel)
        if why:
            raise Refused(403, why)
        data = open_bytes(self.full(rel))
        try:
            text = data.decode('utf8')
        except UnicodeDecodeError:
            raise Refused(415, 'This file isn\u2019t plain UTF-8 text, so editing it here could damage it.')
        bare_lf = text.count('\n') - text.count('\r\n')
        if '\0' in text or text.count('\r') != text.count('\r\n') or ('\r\n' in text and bare_lf):
            raise Refused(415, 'This file mixes kinds of line endings, so editing it here would change more than you typed.')
        return {'text': text.replace('\r\n', '\n'), 'version': version(data)}

    def save(self, rel, text, was):
        """Write a page, if it is still the version that was opened. Gives the new version.

        The file is written in place, which keeps its creation date and tags. The
        text it replaces is stored first, so a failed or mistaken save can be undone.
        """
        with SAVING:
            now = self.source(rel)
            if now['version'] != was:
                raise Refused(409, 'This file changed after you opened it.')
            full = self.full(rel)
            old = open_bytes(full)
            data = text.replace('\r\n', '\n').replace('\r', '\n').replace('\n', '\r\n' if b'\r\n' in old else '\n').encode('utf8')
            if data == old:
                return was
            kept = keep_before(self.name, rel, old)
            if version(open_bytes(full)) != was:
                raise Refused(409, 'This file changed after you opened it.')
            try:
                write(full, data, 'r+b')
            except OSError as err:
                try:
                    write(full, old, 'r+b')
                except OSError:
                    raise Refused(500, f'Saving failed ({err.strerror}). The text from before is in {kept}.')
                raise Refused(500, f'Saving failed ({err.strerror}). The file is as it was.')
            self.scanned = 0.0
            return version(data)

    def url(self, rel):
        return f'/{U.quote(self.name)}/{U.quote(rel)}'

    def render(self, rel):
        """A page's title, properties and body as HTML."""
        props, text = properties(read(self.full(rel)))

        def find(target):
            to = self.resolve(target, rel)
            return (to, self.url(to)) if to else None
        return title_of(props, rel), props, to_html(text, find)

    def search(self, query, limit=30):
        """Pages whose text holds every word of the query, the likeliest first."""
        q = query.lower().strip()
        words = q.split()
        if not words:
            return []
        docs, hits = self.docs(), []
        for rel, d in docs.items():
            name = f'{d.title} {rel}'.lower()
            if not all(w in d.low or w in name for w in words):
                continue
            score = sum(20 for w in words if w in name) + min(10, min(d.low.count(w) for w in words))
            score += 25 if q in d.low else 0
            # Logs and retired work come after the pages in use.
            score -= 25 if re.search(r'(^|/)(logs?|archives?|retired|changelog\.md)(/|$)', rel, re.I) else 0
            hits.append((-score, rel))
        out = []
        for _, rel in sorted(hits)[:limit]:
            try:
                text = plain(properties(read(self.full(rel)))[1])
            except OSError:
                continue  # gone since the last look
            low = text.lower()
            at = next((low.find(w) for w in [q] + words if w in low), 0)
            out.append({'path': rel, 'title': docs[rel].title, 'text': text[max(0, at - 90):at + 160].strip()})
        return out

    def links_to(self, rel):
        """The pages that link to this one."""
        name, out = stem(rel), []
        for other, d in self.docs().items():
            if other == rel or name not in d.targets or stem(other) == 'index':
                continue
            try:
                text = read(self.full(other))
            except OSError:
                continue  # gone since the last look
            found = {t.strip() for some in LINK.findall(text) for t in some if t and stem(U.unquote(t)) == name}
            if any(self.resolve(t, other) == rel for t in found):
                out.append({'path': other, 'title': d.title})
        return sorted(out, key=lambda x: x['path'])

    def peek(self, rel, at=''):
        """The start of a page, or of the section with the id `at`, for the card shown on hover."""
        if rel.lower().endswith(IMAGES):
            return f'<img src="{self.url(rel)}">'
        if not is_page(rel):
            return f'<p>{html.escape(rel)}</p>'
        title, _, body = self.render(rel)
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

    def page(self, rel, nonce):
        title, props, body = self.render(rel)
        shown = f'<details><summary>Properties</summary><pre>{html.escape(props)}</pre></details>' if props else ''
        # Many files open with their own title.
        first = re.match(r'\s*<h1\b[^>]*>', body)
        head = '' if first and not re.search(r'^title:', props, re.M) else f'<h1>{html.escape(title)}</h1>'
        why = self.locked(rel)
        edit = (f' &middot; <span title="{html.escape(why)}">Read-only</span>' if why
                else ' <button id=edit>Edit</button>')
        return self.frame(title, rel, f'<div class=path>{html.escape(rel)}{edit}</div>{head}{shown}{body}', nonce)

    def home(self, nonce):
        """The folder's front page: what changed lately."""
        docs = self.docs()
        recent = sorted(((d.stamp, rel, d.title) for rel, d in docs.items() if stem(rel) != 'index'), reverse=True)[:30]
        rows = ''.join(f'<li><a class=pg href="{self.url(rel)}">{html.escape(title)}</a><span class=path>{when(at)}'
                       f'{" &middot; " + html.escape(os.path.dirname(rel)) if "/" in rel else ""}</span></li>' for at, rel, title in recent)
        front = next((p for p in ('index.md', 'README.md', 'wiki/index.md') if p in docs), None)
        start = f'<p><a class=pg href="{self.url(front)}">Front page</a></p>' if front else ''
        name = html.escape(os.path.basename(self.root))
        body = f'<h2>Recently changed</h2><ul class=rows>{rows}</ul>' if rows else '<p>No markdown files here yet.</p>'
        return self.frame(os.path.basename(self.root), '', f'<h1>{name}</h1><p><button class=find>Find a page</button></p>{start}{body}', nonce)

    def frame(self, title, rel, main, nonce):
        """A whole page. reader.js adds the sidebar, the finder and the links back; comments.js, the comments; editor.js, editing."""
        return document(title, f'data-folder="{html.escape(self.name)}" data-path="{html.escape(rel)}"', main,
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


# ---- The folders that were opened: a small file, so that no web request can add one ----
def listed():
    try:
        with open(os.path.join(HOME, 'folders.json'), encoding='utf8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def add_folder(path):
    """Remember a folder, and give the name it has in addresses."""
    root = os.path.realpath(path)
    if not os.path.isdir(root) or (os.path.realpath(os.path.expanduser('~')) + '/').startswith(root.rstrip('/') + '/'):
        sys.exit(f'not a project folder: {root}')
    os.makedirs(HOME, mode=0o700, exist_ok=True)
    with open(os.path.join(HOME, 'lock'), 'w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        now = time.time()
        folders = {n: f for n, f in listed().items() if f['root'] == root or (now - f['at'] < FORGET and os.path.isdir(f['root']))}
        name = next((n for n, f in folders.items() if f['root'] == root), None)
        if not name:
            name = re.sub(r'[^\w.-]+', '-', os.path.basename(root)).strip('-._') or 'folder'
            if name in folders:
                name += '-' + hashlib.sha256(root.encode()).hexdigest()[:6]
        folders[name] = {'root': root, 'at': now}
        part = os.path.join(HOME, 'folders.json.new')
        with open(part, 'w', encoding='utf8') as f:
            json.dump(folders, f, indent=1)
        os.replace(part, os.path.join(HOME, 'folders.json'))
    return name, root


_folders = {}


def folder(name):
    f = listed().get(name)
    if not f or not os.path.isdir(f['root']):
        return None
    if name not in _folders or _folders[name].root != f['root']:
        _folders[name] = Folder(name, f['root'])
    return _folders[name]


class Handler(http.server.BaseHTTPRequestHandler):
    server_version = 'vault-editor/' + hashlib.sha256(SELF.encode()).hexdigest()[:8]
    last = time.monotonic()  # stands still while the computer sleeps

    def is_ours(self):
        """Whether a request is from the reader's own pages, a program here, or someone opening an address.

        A browser says where each request comes from, and no website can change that. Without this one
        could learn which files exist, from whether asking for them fails.
        """
        Handler.last = time.monotonic()
        site, went = self.headers.get('Sec-Fetch-Site'), self.headers.get('Sec-Fetch-Dest') == 'document'
        return (self.headers.get('Host') in (f'localhost:{PORT}', f'127.0.0.1:{PORT}')
                and (site not in ('cross-site', 'same-site') or (went and self.command == 'GET')))

    def do_GET(self):
        if not self.is_ours():
            return self.send_error(403)
        asked = U.urlparse(self.path)
        path = U.unquote(asked.path).lstrip('/')
        nonce = secrets.token_hex(12)
        try:
            if path in ('_style.css', '_reader.js', '_comments.js', '_editor.js'):
                return self.answer(read(os.path.join(HERE, path[1:])), 'text/css' if path.endswith('css') else 'text/javascript')
            if path == '':
                rows = ''.join(f'<li><a class=pg href="/{U.quote(n)}/">{html.escape(os.path.basename(f["root"]))}</a><span class=path>{html.escape(f["root"])}</span></li>'
                               for n, f in sorted(listed().items(), key=lambda x: -x[1]['at']))
                return self.answer(document('Your folders', '', f'<h1>Your folders</h1><ul class=rows>{rows}</ul>'), 'text/html', nonce)
            name, _, rest = path.partition('/')
            here = folder(name)
            if not here:
                return self.missing('This folder isn\u2019t open here. Start a Claude Code session in it.', '/', nonce)
            if rest == '':
                return self.answer(here.home(nonce), 'text/html', nonce)
            if rest == '_health':
                return self.json({'root': here.root})
            if rest == '_files':
                return self.json([[rel, d.title] for rel, d in sorted(here.docs().items())])
            if rest == '_search':
                return self.json(here.search(U.parse_qs(asked.query).get('q', [''])[0][:200]))
            if rest.startswith('_links/'):
                rel = here.at_path(rest[7:])
                return self.json(here.links_to(rel) if rel else [])
            if rest.startswith('_source/'):
                rel = here.at_path(rest[8:])
                return self.json(here.source(rel)) if rel else self.send_error(404, 'No such page')
            is_peek = rest.startswith('_peek/')
            rel = here.at_path(rest[6:] if is_peek else rest)
            if not rel:
                return self.missing(f'There is no page or picture at {rest}.', f'/{U.quote(name)}/', nonce)
            if is_peek:
                return self.answer(here.peek(rel, U.parse_qs(asked.query).get('at', [''])[0]), 'text/html', nonce)
            if is_page(rel):
                return self.answer(here.page(rel, nonce), 'text/html', nonce)
            with open(here.full(rel), 'rb') as f:
                self.answer(f.read(), mimetypes.guess_type(rel)[0] or 'application/octet-stream')
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Refused as no:
            self.json({'error': str(no)}, no.status)
        except Exception as err:  # shown in the page, so a broken page says why
            self.answer(f'Could not show {path}: {err}', 'text/plain', status=500)

    def do_POST(self):
        """Save a page: /<folder>/_save/<path>, with {"text", "was"}."""
        if not self.is_ours() or self.headers.get('Origin') != f'http://{self.headers.get("Host")}' \
                or self.headers.get('Content-Type') != 'application/json':
            return self.send_error(403)
        try:
            size = int(self.headers.get('Content-Length') or 0)
            sent = self.rfile.read(size) if 0 < size <= 20 * BIG else b''
            if not 0 < size <= 2 * BIG:
                raise Refused(413, 'This page is too big to save here.')
            name, _, rest = U.unquote(U.urlparse(self.path).path).lstrip('/').partition('/')
            here = folder(name)
            rel = here.at_path(rest[6:]) if here and rest.startswith('_save/') else None
            if not rel:
                raise Refused(404, 'This file is no longer there.')
            asked = json.loads(sent)
            if not isinstance(asked, dict) or not isinstance(asked.get('text'), str) or not isinstance(asked.get('was'), str):
                raise Refused(400, 'That wasn\u2019t a page to save.')
            self.json({'version': here.save(rel, asked['text'], asked['was'])})
        except Refused as no:
            self.json({'error': str(no)}, no.status)
        except (ValueError, OSError) as err:
            self.json({'error': f'Could not save: {err}'}, 500)

    def missing(self, what, back, nonce):
        self.answer(document('Not found', '', f'<h1>Not found</h1><p>{html.escape(what)}</p><p><a class=pg href="{back}">Back to the list</a></p>'),
                    'text/html', nonce, 404)

    def json(self, data, status=200):
        self.answer(json.dumps(data), 'application/json', status=status)

    def answer(self, body, kind, nonce='', status=200):
        data = body.encode('utf8') if isinstance(body, str) else body
        self.send_response(status)
        self.send_header('Content-Type', kind + ('; charset=utf-8' if kind.startswith('text/') else ''))
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'same-origin')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        if kind != 'application/pdf':
            script = f"; script-src 'nonce-{nonce}'" if nonce else ''
            self.send_header('Content-Security-Policy',
                             "default-src 'none'; img-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; "
                             f"form-action 'none'; base-uri 'none'; frame-ancestors 'none'{script}")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def edited():
    return [os.path.getmtime(os.path.join(HERE, n)) for n in ('reader.py', 'render.py')]


def in_charge():
    """The reader that was last asked to start. After an update that is the new copy, and the old one makes way."""
    try:
        return read(os.path.join(HOME, 'reader'))
    except OSError:
        return SELF


def watch(server, was):
    """Quit when nobody has asked for anything in a while or another copy took over; restart when the code changes."""
    while True:
        time.sleep(1)
        try:
            changed = edited() != was
            done = time.monotonic() - Handler.last > IDLE or in_charge() != SELF
        except OSError:
            changed, done = False, True  # the plugin was removed
        if not changed and not done:
            continue
        with SAVING:
            if done:
                os._exit(0)
            server.server_close()
            os.execv(sys.executable, [sys.executable, SELF, 'serve'])


def serve():
    was = edited()
    os.makedirs(HOME, mode=0o700, exist_ok=True)
    write(os.path.join(HOME, 'reader'), SELF.encode(), 'wb')
    try:
        server = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    except OSError as err:
        sys.exit(f'port {PORT} is taken: {err}')
    server.daemon_threads = True
    forget_old()
    threading.Thread(target=watch, args=(server, was), daemon=True).start()
    server.serve_forever()


def is_up():
    """Whether this copy of the reader answers."""
    try:
        c = http.client.HTTPConnection('127.0.0.1', PORT, timeout=2)
        c.request('GET', '/', headers={'Host': f'localhost:{PORT}'})
        return (c.getresponse().getheader('Server') or '').startswith(Handler.server_version)
    except (OSError, http.client.HTTPException):
        return False


def main():
    args = sys.argv[1:]
    if args == ['serve']:
        return serve()
    if len(args) != 2 or args[0] != 'open':
        sys.exit(__doc__)
    name, root = add_folder(args[1])
    write(os.path.join(HOME, 'reader'), SELF.encode(), 'wb')  # an older copy sees this, and quits
    for n in range(80):
        if is_up():
            break
        if n % 10 == 0:
            # The reader outlives the session. If two sessions start one together, the second finds the port taken and quits.
            subprocess.Popen([sys.executable, SELF, 'serve'], cwd='/', start_new_session=True,
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(0.1)
    else:
        sys.exit(f'The reader could not start. If another program uses port {PORT}, set VAULT_EDITOR_PORT to a free one.')
    print(json.dumps({'name': name, 'root': root, 'url': f'http://localhost:{PORT}/{U.quote(name)}/'}))


if __name__ == '__main__':
    main()
