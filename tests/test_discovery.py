import json
import re
import tempfile
import unittest
from pathlib import Path

from locations import render_locations
from recording_map import build, seed_data
from recordings import categories


class DiscoveryTests(unittest.TestCase):
    def test_upload_links_and_dates(self):
        seed = seed_data()
        video = {'id':'n_V1ulFgnGM', 'title':'Mayflower puffs past Imperial Wharf',
                 'published':'2026-12-12T09:00:00Z'}
        data = build(seed, seed, [video])
        self.assertEqual(next(p for p in data['places'] if p['name'] == 'Imperial Wharf')['ids'], [video['id']])
        self.assertEqual(build(seed, data, [])['published'], data['published'])
        with tempfile.TemporaryDirectory() as tmp:
            docs = Path(tmp)
            render_locations(data, docs)
            html = (docs / 'recordings/n_V1ulFgnGM.html').read_text()
            schema = json.loads(re.search(r'application/ld\+json">(.*?)</script>', html)[1])
            self.assertEqual(schema['@graph'][0]['uploadDate'], video['published'])
            self.assertIn('place=Imperial+Wharf', html)
            self.assertEqual(html.count('class="tile"'), 3)

    def test_types(self):
        self.assertEqual(categories('Class 377'), ['Trains'])
        self.assertEqual(categories('HMS Queen Elizabeth'), ['Ships'])
        self.assertEqual(categories('Red arrows'), ['Aircraft'])
        self.assertEqual(categories('Sunset'), ['Other'])

    def test_route_is_not_a_recording_location(self):
        seed = seed_data()
        data = build(seed, seed, [{'id':'TEST0000001', 'title':'From Imperial Wharf to Hampden Park'}])
        self.assertFalse(any('TEST0000001' in p['ids'] for p in data['places']))
