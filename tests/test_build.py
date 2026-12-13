"""Exercise the full refresh against a small offline YouTube response."""

import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from refresh import main


class BuildTests(unittest.TestCase):
    def test_upload_reaches_map_player_and_directory(self):
        seed = Path('recording-seed.json').resolve()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            docs = root / 'docs'
            docs.mkdir()
            for name in ('index.html', 'videos.json', 'coasts.js'):
                shutil.copyfile(Path('docs') / name, docs / name)
            shutil.copyfile(seed, root / seed.name)
            feed = root / 'feed.xml'
            feed.write_text("""<feed xmlns="http://www.w3.org/2005/Atom"
                xmlns:yt="http://www.youtube.com/xml/schemas/2015">
              <entry>
                <yt:videoId>TEST0000001</yt:videoId>
                <title>Steam &amp; snow at Hampden Park</title>
                <published>2026-12-13T00:01:00Z</published>
              </entry>
            </feed>""", encoding='utf-8')
            previous = Path.cwd()
            try:
                os.chdir(root)
                with patch.dict(os.environ, WHISPER_ARCHIVE_URL=seed.as_uri(),
                                WHISPER_FEED_URL=feed.as_uri()):
                    main()
            finally:
                os.chdir(previous)
            first = json.loads((docs / 'videos.json').read_text(encoding='utf-8'))[0]
            self.assertEqual(first['id'], 'TEST0000001')
            for name in ('index.html', 'places.js', 'recording-archive.json',
                         'locations/hampden-park.html'):
                self.assertIn(first['id'], (docs / name).read_text(encoding='utf-8'), name)
