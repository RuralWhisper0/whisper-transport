import unittest
from datetime import datetime, timezone
from pathlib import Path
from xml.etree import ElementTree

from unittest.mock import patch
from urllib.error import HTTPError

from health import Recommendations, check_recommendation, missing_uploads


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

    def test_only_realtime_trains_homepage_400_is_a_warning(self):
        home = 'https://www.realtimetrains.co.uk/'
        for url, code, warning in [(home, 400, True), (home, 404, False),
                                   (home, 503, False), (home + 'missing', 400, False),
                                   ('https://example.org/', 400, False)]:
            with self.subTest(url=url, code=code):
                issues = []
                error = HTTPError(url, code, 'Error', {}, None)
                with patch('health.get', side_effect=error), patch('builtins.print') as log:
                    check_recommendation(url, issues)
                if warning:
                    self.assertFalse(issues)
                    self.assertIn('::warning', log.call_args.args[0])
                else:
                    self.assertTrue(issues)
                    log.assert_not_called()
