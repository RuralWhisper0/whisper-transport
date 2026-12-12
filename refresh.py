from datetime import datetime, timezone
from html import escape
import json
import os
import re
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen
from xml.etree import ElementTree
from recording_map import build, seed_data, write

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
            videos.append({'id': video_id, 'title': title})
    if not videos:
        raise ValueError('No uploads returned')
    return videos

def update_player(page, video):
    title = escape(video['title'])
    video_id = video['id']
    page, count = re.subn(
        r'(<iframe class="player" title=")[^"]*(" src="https://www.youtube-nocookie.com/embed/)[\w-]+(".*?</iframe><h3 id="video-title">)[^<]*(</h3><a class="byline watch" href="https://www.youtube.com/watch\?v=)[\w-]+',
        lambda m: m[1] + title + m[2] + video_id + m[3] + title + m[4] + video_id,
        page, flags=re.S)
    if count != 1:
        raise ValueError('Expected one homepage YouTube player')
    return page

def reconcile(videos, snapshot, now):
    # Bridge the verified Short while the public channel feed catches up.
    # Expire the override so a later removal is respected.
    if (now < datetime(2026, 12, 15, tzinfo=timezone.utc)
            and videos[0]['id'] == snapshot[1]['id']
            and all(v['id'] != snapshot[0]['id'] for v in videos)):
        return [snapshot[0], *videos][:15]
    return videos

def main():
    docs = Path('docs')
    seed = seed_data()
    event = os.getenv('GITHUB_EVENT_NAME')
    base_url = os.getenv('WHISPER_ARCHIVE_URL','https://whispertransport.co.uk/recording-archive.json')
    try:
        with urlopen(base_url, timeout=20) as response:
            previous = json.load(response)
    except HTTPError as exc:
        # Only the first push is allowed to bootstrap from the checked-in archive.
        if os.getenv('WHISPER_MAP_BOOTSTRAP') == '1' and event == 'push' and exc.code == 404:
            previous = seed
        else:
            raise
    channel = 'UC1sABE0unEztmS1wIwZIRFg'
    feed_url = 'https://www.youtube.com/feeds/videos.xml?'
    if os.getenv('WHISPER_FEED_URL'):
        videos = latest_uploads(os.environ['WHISPER_FEED_URL'])
    else:
        try:
            videos = latest_uploads(feed_url + 'channel_id=' + channel)
        except (OSError, ValueError, ElementTree.ParseError):
            print('Channel feed unavailable, trying the uploads playlist')
            videos = latest_uploads(feed_url + 'playlist_id=UU' + channel[2:])
    snapshot = json.loads((docs/'videos.json').read_text(encoding='utf-8'))
    videos = reconcile(videos, snapshot, datetime.now(timezone.utc))
    page = docs/'index.html'
    page.write_text(update_player(page.read_text(encoding='utf-8'), videos[0]), encoding='utf-8')
    print('Latest YouTube upload:', videos[0]['id'])
    data = build(seed, previous, videos)
    write(data,docs)
    (docs/'videos.json').write_text(json.dumps(videos, ensure_ascii=False, indent=2)+'\n',encoding='utf-8')

if __name__=='__main__':
    main()
