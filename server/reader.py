#!/usr/bin/env python3
"""The page reader: shows the markdown in your folders as pages, and finds them.

Usage: reader.py open <folder>   Add the project the folder is in, start the reader if
                                 it is down, and print the address. ../hooks does this.
       reader.py serve           Run the reader here, to see its errors.

It writes a file only when you save it in the editor (Folder.save in vault.py). It listens on
this computer only and answers only requests addressed to localhost, so a web page
can't reach it under another name, and it saves only for its own pages. Pages can't
run scripts: the content policy allows only the reader's own.

vault.py has the files, render.py the markdown, and pages.py the HTML around it.

It quits after IDLE seconds with no request. Open sessions check on it every
minute, which keeps it up. When its code is edited it restarts.
"""
import fcntl, hashlib, html, http.client, http.server, json, mimetypes, os, re, secrets, subprocess, sys, threading, time
import urllib.parse as U

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import favor, pages  # noqa: E402
from comments import Comments  # noqa: E402
from seen import Seen  # noqa: E402
from vault import BIG, FORGET, HOME, SAVING, Folder, Refused, forget_old, is_page, read, write  # noqa: E402

PORT = int(os.environ.get('VAULT_EDITOR_PORT') or 8795)
IDLE = 600
# Names the copy of the reader that has this port.
CHARGE = os.path.join(HOME, f'reader-{PORT}')
NOT_A_PROJECT = 3  # how `open` ends for a folder that will never open, so the hook stops asking
SELF = os.path.abspath(__file__)
# The reader's own files that a page may load. codemirror.js (which is two files, sent as one) and typing.js
# are only asked for when someone edits.
OWN = {'_' + n: n for n in ('style.css', 'reader.js', 'comments.js', 'editor.js', 'changes.js', 'live.js', 'favor.js', 'typing.js')}
OWN['_codemirror.js'] = 'codemirror/view.js codemirror/codemirror.js'
OWN['_icons.svg'] = 'icons/icons.svg'


