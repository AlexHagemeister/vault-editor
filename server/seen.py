"""What a person last saw of each page, so that the page can mark what changed since. Kept in HOME.

changes.js takes a page apart into its paragraphs, rows and so on, and says which of them were seen. What is kept
of each is its words, never its HTML. The person's own saves are kept beside it until the page has drawn them:
they are no news to them."""
import hashlib, json, os, threading

from vault import HOME, Refused, open_bytes, version

MOST_SAVES = 20
_lock = threading.Lock()


class Seen:
    def __init__(self, root):
        self.root = root

    def file(self, rel):
        # Named after the whole path: a folder's name in addresses may pass to another one.
        return os.path.join(HOME, 'seen', hashlib.sha256(os.path.join(self.root, rel).encode('utf8', 'replace')).hexdigest()[:32] + '.json')

    def _read(self, rel):
        """What is kept of a page, or None. When that can't be read, its units are None, and what is seen next takes its place."""
        try:
            kept = json.loads(open_bytes(self.file(rel)))
            if isinstance(kept['units'], list) and isinstance(kept['saves'], list):
                return kept
        except FileNotFoundError:
            return None
        except (OSError, ValueError, KeyError, TypeError):
            pass
        return {'units': None, 'saves': []}

    def _write(self, rel, kept):
        file = self.file(rel)
        os.makedirs(os.path.dirname(file), mode=0o700, exist_ok=True)
        with open(file + '.new', 'w', encoding='utf8', opener=lambda path, flags: os.open(path, flags, 0o600)) as f:
            json.dump(kept, f)
        os.replace(file + '.new', file)

    def get(self, rel, draw):
        """{"units"}: what was seen, or None for a page that wasn't yet, or when that `isBroken`. {"saves"}: the page before and after each of the person's own
        saves since, as HTML from `draw`. {"saved"}: which saves those are, for `put`. {"format"}: the number of the way
        its pieces were named, from changes.js."""
        with _lock:
            kept = self._read(rel)
            if not kept or kept['units'] is None:
                return {'units': None, 'saves': [], 'saved': '', 'isBroken': bool(kept)}
            os.utime(self.file(rel))  # it is thrown away a month after the page was last open
        try:
            saves = [[draw(was), draw(now)] for was, now in kept['saves']]
        except Exception:  # then they are marked, like any other change
            saves = []
        return {'units': kept['units'], 'saves': saves, 'saved': version(json.dumps(kept['saves']).encode()), 'format': kept.get('format'), 'isBroken': False}

    def put(self, rel, asked):
        """Keep what was seen: {"units", "saved", "format"}. Saves the page didn't know of yet stay for the next time."""
        units, saved = (asked.get('units'), asked.get('saved')) if isinstance(asked, dict) else (None, None)
        if not isinstance(units, list) or not isinstance(saved, str) or type(asked.get('format')) is not int or not all(
                isinstance(u, list) and len(u) == 4 and all(isinstance(x, str) for x in u) for u in units):
            raise Refused(400, 'That wasn\u2019t what someone saw of a page.')
        with _lock:
            saves = (self._read(rel) or {'saves': []})['saves']
            self._write(rel, {'format': asked['format'], 'units': units, 'saves': [] if version(json.dumps(saves).encode()) == saved else saves})

    def saved(self, rel, was, now):
        """Note the person's own save. The file is already written, so nothing here may fail it."""
        try:
            with _lock:
                kept = self._read(rel)
                if not kept or kept['units'] is None:
                    return
                was, now, saves = was.decode('utf8'), now.decode('utf8'), kept['saves']
                if saves and saves[-1][1] == was:
                    was = saves.pop()[0]
                kept['saves'] = (saves + [[was, now]])[-MOST_SAVES:]
                self._write(rel, kept)
        except (OSError, ValueError, TypeError, IndexError):
            pass
