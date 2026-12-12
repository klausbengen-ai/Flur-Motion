import json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from shelly_web import split_utf8,source_assets,embedded_assets,assert_web_assets,MAX_BODY_BYTES

class MobileTransportTests(unittest.TestCase):
    def test_exact_utf8_roundtrip(self):
        page=(ROOT/'web/pause.html').read_text();parts=split_utf8(page)
        self.assertEqual(''.join(parts),page)
        self.assertGreater(len(parts),1)
        self.assertTrue(all(len(p.encode())<=MAX_BODY_BYTES for p in parts))
    def test_multibyte_boundary(self):
        text='ä🔔für'*500;parts=split_utf8(text,17)
        self.assertEqual(''.join(parts),text)
        self.assertTrue(all(len(p.encode())<=17 for p in parts))
    def test_tiny_budget_rejected(self):
        with self.assertRaises(ValueError):split_utf8('🔔',3)
    def test_loader_fits_and_knows_all_parts(self):
        start,parts=source_assets(ROOT)
        self.assertLessEqual(len(start.encode()),MAX_BODY_BYTES)
        self.assertNotIn('__PARTS__',start)
        self.assertIn('i<'+str(len(parts)),start)
    def test_embedded_assets_match_sources(self):
        assert_web_assets((ROOT/'Shelly_Flur_Pushover_15min.js').read_text(),ROOT)
    def test_oversized_part_rejected(self):
        source='let PAUSEN_START = "ok";\nlet PAUSEN_TEILE = '+json.dumps(['ü'*451])+';'
        with self.assertRaises(ValueError):embedded_assets(source)
    def test_oversized_loader_rejected(self):
        source='let PAUSEN_START = '+json.dumps('a'*901)+';\nlet PAUSEN_TEILE = ["ok"];'
        with self.assertRaises(ValueError):embedded_assets(source)
    def test_empty_parts_rejected(self):
        with self.assertRaises(ValueError):embedded_assets('let PAUSEN_START = "ok";\nlet PAUSEN_TEILE = [];')
    def test_changed_asset_rejected(self):
        source=(ROOT/'Shelly_Flur_Pushover_15min.js').read_text().replace('Bedienseite wird geladen.','Falsche Seite.')
        with self.assertRaises(ValueError):assert_web_assets(source,ROOT)

if __name__=='__main__':unittest.main()
