"""Build permanent annual highlights from dated, archived recordings."""
from datetime import datetime
from html import escape
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

def render(data, docs, page):
    routes = []
    by_year = {}
    for vid, stamp in data.get('published', {}).items():
        if vid in data['archive']:
            day = datetime.fromisoformat(stamp.replace('Z', '+00:00')).astimezone(ZoneInfo('Europe/London')).date()
            by_year.setdefault(day.year, []).append((day, vid))
    for year, rows in sorted(by_year.items()):
        rows.sort()
        ids = {vid for _, vid in rows}
        places = [p for p in data['places'] if ids.intersection(p['ids'])]
        def recording(vid):
            return f'<a href="/recordings/{vid}.html">{escape(data["archive"][vid])}</a>'
        stops = []
        seen = set()
        for day, vid in rows:
            for p in places:
                if vid in p['ids'] and p['name'] not in seen:
                    seen.add(p['name'])
                    q = escape(urlencode({'year':year, 'place':p['name'], 'video':vid}))
                    stops.append(f'<li><a href="/map.html?{q}">{escape(p["name"])}</a> · {recording(vid)}</li>')
        route = f'/years/{year}/'
        folder = docs / route.strip('/')
        folder.mkdir(parents=True, exist_ok=True)
        body = f'''<h1>{year} in review</h1><p>{len(rows)} uploads · {len(places)} mapped places</p>
          <p><a href="/map.html?year={year}">Explore {year} on the map</a></p>
          <h2>First upload</h2><p>{rows[0][0]:%d %b} · {recording(rows[0][1])}</p>
          <h2>Latest upload</h2><p>{rows[-1][0]:%d %b} · {recording(rows[-1][1])}</p>'''
        if stops:
            body += '<h2>Tour the year</h2><button id="tour-next" hidden>Take the tour</button><p id="tour-stop" aria-live="polite"></p><ol id="tour-list">' + ''.join(stops) + '</ol>'
        links = [f'<a href="/years/{y}/">{y}</a>' for y in sorted(by_year, reverse=True) if y != year]
        if links:
            body += '<nav aria-label="Other years">' + ' · '.join(links) + '</nav>'
        (folder/'index.html').write_text(page(route, f'{year} in review', f'Transport recordings and filming locations from {year}.', body), encoding='utf-8')
        routes.append(route)
    return routes
