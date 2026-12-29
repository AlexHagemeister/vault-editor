"""The comments a person leaves on the pages of one folder. They are kept in HOME, so that
Claude can read them when asked, and say on the page what it did about each."""
import json, os, re, threading, time

from vault import HOME, Refused, version

MOST, LONGEST = 500, 20000
FIELDS = ('id', 'path', 'raw', 'near', 'section', 'note')


def checked(c):
    """A comment from a page, with the parts one has and no others."""
    if not isinstance(c, dict) or not all(isinstance(c.get(k), str) and len(c[k]) <= LONGEST for k in FIELDS) or not c['id'] or not c['note'].strip():
        raise Refused(400, 'That wasn\u2019t a comment.')
    at = c.get('at')
    kept = {**{k: c[k] for k in FIELDS}, 'at': at if isinstance(at, int) else 0}
    return {**kept, 'answer': c['answer'][:LONGEST]} if isinstance(c.get('answer'), str) else kept


class Comments:
    def __init__(self, name):
        self.file = os.path.join(HOME, 'comments', name + '.json')
        self.lock = threading.Lock()

    def read(self):
        try:
            with open(self.file, encoding='utf8') as f:
                return json.load(f)
        except FileNotFoundError:
            return []
        except ValueError:
            raise Refused(500, f'The file with your comments can\u2019t be read: {self.file}')

    def all(self):
        found = self.read()
        return {'comments': found, 'version': version(json.dumps(found).encode())[:16]}

    def change(self, asked):
        """Add or put back comments (`put`), take some away (`remove`: ids), or say what was done (`answers`: id and answer).

        Gives all of them, and the ids that weren't there to answer. A comment that is
        edited gets a new id, so an answer to its old words never closes the new ones."""
        put, remove, answers = (asked.get(k, []) if isinstance(asked, dict) else None for k in ('put', 'remove', 'answers'))
        if not all(isinstance(x, list) for x in (put, remove, answers)) or not all(
                isinstance(a, dict) and isinstance(a.get('id'), str) and isinstance(a.get('answer'), str) for a in answers):
            raise Refused(400, 'That wasn\u2019t a change to the comments.')
        put = [checked(c) for c in put]
        with self.lock:
            new = {c['id'] for c in put}
            found = [c for c in self.read() if c['id'] not in remove and c['id'] not in new] + put
            if len(found) > MOST:
                raise Refused(413, f'There is room for {MOST} comments. Clear some first.')
            by_id = {c['id']: c for c in found}
            missing = [a['id'] for a in answers if a['id'] not in by_id]
            for a in answers:
                if a['id'] in by_id:
                    by_id[a['id']]['answer'] = a['answer'].strip()[:LONGEST] or 'Done.'
            os.makedirs(os.path.dirname(self.file), mode=0o700, exist_ok=True)
            part = self.file + '.new'
            with open(part, 'w', encoding='utf8') as f:
                json.dump(found, f, ensure_ascii=False, indent=1)
            os.replace(part, self.file)
        return {**self.all(), 'missing': missing}

    def for_claude(self, root):
        """The open comments as text, page by page."""
        line = lambda s: re.sub(r'\s+', ' ', s).strip()
        pages = {}
        for c in self.read():
            if 'answer' not in c:
                pages.setdefault(c['path'], []).append(c)
        out = []
        for path, some in pages.items():
            out.append(f'# {os.path.join(root, path)}')
            for c in some:
                where = ', '.join(filter(None, [c['near'] and f'in "{line(c["near"])}"', c['section'] and f'under "{line(c["section"])}"']))
                on = f'On the words "{line(c["raw"])}"' + (f' ({where})' if where else '') if c['raw'].strip() else 'On the whole page'
                out.append(f'[{c["id"]}] {on}, the user says:\n{c["note"].strip()}')
        return '\n\n'.join(out)
