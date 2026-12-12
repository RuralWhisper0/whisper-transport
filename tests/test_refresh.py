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
        self.assertEqual(page.count('00000000002'), 2)
        self.assertEqual(page.count('A &amp; &quot;B&quot; &lt;test&gt;'), 2)
