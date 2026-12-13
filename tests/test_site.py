"""Check published paths without fetching embeds or third-party services."""

import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

DOCS = Path('docs')


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = []
        self.urls = []
        self.feed(path.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'id' in values:
            self.ids.append(values['id'])
        for key in ('src', 'href'):
            if key in values:
                self.urls.append(urlsplit(values[key]))


class SiteTests(unittest.TestCase):
    def test_local_paths_and_anchors(self):
        for path in DOCS.glob('*.html'):
            page = Page(path)
            self.assertEqual(len(page.ids), len(set(page.ids)), path)
            for url in page.urls:
                if url.scheme or url.netloc:
                    continue
                target = path.parent / url.path if url.path else path
                if target.is_dir():
                    target = target / 'index.html'
                self.assertTrue(target.is_file(), f'{path} links to missing {target}')
                if url.fragment and target.suffix == '.html':
                    self.assertIn(url.fragment, Page(target).ids, str(target))

    def test_release_links_match_latest_date(self):
        history = (DOCS / 'history.html').read_text(encoding='utf-8')
        dates = re.findall(r'<time datetime="([0-9-]+)"', history)
        self.assertEqual(dates, sorted(set(dates), reverse=True))
        version = re.search(r'<h2>(v[0-9.]+)</h2>', history)[1]
        anchor = version.replace('.', '-')
        for name in ('index.html', 'history.html'):
            html = (DOCS / name).read_text(encoding='utf-8')
            self.assertIn(f'#{anchor}">{version} · Version history', html)
