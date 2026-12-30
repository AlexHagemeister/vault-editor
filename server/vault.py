"""The files in one folder: listing, reading, finding, and saving them.

Only markdown, pictures and PDFs count, and nothing in hidden folders except .claude.
"""
import hashlib, html, json, os, re, subprocess, sys, threading, time, unicodedata
import urllib.parse as U
from bisect import bisect_left

import myst
from join import join
from render import IMAGES, anchor, drawer, excerpt, named_links, piece, slug

HOME = os.environ.get('VAULT_EDITOR_HOME') or os.path.expanduser('~/.claude/vault-editor')
PAGES = ('.md', '.markdown')
SHOWN = PAGES + IMAGES + ('.pdf',)
SKIP = {'node_modules', 'venv', 'site-packages', '__pycache__', 'worktrees'}
BIG = 4_000_000
CONFIG = '.vault-editor.json'
# Files that a link on a MyST page may name though they aren't shown here, and what each kind is. An ending that isn't in this list, or a
# name that says it has to do with keys or settings, counts as a file that isn't there, so a page can't be used to find out about those.
UNSHOWN = {end: what for what, ends in {
    'A notebook': 'ipynb', 'A web page': 'html htm', 'LaTeX': 'tex', 'A bibliography': 'bib', 'A table of data': 'csv tsv', 'Plain text': 'txt rst',
    'A video': 'mp4 mov webm m4v avi', 'A sound': 'mp3 wav m4a ogg flac', 'A picture': 'tif tiff eps ai psd heic bmp avif', 'A document': 'docx pptx xlsx odt epub',
    'An archive': 'zip gz', 'Code': 'py js mjs ts tsx jsx css r jl c h cpp rs go java rb sh sql'}.items() for end in ends.split()}
PRIVATE = re.compile(r'secret|credential|passw|passphrase|passcode|pwd|setting|config|private|recovery|backup.?code|seed.?phrase|mnemonic|wallet|cookie|login'
                     r'|token(?!i[sz])|auth(?!or)|(?<![a-z])(?:(?:api|my|ssh|auth|access|host|sign|signing|deploy|license|public)?keys?|rsa|dsa|ecdsa|ed25519|env|conf|otp|mfa|pin|certs?)(?![a-z])')
# Every MyST project has this one, by this name, so that it is there says nothing.
MYST_FILE = 'myst.yml'
# Versions a save replaced are kept for a month, the last KEEP of each page.
FORGET = 30 * 86400
KEEP = 50
# Pages inside a page: how deep, how many, and how many characters of HTML in all.
DEEPEST, MOST_EMBEDS, MOST_EMBEDDED = 4, 40, 3_000_000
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


def unshown_kind(rel):
    """What to call a file that isn't shown here, by its path in the folder, or None if a page may not be told of it."""
    *folders, name = rel.split('/')
    # apiKeys is two words.
    if any(p.startswith('.') or p.lower() in SKIP for p in (*folders, name)) or PRIVATE.search(re.sub('(?<=[a-z])(?=[A-Z])', ' ', rel).lower()):
        return None
    return 'The settings of a MyST project' if name == MYST_FILE else UNSHOWN.get(os.path.splitext(name)[1][1:].lower())


def bare(path):
    return re.sub(r'\.(md|markdown)$', '', path, flags=re.I)


def alike(path):
    """A path as it is compared: capitals don't matter, and an accent is one letter however it was typed."""
    return unicodedata.normalize('NFC', path).lower()


def folded(path):
    """A path with every letter that some disk takes for another made one: capitals, but also a long s and an s, or \ufb01 and fi."""
    return unicodedata.normalize('NFC', unicodedata.normalize('NFD', path).casefold())


def stem(path):
    return alike(bare(os.path.basename(path.strip())))


def properties(text):
    """A file's frontmatter, and the rest."""
    m = re.match(r'---\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|$)', text, re.S)
    return (m[1], text[m.end():]) if m else ('', text)


def title_of(props, text, rel):
    """A page's title property, or the heading it opens with, or its file's name."""
    m = re.search(r'''^title:\s*(["']?)(.*?)\1\s*$''', props, re.M)
    if m and m[2]:
        return m[2]
    first = re.match(r'((?:[^\S\n]*(?:\([^\s()]+\)=[ \t]*|\+\+\+.*|%.*)?\n)*)[^\S\n]*#[ \t]+(.+)', text)
    # MyST may have labels and comments before it.
    if first and first[1].strip() and myst.is_myst(text) != 'blocks':
        first = None
    return first and plain(first[2]) or bare(os.path.basename(rel))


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