# ---- The folders that were opened: a small file, so that no web request can add one ----
def listed():
    try:
        with open(os.path.join(HOME, 'folders.json'), encoding='utf8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def find_root(path):
    """The project or vault a folder is in: the nearest one above it with .obsidian or .git, or else the folder itself."""
    start = at = os.path.realpath(path)
    home = os.path.realpath(os.path.expanduser('~'))
    # Opening the home folder, or one above it, would show far too much. Its .git often holds only settings.
    is_too_much = lambda d: (home + '/').startswith(d.rstrip('/') + '/')
    if not os.path.isdir(start) or is_too_much(start):
        return None
    while not is_too_much(at):
        if any(os.path.exists(os.path.join(at, m)) for m in ('.obsidian', '.git')):
            return at
        at = os.path.dirname(at)
        if at == os.path.dirname(at):
            break
    return start


def add_folder(root):
    """Remember a folder, and give the name it has in addresses."""
    os.makedirs(HOME, mode=0o700, exist_ok=True)
    with open(os.path.join(HOME, 'lock'), 'w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        now = time.time()
        folders = {n: f for n, f in listed().items() if f['root'] == root or (now - f['at'] < FORGET and os.path.isdir(f['root']))}
        name = next((n for n, f in folders.items() if f['root'] == root), None)
        if not name:
            name = re.sub(r'[^\w.-]+', '-', os.path.basename(root)).strip('-._') or 'folder'
            if name.lower() in map(str.lower, folders):  # some disks don't tell capitals apart
                name += '-' + hashlib.sha256(root.encode()).hexdigest()[:6]
        folders[name] = {'root': root, 'at': now}
        part = os.path.join(HOME, 'folders.json.new')
        with open(part, 'w', encoding='utf8') as f:
            json.dump(folders, f, indent=1)
        os.replace(part, os.path.join(HOME, 'folders.json'))
    return name


_folders = {}


def folder(name):
    f = listed().get(name)
    if not f or not os.path.isdir(f['root']):
        return None
    if name not in _folders or _folders[name].root != f['root']:
        _folders[name] = Folder(name, f['root'])
        _folders[name].comments = Comments(f['root'])
        _folders[name].seen = Seen(f['root'])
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
            if path in OWN:
                return self.answer(''.join(read(os.path.join(HERE, n)) for n in OWN[path].split()), {'css': 'text/css', 'svg': 'image/svg+xml'}.get(path.rpartition('.')[2], 'text/javascript'))
            if path == '':
                rows = ''.join(f'<li><a class=pg href="/{U.quote(n)}/">{html.escape(os.path.basename(f["root"]))}</a><span class=path>{html.escape(f["root"])}</span></li>'
                               for n, f in sorted(listed().items(), key=lambda x: -x[1]['at']))
                return self.answer(pages.document('Your folders', '', f'<h1>Your folders</h1><ul class=rows>{rows}</ul>'), 'text/html', nonce)
            name, _, rest = path.partition('/')
            here = folder(name)
            if not here:
                return self.missing('This folder isn\u2019t open here. Start a Claude Code session in it.', '/', nonce)
            if rest == '':
                return self.answer(pages.home(here, nonce), 'text/html', nonce)
            if rest == '_health':
                return self.json({'root': here.root})
            if rest == '_files':
                return self.json([[rel, d.title, d.stamp] for rel, d in sorted(here.docs().items())])
            if rest == '_search':
                return self.json(here.search(U.parse_qs(asked.query).get('q', [''])[0][:200]))
            if rest == '_find':
                asks = U.parse_qs(asked.query)
                at = asks.get('at', [''])[0]
                return self.json([here.from_chat(t[1:], t[0] == 'w', at) for t in asks.get('t', [])])
            if rest == '_comments':
                return self.json({**here.comments.all(), 'text': here.comments.for_claude()})
            if rest.startswith('_stamp/'):
                rel = here.at(rest[7:])
                try:
                    comments = here.comments.all()['version']
                except Refused:
                    comments = None  # the page asks for them then, and shows what is wrong
                return self.json({'stamp': here.stamp(rel) if rel else None, 'comments': comments})
            if rest.startswith('_links/'):
                rel = here.at(rest[7:])
                return self.json(here.links_to(rel) if rel else [])
            if rest.startswith('_source/'):
                rel = here.at(rest[8:])
                return self.json(here.source(rel)) if rel else self.send_error(404, 'No such page')
            if rest.startswith('_seen/'):
                rel = here.at(rest[6:])
                return self.json(here.seen.get(rel, lambda text: pages.whole(here, rel, text)[1])) if rel and is_page(rel) else self.send_error(404, 'No such page')
            is_peek = rest.startswith('_peek/')
            rel = here.at(rest[6:] if is_peek else rest)
            if not rel:
                return self.missing(f'There is no page or picture at {rest}.', f'/{U.quote(name)}/', nonce)
            if is_peek:
                return self.answer(pages.peek(here, rel, U.parse_qs(asked.query).get('at', [''])[0]), 'text/html', nonce)
            if is_page(rel):
                # live.js asks for a page too, to see what changed. That isn't someone opening it.
                ask = favor.card() if self.headers.get('Sec-Fetch-Dest') in ('document', 'iframe') else ''
                return self.answer(pages.page(here, rel, nonce, ask), 'text/html', nonce)
            with open(here.full(rel), 'rb') as f:
                self.answer(f.read(), mimetypes.guess_type(rel)[0] or 'application/octet-stream')
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Refused as no:
            self.json({'error': str(no)}, no.status)
        except Exception as err:  # shown in the page, so a broken page says why
            self.answer(f'Could not show {path}: {err}', 'text/plain', status=500)

    def do_POST(self):
        """Save a page at /<folder>/_save/<path>, with {"text", "was"}, join what was typed with what changed in the file at
        /<folder>/_join/<path>, with {"text", "began", "was"} (Folder.join says how; it changes nothing), open one in its app at /<folder>/_open/<path>,
        draw parts of one for the editor at /<folder>/_draw/<path> (Folder.pieces says how; it changes nothing),
        say what the person saw of one at /<folder>/_seen/<path> (Seen.put), change the comments at /<folder>/_comments (Comments.change says how), or answer the card at /<folder>/_favor (favor.answer)."""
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
            if here and rest == '_favor':
                asked = json.loads(sent)
                return self.json({'may': favor.answer(asked.get('do') if isinstance(asked, dict) else None)})
            if here and rest == '_comments':
                return self.json(here.comments.change(json.loads(sent)))
            rel = here.at(rest[6:]) if here and rest.startswith(('_save/', '_join/', '_open/', '_draw/', '_seen/')) else None
            if not rel:
                raise Refused(404, 'This file is no longer there.')
            if rest.startswith('_open/'):
                if not is_page(rel):
                    raise Refused(403, 'Only pages can be opened.')
                here.opens(rel)
                return self.json({})
            asked = json.loads(sent)
            if rest.startswith('_seen/'):
                if not is_page(rel):
                    raise Refused(403, 'Only pages are remembered.')
                here.seen.put(rel, asked)
                return self.json({})
            if rest.startswith('_draw/'):
                return self.json(pages.drawn(here, rel, asked))
            if not isinstance(asked, dict) or not isinstance(asked.get('text'), str) or not isinstance(asked.get('was'), str):
                raise Refused(400, 'That wasn\u2019t a page to save.')
            if rest.startswith('_join/'):
                if not isinstance(asked.get('began'), str):
                    raise Refused(400, 'That wasn\u2019t a page to join.')
                return self.json(here.join(rel, asked['text'], asked['began'], asked['was']))
            self.json({'version': here.save(rel, asked['text'], asked['was'])})
        except Refused as no:
            self.json({'error': str(no)}, no.status)
        except (ValueError, OSError) as err:
            self.json({'error': f'Could not save: {err}'}, 500)

    def missing(self, what, back, nonce):
        self.answer(pages.document('Not found', '', f'<h1>Not found</h1><p>{html.escape(what)}</p><p><a class=pg href="{back}">Back to the list</a></p>'),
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
    return [os.path.getmtime(os.path.join(HERE, n)) for n in sorted(os.listdir(HERE)) if n.endswith('.py')]


def in_charge():
    """The reader that was last asked to start. After an update that is the new copy, and the old one makes way."""
    try:
        return read(CHARGE)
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


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 64  # with the usual 5, a few pages opening at once lose some of their scripts


def serve():
    was = edited()
    os.makedirs(HOME, mode=0o700, exist_ok=True)
    write(CHARGE, SELF.encode(), 'wb')
    try:
        server = Server(('127.0.0.1', PORT), Handler)
    except OSError as err:
        sys.exit(f'port {PORT} is taken: {err}')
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
    root = find_root(args[1])
    if not root:
        print(f'{args[1]} can\u2019t be opened. Open a project or notes folder inside your home folder.', file=sys.stderr)
        sys.exit(NOT_A_PROJECT)
    name = add_folder(root)
    write(CHARGE, SELF.encode(), 'wb')  # an older copy sees this, and quits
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
    at = os.path.relpath(os.path.realpath(args[1]), root)
    print(json.dumps({'root': root, 'at': '' if at == '.' else at, 'url': f'http://localhost:{PORT}/{U.quote(name)}/'}))


if __name__ == '__main__':
    main()
