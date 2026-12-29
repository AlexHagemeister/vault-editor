"""Run: python3 tests/test_reader.py"""
import http.client, json, os, pathlib, subprocess, sys, tempfile, time, unittest
HERE = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / 'server'))
sys.dont_write_bytecode = True
import reader

PORT = 8797


def write(root, files):
    for path, text in files.items():
        full = pathlib.Path(root, path)
        full.parent.mkdir(parents=True, exist_ok=True)
        full.write_text(text)


class Pages(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = os.path.realpath(tmp.name)
        write(self.root, {
            'a.md': '', 'home/house.md': '---\ntitle: "My house"\n---\nRent.^[ [[lease|Lease, 2026]].]\n', 'papers/lease.md': 'x',
            'img/pic.png': 'x', '.env': 'KEY=1', '.git/x.md': 'x', '.private/p.md': 'private', '.claude/skills/s/SKILL.md': 'x',
            'keys.json': '{}', 'app.py': 'x', 'node_modules/m/README.md': 'x', 'logs/old.md': 'red door', 'home/README.md': 'x', 'README.md': 'x'})
        self.f = reader.Folder('n', self.root)

    def body(self, text):
        pathlib.Path(self.root, 'a.md').write_text(text)
        return self.f.render('a.md')[2]

    def test_links(self):
        for text in ('See [[house|h]].', '| a |\n|---|\n| [[house\\|h]] |', '| a |\n|---|\n| [[house|h]] |', '[h](home/house.md)', '[[home/house|h]]', '- [[house|h]]: more'):
            self.assertIn('href="/n/home/house.md">h</a>', self.body(text), text)
        self.assertIn('href="/n/home/house.md#the-roof">h</a>', self.body('[[house#The roof|h]]'))
        self.assertIn('class="dead"', self.body('[[nothing]]'))
        self.assertIn('class="dead"', self.body('[[other/house]]'))
        self.assertIn('class="dead"', self.body('[k](keys.json)'))
        self.assertIn('class="other"', self.body('[x](app:some/id)'))
        self.assertIn('<img src="/n/img/pic.png"', self.body('![[pic.png|300]]'))
        for code in ('```\n[[house]] ^[x]\n```', '`[[house]] ^[x]`', '~~~\n[[house]] ^[x]\n~~~'):
            self.assertIn('[[house]] ^[x]', self.body(code), code)
        self.assertEqual(self.f.resolve('README.md', 'home/house.md'), 'home/README.md')
        self.assertEqual(self.f.resolve('README', 'papers/lease.md'), 'README.md')

    def test_footnotes(self):
        title, _, body = self.f.render('home/house.md')
        self.assertEqual(title, 'My house')
        self.assertIn('Lease, 2026</a>', body.split('id="footnotes"')[1])
        self.assertNotIn('footnote', self.f.peek('home/house.md'))
        body = self.body('One.[^x] Two.^[See `a]b` and [w](https://e.org).]\n\n[^x]: Named.')
        self.assertIn('Named.', body)
        self.assertIn('<code>a]b</code>', body)
        self.assertEqual(body.count('class="footnote-ref"'), 2)

    def test_a_page_cannot_run_or_load_anything(self):
        body = self.body('<script>x()</script><img src="https://e.org/t.png" alt="t" onerror="x()"><iframe src="https://e.org"></iframe>\n\n'
                         '<p onclick="x()" id="tray">p</p>\n\n<meta http-equiv="refresh" content="0;url=https://e.org">\n\n[j](javascript:x)\n\n![r](https://e.org/t.png)')
        for bad in ('<script', '<img', '<iframe', '<meta', 'onclick', 'onerror', 'href="javascript', 'id="tray"'):
            self.assertNotIn(bad, body, bad)

    def test_finding(self):
        self.body('The [[house|home]] has a red door. See [the lease](papers/lease.md).')
        found = self.f.search('red DOOR')
        self.assertEqual([x['path'] for x in found], ['a.md', 'logs/old.md'])
        self.assertIn('The home has a red door. See the lease', found[0]['text'])
        self.assertEqual(self.f.search('private') + self.f.search(' '), [])
        self.assertEqual([x['path'] for x in self.f.links_to('home/house.md')], ['a.md'])
        self.assertEqual([x['path'] for x in self.f.links_to('papers/lease.md')], ['a.md', 'home/house.md'])
        self.assertIn('My house', self.f.home('n'))
        self.body('# Own title\n\nText.')
        self.assertEqual(self.f.peek('a.md').count('<h1'), 1)
        self.assertEqual(self.f.peek('home/house.md').count('<h1'), 1)

    def test_what_is_never_shown(self):
        for p in ('.env', '.git/x.md', '.private/p.md', 'keys.json', 'app.py', '../etc/passwd', 'home/../.private/p.md', '/etc/hosts', 'node_modules/m/README.md'):
            self.assertIsNone(self.f.at_path(p), p)
        outside = tempfile.NamedTemporaryFile(suffix='.md')
        self.addCleanup(outside.close)
        os.symlink(outside.name, os.path.join(self.root, 'out.md'))
        os.symlink(os.path.join(self.root, '.private/p.md'), os.path.join(self.root, 'in.md'))
        for p in ('out.md', 'in.md'):
            self.assertIsNone(self.f.at_path(p), p)
            self.assertNotIn(p, self.f.docs())
        self.assertIn('.claude/skills/s/SKILL.md', self.f.docs())


class Running(unittest.TestCase):
    """The real thing: two folders, one reader."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.tmp = os.path.realpath(tmp.name)
        self.env = {**os.environ, 'VAULT_EDITOR_PORT': str(PORT), 'VAULT_EDITOR_HOME': self.tmp + '/state'}
        write(self.tmp, {'one/notes/a.md': 'first', 'two/notes/a.md': 'second', 'secret/s.md': 'x'})

    def open(self, path):
        return subprocess.run([sys.executable, str(HERE / 'server/reader.py'), 'open', path], env=self.env, capture_output=True, text=True, timeout=20)

    def get(self, path, host=f'localhost:{PORT}', method='GET'):
        c = http.client.HTTPConnection('127.0.0.1', PORT, timeout=5)
        c.request(method, path, headers={'Host': host})
        r = c.getresponse()
        return r.status, r.read().decode(), r.headers

    def test_two_folders(self):
        server = subprocess.Popen([sys.executable, str(HERE / 'server/reader.py'), 'serve'], env=self.env)
        self.addCleanup(lambda: (server.terminate(), server.wait()))
        for _ in range(50):
            time.sleep(0.1)
            try:
                if self.get('/')[0] == 200:
                    break
            except OSError:
                pass
        one, two = (json.loads(self.open(f'{self.tmp}/{n}/notes').stdout) for n in ('one', 'two'))
        self.assertEqual(one['name'], 'notes')
        self.assertNotEqual(one['name'], two['name'])  # the same folder name in two places
        self.assertEqual(json.loads(self.open(f'{self.tmp}/two/notes').stdout), two)
        path = lambda f: '/' + f['name'] + '/'
        self.assertIn('first', self.get(path(one) + 'a.md')[1])
        status, text, headers = self.get(path(two) + 'a.md')
        self.assertIn('second', text)
        self.assertIn("default-src 'none'", headers['Content-Security-Policy'])
        self.assertEqual(self.get('/secret/s.md')[0], 404)
        self.assertEqual(self.get(path(one) + '..%2f..%2fsecret/s.md')[0], 404)
        self.assertEqual(self.get(path(one) + 'a.md', host='evil.example')[0], 403)
        self.assertEqual(self.get(path(one) + 'a.md', method='POST')[0], 501)
        self.assertNotEqual(self.open('/').returncode, 0)
        self.assertNotEqual(self.open(os.path.expanduser('~')).returncode, 0)


if __name__ == '__main__':
    unittest.main()
