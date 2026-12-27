"""Static watch pages and searchable index, built from the map archive."""
from collections import defaultdict
from html import escape
import fleet
import json
import re
from urllib.parse import urlencode

TYPES = {
    'Ships': r'\b(?:HMS|RFA|USS|MV|warships?|ships?|sails?|ferry|ferries|lifeboat|tugboat|yacht|cruise|destroyer|frigate|submarine|boat)\b',
    'Aircraft': r'\b(?:RAF|aircraft|airshow|airbourne|airborne|flypast|spitfire|typhoon|red arrows|boeing|airbus|helicopter|flight|aerodrome|lancaster|vulcan|chinook|hurricane|F-?35)\b',
    'Trains': r'\b(?:class|trains?|rail\w*|station|steam|mayflower|locos?|locomotive|GBRf|HST|platform|units?|tones?|livery|scotsman|eurostar|thameslink|southern|elizabeth line|tube|underground|freight|semaphore|electrostar|azuma|lner|diesels?|thumper|networkers?|stock|avanti|MPV|carriages?|\d{2,3}s|\d{3} \d{3}|\d{3}(?= (?:passes|passing|departs|arrives))|\d{5,6}|\d[A-Z]\d{2})\b'
}


def categories(title):
    return [k for k, pattern in TYPES.items() if re.search(pattern, title, re.I)] or ['Other']


def render(data, docs, page, site):
    folder = docs / 'recordings'
    folder.mkdir(exist_ok=True)
    routes = ['/recordings/']
    names = defaultdict(list)
    for place in data['places']:
        for vid in place['ids']:
            names[vid].append(place['name'])
    archive = data['archive']
    types = {vid: categories(t) for vid, t in archive.items()}
    words = {vid: set(re.findall(r'\b(?:\d{2,6}|[a-z]{4,})\b', t.lower())) -
             {'class', 'with', 'from', 'train', 'past', 'into', 'this', 'that', 'gives'}
             for vid, t in archive.items()}

    def card(vid):
        label = ' / '.join(types[vid])
        if names[vid]:
            label += ' · ' + ' / '.join(names[vid])
        return (f'<a class="tile" href="/recordings/{vid}.html" data-id="{vid}" data-kind="{" ".join(types[vid])}">'
                f'<img src="https://i.ytimg.com/vi/{vid}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy">'
                f'<small>{escape(label)}</small><strong>{escape(archive[vid])}</strong></a>')

    fleet_tags = fleet.render(data, docs, page, card)
    routes.append('/fleet/')
    buttons = ''.join(f'<button type="button" aria-pressed="{str(k == "All").lower()}">{k}</button>'
                      for k in ['All', *reversed(TYPES), 'Other'])
    body = f'''<a href="/">Home</a>
      <h1>Recordings</h1>
      <form role="search" class="finder" action="/recordings/">
        <input name="q" aria-label="Search recordings" placeholder="Search by place, name or number" type="search">
        <button>Search</button>
      </form>
      <label><input type="checkbox" id="saved-only"> Saved for later</label>
      <div class="tools" id="filters">{buttons}<button id="random">Random recording ↗</button></div>
      <h2 id="results" aria-live="polite">Recently uploaded · {len(archive)} recordings</h2>
      <div class="tiles" id="collection">{''.join(map(card, archive))}</div>'''
    (folder / 'index.html').write_text(page(routes[0], 'Recordings',
        'Find recordings by location, transport type, train class or unit number.', body), encoding='utf-8')
    for vid, title in archive.items():
        path = f'/recordings/{vid}.html'
        routes.append(path)
        links = []
        for cls in fleet_tags.get(vid, {}).get('class', []):
            links.append(f'<a href="/fleet/?class={cls}">Class {cls}</a>')
        for name in names[vid]:
            query = escape(urlencode({'place': name, 'video': vid}))
            links.append(f'<a href="/map.html?{query}">{escape(name)} on the map</a>')
        def score(other):
            return (bool(set(names[vid]).intersection(names[other])),
                    len(words[vid] & words[other]), bool(set(types[vid]) & set(types[other])))
        related = sorted((v for v in archive if v != vid), key=score, reverse=True)[:3]
        photo = f'https://i.ytimg.com/vi/{vid}/hqdefault.jpg'
        embed = f'https://www.youtube-nocookie.com/embed/{vid}'
        desc = title.rstrip(' .') + '. '
        if names[vid]:
            desc += 'Recording location: ' + ', '.join(names[vid]) + '. '
        desc += 'Browse more ' + {'Ships':'ship', 'Trains':'train', 'Aircraft':'aircraft',
                                  'Other':'transport'}[types[vid][0]] + ' recordings by Whisper Transport.'
        video = {'@type':'VideoObject', 'name':title, 'description':desc,
                 'thumbnailUrl':photo, 'embedUrl':embed, 'url':site + path}
        date = data.get('published', {}).get(vid)
        if date:
            video['uploadDate'] = date
        trail = [('Home', '/'), ('Recordings', '/recordings/'), (title, path)]
        crumbs = {'@type':'BreadcrumbList', 'itemListElement':[
            {'@type':'ListItem', 'position':i, 'name':name, 'item':site + url}
            for i, (name, url) in enumerate(trail, 1)]}
        schema = json.dumps({'@context':'https://schema.org', '@graph':[video, crumbs]}).replace('<', r'\u003c')
        meta = f'''<meta property="og:type" content="video.other">
    <meta property="og:url" content="{site}{path}">
    <meta property="og:title" content="{escape(title)}">
    <meta property="og:description" content="{escape(desc)}">
    <meta property="og:image" content="{photo}">
    <meta name="twitter:card" content="summary_large_image">
    <script type="application/ld+json">{schema}</script>'''
        body = f'''<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/recordings/">Recordings</a> / {' · '.join(types[vid])}</nav>
      <h1 class="subject">{escape(title)}</h1>
      <iframe class="screen" title="{escape(title)}" src="{embed}" allowfullscreen></iframe>
      <div class="tools"><a href="https://www.youtube.com/watch?v={vid}">Watch on YouTube ↗</a>
      {''.join(links)}<button id="save-recording" data-id="{vid}" hidden>Save for later</button><button id="share" hidden>Share</button></div>
      <h2>Related recordings</h2><div class="tiles">{''.join(map(card, related))}</div>'''
        html = page(path, title, desc, body).replace('</head>', meta + '\n  </head>')
        (folder / f'{vid}.html').write_text(html, encoding='utf-8')
    return routes
