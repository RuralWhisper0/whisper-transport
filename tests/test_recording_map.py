import json
import tempfile
import unittest
from pathlib import Path
from recording_map import build, seed_data, write

class RecordingMapTest(unittest.TestCase):
    def setUp(self):
        self.seed=seed_data()
    def test_baseline_matches_reviewed_preview(self):
        self.assertEqual(len(self.seed["archive"]),522)
        self.assertEqual(len(self.seed["places"]),64)
        self.assertEqual(len({i for p in self.seed["places"] for i in p["ids"]}),282)
    def test_refresh_updates_archive_pins_and_overview(self):
        seed=self.seed
        uploads=[{"id":"aaa00000001","title":"Class 377 at Hampden Park"},
                 {"id":"aaa00000002","title":"Hampden Park to Brighton"},
                 {"id":"aaa00000003","title":"Class 387 at Hampden Park and later at Eastbourne station"}]
        updated=build(seed,seed,uploads)
        self.assertEqual(len(updated["archive"]),525)
        ids={i for p in updated["places"] for i in p["ids"]}
        self.assertIn("aaa00000001",ids)
        self.assertNotIn("aaa00000002",ids)
        self.assertNotIn("aaa00000003",ids)
        retained=build(seed,{"archive":updated["archive"]},[])
        self.assertEqual(retained,updated)
        with tempfile.TemporaryDirectory() as tmp:
            d=Path(tmp)
            (d/"coasts.js").write_bytes(Path("docs/coasts.js").read_bytes())
            write(seed,d)
            before=(d/"map-overview.svg").read_bytes()
            write(updated,d)
            self.assertNotEqual((d/"map-overview.svg").read_bytes(),before)
            self.assertEqual(len(json.loads((d/"recording-archive.json").read_text())["archive"]),525)
    def test_bad_prior_data_cannot_erase_archive(self):
        with self.assertRaises(ValueError):
            build(self.seed,{"archive":{}},[])
