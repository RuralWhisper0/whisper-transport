from unittest import TestCase

from fleet import identify


class FleetTests(TestCase):
    def test_matching_formats_and_pairs(self):
        self.assertEqual(identify('Southern 377 511 & 512'), {
            'class': ['377'], 'operator': ['Southern'], 'unit': ['377511', '377512']})
        self.assertEqual(identify('171805')['unit'], identify('171 805')['unit'])
        self.assertEqual(identify('GBRf 66743 and 66746')['unit'], ['66743', '66746'])
        self.assertEqual(identify('171 809 & 171 810')['unit'], ['171809', '171810'])

    def test_classes_and_operators(self):
        self.assertEqual(identify('Class 377/5 with Class 387')['class'], ['377', '387'])
        self.assertEqual(identify('Class 37401')['class'], ['37'])
        self.assertEqual(identify('Class 66')['operator'], [])
        self.assertEqual(identify('GBRf Class 66')['operator'], ['GB Railfreight'])

    def test_short_forms(self):
        self.assertEqual(identify('171 and 377 cross paths at Hampden Park')['class'], ['171', '377'])
        self.assertEqual(identify('LNER Azuma 801 departing Kings Cross')['class'], ['801'])

    def test_no_spurious_matches(self):
        for title in ['HMS Queen Elizabeth', '70000 Britannia', '6X11 on 15/12/2026', 'DR 98981', '171 subscribers special!', 'Piccadilly line 73 stock']:
            self.assertFalse(any(identify(title).values()), title)