def launch(what):
    """Open a file or an address in the app the person uses for it."""
    try:
        done = subprocess.run(['open' if sys.platform == 'darwin' else 'xdg-open', what], timeout=10,
                              stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        done = False
    if not done:
        raise Refused(500, 'No app opened this.')


def read(path):
    with open(path, encoding='utf8', errors='replace') as f:
        return f.read()


def same(path):
    """A path on disk as it is compared, with links on disk followed."""
    return folded(os.path.realpath(path))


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
    """Delete stored versions that are over a month old, and what is known of pages nobody opened for as long."""
    for d, _, files in (x for top in ('before', 'seen') for x in os.walk(os.path.join(HOME, top), topdown=False)):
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
        self.title = title_of(*properties(text), rel)
        self.low = text.lower()
        # The file names its links point at, to find what links to a page.
        self.targets = {stem(U.unquote(t)) for some in LINK.findall(text) for t in some if t}
        self.names = self.known = None  # its labels and headings, from when a page first asks for one. See Folder.labels and Folder.known


class Folder:
    seen = None  # reader.py gives it one, a Seen

    def __init__(self, name, root):
        self.name, self.root = name, root
        self.names, self._docs, self.scanned = {}, {}, 0.0
        self.listed = set()  # the paths of the files that may be shown, as the disk has them
        self.spelled = None, {}  # the same by their folded spelling. See `on_disk`
        self.lock = threading.Lock()
        self.listings = 0  # goes up when a file comes or goes, since links may then lead elsewhere
        self.inside = {}  # for each page, the files it was last drawn from and how they were then
        self.labeled_in = None, {}, {}  # see `labels`
        self.loose, self.others = [], (None, {})  # the files of the kinds in UNSHOWN, and those of them that a page may name. See `unshown`

    def full(self, rel):
        return os.path.join(self.root, rel)

    def scan(self, age=5):
        """List the files and read the pages that changed. At most every `age` seconds."""
        with self.lock:
            if time.time() - self.scanned < age:
                return
            names, docs, loose, listed, links = {}, {}, [], set(), []

            def keep(full, rel):
                try:
                    s = os.stat(full)
                    if is_page(rel) and s.st_size < BIG:
                        old = self._docs.get(rel)
                        docs[rel] = old if old and old.stamp == s.st_mtime else Doc(full, rel, s.st_mtime)
                    names.setdefault(stem(rel), []).append(rel)
                    listed.add(rel)
                except OSError:
                    pass  # gone since it was listed
            for d, subs, files in os.walk(self.root):
                subs[:] = [s for s in subs if s == '.claude' or not (s.startswith('.') or s in SKIP)]
                for n in files:
                    full = os.path.join(d, n)
                    rel = os.path.relpath(full, self.root)
                    if n.rpartition('.')[2].lower() in UNSHOWN or n == MYST_FILE:
                        loose.append(rel)
                    elif allowed(rel):
                        links.append((full, rel)) if os.path.islink(full) else keep(full, rel)
            # A link on disk may lead out of the folder. They come last, since what they lead to is mostly listed by then.
            self.listed = listed
            for full, rel in [link for link in links if self.at_path(link[1])]:
                keep(full, rel)
            self.listings += names != self.names
            if docs == self._docs:
                docs = self._docs  # so that `labels` can tell that nothing changed
            if loose != self.loose:
                self.loose = loose
            self.names, self._docs, self.scanned = names, docs, time.time()

    def docs(self):
        self.scan()
        return self._docs

    def at_path(self, path):
        """The file at a path from the root, spelled as on disk, or None if it isn't there or may not be shown."""
        if '\0' in path:  # no file has it in its name, and newer Pythons fail on it
            return None
        for end in ('', '.md'):
            full = os.path.realpath(self.full(path + end))
            rel = os.path.relpath(full, self.root)
            if not rel.startswith('..') and allowed(rel) and os.path.isfile(full):
                # Many disks answer to other letters too. What may be shown or edited goes by the name the file really has.
                rel = self.on_disk(rel)
                return rel if rel and allowed(rel) else None
        return None

    def on_disk(self, rel):
        """The path of a file that is there, spelled as the disk has it, or None if that can't be told."""
        listed = self.listed
        if rel in listed:
            return rel
        if self.spelled[0] is not listed:
            by = {}
            for p in listed:
                by.setdefault(folded(p), []).append(p)
            self.spelled = listed, by
        try:
            for p in self.spelled[1].get(folded(rel), []):
                if os.path.samefile(self.full(p), self.full(rel)):
                    return p
        except OSError:
            pass  # moved since it was listed
        # It is new, or in a folder that isn't listed.
        at = ''
        for part in rel.split('/'):
            here = self.full(at)
            try:
                names = os.listdir(here)
                if part not in names:
                    part = next(n for n in names if folded(n) == folded(part) and os.path.samefile(os.path.join(here, n), os.path.join(here, part)))
            except (OSError, StopIteration):
                return None
            at = os.path.join(at, part)
        return at

    def resolve(self, target, page='', is_wiki=False):
        """The file a link on `page` names, or None. A [[name]] is a file at the top first; a [path](name) starts beside the page."""
        t = U.unquote(target).split('#')[0].strip()
        if not t:
            return page or None
        self.scan(30)
        tail = ''
        if is_wiki and '/' not in t:
            at_top = self.at(t)
            if at_top:
                return at_top
        if '/' in t:
            # A path that isn't there may still name the end of one, never just a file of the same name.
            tail = '/' + alike(re.sub(r'^(\.{0,2}/)+', '', bare(t)))
            found = (self.at_path(os.path.normpath(os.path.join(os.path.dirname(page), t))) if t.startswith('.') else None
                     ) or self.at_path(t.lstrip('/')) or self.at_path(os.path.normpath(os.path.join(os.path.dirname(page), t)))
            if found:
                return found
        elif not is_wiki and os.path.splitext(t)[1]:
            beside = self.at_path(os.path.join(os.path.dirname(page), t))
            if beside:
                return beside
        same_name = [p for p in self.names.get(stem(t), []) if ('/' + alike(bare(p))).endswith(tail)]
        # As in Obsidian: the nearest one below the page's own folder, or else the one nearest the top.
        beside = os.path.dirname(page) + '/'
        return min(same_name, key=lambda p: (not is_page(p), not p.startswith(beside), p.count('/'), p)) if same_name else None

    def unshown(self, target, page):
        """The path of a file that a link on `page` names and that isn't shown here, and what it is. None if it isn't there, or if a page may
        not be told of it: outside the folder, in a hidden one, or about keys or settings. Only the files that `scan` listed are looked
        at, by the names the disk has for them, since some disks answer to other letters too: a long s for an s, or \ufb01 for fi."""
        t = U.unquote(target).split('#')[0].strip()
        self.scan()
        if self.others[0] is not self.loose:
            self.others = self.loose, {alike(rel): rel for rel in self.loose if unshown_kind(rel)}
        listed = self.others[1]
        for path in (os.path.join(os.path.dirname(page), t), t):
            rel = listed.get(alike(os.path.normpath(path.lstrip('/')))) if t else None
            # A link on disk counts as what it leads to.
            real = rel and listed.get(alike(os.path.relpath(os.path.realpath(self.full(rel)), self.root)))
            if real and os.path.isfile(self.full(real)):
                return rel, unshown_kind(real)
        return None

    def labels(self):
        """The pages that may have each label, and those that may have each heading. Kept until a page changes. Pages are only gone
        through for it once a MyST page asks for a label it doesn't have itself."""
        docs = self.docs()
        if self.labeled_in[0] is not docs:
            both, draw = ({}, {}), self.drawer('', ('',), self.fresh(), is_alone=True)
            for rel, doc in docs.items():
                doc.names = doc.names or myst.names_in(doc.low, draw)
                for names, pages in zip(doc.names, both):
                    for name in names:
                        pages.setdefault(name, []).append(rel)
            self.labeled_in = docs, *both
        return self.labeled_in[1:]

    def may_have(self, label):
        """The pages that may have a label, and those that may have a heading of that name."""
        labels, headings = self.labels()
        name = myst.one_name(label)
        # Each of several pictures in a figure has the figure's label and a letter.
        some = labels.get(name, []) + (labels.get(name[:-2], []) if re.search('-[a-z]$', name) else [])
        # The second heading of a name has a number after it.
        heading = slug(label)
        return sorted(set(some)), sorted({*headings.get(heading, []), *headings.get(re.sub(r'-\d+$', '', heading), [])})

    def known(self, rel):
        """What the labels and headings of a page are on, as `number` in myst.py has it. Kept until the page changes."""
        doc = self.docs().get(rel)
        if not doc:
            return {'labels': {}, 'headings': {}}
        if not doc.known:
            labels, headings = {}, {}
            try:
                props, text = properties(read(self.full(rel)))
                found = myst.survey(self.drawer(rel, (rel,), self.fresh(), is_alone=True), text, 'words')
                labels, headings = found['labels'], found['headings']
                if not myst.is_myst(text):  # its labels are on formulas and code, which have no id when it is drawn
                    labels = {name: ('', *on[1:]) for name, on in labels.items()}
                own = re.search(r'^label:[ \t]*(\S.*)$', props, re.M)
                own = own and myst.one_name(myst.uncommented(own[1]))
                if own:  # the page's own label, which leads to its top
                    title = title_of(props, text, rel)
                    labels = {**labels, own: ('', title, '', title)}
            except OSError:  # it may be readable the next time
                return {'labels': {}, 'headings': {}}
            except Exception:  # a page that can't be drawn has nothing to link to
                pass
            doc.known = {'labels': labels, 'headings': headings}
        return doc.known

    def place(self, rel, name):
        """The id that a label or a heading has on a page, '' for the page itself, or None if it has no such thing."""
        known = self.known(rel)
        on = known['labels'].get(myst.one_name(name)) or known['headings'].get(slug(name))
        return on and on[0] if name[:1] != '^' else None

    def labeled(self, label, page):
        """Where a label leads that `page` doesn't have itself: the address of a page, its path, what the label is on there (as in `known`),
        and another page that has it too, if any. Or None. A label comes before a heading of that name, and the nearest page
        first, by how many folders are in between, and then by name."""
        def far(other):
            return os.path.relpath('/' + other, '/' + os.path.dirname(page)).count('/'), other
        if label.startswith('^') or not slug(label):
            return None
        for kind, name, pages in zip(('labels', 'headings'), (myst.one_name(label), slug(label)), self.may_have(label)):
            found = []
            for other in sorted(pages, key=far):
                on = self.known(other)[kind].get(name)
                if on and (other != page or not on[0]):
                    found.append((other, on))
                if len(found) == 2:
                    break
            if found:
                (rel, on), *more = found
                return self.url(rel), rel, on, more[0][0] if more else ''
        return None

    def at(self, path):
        """What at_path gives, for a path from outside. The files are listed first, which makes that quick."""
        self.scan(30)
        return self.at_path(path)

    def from_chat(self, target, is_wiki, at):
        """The address of the page a link in a chat message names, or None. `at` is where the session is in this folder."""
        if is_wiki:
            rel = self.resolve(target, os.path.join(at, '_'), True)
        else:
            path = re.sub(r':\d+(-\d+)?$', '', U.unquote(target).split('#')[0])
            if '\0' in path:
                tries = []
            elif os.path.isabs(path):
                tries = [os.path.relpath(os.path.realpath(path), self.root)]
            else:
                tries = [os.path.normpath(os.path.join(at, path)), os.path.normpath(path)]
            rel = next(filter(None, map(self.at, tries)), None)
        return self.url(rel) + anchor(target) if rel and is_page(rel) else None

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

    def stamp(self, rel, is_drawn=False):
        """Changes when what the page shows may have: its file, a page inside it, or where links lead.
        With `is_drawn`, the one for the page as it was last drawn."""
        self.scan(10)
        drawn = self.inside.get(rel) or {rel: None}
        now = drawn if is_drawn else {path: self.state(path) for path in drawn}
        return version(repr((self.listings, sorted(now.items()))).encode())[:16]

    def state(self, rel):
        if rel[0] == '\1':  # a file that isn't shown, from `drawer`
            return self.unshown(*rel[1:].split('\0', 1)[::-1])
        if rel[0] == '\0':  # a label, from there too
            docs = self.docs()
            # As they were when they were last listed, since that is what `known` goes by.
            return [(p, docs[p].stamp) for p in dict.fromkeys(sum(self.may_have(rel[1:]), [])) if p in docs]
        try:
            s = os.stat(self.full(rel))
            return s.st_mtime_ns, s.st_size
        except OSError:
            return None

    def app(self, rel):
        """Which app `opens` a page in: Obsidian for a page of an Obsidian vault, or else whatever the computer uses."""
        is_hidden = any(p.startswith('.') for p in rel.split('/'))  # Obsidian doesn't list these
        return 'Obsidian' if os.path.isdir(self.full('.obsidian')) and rel.lower().endswith('.md') and not is_hidden else ''

    def opens(self, rel):
        """Open a page outside the reader."""
        launch('obsidian://open?path=' + U.quote(self.full(rel), safe='') if self.app(rel) else self.full(rel))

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

    def join(self, rel, text, began, was):
        """What someone typed, `text`, together with what changed in the file since they opened it. `began` is the text they opened, which
        was the version `was`. Gives the joined text, what it changes in theirs, and the version of the file it is for. Writes nothing."""
        now = self.source(rel)
        # The text comes from the browser, so it has to be the one that version names.
        is_known = was in [version(began.replace('\n', end).encode('utf8', 'surrogatepass')) for end in ('\n', '\r\n')]
        joined = join(began, text, now['text']) if is_known else None
        if not joined:
            raise Refused(409, 'This file changed after you opened it.')
        return {'text': joined[0], 'changes': joined[1], 'version': now['version']}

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
            if self.seen:
                self.seen.saved(rel, old, data)
            return version(data)

    def url(self, rel):
        return f'/{U.quote(self.name)}/{U.quote(rel)}'

    def render(self, rel, above=(), shared=None, instead=None):
        """A page's title, properties and body as HTML.

        Pages embedded in it are drawn too, down to DEEPEST. `above` are the pages this one is inside of,
        and `shared` holds how many more may be drawn, so pages that embed each other come to an end, and the ones drawn already.
        `instead` is a text to draw in place of the file's.
        """
        above, shared = above + (rel,), shared or self.fresh()
        shared['files'][rel] = self.state(rel)
        props, text = properties(read(self.full(rel)) if instead is None else instead)
        body = self.drawer(rel, above, shared)(text)
        if len(above) == 1 and instead is None:
            self.inside[rel] = shared['files']
        return title_of(props, text, rel), props, body

    @staticmethod
    def fresh():
        return {'left': MOST_EMBEDS, 'room': MOST_EMBEDDED, 'files': {}}

    def drawer(self, rel, above, shared, is_alone=False):
        """What turns markdown on the page `rel` into HTML, with its links and embedded pages. See `render`. With `is_alone`, labels on
        other pages aren't looked for, so that two pages that name each other come to an end."""
        def find(target, is_wiki):
            to = self.resolve(target, rel, is_wiki)
            return (to, self.url(to)) if to else None

        def embed(to, at):
            if not is_page(to) or to in above or len(above) >= DEEPEST or not shared['left']:
                return None
            shared['left'] -= 1
            if (to, above) not in shared:
                shared[to, above] = self.render(to, above, shared)[2]
            body = shared[to, above]
            if at and f' id="{html.escape(at)}"' not in body:
                return '<p class="path">That part of the page isn\u2019t there.</p>\n'
            part = excerpt(body, at)
            if len(part) > shared['room']:
                return None
            shared['room'] -= len(part)
            return part

        def title(to):
            doc = self.docs().get(to)
            return doc.title if doc else bare(os.path.basename(to))

        found = {}

        def label(name):
            if name not in found:
                # The page changes when one that has the label does, or when another gets it.
                shared['files']['\0' + name] = self.state('\0' + name)
                found[name] = self.labeled(name, rel)
            return found[name]

        def unshown(target):
            # The page also changes when the file comes or goes.
            got = shared['files'][f'\1{rel}\0{target}'] = self.unshown(target, rel)
            return got
        return drawer(find, embed, title, *((None, None) if is_alone else (label, unshown)), self.place)

    def pieces(self, rel, asked):
        """Parts of a page being edited, as HTML, for the editor to show in place of their markdown: {"pieces": [{"text",
        "before"}], "links", "notes"}, as `piece` in render.py takes them. With MyST in it, also the whole text as "page", since figures
        are counted through it, and where in it each part begins as "at"."""
        try:
            links, notes, page = asked['links'], asked['notes'], asked.get('page', '')
            some = [(p['text'], p['before'], p.get('at', 0)) for p in asked['pieces']]
            if not (isinstance(links, str) and isinstance(page, str) and isinstance(notes, list) and all(n is None or isinstance(n, str) for n in notes)
                    and all(isinstance(t, str) and type(n) is int and n >= 0 and type(at) is int and at >= 0 for t, n, at in some)):
                raise TypeError
        except (KeyError, TypeError):
            raise Refused(400, 'Those weren\u2019t parts of a page.')
        draw = self.drawer(rel, (rel,), self.fresh())
        try:
            links = named_links(draw, links)
        except Exception:  # then the parts show without them
            links = {}

        try:
            known = myst.survey(draw, page)
        except Exception:
            known = None
        # JavaScript counts an emoji and the like as two characters. These are the places of theirs, as it counts them.
        wide = [i + n for n, i in enumerate(i for i, c in enumerate(page) if c > '\uffff')]

        def one(text, before, at):
            try:
                return piece(draw, text, links, notes, before, known and myst.at_part(known, at - bisect_left(wide, at)))
            except Exception:  # one part that can't be drawn stays as it is written, and the others show
                return None
        return [one(*p) for p in some]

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
            found = {(t.strip(), n == 0) for some in LINK.findall(text) for n, t in enumerate(some) if t and stem(U.unquote(t)) == name}
            if any(self.resolve(t, other, is_wiki) == rel for t, is_wiki in found):
                out.append({'path': other, 'title': d.title})
        return sorted(out, key=lambda x: x['path'])
