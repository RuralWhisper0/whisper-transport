"""Check published paths without fetching embeds or third-party services."""

import json
import re
import unittest
import shutil
import tempfile
from xml.etree import ElementTree
from locations import SITE, render_locations
from recording_map import build, seed_data
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

DOCS = Path('docs')


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = []
        self.tags = []
        self.urls = []
        self.feed(path.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        self.tags.append((tag, values))
        if 'id' in values:
            self.ids.append(values['id'])
        for key in ('src', 'href'):
            if key in values:
                self.urls.append(urlsplit(values[key]))


class SiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.root = Path(temp.name) / 'docs'
        shutil.copytree(DOCS, cls.root)
        for generated in ('locations', 'recordings'):
            if (cls.root / generated).exists():
                shutil.rmtree(cls.root / generated)
        seed = seed_data()
        cls.data = build(seed, seed, json.loads((DOCS / 'videos.json').read_text()))
        render_locations(cls.data, cls.root)
        cls.pages = {path: Page(path) for path in cls.root.rglob('*.html')}

    def test_local_paths_and_anchors(self):
        for path, page in self.pages.items():
            self.assertEqual(len(page.ids), len(set(page.ids)), path)
            for url in page.urls:
                if url.scheme or url.netloc:
                    continue
                if url.path.startswith('/'):
                    target = self.root / url.path.lstrip('/')
                else:
                    target = path.parent / url.path if url.path else path
                if target.is_dir():
                    target = target / 'index.html'
                self.assertTrue(target.is_file(), f'{path} links to missing {target}')
                if url.fragment and target.suffix == '.html':
                    self.assertIn(url.fragment, self.pages[target].ids, str(target))

    def test_page_accessibility_basics(self):
        for path, page in self.pages.items():
            tags = [tag for tag, _ in page.tags]
            for tag in ('h1', 'main', 'title'):
                self.assertEqual(tags.count(tag), 1, path)
            for tag, attrs in page.tags:
                if tag == 'img':
                    self.assertIn('alt', attrs, path)
                if tag in ('html', 'iframe'):
                    self.assertTrue(attrs.get('lang' if tag == 'html' else 'title'), path)

    def test_location_links_and_sitemap(self):
        pairs = set()
        locations = self.root / 'locations'
        paths = set()
        for path, page in self.pages.items():
            if path.parent != locations:
                continue
            paths.add(SITE + '/locations/' + ('' if path.name == 'index.html' else path.name))
            for url in page.urls:
                query = parse_qs(url.query)
                if 'video' in query:
                    pairs.add((query['place'][0], query['video'][0]))
        expected = {(p['name'], vid) for p in self.data['places'] for vid in p['ids']}
        self.assertEqual(pairs, expected)
        root = ElementTree.parse(self.root / 'sitemap.xml')
        urls = {loc.text for loc in root.findall('.//{*}loc')}
        year_routes = {SITE + '/' + path.parent.relative_to(self.root).as_posix() + '/' for path in self.root.glob('years/*/index.html')}
        self.assertEqual(urls, paths | year_routes | {SITE + "/recordings/", SITE + "/fleet/"} | {SITE + f"/recordings/{vid}.html" for vid in self.data["archive"]} | {SITE + suffix for suffix in ('/', '/map.html', '/links/', '/history.html')})

    def test_directory_escapes_titles_and_place_names(self):
        data = {'places': [{'name': 'A & B', 'ids': ['TEST0000001']}],
                'archive': {'TEST0000001': 'A "B" <test> & C'}}
        with tempfile.TemporaryDirectory() as tmp:
            render_locations(data, Path(tmp))
            page = (Path(tmp) / 'locations/a-b.html').read_text()
            self.assertIn('A &amp; B', page)
            self.assertIn('A &quot;B&quot; &lt;test&gt; &amp; C', page)
            self.assertNotIn('<test>', page)

    def test_release_links_match_latest_date(self):
        history = (DOCS / 'history.html').read_text(encoding='utf-8')
        dates = re.findall(r'<time datetime="([0-9-]+)"', history)
        self.assertEqual(dates, sorted(set(dates), reverse=True))
        version = re.search(r'<h2>(v[0-9.]+)</h2>', history)[1]
        anchor = version.replace('.', '-')
        for name in ('index.html', 'history.html'):
            html = (DOCS / name).read_text(encoding='utf-8')
            self.assertIn(f'#{anchor}">{version} · Version history', html)
