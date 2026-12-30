"""Generate plain HTML pages from the same reviewed locations as the map."""

import re
import recordings
import year_reviews
from icons import icons
from html import escape
from pathlib import Path
from urllib.parse import urlencode

SITE = 'https://whispertransport.co.uk'


def page(route, title, description, body):
    return f'''<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>{escape(title)} | Whisper Transport</title>
    <meta name="description" content="{escape(description)}">
    <link rel="canonical" href="{SITE}{route}">
    <link rel="icon" href="/favicon.svg">
    <link rel="stylesheet" href="/styles/directory.css">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/wt-180.png">
    <meta name="theme-color" content="#10171c">
    <link rel="stylesheet" href="/styles/discovery.css">
    <script src="/scripts/discovery.js" defer></script>
    <link rel="stylesheet" href="/styles/appearance.css">
    <script src="/scripts/appearance.js"></script>
  </head>
  <body>
    <header>
      <a href="/"><img src="/favicon.svg" width="34" height="34" alt="">Whisper Transport</a>
      <a href="/map.html">Recording map</a>
      <a href="/fleet/">Fleet explorer</a>
      <a class="find-link" href="/recordings/">Search recordings</a>
    </header>
    <main>
{body}
    </main>
  </body>
</html>
'''


def render_locations(data, docs):
    icons(docs)
    folder = docs / 'locations'
    folder.mkdir(exist_ok=True)
    routes = ['/', '/map.html', '/links/', '/history.html', '/locations/']
    routes.extend(year_reviews.render(data, docs, page))
    routes.extend(recordings.render(data, docs, page, SITE))
    links = []
    for place in sorted(data['places'], key=lambda p: p['name'].casefold()):
        name = place['name']
        slug = re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')
        path = f'/locations/{slug}.html'
        if not slug or slug == 'index' or path in routes:
            raise ValueError(f'Invalid or duplicate location URL for {name}')
        routes.append(path)
        ids = list(dict.fromkeys(place['ids']))
        count = len(ids)
        if not count:
            raise ValueError(f'No recordings for {name}')
        label = 'recording' if count == 1 else 'recordings'
        query = urlencode({'place': name})
        links.append(f'<li><a href="{path}">{escape(name)} <small>{count}</small></a></li>')
        rows = []
        for video in ids:
            title = escape(data['archive'][video])
            rows.append(
                f'<li><a href="/recordings/{video}.html">{title}</a>'
                f'<a class="map-link" href="/map.html?{query}&amp;video={video}" '
                f'aria-label="Show {title} on the map">On map</a></li>'
            )
        content = f'''      <a href="/locations/">← All locations</a>
      <h1>{escape(name)}</h1>
      <p>{count} {label} · <a href="/map.html?{query}">View this area on the map</a></p>
      <ul class="recordings">{"".join(rows)}</ul>'''
        description = f"{count} {label} from {name}. Watch on YouTube or find the area on the recording map."
        html = page(path, f'{name} recordings', description, content)
        (folder / f'{slug}.html').write_text(html, encoding='utf-8')

    index = f'''      <h1>Recording locations</h1>
      <p>Browse {len(links)} places and routes. Numbers show how many recordings are available.</p>
      <ul class="places">{"".join(links)}</ul>'''
    html = page('/locations/', 'Recording locations', 'Browse UK transport videos by location, from stations to harbours.', index)
    (folder / 'index.html').write_text(html, encoding='utf-8')
    entries = ''.join(f'  <url><loc>{SITE}{path}</loc></url>\n' for path in routes)
    (docs / 'sitemap.xml').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + entries + '</urlset>\n', encoding='utf-8'
    )


if __name__ == '__main__':
    import json
    from recording_map import build, seed_data, write

    docs = Path('docs')
    seed = seed_data()
    data = build(seed, seed, json.loads((docs / 'videos.json').read_text()))
    write(data, docs)
    render_locations(data, docs)
