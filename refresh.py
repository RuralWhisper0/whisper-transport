from datetime import datetime, timezone
from html import escape
from urllib.parse import urlencode
from zoneinfo import ZoneInfo
import hashlib
import json
import os
import re
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen
from xml.etree import ElementTree
from locations import render_locations
from recording_map import build, seed_data, write


CHANNEL_ID = 'UC1sABE0unEztmS1wIwZIRFg'
FEED_URL = 'https://www.youtube.com/feeds/videos.xml?'
CHANNEL_FEED = FEED_URL + 'channel_id=' + CHANNEL_ID
PLAYLIST_FEED = FEED_URL + 'playlist_id=UU' + CHANNEL_ID[2:]


def latest_uploads(url):
    with urlopen(url, timeout=30) as response:
        feed = ElementTree.parse(response)
    ns = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}
    videos = []
    entries = feed.findall('a:entry', ns)
    def published(entry):
        try:
            return datetime.fromisoformat(entry.findtext('a:published', '', ns).replace('Z', '+00:00')).timestamp()
        except ValueError:
            return 0
    for entry in sorted(entries, key=published, reverse=True):
        video_id = entry.findtext('yt:videoId', '', ns)
        title = entry.findtext('a:title', '', ns)
        if re.fullmatch(r'[A-Za-z0-9_-]{11}', video_id) and title:
            video = {'id': video_id, 'title': title}
            if published(entry):
                video['published'] = entry.findtext('a:published', '', ns)
            videos.append(video)
    if not videos:
        raise ValueError('No uploads returned')
    return videos


def update_player(page, video, places=()):
    """Replace only the marked player, preserving the surrounding homepage."""
    start = '<!-- latest-upload -->'
    end = '<!-- /latest-upload -->'
    if page.count(start) != 1 or page.count(end) != 1 or page.index(start) > page.index(end):
        raise ValueError('Expected one marked homepage YouTube player')

    video_id = video['id']
    if not re.fullmatch(r'[A-Za-z0-9_-]{11}', video_id):
        raise ValueError('Invalid YouTube video ID')
    title = escape(video['title'])
    before, _, rest = page.partition(start)
    after = rest.partition(end)[2]
    indent = re.search(r'[ \t]*$', before).group()
    date = upload_date(video, prefix="Uploaded ") or "Latest recording"
    place = next((p['name'] for p in places if video_id in p['ids']), None)
    map_url = '/map.html'
    if place:
        map_url += '?' + escape(urlencode({'place': place, 'video': video_id}))
    map_label = 'See on map' if place else 'Explore the map'
    player = [
        start,
        f'<a class="photo" href="https://www.youtube.com/watch?v={video_id}" data-player="https://www.youtube-nocookie.com/embed/{video_id}" aria-label="Play {title}">',
        f'  <img src="https://i.ytimg.com/vi/{video_id}/hqdefault.jpg" alt="" fetchpriority="high">',
        '  <span class="greeting-panel"><span id="welcome">Welcome</span><small>UK transport photos &amp; videos</small></span></a>',
        '<div class="detail">',
        f'  <div class="meta">{date}</div><h1 id="video-title">{title}</h1>',
        '  <div class="actions">',
        f'    <a class="btn primary watch" href="https://www.youtube.com/watch?v={video_id}">▶ Watch recording</a>',
        f'    <a class="btn" href="{map_url}">{map_label} ↗</a>',
        '  </div>',
        '</div>',
        end,
    ]
    return before + ('\n' + indent).join(player) + after


def upload_date(video, prefix=''):
    try:
        day = datetime.fromisoformat(video['published'].replace('Z', '+00:00')).astimezone(ZoneInfo('Europe/London')).date()
    except (KeyError, ValueError):
        return ''
    return f'<time datetime="{day.isoformat()}">{prefix}{day.day} {day:%b %Y}</time>'


