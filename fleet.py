"""Index train identifiers explicitly mentioned in recording titles."""
from collections import Counter
from html import escape
import re

OPERATORS = {
    'Avanti West Coast': 'Avanti', 'Chiltern Railways': 'Chiltern',
    'DB Cargo': 'DB Cargo', 'Direct Rail Services': 'DRS|Direct Rail Services',
    'East Midlands Railway': 'EMR|East Midlands Railway',
    'Eurostar': 'Eurostar', 'Freightliner': 'Freightliner',
    'Gatwick Express': 'GX|Gatwick Express', 'GB Railfreight': 'GBRf|GB Railfreight',
    'Great Northern': 'GN|Great Northern', 'Great Western Railway': 'GWR|Great Western Railway',
    'Greater Anglia': 'Greater Anglia', 'LNER': 'LNER', 'London Overground': 'London Overground',
    'ScotRail': 'ScotRail', 'Southeastern': 'Southeastern|SE', 'Southern': 'Southern',
    'South Western Railway': 'South Western Railway|SWR', 'Thameslink': 'Thameslink',
    'Transport for Wales': 'Transport for Wales|TfW', 'CrossCountry': 'CrossCountry',
}
# Recognised prefixes in this archive. Don't interpret every long number as a unit.
PREFIXES = ('20 33 37 43 47 56 57 59 60 66 67 68 69 70 73 88 90 91 92 99 '
            '150 153 158 165 166 170 171 180 221 222 313 323 345 350 357 360 '
            '374 375 376 377 378 379 387 390 395 450 455 465 466 700 701 707 '
            '710 717 720 730 745 755 800 801 802 803 805 807 810').split()
PREFIX = '|'.join(sorted(PREFIXES, key=len, reverse=True))
UNIT = re.compile(rf'\b({PREFIX})[ -]?(\d{{3}})s?\b', re.I)
CLASS = re.compile(r'\bclass\s*(\d{2,3})(?!\d)', re.I)
SHORT = re.compile(rf'\b({PREFIX})(?:s\b|(?=\s+(?:pass(?:es|ing)?|depart(?:s|ing)?|horns?|test train|driver|shot|clips?|ecs|HS1|arriv\w*|leaves?|tones?)\b))', re.I)


def identify(title):
    classes = set(CLASS.findall(title))
    units = set()
    for match in UNIT.finditer(title):
        prefix, number = match.groups()
        if number == '000':
            continue  # Includes steam locomotive 70000 Britannia.
        units.add(prefix + number)
        classes.add(prefix)
        pair = re.match(r'\s*(?:&|and)\s*(\d{3})\b(?![ -]?\d{3}\b)', title[match.end():], re.I)
        if pair:
            units.add(prefix + pair[1])
    # Remove full numbers first so a suffix like 171 201 cannot become a class.
    rest = UNIT.sub(' ', title)
    classes.update(SHORT.findall(rest))
    # Short forms need railway context. Ignore unrelated counts such as subscribers.
    classes.update(re.findall(
        rf'\b(?:a|the|SE|car|this|from|fast|favourite|BR blue|LNER|Azuma|farewell|Gatwick Express) ({PREFIX})\b(?! subscribers)', rest, re.I))
    for first, second in re.findall(rf'\b({PREFIX}) and ({PREFIX}) cross paths\b', rest, re.I):
        classes.update((first, second))
    operators = {op for op, pattern in OPERATORS.items()
                 if re.search(rf'\b(?:{pattern})\b', title, re.I)}
    return {'class': sorted(classes), 'unit': sorted(units), 'operator': sorted(operators)}


def render(data, docs, page, card):
    records = {vid: identify(title) for vid, title in data['archive'].items()}
    records = {vid: tags for vid, tags in records.items() if any(tags.values())}
    counts = {key: Counter(v for tags in records.values() for v in tags[key])
              for key in ('class', 'unit', 'operator')}

    def options(key):
        values = sorted(counts[key], key=str.casefold if key == 'operator' else int)
        return ''.join(f'<option value="{escape(v)}">{escape(v)} ({counts[key][v]})</option>'
                       for v in values)

    def row(vid, tags):
        attrs = ' '.join(f'data-{key}="{escape("|".join(values))}"' for key, values in tags.items())
        labels = ['Class ' + v for v in tags['class']] + tags['unit'] + tags['operator']
        return card(vid).replace('<a ', f'<a data-id="{vid}" {attrs} ', 1).replace(
            '</a>', f'<span>{escape(" · ".join(labels))}</span></a>')

    body = f'''<div class="fleet">
      <a href="/recordings/">← All recordings</a>
      <h1>Fleet explorer</h1>
      <p>Find trains by the numbers and names in my video titles. A recording can mention several trains or operators.</p>
      <form id="fleet-controls">
        <label>Class<select name="class"><option value="">All classes</option>{options('class')}</select></label>
        <label>Operator<select name="operator"><option value="">All operators</option>{options('operator')}</select></label>
        <label>Unit or loco<input type="search" name="number" placeholder="e.g. 377 111" inputmode="numeric" maxlength="12" list="numbers"></label>
        <datalist id="numbers">{options('unit')}</datalist>
        <button type="reset">Clear</button>
      </form>
      <h2 id="fleet-total" aria-live="polite">{len(records)} recordings</h2>
      <div id="fleet-area" hidden>
        <div id="fleet-map" aria-label="Recording locations" role="region"></div>
        <label>Recording location<select id="fleet-place"></select></label>
      </div>
      <div class="tiles" id="fleet-list">{''.join(row(v,t) for v,t in records.items())}</div>
    </div>'''
    assets = """<link rel="stylesheet" href="/leaflet/leaflet.css">
    <link rel="stylesheet" href="/styles/fleet.css">
    <script src="/leaflet/leaflet.js" defer></script>
    <script src="/coasts.js" defer></script>
    <script src="/places.js" defer></script>
    <script src="/scripts/fleet.js" defer></script>"""
    html = page('/fleet/', 'Fleet explorer', 'Browse train recordings by class, unit number, operator and recording location.', body)
    folder = docs / 'fleet'
    folder.mkdir(exist_ok=True)
    (folder / 'index.html').write_text(html.replace('</head>', assets + '\n  </head>'), encoding='utf-8')
    return records
