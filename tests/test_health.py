import unittest
from datetime import datetime, timezone
from pathlib import Path
from xml.etree import ElementTree

from health import Recommendations, missing_uploads


class HealthTests(unittest.TestCase):
    def test_only_flags_delayed_missing_uploads(self):
        feed = ElementTree.fromstring("""<feed>
          <entry><videoId>old</videoId><published>2025-01-01T00:00:00Z</published></entry>
          <entry><videoId>late</videoId><published>2026-12-13T01:00:00Z</published></entry>
          <entry><videoId>recent</videoId><published>2026-12-13T05:00:00Z</published></entry>
        </feed>""")
        now = datetime(2026, 12, 13, 6, tzinfo=timezone.utc)
        self.assertEqual(missing_uploads(feed, [{'id': 'old'}], now), ['late'])
        videos = [{'id': 'old'}, {'id': 'late'}, {'id': 'recent'}]
        self.assertEqual(missing_uploads(feed, videos, now), [])

    def test_empty_feed_is_an_error(self):
        with self.assertRaises(ValueError):
            missing_uploads(ElementTree.fromstring('<feed/>'), [], datetime.now(timezone.utc))

    def test_recommendations_exclude_social_links(self):
        links = Recommendations()
        links.feed(Path('docs/index.html').read_text(encoding='utf-8'))
        self.assertIn('https://www.opentraintimes.com/maps', links.links)
        self.assertFalse(any('youtube.com' in link for link in links.links))