def update_homepage(page, videos, places=()):
    page = update_player(page, videos[0], places)
    tiles = []
    for video in videos[1:4]:
        vid = video['id']
        if not re.fullmatch(r'[A-Za-z0-9_-]{11}', vid):
            raise ValueError('Invalid YouTube video ID')
        tiles.append(
            f'<li><a class="ticket" href="/recordings/{vid}.html">'
            f'<img src="https://i.ytimg.com/vi/{vid}/mqdefault.jpg" alt="" loading="lazy">'
            f'<div>{upload_date(video)}<h3>{escape(video["title"])}</h3></div></a></li>'
        )
    return re.sub(r'<!-- video-trail -->.*?<!-- /video-trail -->',
                  lambda _: '<!-- video-trail -->\n' + '\n'.join(tiles) + '\n<!-- /video-trail -->',
                  page, flags=re.S)



def reconcile(videos, snapshot, now):
    # Bridge the verified Short while the public channel feed catches up.
    # Expire the override so a later removal is respected.
    if (len(snapshot) >= 2 and now < datetime(2026, 12, 15, tzinfo=timezone.utc)
            and videos[0]['id'] == snapshot[1]['id']
            and all(v['id'] != snapshot[0]['id'] for v in videos)):
        return [snapshot[0], *videos][:15]
    return videos


def version_assets(docs):
    """Change browser cache keys only when the corresponding asset changes."""
    pattern = re.compile(r'((?:src|href)="(?:\./|/)?)(scripts/[a-z-]+\.js|styles/[a-z-]+\.css|places\.js)(?:\?v=[a-f0-9]+)?(")')
    hashes = {}

    def replace(match):
        prefix, path, quote = match.groups()
        if path not in hashes:
            hashes[path] = hashlib.sha256((docs / path).read_bytes()).hexdigest()[:12]
        return f'{prefix}{path}?v={hashes[path]}{quote}'

    for page in docs.rglob('*.html'):
        html = page.read_text(encoding='utf-8')
        page.write_text(pattern.sub(replace, html), encoding='utf-8')


def main():
    docs = Path('docs')
    seed = seed_data()
    event = os.getenv('GITHUB_EVENT_NAME')
    base_url = os.getenv('WHISPER_ARCHIVE_URL', 'https://whispertransport.co.uk/recording-archive.json')
    try:
        with urlopen(base_url, timeout=20) as response:
            previous = json.load(response)
    except HTTPError as exc:
        # Only the first push is allowed to bootstrap from the checked-in archive.
        if os.getenv('WHISPER_MAP_BOOTSTRAP') == '1' and event == 'push' and exc.code == 404:
            previous = seed
        else:
            raise
    if os.getenv('WHISPER_FEED_URL'):
        videos = latest_uploads(os.environ['WHISPER_FEED_URL'])
    else:
        try:
            videos = latest_uploads(CHANNEL_FEED)
        except (OSError, ValueError, ElementTree.ParseError):
            print('Channel feed unavailable, trying the uploads playlist')
            try:
                videos = latest_uploads(PLAYLIST_FEED)
            except (OSError, ValueError, ElementTree.ParseError):
                print('::warning::YouTube unavailable. Keeping the last public uploads.')
                with urlopen('https://whispertransport.co.uk/videos.json', timeout=15) as response:
                    videos = json.load(response)
                if not videos or any(previous['archive'].get(v['id']) != v['title'] for v in videos):
                    raise ValueError('Cannot verify last uploads against the public archive')
    snapshot = json.loads((docs / 'videos.json').read_text(encoding='utf-8'))
    videos = reconcile(videos, snapshot, datetime.now(timezone.utc))
    page = docs / 'index.html'
    data = build(seed, previous, videos)
    html = update_homepage(page.read_text(encoding='utf-8'), videos, data['places'])
    sections = html.split('<!-- latest-upload -->', 1)[1].split('<!-- /video-trail -->', 1)[0]
    revision = hashlib.sha256(sections.encode()).hexdigest()[:16]
    html = re.sub(r'id="youtube"(?: data-revision="[^"]*")?', f'id="youtube" data-revision="{revision}"', html, count=1)
    page.write_text(html, encoding='utf-8')
    (docs / 'homepage-feed.json').write_text(json.dumps({'revision': revision}), encoding='utf-8')
    print('Latest YouTube upload:', videos[0]['id'])
    write(data, docs)
    render_locations(data, docs)
    version_assets(docs)
    (docs / 'videos.json').write_text(json.dumps(videos, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')


if __name__ == '__main__':
    main()
