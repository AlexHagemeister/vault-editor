"""The comments a person leaves on the pages of one folder. They are kept in HOME, so that
Claude can read them when asked, and say on the page what it did about each."""
import fcntl, hashlib, json, os, re

from vault import HOME, Refused, version

MOST, LONGEST = 500, 20000
FIELDS = ('id', 'path', 'raw', 'near', 'section', 'note')
PLACE = ('raw', 'near', 'section')  # what helps to find the spot, so a part of it will do


def checked(c):
    """A comment from a page, with the parts one has and no others."""
    if not isinstance(c, dict) or not all(isinstance(c.get(k), str) for k in FIELDS) or not re.fullmatch(r'[\w-]{1,64}', c['id']) or not c['note'].strip():
        raise Refused(400, 'That wasn\u2019t a comment.')
    if len(c['note']) > LONGEST or len(c['path']) > LONGEST:
        raise Refused(413, f'A comment can have up to {LONGEST:,} characters.')
    at, around, turns = c.get('at'), c.get('around'), c.get('turns', [])
    if not isinstance(turns, list) or not all(isinstance(t, dict) and all(isinstance(t.get(k), str) and len(t[k]) <= LONGEST for k in ('note', 'answer')) for t in turns):
        raise Refused(400, 'That wasn\u2019t a comment.')
    kept = {**{k: c[k][:LONGEST] if k in PLACE else c[k] for k in FIELDS}, 'at': at if isinstance(at, int) else 0}
    # The text on each side of the words, which says where they are when the page has them twice.
    if isinstance(around, list) and len(around) == 2 and all(isinstance(s, str) and len(s) <= LONGEST for s in around):
        kept['around'] = around
    # What was said before, oldest first. `note` is always what is new, so a program that doesn't know of `turns` reads that.
    if turns:
        kept['turns'] = [{'note': t['note'], 'answer': t['answer']} for t in turns]
    return {**kept, 'answer': c['answer'][:LONGEST]} if isinstance(c.get('answer'), str) else kept


class Comments:
    def __init__(self, root):
        # Named after the whole path: a folder's name in addresses may pass to another one.
        name = re.sub(r'[^\w.-]+', '-', os.path.basename(root))[:80] + '-' + hashlib.sha256(root.encode('utf8', 'replace')).hexdigest()[:12]
        self.root, self.file = root, os.path.join(HOME, 'comments', name + '.json')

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
        # `turns` tells the page that this reader keeps them. An older one would drop them.
        return {'comments': found, 'version': version(json.dumps(found).encode())[:16], 'turns': True}

    def change(self, asked):
        """Add or put back comments (`put`), take some away (`remove`: ids), or say what was done (`answers`: id and answer).

        Gives all of them, and the ids that weren't there to answer. A comment that is edited or
        replied to gets a new id, so an answer to its old words never closes the new ones, and Claude hears of it."""
        put, remove, answers = (asked.get(k, []) if isinstance(asked, dict) else None for k in ('put', 'remove', 'answers'))
        if not all(isinstance(x, list) for x in (put, remove, answers)) or not all(
                isinstance(a, dict) and isinstance(a.get('id'), str) and isinstance(a.get('answer'), str) for a in answers):
            raise Refused(400, 'That wasn\u2019t a change to the comments.')
        put = [checked(c) for c in put]
        os.makedirs(os.path.dirname(self.file), mode=0o700, exist_ok=True)
        with open(self.file + '.lock', 'w') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            new = {c['id'] for c in put}
            found = [c for c in self.read() if c['id'] not in remove and c['id'] not in new] + put
            if len(found) > MOST:
                raise Refused(413, f'There is room for {MOST} comments. Clear some first.')
            by_id = {c['id']: c for c in found}
            missing = [a['id'] for a in answers if a['id'] not in by_id]
            for a in answers:
                if a['id'] in by_id:
                    by_id[a['id']]['answer'] = a['answer'].strip()[:LONGEST] or 'Done.'
            part = self.file + '.new'
            with open(part, 'w', encoding='utf8') as f:
                json.dump(found, f, indent=1)
            os.replace(part, self.file)
        return {**self.all(), 'missing': missing}

    def for_claude(self):
        """The open comments as text, page by page. What isn't the user's own words is in quotes that it can't end."""
        fine = lambda s: s.encode('utf8', 'ignore').decode()
        quoted = lambda s: json.dumps(re.sub(r'\s+', ' ', fine(s)).strip(), ensure_ascii=False)
        whole = lambda s: json.dumps(fine(s).strip(), ensure_ascii=False)
        pages = {}
        for c in self.read():
            if 'answer' not in c:
                pages.setdefault(c['path'], []).append(c)
        out = []
        for path, some in pages.items():
            out.append(f'# {json.dumps(fine(os.path.join(self.root, path)), ensure_ascii=False)}')
            for c in some:
                where = ', '.join(filter(None, [c['near'] and f'in {quoted(c["near"])}', c['section'] and f'under {quoted(c["section"])}']))
                on = f'On the words {quoted(c["raw"])}' + (f' ({where})' if where else '') if c['raw'].strip() else 'On the whole page'
                past = ''.join(f'\nThe user said: {whole(t["note"])}\nYou answered: {whole(t["answer"])}' for t in c.get('turns', []))
                says = f', the exchange so far:{past}\nNow the user replies, which is what is new:' if past else ', the user says:'
                out.append(f'[{c["id"]}] {on}{says}\n{fine(c["note"]).strip()}')
        return '\n\n'.join(out)
