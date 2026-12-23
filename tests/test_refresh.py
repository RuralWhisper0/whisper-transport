import io
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch
from refresh import latest_uploads, reconcile, update_player

class RefreshTests(unittest.TestCase):
    def test_feed_order(self):
        xml = b"""<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">
        <entry><yt:videoId>00000000001</yt:videoId><title>Old</title><published>2026-12-09T09:00:00Z</published></entry>
        <entry><yt:videoId>00000000002</yt:videoId><title>New</title><published>2026-12-12T10:00:00Z</published></entry>
        </feed>"""
        with patch('refresh.urlopen', return_value=io.BytesIO(xml)):
            self.assertEqual(latest_uploads('test')[0]['title'], 'New')

    def test_lag_and_next_upload(self):
        now = datetime(2026, 12, 12, tzinfo=timezone.utc)
        snapshot = [{'id':'second'}, {'id':'first'}]
        self.assertEqual(reconcile(snapshot[1:], snapshot, now), snapshot)
        fresh = [{'id':'third'}, *snapshot]
        self.assertEqual(reconcile(fresh, snapshot, now), fresh)
        self.assertEqual(reconcile(snapshot[1:], snapshot, now.replace(day=16)), snapshot[1:])

    def test_player(self):
        html = Path('docs/index.html').read_text()
        page = update_player(html, {'id':'00000000002','title':'A & "B" <test>'})
        self.assertIn('vi/00000000002/hqdefault.jpg', page)
        self.assertEqual(page.count('A &amp; &quot;B&quot; &lt;test&gt;'), 2)

    def test_player_refresh_survives_formatting_and_repeated_builds(self):
        page = Path('docs/index.html').read_text().replace('</iframe>', '</iframe>\n\n')
        video = {'id': 'new00000001', 'title': 'Steam & snow'}
        updated = update_player(page, video)
        self.assertIn('embed/new00000001', updated)
        self.assertIn('watch?v=new00000001', updated)
        self.assertEqual(update_player(updated, video), updated)
        self.assertEqual(page.split('<!-- latest-upload -->')[0], updated.split('<!-- latest-upload -->')[0])
        self.assertEqual(page.split('<!-- /latest-upload -->')[1], updated.split('<!-- /latest-upload -->')[1])

    def test_missing_or_duplicate_player_stops_the_build(self):
        page = Path('docs/index.html').read_text()
        for broken in ('', page + page, page.replace('<!-- /latest-upload -->', '')):
            with self.assertRaises(ValueError):
                update_player(broken, {'id': 'new00000001', 'title': 'Test'})
